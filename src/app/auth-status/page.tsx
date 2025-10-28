"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { validateEnvConfig, getPublicEnvConfig } from "@/lib/env-config";
import { getAuthEnvironment, isDemoMode, isClerkConfigured } from "@/lib/auth-config";
import { useUser } from "@clerk/nextjs";

export default function AuthStatusPage() {
  const { user, isLoaded } = useUser();
  const [config, setConfig] = useState<any>(null);
  const [authEnv, setAuthEnv] = useState<any>(null);

  useEffect(() => {
    setConfig(validateEnvConfig());
    setAuthEnv(getAuthEnvironment());
  }, []);

  if (!config || !authEnv) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Authentication Status</h1>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Refresh
        </Button>
      </div>

      {/* Overall Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Overall Status
            <Badge variant={config.isValid ? "default" : "destructive"}>
              {config.isValid ? "Valid" : "Invalid"}
            </Badge>
          </CardTitle>
          <CardDescription>
            Current authentication and configuration status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <strong>Auth Mode:</strong> {authEnv.mode}
            </div>
            <div>
              <strong>Environment:</strong> {config.app.environment}
            </div>
            <div>
              <strong>Clerk Configured:</strong> {authEnv.clerkAvailable ? "Yes" : "No"}
            </div>
            <div>
              <strong>Demo Mode:</strong> {isDemoMode() ? "Yes" : "No"}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User Status */}
      <Card>
        <CardHeader>
          <CardTitle>User Status</CardTitle>
          <CardDescription>
            Current user authentication state
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <strong>User Loaded:</strong> {isLoaded ? "Yes" : "No"}
            </div>
            <div>
              <strong>Authenticated:</strong> {user ? "Yes" : "No"}
            </div>
            {user && (
              <>
                <div>
                  <strong>User ID:</strong> {user.id}
                </div>
                <div>
                  <strong>Email:</strong> {user.emailAddresses[0]?.emailAddress}
                </div>
                <div>
                  <strong>Name:</strong> {user.firstName} {user.lastName}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Environment Variables */}
      <Card>
        <CardHeader>
          <CardTitle>Environment Configuration</CardTitle>
          <CardDescription>
            Current environment variable settings (sanitized)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <strong>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:</strong>{" "}
              <Badge variant={config.auth.clerkPublishableKey ? "default" : "secondary"}>
                {config.auth.clerkPublishableKey ? "Set" : "Not Set"}
              </Badge>
            </div>
            <div>
              <strong>CLERK_SECRET_KEY:</strong>{" "}
              <Badge variant={config.auth.clerkSecretKey ? "default" : "secondary"}>
                {config.auth.clerkSecretKey ? "Set" : "Not Set"}
              </Badge>
            </div>
            <div>
              <strong>NEXT_PUBLIC_APP_URL:</strong> {config.app.url}
            </div>
            <div>
              <strong>DATABASE_URL:</strong> {config.database.url}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Features */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Flags</CardTitle>
          <CardDescription>
            Enabled features and capabilities
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <strong>Analytics:</strong>
              <Badge variant={config.features.analytics ? "default" : "secondary"}>
                {config.features.analytics ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <strong>Workflows:</strong>
              <Badge variant={config.features.workflows ? "default" : "secondary"}>
                {config.features.workflows ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <strong>Real-time:</strong>
              <Badge variant={config.features.realTime ? "default" : "secondary"}>
                {config.features.realTime ? "Enabled" : "Disabled"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Warnings and Errors */}
      {config.warnings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-yellow-600">Warnings</CardTitle>
            <CardDescription>
              Configuration warnings that may affect functionality
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1">
              {config.warnings.map((warning, index) => (
                <li key={index} className="text-yellow-600">{warning}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {config.errors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Errors</CardTitle>
            <CardDescription>
              Configuration errors that need to be addressed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1">
              {config.errors.map((error, index) => (
                <li key={index} className="text-red-600">{error}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>
            Quick actions for testing and configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => window.location.href = '/sign-in'}>
              Go to Sign In
            </Button>
            <Button variant="outline" onClick={() => window.location.href = '/dashboard'}>
              Go to Dashboard
            </Button>
            <Button variant="outline" onClick={() => window.location.href = '/'}>
              Go Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}