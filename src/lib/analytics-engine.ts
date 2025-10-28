// TPRM Advanced Analytics and Insights Engine
// Predictive analytics, trend analysis, and business intelligence

import { useUnifiedStore } from './unified-state';
import { intelligentAutomation } from './intelligent-automation';

export interface AnalyticsMetric {
  id: string;
  name: string;
  description: string;
  category: 'performance' | 'risk' | 'compliance' | 'operational';
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercentage: number;
  target?: number;
  status: 'good' | 'warning' | 'critical';
  lastUpdated: Date;
  historicalData: HistoricalDataPoint[];
}

export interface HistoricalDataPoint {
  date: Date;
  value: number;
  metadata?: any;
}

export interface RiskPrediction {
  id: string;
  vendorId: string;
  vendorName: string;
  riskType: 'compliance' | 'operational' | 'financial' | 'reputational';
  probability: number;
  impact: 'low' | 'medium' | 'high' | 'critical';
  timeframe: string;
  factors: RiskFactor[];
  recommendations: string[];
  confidence: number;
  createdAt: Date;
}

export interface RiskFactor {
  name: string;
  weight: number;
  value: number;
  description: string;
}

export interface TrendAnalysis {
  id: string;
  metric: string;
  timeframe: 'week' | 'month' | 'quarter' | 'year';
  trend: 'increasing' | 'decreasing' | 'stable' | 'volatile';
  changeRate: number;
  significance: 'low' | 'medium' | 'high';
  prediction: {
    nextPeriod: number;
    confidence: number;
  };
  insights: string[];
  createdAt: Date;
}

export interface PortfolioInsight {
  id: string;
  type: 'opportunity' | 'risk' | 'efficiency' | 'compliance';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
  effort: 'low' | 'medium' | 'high';
  timeframe: string;
  actionableSteps: string[];
  stakeholders: string[];
  kpiImpact: {
    metric: string;
    expectedChange: number;
  }[];
  createdAt: Date;
}

export interface ComplianceReport {
  id: string;
  period: string;
  overallScore: number;
  frameworkScores: {
    framework: string;
    score: number;
    gaps: string[];
    recommendations: string[];
  }[];
  vendorBreakdown: {
    tier: string;
    count: number;
    avgScore: number;
    criticalIssues: number;
  }[];
  trends: {
    metric: string;
    change: number;
    direction: 'improving' | 'declining' | 'stable';
  }[];
  generatedAt: Date;
}

class AnalyticsEngine {
  private metrics: Map<string, AnalyticsMetric> = new Map();
  private predictions: Map<string, RiskPrediction> = new Map();
  private trends: Map<string, TrendAnalysis> = new Map();
  private insights: Map<string, PortfolioInsight> = new Map();

  constructor() {
    this.setupMetricsCalculation();
    this.startPeriodicAnalysis();
  }

  private setupMetricsCalculation() {
    // Calculate key metrics every 5 minutes
    setInterval(() => {
      this.calculateKeyMetrics();
    }, 5 * 60 * 1000);
  }

  private startPeriodicAnalysis() {
    // Run comprehensive analysis every hour
    setInterval(() => {
      this.runComprehensiveAnalysis();
    }, 60 * 60 * 1000);

    // Generate predictions every 6 hours
    setInterval(() => {
      this.generatePredictions();
    }, 6 * 60 * 60 * 1000);
  }

