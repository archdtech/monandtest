// DSL Parser for TPRM Policy Configuration
// Parses YAML-based policy packs with validation and testing support

import yaml from 'js-yaml';
import { PolicyPack, Rule } from './rules-engine';

export interface DSLSchema {
  policy: {
    id: string;
    version: string;
    metadata: {
      owner: string;
      created_at: string;
      description: string;
    };
    defaults: {
      soc_recency_months: number;
      coi_min_aggregate: string;
      coi_min_remaining_days: number;
      grace_period_days: {
        high: number;
        medium: number;
        low: number;
      };
    };
    overrides?: Array<{
      when: string;
      set: Record<string, any>;
    }>;
    facts?: Array<{
      id: string;
      expr: string;
    }>;
    rules: Rule[];
    scoring: {
      weights: Record<string, number>;
      hard_stops: string[];
    };
    tests?: Array<{
      name: string;
      fixture: any;
      expect: {
        passes?: string[];
        fails?: string[];
        score_max?: number;
      };
    }>;
  };
}

export interface DSLValidationError {
  path: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface DSLTestResult {
  testName: string;
  passed: boolean;
  actual: any;
  expected: any;
  error?: string;
}

export class DSLParser {
  /**
   * Parse YAML DSL content into a PolicyPack object
   */
  static parse(yamlContent: string): { policyPack: PolicyPack; errors: DSLValidationError[] } {
    const errors: DSLValidationError[] = [];

    try {
      // Parse YAML content
      const parsed = yaml.load(yamlContent) as DSLSchema;
      
      if (!parsed || !parsed.policy) {
        errors.push({
          path: 'root',
          message: 'Missing policy section in DSL',
          severity: 'error'
        });
        return { policyPack: null as any, errors };
      }

      // Validate structure
      const validationErrors = this.validateSchema(parsed);
      errors.push(...validationErrors);

      if (errors.some(e => e.severity === 'error')) {
        return { policyPack: null as any, errors };
      }

      // Transform to PolicyPack format
      const policyPack = this.transformToPolicyPack(parsed);
      
      return { policyPack, errors };
    } catch (error) {
      errors.push({
        path: 'root',
        message: `YAML parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
      return { policyPack: null as any, errors };
    }
  }

  /**
   * Validate DSL schema structure
   */
  private static validateSchema(dsl: DSLSchema): DSLValidationError[] {
    const errors: DSLValidationError[] = [];
    const policy = dsl.policy;

    // Validate required fields
    if (!policy.id) {
      errors.push({
        path: 'policy.id',
        message: 'Policy ID is required',
        severity: 'error'
      });
    }

    if (!policy.version) {
      errors.push({
        path: 'policy.version',
        message: 'Policy version is required',
        severity: 'error'
      });
    }

    // Validate version format (semver)
    if (policy.version && !this.isValidSemVer(policy.version)) {
      errors.push({
        path: 'policy.version',
        message: 'Version must follow semantic versioning (e.g., 1.2.0)',
        severity: 'error'
      });
    }

    // Validate metadata
    if (!policy.metadata) {
      errors.push({
        path: 'policy.metadata',
        message: 'Policy metadata is required',
        severity: 'error'
      });
    } else {
      if (!policy.metadata.owner) {
        errors.push({
          path: 'policy.metadata.owner',
          message: 'Policy owner is required',
          severity: 'error'
        });
      }

      if (!policy.metadata.created_at) {
        errors.push({
          path: 'policy.metadata.created_at',
          message: 'Policy creation date is required',
          severity: 'error'
        });
      } else if (!this.isValidISODate(policy.metadata.created_at)) {
        errors.push({
          path: 'policy.metadata.created_at',
          message: 'Creation date must be a valid ISO 8601 date',
          severity: 'error'
        });
      }
    }

    // Validate defaults
    if (!policy.defaults) {
      errors.push({
        path: 'policy.defaults',
        message: 'Policy defaults are required',
        severity: 'error'
      });
    } else {
      if (typeof policy.defaults.soc_recency_months !== 'number' || policy.defaults.soc_recency_months < 0) {
        errors.push({
          path: 'policy.defaults.soc_recency_months',
          message: 'SOC recency months must be a positive number',
          severity: 'error'
        });
      }

      if (!policy.defaults.coi_min_aggregate) {
        errors.push({
          path: 'policy.defaults.coi_min_aggregate',
          message: 'COI minimum aggregate is required',
          severity: 'error'
        });
      }

      if (typeof policy.defaults.coi_min_remaining_days !== 'number' || policy.defaults.coi_min_remaining_days < 0) {
        errors.push({
          path: 'policy.defaults.coi_min_remaining_days',
          message: 'COI minimum remaining days must be a positive number',
          severity: 'error'
        });
      }
    }

    // Validate rules
    if (!policy.rules || !Array.isArray(policy.rules) || policy.rules.length === 0) {
      errors.push({
        path: 'policy.rules',
        message: 'At least one rule is required',
        severity: 'error'
      });
    } else {
      policy.rules.forEach((rule, index) => {
        const ruleErrors = this.validateRule(rule, index);
        errors.push(...ruleErrors);
      });
    }

    // Validate scoring
    if (!policy.scoring) {
      errors.push({
        path: 'policy.scoring',
        message: 'Policy scoring configuration is required',
        severity: 'error'
      });
    } else {
      if (!policy.scoring.weights || typeof policy.scoring.weights !== 'object') {
        errors.push({
          path: 'policy.scoring.weights',
          message: 'Scoring weights are required',
          severity: 'error'
        });
      }

      if (!policy.scoring.hard_stops || !Array.isArray(policy.scoring.hard_stops)) {
        errors.push({
          path: 'policy.scoring.hard_stops',
          message: 'Hard stops must be an array of rule IDs',
          severity: 'error'
        });
      }
    }

    return errors;
  }

  /**
   * Validate individual rule structure
   */
  private static validateRule(rule: any, index: number): DSLValidationError[] {
    const errors: DSLValidationError[] = [];
    const prefix = `policy.rules[${index}]`;

    if (!rule.id) {
      errors.push({
        path: `${prefix}.id`,
        message: 'Rule ID is required',
        severity: 'error'
      });
    }

    if (!rule.title) {
      errors.push({
        path: `${prefix}.title`,
        message: 'Rule title is required',
        severity: 'error'
      });
    }

    if (!rule.family || !['Dates', 'Amounts', 'Completeness', 'Categorization'].includes(rule.family)) {
      errors.push({
        path: `${prefix}.family`,
        message: 'Rule family must be one of: Dates, Amounts, Completeness, Categorization',
        severity: 'error'
      });
    }

    if (!rule.applies_to || !Array.isArray(rule.applies_to) || rule.applies_to.length === 0) {
      errors.push({
        path: `${prefix}.applies_to`,
        message: 'Rule must apply to at least one document type',
        severity: 'error'
      });
    }

    if (!rule.logic) {
      errors.push({
        path: `${prefix}.logic`,
        message: 'Rule logic expression is required',
        severity: 'error'
      });
    }

    if (!rule.severity || !['P1', 'P2', 'P3'].includes(rule.severity)) {
      errors.push({
        path: `${prefix}.severity`,
        message: 'Rule severity must be one of: P1, P2, P3',
        severity: 'error'
      });
    }

    if (typeof rule.weight !== 'number' || rule.weight < 0 || rule.weight > 20) {
      errors.push({
        path: `${prefix}.weight`,
        message: 'Rule weight must be a number between 0 and 20',
        severity: 'error'
      });
    }

    if (!rule.messages || !rule.messages.on_fail) {
      errors.push({
        path: `${prefix}.messages.on_fail`,
        message: 'Rule failure message is required',
        severity: 'error'
      });
    }

    return errors;
  }

  /**
   * Transform parsed DSL to PolicyPack format
   */
  private static transformToPolicyPack(dsl: DSLSchema): PolicyPack {
    const policy = dsl.policy;
    
    return {
      id: policy.id,
      version: policy.version,
      metadata: {
        owner: policy.metadata.owner,
        created_at: policy.metadata.created_at,
        description: policy.metadata.description
      },
      defaults: {
        soc_recency_months: policy.defaults.soc_recency_months,
        coi_min_aggregate: policy.defaults.coi_min_aggregate,
        coi_min_remaining_days: policy.defaults.coi_min_remaining_days,
        grace_period_days: policy.defaults.grace_period_days
      },
      overrides: policy.overrides || [],
      facts: policy.facts || [],
      rules: policy.rules,
      scoring: policy.scoring
    };
  }

  /**
   * Run embedded tests in the DSL
   */
  static runTests(policyPack: PolicyPack, rulesEngine: any): DSLTestResult[] {
    const results: DSLTestResult[] = [];
    
    if (!policyPack.tests) {
      return results;
    }

    for (const test of policyPack.tests) {
      try {
        const result = this.runSingleTest(test, policyPack, rulesEngine);
        results.push(result);
      } catch (error) {
        results.push({
          testName: test.name,
          passed: false,
          actual: null,
          expected: test.expect,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return results;
  }

  /**
   * Run a single test case
   */
  private static runSingleTest(test: any, policyPack: PolicyPack, rulesEngine: any): DSLTestResult {
    const context = {
      vendor: test.fixture.vendor,
      document: test.fixture.docs?.[0], // Use first document for simplicity
      review: test.fixture.review,
      policy: policyPack,
      documents: test.fixture.docs || []
    };

    const results = rulesEngine.evaluateRules(context);
    const passedRules = results.filter((r: any) => r.outcome === 'PASS').map((r: any) => r.ruleId);
    const failedRules = results.filter((r: any) => r.outcome === 'FAIL').map((r: any) => r.ruleId);
    const score = rulesEngine.calculateScore(results);

    let passed = true;
    const actual: any = {
      passes: passedRules,
      fails: failedRules,
      score
    };

    // Check expected passes
    if (test.expect.passes) {
      for (const expectedPass of test.expect.passes) {
        if (!passedRules.includes(expectedPass)) {
          passed = false;
          break;
        }
      }
    }

    // Check expected fails
    if (test.expect.fails) {
      for (const expectedFail of test.expect.fails) {
        if (!failedRules.includes(expectedFail)) {
          passed = false;
          break;
        }
      }
    }

    // Check expected score
    if (test.expect.score_max !== undefined) {
      if (score > test.expect.score_max) {
        passed = false;
      }
    }

    return {
      testName: test.name,
      passed,
      actual,
      expected: test.expect
    };
  }

  /**
   * Validate semantic version format
   */
  private static isValidSemVer(version: string): boolean {
    const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9\-\.]+)?(\+[a-zA-Z0-9\-\.]+)?$/;
    return semverRegex.test(version);
  }

  /**
   * Validate ISO 8601 date format
   */
  private static isValidISODate(date: string): boolean {
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return isoDateRegex.test(date);
  }

  /**
   * Generate a sample DSL for testing
   */
  static generateSampleDSL(): string {
    return `
policy:
  id: "sample-policy-2025-01"
  version: "1.0.0"
  metadata:
    owner: "risk-team@company.com"
    created_at: "2025-01-15T10:00:00Z"
    description: "Sample TPRM policy for demonstration"
  
  defaults:
    soc_recency_months: 12
    coi_min_aggregate: "$5_000_000"
    coi_min_remaining_days: 30
    grace_period_days:
      high: 0
      medium: 15
      low: 30
  
  overrides:
    - when: "vendor.declaredTier == 'HIGH'"
      set:
        coi_min_aggregate: "$10_000_000"
        soc_recency_months: 12
  
  rules:
    - id: "SOC_RECENCY"
      title: "SOC report recency"
      family: "Dates"
      applies_to: ["SOC2", "ISO27001", "PCI"]
      when: "review.type in ['Onboarding', 'Ongoing']"
      logic: "months_between(doc.coverage_end, review.date) <= policy.defaults.soc_recency_months"
      severity: "P2"
      weight: 10
      messages:
        on_fail: "SOC/ISO/PCI report older than \${policy.defaults.soc_recency_months} months at review time."
    
    - id: "COI_ACTIVE_AT_REVIEW"
      title: "COI active at review date"
      family: "Dates"
      applies_to: ["COI"]
      logic: "doc.effectiveDate <= review.date && review.date <= doc.expiryDate"
      severity: "P1"
      weight: 20
      messages:
        on_fail: "No active insurance coverage on review date."
  
  scoring:
    weights:
      Dates: 35
      Amounts: 25
      Completeness: 20
      Categorization: 20
    hard_stops: ["COI_ACTIVE_AT_REVIEW"]
  
  tests:
    - name: "Fresh SOC report passes"
      fixture:
        vendor:
          declaredTier: "MEDIUM"
        review:
          type: "Ongoing"
          date: "2025-01-15"
        docs:
          - type: "SOC2"
            coverage_end: "2024-06-15"
      expect:
        passes: ["SOC_RECENCY"]
        score_max: 100
`;
  }
}