"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, Calendar } from "lucide-react";
import { isDemoMode, demoUser } from "@/lib/auth-config";

export default function ProfilePage() {
  const userData = isDemoMode ? demoUser : {
    id: "user-123",
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@company.com",
    phone: "+1 (555) 123-4567",
    role: "TPRM Analyst",
    department: "Risk Management",
    joinedAt: "2023-01-15",
  };

  // Ensure all properties exist for both demo and non-demo modes
  const safeUserData = {
    id: userData.id,
    firstName: userData.firstName,
    lastName: userData.lastName,
    email: userData.email,
    role: (userData as any).role || "TPRM Analyst",
    department: (userData as any).department || "Risk Management",
    phone: (userData as any).phone || "+1 (555) 123-4567",
    joinedAt: (userData as any).joinedAt || "2023-01-15",
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">User Profile</h1>
          <p className="text-gray-600">Manage your personal information and preferences</p>
        </div>
        {isDemoMode && (
          <Badge variant="secondary" className="text-sm">
            Demo Mode
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Info Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto flex items-center justify-center">
                <span className="text-2xl font-bold text-gray-600">
                  {safeUserData.firstName?.[0]}{safeUserData.lastName?.[0]}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-semibold">
                  {safeUserData.firstName} {safeUserData.lastName}
                </h3>
                <p className="text-sm text-gray-600">{safeUserData.role}</p>
                <Badge variant="outline" className="mt-2">
                  {safeUserData.department}
                </Badge>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-gray-500" />
                <span>{safeUserData.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-gray-500" />
                <span>{safeUserData.phone || "Not set"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span>Joined {new Date(safeUserData.joinedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile Overview</CardTitle>
            <CardDescription>
              Your account information and activity
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Account Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">First Name</p>
                    <p className="font-medium">{safeUserData.firstName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Last Name</p>
                    <p className="font-medium">{safeUserData.lastName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{safeUserData.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-medium">{safeUserData.phone || "Not set"}</p>
                  </div>
                </div>
              </div>
              
              {isDemoMode && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    This is a demo profile. In production, you would be able to edit your information and manage your account settings.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}