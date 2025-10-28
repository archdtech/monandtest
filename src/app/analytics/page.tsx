'use client';

import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  FileText, 
  CheckCircle, 
  AlertTriangle,
  Shield,
  BarChart3,
  Target,
  Zap
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface AnalyticsData {
  overview: {
    totalVendors: number;
    activeVendors: number;
    newVendors: number;
    totalDocuments: number;
    processedDocuments: number;
    recentDocuments: number;
    totalReviews: number;
    completedReviews: number;
    stpRate: number;
    averageComplianceScore: number;
    totalExceptions: number;
    openExceptions: number;
    criticalExceptions: number;
  };
  distributions: {
    risk: Array<{ tier: string; count: number }>;
    documentTypes: Array<{ type: string; count: number }>;
  };
  timeRange: string;
  generatedAt: string;
}

export default function AnalyticsPage() {
  const { user } = useUser();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/analytics/overview?timeRange=${timeRange}`);
      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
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
                Analytics Dashboard
              </h1>
              <p className="text-gray-600 mt-2">
                Comprehensive insights and performance metrics
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium">Time Range:</label>
                <select 
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                </select>
              </div>
              <Button onClick={fetchAnalytics} variant="outline">
                Refresh
              </Button>
            </div>
          </div>

          {analytics && (
            <>
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(analytics.overview.totalVendors)}</div>
                    <p className="text-xs text-muted-foreground">
                      +{analytics.overview.newVendors} new this period
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Compliance Score</CardTitle>
                    <Shield className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${getScoreColor(analytics.overview.averageComplianceScore)}`}>
                      {analytics.overview.averageComplianceScore.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Average across all vendors
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">STP Rate</CardTitle>
                    <Zap className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${getScoreColor(analytics.overview.stpRate)}`}>
                      {analytics.overview.stpRate.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Target: 70% | {analytics.overview.stpRate >= 70 ? '✅' : '⚠️'}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Open Exceptions</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(analytics.overview.openExceptions)}</div>
                    <p className="text-xs text-muted-foreground">
                      {analytics.overview.criticalExceptions} critical
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Performance Indicators */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Target className="h-5 w-5" />
                    <span>Performance Indicators</span>
                  </CardTitle>
                  <CardDescription>
                    Key performance metrics and targets
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className={`text-3xl font-bold mb-2 ${getScoreColor(analytics.overview.stpRate)}`}>
                        {analytics.overview.stpRate.toFixed(1)}%
                      </div>
                      <div className="text-sm text-gray-600 mb-1">STP Rate</div>
                      <Badge variant={analytics.overview.stpRate >= 70 ? "default" : "destructive"}>
                        {analytics.overview.stpRate >= 70 ? 'Above Target' : 'Below Target'}
                      </Badge>
                    </div>
                    <div className="text-center">
                      <div className={`text-3xl font-bold mb-2 ${getScoreColor(analytics.overview.averageComplianceScore)}`}>
                        {analytics.overview.averageComplianceScore.toFixed(1)}%
                      </div>
                      <div className="text-sm text-gray-600 mb-1">Compliance Score</div>
                      <Badge variant={analytics.overview.averageComplianceScore >= 80 ? "default" : "secondary"}>
                        {analytics.overview.averageComplianceScore >= 80 ? 'Good' : 'Needs Improvement'}
                      </Badge>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold mb-2 text-blue-600">
                        {analytics.overview.openExceptions}
                      </div>
                      <div className="text-sm text-gray-600 mb-1">Open Exceptions</div>
                      <Badge variant={analytics.overview.criticalExceptions === 0 ? "default" : "destructive"}>
                        {analytics.overview.criticalExceptions === 0 ? 'No Critical' : 'Critical Issues'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}