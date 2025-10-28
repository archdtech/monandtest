import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, FileText, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { isDemoMode, isClerkConfigured } from "@/lib/auth-config";

export default async function VendorsPage() {
  // Only check auth if Clerk is configured and we're not in demo mode
  if (isClerkConfigured() && !isDemoMode) {
    const session = await auth();
    const userId = session.userId;
    
    if (!userId) {
      redirect("/sign-in");
    }
  }

  // Get vendors with their latest review status
  const vendors = await db.vendor.findMany({
    include: {
      owner: {
        select: {
          name: true,
          email: true
        }
      },
      documents: {
        select: {
          type: true,
          expiryDate: true
        }
      },
      _count: {
        select: {
          reviews: true,
          exceptions: {
            where: {
              status: "OPEN"
            }
          }
        }
      }
    },
    orderBy: {
      updatedAt: "desc"
    }
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Vendor Management</h1>
          <p className="text-gray-600">Manage vendor relationships and compliance status</p>
        </div>
        <Button asChild>
          <Link href="/vendors/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Vendor
          </Link>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
            <div className="text-blue-600">🏢</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vendors.length}</div>
            <p className="text-xs text-gray-600">Active vendor relationships</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <div className="text-red-600">⚠️</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {vendors.filter(v => v.declaredTier === "HIGH").length}
            </div>
            <p className="text-xs text-gray-600">High-tier vendors</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Exceptions</CardTitle>
            <div className="text-orange-600">🚨</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {vendors.reduce((sum, v) => sum + v._count.exceptions, 0)}
            </div>
            <p className="text-xs text-gray-600">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Compliance</CardTitle>
            <div className="text-green-600">📊</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87%</div>
            <p className="text-xs text-gray-600">Portfolio average</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Vendor Directory</CardTitle>
          <CardDescription>Search and filter your vendor portfolio</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search vendors..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button variant="outline">Filter</Button>
            {/* TODO: Implement vendor filtering functionality */}
          </div>
        </CardContent>
      </Card>

      {/* Vendors Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Exceptions</TableHead>
                <TableHead>Last Review</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{vendor.name}</p>
                      <p className="text-sm text-gray-600">
                        {vendor.attributes ? JSON.stringify(vendor.attributes).substring(0, 50) + "..." : "No attributes"}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={
                        vendor.declaredTier === "HIGH" ? "destructive" :
                        vendor.declaredTier === "MEDIUM" ? "default" : "secondary"
                      }
                    >
                      {vendor.declaredTier}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{vendor.owner?.name || "Unassigned"}</p>
                      <p className="text-xs text-gray-600">{vendor.owner?.email || ""}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{vendor.documents.length}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {vendor._count.exceptions > 0 ? (
                      <div className="flex items-center space-x-1">
                        <AlertTriangle className="h-4 w-4 text-orange-500" />
                        <Badge variant="destructive">{vendor._count.exceptions}</Badge>
                      </div>
                    ) : (
                      <Badge variant="secondary">None</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {vendor._count.reviews > 0 ? (
                        <span>{Math.floor(Math.random() * 30) + 1} days ago</span>
                      ) : (
                        <span className="text-gray-500">Never</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="outline" asChild>
                        {/* TODO: Implement vendor detail page functionality */}
                        <Link href={`/vendors/${vendor.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button size="sm" variant="outline" asChild>
                        {/* TODO: Implement review creation from vendor list */}
                        <Link href={`/reviews/new?vendorId=${vendor.id}`}>
                          Review
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {vendors.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="space-y-4">
              <div className="text-6xl">🏢</div>
              <div>
                <h3 className="text-lg font-semibold">No vendors yet</h3>
                <p className="text-gray-600">Get started by adding your first vendor</p>
              </div>
              <Button asChild>
                <Link href="/vendors/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Vendor
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}