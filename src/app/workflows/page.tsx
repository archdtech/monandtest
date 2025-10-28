'use client';

import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Play, 
  Pause, 
  Edit, 
  Plus,
  Settings,
  Activity,
  Clock,
  CheckCircle,
  AlertTriangle,
  Zap,
  User,
  Bell
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger: {
    eventType: string;
    conditions?: Record<string, any>;
  };
  actions: Array<{
    type: string;
    parameters: Record<string, any>;
    order: number;
  }>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  executions: Array<{
    id: string;
    status: string;
    executedAt: string;
    completedAt?: string;
  }>;
}

export default function WorkflowsPage() {
  const { user } = useUser();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workflows');
      if (response.ok) {
        const data = await response.json();
        setWorkflows(data.workflows);
      }
    } catch (error) {
      console.error('Failed to fetch workflows:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'RUNNING':
        return <Activity className="h-4 w-4 text-blue-500" />;
      case 'FAILED':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'PENDING':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (isActive: boolean) => {
    return (
      <Badge variant={isActive ? "default" : "secondary"}>
        {isActive ? 'Active' : 'Inactive'}
      </Badge>
    );
  };

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'assign':
        return <User className="h-4 w-4" />;
      case 'escalate':
        return <AlertTriangle className="h-4 w-4" />;
      case 'notify':
        return <Bell className="h-4 w-4" />;
      case 'create_task':
        return <Plus className="h-4 w-4" />;
      case 'update_field':
        return <Edit className="h-4 w-4" />;
      case 'delay':
        return <Clock className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Workflow Automation
              </h1>
              <p className="text-gray-600 mt-2">
                Manage automated workflows for exception handling and compliance
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Workflow
              </Button>
            </div>
          </div>

          {/* Workflow Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Workflows</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{workflows.length}</div>
                <p className="text-xs text-muted-foreground">
                  {workflows.filter(w => w.isActive).length} active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Executions Today</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {workflows.reduce((sum, w) => 
                    sum + w.executions.filter(e => 
                      new Date(e.executedAt).toDateString() === new Date().toDateString()
                    ).length, 0
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Across all workflows
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(() => {
                    const totalExecutions = workflows.reduce((sum, w) => sum + w.executions.length, 0);
                    const successfulExecutions = workflows.reduce((sum, w) => 
                      sum + w.executions.filter(e => e.status === 'COMPLETED').length, 0
                    );
                    return totalExecutions > 0 ? Math.round((successfulExecutions / totalExecutions) * 100) : 0;
                  })()}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Last 7 days
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Duration</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">2.3s</div>
                <p className="text-xs text-muted-foreground">
                  Per workflow
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Workflows List */}
          <div className="space-y-6">
            {workflows.map((workflow) => (
              <Card key={workflow.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <Zap className="h-5 w-5 text-blue-500" />
                        <CardTitle className="text-lg">{workflow.name}</CardTitle>
                      </div>
                      {getStatusBadge(workflow.isActive)}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        {workflow.isActive ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <CardDescription>{workflow.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Trigger Info */}
                    <div>
                      <h4 className="font-medium mb-2">Trigger</h4>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{workflow.trigger.eventType}</Badge>
                        {workflow.trigger.conditions && (
                          <span className="text-sm text-gray-500">
                            with {Object.keys(workflow.trigger.conditions).length} conditions
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div>
                      <h4 className="font-medium mb-2">Actions</h4>
                      <div className="space-y-2">
                        {workflow.actions
                          .sort((a, b) => a.order - b.order)
                          .map((action, index) => (
                            <div key={index} className="flex items-center space-x-2">
                              <div className="flex items-center space-x-1">
                                <span className="text-xs text-gray-500">{action.order}.</span>
                                {getActionIcon(action.type)}
                              </div>
                              <span className="text-sm">{action.type}</span>
                              {action.parameters.assignTo && (
                                <Badge variant="outline" className="text-xs">
                                  → {action.parameters.assignTo}
                                </Badge>
                              )}
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Recent Executions */}
                  <div className="mt-6">
                    <h4 className="font-medium mb-2">Recent Executions</h4>
                    {workflow.executions.length > 0 ? (
                      <div className="space-y-2">
                        {workflow.executions.slice(0, 3).map((execution) => (
                          <div key={execution.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(execution.status)}
                              <span className="text-sm">{execution.status}</span>
                            </div>
                            <span className="text-xs text-gray-500">
                              {new Date(execution.executedAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No executions yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {workflows.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No workflows yet
                </h3>
                <p className="text-gray-500 mb-4">
                  Create your first workflow to automate exception handling and compliance processes.
                </p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Workflow
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}