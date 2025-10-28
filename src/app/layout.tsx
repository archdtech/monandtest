import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ClerkProviderWrapper } from "@/components/providers/clerk-provider";
import { UserAuth } from "@/components/user-auth";
import { UserStateProvider } from "@/lib/user-state-integration";
import { isDemoMode, isClerkConfigured, getAuthEnvironment } from "@/lib/auth-config";
import { logConfig } from "@/lib/env-config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TPRM Q&A Monitoring & Testing",
  description: "Production-grade Monitoring & Testing engine for Third-Party Risk Management",
  keywords: ["TPRM", "Risk Management", "Compliance", "Document QA", "Vendor Management"],
  authors: [{ name: "TPRM Team" }],
};

// Auth status component for debugging
function AuthStatus() {
  const authEnv = getAuthEnvironment();
  
  if (process.env.NODE_ENV === 'development') {
    return (
      <div className="text-xs text-gray-500 mr-4">
        Mode: {authEnv.mode} | Env: {authEnv.environment}
      </div>
    );
  }
  return null;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Log configuration in development
  if (typeof window === 'undefined') {
    logConfig();
  }

  const authEnv = getAuthEnvironment();
  const isDemo = isDemoMode();
  const hasClerk = isClerkConfigured();

  // Demo mode layout
  if (isDemo || !hasClerk) {
    return (
      <html lang="en" suppressHydrationWarning>
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        >
          <UserStateProvider>
            <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-14 items-center">
                <div className="mr-4 flex">
                  <a className="mr-6 flex items-center space-x-2" href="/">
                    <span className="font-bold">TPRM Monitor</span>
                  </a>
                </div>
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                  <div className="w-full flex-1 md:w-auto md:flex-none">
                    <div className="flex items-center space-x-4">
                      <AuthStatus />
                      <nav className="flex items-center space-x-6 text-sm font-medium">
                        <a href="/dashboard" className="hover:text-gray-900">Dashboard</a>
                        <a href="/vendors" className="hover:text-gray-900">Vendors</a>
                        <a href="/documents/upload" className="hover:text-gray-900">Documents</a>
                        <a href="/workbench" className="hover:text-gray-900">Workbench</a>
                        <a href="/workflows" className="hover:text-gray-900">Workflows</a>
                        <a href="/analytics" className="hover:text-gray-900">Analytics</a>
                        <a href="/reports" className="hover:text-gray-900">Reports</a>
                        <a href="/profile" className="hover:text-gray-900">Profile</a>
                        <a href="/settings" className="hover:text-gray-900">Settings</a>
                        {process.env.NODE_ENV === 'development' && (
                          <a href="/auth-status" className="hover:text-gray-900 text-purple-600">Auth Status</a>
                        )}
                      </nav>
                      <div className="flex items-center space-x-2">
                        <span className="px-3 py-1 text-sm font-medium text-green-600 bg-green-100 rounded">
                          Demo Mode
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </header>
            {children}
            <Toaster />
          </UserStateProvider>
        </body>
      </html>
    );
  }

  // Production mode with Clerk authentication
  return (
    <ClerkProviderWrapper>
      <UserStateProvider>
        <html lang="en" suppressHydrationWarning>
          <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
          >
            <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-14 items-center">
                <div className="mr-4 flex">
                  <a className="mr-6 flex items-center space-x-2" href="/">
                    <span className="font-bold">TPRM Monitor</span>
                  </a>
                </div>
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                  <div className="w-full flex-1 md:w-auto md:flex-none">
                    <div className="flex items-center space-x-4">
                      <AuthStatus />
                      <nav className="flex items-center space-x-6 text-sm font-medium">
                        <a href="/dashboard" className="hover:text-gray-900">Dashboard</a>
                        <a href="/vendors" className="hover:text-gray-900">Vendors</a>
                        <a href="/documents/upload" className="hover:text-gray-900">Documents</a>
                        <a href="/workbench" className="hover:text-gray-900">Workbench</a>
                        <a href="/workflows" className="hover:text-gray-900">Workflows</a>
                        <a href="/analytics" className="hover:text-gray-900">Analytics</a>
                        <a href="/reports" className="hover:text-gray-900">Reports</a>
                        <a href="/profile" className="hover:text-gray-900">Profile</a>
                        <a href="/settings" className="hover:text-gray-900">Settings</a>
                        {process.env.NODE_ENV === 'development' && (
                          <a href="/auth-status" className="hover:text-gray-900 text-purple-600">Auth Status</a>
                        )}
                      </nav>
                      <div className="flex items-center space-x-2">
                        <UserAuth />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </header>
            {children}
            <Toaster />
          </body>
        </html>
      </UserStateProvider>
    </ClerkProviderWrapper>
  );
}