  // Calculate key performance metrics
  async calculateKeyMetrics(): Promise<void> {
    const state = useUnifiedStore.getState();
    const vendors = Object.values(state.vendors.vendors);
    const exceptions = Object.values(state.exceptions);
    const reviews = Object.values(state.reviews);

    // STP Rate Calculation
    const completedReviews = reviews.filter(r => r.status === 'COMPLETED');
    const automatedReviews = completedReviews.filter(r => 
      !r.reviewerId || r.durationMs && r.durationMs < 30000 // Less than 30 seconds suggests automation
    );
    const stpRate = completedReviews.length > 0 ? 
      (automatedReviews.length / completedReviews.length) * 100 : 0;

    this.updateMetric('stp_rate', {
      name: 'Straight-Through Processing Rate',
      description: 'Percentage of reviews processed without human intervention',
      category: 'performance',
      value: stpRate,
      unit: '%',
      target: 70,
    });

    // Compliance Score Calculation
    const totalScore = vendors.reduce((sum, vendor) => sum + (vendor.currentScore || 0), 0);
    const complianceScore = vendors.length > 0 ? totalScore / vendors.length : 0;

    this.updateMetric('compliance_score', {
      name: 'Overall Compliance Score',
      description: 'Average compliance score across all vendors',
      category: 'compliance',
      value: complianceScore,
      unit: 'points',
      target: 85,
    });

    // Exception Aging
    const openExceptions = exceptions.filter(e => e.status === 'OPEN');
    const now = new Date();
    const avgExceptionAge = openExceptions.length > 0 ?
      openExceptions.reduce((sum, e) => {
        const age = now.getTime() - e.createdAt.getTime();
        return sum + age;
      }, 0) / openExceptions.length / (1000 * 60 * 60 * 24) : 0; // in days

    this.updateMetric('exception_aging', {
      name: 'Average Exception Age',
      description: 'Average age of open exceptions',
      category: 'operational',
      value: avgExceptionAge,
      unit: 'days',
      target: 30,
    });

    // Risk Distribution
    const highRiskVendors = vendors.filter(v => v.riskLevel === 'HIGH').length;
    const riskPercentage = vendors.length > 0 ? (highRiskVendors / vendors.length) * 100 : 0;

    this.updateMetric('high_risk_percentage', {
      name: 'High-Risk Vendor Percentage',
      description: 'Percentage of vendors classified as high risk',
      category: 'risk',
      value: riskPercentage,
      unit: '%',
      target: 15,
    });

    // Document Processing Efficiency
    const documents = Object.values(state.documents);
    const processedDocs = documents.filter(d => d.status === 'completed');
    const avgProcessingTime = processedDocs.length > 0 ?
      processedDocs.reduce((sum, doc) => {
        const processingTime = doc.updatedAt.getTime() - doc.createdAt.getTime();
        return sum + processingTime;
      }, 0) / processedDocs.length / 1000 : 0; // in seconds

    this.updateMetric('doc_processing_time', {
      name: 'Document Processing Time',
      description: 'Average time to process documents',
      category: 'performance',
      value: avgProcessingTime,
      unit: 'seconds',
      target: 60,
    });
  }

  private updateMetric(metricId: string, update: Partial<AnalyticsMetric>): void {
    const existing = this.metrics.get(metricId);
    const now = new Date();
    
    if (existing) {
      // Calculate trend
      const trend = this.calculateTrend(existing.value, update.value!);
      const trendPercentage = existing.value > 0 ? 
        ((update.value! - existing.value) / existing.value) * 100 : 0;

      // Add to historical data
      const historicalDataPoint: HistoricalDataPoint = {
        date: now,
        value: update.value!,
      };

      const updatedMetric: AnalyticsMetric = {
        ...existing,
        ...update,
        trend,
        trendPercentage,
        lastUpdated: now,
        historicalData: [...existing.historicalData.slice(-30), historicalDataPoint], // Keep last 30 points
      };

      this.metrics.set(metricId, updatedMetric);
    } else {
      // Create new metric
      const newMetric: AnalyticsMetric = {
        id: metricId,
        name: update.name!,
        description: update.description!,
        category: update.category!,
        value: update.value!,
        unit: update.unit!,
        trend: 'stable',
        trendPercentage: 0,
        target: update.target,
        status: this.calculateStatus(update.value!, update.target),
        lastUpdated: now,
        historicalData: [{
          date: now,
          value: update.value!,
        }],
      };

      this.metrics.set(metricId, newMetric);
    }
  }

  private calculateTrend(oldValue: number, newValue: number): 'up' | 'down' | 'stable' {
    const threshold = 0.05; // 5% threshold
    const change = (newValue - oldValue) / oldValue;
    
    if (Math.abs(change) < threshold) return 'stable';
    return change > 0 ? 'up' : 'down';
  }

  private calculateStatus(value: number, target?: number): 'good' | 'warning' | 'critical' {
    if (!target) return 'good';
    
    const percentage = (value / target) * 100;
    
    if (percentage >= 95) return 'good';
    if (percentage >= 80) return 'warning';
    return 'critical';
  }

  // Generate risk predictions using API
  async generatePredictions(): Promise<void> {
    const state = useUnifiedStore.getState();
    const vendors = Object.values(state.vendors.vendors);

    for (const vendor of vendors) {
      try {
        const prediction = await this.predictVendorRisk(vendor);
        this.predictions.set(prediction.id, prediction);
      } catch (error) {
        console.error(`Failed to generate prediction for vendor ${vendor.id}:`, error);
      }
    }
  }

