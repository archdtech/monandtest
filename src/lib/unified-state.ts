// TPRM Unified State Management System
// Centralized state management with real-time synchronization

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { eventSystem, EventType, EntityType, SystemEvent } from './event-system';

// Global state interfaces
export interface VendorState {
  vendors: Record<string, Vendor>;
  loading: boolean;
  error: string | null;
  filters: VendorFilters;
  selectedVendorId: string | null;
}

export interface Vendor {
  id: string;
  name: string;
  declaredTier: 'HIGH' | 'MEDIUM' | 'LOW';
  ownerId?: string;
  attributes?: any;
  createdAt: Date;
  updatedAt: Date;
  documents: Document[];
  reviews: Review[];
  currentScore?: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  openExceptions: number;
  lastReviewDate?: Date;
  nextReviewDate?: Date;
}

export interface Document {
  id: string;
  vendorId: string;
  type: string;
  sha256: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  issuer?: string;
  confidence: number;
  rawBlobUri?: string;
  extractedData?: any;
  coverage?: any;
  createdAt: Date;
  updatedAt: Date;
  status: 'processing' | 'completed' | 'failed';
  ruleResults: RuleResult[];
}

export interface Review {
  id: string;
  vendorId: string;
  type: 'ONBOARDING' | 'ONGOING' | 'TERMINATION';
  reviewDate: Date;
  reviewerId?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  score?: number;
  durationMs?: number;
  createdAt: Date;
  updatedAt: Date;
  ruleResults: RuleResult[];
  exceptions: Exception[];
}

export interface RuleResult {
  id: string;
  ruleId: string;
  reviewId: string;
  vendorId: string;
  state: 'VALID_AT_REVIEW' | 'CURRENT_STATE';
  outcome: 'PASS' | 'FAIL' | 'WARN';
  severity: 'P1' | 'P2' | 'P3';
  weight: number;
  details?: string;
  evidenceRefs?: any;
  createdAt: Date;
  updatedAt: Date;
  documentId?: string;
}

export interface Exception {
  id: string;
  ruleResultId: string;
  ownerId?: string;
  severity: 'P1' | 'P2' | 'P3';
  dueDate?: Date;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'WAIVED' | 'ESCALATED';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  reminderSentAt?: Date;
  escalatedAt?: Date;
  resolvedAt?: Date;
  vendorId: string;
  reviewId: string;
}

export interface VendorFilters {
  tier?: string[];
  riskLevel?: string[];
  status?: string[];
  search?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface SystemState {
  vendors: VendorState;
  reviews: Record<string, Review>;
  exceptions: Record<string, Exception>;
  documents: Record<string, Document>;
  user: {
    profile: any;
    permissions: string[];
    preferences: UserPreferences;
  };
  system: {
    loading: boolean;
    notifications: Notification[];
    alerts: Alert[];
    metrics: SystemMetrics;
  };
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: {
    email: boolean;
    push: boolean;
    exceptions: boolean;
    reviews: boolean;
  };
  dashboard: {
    layout: string;
    widgets: string[];
  };
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  entityId?: string;
  entityType?: string;
}

export interface Alert {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  entityId?: string;
  entityType?: string;
  metadata?: any;
}

export interface SystemMetrics {
  totalVendors: number;
  complianceScore: number;
  openExceptions: number;
  stpRate: number;
  avgProcessingTime: number;
  defectRate: number;
  uptime: number;
  lastUpdated: Date;
}

// Create unified store
export const useUnifiedStore = create<SystemState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    vendors: {
      vendors: {},
      loading: false,
      error: null,
      filters: {},
      selectedVendorId: null,
    },
    reviews: {},
    exceptions: {},
    documents: {},
    user: {
      profile: null,
      permissions: [],
      preferences: {
        theme: 'system',
        notifications: {
          email: true,
          push: true,
          exceptions: true,
          reviews: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['kpi', 'exceptions', 'activity'],
        },
      },
    },
    system: {
      loading: false,
      notifications: [],
      alerts: [],
      metrics: {
        totalVendors: 0,
        complianceScore: 0,
        openExceptions: 0,
        stpRate: 0,
        avgProcessingTime: 0,
        defectRate: 0,
        uptime: 99.9,
        lastUpdated: new Date(),
      },
    },
  }))
);

