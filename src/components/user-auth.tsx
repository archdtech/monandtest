"use client";

import { useUser, SignInButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function UserAuth() {
  const { user } = useUser();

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
          <span className="text-sm text-gray-600">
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