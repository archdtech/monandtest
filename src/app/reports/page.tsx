"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, Download, FileText, TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from "lucide-react";
import Link from "next/link";

interface ReportData {
  portfolioSummary: {
    totalVendors: number;
    averageScore: number;
    stpRate: number;
    openExceptions: number;
    highRiskVendors: number;
  };
  tierBreakdown: {
    HIGH: { count: number; avgScore: number; exceptions: number };
    MEDIUM: { count: number; avgScore: number; exceptions: number };
    LOW: { count: number; avgScore: number; exceptions: number };
  };
  monthlyTrends: {
    month: string;
    reviews: number;
    avgScore: number;
    exceptions: number;
    stpRate: number;
  }[];
  topRisks: {
    vendorName: string;
    ruleId: string;
    severity: string;
    count: number;
  }[];
  complianceScoreDistribution: {
    range: string;
    count: number;
    percentage: number;
  }[];
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30");
  const [reportType, setReportType] = useState("portfolio");

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      // Mock data for now - in production, this would fetch from API
      const mockData: ReportData = {
        portfolioSummary: {
          totalVendors: 25,
          averageScore: 87,
          stpRate: 72,
          openExceptions: 8,
          highRiskVendors: 5
        },
        tierBreakdown: {
          HIGH: { count: 5, avgScore: 92, exceptions: 3 },
          MEDIUM: { count: 12, avgScore: 85, exceptions: 4 },
          LOW: { count: 8, avgScore: 78, exceptions: 1 }
        },
        monthlyTrends: [
          { month: "Jan", reviews: 15, avgScore: 85, exceptions: 12, stpRate: 68 },
          { month: "Feb", reviews: 18, avgScore: 87, exceptions: 10, stpRate: 70 },
          { month: "Mar", reviews: 22, avgScore: 86, exceptions: 8, stpRate: 72 },
          { month: "Apr", reviews: 20, avgScore: 88, exceptions: 7, stpRate: 74 },
          { month: "May", reviews: 25, avgScore: 87, exceptions: 8, stpRate: 72 },
          { month: "Jun", reviews: 23, avgScore: 89, exceptions: 6, stpRate: 75 }
        ],
        topRisks: [
          { vendorName: "Acme Corporation", ruleId: "COI_MIN_AGGREGATE", severity: "P1", count: 2 },
          { vendorName: "Tech Solutions Inc", ruleId: "SOC_RECENCY", severity: "P2", count: 1 },
          { vendorName: "Global Services LLC", ruleId: "REQUIRED_DOCS_PRESENT", severity: "P1", count: 1 }
        ],
        complianceScoreDistribution: [
          { range: "95-100", count: 8, percentage: 32 },
          { range: "90-94", count: 7, percentage: 28 },
          { range: "80-89", count: 6, percentage: 24 },
          { range: "70-79", count: 3, percentage: 12 },
          { range: "<70", count: 1, percentage: 4 }
        ]
      };
      
      setTimeout(() => {
        setReportData(mockData);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error("Failed to fetch report data:", error);
      setLoading(false);
    }
  };

