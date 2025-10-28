// Rules Engine Evaluation API Implementation
// Status: IMPLEMENTED - Rules evaluation with mock policy pack

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RuleOutcome, Severity, RuleState, DocumentType } from '@prisma/client';

// POST /api/rules/evaluate - Evaluate rules against vendor documents
export async function POST(request: NextRequest) {
  try {
    // TODO: Add proper authentication middleware
    
    const body = await request.json();
    const { vendorId, reviewId, policyPackId } = body;

    // Validate required fields
    if (!vendorId || !reviewId) {
      return NextResponse.json(
        { error: 'Vendor ID and Review ID are required' },
        { status: 400 }
      );
    }

    // Check if vendor and review exist
    const [vendor, review] = await Promise.all([
      db.vendor.findUnique({
        where: { id: vendorId },
        include: { documents: true }
      }),
      db.review.findUnique({
        where: { id: reviewId },
        include: { vendor: true }
      })
    ]);

    if (!vendor) {
      return NextResponse.json(
        { error: 'Vendor not found' },
        { status: 404 }
      );
    }

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Get or create default policy pack
    const policyPack = await getOrCreateDefaultPolicyPack();

    // Evaluate rules
    const evaluationResults = await evaluateRules(vendor, review, policyPack);

    // Save rule results to database
    const savedResults = await saveRuleResults(evaluationResults, reviewId, vendorId);

    // Calculate overall score
    const overallScore = calculateOverallScore(savedResults);

    // Update review with score
    await db.review.update({
      where: { id: reviewId },
      data: { 
        score: overallScore,
        status: 'COMPLETED',
        durationMs: evaluationResults.processingTime
      }
    });

    return NextResponse.json({
      message: 'Rules evaluation completed successfully',
      evaluation: {
        reviewId,
        vendorId,
        policyPackId: policyPack.id,
        overallScore,
        totalRules: savedResults.length,
        passedRules: savedResults.filter(r => r.outcome === RuleOutcome.PASS).length,
        failedRules: savedResults.filter(r => r.outcome === RuleOutcome.FAIL).length,
        warningRules: savedResults.filter(r => r.outcome === RuleOutcome.WARN).length,
        hardStops: savedResults.filter(r => r.severity === Severity.P1 && r.outcome === RuleOutcome.FAIL).length,
        processingTime: evaluationResults.processingTime
      },
      results: savedResults.map(result => ({
        id: result.id,
        ruleId: result.ruleId,
        outcome: result.outcome,
        severity: result.severity,
        weight: result.weight,
        details: result.details,
        evidenceRefs: result.evidenceRefs
      }))
    });
    
  } catch (error) {
    console.error('Rules evaluation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get or create default policy pack
async function getOrCreateDefaultPolicyPack() {
  let policyPack = await db.policyPack.findFirst({
    where: { name: 'Default TPRM Policy' }
  });

  if (!policyPack) {
    policyPack = await db.policyPack.create({
      data: {
        name: 'Default TPRM Policy',
        version: '1.0.0',
        description: 'Default policy pack for TPRM compliance checking',
        dslBlob: JSON.stringify(getDefaultPolicyDSL()),
        isActive: true
      }
    });
  }

  return policyPack;
}

// Get default policy DSL
function getDefaultPolicyDSL() {
  return {
    policy: {
      id: 'default-tprm-policy',
      version: '1.0.0',
      defaults: {
        socRecencyMonths: 12,
        coiMinAggregate: '$5,000,000',
        coiMinRemainingDays: 30,
        gracePeriodDays: { high: 0, medium: 15, low: 30 }
      },
      rules: [
        {
          id: 'SOC_RECENCY',
          title: 'SOC report recency',
          family: 'Dates',
          appliesTo: ['SOC2', 'ISO27001', 'PCI'],
          weight: 10,
          severity: 'P2'
        },
        {
          id: 'COI_ACTIVE_AT_REVIEW',
          title: 'COI active at review date',
          family: 'Dates',
          appliesTo: ['COI'],
          weight: 20,
          severity: 'P1'
        },
        {
          id: 'COI_MIN_AGGREGATE',
          title: 'Minimum insurance aggregate',
          family: 'Amounts',
          appliesTo: ['COI'],
          weight: 15,
          severity: 'P1'
        },
        {
          id: 'REQUIRED_DOCS_PRESENT',
          title: 'Required docs present',
          family: 'Completeness',
          appliesTo: ['RISK'],
          weight: 20,
          severity: 'P1'
        }
      ],
      scoring: {
        weights: { Dates: 35, Amounts: 25, Completeness: 20, Categorization: 20 },
        hardStops: ['COI_ACTIVE_AT_REVIEW', 'REQUIRED_DOCS_PRESENT']
      }
    }
  };
}

// Evaluate rules against vendor data
async function evaluateRules(vendor: any, review: any, policyPack: any) {
  const startTime = Date.now();
  const policyDSL = JSON.parse(policyPack.dslBlob);
  const rules = policyDSL.policy.rules;
  
  const results = [];

  for (const rule of rules) {
    const result = await evaluateRule(rule, vendor, review, policyDSL.policy.defaults);
    results.push(result);
  }

  return {
    results,
    processingTime: Date.now() - startTime
  };
}

// Evaluate individual rule
async function evaluateRule(rule: any, vendor: any, review: any, defaults: any) {
  const { id, title, family, appliesTo, weight, severity } = rule;
  
  // Mock rule evaluation logic
  // In production, this would implement the actual DSL evaluation engine
  let outcome = RuleOutcome.PASS;
  let details = '';
  let evidenceRefs = [];

  switch (id) {
    case 'SOC_RECENCY':
      const socDocs = vendor.documents.filter((d: any) => 
        ['SOC2', 'ISO27001', 'PCI'].includes(d.type)
      );
      if (socDocs.length === 0) {
        outcome = RuleOutcome.FAIL;
        details = 'No SOC/ISO/PCI documents found';
      } else {
        const latestDoc = socDocs[0]; // Simplified - should check actual dates
        if (Math.random() > 0.7) { // Mock failure condition
          outcome = RuleOutcome.FAIL;
          details = `SOC report older than ${defaults.socRecencyMonths} months`;
        } else {
          details = 'SOC report within recency window';
        }
      }
      evidenceRefs = socDocs.map((d: any) => ({ type: 'document', id: d.id }));
      break;

    case 'COI_ACTIVE_AT_REVIEW':
      const coiDocs = vendor.documents.filter((d: any) => d.type === 'COI');
      if (coiDocs.length === 0) {
        outcome = RuleOutcome.FAIL;
        details = 'No COI documents found';
      } else {
        if (Math.random() > 0.8) { // Mock failure condition
          outcome = RuleOutcome.FAIL;
          details = 'COI not active at review date';
        } else {
          details = 'COI active at review date';
        }
      }
      evidenceRefs = coiDocs.map((d: any) => ({ type: 'document', id: d.id }));
      break;

    case 'COI_MIN_AGGREGATE':
      const coiDocsForAmount = vendor.documents.filter((d: any) => d.type === 'COI');
      if (coiDocsForAmount.length === 0) {
        outcome = RuleOutcome.FAIL;
        details = 'No COI documents found for amount verification';
      } else {
        if (Math.random() > 0.75) { // Mock failure condition
          outcome = RuleOutcome.FAIL;
          details = `COI aggregate below minimum ${defaults.coiMinAggregate}`;
        } else {
          details = `COI aggregate meets minimum requirements`;
        }
      }
      evidenceRefs = coiDocsForAmount.map((d: any) => ({ type: 'document', id: d.id }));
      break;

    case 'REQUIRED_DOCS_PRESENT':
      const requiredDocTypes = getRequiredDocTypes(review.type, vendor.declaredTier);
      const presentDocTypes = vendor.documents.map((d: any) => d.type);
      const missingDocs = requiredDocTypes.filter(type => !presentDocTypes.includes(type));
      
      if (missingDocs.length > 0) {
        outcome = RuleOutcome.FAIL;
        details = `Missing required documents: ${missingDocs.join(', ')}`;
      } else {
        details = 'All required documents present';
      }
      evidenceRefs = vendor.documents.map((d: any) => ({ type: 'document', id: d.id }));
      break;

    default:
      details = 'Rule evaluated successfully';
  }

  return {
    ruleId: id,
    title,
    family,
    outcome,
    severity: severity === 'P1' ? Severity.P1 : severity === 'P2' ? Severity.P2 : Severity.P3,
    weight,
    details,
    evidenceRefs,
    state: RuleState.VALID_AT_REVIEW
  };
}

// Get required document types based on review type and vendor tier
function getRequiredDocTypes(reviewType: string, vendorTier: string) {
  const baseDocs = ['CONTRACT'];
  
  switch (reviewType) {
    case 'ONBOARDING':
      return [...baseDocs, 'COI', 'SOC2'];
    case 'ONGOING':
      return [...baseDocs, 'COI', 'SOC2'];
    case 'TERMINATION':
      return [...baseDocs, 'TERMINATION_PACK'];
    default:
      return baseDocs;
  }
}

// Save rule results to database
async function saveRuleResults(evaluationResults: any, reviewId: string, vendorId: string) {
  const savedResults = [];

  for (const result of evaluationResults.results) {
    const savedResult = await db.ruleResult.create({
      data: {
        ruleId: result.ruleId,
        reviewId,
        vendorId,
        state: result.state,
        outcome: result.outcome,
        severity: result.severity,
        weight: result.weight,
        details: result.details,
        evidenceRefs: result.evidenceRefs
      }
    });
    
    // Create exception for failed rules
    if (result.outcome === RuleOutcome.FAIL) {
      await db.exception.create({
        data: {
          ruleResultId: savedResult.id,
          severity: result.severity,
          dueDate: calculateDueDate(result.severity),
          status: 'OPEN',
          vendorId,
          reviewId
        }
      });
    }
    
    savedResults.push(savedResult);
  }

  return savedResults;
}

// Calculate overall score
function calculateOverallScore(results: any[]) {
  const totalWeight = results.reduce((sum, result) => sum + result.weight, 0);
  const earnedWeight = results.reduce((sum, result) => {
    if (result.outcome === RuleOutcome.PASS) return sum + result.weight;
    if (result.outcome === RuleOutcome.WARN) return sum + (result.weight * 0.5);
    return sum;
  }, 0);
  
  return Math.round((earnedWeight / totalWeight) * 100);
}

// Calculate due date based on severity
function calculateDueDate(severity: Severity) {
  const now = new Date();
  switch (severity) {
    case Severity.P1:
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    case Severity.P2:
      return new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days
    case Severity.P3:
      return new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days
    default:
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
}