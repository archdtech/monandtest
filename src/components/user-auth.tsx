"use client";

import { useUser, SignInButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isDemoMode, demoUser } from "@/lib/auth-config";
import { useEffect, useState } from "react";

export function UserAuth() {
  const { user, isLoaded } = useUser();
  const [authMode, setAuthMode] = useState<'demo' | 'clerk' | 'unknown'>('unknown');

  useEffect(() => {
    setAuthMode(isDemoMode() ? 'demo' : 'clerk');
  }, []);

  // Show loading state while determining auth mode
  if (authMode === 'unknown' || !isLoaded) {
    return (
      <div className="flex items-center space-x-2">
        <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
        <div className="w-16 h-4 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  // Demo mode user interface
  if (authMode === 'demo') {
    return (
      <div className="flex items-center space-x-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage src="/avatars/demo.png" alt={demoUser.fullName} />
                <AvatarFallback>
                  {demoUser.firstName[0]}{demoUser.lastName[0]}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <div className="flex items-center justify-start gap-2 p-2">
              <div className="flex flex-col space-y-1 leading-none">
                <p className="font-medium">{demoUser.fullName}</p>
                <p className="w-[200px] truncate text-sm text-muted-foreground">
                  {demoUser.email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {demoUser.role} • {demoUser.department}
                </p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href="/profile" className="cursor-pointer">
                Profile
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="/settings" className="cursor-pointer">
                Settings
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="text-xs text-muted-foreground">
              Demo Mode - Sign out disabled
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  // Clerk authentication interface
  return (
    <div className="flex items-center space-x-4">
      <SignedOut>
        <Button variant="ghost" asChild>
          <SignInButton mode="modal">
            <span className="text-sm font-medium">Sign In</span>
          </SignInButton>
        </Button>
        <Button asChild>
          <SignInButton mode="modal" fallbackRedirectUrl="/dashboard">
            <span className="text-sm font-medium">Get Started</span>
          </SignInButton>
        </Button>
      </SignedOut>
      <SignedIn>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600 hidden sm:block">
            {user?.firstName || user?.emailAddresses[0]?.emailAddress}
          </span>
          <UserButton 
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: "w-8 h-8"
              }
            }}
          />
        </div>
      </SignedIn>
    </div>
  );
}