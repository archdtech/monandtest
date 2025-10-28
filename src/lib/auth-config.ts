// Enhanced authentication configuration with better demo mode detection
export const isDemoMode = (): boolean => {
  // Force demo mode if explicitly set
  if (process.env.FORCE_DEMO_MODE === 'true') {
    return true;
  }
  
  // Auto-enable demo mode in development if Clerk is not configured
  if (process.env.NODE_ENV === 'development') {
    const hasClerkKeys = !!(
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && 
      process.env.CLERK_SECRET_KEY
    );
    
    // Check if Clerk keys are placeholder values
    const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
    const isPlaceholder = clerkKey.includes('...') || clerkKey.includes('your_');
    
    return !hasClerkKeys || isPlaceholder;
  }
  
  return false;
};

export const isClerkConfigured = (): boolean => {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  
  // Check if keys exist and are not placeholder values
  const hasValidKeys = !!(
    publishableKey && 
    secretKey &&
    !publishableKey.includes('...') &&
    !publishableKey.includes('your_') &&
    !secretKey.includes('...') &&
    !secretKey.includes('your_')
  );
  
  return hasValidKeys;
};

export const getAuthMode = (): 'demo' | 'clerk' | 'none' => {
  if (isDemoMode()) return 'demo';
  if (isClerkConfigured()) return 'clerk';
  return 'none';
};

export const getAuthEnvironment = (): {
  mode: 'demo' | 'clerk' | 'none';
  isConfigured: boolean;
  environment: 'development' | 'production' | 'test';
  clerkAvailable: boolean;
} => {
  return {
    mode: getAuthMode(),
    isConfigured: isClerkConfigured(),
    environment: (process.env.NODE_ENV as any) || 'development',
    clerkAvailable: isClerkConfigured()
  };
};

export const demoUser = {
  id: 'demo-user-123',
  firstName: 'Demo',
  lastName: 'User',
  email: 'demo@example.com',
  fullName: 'Demo User',
  role: 'TPRM Analyst',
  department: 'Risk Management',
  phone: '+1 (555) 123-4567',
  joinedAt: '2023-01-15'
};