// User State Integration - Connects Clerk Authentication to Unified Store
// This module bridges the gap between Clerk auth and our application state

import { useEffect, useCallback } from 'react';
import { useUser as useClerkUser } from '@clerk/nextjs';
import { useUnifiedStore } from './unified-state';
import { isDemoMode, demoUser } from './auth-config';
import { eventSystem, EventType } from './event-system';

// Enhanced user profile interface
export interface UserProfile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  avatar?: string;
  role: string;
  department?: string;
  phone?: string;
  joinedAt: string;
  lastLoginAt?: string;
  preferences: {
    theme: 'light' | 'dark' | 'system';
    notifications: {
      email: boolean;
      push: boolean;
      exceptions: boolean;
      reviews: boolean;
    };
    dashboard: {
      layout: string;
      widgets: string[];
    };
  };
  permissions: string[];
  isActive: boolean;
}

// Default permissions based on role
const rolePermissions: Record<string, string[]> = {
  'TPRM Analyst': [
    'vendors:read',
    'documents:read',
    'documents:upload',
    'reviews:read',
    'reviews:create',
    'exceptions:read',
    'exceptions:update',
    'reports:read',
    'dashboard:read',
  ],
  'Policy Owner': [
    'vendors:read',
    'vendors:write',
    'documents:read',
    'documents:upload',
    'reviews:read',
    'reviews:create',
    'reviews:approve',
    'exceptions:read',
    'exceptions:update',
    'exceptions:waive',
    'reports:read',
    'reports:create',
    'dashboard:read',
    'policy:read',
    'policy:write',
  ],
  'Vendor Owner': [
    'vendors:read:own',
    'documents:read:own',
    'documents:upload:own',
    'reviews:read:own',
    'exceptions:read:own',
    'exceptions:update:own',
    'reports:read:own',
    'dashboard:read:own',
  ],
  'Administrator': [
    '*': ['*'], // All permissions
  ],
  'Auditor': [
    'vendors:read',
    'documents:read',
    'reviews:read',
    'exceptions:read',
    'reports:read',
    'dashboard:read',
    'audit:read',
  ],
};