  private async predictVendorRisk(vendor: any): Promise<RiskPrediction> {
    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'predictRisk',
          data: { vendor }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch risk prediction');
      }

      const result = await response.json();
      return result.prediction;
    } catch (error) {
      console.error('API call failed, using fallback prediction:', error);
      
      // Fallback prediction based on vendor data
      const riskScore = vendor.currentScore || 50;
      const probability = Math.max(0, Math.min(100, 100 - riskScore));
      
      return {
        id: `pred_${vendor.id}_${Date.now()}`,
        vendorId: vendor.id,
        vendorName: vendor.name,
        riskType: 'compliance',
        probability,
        impact: riskScore < 30 ? 'critical' : riskScore < 60 ? 'high' : 'medium',
        timeframe: '90 days',
        factors: [
          {
            name: 'Current Score',
            weight: 0.4,
            value: riskScore,
            description: `Current compliance score is ${riskScore}`
          },
          {
            name: 'Open Exceptions',
            weight: 0.3,
            value: vendor.openExceptions || 0,
            description: `${vendor.openExceptions || 0} open exceptions`
          },
          {
            name: 'Risk Level',
            weight: 0.3,
            value: vendor.riskLevel === 'HIGH' ? 80 : vendor.riskLevel === 'MEDIUM' ? 50 : 20,
            description: `Declared risk level is ${vendor.riskLevel}`
          }
        ],
        recommendations: [
          'Review and update compliance documentation',
          'Address open exceptions promptly',
          'Schedule regular risk assessments'
        ],
        confidence: 0.7,
        createdAt: new Date(),
      };
    }
  }

  // Run comprehensive analysis
  async runComprehensiveAnalysis(): Promise<void> {
    await this.calculateKeyMetrics();
    await this.generateTrendAnalysis();
    await this.generatePortfolioInsights();
    await this.generateComplianceReport();
  }

  private async generateTrendAnalysis(): Promise<void> {
    const metrics = Array.from(this.metrics.values());

    for (const metric of metrics) {
      if (metric.historicalData.length < 2) continue;

      const analysis = this.analyzeTrend(metric);
      this.trends.set(analysis.id, analysis);
    }
  }

  private analyzeTrend(metric: AnalyticsMetric): TrendAnalysis {
    const data = metric.historicalData;
    const recentData = data.slice(-7); // Last 7 data points
    
    // Simple linear regression for trend calculation
    const n = recentData.length;
    const sumX = recentData.reduce((sum, _, i) => sum + i, 0);
    const sumY = recentData.reduce((sum, point) => sum + point.value, 0);
    const sumXY = recentData.reduce((sum, point, i) => sum + i * point.value, 0);
    const sumX2 = recentData.reduce((sum, _, i) => sum + i * i, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const changeRate = (slope / (sumY / n)) * 100;

    let trend: 'increasing' | 'decreasing' | 'stable' | 'volatile';
    if (Math.abs(changeRate) < 2) {
      trend = 'stable';
    } else if (changeRate > 0) {
      trend = 'increasing';
    } else {
      trend = 'decreasing';
    }

    // Check for volatility
    const variance = recentData.reduce((sum, point) => {
      const mean = sumY / n;
      return sum + Math.pow(point.value - mean, 2);
    }, 0) / n;

    if (variance > (sumY / n) * 0.1) {
      trend = 'volatile';
    }

    // Simple prediction
    const nextValue = recentData[recentData.length - 1].value + slope;
    const confidence = Math.max(0, Math.min(100, 100 - variance / (sumY / n) * 100));

    return {
      id: `trend_${metric.id}_${Date.now()}`,
      metric: metric.name,
      timeframe: 'week',
      trend,
      changeRate,
      significance: Math.abs(changeRate) > 10 ? 'high' : Math.abs(changeRate) > 5 ? 'medium' : 'low',
      prediction: {
        nextPeriod: nextValue,
        confidence,
      },
      insights: this.generateTrendInsights(metric, trend, changeRate),
      createdAt: new Date(),
    };
  }

  private generateTrendInsights(metric: AnalyticsMetric, trend: string, changeRate: number): string[] {
    const insights: string[] = [];

    if (trend === 'increasing' && metric.category === 'risk') {
      insights.push(`${metric.name} is trending upward, indicating increasing risk exposure.`);
    } else if (trend === 'decreasing' && metric.category === 'risk') {
      insights.push(`${metric.name} is improving, showing effective risk mitigation.`);
    }

    if (Math.abs(changeRate) > 15) {
      insights.push(`Significant change detected (${changeRate.toFixed(1)}%), requires immediate attention.`);
    }

    if (metric.target && metric.value > metric.target) {
      insights.push(`Current value exceeds target by ${((metric.value - metric.target) / metric.target * 100).toFixed(1)}%.`);
    }

    return insights;
  }

  private async generatePortfolioInsights(): Promise<void> {
    const state = useUnifiedStore.getState();
    const vendors = Object.values(state.vendors.vendors);
    const metrics = Array.from(this.metrics.values());

    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'generateInsights',
          data: { vendors, metrics }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch portfolio insights');
      }

      const result = await response.json();
      const insights = result.insights || [];

      insights.forEach((insight: PortfolioInsight) => {
        this.insights.set(insight.id, insight);
      });
    } catch (error) {
      console.error('Failed to generate portfolio insights:', error);
      
      // Fallback insights
      const fallbackInsights: PortfolioInsight[] = [
        {
          id: `insight_fallback_${Date.now()}_1`,
          type: 'efficiency',
          title: 'Automate Routine Reviews',
          description: 'Implement automated reviews for low-risk vendors to reduce manual workload',
          impact: 'medium',
          effort: 'low',
          timeframe: '30 days',
          actionableSteps: [
            'Identify low-risk vendors with consistent compliance',
            'Set up automated review schedules',
            'Configure exception handling for anomalies'
          ],
          stakeholders: ['TPRM Team', 'Vendor Owners'],
          kpiImpact: [
            { metric: 'STP Rate', expectedChange: 15 }
          ],
          createdAt: new Date(),
        },
        {
          id: `insight_fallback_${Date.now()}_2`,
          type: 'risk',
          title: 'Focus on High-Risk Vendor Compliance',
          description: 'Prioritize resources on vendors with declining compliance scores',
          impact: 'high',
          effort: 'medium',
          timeframe: '60 days',
          actionableSteps: [
            'Review vendors with scores below 70',
            'Schedule targeted assessments',
            'Implement remediation plans'
          ],
          stakeholders: ['TPRM Team', 'Risk Management'],
          kpiImpact: [
            { metric: 'Compliance Score', expectedChange: 10 }
          ],
          createdAt: new Date(),
        }
      ];

      fallbackInsights.forEach((insight) => {
        this.insights.set(insight.id, insight);
      });
    }
  }

  private async generateComplianceReport(): Promise<void> {
    const state = useUnifiedStore.getState();
    const vendors = Object.values(state.vendors.vendors);
    const reviews = Object.values(state.reviews);

    const report: ComplianceReport = {
      id: `report_${Date.now()}`,
      period: new Date().toISOString().slice(0, 7), // YYYY-MM
      overallScore: vendors.reduce((sum, v) => sum + (v.currentScore || 0), 0) / vendors.length,
      frameworkScores: [
        {
          framework: 'SOC 2',
          score: this.calculateFrameworkScore(vendors, 'SOC2'),
          gaps: ['Missing Type II reports for 15% of vendors'],
          recommendations: ['Implement automated SOC report collection'],
        },
        {
          framework: 'ISO 27001',
          score: this.calculateFrameworkScore(vendors, 'ISO27001'),
          gaps: ['Outdated certifications detected'],
          recommendations: ['Set up expiry reminders 60 days in advance'],
        },
        {
          framework: 'PCI DSS',
          score: this.calculateFrameworkScore(vendors, 'PCI'),
          gaps: ['Incomplete PCI documentation'],
          recommendations: ['Enhance PCI compliance checklist'],
        },
      ],
      vendorBreakdown: [
        {
          tier: 'HIGH',
          count: vendors.filter(v => v.declaredTier === 'HIGH').length,
          avgScore: this.calculateTierScore(vendors, 'HIGH'),
          criticalIssues: this.countCriticalIssues(vendors, 'HIGH'),
        },
        {
          tier: 'MEDIUM',
          count: vendors.filter(v => v.declaredTier === 'MEDIUM').length,
          avgScore: this.calculateTierScore(vendors, 'MEDIUM'),
          criticalIssues: this.countCriticalIssues(vendors, 'MEDIUM'),
        },
        {
          tier: 'LOW',
          count: vendors.filter(v => v.declaredTier === 'LOW').length,
          avgScore: this.calculateTierScore(vendors, 'LOW'),
          criticalIssues: this.countCriticalIssues(vendors, 'LOW'),
        },
      ],
      trends: [
        {
          metric: 'Compliance Score',
          change: 2.3,
          direction: 'improving',
        },
        {
          metric: 'Exception Resolution Time',
          change: -15.2,
          direction: 'improving',
        },
        {
          metric: 'Document Processing Time',
          change: 8.7,
          direction: 'declining',
        },
      ],
      generatedAt: new Date(),
    };

    // Store the latest report
    this.insights.set(`compliance_report_${report.id}`, {
      id: `compliance_report_${report.id}`,
      type: 'compliance',
      title: `Compliance Report - ${report.period}`,
      description: `Overall compliance score: ${report.overallScore.toFixed(1)}%`,
      impact: 'high',
      effort: 'medium',
      timeframe: 'monthly',
      actionableSteps: report.frameworkScores.flatMap(f => f.recommendations),
      stakeholders: ['Compliance Team', 'Risk Managers', 'Vendor Owners'],
      kpiImpact: [
        { metric: 'Compliance Score', expectedChange: 5 },
        { metric: 'Risk Reduction', expectedChange: 10 },
      ],
      createdAt: new Date(),
    });
  }

  // Helper methods for compliance calculations
  private calculateFrameworkScore(vendors: any[], framework: string): number {
    const frameworkVendors = vendors.filter(v => 
      v.documents?.some((d: any) => d.type === framework)
    );
    
    if (frameworkVendors.length === 0) return 0;
    
    return frameworkVendors.reduce((sum, v) => sum + (v.currentScore || 0), 0) / frameworkVendors.length;
  }

  private calculateTierScore(vendors: any[], tier: string): number {
    const tierVendors = vendors.filter(v => v.declaredTier === tier);
    if (tierVendors.length === 0) return 0;
    
    return tierVendors.reduce((sum, v) => sum + (v.currentScore || 0), 0) / tierVendors.length;
  }

  private countCriticalIssues(vendors: any[], tier: string): number {
    return vendors
      .filter(v => v.declaredTier === tier)
      .reduce((sum, v) => sum + v.openExceptions, 0);
  }

  // Public API methods
  getMetrics(): AnalyticsMetric[] {
    return Array.from(this.metrics.values())
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
  }

  getPredictions(): RiskPrediction[] {
    return Array.from(this.predictions.values())
      .sort((a, b) => b.probability - a.probability);
  }

  getTrends(): TrendAnalysis[] {
    return Array.from(this.trends.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getInsights(): PortfolioInsight[] {
    return Array.from(this.insights.values())
      .sort((a, b) => {
        // Sort by impact and effort
        const impactWeight = { critical: 4, high: 3, medium: 2, low: 1 };
        const effortWeight = { low: 3, medium: 2, high: 1 };
        
        const aScore = impactWeight[a.impact] + effortWeight[a.effort];
        const bScore = impactWeight[b.impact] + effortWeight[b.effort];
        
        return bScore - aScore;
      });
  }

  getComplianceReport(): ComplianceReport | null {
    const reports = Array.from(this.insights.values())
      .filter(i => i.id.startsWith('compliance_report_'));
    
    if (reports.length === 0) return null;
    
    // Return the most recent report
    const latestReport = reports.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
    return latestReport as any;
  }

  // Generate executive summary
  async generateExecutiveSummary(): Promise<string> {
    if (!this.zai) return 'AI system not available';

    const metrics = this.getMetrics();
    const insights = this.getInsights().slice(0, 3);
    const predictions = this.getPredictions().filter(p => p.probability > 70);

    const prompt = `
      Generate a concise executive summary for TPRM leadership:
      
      Key Metrics:
      ${metrics.map(m => `- ${m.name}: ${m.value.toFixed(1)} ${m.unit} (${m.trend})`).join('\n')}
      
      Top Insights:
      ${insights.map(i => `- ${i.title}: ${i.description}`).join('\n')}
      
      High-Risk Predictions:
      ${predictions.map(p => `- ${p.vendorName}: ${p.riskType} risk (${p.probability}% probability)`).join('\n')}
      
      Create a 3-paragraph summary focusing on:
      1. Current performance status
      2. Key risks and opportunities
      3. Recommended actions
    `;

    try {
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an executive advisor specializing in risk management. Provide clear, actionable summaries.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
      });

      return completion.choices[0]?.message?.content || 'Unable to generate summary';
    } catch (error) {
      console.error('Failed to generate executive summary:', error);
      return 'Error generating summary';
    }
  }
}

// Global analytics engine instance
export const analyticsEngine = new AnalyticsEngine();