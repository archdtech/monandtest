import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { performanceMonitor } from '@/lib/performance';
import { jobQueue } from '@/lib/job-queue';
import { documentCache, vendorCache, ruleCache, reportCache } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const metric = searchParams.get('metric');
    const timeWindow = searchParams.get('timeWindow') ? parseInt(searchParams.get('timeWindow')!) : undefined;

    // Get performance metrics
    let performanceData;
    if (metric) {
      performanceData = {
        name: metric,
        stats: performanceMonitor.getStats(metric, timeWindow),
        recent: performanceMonitor.getMetrics(metric, 100),
      };
    } else {
      // Get all metric names
      const allMetrics = performanceMonitor.getMetrics();
      const metricNames = [...new Set(allMetrics.map(m => m.name))];
      
      performanceData = {
        summary: metricNames.map(name => ({
          name,
          stats: performanceMonitor.getStats(name, timeWindow),
        })),
        recent: allMetrics.slice(-100),
      };
    }

    // Get job queue stats
    const jobStats = jobQueue.getStats();

    // Get cache stats
    const cacheStats = {
      documents: {
        size: await documentCache.size(),
      },
      vendors: {
        size: await vendorCache.size(),
      },
      rules: {
        size: await ruleCache.size(),
      },
      reports: {
        size: await reportCache.size(),
      },
    };

    // Get system metrics
    const systemMetrics = {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      platform: process.platform,
      nodeVersion: process.version,
    };

    return NextResponse.json({
      performance: performanceData,
      jobQueue: jobStats,
      cache: cacheStats,
      system: systemMetrics,
      timestamp: new Date().toISOString(),
    });
    
  } catch (error) {
    console.error('Performance API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Clear performance metrics
    performanceMonitor.clear();

    // Clear caches
    await Promise.all([
      documentCache.clear(),
      vendorCache.clear(),
      ruleCache.clear(),
      reportCache.clear(),
    ]);

    return NextResponse.json({
      message: 'Performance metrics and caches cleared successfully',
    });
    
  } catch (error) {
    console.error('Performance clear error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}