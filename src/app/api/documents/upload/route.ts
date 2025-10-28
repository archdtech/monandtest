import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { createHash } from "crypto";
import { getCassidyProcessor, CassidyDocument } from "@/lib/cassidy-ai";
import { readFile } from "fs/promises";
import { isDemoMode, isClerkConfigured } from "@/lib/auth-config";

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
      const formData = await request.formData();
      const file = formData.get("file") as File;
      const vendorId = formData.get("vendorId") as string;
      const documentType = formData.get("documentType") as string;
      const effectiveDate = formData.get("effectiveDate") as string;
      const expiryDate = formData.get("expiryDate") as string;
      const issuer = formData.get("issuer") as string;
      const coverageAmount = formData.get("coverageAmount") as string;

      if (!file) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }

      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockDocument = {
        id: `demo-doc-${Date.now()}`,
        vendorId,
        type: documentType,
        sha256: `demo-hash-${Date.now()}`,
        effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        issuer: issuer || null,
        confidence: 0.95,
        rawBlobUri: `/uploads/demo/${file.name}`,
        extractedData: {
          fileName: file.name,
          fileSize: file.size,
          extractedFields: {
            document_type: documentType,
            issuer: issuer || "Demo Insurance Co",
            effective_date: effectiveDate || new Date().toISOString().split('T')[0],
            expiry_date: expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          },
          confidence: 0.95,
          extractedAt: new Date().toISOString(),
        },
        coverage: coverageAmount && documentType === "COI" ? {
          aggregate: coverageAmount,
          currency: "USD"
        } : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      return NextResponse.json({
        success: true,
        documentId: mockDocument.id,
        document: mockDocument,
        message: "Document uploaded successfully (Demo Mode)"
      });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const vendorId = formData.get("vendorId") as string;
    const documentType = formData.get("documentType") as string;
    const effectiveDate = formData.get("effectiveDate") as string;
    const expiryDate = formData.get("expiryDate") as string;
    const issuer = formData.get("issuer") as string;
    const coverageAmount = formData.get("coverageAmount") as string;
    const notes = formData.get("notes") as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), "uploads");
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory already exists
    }

    // Generate unique filename with hash
    const fileBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);
    const fileHash = createHash("sha256").update(buffer).digest("hex");
    const fileExtension = file.name.split(".").pop();
    const fileName = `${fileHash}.${fileExtension}`;
    const filePath = join(uploadsDir, fileName);

    // Save file to disk
    await writeFile(filePath, buffer);

    // Parse coverage amount if provided
    let coverage: any = undefined;
    if (coverageAmount && documentType === "COI") {
      coverage = {
        aggregate: coverageAmount,
        currency: "USD"
      };
    }

    // Create document record in database
    const document = await db.document.create({
      data: {
        vendorId,
        type: documentType as any,
        sha256: fileHash,
        effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        issuer: issuer || null,
        rawBlobUri: filePath,
        coverage,
        extractedData: {
          fileName: file.name,
          fileSize: file.size,
          notes: notes || undefined,
          uploadedAt: new Date().toISOString()
        },
        confidence: 0.5 // Initial confidence, will be updated after processing
      }
    });

    // Trigger async document processing with CassidyAI
    processDocumentWithCassidy(document.id, filePath, documentType)
      .then(() => {
        console.log(`Document ${document.id} processed successfully`);
      })
      .catch((error) => {
        console.error(`Failed to process document ${document.id}:`, error);
      });

    return NextResponse.json({
      success: true,
      documentId: document.id,
      message: "Document uploaded successfully and is being processed"
    });

  } catch (error) {
    console.error("Document upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    );
  }
}

async function processDocumentWithCassidy(documentId: string, filePath: string, documentType: string) {
  try {
    // Read the file
    const fileContent = await readFile(filePath, "utf-8");
    
    // Get CassidyAI processor
    const processor = getCassidyProcessor();
    
    // Prepare document for processing
    const cassidyDocument: CassidyDocument = {
      id: documentId,
      content: fileContent,
      metadata: {
        fileName: filePath.split("/").pop() || "unknown",
        fileType: filePath.split(".").pop() || "unknown",
        size: fileContent.length
      }
    };

    // Process document with CassidyAI
    const extractionResult = await processor.processDocument(cassidyDocument, documentType);
    
    // Validate extraction
    const validation = processor.validateExtraction(extractionResult, documentType);
    
    // Update document with extraction results
    await db.document.update({
      where: { id: documentId },
      data: {
        extractedData: {
          fileName: cassidyDocument.metadata.fileName,
          extractedFields: extractionResult.fields,
          confidence: extractionResult.confidence,
          documentType: extractionResult.documentType,
          extractedAt: extractionResult.extractedAt,
          processingTime: extractionResult.processingTime,
          validation,
          rawExtraction: extractionResult
        },
        confidence: extractionResult.confidence,
        // Update dates if extracted and not already set
        ...(extractionResult.fields.effective_date && {
          effectiveDate: new Date(extractionResult.fields.effective_date)
        }),
        ...(extractionResult.fields.expiry_date && {
          expiryDate: new Date(extractionResult.fields.expiry_date)
        }),
        // Update coverage if extracted
        ...(extractionResult.fields.aggregate_limits && {
          coverage: {
            aggregate: extractionResult.fields.aggregate_limits,
            currency: "USD"
          }
        }),
        // Update issuer if extracted
        ...(extractionResult.fields.insurance_company && {
          issuer: extractionResult.fields.insurance_company
        })
      }
    });

    console.log(`Document ${documentId} processed successfully with confidence ${extractionResult.confidence}`);
    
  } catch (error) {
    console.error(`Failed to process document ${documentId}:`, error);
    
    // Update document with error information
    try {
      await db.document.update({
        where: { id: documentId },
        data: {
          extractedData: {
            processingError: error instanceof Error ? error.message : "Unknown processing error",
            processedAt: new Date().toISOString()
          },
          confidence: 0.1 // Low confidence for failed processing
        }
      });
    } catch (updateError) {
      console.error(`Failed to update document ${documentId} with error info:`, updateError);
    }
    
    throw error;
  }
}