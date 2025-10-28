import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { withPerformanceMonitoring } from '@/lib/performance';
import { reportCache, cacheKeys } from '@/lib/cache';

export const GET = withPerformanceMonitoring(
  'analytics.overview',
  async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get('timeRange') || '30'; // days
    const cacheKey = cacheKeys.analyticsOverview(timeRange);

    // Try cache first
    const cached = await reportCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(timeRange));

    try {
      // Get vendor statistics
      const [totalVendors, activeVendors, newVendors] = await Promise.all([
        db.vendor.count(),
        db.vendor.count({
          where: {
            updated_at: { gte: daysAgo }
          }
        }),
        db.vendor.count({
          where: {
            created_at: { gte: daysAgo }
          }
        })
      ]);

      // Get document statistics
      const [totalDocuments, processedDocuments, recentDocuments] = await Promise.all([
        db.document.count(),
        db.document.count({
          where: {
            confidence: { gte: 80 }
          }
        }),
        db.document.count({
          where: {
            created_at: { gte: daysAgo }
          }
        })
      ]);

      // Get review statistics
      const [totalReviews, completedReviews, stpReviews] = await Promise.all([
        db.review.count(),
        db.review.count({
          where: {
            status: 'COMPLETED'
          }
        }),
        db.review.count({
          where: {
            status: 'COMPLETED',
            exceptions: {
              none: {}
            }
          }
        })
      ]);

      // Get exception statistics
      const [totalExceptions, openExceptions, criticalExceptions] = await Promise.all([
        db.exception.count(),
        db.exception.count({
          where: {
            status: 'OPEN'
          }
        }),
        db.exception.count({
          where: {
            status: 'OPEN',
            severity: 'P1'
          }
        })
      ]);

      // Calculate compliance scores
      const vendorsWithScores = await db.vendor.findMany({
        include: {
          reviews: {
            include: {
              rule_results: true
            }
          }
        }
      });

      const complianceScores = vendorsWithScores.map(vendor => {
        const allResults = vendor.reviews.flatMap(review => review.rule_results);
        if (allResults.length === 0) return 0;
        
        const passedResults = allResults.filter(result => result.outcome === 'PASS');
        return (passedResults.length / allResults.length) * 100;
      });

      const averageComplianceScore = complianceScores.length > 0 
        ? complianceScores.reduce((sum, score) => sum + score, 0) / complianceScores.length 
        : 0;

      // Get risk distribution
      const riskDistribution = await db.vendor.groupBy({
        by: ['declared_tier'],
        _count: {
          id: true
        }
      });

      // Get document type distribution
      const documentTypeDistribution = await db.document.groupBy({
        by: ['type'],
        _count: {
          id: true
        }
      });

      // Calculate STP rate
      const stpRate = totalReviews > 0 ? (stpReviews / totalReviews) * 100 : 0;

      const analytics = {
        overview: {
          totalVendors,
          activeVendors,
          newVendors,
          totalDocuments,
          processedDocuments,
          recentDocuments,
          totalReviews,
          completedReviews,
          stpRate: Math.round(stpRate * 10) / 10,
          averageComplianceScore: Math.round(averageComplianceScore * 10) / 10,
          totalExceptions,
          openExceptions,
          criticalExceptions
        },
        distributions: {
          risk: riskDistribution.map(item => ({
            tier: item.declared_tier,
            count: item._count.id
          })),
          documentTypes: documentTypeDistribution.map(item => ({
            type: item.type,
            count: item._count.id
          }))
        },
        timeRange: `${timeRange} days`,
        generatedAt: new Date().toISOString()
      };

      // Cache for 10 minutes
      await reportCache.set(cacheKey, analytics, 600);

      return NextResponse.json(analytics);
    } catch (error) {
      console.error('Analytics overview error:', error);
      return NextResponse.json(
        { error: 'Failed to generate analytics overview' },
        { status: 500 }
      );
    }
  }
);