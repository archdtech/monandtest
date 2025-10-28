import { EventEmitter } from 'events';

export interface Job {
  id: string;
  type: string;
  data: any;
  priority: number;
  attempts: number;
  maxAttempts: number;
  delay: number;
  createdAt: Date;
  scheduledAt: Date;
}

export interface JobResult {
  jobId: string;
  success: boolean;
  result?: any;
  error?: string;
  completedAt: Date;
}

export class JobQueue extends EventEmitter {
  private jobs: Map<string, Job> = new Map();
  private processing: Set<string> = new Set();
  private workers: number;
  private pollInterval: number;
  private isRunning: boolean = false;
  private pollTimer?: NodeJS.Timeout;

  constructor(options: { workers?: number; pollInterval?: number } = {}) {
    super();
    this.workers = options.workers || 2;
    this.pollInterval = options.pollInterval || 1000;
  }

  async add(
    type: string,
    data: any,
    options: {
      priority?: number;
      delay?: number;
      maxAttempts?: number;
    } = {}
  ): Promise<string> {
    const job: Job = {
      id: this.generateJobId(),
      type,
      data,
      priority: options.priority || 0,
      attempts: 0,
      maxAttempts: options.maxAttempts || 3,
      delay: options.delay || 0,
      createdAt: new Date(),
      scheduledAt: new Date(Date.now() + options.delay * 1000),
    };

    this.jobs.set(job.id, job);
    this.emit('jobAdded', job);
    
    return job.id;
  }

  async start(): Promise<void> {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.emit('started');
    
    this.pollTimer = setInterval(() => {
      this.processJobs();
    }, this.pollInterval);
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
    
    // Wait for current jobs to finish
    while (this.processing.size > 0) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    this.emit('stopped');
  }

  private async processJobs(): Promise<void> {
    if (this.processing.size >= this.workers) {
      return;
    }

    const now = new Date();
    const readyJobs = Array.from(this.jobs.values())
      .filter(job => 
        !this.processing.has(job.id) &&
        job.scheduledAt <= now &&
        job.attempts < job.maxAttempts
      )
      .sort((a, b) => {
        // Sort by priority (higher first), then by creation time (older first)
        if (b.priority !== a.priority) {
          return b.priority - a.priority;
        }
        return a.createdAt.getTime() - b.createdAt.getTime();
      });

    const availableWorkers = this.workers - this.processing.size;
    const jobsToProcess = readyJobs.slice(0, availableWorkers);

    for (const job of jobsToProcess) {
      this.processJob(job);
    }
  }

  private async processJob(job: Job): Promise<void> {
    this.processing.add(job.id);
    this.emit('jobStarted', job);

    try {
      const result = await this.executeJob(job);
      
      // Remove job from queue on success
      this.jobs.delete(job.id);
      
      const jobResult: JobResult = {
        jobId: job.id,
        success: true,
        result,
        completedAt: new Date(),
      };
      
      this.emit('jobCompleted', jobResult);
      
    } catch (error) {
      job.attempts++;
      
      if (job.attempts >= job.maxAttempts) {
        // Remove job after max attempts
        this.jobs.delete(job.id);
        
        const jobResult: JobResult = {
          jobId: job.id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        };
        
        this.emit('jobFailed', jobResult);
      } else {
        // Schedule retry with exponential backoff
        const backoffDelay = Math.pow(2, job.attempts) * 1000;
        job.scheduledAt = new Date(Date.now() + backoffDelay);
        
        this.emit('jobRetry', job, error);
      }
    } finally {
      this.processing.delete(job.id);
    }
  }

  private async executeJob(job: Job): Promise<any> {
    const handler = jobHandlers[job.type];
    if (!handler) {
      throw new Error(`No handler found for job type: ${job.type}`);
    }
    
    return await handler(job.data);
  }

  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getStats(): {
    total: number;
    processing: number;
    pending: number;
    failed: number;
  } {
    const total = this.jobs.size;
    const processing = this.processing.size;
    const pending = Array.from(this.jobs.values()).filter(
      job => !this.processing.has(job.id) && job.attempts < job.maxAttempts
    ).length;
    const failed = Array.from(this.jobs.values()).filter(
      job => job.attempts >= job.maxAttempts
    ).length;

    return { total, processing, pending, failed };
  }

  async getJob(id: string): Promise<Job | null> {
    return this.jobs.get(id) || null;
  }

  async removeJob(id: string): Promise<boolean> {
    if (this.processing.has(id)) {
      return false; // Cannot remove job that's currently processing
    }
    
    return this.jobs.delete(id);
  }
}

// Job handlers registry
const jobHandlers: Record<string, (data: any) => Promise<any>> = {};

export function registerJobHandler(type: string, handler: (data: any) => Promise<any>): void {
  jobHandlers[type] = handler;
}

// Global job queue instance
export const jobQueue = new JobQueue({
  workers: 2,
  pollInterval: 1000,
});

// Register default job handlers
registerJobHandler('document_processing', async (data: { documentId: string }) => {
  console.log(`Processing document: ${data.documentId}`);
  // TODO: Implement document processing logic
  // This would include OCR, extraction, and rule evaluation
  await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
  return { success: true, extractedFields: {} };
});

registerJobHandler('report_generation', async (data: { reportType: string; params: any }) => {
  console.log(`Generating report: ${data.reportType}`);
  // TODO: Implement report generation logic
  await new Promise(resolve => setTimeout(resolve, 3000)); // Simulate report generation
  return { success: true, reportUrl: `/reports/${Date.now()}.pdf` };
});

registerJobHandler('policy_evaluation', async (data: { vendorId: string; policyId: string }) => {
  console.log(`Evaluating policy for vendor: ${data.vendorId}`);
  // TODO: Implement policy evaluation logic
  await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate evaluation
  return { success: true, score: 85, exceptions: [] };
});