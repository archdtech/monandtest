// TPRM Intelligent Automation Layer
// AI-powered automation for proactive risk management

import { eventSystem, EventType, EntityType } from './event-system';
import { publishVendorEvent, publishExceptionEvent } from './event-system';
import ZAI from 'z-ai-web-dev-sdk';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  trigger: AutomationTrigger;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  isActive: boolean;
  priority: number;
  createdBy: string;
  createdAt: Date;
  lastTriggered?: Date;
  executionCount: number;
}

export interface AutomationTrigger {
  type: 'event' | 'schedule' | 'threshold';
  config: {
    eventType?: EventType;
    schedule?: string; // cron expression
    threshold?: {
      metric: string;
      operator: '>' | '<' | '=' | '>=' | '<=';
      value: number;
    };
  };
}

export interface AutomationCondition {
  type: 'entity' | 'metric' | 'time' | 'ai';
  field: string;
  operator: string;
  value: any;
  aiConfig?: {
    prompt: string;
    model: string;
    confidence: number;
  };
}

export interface AutomationAction {
  type: 'notification' | 'assignment' | 'escalation' | 'workflow' | 'ai_analysis';
  config: {
    [key: string]: any;
  };
}

export interface AIInsight {
  id: string;
  type: 'risk_prediction' | 'anomaly_detection' | 'recommendation' | 'trend_analysis';
  title: string;
  description: string;
  confidence: number;
  entityId: string;
  entityType: string;
  data: any;
  createdAt: Date;
  reviewed: boolean;
  actionTaken?: string;
}

class IntelligentAutomation {
  private rules: Map<string, AutomationRule> = new Map();
  private aiInsights: Map<string, AIInsight> = new Map();
  private zai: ZAI | null = null;

  constructor() {
    this.initializeAI();
    this.setupDefaultRules();
    this.setupEventListeners();
  }

  private async initializeAI() {
    try {
      this.zai = await ZAI.create();
      console.log('AI system initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AI system:', error);
    }
  }

  private setupDefaultRules() {
    // COI Expiry Warning Rule
    this.registerRule({
      id: 'coi-expiry-warning',
      name: 'COI Expiry Warning',
      description: 'Warn vendors 30 days before COI expiry',
      trigger: {
        type: 'schedule',
        config: {
          schedule: '0 9 * * *', // Daily at 9 AM
        },
      },
      conditions: [
        {
          type: 'entity',
          field: 'document.type',
          operator: '=',
          value: 'COI',
        },
        {
          type: 'time',
          field: 'document.expiryDate',
          operator: 'days_until',
          value: 30,
        },
      ],
      actions: [
        {
          type: 'notification',
          config: {
            recipients: ['vendor_owner', 'analyst'],
            template: 'coi-expiry-warning',
            channels: ['email', 'in_app'],
          },
        },
        {
          type: 'assignment',
          config: {
            assignTo: 'vendor_owner',
            taskType: 'coi_renewal',
            dueInDays: 15,
          },
        },
      ],
      isActive: true,
      priority: 10,
      createdBy: 'system',
      createdAt: new Date(),
      executionCount: 0,
    });

    // SOC Report Recency Check
    this.registerRule({
      id: 'soc-recency-check',
      name: 'SOC Report Recency Check',
      description: 'Flag vendors with stale SOC reports',
      trigger: {
        type: 'schedule',
        config: {
          schedule: '0 10 * * 1', // Weekly on Monday at 10 AM
        },
      },
      conditions: [
        {
          type: 'entity',
          field: 'document.type',
          operator: 'in',
          value: ['SOC2', 'ISO27001', 'PCI'],
        },
        {
          type: 'time',
          field: 'document.coverage_end',
          operator: 'months_since',
          value: 12,
        },
      ],
      actions: [
        {
          type: 'notification',
          config: {
            recipients: ['analyst'],
            template: 'soc-recency-alert',
            priority: 'high',
          },
        },
        {
          type: 'ai_analysis',
          config: {
            analysisType: 'compliance_gap',
            generateRecommendations: true,
          },
        },
      ],
      isActive: true,
      priority: 8,
      createdBy: 'system',
      createdAt: new Date(),
      executionCount: 0,
    });

    // Exception Escalation Rule
    this.registerRule({
      id: 'exception-escalation',
      name: 'Exception Escalation',
      description: 'Escalate overdue exceptions',
      trigger: {
        type: 'schedule',
        config: {
          schedule: '0 11,17 * * *', // Twice daily at 11 AM and 5 PM
        },
      },
      conditions: [
        {
          type: 'entity',
          field: 'exception.status',
          operator: '=',
          value: 'OPEN',
        },
        {
          type: 'time',
          field: 'exception.dueDate',
          operator: 'overdue_by',
          value: 7,
        },
      ],
      actions: [
        {
          type: 'escalation',
          config: {
            escalateTo: 'manager',
            reason: 'overdue_exception',
            notifyStakeholders: true,
          },
        },
        {
          type: 'notification',
          config: {
            recipients: ['manager', 'original_assignee'],
            template: 'exception-escalation',
            priority: 'critical',
          },
        },
      ],
      isActive: true,
      priority: 9,
      createdBy: 'system',
      createdAt: new Date(),
      executionCount: 0,
    });
  }

