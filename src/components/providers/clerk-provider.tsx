'use client';

import { ClerkProvider } from '@clerk/nextjs';
import { ReactNode, useEffect } from 'react';
import { isClerkConfigured, getAuthEnvironment } from '@/lib/auth-config';

interface ClerkProviderWrapperProps {
  children: ReactNode;
}

export function ClerkProviderWrapper({ children }: ClerkProviderWrapperProps) {
  const authEnv = getAuthEnvironment();
  
  // Only render ClerkProvider if Clerk is properly configured
  if (!authEnv.clerkAvailable) {
    console.warn('Clerk is not configured. Running in demo mode.');
    return <>{children}</>;
  }

  return (
    <ClerkProvider 
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      appearance={{
        layout: {
          socialButtonsVariant: "iconButton",
          logoImageUrl: "/logo.svg",
        },
        variables: {
          colorPrimary: "#0f172a",
          colorBackground: "#ffffff",
          colorInputBackground: "#f8fafc",
          colorInputText: "#1e293b",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}