// Enhanced Dashboard - Redirect to the new intelligent dashboard
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/protected-route';

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the enhanced dashboard
    router.replace('/dashboard/enhanced');
  }, [router]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading enhanced dashboard...</p>
        </div>
      </div>
    </ProtectedRoute>
  );
}