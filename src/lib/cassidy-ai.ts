// CassidyAI Integration for Document Processing
// Handles AI-powered document extraction and analysis with security and monitoring

import { getSecureKeyManager } from './secure-key-manager';
import { getAdvancedRateLimiter } from './rate-limiter';
import { getOutputMonitor } from './output-monitor';

export interface CassidyDocument {
  id: string;
  content: string;
  metadata: {
    fileName: string;
    fileType: string;
    size: number;
  };
}

export interface ExtractionResult {
  fields: Record<string, any>;
  confidence: number;
  documentType: string;
  extractedAt: string;
  processingTime: number;
}

export interface CassidyConfig {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
}

export class CassidyAIProcessor {
  private config: CassidyConfig;
  private baseUrl: string;
  private keyManager = getSecureKeyManager();
  private rateLimiter = getAdvancedRateLimiter();
  private outputMonitor = getOutputMonitor();

  constructor(config: CassidyConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || "https://api.cassidy.ai/v1";
  }

  /**
   * Process document with CassidyAI for field extraction
   */
  async processDocument(
    document: CassidyDocument,
    documentType: string
  ): Promise<ExtractionResult> {
    const startTime = Date.now();

    try {
      // Prepare the prompt based on document type
      const prompt = this.getExtractionPrompt(documentType);
      
      // Call CassidyAI API with security and monitoring
      const response = await this.callCassidyAPIWithSecurity(prompt, document.content, {
        documentType,
        prompt,
        expectedFields: this.getExpectedFields(documentType)
      });
      
      // Parse the response
      const extractedFields = this.parseExtractionResponse(response, documentType);
      
      const processingTime = Date.now() - startTime;

      const result: ExtractionResult = {
        fields: extractedFields,
        confidence: this.calculateConfidence(extractedFields),
        documentType,
        extractedAt: new Date().toISOString(),
        processingTime
      };

      // Monitor the response for quality and hallucinations
      await this.outputMonitor.monitorResponse(result, processingTime, {
        documentType,
        prompt,
        expectedFields: this.getExpectedFields(documentType)
      });

      return result;

    } catch (error) {
      console.error("CassidyAI processing failed:", error);
      throw new Error(`Document processing failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  /**
   * Get extraction prompt based on document type
   */
  private getExtractionPrompt(documentType: string): string {
    const prompts = {
      SOC2: `
        Extract the following key information from this SOC 2 report:
        - Report type (Type I or Type II)
        - Coverage period start date
        - Coverage period end date
        - Report issuance date
        - Service organization name
        - Trust services criteria covered
        - Any exceptions or qualifications
        - Auditor name and signature date
        
        Return the results in JSON format with these exact field names:
        report_type, coverage_start_date, coverage_end_date, issuance_date, 
        service_organization, trust_criteria, exceptions, auditor_name, auditor_date
      `,
      
      ISO27001: `
        Extract the following key information from this ISO 27001 certificate:
        - Certificate number
        - Issue date
        - Expiry date
        - Scope of certification
        - Certification body
        - ISMS scope description
        - Any surveillance audit dates
        
        Return the results in JSON format with these exact field names:
        certificate_number, issue_date, expiry_date, scope, certification_body, 
        isms_scope, surveillance_dates
      `,
      
      PCI: `
        Extract the following key information from this PCI DSS certificate:
        - Compliance level (1-4)
        - Validation date
        - Expiry date
        - Assessed company name
        - QSA company name
        - Payment brands covered
        - Cardholder data environment scope
        - Any compensating controls
        
        Return the results in JSON format with these exact field names:
        compliance_level, validation_date, expiry_date, company_name, 
        qsa_company, payment_brands, cde_scope, compensating_controls
      `,
      
      COI: `
        Extract the following key information from this Certificate of Insurance:
        - Policy number(s)
        - Policy types (e.g., General Liability, Professional Liability, Cyber)
        - Aggregate limit for each policy
        - Per occurrence limit for each policy
        - Policy effective date
        - Policy expiry date
        - Insurance company name
        - Named insured
        - Any endorsements or exclusions
        
        Return the results in JSON format with these exact field names:
        policy_numbers, policy_types, aggregate_limits, per_occurrence_limits,
        effective_date, expiry_date, insurance_company, named_insured, endorsements
      `,
      
      CONTRACT: `
        Extract the following key information from this contract:
        - Contract title or reference number
        - Effective date
        - Expiry date or termination clause
        - Auto-renewal terms
        - Notice period for termination
        - Parties involved
        - Key obligations
        - Liability limitations
        - Data protection clauses
        
        Return the results in JSON format with these exact field names:
        contract_title, effective_date, expiry_date, auto_renewal_terms,
        notice_period, parties, key_obligations, liability_limitations, data_protection
      `
    };

    return prompts[documentType as keyof typeof prompts] || `
      Extract all relevant dates, amounts, parties, and key terms from this document.
      Return the results in JSON format with descriptive field names.
    `;
  }

  /**
   * Call CassidyAI API with security and rate limiting
   */
  private async callCassidyAPIWithSecurity(
    prompt: string, 
    content: string,
    context: {
      documentType: string;
      prompt: string;
      expectedFields: string[];
    }
  ): Promise<string> {
    return this.rateLimiter.executeWithRetry(async () => {
      // Get secure API key
      const { keyId, keyValue } = await this.keyManager.getCurrentKey();
      
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${keyValue}`,
          "X-API-Key-ID": keyId, // Track which key was used
        },
        body: JSON.stringify({
          model: "cassidy-1",
          messages: [
            {
              role: "system",
              content: "You are a document analysis expert. Extract information accurately and return it in the specified JSON format."
            },
            {
              role: "user",
              content: `${prompt}\n\nDocument content:\n${content}`
            }
          ],
          temperature: 0.1,
          max_tokens: 2000,
        }),
        signal: AbortSignal.timeout(this.config.timeout || 30000),
      });

