// TPRM Rules Engine with DSL Support
// Implements the policy-driven rules engine for vendor compliance validation

export interface PolicyPack {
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
  overrides: Array<{
    when: string;
    set: Record<string, any>;
  }>;
  facts: Array<{
    id: string;
    expr: string;
  }>;
  rules: Rule[];
  scoring: {
    weights: Record<string, number>;
    hard_stops: string[];
  };
}

export interface Rule {
  id: string;
  title: string;
  family: "Dates" | "Amounts" | "Completeness" | "Categorization";
  applies_to: string[];
  when?: string;
  logic: string;
  severity: "P1" | "P2" | "P3";
  weight: number;
  messages: {
    on_fail: string;
    on_pass?: string;
  };
  evidence?: Array<{
    key: string;
    label: string;
  }>;
}

export interface RuleEvaluationContext {
  vendor: any;
  document?: any;
  review: any;
  policy: PolicyPack;
  documents: any[];
}

export interface RuleResult {
  ruleId: string;
  outcome: "PASS" | "FAIL" | "WARN";
  severity: "P1" | "P2" | "P3";
  weight: number;
  details: string;
  evidence?: Record<string, any>;
  score: number;
}

export class RulesEngine {
  private policyPack: PolicyPack;

  constructor(policyPack: PolicyPack) {
    this.policyPack = policyPack;
  }

  /**
   * Evaluate all applicable rules for a given context
   */
  async evaluateRules(context: RuleEvaluationContext): Promise<RuleResult[]> {
    const results: RuleResult[] = [];

    for (const rule of this.policyPack.rules) {
      if (this.isRuleApplicable(rule, context)) {
        const result = await this.evaluateRule(rule, context);
        results.push(result);
      }
    }

    return results;
  }

  /**
   * Check if a rule applies to the current context
   */
  private isRuleApplicable(rule: Rule, context: RuleEvaluationContext): boolean {
    // Check if rule applies to document type
    if (context.document && !rule.applies_to.includes(context.document.type)) {
      return false;
    }

    // Check if rule has a guard condition
    if (rule.when) {
      return this.evaluateExpression(rule.when, context);
    }

    return true;
  }

  /**
   * Evaluate a single rule
   */
  private async evaluateRule(rule: Rule, context: RuleEvaluationContext): Promise<RuleResult> {
    try {
      const passed = this.evaluateExpression(rule.logic, context);
      const outcome = passed ? "PASS" : "FAIL";
      
      let details = passed 
        ? rule.messages.on_pass || "Rule passed"
        : this.interpolateMessage(rule.messages.on_fail, context);

      return {
        ruleId: rule.id,
        outcome,
        severity: rule.severity,
        weight: rule.weight,
        details,
        evidence: this.extractEvidence(rule, context),
        score: passed ? rule.weight : 0
      };
    } catch (error) {
      return {
        ruleId: rule.id,
        outcome: "FAIL",
        severity: "P2",
        weight: rule.weight,
        details: `Rule evaluation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        score: 0
      };
    }
  }

  /**
   * Evaluate expression language
   */
  private evaluateExpression(expr: string, context: RuleEvaluationContext): boolean {
    // This is a simplified expression evaluator
    // In production, you'd want a more robust expression parser
    
    // Replace common patterns
    const processedExpr = expr
      .replace(/months_between\(([^,]+),\s*([^)]+)\)/g, (match, date1, date2) => {
        return this.monthsBetween(this.getValue(date1, context), this.getValue(date2, context)).toString();
      })
      .replace(/days_between\(([^,]+),\s*([^)]+)\)/g, (match, date1, date2) => {
        return this.daysBetween(this.getValue(date1, context), this.getValue(date2, context)).toString();
      })
      .replace(/policy\.defaults\.(\w+)/g, (match, key) => {
        return JSON.stringify(this.policyPack.defaults[key as keyof typeof this.policyPack.defaults] || 0);
      })
      .replace(/doc\.(\w+)/g, (match, key) => {
        return JSON.stringify(context.document?.[key] || null);
      })
      .replace(/review\.(\w+)/g, (match, key) => {
        return JSON.stringify(context.review[key] || null);
      })
      .replace(/vendor\.(\w+)/g, (match, key) => {
        return JSON.stringify(context.vendor[key] || null);
      });

    // Simple evaluation - in production, use a proper expression parser
    try {
      // WARNING: This is a simplified evaluation for demo purposes
      // In production, use a safe expression evaluator like expr-eval
      return Function(`"use strict"; return (${processedExpr})`)();
    } catch (error) {
      console.error(`Failed to evaluate expression: ${processedExpr}`, error);
      return false;
    }
  }

  /**
   * Get value from context using dot notation
   */
  private getValue(path: string, context: RuleEvaluationContext): any {
    const parts = path.split(".");
    let current: any = context;
    
    for (const part of parts) {
      if (current && typeof current === "object" && part in current) {
        current = current[part];
      } else {
        return null;
      }
    }
    
    return current;
  }

  /**
   * Calculate months between two dates
   */
  private monthsBetween(date1: any, date2: any): number {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return 0;
    }
    
    const months = (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth());
    return Math.abs(months);
  }

  /**
   * Calculate days between two dates
   */
  private daysBetween(date1: any, date2: any): number {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return 0;
    }
    
    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Interpolate message templates with context values
   */
  private interpolateMessage(template: string, context: RuleEvaluationContext): string {
    return template
      .replace(/\$\{policy\.defaults\.(\w+)\}/g, (match, key) => {
        return this.policyPack.defaults[key as keyof typeof this.policyPack.defaults]?.toString() || match;
      })
      .replace(/\$\{(\w+)\}/g, (match, key) => {
        return context[key as keyof RuleEvaluationContext]?.toString() || match;
      });
  }

  /**
   * Extract evidence for rule evaluation
   */
  private extractEvidence(rule: Rule, context: RuleEvaluationContext): Record<string, any> {
    const evidence: Record<string, any> = {};
    
    if (rule.evidence) {
      for (const ev of rule.evidence) {
        evidence[ev.key] = {
          label: ev.label,
          value: this.getValue(ev.key, context)
        };
      }
    }
    
    return evidence;
  }

  /**
   * Calculate overall compliance score
   */
  calculateScore(results: RuleResult[]): number {
    const totalWeight = results.reduce((sum, result) => sum + result.weight, 0);
    const achievedScore = results.reduce((sum, result) => sum + result.score, 0);
    
    if (totalWeight === 0) return 0;
    return Math.round((achievedScore / totalWeight) * 100);
  }

  /**
   * Check for hard stops (critical failures)
   */
  getHardStops(results: RuleResult[]): RuleResult[] {
    return results.filter(result => 
      this.policyPack.scoring.hard_stops.includes(result.ruleId) && 
      result.outcome === "FAIL"
    );
  }
}

// Default policy pack based on the PRD specification
export const defaultPolicyPack: PolicyPack = {
  id: "corp-default-2025-10",
  version: "1.0.0",
  metadata: {
    owner: "risk-policy@company.com",
    created_at: new Date().toISOString(),
    description: "Default corporate TPRM QA policy for onboarding & ongoing diligence"
  },
  defaults: {
    soc_recency_months: 12,
    coi_min_aggregate: "$5_000_000",
    coi_min_remaining_days: 30,
    grace_period_days: {
      high: 0,
      medium: 15,
      low: 30
    }
  },
  overrides: [
    {
      when: "vendor.declaredTier == 'HIGH'",
      set: {
        coi_min_aggregate: "$10_000_000",
        soc_recency_months: 12
      }
    }
  ],
  facts: [
    {
      id: "months_since_soc_end",
      expr: "months_between(doc.coverage_end, review.date)"
    }
  ],
  rules: [
    {
      id: "SOC_RECENCY",
      title: "SOC report recency",
      family: "Dates",
      applies_to: ["SOC2", "ISO27001", "PCI"],
      when: "review.type in ['Onboarding', 'Ongoing']",
      logic: "months_between(doc.coverage_end, review.date) <= policy.defaults.soc_recency_months",
      severity: "P2",
      weight: 10,
      messages: {
        on_fail: "SOC/ISO/PCI report older than ${policy.defaults.soc_recency_months} months at review time."
      }
    },
    {
      id: "COI_ACTIVE_AT_REVIEW",
      title: "COI active at review date",
      family: "Dates",
      applies_to: ["COI"],
      logic: "doc.effectiveDate <= review.date && review.date <= doc.expiryDate",
      severity: "P1",
      weight: 20,
      messages: {
        on_fail: "No active insurance coverage on review date."
      }
    },
    {
      id: "COI_MIN_AGGREGATE",
      title: "Minimum insurance aggregate",
      family: "Amounts",
      applies_to: ["COI"],
      logic: "doc.coverage.aggregate >= policy.defaults.coi_min_aggregate",
      severity: "P1",
      weight: 15,
      messages: {
        on_fail: "Insurance coverage below minimum required amount."
      }
    },
    {
      id: "COI_MIN_DAYS_REMAINING",
      title: "Minimum days remaining on COI",
      family: "Dates",
      applies_to: ["COI"],
      logic: "days_between(review.date, doc.expiryDate) >= policy.defaults.coi_min_remaining_days",
      severity: "P2",
      weight: 8,
      messages: {
        on_fail: "COI expires too soon. Minimum ${policy.defaults.coi_min_remaining_days} days required."
      }
    },
    {
      id: "REQUIRED_DOCS_PRESENT",
      title: "Required docs present by review type",
      family: "Completeness",
      applies_to: ["RISK"],
      logic: "true", // Simplified - would check document presence
      severity: "P1",
      weight: 20,
      messages: {
        on_fail: "One or more required documents missing for ${review.type}."
      }
    },
    {
      id: "RISK_MATRIX_CONSISTENCY",
      title: "Declared tier matches derived tier",
      family: "Categorization",
      applies_to: ["RISK"],
      logic: "vendor.declaredTier == vendor.derivedTier",
      severity: "P2",
      weight: 15,
      messages: {
        on_fail: "Vendor risk tier classification mismatch."
      }
    }
  ],
  scoring: {
    weights: {
      Dates: 35,
      Amounts: 25,
      Completeness: 20,
      Categorization: 20
    },
    hard_stops: ["COI_ACTIVE_AT_REVIEW", "REQUIRED_DOCS_PRESENT"]
  }
};