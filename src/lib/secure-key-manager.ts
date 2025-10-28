// Secure API Key Management for CassidyAI
// Implements key rotation, validation, and secure storage

import crypto from 'crypto';

export interface KeyUsageStats {
  keyId: string;
  usageCount: number;
  lastUsed: Date;
  createdAt: Date;
  expiresAt: Date;
  isActive: boolean;
}

export interface SecureKeyConfig {
  keyId: string;
  keyValue: string;
  createdAt: Date;
  expiresAt: Date;
  maxUsage?: number;
  scope?: string[];
}

export class SecureKeyManager {
  private keys: Map<string, SecureKeyConfig> = new Map();
  private usageStats: Map<string, KeyUsageStats> = new Map();
  private currentKeyId: string | null = null;
  private rotationInterval: NodeJS.Timeout | null = null;

  constructor(private options: {
    rotationDays?: number;
    maxUsagePerKey?: number;
    keyRetentionDays?: number;
  } = {}) {
    this.options = {
      rotationDays: 30,
      maxUsagePerKey: 10000,
      keyRetentionDays: 90,
      ...options
    };

    // Initialize with environment key
    this.initializeFromEnvironment();
    
    // Start automatic rotation
    this.startAutomaticRotation();
  }

  /**
   * Initialize from environment variables
   */
  private initializeFromEnvironment(): void {
    const envKey = process.env.CASSIDY_API_KEY;
    if (!envKey) {
      console.warn('CASSIDY_API_KEY not found in environment');
      return;
    }

    const keyId = this.generateKeyId();
    const keyConfig: SecureKeyConfig = {
      keyId,
      keyValue: envKey,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.options.rotationDays! * 24 * 60 * 60 * 1000),
      maxUsage: this.options.maxUsagePerKey,
      scope: ['document_processing', 'classification']
    };

    this.keys.set(keyId, keyConfig);
    this.currentKeyId = keyId;
    
    // Initialize usage stats
    this.usageStats.set(keyId, {
      keyId,
      usageCount: 0,
      lastUsed: new Date(),
      createdAt: new Date(),
      expiresAt: keyConfig.expiresAt,
      isActive: true
    });

