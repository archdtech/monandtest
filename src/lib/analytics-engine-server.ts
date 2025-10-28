// TPRM Advanced Analytics and Insights Engine - Server Side
// Predictive analytics, trend analysis, and business intelligence

import ZAI from 'z-ai-web-dev-sdk';

// Re-export the interfaces from the client-side file
export type {
  AnalyticsMetric,
  HistoricalDataPoint,
  RiskPrediction,
  RiskFactor,
  TrendAnalysis,
  PortfolioInsight,
  ComplianceReport,
} from './analytics-engine';

class ServerAnalyticsEngine {
  private zai: ZAI | null = null;

  constructor() {
    this.initializeAI();
  }

  private async initializeAI() {
    try {
      this.zai = await ZAI.create();
      console.log('Server Analytics AI engine initialized');
    } catch (error) {
      console.error('Failed to initialize server analytics AI:', error);
    }
  }

  // Generate risk predictions using AI (server-side only)
  async predictVendorRisk(vendor: any): Promise<any> {
    if (!this.zai) {
      throw new Error('AI not initialized');
    }

    const prompt = `
      Analyze this vendor's risk profile and predict potential compliance issues in the next 90 days:
      
      Vendor Data:
      - Name: ${vendor.name}
      - Tier: ${vendor.declaredTier}
      - Current Score: ${vendor.currentScore}
      - Risk Level: ${vendor.riskLevel}
      - Open Exceptions: ${vendor.openExceptions}
      - Documents: ${vendor.documents?.length || 0}
      - Last Review: ${vendor.lastReviewDate}
      - Attributes: ${JSON.stringify(vendor.attributes || {})}
      
      Provide:
      1. Risk probability (0-100)
      2. Impact level
      3. Key risk factors with weights
      4. Specific recommendations
      5. Confidence level (0-100)
      
      Format as JSON.
    `;

    const completion = await this.zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a risk management expert. Analyze vendor data and provide predictive risk assessments.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.2,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const analysis = JSON.parse(response);

    return {
      id: `pred_${vendor.id}_${Date.now()}`,
      vendorId: vendor.id,
      vendorName: vendor.name,
      riskType: 'compliance',
      probability: analysis.probability || 0,
      impact: analysis.impact || 'medium',
      timeframe: '90 days',
      factors: analysis.factors || [],
      recommendations: analysis.recommendations || [],
      confidence: analysis.confidence || 0.5,
      createdAt: new Date(),
    };
  }

  // Generate portfolio insights using AI (server-side only)
  async generatePortfolioInsights(vendors: any[], metrics: any[]): Promise<any[]> {
    if (!this.zai) return [];

    const prompt = `
      Analyze this TPRM portfolio data and generate actionable insights:
      
      Metrics Summary:
      ${metrics.map((m: any) => `- ${m.name}: ${m.value.toFixed(1)} ${m.unit} (trend: ${m.trend})`).join('\n')}
      
      Vendor Summary:
      - Total vendors: ${vendors.length}
      - High risk: ${vendors.filter((v: any) => v.riskLevel === 'HIGH').length}
      - Medium risk: ${vendors.filter((v: any) => v.riskLevel === 'MEDIUM').length}
      - Low risk: ${vendors.filter((v: any) => v.riskLevel === 'LOW').length}
      - Average score: ${vendors.reduce((sum: number, v: any) => sum + (v.currentScore || 0), 0) / vendors.length}
      
      Generate 3-5 high-impact insights with:
      1. Type (opportunity/risk/efficiency/compliance)
      2. Title and description
      3. Impact and effort assessment
      4. Actionable steps
      5. Expected KPI impact
      
      Format as JSON array.
    `;

    try {
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a TPRM business analyst. Provide actionable insights for portfolio optimization.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
      });

      const response = completion.choices[0]?.message?.content || '[]';
      const insightsData = JSON.parse(response);

      return insightsData.map((insight: any, index: number) => ({
        id: `insight_${Date.now()}_${index}`,
        type: insight.type || 'opportunity',
        title: insight.title || 'Untitled Insight',
        description: insight.description || 'No description available',
        impact: insight.impact || 'medium',
        effort: insight.effort || 'medium',
        timeframe: insight.timeframe || '30 days',
        actionableSteps: insight.actionableSteps || [],
        stakeholders: insight.stakeholders || ['TPRM Team'],
        kpiImpact: insight.kpiImpact || [],
        createdAt: new Date(),
      }));
    } catch (error) {
      console.error('Failed to generate portfolio insights:', error);
      return [];
    }
  }

  // Generate compliance report using AI (server-side only)
  async generateComplianceReport(vendors: any[], period: string): Promise<any> {
    if (!this.zai) return null;

    const prompt = `
      Generate a comprehensive compliance report for this TPRM portfolio:
      
      Period: ${period}
      Vendor Data:
      - Total vendors: ${vendors.length}
      - High risk: ${vendors.filter((v: any) => v.riskLevel === 'HIGH').length}
      - Medium risk: ${vendors.filter((v: any) => v.riskLevel === 'MEDIUM').length}
      - Low risk: ${vendors.filter((v: any) => v.riskLevel === 'LOW').length}
      - Average score: ${vendors.reduce((sum: number, v: any) => sum + (v.currentScore || 0), 0) / vendors.length}
      
      Generate a compliance report with:
      1. Overall score (0-100)
      2. Framework scores (SOC2, ISO27001, PCI, etc.)
      3. Gaps and recommendations
      4. Vendor breakdown by tier
      5. Trend analysis
      
      Format as JSON.
    `;

    try {
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a compliance expert. Generate comprehensive compliance reports for TPRM.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.2,
      });

      const response = completion.choices[0]?.message?.content || '{}';
      const reportData = JSON.parse(response);

      return {
        id: `report_${Date.now()}`,
        period,
        overallScore: reportData.overallScore || 85,
        frameworkScores: reportData.frameworkScores || [],
        vendorBreakdown: reportData.vendorBreakdown || [],
        trends: reportData.trends || [],
        generatedAt: new Date(),
      };
    } catch (error) {
      console.error('Failed to generate compliance report:', error);
      return null;
    }
  }
}

// Singleton instance
export const serverAnalyticsEngine = new ServerAnalyticsEngine();

// API route handlers
export async function POST(request: Request) {
  try {
    const { action, data } = await request.json();

    switch (action) {
      case 'predictRisk':
        if (!data.vendor) {
          return Response.json({ error: 'Vendor data required' }, { status: 400 });
        }
        const prediction = await serverAnalyticsEngine.predictVendorRisk(data.vendor);
        return Response.json({ prediction });

      case 'generateInsights':
        if (!data.vendors || !data.metrics) {
          return Response.json({ error: 'Vendors and metrics required' }, { status: 400 });
        }
        const insights = await serverAnalyticsEngine.generatePortfolioInsights(data.vendors, data.metrics);
        return Response.json({ insights });

      case 'generateReport':
        if (!data.vendors || !data.period) {
          return Response.json({ error: 'Vendors and period required' }, { status: 400 });
        }
        const report = await serverAnalyticsEngine.generateComplianceReport(data.vendors, data.period);
        return Response.json({ report });

      default:
        return Response.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Analytics API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}