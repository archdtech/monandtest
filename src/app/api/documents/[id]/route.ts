import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { z } from 'zod';

// Document update schema
const DocumentUpdateSchema = z.object({
  effective_date: z.string().optional(),
  expiry_date: z.string().optional(),
  issuer: z.string().optional(),
  coverage: z.object({
    aggregate: z.string().optional(),
    sublimits: z.array(z.string()).optional(),
  }).optional(),
  metadata: z.record(z.any()).optional(),
  confidence: z.number().min(0).max(100).optional(),
});

// GET /api/documents/[id] - Get document details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const document = await db.document.findUnique({
      where: { id: params.id },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            declared_tier: true,
            owner: true,
          },
        },
        rule_results: {
          include: {
            rule: {
              select: {
                id: true,
                title: true,
                family: true,
              },
            },
          },
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ document });
    
  } catch (error) {
    console.error('Document retrieval error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/documents/[id] - Update document metadata
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = DocumentUpdateSchema.parse(body);

    // Check if document exists
    const existingDoc = await db.document.findUnique({
      where: { id: params.id },
    });

    if (!existingDoc) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    // Update document
    const document = await db.document.update({
      where: { id: params.id },
      data: {
        effective_date: validatedData.effective_date ? new Date(validatedData.effective_date) : undefined,
        expiry_date: validatedData.expiry_date ? new Date(validatedData.expiry_date) : undefined,
        issuer: validatedData.issuer,
        coverage: validatedData.coverage,
        metadata: validatedData.metadata,
        confidence: validatedData.confidence,
        updated_by: userId,
        updated_at: new Date(),
      },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            declared_tier: true,
          },
        },
      },
    });

    return NextResponse.json({
      document,
      message: 'Document updated successfully',
    });
    
  } catch (error) {
    console.error('Document update error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/documents/[id] - Delete document
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if document exists
    const existingDoc = await db.document.findUnique({
      where: { id: params.id },
      include: {
        rule_results: true,
      },
    });

    if (!existingDoc) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    // Check if document is referenced by active reviews
    const activeReviews = await db.ruleResult.findMany({
      where: {
        document_id: params.id,
        review: {
          status: 'ACTIVE',
        },
      },
    });

    if (activeReviews.length > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete document referenced by active reviews',
          active_reviews_count: activeReviews.length,
        },
        { status: 409 }
      );
    }

    // Delete document and related data
    await db.document.delete({
      where: { id: params.id },
    });

    // TODO: Delete actual file from storage
    // await deleteFileFromStorage(existingDoc.raw_blob_uri);

    return NextResponse.json({
      message: 'Document deleted successfully',
    });
    
  } catch (error) {
    console.error('Document deletion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}