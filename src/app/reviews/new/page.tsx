"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle, Clock, FileText, Eye, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface Vendor {
  id: string;
  name: string;
  declaredTier: string;
  documents: Array<{
    id: string;
    type: string;
    effectiveDate: string;
    expiryDate: string;
    confidence: number;
  }>;
  _count: {
    reviews: number;
    exceptions: number;
  };
}

export default function NewReviewPage() {
  const router = useRouter();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [reviewType, setReviewType] = useState<string>("ONGOING");
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await fetch("/api/vendors");
      if (response.ok) {
        const data = await response.json();
        setVendors(data.vendors);
      }
    } catch (error) {
      console.error("Failed to fetch vendors:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluate = async () => {
    if (!selectedVendor || !reviewType) return;

    setEvaluating(true);
    try {
      const response = await fetch("/api/reviews/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorId: selectedVendor,
          reviewType,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setResults(data);
      } else {
        console.error("Evaluation failed");
      }
    } catch (error) {
      console.error("Failed to evaluate:", error);
    } finally {
      setEvaluating(false);
    }
  };

  const selectedVendorData = vendors.find(v => v.id === selectedVendor);

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading vendors...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">New Review</h1>
          <p className="text-gray-600">Start a compliance evaluation for a vendor</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Review Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Review Configuration</CardTitle>
            <CardDescription>Select vendor and review type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="vendor">Vendor</Label>
              <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((vendor) => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      <div className="flex items-center space-x-2">
                        <span>{vendor.name}</span>
                        <Badge variant="outline">{vendor.declaredTier}</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="reviewType">Review Type</Label>
              <Select value={reviewType} onValueChange={setReviewType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ONBOARDING">Onboarding</SelectItem>
                  <SelectItem value="ONGOING">Ongoing</SelectItem>
                  <SelectItem value="TERMINATION">Termination</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={handleEvaluate} 
              disabled={!selectedVendor || evaluating}
              className="w-full"
            >
              {evaluating ? "Evaluating..." : "Start Evaluation"}
            </Button>
          </CardContent>
        </Card>

        {/* Vendor Information */}
        {selectedVendorData && (
          <Card>
            <CardHeader>
              <CardTitle>Vendor Information</CardTitle>
              <CardDescription>Current vendor status and documents</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Vendor</Label>
                <p className="text-lg font-semibold">{selectedVendorData.name}</p>
                <Badge variant="outline">{selectedVendorData.declaredTier}</Badge>
              </div>

              <div>
                <Label className="text-sm font-medium">Documents</Label>
                <div className="space-y-2 mt-2">
                  {selectedVendorData.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">{doc.type}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Confidence: {Math.round(doc.confidence * 100)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Previous Reviews</Label>
                  <p className="text-2xl font-bold">{selectedVendorData._count.reviews}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Open Exceptions</Label>
                  <p className="text-2xl font-bold text-orange-600">
                    {selectedVendorData._count.exceptions}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Evaluation Results */}
      {results && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>Evaluation Results</span>
              {results.hardStops > 0 ? (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              ) : (
                <CheckCircle className="h-5 w-5 text-green-600" />
              )}
            </CardTitle>
            <CardDescription>
              Review completed with score {results.score}/100
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 border rounded">
                <div className="text-2xl font-bold text-blue-600">{results.score}</div>
                <p className="text-sm text-gray-600">Overall Score</p>
              </div>
              <div className="text-center p-4 border rounded">
                <div className="text-2xl font-bold text-green-600">{results.passedRules}</div>
                <p className="text-sm text-gray-600">Passed Rules</p>
              </div>
              <div className="text-center p-4 border rounded">
                <div className="text-2xl font-bold text-red-600">{results.failedRules}</div>
                <p className="text-sm text-gray-600">Failed Rules</p>
              </div>
              <div className="text-center p-4 border rounded">
                <div className="text-2xl font-bold text-orange-600">{results.hardStops}</div>
                <p className="text-sm text-gray-600">Hard Stops</p>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Rule Results</Label>
              <div className="space-y-2 mt-2">
                {results.results.map((result: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <Badge variant={result.outcome === "PASS" ? "secondary" : "destructive"}>
                        {result.outcome}
                      </Badge>
                      <Badge variant="outline">{result.severity}</Badge>
                      <div>
                        <p className="font-medium">{result.ruleId}</p>
                        <p className="text-sm text-gray-600">{result.details}</p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      Weight: {result.weight}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex space-x-2">
              <Button asChild>
                <Link href="/workbench">Review Exceptions</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard">Back to Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}