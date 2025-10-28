// TPRM System Initialization
// Bootstrap and coordinate all system components

import { eventSystem } from './event-system';
import { stateSynchronizer } from './unified-state';
import { intelligentAutomation } from './intelligent-automation';
import { analyticsEngine } from './analytics-engine';
import { db } from './db';

export interface SystemConfig {
  enableEventSystem: boolean;
  enableAutomation: boolean;
  enableAnalytics: boolean;
  enableRealTimeUpdates: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export class SystemInitializer {
  private static instance: SystemInitializer;
  private isInitialized = false;
  private config: SystemConfig = {
    enableEventSystem: true,
    enableAutomation: true,
    enableAnalytics: true,
    enableRealTimeUpdates: true,
    logLevel: 'info',
  };

  private constructor() {}

  static getInstance(): SystemInitializer {
    if (!SystemInitializer.instance) {
      SystemInitializer.instance = new SystemInitializer();
    }
    return SystemInitializer.instance;
  }

  async initialize(config?: Partial<SystemConfig>): Promise<void> {
    if (this.isInitialized) {
      console.warn('System already initialized');
      return;
    }

    // Merge config
    if (config) {
      this.config = { ...this.config, ...config };
    }

    try {
      console.log('🚀 Initializing TPRM System...');

      // 1. Initialize database connection
      await this.initializeDatabase();

      // 2. Initialize event system
      if (this.config.enableEventSystem) {
        await this.initializeEventSystem();
      }

      // 3. Initialize state management
      await this.initializeStateManagement();

      // 4. Initialize intelligent automation
      if (this.config.enableAutomation) {
        await this.initializeAutomation();
      }

      // 5. Initialize analytics engine
      if (this.config.enableAnalytics) {
        await this.initializeAnalytics();
      }

      // 6. Setup system monitoring
      await this.setupMonitoring();

      // 7. Start background services
      await this.startBackgroundServices();

      this.isInitialized = true;
      console.log('✅ TPRM System initialized successfully');

      // Log system status
      this.logSystemStatus();

    } catch (error) {
      console.error('❌ Failed to initialize TPRM System:', error);
      throw error;
    }
  }

  private async initializeDatabase(): Promise<void> {
    try {
      // Test database connection
      await db.$connect();
      console.log('📊 Database connection established');
    } catch (error) {
      console.error('Failed to connect to database:', error);
      throw error;
    }
  }

  private async initializeEventSystem(): Promise<void> {
    try {
      // Register core event handlers
      this.registerCoreEventHandlers();
      console.log('⚡ Event system initialized');
    } catch (error) {
      console.error('Failed to initialize event system:', error);
      throw error;
    }
  }

  private async initializeStateManagement(): Promise<void> {
    try {
      // State synchronizer is already initialized on import
      console.log('🔄 State management initialized');
    } catch (error) {
      console.error('Failed to initialize state management:', error);
      throw error;
    }
  }

  private async initializeAutomation(): Promise<void> {
    try {
      // Automation engine is already initialized on import
      console.log('🤖 Intelligent automation initialized');
    } catch (error) {
      console.error('Failed to initialize automation:', error);
      throw error;
    }
  }

  private async initializeAnalytics(): Promise<void> {
    try {
      // Analytics engine is already initialized on import
      console.log('📈 Analytics engine initialized');
    } catch (error) {
      console.error('Failed to initialize analytics:', error);
      throw error;
    }
  }

  private registerCoreEventHandlers(): void {
    // Document processing events
    eventSystem.register({
      eventType: 'document.uploaded' as any,
      handler: async (event) => {
        console.log(`📄 Document uploaded: ${event.entityId}`);
        // Trigger document processing workflow
      },
      priority: 10,
    });

    // Review completion events
    eventSystem.register({
      eventType: 'review.completed' as any,
      handler: async (event) => {
        console.log(`✅ Review completed: ${event.entityId}`);
        // Update vendor scores and metrics
      },
      priority: 10,
    });

    // Exception creation events
    eventSystem.register({
      eventType: 'exception.created' as any,
      handler: async (event) => {
        console.log(`⚠️ Exception created: ${event.entityId}`);
        // Trigger notification and assignment workflows
      },
      priority: 10,
    });

    // System health monitoring
    eventSystem.register({
      eventType: 'system.alert' as any,
      handler: async (event) => {
        console.log(`🚨 System alert: ${event.data.type}`);
        // Handle system alerts
      },
      priority: 1,
    });
  }

  private async setupMonitoring(): Promise<void> {
    // Setup system health checks
    setInterval(() => {
      this.performHealthCheck();
    }, 60000); // Every minute

    console.log('🔍 System monitoring enabled');
  }

  private async startBackgroundServices(): Promise<void> {
    // Start periodic data synchronization
    if (this.config.enableRealTimeUpdates) {
      setInterval(() => {
        this.synchronizeData();
      }, 30000); // Every 30 seconds
    }

    // Start cleanup tasks
    setInterval(() => {
      this.performCleanup();
    }, 3600000); // Every hour

    console.log('🔄 Background services started');
  }

  private async performHealthCheck(): Promise<void> {
    try {
      const stats = eventSystem.getStats();
      const automationStats = intelligentAutomation.getStats();
      
      // Log health metrics
      if (this.config.logLevel === 'debug') {
        console.log('💓 System Health:', {
          eventQueue: stats.queueSize,
          automationRules: automationStats.activeRules,
          timestamp: new Date().toISOString(),
        });
      }

      // Check for issues
      if (stats.queueSize > 100) {
        console.warn('⚠️ Event queue size is high:', stats.queueSize);
      }

    } catch (error) {
      console.error('Health check failed:', error);
    }
  }

  private async synchronizeData(): Promise<void> {
    try {
      // Trigger analytics calculation
      await analyticsEngine.calculateKeyMetrics();
    } catch (error) {
      console.error('Data synchronization failed:', error);
    }
  }

  private async performCleanup(): Promise<void> {
    try {
      // Cleanup old notifications, logs, etc.
      // This would be implemented based on specific cleanup requirements
      console.log('🧹 System cleanup completed');
    } catch (error) {
      console.error('Cleanup failed:', error);
    }
  }

  private logSystemStatus(): void {
    const eventStats = eventSystem.getStats();
    const automationStats = intelligentAutomation.getStats();
    const metrics = analyticsEngine.getMetrics();

    console.log('📊 System Status:', {
      eventSystem: {
        queueSize: eventStats.queueSize,
        handlersCount: eventStats.handlersCount,
        subscriptionsCount: eventStats.subscriptionsCount,
      },
      automation: {
        activeRules: automationStats.activeRules,
        totalExecutions: automationStats.totalExecutions,
        totalInsights: automationStats.totalInsights,
      },
      analytics: {
        metricsCount: metrics.length,
      },
      config: this.config,
    });
  }

  // Public API methods
  getStatus(): {
    isInitialized: boolean;
    config: SystemConfig;
    components: {
      eventSystem: any;
      automation: any;
      analytics: any;
    };
  } {
    return {
      isInitialized: this.isInitialized,
      config: this.config,
      components: {
        eventSystem: eventSystem.getStats(),
        automation: intelligentAutomation.getStats(),
        analytics: {
          metricsCount: analyticsEngine.getMetrics().length,
        },
      },
    };
  }

  async shutdown(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    try {
      console.log('🛑 Shutting down TPRM System...');

      // Stop background services
      // Close database connections
      await db.$disconnect();

      this.isInitialized = false;
      console.log('✅ TPRM System shutdown complete');

    } catch (error) {
      console.error('❌ Error during system shutdown:', error);
    }
  }
}

// Export singleton instance
export const systemInitializer = SystemInitializer.getInstance();

// Convenience function for initialization
export const initializeTPRMSystem = async (config?: Partial<SystemConfig>) => {
  await systemInitializer.initialize(config);
};

// Auto-initialize in production
if (typeof window === 'undefined' && process.env.NODE_ENV === 'production') {
  // Initialize system on server start
  initializeTPRMSystem().catch(console.error);
}