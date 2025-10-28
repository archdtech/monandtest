import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { DSLParser } from "@/lib/dsl-parser";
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
    const { policyPack, dslContent } = body;

    if (!policyPack || !dslContent) {
      return NextResponse.json({ 
        error: "Missing required fields: policyPack, dslContent" 
      }, { status: 400 });
    }

    // Validate the DSL content
    const { errors } = DSLParser.parse(dslContent);
    if (errors.some(e => e.severity === 'error')) {
      return NextResponse.json({ 
        error: "Invalid DSL content", 
        validationErrors: errors 
      }, { status: 400 });
    }

    // In demo mode, return success without saving
    if (isDemoMode) {
      return NextResponse.json({
        success: true,
        message: "Policy saved successfully (Demo Mode)",
        policyPack: {
          id: `demo-policy-${Date.now()}`,
          version: policyPack.version,
          name: policyPack.id,
          description: policyPack.metadata.description,
          isActive: true,
          createdAt: new Date().toISOString()
        }
      });
    }

    // Save policy pack to database
    const savedPolicy = await db.policyPack.create({
      data: {
        version: policyPack.version,
        name: policyPack.id,
        description: policyPack.metadata.description,
        ownerId: isDemoMode ? "demo-user" : userId,
        dslBlob: dslContent,
        changelog: `Policy created/updated on ${new Date().toISOString()}`,
        isActive: true
      }
    });

    return NextResponse.json({
      success: true,
      message: "Policy saved successfully",
      policyPack: savedPolicy
    });

  } catch (error) {
    console.error("Policy save error:", error);
    return NextResponse.json(
      { error: "Failed to save policy" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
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

    // In demo mode, return mock policies
    if (isDemoMode) {
      const mockPolicies = [
        {
          id: "demo-policy-1",
          version: "1.0.0",
          name: "corp-default-2025-10",
          description: "Default corporate TPRM QA policy for onboarding & ongoing diligence",
          owner: {
            name: "Risk Team",
            email: "risk-team@company.com"
          },
          isActive: true,
          createdAt: new Date().toISOString()
        },
        {
          id: "demo-policy-2",
          version: "1.1.0",
          name: "high-risk-vendor-policy",
          description: "Enhanced policy for high-risk vendor assessments",
          owner: {
            name: "Risk Team",
            email: "risk-team@company.com"
          },
          isActive: false,
          createdAt: new Date().toISOString()
        }
      ];

      return NextResponse.json({
        success: true,
        policies: mockPolicies
      });
    }

    // Fetch policies from database
    const policies = await db.policyPack.findMany({
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      policies
    });

  } catch (error) {
    console.error("Policy fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch policies" },
      { status: 500 }
    );
  }
}