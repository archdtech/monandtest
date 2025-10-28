import { NextRequest, NextResponse } from 'next/server';
import { serverAnalyticsEngine } from '@/lib/analytics-engine-server';

export async function POST(request: NextRequest) {
  try {
    const { action, data } = await request.json();

    switch (action) {
      case 'predictRisk':
        if (!data.vendor) {
          return NextResponse.json({ error: 'Vendor data required' }, { status: 400 });
        }
        const prediction = await serverAnalyticsEngine.predictVendorRisk(data.vendor);
        return NextResponse.json({ prediction });

      case 'generateInsights':
        if (!data.vendors || !data.metrics) {
          return NextResponse.json({ error: 'Vendors and metrics required' }, { status: 400 });
        }
        const insights = await serverAnalyticsEngine.generatePortfolioInsights(data.vendors, data.metrics);
        return NextResponse.json({ insights });

      case 'generateReport':
        if (!data.vendors || !data.period) {
          return NextResponse.json({ error: 'Vendors and period required' }, { status: 400 });
        }
        const report = await serverAnalyticsEngine.generateComplianceReport(data.vendors, data.period);
        return NextResponse.json({ report });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Analytics API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}