      if (!response.ok) {
        // Handle specific error cases
        if (response.status === 401) {
          // Key might be invalid, try rotation
          await this.keyManager.rotateKey();
          throw new Error('API key authentication failed, key rotated');
        }
        
        if (response.status === 429) {
          throw new Error('Rate limit exceeded, please try again later');
        }
        
        throw new Error(`CassidyAI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || "";
    });
  }

  /**
   * Get expected fields for document type
   */
  private getExpectedFields(documentType: string): string[] {
    const fieldMap = {
      SOC2: ['report_type', 'coverage_start_date', 'coverage_end_date', 'issuance_date', 'service_organization'],
      COI: ['policy_numbers', 'effective_date', 'expiry_date', 'aggregate_limits', 'insurance_company'],
      CONTRACT: ['contract_title', 'effective_date', 'expiry_date', 'parties', 'key_obligations'],
      ISO27001: ['certificate_number', 'issue_date', 'expiry_date', 'scope', 'certification_body'],
      PCI: ['compliance_level', 'validation_date', 'expiry_date', 'company_name', 'qsa_company']
    };
    
    return fieldMap[documentType as keyof typeof fieldMap] || [];
  }
  private async callCassidyAPI(prompt: string, content: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: "cassidy-1",
          messages: [
            {
              role: "system",
              content: "You are a document analysis expert. Extract information accurately and return it in the specified JSON format."
            },
            {
              role: "user",
              content: `${prompt}\n\nDocument content:\n${content}`
            }
          ],
          temperature: 0.1,
          max_tokens: 2000,
        }),
        signal: AbortSignal.timeout(this.config.timeout || 30000),
      });

      if (!response.ok) {
        throw new Error(`CassidyAI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || "";
      
    } catch (error) {
      // Handle network errors, timeouts, and JSON parsing errors
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('CassidyAI API request timed out');
        }
        if (error.message.includes('JSON')) {
          console.error('CassidyAI API response parsing error:', error);
          return ''; // Return empty response to trigger fallback
        }
      }
      throw error;
    }
  }

  /**
   * Parse extraction response from CassidyAI
   */
  private parseExtractionResponse(response: string, documentType: string): Record<string, any> {
    try {
      // Clean the response - remove streaming markers and extra whitespace
      let cleanResponse = response.trim();
      
      // Handle streaming responses that might contain [DONE] markers
      if (cleanResponse.includes('[DONE]')) {
        cleanResponse = cleanResponse.replace(/\[DONE\]/g, '').trim();
      }
      
      // Try to extract JSON from the response
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        // Validate JSON before parsing
        if (this.isValidJSON(jsonStr)) {
          return JSON.parse(jsonStr);
        }
      }
      
      // Fallback: try to parse the entire response as JSON
      if (this.isValidJSON(cleanResponse)) {
        return JSON.parse(cleanResponse);
      }
      
    } catch (error) {
      console.error("Failed to parse CassidyAI response:", error);
    }
    
    // Return basic extracted information if all parsing attempts fail
    return {
      raw_response: response,
      document_type: documentType,
      extraction_error: "Failed to parse structured response"
    };
  }

  /**
   * Validate if a string is valid JSON
   */
  private isValidJSON(str: string): boolean {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Calculate confidence score based on extracted fields
   */
  private calculateConfidence(fields: Record<string, any>): number {
    if (fields.extraction_error) {
      return 0.3; // Low confidence for failed parsing
    }

    const fieldCount = Object.keys(fields).length;
    const nonNullFields = Object.values(fields).filter(value => 
      value !== null && value !== undefined && value !== ""
    ).length;

    if (fieldCount === 0) return 0;

    const completeness = nonNullFields / fieldCount;
    
    // Base confidence on completeness and field quality
    let confidence = completeness * 0.8;
    
    // Boost confidence for critical fields
    const criticalFields = ["effective_date", "expiry_date", "policy_number", "certificate_number"];
    const hasCriticalFields = criticalFields.some(field => fields[field]);
    if (hasCriticalFields) {
      confidence += 0.1;
    }

    return Math.min(confidence, 0.95); // Cap at 95%
  }

  /**
   * Validate extracted data against document type requirements
   */
  validateExtraction(extraction: ExtractionResult, documentType: string): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];
    const { fields } = extraction;

    switch (documentType) {
      case "SOC2":
        if (!fields.coverage_end_date) {
          errors.push("Coverage end date is required");
        }
        if (!fields.report_type) {
          warnings.push("Report type not detected");
        }
        break;

      case "COI":
        if (!fields.effective_date || !fields.expiry_date) {
          errors.push("Both effective and expiry dates are required");
        }
        if (!fields.aggregate_limits || Object.keys(fields.aggregate_limits).length === 0) {
          warnings.push("No coverage limits detected");
        }
        break;

      case "CONTRACT":
        if (!fields.effective_date) {
          errors.push("Contract effective date is required");
        }
        if (!fields.parties || Object.keys(fields.parties).length === 0) {
          warnings.push("Contract parties not clearly identified");
        }
        break;
    }

    // Check confidence threshold
    if (extraction.confidence < 0.7) {
      warnings.push("Low extraction confidence - manual review recommended");
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Classify document type automatically
   */
  async classifyDocument(content: string): Promise<{
    documentType: string;
    confidence: number;
  }> {
    const prompt = `
      Analyze this document and classify it into one of these categories:
      - SOC2: SOC 2 Type I or Type II report
      - ISO27001: ISO 27001 certificate
      - PCI: PCI DSS compliance certificate
      - COI: Certificate of Insurance
      - CONTRACT: Legal contract or agreement
      - POLICY: Internal policy document
      - DD_WORKSHEET: Due diligence worksheet
      - TERMINATION_PACK: Termination documentation
      
      Return your response in this JSON format:
      {
        "document_type": "CATEGORY",
        "confidence": 0.95,
        "reasoning": "Brief explanation of why this document was classified this way"
      }
      
      Document content:
      ${content.substring(0, 4000)} // Limit content for classification
    `;

    try {
      const response = await this.callCassidyAPI(prompt, content);
      const result = this.parseExtractionResponse(response, "classification");
      
      return {
        documentType: result.document_type || "UNKNOWN",
        confidence: result.confidence || 0.5
      };
    } catch (error) {
      console.error("Document classification failed:", error);
      return {
        documentType: "UNKNOWN",
        confidence: 0.1
      };
    }
  }
}

// Singleton instance for the application
let cassidyProcessor: CassidyAIProcessor | null = null;

export function getCassidyProcessor(): CassidyAIProcessor {
  if (!cassidyProcessor) {
    // Create with secure configuration
    cassidyProcessor = new CassidyAIProcessor({
      timeout: 30000
    });
  }
  
  return cassidyProcessor;
}

/**
 * Get security and monitoring status
 */
export function getCassidySecurityStatus(): {
  keyManager: any;
  rateLimiter: any;
  outputMonitor: any;
} {
  const keyManager = getSecureKeyManager();
  const rateLimiter = getAdvancedRateLimiter();
  const outputMonitor = getOutputMonitor();
  
  return {
    keyManager: keyManager.getSecurityStatus(),
    rateLimiter: rateLimiter.getStatus(),
    outputMonitor: outputMonitor.getMetrics()
  };
}

/**
 * Clean up resources
 */
export function destroyCassidyProcessor(): void {
  if (cassidyProcessor) {
    cassidyProcessor = null;
  }
  
  // Clean up security components
  import('./secure-key-manager').then(({ destroySecureKeyManager }) => {
    destroySecureKeyManager();
  });
}