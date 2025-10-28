"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  ArrowLeft, 
  Building2, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Eye,
  Download,
  Calendar,
  MapPin,
  Database
} from "lucide-react";
import Link from "next/link";

interface Vendor {
  id: string;
  name: string;
  declaredTier: string;
  attributes: {
    data_types?: string[];
    volume?: string;
    geos?: string[];
    criticality?: string;
    description?: string;
  };
  owner?: {
    name: string;
    email: string;
  };
  documents: Array<{
    id: string;
    type: string;
    effectiveDate: string;
    expiryDate: string;
    confidence: number;
    issuer?: string;
  }>;
  _count: {
    reviews: number;
    exceptions: number;
  };
}

export default function VendorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      fetchVendor(params.id as string);
    }
  }, [params.id]);

  const fetchVendor = async (vendorId: string) => {
    try {
      // In a real app, this would be an API call
      // For demo, we'll use mock data
      const mockVendor: Vendor = {
        id: vendorId,
        name: "Acme Corporation",
        declaredTier: "HIGH",
        attributes: {
          data_types: ["PII", "PHI", "Financial"],
          volume: "High",
          geos: ["US", "EU", "UK"],
          criticality: "Critical",
          description: "Cloud infrastructure and data processing services"
        },
        owner: {
          name: "John Analyst",
          email: "john@company.com"
        },
        documents: [
          {
            id: "doc-1",
            type: "COI",
            effectiveDate: "2024-01-01",
            expiryDate: "2025-01-01",
            confidence: 0.95,
            issuer: "Global Insurance Co"
          },
          {
            id: "doc-2",
            type: "SOC2",
            effectiveDate: "2023-06-01",
            expiryDate: "2024-06-01",
            confidence: 0.88,
            issuer: "Acme Corp"
          },
          {
            id: "doc-3",
            type: "CONTRACT",
            effectiveDate: "2023-01-01",
            expiryDate: "2026-01-01",
            confidence: 0.92,
            issuer: "Acme Corp"
          }
        ],
        _count: {
          reviews: 3,
          exceptions: 2
        }
      };
      
      setVendor(mockVendor);
    } catch (error) {
      console.error("Failed to fetch vendor:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading vendor details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Vendor not found</h2>
          <Button asChild>
            <Link href="/vendors">Back to Vendors</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isExpired = (date: string) => {
    return new Date(date) < new Date();
  };

  const getDaysUntilExpiry = (date: string) => {
    const expiry = new Date(date);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/vendors">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Vendors
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{vendor.name}</h1>
            <p className="text-gray-600">Vendor details and compliance status</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge 
            variant={
              vendor.declaredTier === "HIGH" ? "destructive" :
              vendor.declaredTier === "MEDIUM" ? "default" : "secondary"
            }
            className="text-sm"
          >
            {vendor.declaredTier} Risk
          </Badge>
          <Button asChild>
            <Link href={`/reviews/new?vendorId=${vendor.id}`}>
              New Review
            </Link>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Documents</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vendor.documents.length}</div>
            <p className="text-xs text-gray-600">Total documents</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vendor._count.reviews}</div>
            <p className="text-xs text-gray-600">Completed reviews</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Exceptions</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{vendor._count.exceptions}</div>
            <p className="text-xs text-gray-600">Open exceptions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Owner</CardTitle>
            <Building2 className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">{vendor.owner?.name || "Unassigned"}</div>
            <p className="text-xs text-gray-600">{vendor.owner?.email || ""}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="risk">Risk Profile</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Vendor Information</CardTitle>
                <CardDescription>Basic vendor details and classification</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Description</h4>
                  <p className="text-sm text-gray-600">
                    {vendor.attributes.description || "No description available"}
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Risk Assessment</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Tier:</span>
                      <Badge variant="outline" className="ml-2">
                        {vendor.declaredTier}
                      </Badge>
                    </div>
                    <div>
                      <span className="text-gray-600">Volume:</span>
                      <span className="ml-2 font-medium">{vendor.attributes.volume}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Criticality:</span>
                      <span className="ml-2 font-medium">{vendor.attributes.criticality}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Data Types:</span>
                      <span className="ml-2">{vendor.attributes.data_types?.length || 0}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Geographic Coverage</CardTitle>
                <CardDescription>Regions where vendor operates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {vendor.attributes.geos?.map((geo) => (
                    <Badge key={geo} variant="outline" className="flex items-center space-x-1">
                      <MapPin className="h-3 w-3" />
                      <span>{geo}</span>
                    </Badge>
                  )) || <span className="text-gray-500">No regions specified</span>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Document Repository</CardTitle>
              <CardDescription>All uploaded documents for this vendor</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document Type</TableHead>
                    <TableHead>Issuer</TableHead>
                    <TableHead>Effective Date</TableHead>
                    <TableHead>Expiry Date</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendor.documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <FileText className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">{doc.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>{doc.issuer || "Unknown"}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3 text-gray-500" />
                          <span>{new Date(doc.effectiveDate).toLocaleDateString()}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3 text-gray-500" />
                          <span className={isExpired(doc.expiryDate) ? "text-red-600 font-medium" : ""}>
                            {new Date(doc.expiryDate).toLocaleDateString()}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="w-12 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${doc.confidence * 100}%` }}
                            ></div>
                          </div>
                          <span className="text-sm">{Math.round(doc.confidence * 100)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isExpired(doc.expiryDate) ? "destructive" : "secondary"}>
                          {isExpired(doc.expiryDate) ? "Expired" : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="risk" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Data Processing</CardTitle>
                <CardDescription>Types of data handled by this vendor</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {vendor.attributes.data_types?.map((dataType) => (
                    <Badge key={dataType} variant="outline" className="flex items-center space-x-1">
                      <Database className="h-3 w-3" />
                      <span>{dataType}</span>
                    </Badge>
                  )) || <span className="text-gray-500">No data types specified</span>}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Risk Metrics</CardTitle>
                <CardDescription>Current risk assessment metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Compliance Score</span>
                  <Badge variant="outline">85/100</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Last Review</span>
                  <span className="text-sm">15 days ago</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Next Review Due</span>
                  <span className="text-sm text-orange-600">In 15 days</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Risk Trend</span>
                  <Badge variant="default">Stable</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Recent reviews, exceptions, and document updates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 p-3 border rounded">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Review completed</p>
                    <p className="text-xs text-gray-600">Ongoing review completed with score 72/100</p>
                  </div>
                  <span className="text-xs text-gray-500">2 days ago</span>
                </div>
                
                <div className="flex items-center space-x-3 p-3 border rounded">
                  <FileText className="h-4 w-4 text-green-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Document uploaded</p>
                    <p className="text-xs text-gray-600">New COI document added</p>
                  </div>
                  <span className="text-xs text-gray-500">5 days ago</span>
                </div>
                
                <div className="flex items-center space-x-3 p-3 border rounded">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Exception created</p>
                    <p className="text-xs text-gray-600">COI coverage insufficient for High tier</p>
                  </div>
                  <span className="text-xs text-gray-500">7 days ago</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}