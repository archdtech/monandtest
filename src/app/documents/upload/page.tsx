"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { isDemoMode } from "@/lib/auth-config";

export default function DocumentUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");
  const [formData, setFormData] = useState({
    vendorId: "",
    documentType: "",
    effectiveDate: "",
    expiryDate: "",
    issuer: "",
    coverageAmount: "",
    notes: ""
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadStatus("idle");

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("file", file);
      formDataToSend.append("vendorId", formData.vendorId);
      formDataToSend.append("documentType", formData.documentType);
      formDataToSend.append("effectiveDate", formData.effectiveDate);
      formDataToSend.append("expiryDate", formData.expiryDate);
      formDataToSend.append("issuer", formData.issuer);
      formDataToSend.append("coverageAmount", formData.coverageAmount);
      formDataToSend.append("notes", formData.notes);

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formDataToSend,
      });

      if (response.ok) {
        setUploadStatus("success");
        // Reset form
        setFile(null);
        setFormData({
          vendorId: "",
          documentType: "",
          effectiveDate: "",
          expiryDate: "",
          issuer: "",
          coverageAmount: "",
          notes: ""
        });
      } else {
        setUploadStatus("error");
      }
    } catch (error) {
      setUploadStatus("error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="container mx-auto p-6 max-w-2xl">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Upload Document</h1>
              <p className="text-gray-600">Add new documents for vendor compliance monitoring</p>
              {isDemoMode && (
                <Badge variant="outline" className="mt-2 text-blue-600 border-blue-200">
                  Demo Mode - Upload is simulated
                </Badge>
              )}
            </div>
            <Button variant="outline" asChild>
              <Link href="/dashboard">Back to Dashboard</Link>
            </Button>
          </div>
        </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Information</CardTitle>
          <CardDescription>
            Upload and classify vendor documents for automated compliance checking
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* File Upload */}
            <div className="space-y-2">
              <Label htmlFor="file">Document File</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  id="file"
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                  className="hidden"
                />
                <label htmlFor="file" className="cursor-pointer">
                  {file ? (
                    <div className="flex items-center justify-center space-x-2">
                      <FileText className="h-8 w-8 text-blue-600" />
                      <span className="text-sm font-medium">{file.name}</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 text-gray-400 mx-auto" />
                      <p className="text-sm text-gray-600">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX (MAX. 10MB)
                      </p>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Vendor Selection */}
            <div className="space-y-2">
              <Label htmlFor="vendorId">Vendor</Label>
              <Select value={formData.vendorId} onValueChange={(value) => setFormData(prev => ({ ...prev, vendorId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {/* TODO: Fetch vendors dynamically from API */}
                  <SelectItem value="vendor1">Acme Corporation</SelectItem>
                  <SelectItem value="vendor2">Tech Solutions Inc</SelectItem>
                  <SelectItem value="vendor3">Global Services LLC</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Document Type */}
            <div className="space-y-2">
              <Label htmlFor="documentType">Document Type</Label>
              <Select value={formData.documentType} onValueChange={(value) => setFormData(prev => ({ ...prev, documentType: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SOC2">SOC 2 Report</SelectItem>
                  <SelectItem value="ISO27001">ISO 27001 Certificate</SelectItem>
                  <SelectItem value="PCI">PCI DSS Certificate</SelectItem>
                  <SelectItem value="COI">Certificate of Insurance</SelectItem>
                  <SelectItem value="CONTRACT">Contract</SelectItem>
                  <SelectItem value="POLICY">Policy Document</SelectItem>
                  <SelectItem value="DD_WORKSHEET">Due Diligence Worksheet</SelectItem>
                  <SelectItem value="TERMINATION_PACK">Termination Pack</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="effectiveDate">Effective Date</Label>
                <Input
                  id="effectiveDate"
                  type="date"
                  value={formData.effectiveDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, effectiveDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={formData.expiryDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, expiryDate: e.target.value }))}
                />
              </div>
            </div>

            {/* Issuer and Coverage */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issuer">Issuer</Label>
                <Input
                  id="issuer"
                  placeholder="e.g., AICPA, insurance company"
                  value={formData.issuer}
                  onChange={(e) => setFormData(prev => ({ ...prev, issuer: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="coverageAmount">Coverage Amount</Label>
                <Input
                  id="coverageAmount"
                  placeholder="e.g., $10,000,000"
                  value={formData.coverageAmount}
                  onChange={(e) => setFormData(prev => ({ ...prev, coverageAmount: e.target.value }))}
                />
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes about this document..."
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
              />
            </div>

            {/* Upload Status */}
            {uploadStatus !== "idle" && (
              <div className={`p-4 rounded-lg flex items-center space-x-2 ${
                uploadStatus === "success" 
                  ? "bg-green-50 text-green-800 border border-green-200" 
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}>
                {uploadStatus === "success" ? (
                  <CheckCircle className="h-5 w-5" />
                ) : (
                  <AlertCircle className="h-5 w-5" />
                )}
                <span>
                  {uploadStatus === "success" 
                    ? "Document uploaded successfully and is being processed." 
                    : "Failed to upload document. Please try again."}
                </span>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" type="button" asChild>
                <Link href="/dashboard">Cancel</Link>
              </Button>
              <Button 
                type="submit" 
                disabled={!file || uploading || !formData.vendorId || !formData.documentType}
              >
                {uploading ? "Uploading..." : "Upload Document"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Document Type Information */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Document Type Guidelines</CardTitle>
          <CardDescription>
            Understanding document classifications for compliance monitoring
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-start space-x-2">
                <Badge variant="outline">SOC2</Badge>
                <div>
                  <p className="font-medium text-sm">SOC 2 Reports</p>
                  <p className="text-xs text-gray-600">Security, availability, processing, confidentiality, privacy reports</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <Badge variant="outline">COI</Badge>
                <div>
                  <p className="font-medium text-sm">Certificates of Insurance</p>
                  <p className="text-xs text-gray-600">General liability, professional liability, cyber insurance</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <Badge variant="outline">CONTRACT</Badge>
                <div>
                  <p className="font-medium text-sm">Contracts</p>
                  <p className="text-xs text-gray-600">MSA, SOW, addendums, termination notices</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-start space-x-2">
                <Badge variant="outline">ISO27001</Badge>
                <div>
                  <p className="font-medium text-sm">ISO 27001 Certificates</p>
                  <p className="text-xs text-gray-600">Information security management system certifications</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <Badge variant="outline">PCI</Badge>
                <div>
                  <p className="font-medium text-sm">PCI DSS Certificates</p>
                  <p className="text-xs text-gray-600">Payment card industry data security standards</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <Badge variant="outline">POLICY</Badge>
                <div>
                  <p className="font-medium text-sm">Policy Documents</p>
                  <p className="text-xs text-gray-600">Security policies, procedures, guidelines</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </ProtectedRoute>
  );
}