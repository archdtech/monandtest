import { performance } from 'perf_hooks';

export interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private timers: Map<string, number> = new Map();
  private maxMetrics: number;

  constructor(maxMetrics: number = 10000) {
    this.maxMetrics = maxMetrics;
  }

  startTimer(name: string): void {
    this.timers.set(name, performance.now());
  }

  endTimer(name: string, metadata?: Record<string, any>): number {
    const startTime = this.timers.get(name);
    if (!startTime) {
      throw new Error(`Timer '${name}' not found`);
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    this.addMetric({
      name,
      duration,
      timestamp: new Date(),
      metadata,
    });

    this.timers.delete(name);
    return duration;
  }

  addMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    
    // Keep only the most recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }
  }

  getMetrics(name?: string, limit?: number): PerformanceMetric[] {
    let filtered = this.metrics;
    
    if (name) {
      filtered = filtered.filter(m => m.name === name);
    }
    
    if (limit) {
      filtered = filtered.slice(-limit);
    }
    
    return filtered;
  }

  getAverageDuration(name: string, timeWindow?: number): number {
    const metrics = this.getMetrics(name);
    
    let filtered = metrics;
    if (timeWindow) {
      const cutoff = new Date(Date.now() - timeWindow * 1000);
      filtered = metrics.filter(m => m.timestamp >= cutoff);
    }
    
    if (filtered.length === 0) {
      return 0;
    }
    
    const total = filtered.reduce((sum, m) => sum + m.duration, 0);
    return total / filtered.length;
  }

  getPercentile(name: string, percentile: number, timeWindow?: number): number {
    const metrics = this.getMetrics(name);
    
    let filtered = metrics;
    if (timeWindow) {
      const cutoff = new Date(Date.now() - timeWindow * 1000);
      filtered = metrics.filter(m => m.timestamp >= cutoff);
    }
    
    if (filtered.length === 0) {
      return 0;
    }
    
    const durations = filtered.map(m => m.duration).sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * durations.length) - 1;
    
    return durations[Math.max(0, index)];
  }

  getStats(name: string, timeWindow?: number): {
    count: number;
    average: number;
    min: number;
    max: number;
    p50: number;
    p95: number;
    p99: number;
  } {
    const metrics = this.getMetrics(name);
    
    let filtered = metrics;
    if (timeWindow) {
      const cutoff = new Date(Date.now() - timeWindow * 1000);
      filtered = metrics.filter(m => m.timestamp >= cutoff);
    }
    
    if (filtered.length === 0) {
      return {
        count: 0,
        average: 0,
        min: 0,
        max: 0,
        p50: 0,
        p95: 0,
        p99: 0,
      };
    }
    
    const durations = filtered.map(m => m.duration).sort((a, b) => a - b);
    
    return {
      count: filtered.length,
      average: durations.reduce((sum, d) => sum + d, 0) / durations.length,
      min: durations[0],
      max: durations[durations.length - 1],
      p50: this.getPercentile(name, 50, timeWindow),
      p95: this.getPercentile(name, 95, timeWindow),
      p99: this.getPercentile(name, 99, timeWindow),
    };
  }

  clear(): void {
    this.metrics = [];
    this.timers.clear();
  }

  export(): PerformanceMetric[] {
    return [...this.metrics];
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Performance monitoring middleware
export function withPerformanceMonitoring<T>(
  name: string,
  fn: (...args: any[]) => Promise<T>,
  metadata?: Record<string, any>
) {
  return async (...args: any[]): Promise<T> => {
    const timerName = `${name}_${Date.now()}`;
    performanceMonitor.startTimer(timerName);
    
    try {
      const result = await fn(...args);
      
      performanceMonitor.endTimer(timerName, {
        ...metadata,
        success: true,
      });
      
      return result;
    } catch (error) {
      performanceMonitor.endTimer(timerName, {
        ...metadata,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      
      throw error;
    }
  };
}

// API route performance monitoring decorator
export function trackPerformance(name: string) {
  return (target: any, propertyName: string, descriptor: PropertyDescriptor) => {
    const method = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const timerName = `${name}_${propertyName}`;
      performanceMonitor.startTimer(timerName);
      
      try {
        const result = await method.apply(this, args);
        
        performanceMonitor.endTimer(timerName, {
          method: propertyName,
          class: target.constructor.name,
          success: true,
        });
        
        return result;
      } catch (error) {
        performanceMonitor.endTimer(timerName, {
          method: propertyName,
          class: target.constructor.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        
        throw error;
      }
    };
  };
}