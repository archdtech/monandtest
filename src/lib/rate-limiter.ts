// Rate Limiting Protection for CassidyAI API
// Implements token bucket algorithm with exponential backoff

export interface RateLimitConfig {
  requestsPerSecond: number;
  burstSize: number;
  windowMs: number;
}

export interface RateLimitStatus {
  allowed: boolean;
  tokensRemaining: number;
  resetTime: Date;
  retryAfter?: number;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringPeriod: number;
}

export enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN'
}

export class RateLimiter {
  private tokens: number;
  private lastRefill: Date;
  private requestTimes: number[] = [];
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
    this.tokens = config.burstSize;
    this.lastRefill = new Date();
  }

  /**
   * Check if request is allowed and consume token
   */
  async checkLimit(): Promise<RateLimitStatus> {
    this.refillTokens();

    const now = Date.now();
    
    // Clean old request times
    this.requestTimes = this.requestTimes.filter(time => 
      now - time < this.config.windowMs
    );

    // Check if we have tokens available
    if (this.tokens >= 1) {
      this.tokens--;
      this.requestTimes.push(now);
      
      return {
        allowed: true,
        tokensRemaining: this.tokens,
        resetTime: new Date(now + this.config.windowMs)
      };
    }

    // Calculate retry after time
    const oldestRequest = this.requestTimes[0];
    const retryAfter = Math.max(1, Math.ceil((oldestRequest + this.config.windowMs - now) / 1000));

    return {
      allowed: false,
      tokensRemaining: 0,
      resetTime: new Date(oldestRequest + this.config.windowMs),
      retryAfter
    };
  }

  /**
   * Wait for available token (blocking)
   */
  async waitForSlot(): Promise<void> {
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      const status = await this.checkLimit();
      
      if (status.allowed) {
        return;
      }

      if (status.retryAfter) {
        const delay = Math.min(status.retryAfter * 1000, 5000); // Max 5 second wait
        await this.sleep(delay);
      }
      
      attempts++;
    }

    throw new Error('Rate limit: Unable to acquire token after maximum attempts');
  }

  /**
   * Refill tokens based on elapsed time
   */
  private refillTokens(): void {
    const now = new Date();
    const elapsed = now.getTime() - this.lastRefill.getTime();
    const tokensToAdd = Math.floor(elapsed / (1000 / this.config.requestsPerSecond));
    
    if (tokensToAdd > 0) {
      this.tokens = Math.min(this.config.burstSize, this.tokens + tokensToAdd);
      this.lastRefill = now;
    }
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get current status
   */
  getStatus(): {
    tokensRemaining: number;
    requestsInWindow: number;
    maxTokens: number;
    requestsPerSecond: number;
  } {
    this.refillTokens();
    
    return {
      tokensRemaining: this.tokens,
      requestsInWindow: this.requestTimes.length,
      maxTokens: this.config.burstSize,
      requestsPerSecond: this.config.requestsPerSecond
    };
  }
}

export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private successCount: number = 0;
  private config: CircuitBreakerConfig;

  constructor(config: CircuitBreakerConfig) {
    this.config = config;
  }

  /**
   * Execute operation with circuit breaker protection
   */
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.state = CircuitBreakerState.HALF_OPEN;
        this.successCount = 0;
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  /**
   * Handle successful operation
   */
  private onSuccess(): void {
    this.failureCount = 0;
    
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= 3) { // Success threshold for half-open state
        this.state = CircuitBreakerState.CLOSED;
      }
    }
  }

  /**
   * Handle failed operation
   */
  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.state = CircuitBreakerState.OPEN;
    } else if (this.failureCount >= this.config.failureThreshold) {
      this.state = CircuitBreakerState.OPEN;
    }
  }

  /**
   * Check if circuit breaker should attempt reset
   */
  private shouldAttemptReset(): boolean {
    return Date.now() - this.lastFailureTime >= this.config.recoveryTimeout;
  }

  /**
   * Get current state
   */
  getState(): {
    state: CircuitBreakerState;
    failureCount: number;
    successCount: number;
    lastFailureTime: Date | null;
  } {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime ? new Date(this.lastFailureTime) : null
    };
  }

  /**
   * Reset circuit breaker
   */
  reset(): void {
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = 0;
  }
}

export class AdvancedRateLimiter {
  private rateLimiter: RateLimiter;
  private circuitBreaker: CircuitBreaker;
  private requestQueue: Array<() => Promise<any>> = [];
  private processing: boolean = false;

  constructor() {
    // CassidyAI typically allows ~60 requests per minute
    this.rateLimiter = new RateLimiter({
      requestsPerSecond: 1, // Conservative rate
      burstSize: 5, // Allow burst of 5 requests
      windowMs: 60000 // 1 minute window
    });

    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: 5, // Open after 5 failures
      recoveryTimeout: 60000, // Try again after 1 minute
      monitoringPeriod: 300000 // 5 minute monitoring period
    });
  }

  /**
   * Execute operation with rate limiting and circuit breaker
   */
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    return this.circuitBreaker.execute(async () => {
      await this.rateLimiter.waitForSlot();
      return operation();
    });
  }

  /**
   * Execute with exponential backoff retry
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.execute(operation);
      } catch (error) {
        lastError = error as Error;
        
        // Don't retry on certain errors
        if (this.isNonRetryableError(error)) {
          throw error;
        }
        
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Max 10 second delay
          await this.sleep(delay);
        }
      }
    }
    
    throw lastError!;
  }

  /**
   * Check if error is non-retryable
   */
  private isNonRetryableError(error: any): boolean {
    const errorMessage = error?.message?.toLowerCase() || '';
    
    // Authentication errors
    if (errorMessage.includes('unauthorized') || 
        errorMessage.includes('authentication') ||
        errorMessage.includes('invalid api key')) {
      return true;
    }
    
    // Invalid request errors
    if (errorMessage.includes('bad request') ||
        errorMessage.includes('invalid request') ||
        errorMessage.includes('validation error')) {
      return true;
    }
    
    // Rate limit errors are handled by rate limiter
    if (errorMessage.includes('rate limit') ||
        errorMessage.includes('too many requests')) {
      return true;
    }
    
    return false;
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get comprehensive status
   */
  getStatus(): {
    rateLimiter: any;
    circuitBreaker: any;
    queueLength: number;
    processing: boolean;
  } {
    return {
      rateLimiter: this.rateLimiter.getStatus(),
      circuitBreaker: this.circuitBreaker.getState(),
      queueLength: this.requestQueue.length,
      processing: this.processing
    };
  }

  /**
   * Reset all components
   */
  reset(): void {
    this.circuitBreaker.reset();
    this.requestQueue = [];
    this.processing = false;
  }
}

// Global singleton instance
let advancedRateLimiter: AdvancedRateLimiter | null = null;

export function getAdvancedRateLimiter(): AdvancedRateLimiter {
  if (!advancedRateLimiter) {
    advancedRateLimiter = new AdvancedRateLimiter();
  }
  return advancedRateLimiter;
}