'use client';

import { useUser } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2, Lock, AlertTriangle } from 'lucide-react';
import { isDemoMode, getAuthEnvironment } from '@/lib/auth-config';
import { useUserProfile, usePermissions } from '@/lib/user-state-integration';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: string;
  fallbackPath?: string;
  showAccessDenied?: boolean;
}

export function ProtectedRoute({ 
  children, 
  requiredPermission,
  fallbackPath = '/sign-in',
  showAccessDenied = true 
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const { profile, isAuthenticated } = useUserProfile();
  const { hasPermission } = usePermissions();
  const [status, setStatus] = useState<'loading' | 'unauthorized' | 'forbidden' | 'authorized'>('loading');
  const authEnv = getAuthEnvironment();

  useEffect(() => {
    // Handle loading state
    if (!isLoaded) {
      setStatus('loading');
      return;
    }

    // Handle demo mode
    if (isDemoMode()) {
      setStatus('authorized');
      return;
    }

    // Handle unauthenticated users
    if (!isSignedIn || !isAuthenticated) {
      setStatus('unauthorized');
      return;
    }

    // Handle permission checks
    if (requiredPermission && !hasPermission(requiredPermission)) {
      setStatus('forbidden');
      return;
    }

    setStatus('authorized');
  }, [isLoaded, isSignedIn, isAuthenticated, requiredPermission, hasPermission]);

  // Redirect unauthorized users
  useEffect(() => {
    if (status === 'unauthorized') {
      const signInUrl = `${fallbackPath}?redirect_url=${encodeURIComponent(pathname)}`;
      router.push(signInUrl);
    }
  }, [status, router, pathname, fallbackPath]);

  // Demo mode - allow access
  if (isDemoMode()) {
    return <>{children}</>;
  }

  // Loading state
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Loading...</h2>
            <p className="text-sm text-muted-foreground">
              Verifying your authentication
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Unauthorized - will redirect
  if (status === 'unauthorized') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <p className="text-sm text-muted-foreground">
            Redirecting to sign in...
          </p>
        </div>
      </div>
    );
  }

  // Forbidden - insufficient permissions
  if (status === 'forbidden' && showAccessDenied) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <Lock className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle className="text-red-800">Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Required permission: <code className="bg-muted px-1 py-0.5 rounded text-xs">{requiredPermission}</code>
              </AlertDescription>
            </Alert>
            
            {profile && (
              <div className="text-sm text-muted-foreground">
                <p>Logged in as: <strong>{profile.fullName}</strong></p>
                <p>Role: <strong>{profile.role}</strong></p>
              </div>
            )}
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => router.back()}
                className="flex-1"
              >
                Go Back
              </Button>
              <Button 
                onClick={() => router.push('/dashboard')}
                className="flex-1"
              >
                Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Authorized - render children
  if (status === 'authorized') {
    return <>{children}</>;
  }

  // Fallback
  return null;
}

// Higher-order component for protecting routes
export function withProtection<P extends object>(
  Component: React.ComponentType<P>,
  options?: Omit<ProtectedRouteProps, 'children'>
) {
  return function ProtectedComponent(props: P) {
    return (
      <ProtectedRoute {...options}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
}

// Hook for checking permissions programmatically
export function useAuthorization(requiredPermission?: string) {
  const { isSignedIn, isLoaded } = useUser();
  const { isAuthenticated, profile } = useUserProfile();
  const { hasPermission } = usePermissions();
  const isDemo = isDemoMode();

  const canAccess = isDemo || (
    isLoaded && 
    isSignedIn && 
    isAuthenticated && 
    (!requiredPermission || hasPermission(requiredPermission))
  );

  return {
    canAccess,
    isLoaded,
    isSignedIn,
    isAuthenticated,
    profile,
    isDemo,
    hasPermission: (permission: string) => isDemo || hasPermission(permission)
  };
}