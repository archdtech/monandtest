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
      const mockVendors = [
        {
          id: "demo-vendor-1",
          name: "Acme Corporation",
          declaredTier: "HIGH",
          ownerId: "demo-user-1",
          createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          attributes: {
            data_types: ["PII", "PHI"],
            volume: "High",
            geos: ["US", "EU"],
            criticality: "High"
          },
          owner: {
            id: "demo-user-1",
            name: "John Analyst",
            email: "john@company.com",
          },
          documents: [
            {
              id: "demo-doc-1",
              type: "COI",
              effectiveDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              expiryDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000).toISOString(),
              confidence: 0.95,
            },
            {
              id: "demo-doc-2",
              type: "SOC2",
              effectiveDate: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString(),
              expiryDate: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
              confidence: 0.88,
            }
          ],
          _count: {
            reviews: 3,
            exceptions: 2,
          },
        },
        {
          id: "demo-vendor-2",
          name: "Tech Solutions Inc",
          declaredTier: "MEDIUM",
          ownerId: "demo-user-2",
          createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
          attributes: {
            data_types: ["Email"],
            volume: "Medium",
            geos: ["US"],
            criticality: "Medium"
          },
          owner: {
            id: "demo-user-2",
            name: "Sarah Analyst",
            email: "sarah@company.com",
          },
          documents: [
            {
              id: "demo-doc-3",
              type: "SOC2",
              effectiveDate: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000).toISOString(),
              expiryDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
              confidence: 0.92,
            }
          ],
          _count: {
            reviews: 2,
            exceptions: 1,
          },
        },
        {
          id: "demo-vendor-3",
          name: "Global Services LLC",
          declaredTier: "LOW",
          ownerId: "demo-user-3",
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          attributes: {
            data_types: ["Public"],
            volume: "Low",
            geos: ["US"],
            criticality: "Low"
          },
          owner: {
            id: "demo-user-3",
            name: "Mike Analyst",
            email: "mike@company.com",
          },
          documents: [
            {
              id: "demo-doc-4",
              type: "POLICY",
              effectiveDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
              expiryDate: null,
              confidence: 0.85,
            }
          ],
          _count: {
            reviews: 1,
            exceptions: 1,
          },
        },
      ];

      return NextResponse.json({
        success: true,
        vendors: mockVendors,
      });
    }

    const vendors = await db.vendor.findMany({
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        documents: {
          select: {
            id: true,
            type: true,
            effectiveDate: true,
            expiryDate: true,
            confidence: true,
          },
        },
        _count: {
          select: {
            reviews: true,
            exceptions: {
              where: {
                status: "OPEN",
              },
            },
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      vendors,
    });

  } catch (error) {
    console.error("Failed to fetch vendors:", error);
    return NextResponse.json(
      { error: "Failed to fetch vendors" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Only check auth if Clerk is configured and we're not in demo mode
    if (isClerkConfigured() && !isDemoMode) {
      const session = await auth();
      const userId = session.userId;
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // In demo mode, return a mock response
    if (isDemoMode) {
      const body = await request.json();
      const { name, declaredTier, attributes } = body;
      
      if (!name || !declaredTier) {
        return NextResponse.json({ 
          error: "Missing required fields: name, declaredTier" 
        }, { status: 400 });
      }

      const mockVendor = {
        id: `demo-vendor-${Date.now()}`,
        name,
        declaredTier,
        ownerId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        attributes: attributes || {},
        owner: null,
        documents: [],
        _count: {
          reviews: 0,
          exceptions: 0,
        },
      };

      return NextResponse.json({
        success: true,
        vendor: mockVendor,
      });
    }

    const body = await request.json();
    const { name, declaredTier, ownerId, attributes } = body;

    if (!name || !declaredTier) {
      return NextResponse.json({ 
        error: "Missing required fields: name, declaredTier" 
      }, { status: 400 });
    }

    const vendor = await db.vendor.create({
      data: {
        name,
        declaredTier,
        ownerId: ownerId || null,
        attributes: attributes || {},
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      vendor,
    });

  } catch (error) {
    console.error("Failed to create vendor:", error);
    return NextResponse.json(
      { error: "Failed to create vendor" },
      { status: 500 }
    );
  }
}