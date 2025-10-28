// Knowledge Base Management for CassidyAI
// Implements document pruning, relevance scoring, and authoritative source validation

export interface KnowledgeBaseDocument {
  id: string;
  content: string;
  metadata: {
    fileName: string;
    fileType: string;
    uploadedAt: Date;
    lastAccessed: Date;
    accessCount: number;
    size: number;
  };
  relevanceScore: number;
  authorityScore: number;
  tags: string[];
  isAuthoritative: boolean;
  expiresAt?: Date;
}

export interface KnowledgeBaseStats {
  totalDocuments: number;
  authoritativeDocuments: number;
  averageRelevanceScore: number;
  lastCleanup: Date;
  documentsExpiring: number;
  storageUsed: number;
}

export interface CleanupResult {
  documentsRemoved: number;
  spaceFreed: number;
  reasons: {
    expired: number;
    lowRelevance: number;
    duplicate: number;
    corrupted: number;
  };
}

export class KnowledgeBaseManager {
  private documents: Map<string, KnowledgeBaseDocument> = new Map();
  private authoritativeSources: Set<string> = new Set();
  private lastCleanup: Date = new Date();
  private cleanupInterval: NodeJS.Timeout | null = null;
  
  // Configuration
  private readonly config = {
    maxDocumentAge: 90 * 24 * 60 * 60 * 1000, // 90 days
    minRelevanceScore: 0.3,
    maxStorageSize: 100 * 1024 * 1024, // 100MB
    cleanupIntervalHours: 24,
    duplicateThreshold: 0.95
  };

  constructor() {
    this.initializeAuthoritativeSources();
    this.startAutomaticCleanup();
  }

  /**
   * Initialize list of authoritative sources
   */
  private initializeAuthoritativeSources(): void {
    // Add known authoritative sources
    const authoritativeDomains = [
      'aicpa.org',
      'iso.org',
      'pcisecuritystandards.org',
      'sec.gov',
      'federalreserve.gov',
      'nist.gov'
    ];

    authoritativeDomains.forEach(domain => {
      this.authoritativeSources.add(domain);
    });
  }

  /**
   * Add document to knowledge base
   */
  async addDocument(
    content: string,
    metadata: KnowledgeBaseDocument['metadata'],
    source?: string
  ): Promise<string> {
    const documentId = this.generateDocumentId();
    
    // Calculate relevance and authority scores
    const relevanceScore = this.calculateRelevanceScore(content, metadata);
    const authorityScore = this.calculateAuthorityScore(content, source);
    
    // Check for duplicates
    const duplicateId = this.findDuplicate(content, relevanceScore);
    if (duplicateId) {
      console.log(`Duplicate document detected: ${duplicateId}`);
      return duplicateId;
    }

    const document: KnowledgeBaseDocument = {
      id: documentId,
      content,
      metadata: {
        ...metadata,
        lastAccessed: new Date(),
        accessCount: 0
      },
      relevanceScore,
      authorityScore,
      tags: this.extractTags(content),
      isAuthoritative: authorityScore > 0.8,
      expiresAt: this.calculateExpiryDate(relevanceScore, authorityScore)
    };

    this.documents.set(documentId, document);
    
    // Check if cleanup is needed
    if (this.shouldCleanup()) {
      await this.performCleanup();
    }

    console.log(`Added document ${documentId} to knowledge base (relevance: ${relevanceScore.toFixed(2)})`);
    return documentId;
  }

  /**
   * Get document from knowledge base
   */
  getDocument(documentId: string): KnowledgeBaseDocument | null {
    const document = this.documents.get(documentId);
    if (document) {
      // Update access metadata
      document.metadata.lastAccessed = new Date();
      document.metadata.accessCount++;
      
      // Decay relevance score slightly based on time
      this.updateRelevanceScore(document);
    }
    
    return document || null;
  }