  private setupEventListeners() {
    // Listen for document events
    eventSystem.register({
      eventType: EventType.DOCUMENT_PROCESSED,
      handler: this.handleDocumentProcessed.bind(this),
      priority: 5,
    });

    // Listen for review events
    eventSystem.register({
      eventType: EventType.REVIEW_COMPLETED,
      handler: this.handleReviewCompleted.bind(this),
      priority: 5,
    });

    // Listen for exception events
    eventSystem.register({
      eventType: EventType.EXCEPTION_CREATED,
      handler: this.handleExceptionCreated.bind(this),
      priority: 5,
    });
  }

  // Register automation rule
  registerRule(rule: AutomationRule): void {
    this.rules.set(rule.id, rule);
    console.log(`Automation rule registered: ${rule.name}`);
  }

  // Unregister automation rule
  unregisterRule(ruleId: string): void {
    this.rules.delete(ruleId);
    console.log(`Automation rule unregistered: ${ruleId}`);
  }

  // Execute automation rules
  async executeRules(triggerType: string, context: any): Promise<void> {
    const applicableRules = Array.from(this.rules.values())
      .filter(rule => rule.isActive && rule.trigger.type === triggerType)
      .sort((a, b) => b.priority - a.priority);

    for (const rule of applicableRules) {
      try {
        const shouldExecute = await this.evaluateConditions(rule.conditions, context);
        if (shouldExecute) {
          await this.executeActions(rule.actions, context, rule);
          
          // Update rule execution stats
          rule.lastTriggered = new Date();
          rule.executionCount++;
        }
      } catch (error) {
        console.error(`Failed to execute automation rule ${rule.name}:`, error);
      }
    }
  }

  // Evaluate rule conditions
  private async evaluateConditions(conditions: AutomationCondition[], context: any): Promise<boolean> {
    for (const condition of conditions) {
      let result = false;

      switch (condition.type) {
        case 'entity':
          result = this.evaluateEntityCondition(condition, context);
          break;
        case 'metric':
          result = await this.evaluateMetricCondition(condition, context);
          break;
        case 'time':
          result = this.evaluateTimeCondition(condition, context);
          break;
        case 'ai':
          result = await this.evaluateAICondition(condition, context);
          break;
      }

      if (!result) {
        return false; // All conditions must be true
      }
    }

    return true;
  }

  private evaluateEntityCondition(condition: AutomationCondition, context: any): boolean {
    const fieldValue = this.getNestedValue(context, condition.field);
    return this.compareValues(fieldValue, condition.operator, condition.value);
  }

