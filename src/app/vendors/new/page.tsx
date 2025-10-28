"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Building2 } from "lucide-react";
import Link from "next/link";

export default function NewVendorPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    declaredTier: "",
    dataTypes: [] as string[],
    volume: "",
    geos: [] as string[],
    criticality: "",
    description: "",
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMultiSelect = (field: string, value: string) => {
    setFormData(prev => {
      const currentArray = prev[field as keyof typeof prev] as string[];
      if (currentArray.includes(value)) {
        return {
          ...prev,
          [field]: currentArray.filter(item => item !== value)
        };
      } else {
        return {
          ...prev,
          [field]: [...currentArray, value]
        };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const attributes = {
        data_types: formData.dataTypes,
        volume: formData.volume,
        geos: formData.geos,
        criticality: formData.criticality,
        description: formData.description
      };

      const response = await fetch("/api/vendors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          declaredTier: formData.declaredTier,
          attributes,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push("/vendors");
      } else {
        console.error("Failed to create vendor");
      }
    } catch (error) {
      console.error("Failed to create vendor:", error);
    } finally {
      setLoading(false);
    }
  };

  const dataTypeOptions = [
    "PII", "PHI", "Financial", "Email", "Public", "Confidential", "Internal"
  ];

  const geoOptions = [
    "US", "EU", "UK", "Canada", "Australia", "Asia", "Global"
  ];

  const volumeOptions = [
    "Low", "Medium", "High", "Very High"
  ];

  const criticalityOptions = [
    "Low", "Medium", "High", "Critical"
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/vendors">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Vendors
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Add New Vendor</h1>
          <p className="text-gray-600">Register a new vendor in the TPRM system</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building2 className="h-5 w-5" />
                <span>Basic Information</span>
              </CardTitle>
              <CardDescription>Vendor details and risk classification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Vendor Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Enter vendor name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="declaredTier">Risk Tier *</Label>
                <Select value={formData.declaredTier} onValueChange={(value) => handleInputChange("declaredTier", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select risk tier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">High Risk</SelectItem>
                    <SelectItem value="MEDIUM">Medium Risk</SelectItem>
                    <SelectItem value="LOW">Low Risk</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Brief description of vendor services..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Risk Attributes */}
          <Card>
            <CardHeader>
              <CardTitle>Risk Attributes</CardTitle>
              <CardDescription>Vendor risk assessment parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Data Types</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {dataTypeOptions.map((type) => (
                    <Badge
                      key={type}
                      variant={formData.dataTypes.includes(type) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => handleMultiSelect("dataTypes", type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="volume">Data Volume</Label>
                <Select value={formData.volume} onValueChange={(value) => handleInputChange("volume", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select data volume" />
                  </SelectTrigger>
                  <SelectContent>
                    {volumeOptions.map((volume) => (
                      <SelectItem key={volume} value={volume}>
                        {volume}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Geographic Regions</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {geoOptions.map((geo) => (
                    <Badge
                      key={geo}
                      variant={formData.geos.includes(geo) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => handleMultiSelect("geos", geo)}
                    >
                      {geo}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="criticality">Criticality</Label>
                <Select value={formData.criticality} onValueChange={(value) => handleInputChange("criticality", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select criticality" />
                  </SelectTrigger>
                  <SelectContent>
                    {criticalityOptions.map((criticality) => (
                      <SelectItem key={criticality} value={criticality}>
                        {criticality}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Vendor Summary</CardTitle>
            <CardDescription>Review the vendor information before creating</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label className="text-sm font-medium">Name</Label>
                <p className="text-lg font-semibold">{formData.name || "Not specified"}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Risk Tier</Label>
                <p className="text-lg">
                  {formData.declaredTier && (
                    <Badge variant={
                      formData.declaredTier === "HIGH" ? "destructive" :
                      formData.declaredTier === "MEDIUM" ? "default" : "secondary"
                    }>
                      {formData.declaredTier}
                    </Badge>
                  )}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Data Types</Label>
                <p className="text-sm">{formData.dataTypes.length > 0 ? formData.dataTypes.join(", ") : "None"}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Regions</Label>
                <p className="text-sm">{formData.geos.length > 0 ? formData.geos.join(", ") : "None"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end space-x-4">
          <Button variant="outline" type="button" asChild>
            <Link href="/vendors">Cancel</Link>
          </Button>
          <Button type="submit" disabled={loading || !formData.name || !formData.declaredTier}>
            <Save className="h-4 w-4 mr-2" />
            {loading ? "Creating..." : "Create Vendor"}
          </Button>
        </div>
      </form>
    </div>
  );
}