import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { RulesEngine, defaultPolicyPack } from "@/lib/rules-engine";
import { isDemoMode, isClerkConfigured } from "@/lib/auth-config";

export async function POST(request: NextRequest) {
  try {
    let userId: string | null = null;
    
    // Only check auth if Clerk is configured and we're not in demo mode
    if (isClerkConfigured() && !isDemoMode) {
      const session = await auth();
      userId = session.userId || null;
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json();
    const { vendorId, reviewType, policyPackId } = body;

    if (!vendorId || !reviewType) {
      return NextResponse.json({ 
        error: "Missing required fields: vendorId, reviewType" 
      }, { status: 400 });
    }

    // In demo mode, return mock evaluation results
    if (isDemoMode) {
      // Simulate evaluation delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      const mockResults = [
        {
          ruleId: "SOC_RECENCY",
          outcome: "FAIL",
          severity: "P2",
          weight: 10,
          details: "SOC2 report is 14 months old (12 month requirement)",
          evidence: ["document.coverage_end", "review.date"]
        },
        {
          ruleId: "COI_ACTIVE_AT_REVIEW",
          outcome: "PASS",
          severity: "P1",
          weight: 20,
          details: "COI coverage is active at review time",
          evidence: ["document.effective_date", "document.expiry_date", "review.date"]
        },
        {
          ruleId: "COI_MIN_AGGREGATE",
          outcome: "FAIL",
          severity: "P1",
          weight: 15,
          details: "COI aggregate coverage $5M is below required $10M for High tier",
          evidence: ["document.coverage.aggregate", "policy.defaults.coi_min_aggregate"]
        },
        {
          ruleId: "REQUIRED_DOCS_PRESENT",
          outcome: "PASS",
          severity: "P1",
          weight: 20,
          details: "All required documents are present for Ongoing review",
          evidence: ["vendor.documents", "required_docs(review.type, vendor.declared_tier)"]
        }
      ];

      const overallScore = 72;
      const hardStops = ["COI_MIN_AGGREGATE"];

      return NextResponse.json({
        success: true,
        reviewId: `demo-review-${Date.now()}`,
        score: overallScore,
        totalRules: mockResults.length,
        passedRules: mockResults.filter(r => r.outcome === "PASS").length,
        failedRules: mockResults.filter(r => r.outcome === "FAIL").length,
        hardStops: hardStops.length,
        results: mockResults,
        message: "Evaluation completed (Demo Mode)"
      });
    }

    // Get vendor information
    const vendor = await db.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: true
      }
    });

    if (!vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    // Create review record
    const review = await db.review.create({
      data: {
        vendorId,
        type: reviewType,
        reviewDate: new Date(),
        reviewerId: isDemoMode ? "demo-user" : userId,
        status: "IN_PROGRESS"
      }
    });

    // Initialize rules engine
    const rulesEngine = new RulesEngine(defaultPolicyPack);

    // Evaluate rules for each document
    const allResults: any[] = [];
    
    for (const document of vendor.documents) {
      const context = {
        vendor,
        document,
        review: {
          id: review.id,
          type: reviewType,
          date: review.reviewDate
        },
        policy: defaultPolicyPack,
        documents: vendor.documents
      };

      const results = await rulesEngine.evaluateRules(context);
      allResults.push(...results);

      // Save rule results to database
      for (const result of results) {
        await db.ruleResult.create({
          data: {
            ruleId: result.ruleId,
            reviewId: review.id,
            vendorId,
            documentId: document.id,
            state: "VALID_AT_REVIEW",
            outcome: result.outcome,
            severity: result.severity,
            weight: result.weight,
            details: result.details,
            evidenceRefs: result.evidence
          }
        });

        // Create exceptions for failed rules
        if (result.outcome === "FAIL") {
          await db.exception.create({
            data: {
              ruleResultId: result.ruleId, // This would be the actual rule result ID
              severity: result.severity,
              dueDate: calculateDueDate(result.severity),
              status: "OPEN",
              vendorId,
              reviewId: review.id
            }
          });
        }
      }
    }

    // Calculate overall score
    const overallScore = rulesEngine.calculateScore(allResults);
    const hardStops = rulesEngine.getHardStops(allResults);

    // Update review with results
    await db.review.update({
      where: { id: review.id },
      data: {
        score: overallScore,
        status: hardStops.length > 0 ? "FAILED" : "COMPLETED",
        durationMs: Date.now() - review.createdAt.getTime()
      }
    });

    return NextResponse.json({
      success: true,
      reviewId: review.id,
      score: overallScore,
      totalRules: allResults.length,
      passedRules: allResults.filter(r => r.outcome === "PASS").length,
      failedRules: allResults.filter(r => r.outcome === "FAIL").length,
      hardStops: hardStops.length,
      results: allResults
    });

  } catch (error) {
    console.error("Review evaluation error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate review" },
      { status: 500 }
    );
  }
}

function calculateDueDate(severity: string): Date {
  const now = new Date();
  switch (severity) {
    case "P1":
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    case "P2":
      return new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days
    case "P3":
      return new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000); // 120 days
    default:
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
}