// Event-driven state synchronization
class StateSynchronizer {
  private store = useUnifiedStore.getState();
  
  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    // Document events
    eventSystem.register({
      eventType: EventType.DOCUMENT_UPLOADED,
      handler: this.handleDocumentUploaded.bind(this),
      priority: 10,
    });

    eventSystem.register({
      eventType: EventType.DOCUMENT_PROCESSED,
      handler: this.handleDocumentProcessed.bind(this),
      priority: 10,
    });

    // Review events
    eventSystem.register({
      eventType: EventType.REVIEW_COMPLETED,
      handler: this.handleReviewCompleted.bind(this),
      priority: 10,
    });

    // Exception events
    eventSystem.register({
      eventType: EventType.EXCEPTION_CREATED,
      handler: this.handleExceptionCreated.bind(this),
      priority: 10,
    });

    eventSystem.register({
      eventType: EventType.EXCEPTION_RESOLVED,
      handler: this.handleExceptionResolved.bind(this),
      priority: 10,
    });

    // Vendor events
    eventSystem.register({
      eventType: EventType.VENDOR_RISK_CHANGED,
      handler: this.handleVendorRiskChanged.bind(this),
      priority: 10,
    });
  }

  private async handleDocumentUploaded(event: SystemEvent) {
    const { documentId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      documents: {
        ...state.documents,
        [documentId]: {
          ...data,
          status: 'processing',
        },
      },
    }));
  }

  private async handleDocumentProcessed(event: SystemEvent) {
    const { documentId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      documents: {
        ...state.documents,
        [documentId]: {
          ...state.documents[documentId],
          ...data,
          status: 'completed',
        },
      },
    }));

    // Update vendor's document list
    if (data.vendorId) {
      this.updateVendorDocument(data.vendorId, documentId);
    }
  }

  private async handleReviewCompleted(event: SystemEvent) {
    const { reviewId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      reviews: {
        ...state.reviews,
        [reviewId]: {
          ...state.reviews[reviewId],
          ...data,
          status: 'COMPLETED',
        },
      },
    }));

    // Update vendor's current score
    if (data.vendorId && data.score !== undefined) {
      this.updateVendorScore(data.vendorId, data.score);
    }
  }

  private async handleExceptionCreated(event: SystemEvent) {
    const { exceptionId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      exceptions: {
        ...state.exceptions,
        [exceptionId]: data,
      },
    }));

    // Update vendor's open exceptions count
    if (data.vendorId) {
      this.updateVendorExceptions(data.vendorId);
    }

    // Add notification
    this.addNotification({
      type: 'warning',
      title: 'New Exception Created',
      message: `Exception ${exceptionId} requires attention`,
      entityId: exceptionId,
      entityType: 'exception',
    });
  }

  private async handleExceptionResolved(event: SystemEvent) {
    const { exceptionId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      exceptions: {
        ...state.exceptions,
        [exceptionId]: {
          ...state.exceptions[exceptionId],
          ...data,
          status: 'RESOLVED',
        },
      },
    }));

    // Update vendor's open exceptions count
    if (data.vendorId) {
      this.updateVendorExceptions(data.vendorId);
    }

    // Add notification
    this.addNotification({
      type: 'success',
      title: 'Exception Resolved',
      message: `Exception ${exceptionId} has been resolved`,
      entityId: exceptionId,
      entityType: 'exception',
    });
  }

  private async handleVendorRiskChanged(event: SystemEvent) {
    const { entityId: vendorId, data } = event;
    
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        vendors: {
          ...state.vendors.vendors,
          [vendorId]: {
            ...state.vendors.vendors[vendorId],
            ...data,
          },
        },
      },
    }));

    // Add alert for significant risk changes
    if (data.previousRiskLevel && data.riskLevel !== data.previousRiskLevel) {
      this.addAlert({
        severity: data.riskLevel === 'HIGH' ? 'error' : 'warning',
        title: 'Vendor Risk Level Changed',
        message: `Vendor risk changed from ${data.previousRiskLevel} to ${data.riskLevel}`,
        entityId: vendorId,
        entityType: 'vendor',
      });
    }
  }

  // Helper methods for state updates
  private updateVendorDocument(vendorId: string, documentId: string) {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        vendors: {
          ...state.vendors.vendors,
          [vendorId]: {
            ...state.vendors.vendors[vendorId],
            documents: [...(state.vendors.vendors[vendorId]?.documents || []), documentId],
          },
        },
      },
    }));
  }

  private updateVendorScore(vendorId: string, score: number) {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        vendors: {
          ...state.vendors.vendors,
          [vendorId]: {
            ...state.vendors.vendors[vendorId],
            currentScore: score,
          },
        },
      },
    }));
  }

  private updateVendorExceptions(vendorId: string) {
    const state = useUnifiedStore.getState();
    const vendorExceptions = Object.values(state.exceptions).filter(
      exception => exception.vendorId === vendorId && exception.status === 'OPEN'
    );

    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        vendors: {
          ...state.vendors.vendors,
          [vendorId]: {
            ...state.vendors.vendors[vendorId],
            openExceptions: vendorExceptions.length,
          },
        },
      },
    }));
  }

  private addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    useUnifiedStore.setState((state) => ({
      system: {
        ...state.system,
        notifications: [
          {
            ...notification,
            id,
            timestamp: new Date(),
            read: false,
          },
          ...state.system.notifications,
        ].slice(0, 50), // Keep only last 50 notifications
      },
    }));
  }

  private addAlert(alert: Omit<Alert, 'id' | 'timestamp' | 'acknowledged'>) {
    const id = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    useUnifiedStore.setState((state) => ({
      system: {
        ...state.system,
        alerts: [
          {
            ...alert,
            id,
            timestamp: new Date(),
            acknowledged: false,
          },
          ...state.system.alerts,
        ].slice(0, 20), // Keep only last 20 alerts
      },
    }));
  }
}

