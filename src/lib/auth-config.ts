export const isDemoMode = process.env.NODE_ENV === 'development' && 
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export const isClerkConfigured = () => {
  return !!(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && 
    process.env.CLERK_SECRET_KEY
  );
};

export const getAuthMode = () => {
  if (isDemoMode) return 'demo';
  if (isClerkConfigured()) return 'clerk';
  return 'none';
};