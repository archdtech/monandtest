import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { isDemoMode, isClerkConfigured } from "@/lib/auth-config";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Only check auth if Clerk is configured and we're not in demo mode
    if (isClerkConfigured() && !isDemoMode) {
      const session = await auth();
      const userId = session.userId;
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json();
    const { status, notes } = body;

    if (!status) {
      return NextResponse.json({ 
        error: "Status is required" 
      }, { status: 400 });
    }

    // Update exception
    const exception = await db.exception.update({
      where: { id: params.id },
      data: {
        status,
        notes: notes || undefined,
        updatedAt: new Date(),
        // Set resolved timestamp if status is resolved
        ...(status === "RESOLVED" && { resolvedAt: new Date() }),
      },
    });

    return NextResponse.json({
      success: true,
      exception,
    });

  } catch (error) {
    console.error("Failed to update exception:", error);
    return NextResponse.json(
      { error: "Failed to update exception" },
      { status: 500 }
    );
  }
}