// Initialize state synchronizer
export const stateSynchronizer = new StateSynchronizer();

// Convenience hooks for specific state slices
export const useVendors = () => useUnifiedStore((state) => state.vendors);
export const useReviews = () => useUnifiedStore((state) => state.reviews);
export const useExceptions = () => useUnifiedStore((state) => state.exceptions);
export const useDocuments = () => useUnifiedStore((state) => state.documents);
export const useSystem = () => useUnifiedStore((state) => state.system);
export const useUser = () => useUnifiedStore((state) => state.user);

// Action creators for state updates
export const vendorActions = {
  selectVendor: (vendorId: string | null) => {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        selectedVendorId: vendorId,
      },
    }));
  },

  setFilters: (filters: Partial<VendorFilters>) => {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        filters: {
          ...state.vendors.filters,
          ...filters,
        },
      },
    }));
  },

  setLoading: (loading: boolean) => {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        loading,
      },
    }));
  },

  setError: (error: string | null) => {
    useUnifiedStore.setState((state) => ({
      vendors: {
        ...state.vendors,
        error,
      },
    }));
  },
};

export const systemActions = {
  acknowledgeAlert: (alertId: string) => {
    useUnifiedStore.setState((state) => ({
      system: {
        ...state.system,
        alerts: state.system.alerts.map(alert =>
          alert.id === alertId ? { ...alert, acknowledged: true } : alert
        ),
      },
    }));
  },

  markNotificationRead: (notificationId: string) => {
    useUnifiedStore.setState((state) => ({
      system: {
        ...state.system,
        notifications: state.system.notifications.map(notif =>
          notif.id === notificationId ? { ...notif, read: true } : notif
        ),
      },
    }));
  },

  updateMetrics: (metrics: Partial<SystemMetrics>) => {
    useUnifiedStore.setState((state) => ({
      system: {
        ...state.system,
        metrics: {
          ...state.system.metrics,
          ...metrics,
          lastUpdated: new Date(),
        },
      },
    }));
  },
};