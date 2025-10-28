import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { z } from 'zod';
import { withPerformanceMonitoring } from '@/lib/performance';
import { jobQueue } from '@/lib/job-queue';

// Workflow trigger schema
const WorkflowTriggerSchema = z.object({
  eventType: z.enum(['exception_created', 'exception_updated', 'review_completed', 'document_uploaded']),
  entityId: z.string(),
  entityType: z.enum(['exception', 'review', 'document', 'vendor']),
  data: z.record(z.any()).optional(),
});

// Workflow definition schema
const WorkflowDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  trigger: z.object({
    eventType: z.string(),
    conditions: z.record(z.any()).optional(),
  }),
  actions: z.array(z.object({
    type: z.enum(['assign', 'escalate', 'notify', 'create_task', 'update_field', 'delay']),
    parameters: z.record(z.any()),
    order: z.number(),
  })),
  isActive: z.boolean().default(true),
});

// GET /api/workflows - List workflows
export const GET = withPerformanceMonitoring(
  'workflows.list',
  async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      const workflows = await db.workflow.findMany({
        where: {
          isActive: true
        },
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          executions: {
            take: 5,
            orderBy: {
              executedAt: 'desc'
            }
          }
        }
      });

      return NextResponse.json({ workflows });
    } catch (error) {
      console.error('Workflows list error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch workflows' },
        { status: 500 }
      );
    }
  }
);

// POST /api/workflows - Create workflow
export const POST = withPerformanceMonitoring(
  'workflows.create',
  async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      const body = await request.json();
      const validatedData = WorkflowDefinitionSchema.parse(body);

      const workflow = await db.workflow.create({
        data: {
          name: validatedData.name,
          description: validatedData.description,
          trigger: validatedData.trigger,
          actions: validatedData.actions,
          isActive: validatedData.isActive,
          createdBy: userId,
          updatedBy: userId,
        },
      });

      return NextResponse.json({
        workflow,
        message: 'Workflow created successfully',
      }, { status: 201 });
    } catch (error) {
      console.error('Workflow creation error:', error);
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Invalid request body', details: error.errors },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to create workflow' },
        { status: 500 }
      );
    }
  }
);

// POST /api/workflows/trigger - Trigger workflow execution
export async function triggerWorkflow(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validatedData = WorkflowTriggerSchema.parse(body);

    // Find matching workflows
    const workflows = await db.workflow.findMany({
      where: {
        isActive: true,
        trigger: {
          eventType: validatedData.eventType
        }
      }
    });

    const executedWorkflows = [];

    for (const workflow of workflows) {
      // Check if conditions are met
      const conditionsMet = await evaluateWorkflowConditions(
        workflow.trigger.conditions || {},
        validatedData
      );

      if (conditionsMet) {
        // Execute workflow actions
        const executionId = await jobQueue.add('workflow_execution', {
          workflowId: workflow.id,
          triggerData: validatedData,
          userId,
        });

        // Record execution
        await db.workflowExecution.create({
          data: {
            workflowId: workflow.id,
            triggerData: validatedData,
            status: 'PENDING',
            jobId: executionId,
            triggeredBy: userId,
          },
        });

        executedWorkflows.push({
          workflowId: workflow.id,
          workflowName: workflow.name,
          executionId,
        });
      }
    }

    return NextResponse.json({
      message: 'Workflows triggered successfully',
      executedWorkflows,
      totalWorkflows: workflows.length,
    });
  } catch (error) {
    console.error('Workflow trigger error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to trigger workflows' },
      { status: 500 }
    );
  }
}

// Helper function to evaluate workflow conditions
async function evaluateWorkflowConditions(
  conditions: Record<string, any>,
  triggerData: any
): Promise<boolean> {
  // Simple condition evaluation - can be extended
  for (const [key, value] of Object.entries(conditions)) {
    switch (key) {
      case 'severity':
        if (triggerData.data?.severity !== value) return false;
        break;
      case 'tier':
        if (triggerData.data?.tier !== value) return false;
        break;
      case 'type':
        if (triggerData.entityType !== value) return false;
        break;
      default:
        // Add more condition types as needed
        break;
    }
  }
  return true;
}

