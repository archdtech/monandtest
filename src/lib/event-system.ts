// TPRM Event-Driven Architecture System
// Central event hub for real-time system coordination

export interface SystemEvent {
  id: string;
  type: EventType;
  entityType: EntityType;
  entityId: string;
  data: any;
  timestamp: Date;
  userId?: string;
  correlationId?: string;
}

export enum EventType {
  // Document Events
  DOCUMENT_UPLOADED = 'document.uploaded',
  DOCUMENT_PROCESSED = 'document.processed',
  DOCUMENT_CLASSIFIED = 'document.classified',
  DOCUMENT_EXPIRED = 'document.expired',
  
  // Review Events
  REVIEW_STARTED = 'review.started',
  REVIEW_COMPLETED = 'review.completed',
  REVIEW_FAILED = 'review.failed',
  
  // Rule Events
  RULE_EVALUATED = 'rule.evaluated',
  RULE_FAILED = 'rule.failed',
  POLICY_CHANGED = 'policy.changed',
  
  // Exception Events
  EXCEPTION_CREATED = 'exception.created',
  EXCEPTION_ASSIGNED = 'exception.assigned',
  EXCEPTION_RESOLVED = 'exception.resolved',
  EXCEPTION_ESCALATED = 'exception.escalated',
  
  // Vendor Events
  VENDOR_ONBOARDED = 'vendor.onboarded',
  VENDOR_RISK_CHANGED = 'vendor.risk_changed',
  VENDOR_TIER_CHANGED = 'vendor.tier_changed',
  
  // User Events
  USER_AUTHENTICATED = 'user.authenticated',
  USER_LOGOUT = 'user.logout',
  USER_PREFERENCES_UPDATED = 'user.preferences_updated',
  
  // System Events
  SYSTEM_ALERT = 'system.alert',
  PERFORMANCE_THRESHOLD = 'performance.threshold',
  AUDIT_LOG = 'audit.log'
}

export enum EntityType {
  DOCUMENT = 'document',
  VENDOR = 'vendor',
  REVIEW = 'review',
  RULE = 'rule',
  EXCEPTION = 'exception',
  POLICY = 'policy',
  USER = 'user'
}

export interface EventHandler {
  eventType: EventType;
  handler: (event: SystemEvent) => Promise<void>;
  priority: number;
}

export interface EventSubscription {
  id: string;
  userId: string;
  eventTypes: EventType[];
  filters: {
    entityType?: EntityType;
    entityId?: string;
    severity?: string[];
  };
  isActive: boolean;
}

class EventSystem {
  private handlers: Map<EventType, EventHandler[]> = new Map();
  private subscriptions: Map<string, EventSubscription> = new Map();
  private eventQueue: SystemEvent[] = [];
  private isProcessing = false;

  // Register event handler
  register(handler: EventHandler): void {
    const handlers = this.handlers.get(handler.eventType) || [];
    handlers.push(handler);
    handlers.sort((a, b) => b.priority - a.priority); // Sort by priority
    this.handlers.set(handler.eventType, handlers);
  }

  // Unregister event handler
  unregister(eventType: EventType, handlerId: string): void {
    const handlers = this.handlers.get(eventType) || [];
    const filtered = handlers.filter(h => h.handler.name !== handlerId);
    this.handlers.set(eventType, filtered);
  }

  // Publish event (alias for emit for compatibility)
  async publish(event: Omit<SystemEvent, 'id' | 'timestamp'>): Promise<void> {
    await this.emit(event);
  }

  // Emit event (main method)
  async emit(event: Omit<SystemEvent, 'id' | 'timestamp'>): Promise<void> {
    const systemEvent: SystemEvent = {
      ...event,
      id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };

    this.eventQueue.push(systemEvent);
    
    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  // Process event queue
  private async processQueue(): Promise<void> {
    this.isProcessing = true;
    
    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift()!;
      await this.processEvent(event);
    }
    
    this.isProcessing = false;
  }

  // Process single event
  private async processEvent(event: SystemEvent): Promise<void> {
    const handlers = this.handlers.get(event.type) || [];
    
    // Execute handlers in parallel with error isolation
    await Promise.allSettled(
      handlers.map(async ({ handler }) => {
        try {
          await handler(event);
        } catch (error) {
          console.error(`Event handler failed for ${event.type}:`, error);
          // Log error but don't stop other handlers
          await this.publish({
            type: EventType.SYSTEM_ALERT,
            entityType: EntityType.SYSTEM,
            entityId: event.id,
            data: {
              error: error.message,
              originalEvent: event,
            },
            userId: event.userId,
          });
        }
      })
    );

    // Notify subscribers
    await this.notifySubscribers(event);
  }

  // Subscribe to events
  subscribe(subscription: Omit<EventSubscription, 'id'>): string {
    const id = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullSubscription: EventSubscription = { ...subscription, id };
    
    this.subscriptions.set(id, fullSubscription);
    return id;
  }

  // Unsubscribe from events
  unsubscribe(subscriptionId: string): void {
    this.subscriptions.delete(subscriptionId);
  }

  // Notify subscribers
  private async notifySubscribers(event: SystemEvent): Promise<void> {
    const relevantSubscriptions = Array.from(this.subscriptions.values())
      .filter(sub => 
        sub.isActive &&
        sub.eventTypes.includes(event.type) &&
        this.matchesFilters(sub, event)
      );

    // In a real implementation, this would push to WebSocket connections
    // For now, we'll just log the notifications
    relevantSubscriptions.forEach(sub => {
      console.log(`Notifying subscription ${sub.id} about event ${event.type}`);
    });
  }

  // Check if event matches subscription filters
  private matchesFilters(subscription: EventSubscription, event: SystemEvent): boolean {
    const { filters } = subscription;
    
    if (filters.entityType && filters.entityType !== event.entityType) {
      return false;
    }
    
    if (filters.entityId && filters.entityId !== event.entityId) {
      return false;
    }
    
    if (filters.severity && event.data.severity && !filters.severity.includes(event.data.severity)) {
      return false;
    }
    
    return true;
  }

  // Get system statistics
  getStats(): {
    queueSize: number;
    handlersCount: number;
    subscriptionsCount: number;
    isProcessing: boolean;
  } {
    return {
      queueSize: this.eventQueue.length,
      handlersCount: Array.from(this.handlers.values()).reduce((sum, handlers) => sum + handlers.length, 0),
      subscriptionsCount: this.subscriptions.size,
      isProcessing: this.isProcessing,
    };
  }
}

// Global event system instance
export const eventSystem = new EventSystem();

// Convenience functions for common event publishing
export const publishDocumentEvent = async (type: EventType, documentId: string, data: any, userId?: string) => {
  await eventSystem.publish({
    type,
    entityType: EntityType.DOCUMENT,
    entityId: documentId,
    data,
    userId,
  });
};

export const publishReviewEvent = async (type: EventType, reviewId: string, data: any, userId?: string) => {
  await eventSystem.publish({
    type,
    entityType: EntityType.REVIEW,
    entityId: reviewId,
    data,
    userId,
  });
};

export const publishExceptionEvent = async (type: EventType, exceptionId: string, data: any, userId?: string) => {
  await eventSystem.publish({
    type,
    entityType: EntityType.EXCEPTION,
    entityId: exceptionId,
    data,
    userId,
  });
};

export const publishVendorEvent = async (type: EventType, vendorId: string, data: any, userId?: string) => {
  await eventSystem.publish({
    type,
    entityType: EntityType.VENDOR,
    entityId: vendorId,
    data,
    userId,
  });
};