import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { isDemoMode, isClerkConfigured } from "@/lib/auth-config";

export async function GET(request: NextRequest) {
  try {
    // Only check auth if Clerk is configured and we're not in demo mode
    if (isClerkConfigured() && !isDemoMode) {
      const session = await auth();
      const userId = session.userId;
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // If in demo mode, return mock data
    if (isDemoMode) {
      const mockExceptions = [
        {
          id: "demo-exception-1",
          ruleResultId: "demo-rule-1",
          severity: "P1",
          dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          status: "OPEN",
          notes: "COI coverage insufficient for high-tier vendor",
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          vendor: {
            id: "demo-vendor-1",
            name: "Acme Corporation",
            declaredTier: "HIGH",
          },
          ruleResult: {
            ruleId: "COI_MIN_AGGREGATE",
            details: "COI aggregate coverage $5M is below required $10M for High tier",
            outcome: "FAIL",
          },
          review: {
            id: "demo-review-1",
            type: "ONGOING",
            reviewDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          },
          owner: {
            name: "John Analyst",
            email: "john@company.com",
          },
        },
        {
          id: "demo-exception-2",
          ruleResultId: "demo-rule-2",
          severity: "P2",
          dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          status: "IN_PROGRESS",
          notes: "SOC report expired but was valid at review time",
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          vendor: {
            id: "demo-vendor-2",
            name: "Tech Solutions Inc",
            declaredTier: "MEDIUM",
          },
          ruleResult: {
            ruleId: "SOC_RECENCY",
            details: "SOC2 report is 14 months old (12 month requirement)",
            outcome: "FAIL",
          },
          review: {
            id: "demo-review-2",
            type: "ONGOING",
            reviewDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
          owner: {
            name: "Sarah Analyst",
            email: "sarah@company.com",
          },
        },
        {
          id: "demo-exception-3",
          ruleResultId: "demo-rule-3",
          severity: "P3",
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          status: "OPEN",
          notes: "Missing required document for onboarding",
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          vendor: {
            id: "demo-vendor-3",
            name: "Global Services LLC",
            declaredTier: "LOW",
          },
          ruleResult: {
            ruleId: "REQUIRED_DOCS_PRESENT",
            details: "Policy document missing for onboarding review",
            outcome: "FAIL",
          },
          review: {
            id: "demo-review-3",
            type: "ONBOARDING",
            reviewDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
          owner: {
            name: "Mike Analyst",
            email: "mike@company.com",
          },
        },
      ];

      return NextResponse.json({
        success: true,
        exceptions: mockExceptions,
      });
    }

    const exceptions = await db.exception.findMany({
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            declaredTier: true,
          },
        },
        ruleResult: {
          select: {
            ruleId: true,
            details: true,
            outcome: true,
          },
        },
        review: {
          select: {
            id: true,
            type: true,
            reviewDate: true,
          },
        },
        owner: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      exceptions,
    });

  } catch (error) {
    console.error("Failed to fetch exceptions:", error);
    return NextResponse.json(
      { error: "Failed to fetch exceptions" },
      { status: 500 }
    );
  }
}