// Register workflow execution handler
import { registerJobHandler } from '@/lib/job-queue';

registerJobHandler('workflow_execution', async (data: { workflowId: string; triggerData: any; userId: string }) => {
  const { workflowId, triggerData, userId } = data;
  
  try {
    const workflow = await db.workflow.findUnique({
      where: { id: workflowId },
    });

    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    // Update execution status
    await db.workflowExecution.updateMany({
      where: {
        workflowId,
        jobId: data.jobId,
      },
      data: {
        status: 'RUNNING',
        startedAt: new Date(),
      },
    });

    // Execute actions in order
    const sortedActions = workflow.actions.sort((a, b) => a.order - b.order);
    const results = [];

    for (const action of sortedActions) {
      const result = await executeWorkflowAction(action, triggerData, userId);
      results.push(result);
    }

    // Mark execution as completed
    await db.workflowExecution.updateMany({
      where: {
        workflowId,
        jobId: data.jobId,
      },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        results,
      },
    });

    return { success: true, results };
  } catch (error) {
    // Mark execution as failed
    await db.workflowExecution.updateMany({
      where: {
        workflowId,
        jobId: data.jobId,
      },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    });

    throw error;
  }
});

// Execute individual workflow action
async function executeWorkflowAction(
  action: any,
  triggerData: any,
  userId: string
): Promise<any> {
  switch (action.type) {
    case 'assign':
      return await executeAssignAction(action, triggerData, userId);
    case 'escalate':
      return await executeEscalateAction(action, triggerData, userId);
    case 'notify':
      return await executeNotifyAction(action, triggerData, userId);
    case 'create_task':
      return await executeCreateTaskAction(action, triggerData, userId);
    case 'update_field':
      return await executeUpdateFieldAction(action, triggerData, userId);
    case 'delay':
      return await executeDelayAction(action, triggerData, userId);
    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }
}

// Action implementations
async function executeAssignAction(action: any, triggerData: any, userId: string) {
  const { entityType, assignTo } = action.parameters;
  
  if (entityType === 'exception' && triggerData.entityType === 'exception') {
    await db.exception.update({
      where: { id: triggerData.entityId },
      data: {
        assignedTo: assignTo,
        assignedAt: new Date(),
        updatedBy: userId,
      },
    });
  }
  
  return { action: 'assign', entityId: triggerData.entityId, assignedTo };
}

async function executeEscalateAction(action: any, triggerData: any, userId: string) {
  const { entityType, escalateTo, reason } = action.parameters;
  
  if (entityType === 'exception' && triggerData.entityType === 'exception') {
    await db.exception.update({
      where: { id: triggerData.entityId },
      data: {
        severity: escalateTo,
        escalatedAt: new Date(),
        escalationReason: reason,
        updatedBy: userId,
      },
    });
  }
  
  return { action: 'escalate', entityId: triggerData.entityId, escalateTo, reason };
}

async function executeNotifyAction(action: any, triggerData: any, userId: string) {
  const { recipients, message, type } = action.parameters;
  
  // TODO: Implement notification system
  console.log(`Sending ${type} notification to ${recipients}: ${message}`);
  
  return { action: 'notify', recipients, message, type };
}

async function executeCreateTaskAction(action: any, triggerData: any, userId: string) {
  const { title, description, assignTo, dueDate } = action.parameters;
  
  // TODO: Implement task creation
  console.log(`Creating task: ${title} for ${assignTo}`);
  
  return { action: 'create_task', title, assignTo, dueDate };
}

async function executeUpdateFieldAction(action: any, triggerData: any, userId: string) {
  const { entityType, field, value } = action.parameters;
  
  if (entityType === 'exception' && triggerData.entityType === 'exception') {
    await db.exception.update({
      where: { id: triggerData.entityId },
      data: {
        [field]: value,
        updatedBy: userId,
      },
    });
  }
  
  return { action: 'update_field', entityId: triggerData.entityId, field, value };
}

async function executeDelayAction(action: any, triggerData: any, userId: string) {
  const { duration } = action.parameters;
  
  // Wait for specified duration (in milliseconds)
  await new Promise(resolve => setTimeout(resolve, duration));
  
  return { action: 'delay', duration };
}