  /**
   * Search knowledge base
   */
  searchDocuments(
    query: string,
    options: {
      maxResults?: number;
      minRelevance?: number;
      authoritativeOnly?: boolean;
      documentType?: string;
    } = {}
  ): KnowledgeBaseDocument[] {
    const {
      maxResults = 10,
      minRelevance = 0.3,
      authoritativeOnly = false,
      documentType
    } = options;

    const queryTerms = query.toLowerCase().split(/\s+/);
    const results: Array<{ document: KnowledgeBaseDocument; score: number }> = [];

    for (const document of this.documents.values()) {
      // Apply filters
      if (document.relevanceScore < minRelevance) continue;
      if (authoritativeOnly && !document.isAuthoritative) continue;
      if (documentType && !document.metadata.fileName.toLowerCase().includes(documentType.toLowerCase())) continue;

      // Calculate search score
      const searchScore = this.calculateSearchScore(document, queryTerms);
      
      if (searchScore > 0) {
        results.push({ document, score: searchScore });
      }
    }

    // Sort by score and return top results
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, maxResults).map(result => result.document);
  }

  /**
   * Calculate relevance score for document
   */
  private calculateRelevanceScore(content: string, metadata: KnowledgeBaseDocument['metadata']): number {
    let score = 0.5; // Base score

    // Content length factor
    const contentLength = content.length;
    if (contentLength > 1000 && contentLength < 50000) {
      score += 0.2; // Good length
    } else if (contentLength >= 50000) {
      score += 0.1; // Long but acceptable
    }

    // File type factor
    const fileType = metadata.fileType.toLowerCase();
    const preferredTypes = ['pdf', 'docx', 'txt', 'html'];
    if (preferredTypes.includes(fileType)) {
      score += 0.1;
    }

    // Content quality factors
    const structuredContent = this.hasStructuredContent(content);
    if (structuredContent) {
      score += 0.2;
    }

    // Recency factor
    const daysSinceUpload = (Date.now() - metadata.uploadedAt.getTime()) / (24 * 60 * 60 * 1000);
    if (daysSinceUpload < 7) {
      score += 0.1;
    } else if (daysSinceUpload > 30) {
      score -= 0.1;
    }

    return Math.max(0, Math.min(1, score));
  }

  /**
   * Calculate authority score based on source
   */
  private calculateAuthorityScore(content: string, source?: string): number {
    let score = 0.3; // Base score

    // Check for authoritative sources in content
    if (source) {
      const sourceLower = source.toLowerCase();
      for (const authSource of this.authoritativeSources) {
        if (sourceLower.includes(authSource)) {
          score += 0.5;
          break;
        }
      }
    }

    // Check for official document markers
    const officialMarkers = [
      'certificate number',
      'audit report',
      'compliance',
      'attestation',
      'official',
      'certified'
    ];

    const contentLower = content.toLowerCase();
    const markerCount = officialMarkers.filter(marker => contentLower.includes(marker)).length;
    score += markerCount * 0.1;

    // Check for professional language
    const professionalTerms = [
      'framework',
      'standard',
      'policy',
      'procedure',
      'guideline',
      'requirement'
    ];

    const termCount = professionalTerms.filter(term => contentLower.includes(term)).length;
    score += termCount * 0.05;

    return Math.max(0, Math.min(1, score));
  }

  /**
   * Extract tags from content
   */
  private extractTags(content: string): string[] {
    const tags: string[] = [];
    const contentLower = content.toLowerCase();

    // Document type tags
    const documentTypes = ['soc2', 'iso27001', 'pci', 'coi', 'contract', 'policy'];
    documentTypes.forEach(type => {
      if (contentLower.includes(type)) {
        tags.push(type);
      }
    });

    // Compliance tags
    const complianceTerms = ['compliance', 'security', 'privacy', 'risk', 'audit'];
    complianceTerms.forEach(term => {
      if (contentLower.includes(term)) {
        tags.push(term);
      }
    });

    // Industry tags
    const industryTerms = ['financial', 'healthcare', 'technology', 'government'];
    industryTerms.forEach(term => {
      if (contentLower.includes(term)) {
        tags.push(term);
      }
    });

    return tags;
  }

  /**
   * Check if content has structured format
   */
  private hasStructuredContent(content: string): boolean {
    // Check for structured patterns
    const structuredPatterns = [
      /^\d+\.\s/m, // Numbered lists
      /^[A-Z]+\.\s/m, // Lettered lists
      /:\s*\n/m, // Key-value pairs
      /\|\s.*\s\|/m, // Tables
      /^\s*[-*+]\s/m // Bullet points
    ];

    return structuredPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Find duplicate documents
   */
  private findDuplicate(content: string, relevanceScore: number): string | null {
    for (const [id, document] of this.documents.entries()) {
      const similarity = this.calculateSimilarity(content, document.content);
      if (similarity > this.config.duplicateThreshold) {
        // Keep the more relevant document
        if (document.relevanceScore >= relevanceScore) {
          return id;
        }
      }
    }
    return null;
  }

  /**
   * Calculate similarity between two texts
   */
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(word => words2.has(word)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  /**
   * Calculate search score
   */
  private calculateSearchScore(document: KnowledgeBaseDocument, queryTerms: string[]): number {
    let score = 0;
    const contentLower = document.content.toLowerCase();
    const tagsLower = document.tags.map(tag => tag.toLowerCase());

    // Exact phrase matches
    const exactPhrase = queryTerms.join(' ');
    if (contentLower.includes(exactPhrase)) {
      score += 2;
    }

    // Individual term matches
    for (const term of queryTerms) {
      if (contentLower.includes(term)) {
        score += 1;
      }
      
      // Tag matches get bonus
      if (tagsLower.some(tag => tag.includes(term))) {
        score += 0.5;
      }
    }

    // Relevance and authority bonuses
    score += document.relevanceScore * 0.5;
    if (document.isAuthoritative) {
      score += 0.3;
    }

    // Recency bonus
    const daysSinceAccess = (Date.now() - document.metadata.lastAccessed.getTime()) / (24 * 60 * 60 * 1000);
    if (daysSinceAccess < 7) {
      score += 0.2;
    }

    return score;
  }

  /**
   * Update relevance score based on access patterns
   */
  private updateRelevanceScore(document: KnowledgeBaseDocument): void {
    const daysSinceAccess = (Date.now() - document.metadata.lastAccessed.getTime()) / (24 * 60 * 60 * 1000);
    const decayFactor = Math.max(0.9, 1 - (daysSinceAccess / 365)); // Decay over year
    
    // Boost based on access frequency
    const accessBoost = Math.min(0.2, document.metadata.accessCount * 0.01);
    
    document.relevanceScore = Math.max(0, Math.min(1, document.relevanceScore * decayFactor + accessBoost));
  }

  /**
   * Calculate expiry date for document
   */
  private calculateExpiryDate(relevanceScore: number, authorityScore: number): Date {
    let daysToExpiry = this.config.maxDocumentAge / (24 * 60 * 60 * 1000);
    
    // High relevance and authority documents last longer
    if (relevanceScore > 0.8 && authorityScore > 0.8) {
      daysToExpiry *= 2;
    } else if (relevanceScore > 0.6) {
      daysToExpiry *= 1.5;
    }
    
    return new Date(Date.now() + daysToExpiry * 24 * 60 * 60 * 1000);
  }

  /**
   * Check if cleanup is needed
   */
  private shouldCleanup(): boolean {
    const totalSize = this.calculateTotalSize();
    const documentCount = this.documents.size;
    
    return (
      totalSize > this.config.maxStorageSize ||
      documentCount > 1000 ||
      Date.now() - this.lastCleanup.getTime() > this.config.cleanupIntervalHours * 60 * 60 * 1000
    );
  }

  /**
   * Perform cleanup of knowledge base
   */
  async performCleanup(): Promise<CleanupResult> {
    const result: CleanupResult = {
      documentsRemoved: 0,
      spaceFreed: 0,
      reasons: {
        expired: 0,
        lowRelevance: 0,
        duplicate: 0,
        corrupted: 0
      }
    };

    const now = new Date();
    const documentsToRemove: string[] = [];

    for (const [id, document] of this.documents.entries()) {
      let shouldRemove = false;
      let reason = '';

      // Check expiry
      if (document.expiresAt && document.expiresAt < now) {
        shouldRemove = true;
        reason = 'expired';
      }
      // Check relevance
      else if (document.relevanceScore < this.config.minRelevanceScore) {
        shouldRemove = true;
        reason = 'lowRelevance';
      }
      // Check corruption
      else if (!document.content || document.content.length === 0) {
        shouldRemove = true;
        reason = 'corrupted';
      }

      if (shouldRemove) {
        documentsToRemove.push(id);
        result.documentsRemoved++;
        result.spaceFreed += document.metadata.size;
        result.reasons[reason as keyof typeof result.reasons]++;
      }
    }

    // Remove documents
    for (const id of documentsToRemove) {
      this.documents.delete(id);
    }

    this.lastCleanup = now;
    
    console.log(`Knowledge base cleanup completed: removed ${result.documentsRemoved} documents, freed ${result.spaceFreed} bytes`);
    
    return result;
  }

  /**
   * Calculate total storage used
   */
  private calculateTotalSize(): number {
    let totalSize = 0;
    for (const document of this.documents.values()) {
      totalSize += document.metadata.size;
    }
    return totalSize;
  }

  /**
   * Start automatic cleanup
   */
  private startAutomaticCleanup(): void {
    this.cleanupInterval = setInterval(async () => {
      try {
        await this.performCleanup();
      } catch (error) {
        console.error('Automatic knowledge base cleanup failed:', error);
      }
    }, this.config.cleanupIntervalHours * 60 * 60 * 1000);
  }

  /**
   * Stop automatic cleanup
   */
  stopAutomaticCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Generate unique document ID
   */
  private generateDocumentId(): string {
    return `kb_doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get knowledge base statistics
   */
  getStats(): KnowledgeBaseStats {
    const documents = Array.from(this.documents.values());
    const authoritativeDocs = documents.filter(doc => doc.isAuthoritative);
    const avgRelevance = documents.length > 0 
      ? documents.reduce((sum, doc) => sum + doc.relevanceScore, 0) / documents.length 
      : 0;
    
    const documentsExpiring = documents.filter(doc => 
      doc.expiresAt && doc.expiresAt < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    ).length;

    return {
      totalDocuments: documents.length,
      authoritativeDocuments: authoritativeDocs.length,
      averageRelevanceScore: avgRelevance,
      lastCleanup: this.lastCleanup,
      documentsExpiring,
      storageUsed: this.calculateTotalSize()
    };
  }

  /**
   * Validate authoritative sources
   */
  async validateAuthoritativeSources(): Promise<{
    valid: number;
    invalid: number;
    updated: number;
  }> {
    let valid = 0;
    let invalid = 0;
    let updated = 0;

    for (const document of this.documents.values()) {
      if (document.isAuthoritative) {
        // In a real implementation, this would verify the source
        // For now, we'll just check if the document still meets criteria
        const currentAuthorityScore = this.calculateAuthorityScore(document.content);
        
        if (currentAuthorityScore > 0.8) {
          valid++;
        } else {
          document.isAuthoritative = false;
          document.authorityScore = currentAuthorityScore;
          invalid++;
          updated++;
        }
      }
    }

    return { valid, invalid, updated };
  }

  /**
   * Destroy knowledge base manager
   */
  destroy(): void {
    this.stopAutomaticCleanup();
    this.documents.clear();
    this.authoritativeSources.clear();
  }
}

// Global singleton instance
let knowledgeBaseManager: KnowledgeBaseManager | null = null;

export function getKnowledgeBaseManager(): KnowledgeBaseManager {
  if (!knowledgeBaseManager) {
    knowledgeBaseManager = new KnowledgeBaseManager();
  }
  return knowledgeBaseManager;
}

export function destroyKnowledgeBaseManager(): void {
  if (knowledgeBaseManager) {
    knowledgeBaseManager.destroy();
    knowledgeBaseManager = null;
  }
}