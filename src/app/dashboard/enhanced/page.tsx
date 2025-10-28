'use client';

import { ProtectedRoute } from '@/components/auth/protected-route';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  TrendingDown,
  Activity,
  AlertCircle,
  Lightbulb,
  Target,
  Zap,
  Brain,
  Shield,
  Users,
  BarChart3,
  FileText,
  Clock
} from 'lucide-react';
import { isDemoMode } from '@/lib/auth-config';

export default function EnhancedDashboardPage() {
  // Demo user data
  const user = {
    firstName: 'Demo',
    lastName: 'User',
    fullName: 'Demo User'
  };

  // Demo metrics
  const metrics = [
    {
      id: 1,
      name: 'STP Rate',
      value: 73.5,
      unit: '%',
      trend: 'up',
      trendPercentage: 5.2,
      status: 'good',
      target: 70
    },
    {
      id: 2,
      name: 'Exceptions',
      value: 12,
      unit: '',
      trend: 'down',
      trendPercentage: -8.3,
      status: 'warning',
      target: 10
    },
    {
      id: 3,
      name: 'Vendors Compliant',
      value: 89.2,
      unit: '%',
      trend: 'up',
      trendPercentage: 2.1,
      status: 'good',
      target: 90
    },
    {
      id: 4,
      name: 'Avg Review Time',
      value: 4.2,
      unit: 'h',
      trend: 'down',
      trendPercentage: -15.8,
      status: 'good',
      target: 5
    }
  ];

  // Demo alerts
  const alerts = [
    {
      id: 1,
      title: 'COI Expiring Soon',
      message: 'CloudTech Inc COI expires in 15 days',
      severity: 'warning'
    },
    {
      id: 2,
      title: 'SOC Report Outdated',
      message: 'DataCorp SOC 2 report is 14 months old',
      severity: 'error'
    }
  ];

  // Demo insights
  const insights = [
    {
      id: 1,
      title: 'High-Risk Vendor Concentration',
      description: '3 critical vendors are due for renewal in the next 30 days',
      impact: 'high',
      type: 'Risk',
      timeframe: 'Next 30 days',
      effort: 'Medium',
      actionableSteps: [
        'Initiate renewal discussions with vendors',
        'Prepare alternative vendor assessments',
        'Review contract terms for auto-renewal clauses'
      ]
    },
    {
      id: 2,
      title: 'Automation Opportunity',
      description: 'Monthly compliance checks can be automated for 45% of vendors',
      impact: 'medium',
      type: 'Efficiency',
      timeframe: 'This quarter',
      effort: 'Low',
      actionableSteps: [
        'Configure automation rules for low-risk vendors',
        'Set up monitoring dashboards',
        'Train team on automated workflows'
      ]
    }
  ];

  // Demo predictions
  const predictions = [
    {
      id: 1,
      vendorName: 'CloudTech Inc',
      riskType: 'Compliance',
      probability: 78,
      impact: 'High',
      timeframe: '60 days',
      description: 'High probability of COI lapse based on historical patterns'
    },
    {
      id: 2,
      vendorName: 'DataCorp',
      riskType: 'Operational',
      probability: 65,
      impact: 'Medium',
      timeframe: '90 days',
      description: 'Service degradation risk due to infrastructure changes'
    }
  ];

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <div className="h-4 w-4 bg-gray-500 rounded-full" />;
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

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-500';
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-500';
      default:
        return 'text-blue-500';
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
            {isDemoMode && (
              <Badge variant="outline" className="mt-2 text-blue-600 border-blue-200">
                Demo Mode
              </Badge>
            )}
          </div>

          {/* Executive Summary */}
          <Card className="mb-8 border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-blue-600" />
                Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">
                Your TPRM portfolio shows strong performance with a 73.5% straight-through processing rate, 
                exceeding the 70% target. Critical attention is needed for 2 high-risk vendors with upcoming 
                renewals. Automation opportunities could reduce manual review time by an estimated 45% for 
                low-risk vendors.
              </p>
            </CardContent>
          </Card>

          {/* Real-time KPI Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {metrics.map((metric) => (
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

          {/* System Status & Active Alerts */}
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
                  <span className="text-sm font-medium">Rules Engine</span>
                  <Badge variant="outline" className="text-green-600">
                    Active
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Document Processing</span>
                  <Badge variant="outline" className="text-green-600">
                    Online
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Compliance Monitor</span>
                  <Badge variant="outline" className="text-green-600">
                    Running
                  </Badge>
                </div>
                <div className="pt-2 border-t">
                  <div className="text-sm text-gray-600">
                    <div>Active Rules: 8/10</div>
                    <div>Total Evaluations: 1,247</div>
                    <div>Exceptions Generated: 12</div>
                  </div>
                </div>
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
                  {alerts.map((alert) => (
                    <div key={alert.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <AlertTriangle className={`h-4 w-4 mt-0.5 ${getSeverityColor(alert.severity)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{alert.title}</p>
                        <p className="text-xs text-gray-500">{alert.message}</p>
                      </div>
                      <Button size="sm" variant="ghost">
                        <FileText className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {alerts.length === 0 && (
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
                                  <div className="h-1 w-1 bg-gray-400 rounded-full" />
                                  {step}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>Effort: {insight.effort}</span>
                          </div>
                          <Button size="sm" variant="outline">
                            View Details
                          </Button>
                        </div>
                      </div>
                    ))}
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
                            <p className="text-xs text-gray-500">probability</p>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{prediction.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>Impact: {prediction.impact}</span>
                            <span>Timeframe: {prediction.timeframe}</span>
                          </div>
                          <Button size="sm" variant="outline">
                            Mitigate
                          </Button>
                        </div>
                      </div>
                    ))}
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
                    Current exceptions requiring attention
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-gray-500">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>Exception management interface will be available here</p>
                    <p className="text-sm mt-2">This would integrate with the exception queue system</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Automation Tab */}
            <TabsContent value="automation" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Automation Dashboard</CardTitle>
                  <CardDescription>
                    Intelligent automation rules and performance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-gray-500">
                    <Zap className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>Automation engine status and controls</p>
                    <p className="text-sm mt-2">Configure and monitor automated compliance workflows</p>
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