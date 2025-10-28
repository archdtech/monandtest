import { authMiddleware } from "@clerk/nextjs";
import { NextResponse } from "next/server";
import { isClerkConfigured } from "@/lib/auth-config";

// Only apply Clerk middleware if Clerk is configured
export default authMiddleware({
  publicRoutes: [
    "/",
    "/sign-in(.*)",
    "/sign-up(.*)",
    "/api/webhooks(.*)",
    "/api/health(.*)",
    "/about",
    "/features",
    // Marketing pages
    "/(marketing)(.*)",
  ],
  afterAuth: (auth, req) => {
    // Handle authenticated routes
    if (!auth.userId && !isPublicRoute(req.nextUrl.pathname)) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", req.url);
      return NextResponse.redirect(signInUrl);
    }

    return NextResponse.next();
  },
});

function isPublicRoute(pathname: string): boolean {
  const publicRoutes = [
    "/",
    "/sign-in",
    "/sign-up",
    "/api/webhooks",
    "/api/health",
    "/about",
    "/features",
  ];

  // Check if path starts with any public route
  return publicRoutes.some(route => 
    pathname === route || pathname.startsWith(route)
  );
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};