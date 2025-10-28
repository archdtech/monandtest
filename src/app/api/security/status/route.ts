import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCassidySecurityStatus } from "@/lib/cassidy-ai";
import { getKnowledgeBaseManager } from "@/lib/knowledge-base-manager";
import { isClerkConfigured } from "@/lib/auth-config";

export async function GET(request: NextRequest) {
  try {
    // Only check auth if Clerk is configured
    if (isClerkConfigured()) {
      const session = await auth();
      if (!session.userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // Get security status from all components
    const cassidyStatus = getCassidySecurityStatus();
    const kbManager = getKnowledgeBaseManager();
    const kbStats = kbManager.getStats();

    // Overall security assessment
    const securityIssues = [
      ...cassidyStatus.keyManager.securityIssues,
      ...(cassidyStatus.rateLimiter.circuitBreaker.state === 'OPEN' ? ['Circuit breaker is OPEN'] : []),
      ...(kbStats.documentsExpiring > 0 ? [`${kbStats.documentsExpiring} documents expiring soon`] : [])
    ];

    const overallStatus = {
      secure: securityIssues.length === 0,
      level: securityIssues.length === 0 ? 'HEALTHY' : 
             securityIssues.length <= 2 ? 'WARNING' : 'CRITICAL',
      issues: securityIssues,
      lastChecked: new Date().toISOString()
    };

    return NextResponse.json({
      success: true,
      overall: overallStatus,
      components: {
        cassidyAI: cassidyStatus,
        knowledgeBase: kbStats
      },
      recommendations: generateRecommendations(overallStatus, cassidyStatus, kbStats)
    });

  } catch (error) {
    console.error("Security status check failed:", error);
    return NextResponse.json(
      { error: "Failed to get security status" },
      { status: 500 }
    );
  }
}

function generateRecommendations(
  overallStatus: any,
  cassidyStatus: any,
  kbStats: any
): string[] {
  const recommendations: string[] = [];

  // Key management recommendations
  if (cassidyStatus.keyManager.securityIssues.some((issue: string) => 
    issue.includes('approaching usage limit'))) {
    recommendations.push('Consider rotating API key soon');
  }

  if (cassidyStatus.keyManager.securityIssues.some((issue: string) => 
    issue.includes('expires within 24 hours'))) {
    recommendations.push('API key expires soon - rotate immediately');
  }

  // Rate limiting recommendations
  if (cassidyStatus.rateLimiter.circuitBreaker.state === 'OPEN') {
    recommendations.push('Circuit breaker is open - check API connectivity');
  }

  if (cassidyStatus.rateLimiter.rateLimiter.tokensRemaining < 2) {
    recommendations.push('Rate limit tokens running low - consider reducing request frequency');
  }

  // Knowledge base recommendations
  if (kbStats.averageRelevanceScore < 0.5) {
    recommendations.push('Knowledge base relevance is low - consider document cleanup');
  }

  if (kbStats.documentsExpiring > 10) {
    recommendations.push('Many documents expiring soon - run knowledge base cleanup');
  }

  if (kbStats.storageUsed > 80 * 1024 * 1024) { // 80MB
    recommendations.push('Knowledge base storage is high - consider cleanup');
  }

  // Output monitoring recommendations
  if (cassidyStatus.outputMonitor.hallucinationDetections > 5) {
    recommendations.push('High hallucination detection rate - review prompt quality');
  }

  if (cassidyStatus.outputMonitor.averageConfidence < 0.7) {
    recommendations.push('Low average confidence - review extraction quality');
  }

  if (recommendations.length === 0) {
    recommendations.push('All systems operating normally');
  }

  return recommendations;
}