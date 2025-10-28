"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Play, 
  Save, 
  Upload, 
  Download, 
  CheckCircle, 
  AlertTriangle, 
  FileText,
  Settings,
  TestTube,
  Eye,
  GitBranch,
  Calendar
} from "lucide-react";
import { DSLParser, DSLValidationError, DSLTestResult } from "@/lib/dsl-parser";
import { RulesEngine } from "@/lib/rules-engine";

export default function PolicyConfiguration() {
  const [dslContent, setDslContent] = useState("");
  const [validationErrors, setValidationErrors] = useState<DSLValidationError[]>([]);
  const [testResults, setTestResults] = useState<DSLTestResult[]>([]);
  const [isValid, setIsValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("editor");

  useEffect(() => {
    // Load sample DSL on mount
    const sampleDSL = DSLParser.generateSampleDSL();
    setDslContent(sampleDSL);
    validateDSL(sampleDSL);
  }, []);

  const validateDSL = (content: string) => {
    const { policyPack, errors } = DSLParser.parse(content);
    setValidationErrors(errors);
    setIsValid(errors.filter(e => e.severity === 'error').length === 0);
    return policyPack;
  };

  const handleContentChange = (value: string) => {
    setDslContent(value);
    validateDSL(value);
  };

  const runTests = async () => {
    setIsLoading(true);
    try {
      const policyPack = validateDSL(dslContent);
      if (!isValid) {
        return;
      }

      const rulesEngine = new RulesEngine(policyPack);
      const results = DSLParser.runTests(policyPack, rulesEngine);
      setTestResults(results);
      setActiveTab("tests");
    } catch (error) {
      console.error("Test execution failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePolicy = async () => {
    if (!isValid) {
      return;
    }

    setIsLoading(true);
    try {
      const policyPack = validateDSL(dslContent);
      
      // TODO: Implement actual policy save API call
      const response = await fetch("/api/policy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          policyPack,
          dslContent
        }),
      });

      if (response.ok) {
        // Show success message
        alert("Policy saved successfully!");
      } else {
        alert("Failed to save policy");
      }
    } catch (error) {
      console.error("Save failed:", error);
      alert("Failed to save policy");
    } finally {
      setIsLoading(false);
    }
  };

  const loadPolicy = async () => {
    // TODO: Implement policy loading
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.yaml,.yml';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          handleContentChange(content);
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const downloadPolicy = () => {
    const blob = new Blob([dslContent], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'policy-config.yaml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getErrorColor = (severity: string) => {
    switch (severity) {
      case 'error': return 'destructive';
      case 'warning': return 'default';
      default: return 'secondary';
    }
  };

  const getTestIcon = (passed: boolean) => {
    return passed ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <AlertTriangle className="h-4 w-4 text-red-500" />
    );
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Policy Configuration</h1>
          <p className="text-gray-600">Design and test TPRM compliance policies</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={isValid ? "default" : "destructive"}>
            {isValid ? "Valid" : "Invalid"}
          </Badge>
          <Button variant="outline" onClick={loadPolicy}>
            <Upload className="h-4 w-4 mr-2" />
            Load
          </Button>
          <Button variant="outline" onClick={downloadPolicy}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={savePolicy} disabled={!isValid || isLoading}>
            <Save className="h-4 w-4 mr-2" />
            Save Policy
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="editor" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Editor
          </TabsTrigger>
          <TabsTrigger value="validation" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Validation
          </TabsTrigger>
          <TabsTrigger value="tests" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Tests
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* DSL Editor */}
        <TabsContent value="editor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>DSL Policy Editor</CardTitle>
              <CardDescription>
                Write your TPRM policy using our YAML-based DSL
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label htmlFor="dsl-editor">Policy DSL</Label>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={runTests} disabled={!isValid || isLoading}>
                      <Play className="h-4 w-4 mr-2" />
                      Run Tests
                    </Button>
                  </div>
                </div>
                <Textarea
                  id="dsl-editor"
                  value={dslContent}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder="Enter your policy DSL here..."
                  className="min-h-[500px] font-mono text-sm"
                  spellCheck={false}
                />
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Lines: {dslContent.split('\n').length}</span>
                  <span>Characters: {dslContent.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Validation Results */}
        <TabsContent value="validation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Validation Results</CardTitle>
              <CardDescription>
                Check your policy for syntax and structural errors
              </CardDescription>
            </CardHeader>
            <CardContent>
              {validationErrors.length === 0 ? (
                <div className="text-center py-8 text-green-600">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4" />
                  <p className="font-medium">No validation errors found</p>
                  <p className="text-sm text-gray-600">Your policy is valid and ready to use</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {validationErrors.map((error, index) => (
                    <Alert key={index} variant={getErrorColor(error.severity)}>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle className="text-sm">
                        {error.path}
                      </AlertTitle>
                      <AlertDescription className="text-sm">
                        {error.message}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Test Results */}
        <TabsContent value="tests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Test Results</CardTitle>
              <CardDescription>
                Run embedded tests to verify policy behavior
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-600">
                    {testResults.length} test{testResults.length !== 1 ? 's' : ''} executed
                  </p>
                  <Button onClick={runTests} disabled={!isValid || isLoading}>
                    <Play className="h-4 w-4 mr-2" />
                    Run Tests
                  </Button>
                </div>

                {testResults.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <TestTube className="h-12 w-12 mx-auto mb-4" />
                    <p>No tests executed yet</p>
                    <p className="text-sm">Run tests to see results</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {testResults.map((result, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            {getTestIcon(result.passed)}
                            <span className="font-medium">{result.testName}</span>
                          </div>
                          <Badge variant={result.passed ? "default" : "destructive"}>
                            {result.passed ? "PASSED" : "FAILED"}
                          </Badge>
                        </div>
                        
                        {result.error && (
                          <Alert variant="destructive" className="mt-2">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription className="text-sm">
                              {result.error}
                            </AlertDescription>
                          </Alert>
                        )}
                        
                        {!result.error && (
                          <div className="mt-2 text-sm">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <span className="font-medium">Expected:</span>
                                <pre className="mt-1 text-xs bg-gray-50 p-2 rounded">
                                  {JSON.stringify(result.expected, null, 2)}
                                </pre>
                              </div>
                              <div>
                                <span className="font-medium">Actual:</span>
                                <pre className="mt-1 text-xs bg-gray-50 p-2 rounded">
                                  {JSON.stringify(result.actual, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Policy Settings */}
        <TabsContent value="settings" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Policy Information</CardTitle>
                <CardDescription>
                  Basic policy metadata and versioning
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="policy-id">Policy ID</Label>
                  <Input id="policy-id" placeholder="e.g., corp-default-2025-01" />
                </div>
                <div>
                  <Label htmlFor="policy-version">Version</Label>
                  <Input id="policy-version" placeholder="e.g., 1.0.0" />
                </div>
                <div>
                  <Label htmlFor="policy-owner">Owner</Label>
                  <Input id="policy-owner" placeholder="e.g., risk-team@company.com" />
                </div>
                <div>
                  <Label htmlFor="policy-description">Description</Label>
                  <Textarea id="policy-description" placeholder="Policy description..." />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Default Values</CardTitle>
                <CardDescription>
                  Configure default policy parameters
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="soc-recency">SOC Recency (months)</Label>
                  <Input id="soc-recency" type="number" placeholder="12" />
                </div>
                <div>
                  <Label htmlFor="coi-min-aggregate">COI Minimum Aggregate</Label>
                  <Input id="coi-min-aggregate" placeholder="$5_000_000" />
                </div>
                <div>
                  <Label htmlFor="coi-min-days">COI Minimum Days Remaining</Label>
                  <Input id="coi-min-days" type="number" placeholder="30" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label htmlFor="grace-high">Grace (High)</Label>
                    <Input id="grace-high" type="number" placeholder="0" />
                  </div>
                  <div>
                    <Label htmlFor="grace-medium">Grace (Medium)</Label>
                    <Input id="grace-medium" type="number" placeholder="15" />
                  </div>
                  <div>
                    <Label htmlFor="grace-low">Grace (Low)</Label>
                    <Input id="grace-low" type="number" placeholder="30" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Scoring Configuration</CardTitle>
              <CardDescription>
                Define rule weights and hard stops
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="weight-dates">Dates Weight</Label>
                  <Input id="weight-dates" type="number" placeholder="35" />
                </div>
                <div>
                  <Label htmlFor="weight-amounts">Amounts Weight</Label>
                  <Input id="weight-amounts" type="number" placeholder="25" />
                </div>
                <div>
                  <Label htmlFor="weight-completeness">Completeness Weight</Label>
                  <Input id="weight-completeness" type="number" placeholder="20" />
                </div>
                <div>
                  <Label htmlFor="weight-categorization">Categorization Weight</Label>
                  <Input id="weight-categorization" type="number" placeholder="20" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}