  private async evaluateMetricCondition(condition: AutomationCondition, context: any): Promise<boolean> {
    // In a real implementation, this would fetch metrics from a monitoring system
    // For now, we'll simulate it
    const metricValue = this.getNestedValue(context, condition.field);
    return this.compareValues(metricValue, condition.operator, condition.value);
  }

  private evaluateTimeCondition(condition: AutomationCondition, context: any): boolean {
    const fieldValue = this.getNestedValue(context, condition.field);
    
    if (!fieldValue || !(fieldValue instanceof Date)) {
      return false;
    }

    const now = new Date();
    const diffMs = now.getTime() - fieldValue.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    switch (condition.operator) {
      case 'days_until':
        return diffDays <= condition.value && diffDays >= 0;
      case 'months_since':
        return diffDays >= (condition.value * 30);
      case 'overdue_by':
        return diffDays > condition.value;
      default:
        return false;
    }
  }

  private async evaluateAICondition(condition: AutomationCondition, context: any): Promise<boolean> {
    if (!this.zai || !condition.aiConfig) {
      return false;
    }

    try {
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: condition.aiConfig.prompt,
          },
          {
            role: 'user',
            content: JSON.stringify(context),
          },
        ],
        temperature: 0.1,
      });

      const response = completion.choices[0]?.message?.content || '';
      const confidence = this.extractConfidence(response);
      
      return confidence >= (condition.aiConfig.confidence || 0.7);
    } catch (error) {
      console.error('AI condition evaluation failed:', error);
      return false;
    }
  }

  // Execute rule actions
  private async executeActions(actions: AutomationAction[], context: any, rule: AutomationRule): Promise<void> {
    for (const action of actions) {
      try {
        switch (action.type) {
          case 'notification':
            await this.executeNotificationAction(action, context);
            break;
          case 'assignment':
            await this.executeAssignmentAction(action, context);
            break;
          case 'escalation':
            await this.executeEscalationAction(action, context);
            break;
          case 'workflow':
            await this.executeWorkflowAction(action, context);
            break;
          case 'ai_analysis':
            await this.executeAIAnalysisAction(action, context);
            break;
        }
      } catch (error) {
        console.error(`Failed to execute action ${action.type}:`, error);
      }
    }
  }

  private async executeNotificationAction(action: AutomationAction, context: any): Promise<void> {
    const { recipients, template, channels, priority } = action.config;
    
    // In a real implementation, this would send actual notifications
    console.log(`Sending ${template} notification to ${recipients.join(', ')} via ${channels?.join(', ')}`);
    
    // Publish notification event
    await eventSystem.publish({
      type: EventType.SYSTEM_ALERT,
      entityType: EntityType.SYSTEM,
      entityId: context.id || 'unknown',
      data: {
        type: 'notification',
        template,
        recipients,
        channels,
        priority,
        context,
      },
    });
  }

  private async executeAssignmentAction(action: AutomationAction, context: any): Promise<void> {
    const { assignTo, taskType, dueInDays } = action.config;
    
    console.log(`Assigning ${taskType} task to ${assignTo}, due in ${dueInDays} days`);
    
    // In a real implementation, this would create actual tasks in a task management system
  }

  private async executeEscalationAction(action: AutomationAction, context: any): Promise<void> {
    const { escalateTo, reason, notifyStakeholders } = action.config;
    
    console.log(`Escalating to ${escalateTo} due to ${reason}`);
    
    if (notifyStakeholders) {
      await eventSystem.publish({
        type: EventType.EXCEPTION_ESCALATED,
        entityType: EntityType.EXCEPTION,
        entityId: context.id,
        data: {
          escalateTo,
          reason,
          context,
        },
      });
    }
  }

  private async executeWorkflowAction(action: AutomationAction, context: any): Promise<void> {
    const { workflowId, parameters } = action.config;
    
    console.log(`Triggering workflow ${workflowId} with parameters:`, parameters);
    
    // In a real implementation, this would trigger a workflow engine
  }

  private async executeAIAnalysisAction(action: AutomationAction, context: any): Promise<void> {
    if (!this.zai) {
      console.log('AI system not available for analysis');
      return;
    }

    const { analysisType, generateRecommendations } = action.config;
    
    try {
      const prompt = this.buildAnalysisPrompt(analysisType, context);
      
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert TPRM analyst. Provide detailed analysis and actionable recommendations.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
      });

      const analysis = completion.choices[0]?.message?.content || '';
      
      // Create AI insight
      const insight: AIInsight = {
        id: `insight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: analysisType as any,
        title: `${analysisType.replace('_', ' ').toUpperCase()} Analysis`,
        description: analysis,
        confidence: 0.8,
        entityId: context.id,
        entityType: context.entityType || 'unknown',
        data: { analysisType, context, analysis },
        createdAt: new Date(),
        reviewed: false,
      };

      this.aiInsights.set(insight.id, insight);
      
      console.log(`AI analysis completed for ${analysisType}:`, insight.title);
      
    } catch (error) {
      console.error('AI analysis failed:', error);
    }
  }

  // Event handlers
  private async handleDocumentProcessed(event: any) {
    await this.executeRules('event', {
      ...event.data,
      eventType: event.type,
      entityType: event.entityType,
    });
  }

  private async handleReviewCompleted(event: any) {
    await this.executeRules('event', {
      ...event.data,
      eventType: event.type,
      entityType: event.entityType,
    });
  }

  private async handleExceptionCreated(event: any) {
    await this.executeRules('event', {
      ...event.data,
      eventType: event.type,
      entityType: event.entityType,
    });
  }

  // Helper methods
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private compareValues(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case '=':
      case '==':
        return actual === expected;
      case '!=':
        return actual !== expected;
      case '>':
        return actual > expected;
      case '<':
        return actual < expected;
      case '>=':
        return actual >= expected;
      case '<=':
        return actual <= expected;
      case 'in':
        return Array.isArray(expected) && expected.includes(actual);
      default:
        return false;
    }
  }

  private extractConfidence(response: string): number {
    const match = response.match(/confidence[:\s]*(\d+(?:\.\d+)?)/i);
    return match ? parseFloat(match[1]) / 100 : 0.5;
  }

  private buildAnalysisPrompt(analysisType: string, context: any): string {
    switch (analysisType) {
      case 'compliance_gap':
        return `Analyze the compliance gaps for this vendor context: ${JSON.stringify(context)}. Identify specific risks and provide actionable recommendations.`;
      case 'risk_prediction':
        return `Based on this vendor data: ${JSON.stringify(context)}, predict potential risks in the next 6 months and suggest mitigation strategies.`;
      case 'anomaly_detection':
        return `Detect anomalies in this vendor profile: ${JSON.stringify(context)}. Highlight unusual patterns that may indicate increased risk.`;
      default:
        return `Analyze this vendor context: ${JSON.stringify(context)} and provide insights for TPRM management.`;
    }
  }

  // Public methods for accessing AI insights
  getAIInsights(): AIInsight[] {
    return Array.from(this.aiInsights.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getAIInsight(id: string): AIInsight | undefined {
    return this.aiInsights.get(id);
  }

  markInsightReviewed(id: string, actionTaken?: string): void {
    const insight = this.aiInsights.get(id);
    if (insight) {
      insight.reviewed = true;
      if (actionTaken) {
        insight.actionTaken = actionTaken;
      }
    }
  }

  // Get automation statistics
  getStats(): {
    totalRules: number;
    activeRules: number;
    totalExecutions: number;
    totalInsights: number;
    pendingReviews: number;
  } {
    const rules = Array.from(this.rules.values());
    const insights = Array.from(this.aiInsights.values());
    
    return {
      totalRules: rules.length,
      activeRules: rules.filter(r => r.isActive).length,
      totalExecutions: rules.reduce((sum, r) => sum + r.executionCount, 0),
      totalInsights: insights.length,
      pendingReviews: insights.filter(i => !i.reviewed).length,
    };
  }
}

// Global automation instance
export const intelligentAutomation = new IntelligentAutomation();