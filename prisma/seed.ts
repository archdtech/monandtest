import { PrismaClient } from '@prisma/client';
import { UserRole, VendorTier, DocumentType, ReviewType, ReviewStatus, RuleOutcome, Severity, ExceptionStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with sample TPRM data...');

  // Create sample users
  const users = await Promise.all([
    prisma.user.create({
      data: {
        clerkId: 'user_1',
        email: 'admin@company.com',
        name: 'Admin User',
        role: UserRole.ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        clerkId: 'user_2',
        email: 'analyst@company.com',
        name: 'Analyst User',
        role: UserRole.ANALYST,
      },
    }),
    prisma.user.create({
      data: {
        clerkId: 'user_3',
        email: 'vendor-owner@company.com',
        name: 'Vendor Owner',
        role: UserRole.VENDOR_OWNER,
      },
    }),
  ]);

  console.log('✅ Created users');

  // Create sample vendors
  const vendors = await Promise.all([
    prisma.vendor.create({
      data: {
        name: 'Acme Corporation',
        declaredTier: VendorTier.HIGH,
        ownerId: users[2].id,
        attributes: {
          data_types: ['PII', 'PHI'],
          volume: 'High',
          geos: ['US', 'EU'],
          criticality: 'High'
        },
      },
    }),
    prisma.vendor.create({
      data: {
        name: 'Tech Solutions Inc',
        declaredTier: VendorTier.MEDIUM,
        ownerId: users[2].id,
        attributes: {
          data_types: ['PII'],
          volume: 'Medium',
          geos: ['US'],
          criticality: 'Medium'
        },
      },
    }),
    prisma.vendor.create({
      data: {
        name: 'Global Services LLC',
        declaredTier: VendorTier.LOW,
        ownerId: users[2].id,
        attributes: {
          data_types: [],
          volume: 'Low',
          geos: ['US'],
          criticality: 'Low'
        },
      },
    }),
  ]);

  console.log('✅ Created vendors');

  // Create sample documents
  const documents = await Promise.all([
    // Acme Corporation documents
    prisma.document.create({
      data: {
        vendorId: vendors[0].id,
        type: DocumentType.SOC2,
        sha256: 'soc2_hash_1',
        effectiveDate: new Date('2024-01-01'),
        expiryDate: new Date('2025-01-01'),
        issuer: 'AICPA',
        confidence: 0.95,
        rawBlobUri: '/uploads/soc2_acme.pdf',
        extractedData: {
          fileName: 'SOC2_Acme_2024.pdf',
          coverage_end: '2024-12-31',
          report_type: 'Type II'
        },
        coverage: undefined,
      },
    }),
    prisma.document.create({
      data: {
        vendorId: vendors[0].id,
        type: DocumentType.COI,
        sha256: 'coi_hash_1',
        effectiveDate: new Date('2024-01-01'),
        expiryDate: new Date('2025-01-01'),
        issuer: 'Global Insurance Co',
        confidence: 0.90,
        rawBlobUri: '/uploads/coi_acme.pdf',
        extractedData: {
          fileName: 'COI_Acme_2024.pdf',
          policy_number: 'POL-2024-001'
        },
        coverage: {
          aggregate: '$10_000_000',
          currency: 'USD'
        },
      },
    }),
    // Tech Solutions documents
    prisma.document.create({
      data: {
        vendorId: vendors[1].id,
        type: DocumentType.ISO27001,
        sha256: 'iso_hash_1',
        effectiveDate: new Date('2024-03-01'),
        expiryDate: new Date('2025-03-01'),
        issuer: 'ISO Certification Body',
        confidence: 0.92,
        rawBlobUri: '/uploads/iso_techsolutions.pdf',
        extractedData: {
          fileName: 'ISO27001_TechSolutions_2024.pdf',
          certificate_number: 'ISO-2024-001'
        },
        coverage: undefined,
      },
    }),
    prisma.document.create({
      data: {
        vendorId: vendors[1].id,
        type: DocumentType.COI,
        sha256: 'coi_hash_2',
        effectiveDate: new Date('2024-02-01'),
        expiryDate: new Date('2025-02-01'),
        issuer: 'Tech Insurance Ltd',
        confidence: 0.88,
        rawBlobUri: '/uploads/coi_techsolutions.pdf',
        extractedData: {
          fileName: 'COI_TechSolutions_2024.pdf',
          policy_number: 'POL-2024-002'
        },
        coverage: {
          aggregate: '$5_000_000',
          currency: 'USD'
        },
      },
    }),
    // Global Services documents
    prisma.document.create({
      data: {
        vendorId: vendors[2].id,
        type: DocumentType.PCI,
        sha256: 'pci_hash_1',
        effectiveDate: new Date('2024-04-01'),
        expiryDate: new Date('2025-04-01'),
        issuer: 'PCI Security Standards Council',
        confidence: 0.85,
        rawBlobUri: '/uploads/pci_globalservices.pdf',
        extractedData: {
          fileName: 'PCI_GlobalServices_2024.pdf',
          compliance_level: 'Level 1'
        },
        coverage: undefined,
      },
    }),
  ]);

  console.log('✅ Created documents');

  // Create sample reviews
  const reviews = await Promise.all([
    prisma.review.create({
      data: {
        vendorId: vendors[0].id,
        type: ReviewType.ONBOARDING,
        reviewDate: new Date('2024-01-15'),
        reviewerId: users[1].id,
        status: ReviewStatus.COMPLETED,
        score: 85,
        durationMs: 45000,
      },
    }),
    prisma.review.create({
      data: {
        vendorId: vendors[1].id,
        type: ReviewType.ONGOING,
        reviewDate: new Date('2024-06-15'),
        reviewerId: users[1].id,
        status: ReviewStatus.COMPLETED,
        score: 92,
        durationMs: 38000,
      },
    }),
    prisma.review.create({
      data: {
        vendorId: vendors[2].id,
        type: ReviewType.ONGOING,
        reviewDate: new Date('2024-07-01'),
        reviewerId: users[1].id,
        status: ReviewStatus.IN_PROGRESS,
        score: null,
        durationMs: null,
      },
    }),
  ]);

  console.log('✅ Created reviews');

  // Create sample rule results
  const ruleResults = await Promise.all([
    // Acme Corporation - SOC2 Recency (PASS)
    prisma.ruleResult.create({
      data: {
        ruleId: 'SOC_RECENCY',
        reviewId: reviews[0].id,
        vendorId: vendors[0].id,
        documentId: documents[0].id,
        state: 'VALID_AT_REVIEW',
        outcome: RuleOutcome.PASS,
        severity: Severity.P2,
        weight: 10,
        details: 'SOC2 report is within 12 months recency requirement.',
        evidenceRefs: {
          'doc.coverage_end': {
            label: 'Coverage End Date',
            value: '2024-12-31'
          }
        },
      },
    }),
    // Acme Corporation - COI Active (PASS)
    prisma.ruleResult.create({
      data: {
        ruleId: 'COI_ACTIVE_AT_REVIEW',
        reviewId: reviews[0].id,
        vendorId: vendors[0].id,
        documentId: documents[1].id,
        state: 'VALID_AT_REVIEW',
        outcome: RuleOutcome.PASS,
        severity: Severity.P1,
        weight: 20,
        details: 'COI coverage is active on review date.',
        evidenceRefs: {
          'doc.effectiveDate': {
            label: 'Effective Date',
            value: '2024-01-01'
          },
          'doc.expiryDate': {
            label: 'Expiry Date',
            value: '2025-01-01'
          }
        },
      },
    }),
    // Tech Solutions - ISO Recency (PASS)
    prisma.ruleResult.create({
      data: {
        ruleId: 'SOC_RECENCY',
        reviewId: reviews[1].id,
        vendorId: vendors[1].id,
        documentId: documents[2].id,
        state: 'VALID_AT_REVIEW',
        outcome: RuleOutcome.PASS,
        severity: Severity.P2,
        weight: 10,
        details: 'ISO27001 certificate is within 12 months recency requirement.',
      },
    }),
    // Global Services - COI Missing (FAIL)
    prisma.ruleResult.create({
      data: {
        ruleId: 'REQUIRED_DOCS_PRESENT',
        reviewId: reviews[2].id,
        vendorId: vendors[2].id,
        state: 'VALID_AT_REVIEW',
        outcome: RuleOutcome.FAIL,
        severity: Severity.P1,
        weight: 20,
        details: 'One or more required documents missing for Ongoing review.',
      },
    }),
  ]);

  console.log('✅ Created rule results');

  // Create sample exceptions
  const exceptions = await Promise.all([
    prisma.exception.create({
      data: {
        ruleResultId: ruleResults[3].id,
        ownerId: users[1].id,
        severity: Severity.P1,
        dueDate: new Date('2024-08-01'),
        status: ExceptionStatus.OPEN,
        notes: 'COI document is missing for ongoing review. Vendor has been notified.',
        vendorId: vendors[2].id,
        reviewId: reviews[2].id,
      },
    }),
  ]);

  console.log('✅ Created exceptions');

  // Create default policy pack
  const policyPack = await prisma.policyPack.create({
    data: {
      version: '1.0.0',
      name: 'corp-default-2025-10',
      description: 'Default corporate TPRM QA policy for onboarding & ongoing diligence',
      ownerId: users[0].id,
      dslBlob: JSON.stringify({
        policy: {
          id: 'corp-default-2025-10',
          version: '1.0.0',
          defaults: {
            soc_recency_months: 12,
            coi_min_aggregate: '$5_000_000',
            coi_min_remaining_days: 30,
            grace_period_days: { high: 0, medium: 15, low: 30 }
          },
          rules: [
            {
              id: 'SOC_RECENCY',
              title: 'SOC report recency',
              family: 'Dates',
              applies_to: ['SOC2', 'ISO27001', 'PCI'],
              logic: 'months_between(doc.coverage_end, review.date) <= 12',
              severity: 'P2',
              weight: 10
            }
          ]
        }
      }),
      changelog: 'Initial policy pack creation',
      isActive: true,
    },
  });

  console.log('✅ Created policy pack');

  // Create golden datasets
  const goldenDatasets = await Promise.all([
    prisma.goldenDataset.create({
      data: {
        name: 'High-tier vendor with complete documentation',
        description: 'Test case for high-tier vendor with all required documents present and valid',
        tier: VendorTier.HIGH,
        fixture: {
          vendor: {
            declaredTier: 'HIGH',
            attributes: { data_types: ['PII'], volume: 'High', geos: ['US'], criticality: 'High' }
          },
          review: { type: 'Onboarding', date: '2024-01-15' },
          docs: [
            {
              type: 'SOC2',
              effectiveDate: '2024-01-01',
              expiryDate: '2025-01-01',
              coverage_end: '2024-12-31'
            },
            {
              type: 'COI',
              effectiveDate: '2024-01-01',
              expiryDate: '2025-01-01',
              coverage: { aggregate: '$10_000_000' }
            }
          ]
        },
        expectedOutcome: {
          passes: ['SOC_RECENCY', 'COI_ACTIVE_AT_REVIEW', 'COI_MIN_AGGREGATE'],
          score: 100,
          exceptions: 0
        },
      },
    }),
  ]);

  console.log('✅ Created golden datasets');

  console.log('🎉 Database seeding completed successfully!');
  console.log('');
  console.log('Summary:');
  console.log(`- Users: ${users.length}`);
  console.log(`- Vendors: ${vendors.length}`);
  console.log(`- Documents: ${documents.length}`);
  console.log(`- Reviews: ${reviews.length}`);
  console.log(`- Rule Results: ${ruleResults.length}`);
  console.log(`- Exceptions: ${exceptions.length}`);
  console.log(`- Policy Packs: ${1}`);
  console.log(`- Golden Datasets: ${goldenDatasets.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });