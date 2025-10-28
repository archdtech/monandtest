// Output Monitoring and Hallucination Detection for CassidyAI
// Implements quality scoring, anomaly detection, and performance monitoring

export interface MonitoringMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  averageConfidence: number;
  hallucinationDetections: number;
  qualityScore: number;
  lastUpdated: Date;
}

export interface ValidationResult {
  isValid: boolean;
  confidence: number;
  issues: string[];
  warnings: string[];
  suggestions: string[];
}

export interface HallucinationDetection {
  isHallucination: boolean;
  confidence: number;
  detectedPatterns: string[];
  explanation: string;
}

export interface QualityMetrics {
  accuracy: number;
  completeness: number;
  consistency: number;
  relevance: number;
  overall: number;
}

export class OutputMonitor {
  private metrics: MonitoringMetrics;
  private qualityHistory: QualityMetrics[] = [];
  private responseTimeHistory: number[] = [];
  private confidenceHistory: number[] = [];
  private maxHistorySize: number = 1000;

  constructor() {
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      averageConfidence: 0,
      hallucinationDetections: 0,
      qualityScore: 0,
      lastUpdated: new Date()
    };
  }

  /**
   * Monitor API response and update metrics
   */
  async monitorResponse(
    response: any,
    responseTime: number,
    context: {
      documentType: string;
      prompt: string;
      expectedFields?: string[];
    }
  ): Promise<{
    validationResult: ValidationResult;
    hallucinationDetection: HallucinationDetection;
    qualityMetrics: QualityMetrics;
  }> {
    const startTime = Date.now();
    
    // Update basic metrics
    this.metrics.totalRequests++;
    this.metrics.lastUpdated = new Date();
    
    try {
      // Validate response
      const validationResult = this.validateResponse(response, context);
      
      // Detect hallucinations
      const hallucinationDetection = this.detectHallucinations(response, context);
      
      // Calculate quality metrics
      const qualityMetrics = this.calculateQualityMetrics(response, context, validationResult);
      
      // Update histories
      this.responseTimeHistory.push(responseTime);
      this.confidenceHistory.push(validationResult.confidence);
      this.qualityHistory.push(qualityMetrics);
      
      // Trim histories if needed
      this.trimHistories();
      
      // Update aggregated metrics
      this.updateAggregatedMetrics(responseTime, validationResult.confidence);
      
      // Update success/failure counts
      if (validationResult.isValid && !hallucinationDetection.isHallucination) {
        this.metrics.successfulRequests++;
      } else {
        this.metrics.failedRequests++;
        this.metrics.hallucinationDetections++;
      }
      
      return {
        validationResult,
        hallucinationDetection,
        qualityMetrics
      };
      
    } catch (error) {
      this.metrics.failedRequests++;
      throw error;
    }
  }

  /**
   * Validate response structure and content
   */
  private validateResponse(response: any, context: any): ValidationResult {
    const issues: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let confidence = 1.0;

    // Check if response exists
    if (!response) {
      return {
        isValid: false,
        confidence: 0,
        issues: ['Response is null or undefined'],
        warnings: [],
        suggestions: ['Check API connection and retry']
      };
    }

    // Check for JSON structure
    if (typeof response !== 'object') {
      return {
        isValid: false,
        confidence: 0.1,
        issues: ['Response is not a valid object'],
        warnings: [],
        suggestions: ['Ensure API returns structured JSON']
      };
    }

    // Document type specific validation
    const validation = this.validateDocumentType(response, context.documentType);
    issues.push(...validation.issues);
    warnings.push(...validation.warnings);
    suggestions.push(...validation.suggestions);
    confidence = Math.min(confidence, validation.confidence);

    // Check for expected fields
    if (context.expectedFields) {
      const fieldValidation = this.validateExpectedFields(response, context.expectedFields);
      issues.push(...fieldValidation.issues);
      warnings.push(...fieldValidation.warnings);
      suggestions.push(...fieldValidation.suggestions);
      confidence = Math.min(confidence, fieldValidation.confidence);
    }

    // Check for data consistency
    const consistencyValidation = this.validateDataConsistency(response, context.documentType);
    issues.push(...consistencyValidation.issues);
    warnings.push(...consistencyValidation.warnings);
    suggestions.push(...consistencyValidation.suggestions);
    confidence = Math.min(confidence, consistencyValidation.confidence);

    return {
      isValid: issues.length === 0,
      confidence,
      issues,
      warnings,
      suggestions
    };
  }

  /**
   * Validate document type specific requirements
   */
  private validateDocumentType(response: any, documentType: string): ValidationResult {
    const issues: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let confidence = 1.0;

    switch (documentType) {
      case 'SOC2':
        if (!response.coverage_end_date) {
          issues.push('Missing coverage_end_date for SOC2 report');
          confidence -= 0.3;
        }
        if (!response.report_type) {
          warnings.push('Report type not detected');
          confidence -= 0.1;
        }
        break;

      case 'COI':
        if (!response.effective_date || !response.expiry_date) {
          issues.push('Missing effective_date or expiry_date for COI');
          confidence -= 0.3;
        }
        if (!response.aggregate_limits) {
          warnings.push('No coverage limits detected');
          confidence -= 0.1;
        }
        break;

      case 'CONTRACT':
        if (!response.effective_date) {
          issues.push('Missing effective_date for contract');
          confidence -= 0.2;
        }
        if (!response.parties) {
          warnings.push('Contract parties not clearly identified');
          confidence -= 0.1;
        }
        break;
    }

    return {
      isValid: issues.length === 0,
      confidence,
      issues,
      warnings,
      suggestions
    };
  }

  /**
   * Validate expected fields are present
   */
  private validateExpectedFields(response: any, expectedFields: string[]): ValidationResult {
    const issues: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let confidence = 1.0;

    const presentFields = Object.keys(response);
    const missingFields = expectedFields.filter(field => !presentFields.includes(field));

    if (missingFields.length > 0) {
      warnings.push(`Missing expected fields: ${missingFields.join(', ')}`);
      confidence -= (missingFields.length / expectedFields.length) * 0.3;
      suggestions.push('Review prompt to ensure all required fields are requested');
    }

    // Check for empty or null values
    const emptyFields = presentFields.filter(field => 
      response[field] === null || 
      response[field] === undefined || 
      response[field] === ''
    );

    if (emptyFields.length > 0) {
      warnings.push(`Fields with empty values: ${emptyFields.join(', ')}`);
      confidence -= (emptyFields.length / presentFields.length) * 0.2;
    }

    return {
      isValid: issues.length === 0,
      confidence,
      issues,
      warnings,
      suggestions
    };
  }

  /**
   * Validate data consistency and business rules
   */
  private validateDataConsistency(response: any, documentType: string): ValidationResult {
    const issues: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let confidence = 1.0;

    // Date consistency checks
    if (response.effective_date && response.expiry_date) {
      const effective = new Date(response.effective_date);
      const expiry = new Date(response.expiry_date);
      
      if (effective >= expiry) {
        issues.push('Effective date is after or equal to expiry date');
        confidence -= 0.4;
      }
      
      // Check if dates are reasonable
      const now = new Date();
      if (effective > now.addYears(1)) {
        warnings.push('Effective date is far in the future');
        confidence -= 0.1;
      }
    }

    // Coverage amount validation for COI
    if (documentType === 'COI' && response.aggregate_limits) {
      const limits = response.aggregate_limits;
      if (typeof limits === 'string') {
        const amount = this.parseCurrency(limits);
        if (amount < 1000000) { // Less than $1M
          warnings.push('Coverage amount seems low for business insurance');
          confidence -= 0.1;
        }
      }
    }

    return {
      isValid: issues.length === 0,
      confidence,
      issues,
      warnings,
      suggestions
    };
  }

  /**
   * Detect hallucinations in AI response
   */
  private detectHallucinations(response: any, context: any): HallucinationDetection {
    const detectedPatterns: string[] = [];
    let hallucinationConfidence = 0;

    // Check for impossible dates
    if (response.coverage_end_date) {
      const date = new Date(response.coverage_end_date);
      if (date.getFullYear() < 2000 || date.getFullYear() > 2030) {
        detectedPatterns.push('Impossible date detected');
        hallucinationConfidence += 0.3;
      }
    }

    // Check for unrealistic monetary values
    if (response.aggregate_limits) {
      const amount = this.parseCurrency(response.aggregate_limits);
      if (amount > 100000000) { // > $100M
        detectedPatterns.push('Unrealistic coverage amount');
        hallucinationConfidence += 0.2;
      }
    }

    // Check for generic or placeholder values
    const values = Object.values(response);
    const genericPatterns = ['example', 'sample', 'test', 'placeholder', 'n/a', 'not specified'];
    
    for (const value of values) {
      if (typeof value === 'string') {
        const lowerValue = value.toLowerCase();
        if (genericPatterns.some(pattern => lowerValue.includes(pattern))) {
          detectedPatterns.push('Generic or placeholder values detected');
          hallucinationConfidence += 0.2;
          break;
        }
      }
    }

    // Check for response format inconsistencies
    if (typeof response === 'object' && response !== null) {
      const keys = Object.keys(response);
      if (keys.length === 0) {
        detectedPatterns.push('Empty response object');
        hallucinationConfidence += 0.4;
      }
    }

    // Check for repetitive or patterned content
    const responseString = JSON.stringify(response).toLowerCase();
    const repeatedPatterns = this.detectRepetitivePatterns(responseString);
    if (repeatedPatterns.length > 0) {
      detectedPatterns.push(`Repetitive patterns: ${repeatedPatterns.join(', ')}`);
      hallucinationConfidence += 0.3;
    }

    const isHallucination = hallucinationConfidence > 0.5;

    return {
      isHallucination,
      confidence: hallucinationConfidence,
      detectedPatterns,
      explanation: isHallucination 
        ? 'Response contains patterns indicative of hallucination'
        : 'Response appears to be genuine'
    };
  }

  /**
   * Calculate quality metrics
   */
  private calculateQualityMetrics(
    response: any,
    context: any,
    validationResult: ValidationResult
  ): QualityMetrics {
    // Accuracy based on validation confidence
    const accuracy = validationResult.confidence;

    // Completeness based on field presence
    const expectedFields = context.expectedFields || [];
    const presentFields = Object.keys(response).length;
    const completeness = Math.min(1, presentFields / Math.max(expectedFields.length, 5));

    // Consistency based on data validation
    const consistency = validationResult.issues.length === 0 ? 1 : 0.8;

    // Relevance based on document type appropriateness
    const relevance = this.calculateRelevance(response, context.documentType);

    // Overall quality score
    const overall = (accuracy * 0.4 + completeness * 0.3 + consistency * 0.2 + relevance * 0.1);

    return {
      accuracy,
      completeness,
      consistency,
      relevance,
      overall
    };
  }

  /**
   * Calculate relevance score
   */
  private calculateRelevance(response: any, documentType: string): number {
    const relevantFields = {
      'SOC2': ['coverage_end_date', 'report_type', 'service_organization'],
      'COI': ['effective_date', 'expiry_date', 'aggregate_limits', 'insurance_company'],
      'CONTRACT': ['effective_date', 'parties', 'key_obligations'],
      'ISO27001': ['certificate_number', 'issue_date', 'expiry_date', 'scope'],
      'PCI': ['compliance_level', 'validation_date', 'company_name']
    };

    const expectedFields = relevantFields[documentType as keyof typeof relevantFields] || [];
    const presentFields = Object.keys(response);
    
    const relevantCount = expectedFields.filter(field => presentFields.includes(field)).length;
    return expectedFields.length > 0 ? relevantCount / expectedFields.length : 0.5;
  }

  /**
   * Update aggregated metrics
   */
  private updateAggregatedMetrics(responseTime: number, confidence: number): void {
    // Update average response time
    const totalResponseTime = this.responseTimeHistory.reduce((sum, time) => sum + time, 0);
    this.metrics.averageResponseTime = totalResponseTime / this.responseTimeHistory.length;

    // Update average confidence
    const totalConfidence = this.confidenceHistory.reduce((sum, conf) => sum + conf, 0);
    this.metrics.averageConfidence = totalConfidence / this.confidenceHistory.length;

    // Update quality score
    if (this.qualityHistory.length > 0) {
      const totalQuality = this.qualityHistory.reduce((sum, quality) => sum + quality.overall, 0);
      this.metrics.qualityScore = totalQuality / this.qualityHistory.length;
    }
  }

  /**
   * Trim history arrays to prevent memory leaks
   */
  private trimHistories(): void {
    if (this.responseTimeHistory.length > this.maxHistorySize) {
      this.responseTimeHistory = this.responseTimeHistory.slice(-this.maxHistorySize);
    }
    
    if (this.confidenceHistory.length > this.maxHistorySize) {
      this.confidenceHistory = this.confidenceHistory.slice(-this.maxHistorySize);
    }
    
    if (this.qualityHistory.length > this.maxHistorySize) {
      this.qualityHistory = this.qualityHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Parse currency string to number
   */
  private parseCurrency(currencyStr: string): number {
    // Remove currency symbols and convert to number
    const cleaned = currencyStr.replace(/[$,]/g, '');
    const match = cleaned.match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : 0;
  }

  /**
   * Detect repetitive patterns in text
   */
  private detectRepetitivePatterns(text: string): string[] {
    const patterns: string[] = [];
    
    // Check for repeated words
    const words = text.split(/\s+/);
    const wordCounts: Record<string, number> = {};
    
    for (const word of words) {
      if (word.length > 3) { // Only check words longer than 3 characters
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    }
    
    // Find words repeated more than 3 times
    for (const [word, count] of Object.entries(wordCounts)) {
      if (count > 3) {
        patterns.push(`repeated word: ${word}`);
      }
    }
    
    return patterns;
  }

  /**
   * Get current monitoring metrics
   */
  getMetrics(): MonitoringMetrics {
    return { ...this.metrics };
  }

  /**
   * Get quality trends
   */
  getQualityTrends(hours: number = 24): {
    averageQuality: number;
    trend: 'improving' | 'declining' | 'stable';
    dataPoints: number[];
  } {
    const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);
    const recentQuality = this.qualityHistory.slice(-10); // Last 10 data points
    
    if (recentQuality.length < 2) {
      return {
        averageQuality: this.metrics.qualityScore,
        trend: 'stable',
        dataPoints: recentQuality.map(q => q.overall)
      };
    }

    const averageQuality = recentQuality.reduce((sum, q) => sum + q.overall, 0) / recentQuality.length;
    
    // Calculate trend
    const firstHalf = recentQuality.slice(0, Math.floor(recentQuality.length / 2));
    const secondHalf = recentQuality.slice(Math.floor(recentQuality.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, q) => sum + q.overall, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, q) => sum + q.overall, 0) / secondHalf.length;
    
    let trend: 'improving' | 'declining' | 'stable';
    if (secondAvg > firstAvg + 0.05) {
      trend = 'improving';
    } else if (secondAvg < firstAvg - 0.05) {
      trend = 'declining';
    } else {
      trend = 'stable';
    }

    return {
      averageQuality,
      trend,
      dataPoints: recentQuality.map(q => q.overall)
    };
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      averageConfidence: 0,
      hallucinationDetections: 0,
      qualityScore: 0,
      lastUpdated: new Date()
    };
    
    this.qualityHistory = [];
    this.responseTimeHistory = [];
    this.confidenceHistory = [];
  }
}

// Global singleton instance
let outputMonitor: OutputMonitor | null = null;

export function getOutputMonitor(): OutputMonitor {
  if (!outputMonitor) {
    outputMonitor = new OutputMonitor();
  }
  return outputMonitor;
}

// Utility function to add years to date
Date.prototype.addYears = function(years: number): Date {
  const date = new Date(this);
  date.setFullYear(date.getFullYear() + years);
  return date;
};