    console.log(`Initialized secure key manager with key: ${keyId}`);
  }

  /**
   * Get current active API key
   */
  async getCurrentKey(): Promise<{ keyId: string; keyValue: string }> {
    if (!this.currentKeyId) {
      throw new Error('No active API key available');
    }

    const keyConfig = this.keys.get(this.currentKeyId);
    if (!keyConfig) {
      throw new Error('Current key configuration not found');
    }

    // Check if key is expired
    if (new Date() > keyConfig.expiresAt) {
      await this.rotateKey();
      return this.getCurrentKey();
    }

    // Check usage limits
    const stats = this.usageStats.get(this.currentKeyId);
    if (stats && stats.usageCount >= (keyConfig.maxUsage || Infinity)) {
      await this.rotateKey();
      return this.getCurrentKey();
    }

    // Update usage stats
    if (stats) {
      stats.usageCount++;
      stats.lastUsed = new Date();
    }

    return {
      keyId: this.currentKeyId,
      keyValue: keyConfig.keyValue
    };
  }

  /**
   * Rotate API key
   */
  async rotateKey(): Promise<void> {
    console.log('Rotating API key...');
    
    // Deactivate current key
    if (this.currentKeyId) {
      const currentStats = this.usageStats.get(this.currentKeyId);
      if (currentStats) {
        currentStats.isActive = false;
      }
    }

    // Generate new key ID
    const newKeyId = this.generateKeyId();
    
    // In production, this would fetch from secure key vault
    // For now, we'll use the environment key with new ID
    const envKey = process.env.CASSIDY_API_KEY;
    if (!envKey) {
      throw new Error('Cannot rotate key: CASSIDY_API_KEY not available');
    }

    const newKeyConfig: SecureKeyConfig = {
      keyId: newKeyId,
      keyValue: envKey,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.options.rotationDays! * 24 * 60 * 60 * 1000),
      maxUsage: this.options.maxUsagePerKey,
      scope: ['document_processing', 'classification']
    };

    this.keys.set(newKeyId, newKeyConfig);
    this.currentKeyId = newKeyId;

    // Initialize new usage stats
    this.usageStats.set(newKeyId, {
      keyId: newKeyId,
      usageCount: 0,
      lastUsed: new Date(),
      createdAt: new Date(),
      expiresAt: newKeyConfig.expiresAt,
      isActive: true
    });

    console.log(`API key rotated successfully. New key ID: ${newKeyId}`);
  }

  /**
   * Validate API key format and security
   */
  validateKey(keyValue: string): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];

    // Check key length
    if (keyValue.length < 20) {
      issues.push('Key too short (minimum 20 characters)');
    }

    // Check key format (should contain letters, numbers, and some special chars)
    if (!/^[a-zA-Z0-9_\-\.]+$/.test(keyValue)) {
      issues.push('Key contains invalid characters');
    }

    // Check for common weak patterns
    if (keyValue.toLowerCase().includes('test') || 
        keyValue.toLowerCase().includes('demo') ||
        keyValue.toLowerCase().includes('example')) {
      issues.push('Key appears to be a test/demo key');
    }

    return {
      isValid: issues.length === 0,
      issues
    };
  }

  /**
   * Get key usage statistics
   */
  getKeyUsageStats(keyId?: string): KeyUsageStats | null {
    if (keyId) {
      return this.usageStats.get(keyId) || null;
    }
    
    if (this.currentKeyId) {
      return this.usageStats.get(this.currentKeyId) || null;
    }
    
    return null;
  }

  /**
   * Revoke a key
   */
  async revokeKey(keyId: string): Promise<void> {
    const keyConfig = this.keys.get(keyId);
    if (!keyConfig) {
      throw new Error(`Key ${keyId} not found`);
    }

    // Remove key
    this.keys.delete(keyId);
    
    // Update usage stats
    const stats = this.usageStats.get(keyId);
    if (stats) {
      stats.isActive = false;
    }

    // If this was the current key, rotate to new one
    if (this.currentKeyId === keyId) {
      await this.rotateKey();
    }

    console.log(`Key ${keyId} revoked successfully`);
  }

  /**
   * Start automatic key rotation
   */
  private startAutomaticRotation(): void {
    const rotationMs = this.options.rotationDays! * 24 * 60 * 60 * 1000;
    
    this.rotationInterval = setInterval(async () => {
      try {
        await this.rotateKey();
      } catch (error) {
        console.error('Automatic key rotation failed:', error);
      }
    }, rotationMs);
  }

  /**
   * Stop automatic key rotation
   */
  stopAutomaticRotation(): void {
    if (this.rotationInterval) {
      clearInterval(this.rotationInterval);
      this.rotationInterval = null;
    }
  }

  /**
   * Generate unique key ID
   */
  private generateKeyId(): string {
    return `key_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Clean up expired keys
   */
  cleanupExpiredKeys(): void {
    const now = new Date();
    const retentionMs = this.options.keyRetentionDays! * 24 * 60 * 60 * 1000;
    const cutoffDate = new Date(now.getTime() - retentionMs);

    for (const [keyId, keyConfig] of this.keys.entries()) {
      if (keyConfig.expiresAt < cutoffDate) {
        this.keys.delete(keyId);
        this.usageStats.delete(keyId);
        console.log(`Cleaned up expired key: ${keyId}`);
      }
    }
  }

  /**
   * Get security status
   */
  getSecurityStatus(): {
    totalKeys: number;
    activeKeys: number;
    currentKeyId: string | null;
    lastRotation: Date | null;
    nextRotation: Date | null;
    securityIssues: string[];
  } {
    const activeKeys = Array.from(this.usageStats.values()).filter(stats => stats.isActive).length;
    const currentKey = this.currentKeyId ? this.usageStats.get(this.currentKeyId) : null;
    
    const securityIssues: string[] = [];
    
    // Check for security issues
    if (!this.currentKeyId) {
      securityIssues.push('No active API key');
    }
    
    if (currentKey && currentKey.usageCount > (this.options.maxUsagePerKey! * 0.8)) {
      securityIssues.push('Current key approaching usage limit');
    }
    
    if (currentKey && currentKey.expiresAt < new Date(Date.now() + 24 * 60 * 60 * 1000)) {
      securityIssues.push('Current key expires within 24 hours');
    }

    return {
      totalKeys: this.keys.size,
      activeKeys,
      currentKeyId: this.currentKeyId,
      lastRotation: currentKey?.createdAt || null,
      nextRotation: currentKey?.expiresAt || null,
      securityIssues
    };
  }

  /**
   * Destroy key manager and clean up resources
   */
  destroy(): void {
    this.stopAutomaticRotation();
    this.keys.clear();
    this.usageStats.clear();
    this.currentKeyId = null;
  }
}

// Global singleton instance
let secureKeyManager: SecureKeyManager | null = null;

export function getSecureKeyManager(): SecureKeyManager {
  if (!secureKeyManager) {
    secureKeyManager = new SecureKeyManager({
      rotationDays: 30,
      maxUsagePerKey: 10000,
      keyRetentionDays: 90
    });
  }
  return secureKeyManager;
}

export function destroySecureKeyManager(): void {
  if (secureKeyManager) {
    secureKeyManager.destroy();
    secureKeyManager = null;
  }
}