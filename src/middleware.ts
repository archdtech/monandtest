import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { isDemoMode, isClerkConfigured } from './lib/auth-config';

const isPublicRoute = createRouteMatcher([
  '/',
  '/api/webhooks(.*)',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/health(.*)',
  '/api/security/status(.*)',
]);

export default clerkMiddleware((auth, req) => {
  // In demo mode or when Clerk is not configured, allow all requests
  if (isDemoMode || !isClerkConfigured()) {
    return;
  }
  
  // In production with Clerk configured, protect non-public routes
  if (!isPublicRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};