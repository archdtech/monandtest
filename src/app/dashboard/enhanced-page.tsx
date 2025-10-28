'use client';

import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  TrendingDown,
  Users,
  Shield,
  BarChart3,
  Brain,
  Zap,
  Eye,
  Target,
  Activity,
  AlertCircle,
  Info,
  Lightbulb,
  ChevronUp,
  ChevronDown,
  Minus,
  ChevronRight
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { 
  useVendors, 
  useSystem, 
  useExceptions, 
  vendorActions, 
  systemActions 
} from '@/lib/unified-state';
import { analyticsEngine } from '@/lib/analytics-engine';
import { intelligentAutomation } from '@/lib/intelligent-automation';
import { eventSystem } from '@/lib/event-system';

export default function EnhancedDashboardPage() {
  const { user } = useUser();
  const vendors = useVendors();
  const system = useSystem();
  const exceptions = useExceptions();
  
  const [metrics, setMetrics] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [executiveSummary, setExecutiveSummary] = useState<string>('');
  const [automationStats, setAutomationStats] = useState<any>(null);

  useEffect(() => {
    // Load analytics data
    const loadAnalytics = async () => {
      try {
        const metricsData = analyticsEngine.getMetrics();
        const insightsData = analyticsEngine.getInsights();
        const predictionsData = analyticsEngine.getPredictions();
        const summary = await analyticsEngine.generateExecutiveSummary();
        const autoStats = intelligentAutomation.getStats();

        setMetrics(metricsData);
        setInsights(insightsData.slice(0, 5)); // Top 5 insights
        setPredictions(predictionsData.slice(0, 10)); // Top 10 predictions
        setExecutiveSummary(summary);
        setAutomationStats(autoStats);
      } catch (error) {
        console.error('Failed to load analytics:', error);
      }
    };

    loadAnalytics();
    
    // Set up real-time updates
    const interval = setInterval(loadAnalytics, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good':
        return 'text-green-600 bg-green-50';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50';
      case 'critical':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              Welcome back, {user?.firstName || 'User'}!
            </h1>
            <p className="text-gray-600 mt-2">
              TPRM Intelligent Command Center
            </p>
          </div>

          {/* Executive Summary */}
          {executiveSummary && (
            <Card className="mb-8 border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-blue-600" />
                  Executive Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{executiveSummary}</p>
              </CardContent>
            </Card>
          )}

          {/* Real-time KPI Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {metrics.slice(0, 4).map((metric) => (
              <Card key={metric.id} className="relative overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    {getTrendIcon(metric.trend)}
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(metric.status)}`}>
                      {metric.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {metric.value.toFixed(1)}{metric.unit}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {metric.trendPercentage > 0 ? '+' : ''}{metric.trendPercentage.toFixed(1)}% from last period
                  </p>
                  {metric.target && (
                    <div className="mt-2">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Target: {metric.target}{metric.unit}</span>
                        <span>{((metric.value / metric.target) * 100).toFixed(0)}%</span>
                      </div>
                      <Progress 
                        value={(metric.value / metric.target) * 100} 
                        className="h-2"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* System Status & Automation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* System Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-green-600" />
                  System Status
                </CardTitle>
                <CardDescription>
                  Real-time system health and performance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Event System</span>
                  <Badge variant="outline" className="text-green-600">
                    Active
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">AI Analytics</span>
                  <Badge variant="outline" className="text-green-600">
                    Online
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Automation Engine</span>
                  <Badge variant="outline" className="text-green-600">
                    Running
                  </Badge>
                </div>
                {automationStats && (
                  <div className="pt-2 border-t">
                    <div className="text-sm text-gray-600">
                      <div>Active Rules: {automationStats.activeRules}/{automationStats.totalRules}</div>
                      <div>Total Executions: {automationStats.totalExecutions}</div>
                      <div>AI Insights: {automationStats.totalInsights}</div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Active Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-600" />
                  Active Alerts
                </CardTitle>
                <CardDescription>
                  Critical items requiring attention
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {system.alerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <AlertTriangle className={`h-4 w-4 mt-0.5 ${
                        alert.severity === 'critical' ? 'text-red-500' :
                        alert.severity === 'error' ? 'text-red-400' :
                        alert.severity === 'warning' ? 'text-yellow-500' :
                        'text-blue-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{alert.title}</p>
                        <p className="text-xs text-gray-500">{alert.message}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => systemActions.acknowledgeAlert(alert.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {system.alerts.length === 0 && (
                    <div className="text-center py-4 text-gray-500">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      <p className="text-sm">No active alerts</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="insights" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="insights" className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4" />
                Insights
              </TabsTrigger>
              <TabsTrigger value="predictions" className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Predictions
              </TabsTrigger>
              <TabsTrigger value="exceptions" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Exceptions
              </TabsTrigger>
              <TabsTrigger value="automation" className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Automation
              </TabsTrigger>
            </TabsList>

            {/* AI Insights Tab */}
            <TabsContent value="insights" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>AI-Generated Portfolio Insights</CardTitle>
                  <CardDescription>
                    Actionable recommendations powered by advanced analytics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {insights.map((insight) => (
                      <div key={insight.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={getImpactColor(insight.impact)}>
                              {insight.impact}
                            </Badge>
                            <Badge variant="outline">
                              {insight.type}
                            </Badge>
                          </div>
                          <span className="text-xs text-gray-500">
                            {insight.timeframe}
                          </span>
                        </div>
                        <h3 className="font-semibold mb-2">{insight.title}</h3>
                        <p className="text-sm text-gray-600 mb-3">{insight.description}</p>
                        
                        {insight.actionableSteps && insight.actionableSteps.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-medium text-gray-700 mb-1">Action Steps:</p>
                            <ul className="text-xs text-gray-600 space-y-1">
                              {insight.actionableSteps.slice(0, 3).map((step: string, index: number) => (
                                <li key={index} className="flex items-center gap-1">
                                  <ChevronRight className="h-3 w-3" />
                                  {step}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>Effort: {insight.effort}</span>
                            {insight.stakeholders && (
                              <span>Stakeholders: {insight.stakeholders.length}</span>
                            )}
                          </div>
                          <Button size="sm" variant="outline">
                            View Details
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    {insights.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <Brain className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                        <p>AI insights are being generated...</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Risk Predictions Tab */}
            <TabsContent value="predictions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Risk Predictions</CardTitle>
                  <CardDescription>
                    Predictive analytics for proactive risk management
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {predictions.map((prediction) => (
                      <div key={prediction.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-semibold">{prediction.vendorName}</h3>
                            <p className="text-sm text-gray-600">{prediction.riskType} Risk</p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-red-600">
                              {prediction.probability}%
                            </div>
                            <div className="text-xs text-gray-500">probability</div>
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">Impact:</span>
                            <Badge className={getImpactColor(prediction.impact)}>
                              {prediction.impact}
                            </Badge>
                            <span className="text-xs text-gray-500">Timeframe: {prediction.timeframe}</span>
                          </div>
                          <Progress 
                            value={prediction.probability} 
                            className="h-2"
                          />
                        </div>
                        
                        {prediction.factors && prediction.factors.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-medium text-gray-700 mb-1">Key Factors:</p>
                            <div className="grid grid-cols-2 gap-2">
                              {prediction.factors.slice(0, 4).map((factor: any, index: number) => (
                                <div key={index} className="text-xs bg-gray-50 p-2 rounded">
                                  <div className="font-medium">{factor.name}</div>
                                  <div className="text-gray-500">Weight: {factor.weight}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Confidence: {Math.round(prediction.confidence * 100)}%
                          </span>
                          <Button size="sm" variant="outline">
                            Mitigate Risk
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    {predictions.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <Target className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                        <p>Risk predictions are being calculated...</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Exceptions Tab */}
            <TabsContent value="exceptions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Exception Management</CardTitle>
                  <CardDescription>
                    Active exceptions requiring attention
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.values(exceptions)
                      .filter(e => e.status === 'OPEN')
                      .slice(0, 10)
                      .map((exception) => (
                        <div key={exception.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="font-semibold">Exception {exception.id.slice(-8)}</h3>
                              <p className="text-sm text-gray-600">
                                Severity: {exception.severity}
                              </p>
                            </div>
                            <Badge className={
                              exception.severity === 'P1' ? 'bg-red-100 text-red-800' :
                              exception.severity === 'P2' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-blue-100 text-blue-800'
                            }>
                              {exception.severity}
                            </Badge>
                          </div>
                          
                          {exception.dueDate && (
                            <div className="mb-2">
                              <span className="text-sm text-gray-600">
                                Due: {exception.dueDate.toLocaleDateString()}
                              </span>
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">
                              Created: {exception.createdAt.toLocaleDateString()}
                            </span>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline">
                                Assign
                              </Button>
                              <Button size="sm">
                                Resolve
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    
                    {Object.values(exceptions).filter(e => e.status === 'OPEN').length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500" />
                        <p>No open exceptions</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Automation Tab */}
            <TabsContent value="automation" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Intelligent Automation</CardTitle>
                  <CardDescription>
                    AI-powered automation rules and performance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {automationStats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          {automationStats.activeRules}
                        </div>
                        <div className="text-sm text-gray-600">Active Rules</div>
                      </div>
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {automationStats.totalExecutions}
                        </div>
                        <div className="text-sm text-gray-600">Total Executions</div>
                      </div>
                      <div className="text-center p-4 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">
                          {automationStats.totalInsights}
                        </div>
                        <div className="text-sm text-gray-600">AI Insights</div>
                      </div>
                      <div className="text-center p-4 bg-orange-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600">
                          {automationStats.pendingReviews}
                        </div>
                        <div className="text-sm text-gray-600">Pending Reviews</div>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-4">
                    <Alert>
                      <Zap className="h-4 w-4" />
                      <AlertTitle>Automation Active</AlertTitle>
                      <AlertDescription>
                        Your intelligent automation system is continuously monitoring vendor compliance, 
                        predicting risks, and optimizing workflows. Recent actions include COI expiry warnings, 
                        SOC recency checks, and exception escalations.
                      </AlertDescription>
                    </Alert>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg">Recent Automations</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>COI expiry warnings sent</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>SOC recency analysis completed</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Exception escalations processed</span>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg">System Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Event Processing</span>
                            <span className="text-green-600">Optimal</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>AI Response Time</span>
                            <span className="text-green-600">&lt;2s</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Automation Accuracy</span>
                            <span className="text-green-600">94%</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ProtectedRoute>
  );
}