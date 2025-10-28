"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, Palette, Bell, Shield, Database } from "lucide-react";
import { isDemoMode } from "@/lib/auth-config";

export default function SettingsPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-gray-600">Manage your application preferences and configuration</p>
        </div>
        {isDemoMode && (
          <Badge variant="secondary" className="text-sm">
            Demo Mode
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
            <CardDescription>
              Customize the look and feel
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Theme, language, and display preferences
            </p>
            <Button variant="outline" disabled={isDemoMode}>
              Configure
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
            <CardDescription>
              Control your notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Email alerts and push notifications
            </p>
            <Button variant="outline" disabled={isDemoMode}>
              Configure
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Privacy
            </CardTitle>
            <CardDescription>
              Manage your privacy settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Profile visibility and data sharing
            </p>
            <Button variant="outline" disabled={isDemoMode}>
              Configure
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              System
            </CardTitle>
            <CardDescription>
              Advanced system settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Session timeout and debug options
            </p>
            <Button variant="outline" disabled={isDemoMode}>
              Configure
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Data Management
            </CardTitle>
            <CardDescription>
              Export and manage your data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Download your data or manage storage
            </p>
            <Button variant="outline" disabled={isDemoMode}>
              Manage
            </Button>
          </CardContent>
        </Card>
      </div>

      {isDemoMode && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500 text-center">
              Settings changes are disabled in demo mode. In production, you would be able to modify these settings to customize your experience.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}