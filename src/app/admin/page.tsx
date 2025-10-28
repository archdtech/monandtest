"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Settings, 
  Shield, 
  FileText, 
  AlertTriangle, 
  CheckCircle,
  TrendingUp,
  Activity,
  Database,
  Lock,
  Eye,
  Download,
  RefreshCw
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalVendors: 0,
    activeReviews: 0,
    openExceptions: 0,
    systemHealth: "healthy"
  });

  // TODO: Implement actual stats fetching
  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      // TODO: Replace with actual API call
      // const response = await fetch("/api/admin/stats");
      // const data = await response.json();
      
      // Mock data for now
      setStats({
        totalUsers: 5,
        activeUsers: 4,
        totalVendors: 3,
        activeReviews: 2,
        openExceptions: 3,
        systemHealth: "healthy"
      });
    } catch (error) {
      console.error("Failed to fetch admin stats:", error);
    }
  };

  const recentActivities = [
    {
      id: 1,
      type: "user_login",
      message: "John Analyst logged in",
      timestamp: "2 minutes ago",
      severity: "info"
    },
    {
      id: 2,
      type: "exception_created",
      message: "New exception created for Acme Corp",
      timestamp: "15 minutes ago",
      severity: "warning"
    },
    {
      id: 3,
      type: "review_completed",
      message: "Review completed for Tech Solutions Inc",
      timestamp: "1 hour ago",
      severity: "success"
    },
    {
      id: 4,
      type: "document_uploaded",
      message: "COI document uploaded for Global Services",
      timestamp: "2 hours ago",
      severity: "info"
    }
  ];

  const systemAlerts = [
    {
      id: 1,
      title: "High exception volume",
      description: "Exception volume is 25% above normal",
      severity: "warning",
      timestamp: "1 hour ago"
    },
    {
      id: 2,
      title: "Database backup completed",
      description: "Scheduled backup completed successfully",
      severity: "success",
      timestamp: "3 hours ago"
    }
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-gray-600">System administration and monitoring</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* System Status */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center space-x-3">
          <CheckCircle className="h-6 w-6 text-green-600" />
          <div>
            <h3 className="font-medium text-green-900">System Status: Healthy</h3>
            <p className="text-sm text-green-700">All systems operational</p>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-gray-600">{stats.activeUsers} active now</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendors</CardTitle>
            <Database className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalVendors}</div>
            <p className="text-xs text-gray-600">Registered vendors</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Reviews</CardTitle>
            <FileText className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeReviews}</div>
            <p className="text-xs text-gray-600">In progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Exceptions</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.openExceptions}</div>
            <p className="text-xs text-gray-600">Require attention</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common administrative tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button asChild className="w-full justify-start">
                  <Link href="/admin/users">
                    <Users className="h-4 w-4 mr-2" />
                    Manage Users
                  </Link>
                </Button>
                <Button variant="outline" asChild className="w-full justify-start">
                  <Link href="/vendors">
                    <Database className="h-4 w-4 mr-2" />
                    View Vendors
                  </Link>
                </Button>
                <Button variant="outline" asChild className="w-full justify-start">
                  <Link href="/workbench">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Review Exceptions
                  </Link>
                </Button>
                <Button variant="outline" asChild className="w-full justify-start">
                  <Link href="/reports">
                    <FileText className="h-4 w-4 mr-2" />
                    Generate Reports
                  </Link>
                </Button>
                {/* TODO: Add system configuration link */}
                <Button variant="outline" className="w-full justify-start" disabled>
                  <Settings className="h-4 w-4 mr-2" />
                  System Configuration
                </Button>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest system events</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-start space-x-3 p-2 border rounded">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        activity.severity === "success" ? "bg-green-500" :
                        activity.severity === "warning" ? "bg-yellow-500" :
                        "bg-blue-500"
                      }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{activity.message}</p>
                        <p className="text-xs text-gray-500">{activity.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage user accounts and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 border rounded">
                    <div className="text-2xl font-bold text-blue-600">{stats.totalUsers}</div>
                    <p className="text-sm text-gray-600">Total Users</p>
                  </div>
                  <div className="text-center p-4 border rounded">
                    <div className="text-2xl font-bold text-green-600">{stats.activeUsers}</div>
                    <p className="text-sm text-gray-600">Active Users</p>
                  </div>
                  <div className="text-center p-4 border rounded">
                    <div className="text-2xl font-bold text-orange-600">{stats.totalUsers - stats.activeUsers}</div>
                    <p className="text-sm text-gray-600">Inactive Users</p>
                  </div>
                </div>
                <Button asChild className="w-full">
                  <Link href="/admin/users">
                    <Users className="h-4 w-4 mr-2" />
                    Manage Users
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>System Health</CardTitle>
                <CardDescription>Overall system status and metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span>API Status</span>
                  <Badge variant="default">Operational</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Database</span>
                  <Badge variant="default">Connected</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>File Storage</span>
                  <Badge variant="default">Healthy</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Authentication</span>
                  <Badge variant="default">Working</Badge>
                </div>
                {/* TODO: Add real system health checks */}
                <Button variant="outline" className="w-full" disabled>
                  <Activity className="h-4 w-4 mr-2" />
                  Run Health Check
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>System Alerts</CardTitle>
                <CardDescription>Active system notifications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {systemAlerts.map((alert) => (
                    <div key={alert.id} className="p-3 border rounded">
                      <div className="flex items-start space-x-2">
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          alert.severity === "success" ? "bg-green-500" :
                          alert.severity === "warning" ? "bg-yellow-500" :
                          "bg-red-500"
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{alert.title}</p>
                          <p className="text-xs text-gray-600">{alert.description}</p>
                          <p className="text-xs text-gray-500 mt-1">{alert.timestamp}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security Overview</CardTitle>
              <CardDescription>Security status and recent events</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded">
                  <div className="flex items-center space-x-2 mb-2">
                    <Lock className="h-4 w-4 text-green-600" />
                    <span className="font-medium">Authentication</span>
                  </div>
                  <p className="text-sm text-gray-600">All authentication systems operational</p>
                </div>
                <div className="p-4 border rounded">
                  <div className="flex items-center space-x-2 mb-2">
                    <Shield className="h-4 w-4 text-green-600" />
                    <span className="font-medium">Permissions</span>
                  </div>
                  <p className="text-sm text-gray-600">Role-based access control active</p>
                </div>
              </div>
              {/* TODO: Implement security audit log */}
              <Button variant="outline" className="w-full" disabled>
                <Eye className="h-4 w-4 mr-2" />
                View Security Audit Log
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}