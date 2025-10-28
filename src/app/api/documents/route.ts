import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { z } from 'zod';
import { documentCache, cacheKeys } from '@/lib/cache';
import { withPerformanceMonitoring } from '@/lib/performance';

// Query schema for document listing
const DocumentQuerySchema = z.object({
  vendor_id: z.string().optional(),
  type: z.enum(['COI', 'SOC2', 'ISO27001', 'PCI', 'CONTRACT', 'POLICY', 'DD_WORKSHEET', 'TERMINATION_PACK']).optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  search: z.string().optional(),
});

// Document creation schema
const DocumentCreateSchema = z.object({
  vendor_id: z.string(),
  type: z.enum(['COI', 'SOC2', 'ISO27001', 'PCI', 'CONTRACT', 'POLICY', 'DD_WORKSHEET', 'TERMINATION_PACK']),
  file_name: z.string(),
  file_size: z.number(),
  file_type: z.string(),
  sha256: z.string(),
  effective_date: z.string().optional(),
  expiry_date: z.string().optional(),
  issuer: z.string().optional(),
  coverage: z.object({
    aggregate: z.string().optional(),
    sublimits: z.array(z.string()).optional(),
  }).optional(),
  metadata: z.record(z.any()).optional(),
});

// GET /api/documents - List documents
export const GET = withPerformanceMonitoring(
  'documents.list',
  async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = DocumentQuerySchema.parse(Object.fromEntries(searchParams));

    // Generate cache key
    const cacheKey = cacheKeys.documents(JSON.stringify(query));
    
    // Try cache first
    const cached = await documentCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const where: any = {};

    if (query.vendor_id) {
      where.vendor_id = query.vendor_id;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.search) {
      where.OR = [
        { file_name: { contains: query.search, mode: 'insensitive' } },
        { issuer: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [documents, total] = await Promise.all([
      db.document.findMany({
        where,
        include: {
          vendor: {
            select: {
              id: true,
              name: true,
              declared_tier: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: query.limit,
      }),
      db.document.count({ where }),
    ]);

    const result = {
      documents,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };

    // Cache the result for 5 minutes
    await documentCache.set(cacheKey, result, 300);
    
    return NextResponse.json(result);
  }
);

// POST /api/documents - Create document record
export const POST = withPerformanceMonitoring(
  'documents.create',
  async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = DocumentCreateSchema.parse(body);

    // Check if document with same SHA256 already exists
    const existingDoc = await db.document.findUnique({
      where: { sha256: validatedData.sha256 },
    });

    if (existingDoc) {
      return NextResponse.json(
        { error: 'Document already exists', document_id: existingDoc.id },
        { status: 409 }
      );
    }

    // Verify vendor exists
    const vendor = await db.vendor.findUnique({
      where: { id: validatedData.vendor_id },
    });

    if (!vendor) {
      return NextResponse.json(
        { error: 'Vendor not found' },
        { status: 404 }
      );
    }

    // Create document record
    const document = await db.document.create({
      data: {
        vendor_id: validatedData.vendor_id,
        type: validatedData.type,
        file_name: validatedData.file_name,
        file_size: validatedData.file_size,
        file_type: validatedData.file_type,
        sha256: validatedData.sha256,
        effective_date: validatedData.effective_date ? new Date(validatedData.effective_date) : null,
        expiry_date: validatedData.expiry_date ? new Date(validatedData.expiry_date) : null,
        issuer: validatedData.issuer,
        coverage: validatedData.coverage || {},
        metadata: validatedData.metadata || {},
        confidence: 0, // Will be updated after processing
        raw_blob_uri: `documents/${validatedData.sha256}`,
        created_by: userId,
        updated_by: userId,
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

    // Clear relevant caches
    await documentCache.clear();

    // Trigger document processing (async)
    // TODO: Queue background job for OCR and extraction
    // await queueDocumentProcessing(document.id);

    return NextResponse.json({
      document,
      message: 'Document created successfully',
    }, { status: 201 });
  }
);