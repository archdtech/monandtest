// Portfolio Reporting API Implementation
// Status: IMPLEMENTED - Portfolio compliance reporting with metrics

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Severity, ExceptionStatus, ReviewStatus } from '@prisma/client';

// GET /api/reports/portfolio - Generate portfolio report
export async function GET(request: NextRequest) {
  try {
    // TODO: Add proper authentication middleware
    
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'current';
    const format = searchParams.get('format') || 'json';
    const tier = searchParams.get('tier') || '';

    // Build date filters based on period
    const dateFilter = getDateFilter(period);

    // Build tier filter
    const tierFilter = tier && tier !== 'all' ? { declaredTier: tier } : {};

    // Get portfolio data
    const [
      vendors,
      reviews,
      exceptions,
      ruleResults,
      documents
    ] = await Promise.all([
      // Vendors with counts
      db.vendor.findMany({
        where: {
          ...tierFilter,
          createdAt: dateFilter
        },
        include: {
          _count: {
            select: {
              documents: true,
              reviews: true,
              exceptions: true,
              ruleResults: true
            }
          }
        }
      }),
      
      // Reviews with scores
      db.review.findMany({
        where: {
          createdAt: dateFilter,
          ...(tierFilter && { vendor: tierFilter })
        },
        include: {
          vendor: {
            select: {
              declaredTier: true,
              name: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      
      // Exceptions with severity
      db.exception.findMany({
        where: {
          createdAt: dateFilter,
          ...(tierFilter && { vendor: tierFilter })
        },
        include: {
          vendor: {
            select: {
              declaredTier: true,
              name: true
            }
          },
          ruleResult: {
            select: {
              ruleId: true,
              details: true
            }
          }
        }
      }),
      
      // Rule results for metrics
      db.ruleResult.findMany({
        where: {
          createdAt: dateFilter,
          ...(tierFilter && { vendor: tierFilter })
        },
        include: {
          vendor: {
            select: {
              declaredTier: true
            }
          }
        }
      }),
      
      // Document counts by type
      db.document.groupBy({
        by: ['type'],
        where: {
          createdAt: dateFilter,
          ...(tierFilter && { vendor: tierFilter })
        },
        _count: {
          id: true
        }
      })
    ]);

    // Calculate portfolio metrics
    const metrics = calculatePortfolioMetrics(vendors, reviews, exceptions, ruleResults);

    // Generate report sections
    const report = {
      metadata: {
        generatedAt: new Date().toISOString(),
        period,
        tier: tier || 'all',
        totalVendors: vendors.length,
        reportFormat: format
      },
      
      executiveSummary: {
        totalVendors: vendors.length,
        overallComplianceScore: metrics.overallScore,
        highRiskVendors: metrics.highRiskVendors,
        criticalExceptions: metrics.criticalExceptions,
        stpRate: metrics.stpRate
      },
      
      portfolioHeatmap: generatePortfolioHeatmap(vendors, reviews, exceptions),
      
      riskDistribution: {
        byTier: metrics.riskByTier,
        bySeverity: metrics.riskBySeverity,
        byStatus: metrics.riskByStatus
      },
      
      complianceTrends: generateComplianceTrends(reviews),
      
      slaAdherence: {
        overdueP1: metrics.overdueP1,
        overdueP2: metrics.overdueP2,
        averageResolutionTime: metrics.avgResolutionTime,
        complianceRate: metrics.slaComplianceRate
      },
      
      exceptionAging: {
        p1Aging: metrics.p1Aging,
        p2Aging: metrics.p2Aging,
        p3Aging: metrics.p3Aging
      },
      
      documentAnalysis: {
        totalDocuments: documents.reduce((sum, doc) => sum + doc._count.id, 0),
        byType: documents.map(doc => ({
          type: doc.type,
          count: doc._count.id
        })),
        processingRate: metrics.documentProcessingRate
      },
      
      topRisks: generateTopRisks(exceptions, ruleResults),
      
      recommendations: generateRecommendations(metrics)
    };

    // Format output based on requested format
    if (format === 'csv') {
      return generateCSVReport(report);
    }

    return NextResponse.json(report);
    
  } catch (error) {
    console.error('Portfolio report error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get date filter based on period
function getDateFilter(period: string) {
  const now = new Date();
  let startDate: Date;

  switch (period) {
    case 'current':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'last-month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      break;
    case 'quarter':
      startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  return {
    gte: startDate
  };
}

// Calculate portfolio metrics
function calculatePortfolioMetrics(vendors: any[], reviews: any[], exceptions: any[], ruleResults: any[]) {
  const completedReviews = reviews.filter(r => r.status === ReviewStatus.COMPLETED);
  const overallScore = completedReviews.length > 0 
    ? Math.round(completedReviews.reduce((sum, r) => sum + (r.score || 0), 0) / completedReviews.length)
    : 0;

  const highRiskVendors = vendors.filter(v => v.declaredTier === 'HIGH').length;
  const criticalExceptions = exceptions.filter(e => e.severity === Severity.P1).length;
  
  // Calculate STP rate (reviews with no exceptions)
  const stpReviews = completedReviews.filter(review => 
    !exceptions.some(exception => exception.reviewId === review.id)
  );
  const stpRate = completedReviews.length > 0 
    ? Math.round((stpReviews.length / completedReviews.length) * 100)
    : 0;

  // Risk distribution by tier
  const riskByTier = {
    HIGH: vendors.filter(v => v.declaredTier === 'HIGH').length,
    MEDIUM: vendors.filter(v => v.declaredTier === 'MEDIUM').length,
    LOW: vendors.filter(v => v.declaredTier === 'LOW').length
  };

  // Risk distribution by severity
  const riskBySeverity = {
    P1: exceptions.filter(e => e.severity === Severity.P1).length,
    P2: exceptions.filter(e => e.severity === Severity.P2).length,
    P3: exceptions.filter(e => e.severity === Severity.P3).length
  };

  // Risk distribution by status
  const riskByStatus = {
    OPEN: exceptions.filter(e => e.status === ExceptionStatus.OPEN).length,
    IN_PROGRESS: exceptions.filter(e => e.status === ExceptionStatus.IN_PROGRESS).length,
    RESOLVED: exceptions.filter(e => e.status === ExceptionStatus.RESOLVED).length,
    WAIVED: exceptions.filter(e => e.status === ExceptionStatus.WAIVED).length
  };

  // SLA metrics
  const now = new Date();
  const overdueP1 = exceptions.filter(e => 
    e.severity === Severity.P1 && 
    e.dueDate && 
    new Date(e.dueDate) < now &&
    e.status !== ExceptionStatus.RESOLVED
  ).length;

  const overdueP2 = exceptions.filter(e => 
    e.severity === Severity.P2 && 
    e.dueDate && 
    new Date(e.dueDate) < now &&
    e.status !== ExceptionStatus.RESOLVED
  ).length;

  // Calculate average resolution time
  const resolvedExceptions = exceptions.filter(e => e.status === ExceptionStatus.RESOLVED && e.resolvedAt);
  const avgResolutionTime = resolvedExceptions.length > 0
    ? Math.round(resolvedExceptions.reduce((sum, e) => {
        const created = new Date(e.createdAt).getTime();
        const resolved = new Date(e.resolvedAt!).getTime();
        return sum + (resolved - created) / (1000 * 60 * 60 * 24); // days
      }, 0) / resolvedExceptions.length)
    : 0;

  const slaComplianceRate = exceptions.length > 0
    ? Math.round(((exceptions.length - overdueP1 - overdueP2) / exceptions.length) * 100)
    : 100;

  // Exception aging
  const p1Aging = calculateExceptionAging(exceptions.filter(e => e.severity === Severity.P1));
  const p2Aging = calculateExceptionAging(exceptions.filter(e => e.severity === Severity.P2));
  const p3Aging = calculateExceptionAging(exceptions.filter(e => e.severity === Severity.P3));

  // Document processing rate
  const totalDocuments = vendors.reduce((sum, v) => sum + v._count.documents, 0);
  const processedDocuments = ruleResults.length; // Simplified calculation
  const documentProcessingRate = totalDocuments > 0 
    ? Math.round((processedDocuments / totalDocuments) * 100)
    : 0;

  return {
    overallScore,
    highRiskVendors,
    criticalExceptions,
    stpRate,
    riskByTier,
    riskBySeverity,
    riskByStatus,
    overdueP1,
    overdueP2,
    avgResolutionTime,
    slaComplianceRate,
    p1Aging,
    p2Aging,
    p3Aging,
    documentProcessingRate
  };
}

// Calculate exception aging
function calculateExceptionAging(exceptions: any[]) {
  const now = new Date().getTime();
  const aging = {
    '0-30': 0,
    '31-60': 0,
    '61-90': 0,
    '90+': 0
  };

  exceptions.forEach(exception => {
    const created = new Date(exception.createdAt).getTime();
    const age = Math.floor((now - created) / (1000 * 60 * 60 * 24)); // days
    
    if (age <= 30) aging['0-30']++;
    else if (age <= 60) aging['31-60']++;
    else if (age <= 90) aging['61-90']++;
    else aging['90+']++;
  });

  return aging;
}

// Generate portfolio heatmap
function generatePortfolioHeatmap(vendors: any[], reviews: any[], exceptions: any[]) {
  return vendors.map(vendor => {
    const vendorReviews = reviews.filter(r => r.vendorId === vendor.id);
    const vendorExceptions = exceptions.filter(e => e.vendorId === vendor.id);
    const latestReview = vendorReviews[0];
    
    return {
      vendorId: vendor.id,
      vendorName: vendor.name,
      tier: vendor.declaredTier,
      score: latestReview?.score || 0,
      exceptions: vendorExceptions.length,
      criticalExceptions: vendorExceptions.filter(e => e.severity === Severity.P1).length,
      lastReview: latestReview?.createdAt || null,
      riskLevel: calculateRiskLevel(vendor.declaredTier, vendorExceptions.length)
    };
  });
}

// Calculate risk level
function calculateRiskLevel(tier: string, exceptionCount: number) {
  if (tier === 'HIGH' && exceptionCount > 0) return 'CRITICAL';
  if (tier === 'HIGH' && exceptionCount === 0) return 'HIGH';
  if (tier === 'MEDIUM' && exceptionCount > 2) return 'HIGH';
  if (tier === 'MEDIUM' && exceptionCount > 0) return 'MEDIUM';
  if (tier === 'LOW' && exceptionCount > 1) return 'MEDIUM';
  return 'LOW';
}

// Generate compliance trends
function generateComplianceTrends(reviews: any[]) {
  const monthlyData = new Map();
  
  reviews.forEach(review => {
    if (review.status !== ReviewStatus.COMPLETED) return;
    
    const month = review.createdAt.toISOString().slice(0, 7); // YYYY-MM
    if (!monthlyData.has(month)) {
      monthlyData.set(month, { scores: [], count: 0 });
    }
    
    const data = monthlyData.get(month);
    data.scores.push(review.score || 0);
    data.count++;
  });

  return Array.from(monthlyData.entries()).map(([month, data]) => ({
    month,
    averageScore: Math.round(data.scores.reduce((sum: number, score: number) => sum + score, 0) / data.scores.length),
    reviewCount: data.count
  })).sort((a, b) => a.month.localeCompare(b.month));
}

// Generate top risks
function generateTopRisks(exceptions: any[], ruleResults: any[]) {
  const ruleFailures = new Map();
  
  exceptions.forEach(exception => {
    const ruleId = exception.ruleResult?.ruleId || 'UNKNOWN';
    ruleFailures.set(ruleId, (ruleFailures.get(ruleId) || 0) + 1);
  });

  return Array.from(ruleFailures.entries())
    .map(([ruleId, count]) => ({ ruleId, failureCount: count }))
    .sort((a, b) => b.failureCount - a.failureCount)
    .slice(0, 10);
}

// Generate recommendations
function generateRecommendations(metrics: any) {
  const recommendations = [];

  if (metrics.overallScore < 70) {
    recommendations.push({
      priority: 'HIGH',
      category: 'Compliance',
      description: 'Overall compliance score is below 70%. Review policy requirements and vendor documentation.',
      action: 'Schedule comprehensive vendor review'
    });
  }

  if (metrics.criticalExceptions > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      category: 'Risk Management',
      description: `${metrics.criticalExceptions} critical exceptions require immediate attention.`,
      action: 'Address all P1 exceptions within SLA timeline'
    });
  }

  if (metrics.stpRate < 50) {
    recommendations.push({
      priority: 'MEDIUM',
      category: 'Process Optimization',
      description: `STP rate is ${metrics.stpRate}%. Consider improving documentation quality.` ,
      action: 'Implement better vendor onboarding process'
    });
  }

  if (metrics.overdueP1 > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      category: 'SLA Compliance',
      description: `${metrics.overdueP1} P1 exceptions are overdue.`,
      action: 'Immediate escalation and remediation required'
    });
  }

  return recommendations;
}

// Generate CSV report
function generateCSVReport(report: any) {
  const csvData = [
    ['Portfolio Report', report.metadata.generatedAt],
    ['Period', report.metadata.period],
    ['Tier', report.metadata.tier],
    [''],
    ['Executive Summary'],
    ['Total Vendors', report.executiveSummary.totalVendors],
    ['Overall Compliance Score', report.executiveSummary.overallComplianceScore],
    ['High Risk Vendors', report.executiveSummary.highRiskVendors],
    ['Critical Exceptions', report.executiveSummary.criticalExceptions],
    ['STP Rate', `${report.executiveSummary.stpRate}%`],
    [''],
    ['Risk Distribution by Tier'],
    ['High', report.riskDistribution.byTier.HIGH],
    ['Medium', report.riskDistribution.byTier.MEDIUM],
    ['Low', report.riskDistribution.byTier.LOW],
    [''],
    ['Risk Distribution by Severity'],
    ['P1 (Critical)', report.riskDistribution.bySeverity.P1],
    ['P2 (Warning)', report.riskDistribution.bySeverity.P2],
    ['P3 (Info)', report.riskDistribution.bySeverity.P3]
  ];

  const csvContent = csvData.map(row => row.join(',')).join('\n');
  
  return new NextResponse(csvContent, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="portfolio-report-${report.metadata.period}.csv"`
    }
  });
}