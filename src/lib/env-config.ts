// Environment configuration validation and helpers

interface EnvConfig {
  auth: {
    clerkPublishableKey: string;
    clerkSecretKey: string;
    clerkWebhookSecret: string;
    mode: 'demo' | 'production';
  };
  app: {
    url: string;
    name: string;
    environment: 'development' | 'production' | 'test';
  };
  database: {
    url: string;
  };
  features: {
    analytics: boolean;
    workflows: boolean;
    realTime: boolean;
  };
}

export function validateEnvConfig(): EnvConfig & { 
  isValid: boolean; 
  errors: string[]; 
  warnings: string[] 
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Auth configuration
  const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
  const clerkSecretKey = process.env.CLERK_SECRET_KEY || '';
  const clerkWebhookSecret = process.env.CLERK_WEBHOOK_SECRET || '';

  // Check if Clerk keys are valid
  const hasValidClerk = !!(
    clerkPublishableKey && 
    clerkSecretKey &&
    !clerkPublishableKey.includes('...') &&
    !clerkPublishableKey.includes('your_') &&
    !clerkSecretKey.includes('...') &&
    !clerkSecretKey.includes('your_')
  );

  if (!hasValidClerk) {
    warnings.push('Clerk authentication is not configured. Running in demo mode.');
  }

  // App configuration
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const nodeEnv = process.env.NODE_ENV || 'development';

  // Database configuration
  const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';

  // Feature flags
  const analytics = process.env.ENABLE_ANALYTICS !== 'false';
  const workflows = process.env.ENABLE_WORKFLOWS !== 'false';
  const realTime = process.env.ENABLE_REAL_TIME !== 'false';

  const config: EnvConfig = {
    auth: {
      clerkPublishableKey,
      clerkSecretKey,
      clerkWebhookSecret,
      mode: hasValidClerk ? 'production' : 'demo'
    },
    app: {
      url: appUrl,
      name: 'TPRM Monitor',
      environment: nodeEnv as 'development' | 'production' | 'test'
    },
    database: {
      url: databaseUrl
    },
    features: {
      analytics,
      workflows,
      realTime
    }
  };

  return {
    ...config,
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

export function getPublicEnvConfig() {
  const config = validateEnvConfig();
  
  return {
    auth: {
      mode: config.auth.mode,
      hasClerk: config.auth.mode === 'production'
    },
    app: {
      url: config.app.url,
      name: config.app.name,
      environment: config.app.environment
    },
    features: config.features,
    warnings: config.warnings
  };
}

// Development helper to log configuration
export function logConfig() {
  if (process.env.NODE_ENV === 'development') {
    const config = validateEnvConfig();
    
    console.group('🔧 TPRM Configuration');
    console.log('Auth Mode:', config.auth.mode);
    console.log('Environment:', config.app.environment);
    console.log('Features:', config.features);
    
    if (config.warnings.length > 0) {
      console.warn('Warnings:', config.warnings);
    }
    
    if (config.errors.length > 0) {
      console.error('Errors:', config.errors);
    }
    
    console.groupEnd();
  }
}