  const generateReport = async (format: "pdf" | "csv") => {
    try {
      // Mock report generation
      console.log(`Generating ${format.toUpperCase()} report...`);
      // In production, this would call an API endpoint to generate the report
    } catch (error) {
      console.error("Failed to generate report:", error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading report data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-gray-600">Failed to load report data</p>
          <Button onClick={fetchReportData} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Compliance Reports</h1>
          <p className="text-gray-600">Executive-grade reporting and analytics</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Label htmlFor="dateRange">Date Range:</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={() => generateReport("csv")}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={() => generateReport("pdf")}>
            <FileText className="h-4 w-4 mr-2" />
            Generate PDF
          </Button>
        </div>
      </div>

      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
            <div className="text-blue-600">🏢</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.portfolioSummary.totalVendors}</div>
            <p className="text-xs text-gray-600">Active relationships</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
            <div className="text-green-600">
              {reportData.portfolioSummary.averageScore >= 85 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.portfolioSummary.averageScore}%</div>
            <p className="text-xs text-gray-600">Portfolio average</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">STP Rate</CardTitle>
            <div className="text-purple-600">🚀</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.portfolioSummary.stpRate}%</div>
            <p className="text-xs text-gray-600">Straight-through</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Exceptions</CardTitle>
            <div className="text-orange-600">⚠️</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.portfolioSummary.openExceptions}</div>
            <p className="text-xs text-gray-600">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <div className="text-red-600">🔴</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.portfolioSummary.highRiskVendors}</div>
            <p className="text-xs text-gray-600">High-tier vendors</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="risks">Top Risks</TabsTrigger>
          <TabsTrigger value="distribution">Score Distribution</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tier Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Performance by Tier</CardTitle>
                <CardDescription>Compliance metrics broken down by vendor risk tier</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(reportData.tierBreakdown).map(([tier, data]) => (
                    <div key={tier} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center space-x-2">
                          <Badge 
                            variant={
                              tier === "HIGH" ? "destructive" :
                              tier === "MEDIUM" ? "default" : "secondary"
                            }
                          >
                            {tier}
                          </Badge>
                          <span className="text-sm text-gray-600">{data.count} vendors</span>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold">{data.avgScore}%</div>
                          <div className="text-xs text-gray-600">avg score</div>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${data.avgScore}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs text-gray-600">Compliance Score</span>
                        <span className="text-xs text-orange-600">{data.exceptions} exceptions</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Key Metrics</CardTitle>
                <CardDescription>Important compliance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Reviews Completed</p>
                        <p className="text-sm text-gray-600">This month</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-green-600">23</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <TrendingUp className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">STP Improvement</p>
                        <p className="text-sm text-gray-600">vs last month</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-blue-600">+3%</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <AlertTriangle className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium">Critical Exceptions</p>
                        <p className="text-sm text-gray-600">P1 items</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-orange-600">2</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <CalendarIcon className="h-5 w-5 text-purple-600" />
                      <div>
                        <p className="font-medium">Avg Resolution Time</p>
                        <p className="text-sm text-gray-600">Days to resolve</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-purple-600">14</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Trends</CardTitle>
              <CardDescription>Compliance metrics over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reportData.monthlyTrends.map((trend, index) => (
                  <div key={trend.month} className="flex items-center space-x-4 p-3 border rounded-lg">
                    <div className="w-16 text-sm font-medium">{trend.month}</div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${trend.avgScore}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium w-12 text-right">{trend.avgScore}%</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>{trend.reviews} reviews</span>
                        <span>{trend.exceptions} exceptions</span>
                        <span>{trend.stpRate}% STP</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="risks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Risk Areas</CardTitle>
              <CardDescription>Most common compliance issues requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reportData.topRisks.map((risk, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Badge variant={risk.severity === "P1" ? "destructive" : "default"}>
                        {risk.severity}
                      </Badge>
                      <div>
                        <p className="font-medium">{risk.vendorName}</p>
                        <p className="text-sm text-gray-600">{risk.ruleId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{risk.count}</div>
                      <div className="text-xs text-gray-600">occurrences</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Compliance Score Distribution</CardTitle>
              <CardDescription>How vendors score across compliance ranges</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reportData.complianceScoreDistribution.map((range) => (
                  <div key={range.range} className="flex items-center space-x-4">
                    <div className="w-20 text-sm font-medium">{range.range}</div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-6">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-6 rounded-full flex items-center justify-end pr-2" 
                            style={{ width: `${range.percentage}%` }}
                          >
                            <span className="text-xs text-white font-medium">{range.count}</span>
                          </div>
                        </div>
                        <span className="text-sm text-gray-600 w-12">{range.percentage}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}