// Hook to integrate Clerk user with unified store
export function useUserStateIntegration() {
  const { user, isLoaded } = useClerkUser();
  const setUserProfile = useUnifiedStore((state) => state.user.profile);
  const setUserPermissions = useUnifiedStore((state) => state.user.permissions);
  const setUserPreferences = useUnifiedStore((state) => state.user.preferences);

  const mapClerkUserToProfile = useCallback((clerkUser: any): UserProfile => {
    const email = clerkUser.emailAddresses[0]?.emailAddress || '';
    const firstName = clerkUser.firstName || '';
    const lastName = clerkUser.lastName || '';
    const fullName = clerkUser.fullName || `${firstName} ${lastName}`.trim() || email;
    
    // Extract role from public metadata or default to TPRM Analyst
    const role = clerkUser.publicMetadata?.role as string || 'TPRM Analyst';
    
    // Extract department from public metadata
    const department = clerkUser.publicMetadata?.department as string || 'Risk Management';
    
    // Extract phone from public metadata
    const phone = clerkUser.publicMetadata?.phone as string || '';
    
    // Extract preferences from public metadata or use defaults
    const preferences = clerkUser.publicMetadata?.preferences || {
      theme: 'system' as const,
      notifications: {
        email: true,
        push: true,
        exceptions: true,
        reviews: true,
      },
      dashboard: {
        layout: 'default',
        widgets: ['kpi', 'exceptions', 'activity'],
      },
    };

    return {
      id: clerkUser.id,
      email,
      firstName,
      lastName,
      fullName,
      avatar: clerkUser.imageUrl,
      role,
      department,
      phone,
      joinedAt: clerkUser.createdAt || new Date().toISOString(),
      lastLoginAt: clerkUser.lastSignInAt || new Date().toISOString(),
      preferences,
      permissions: rolePermissions[role] || rolePermissions['TPRM Analyst'],
      isActive: true,
    };
  }, []);

  const createDemoUserProfile = useCallback((): UserProfile => {
    return {
      id: demoUser.id,
      email: demoUser.email,
      firstName: demoUser.firstName,
      lastName: demoUser.lastName,
      fullName: demoUser.fullName,
      role: demoUser.role,
      department: demoUser.department,
      phone: demoUser.phone,
      joinedAt: demoUser.joinedAt,
      lastLoginAt: new Date().toISOString(),
      preferences: {
        theme: 'system',
        notifications: {
          email: true,
          push: true,
          exceptions: true,
          reviews: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['kpi', 'exceptions', 'activity'],
        },
      },
      permissions: rolePermissions[demoUser.role] || rolePermissions['TPRM Analyst'],
      isActive: true,
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    let profile: UserProfile | null = null;

    if (isDemoMode()) {
      // Use demo user profile
      profile = createDemoUserProfile();
    } else if (user) {
      // Use Clerk user profile
      profile = mapClerkUserToProfile(user);
    }

    if (profile) {
      // Update unified store with user profile
      setUserProfile(profile);
      setUserPermissions(profile.permissions);
      setUserPreferences(profile.preferences);

      // Emit user authentication event
      eventSystem.emit({
        eventType: EventType.USER_AUTHENTICATED,
        entityId: profile.id,
        entityType: 'user',
        data: {
          profile,
          timestamp: new Date(),
        },
      });

      console.log('User profile integrated:', profile);
    }
  }, [user, isLoaded, mapClerkUserToProfile, createDemoUserProfile, setUserProfile, setUserPermissions, setUserPreferences]);

  // Handle user logout
  useEffect(() => {
    const handleLogout = () => {
      setUserProfile(null);
      setUserPermissions([]);
      
      // Emit user logout event
      eventSystem.emit({
        eventType: EventType.USER_LOGOUT,
        entityId: 'current',
        entityType: 'user',
        data: {
          timestamp: new Date(),
        },
      });
    };

    // Listen for logout events (you might want to add this to your auth flow)
    window.addEventListener('user-logout', handleLogout);
    
    return () => {
      window.removeEventListener('user-logout', handleLogout);
    };
  }, [setUserProfile, setUserPermissions]);
}

// Hook to get current user profile from unified store
export function useUserProfile() {
  const profile = useUnifiedStore((state) => state.user.profile);
  const permissions = useUnifiedStore((state) => state.user.permissions);
  const preferences = useUnifiedStore((state) => state.user.preferences);

  return {
    profile,
    permissions,
    preferences,
    isAuthenticated: !!profile,
    isDemo: isDemoMode(),
  };
}

// Permission checking helper
export function usePermissions() {
  const permissions = useUnifiedStore((state) => state.user.permissions);

  const hasPermission = useCallback((permission: string): boolean => {
    if (permissions.includes('*')) return true; // Admin access
    return permissions.includes(permission);
  }, [permissions]);

  const hasAnyPermission = useCallback((perms: string[]): boolean => {
    if (permissions.includes('*')) return true; // Admin access
    return perms.some(perm => permissions.includes(perm));
  }, [permissions]);

  const hasAllPermissions = useCallback((perms: string[]): boolean => {
    if (permissions.includes('*')) return true; // Admin access
    return perms.every(perm => permissions.includes(perm));
  }, [permissions]);

  const canAccessResource = useCallback((resource: string, action: string): boolean => {
    const permission = `${resource}:${action}`;
    return hasPermission(permission) || hasPermission(`${resource}:*`) || hasPermission('*');
  }, [hasPermission]);

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccessResource,
    permissions,
  };
}

// User preferences management
export function useUserPreferences() {
  const preferences = useUnifiedStore((state) => state.user.preferences);
  const setUserPreferences = useUnifiedStore((state) => state.user.preferences);

  const updatePreferences = useCallback((newPrefs: Partial<typeof preferences>) => {
    const updatedPrefs = { ...preferences, ...newPrefs };
    setUserPreferences(updatedPrefs);
    
    // Emit preferences updated event
    eventSystem.emit({
      eventType: EventType.USER_PREFERENCES_UPDATED,
      entityId: 'current',
      entityType: 'user',
      data: {
        preferences: updatedPrefs,
        timestamp: new Date(),
      },
    });
  }, [preferences, setUserPreferences]);

  const updateTheme = useCallback((theme: 'light' | 'dark' | 'system') => {
    updatePreferences({ theme });
  }, [updatePreferences]);

  const updateNotifications = useCallback((notifications: Partial<typeof preferences.notifications>) => {
    updatePreferences({
      notifications: { ...preferences.notifications, ...notifications },
    });
  }, [updatePreferences, preferences.notifications]);

  const updateDashboard = useCallback((dashboard: Partial<typeof preferences.dashboard>) => {
    updatePreferences({
      dashboard: { ...preferences.dashboard, ...dashboard },
    });
  }, [updatePreferences, preferences.dashboard]);

  return {
    preferences,
    updatePreferences,
    updateTheme,
    updateNotifications,
    updateDashboard,
  };
}

// Provider component to wrap the app and initialize user state integration
export function UserStateProvider({ children }: { children: React.ReactNode }) {
  useUserStateIntegration();
  
  return <>{children}</>;
}