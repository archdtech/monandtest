import { LRUCache } from 'lru-cache';

// Simple in-memory cache with TTL support
export class MemoryCache {
  private cache: LRUCache<string, any>;

  constructor(options: { maxSize: number; ttl: number }) {
    this.cache = new LRUCache({
      max: options.maxSize,
      ttl: options.ttl * 1000, // Convert to milliseconds
    });
  }

  async get<T>(key: string): Promise<T | null> {
    const value = this.cache.get(key);
    return value || null;
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    this.cache.set(key, value, { ttl: ttl ? ttl * 1000 : undefined });
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  async has(key: string): Promise<boolean> {
    return this.cache.has(key);
  }

  async size(): Promise<number> {
    return this.cache.size;
  }
}

// Cache instances for different use cases
export const documentCache = new MemoryCache({ maxSize: 1000, ttl: 300 }); // 5 minutes
export const vendorCache = new MemoryCache({ maxSize: 500, ttl: 600 }); // 10 minutes
export const ruleCache = new MemoryCache({ maxSize: 100, ttl: 1800 }); // 30 minutes
export const reportCache = new MemoryCache({ maxSize: 50, ttl: 3600 }); // 1 hour

// Cache key generators
export const cacheKeys = {
  document: (id: string) => `document:${id}`,
  documents: (params: string) => `documents:${params}`,
  vendor: (id: string) => `vendor:${id}`,
  vendors: (params: string) => `vendors:${params}`,
  ruleResult: (id: string) => `rule_result:${id}`,
  portfolioReport: (params: string) => `portfolio_report:${params}`,
  vendorReport: (id: string, params: string) => `vendor_report:${id}:${params}`,
  analyticsOverview: (timeRange: string) => `analytics_overview:${timeRange}`,
  analyticsTrends: (timeRange: string) => `analytics_trends:${timeRange}`,
  analyticsRisk: (timeRange: string) => `analytics_risk:${timeRange}`,
};

// Cache decorator for API routes
export function withCache<T>(
  cache: MemoryCache,
  keyGenerator: (...args: any[]) => string,
  ttl?: number
) {
  return (target: any, propertyName: string, descriptor: PropertyDescriptor) => {
    const method = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const key = keyGenerator(...args);
      
      // Try to get from cache first
      const cached = await cache.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // Execute the original method
      const result = await method.apply(this, args);
      
      // Cache the result
      await cache.set(key, result, ttl);
      
      return result;
    };
  };
}