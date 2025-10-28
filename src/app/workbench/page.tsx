"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, CheckCircle, Clock, FileText, Eye, MessageSquare, User } from "lucide-react";

interface Exception {
  id: string;
  ruleResultId: string;
  severity: "P1" | "P2" | "P3";
  dueDate: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "WAIVED" | "ESCALATED";
  notes: string;
  createdAt: string;
  vendor: {
    id: string;
    name: string;
    declaredTier: string;
  };
  ruleResult: {
    ruleId: string;
    details: string;
    outcome: string;
  };
  review: {
    id: string;
    type: string;
    reviewDate: string;
  };
  owner?: {
    name: string;
    email: string;
  };
}

export default function AnalystWorkbench() {
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [selectedException, setSelectedException] = useState<Exception | null>(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExceptions();
  }, []);

  const fetchExceptions = async () => {
    try {
      const response = await fetch("/api/exceptions");
      if (response.ok) {
        const data = await response.json();
        setExceptions(data.exceptions);
      }
    } catch (error) {
      console.error("Failed to fetch exceptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExceptionUpdate = async () => {
    if (!selectedException) return;

    try {
      // TODO: Implement actual exception update API call
      const response = await fetch(`/api/exceptions/${selectedException.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          notes,
        }),
      });

      if (response.ok) {
        await fetchExceptions();
        setSelectedException(null);
        setNotes("");
        setStatus("");
      }
    } catch (error) {
      console.error("Failed to update exception:", error);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "P1": return "destructive";
      case "P2": return "default";
      case "P3": return "secondary";
      default: return "secondary";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN": return "destructive";
      case "IN_PROGRESS": return "default";
      case "RESOLVED": return "secondary";
      case "WAIVED": return "outline";
      case "ESCALATED": return "destructive";
      default: return "secondary";
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const filteredExceptions = {
    open: exceptions.filter(e => e.status === "OPEN"),
    inProgress: exceptions.filter(e => e.status === "IN_PROGRESS"),
    resolved: exceptions.filter(e => e.status === "RESOLVED"),
    all: exceptions,
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading exceptions...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Analyst Workbench</h1>
          <p className="text-gray-600">Review and manage compliance exceptions</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-600">
            <span className="font-medium">{exceptions.filter(e => e.status === "OPEN").length}</span> open exceptions
          </div>
          <Button variant="outline" onClick={fetchExceptions}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Exceptions</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {filteredExceptions.open.length}
            </div>
            <p className="text-xs text-gray-600">Require immediate attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {filteredExceptions.inProgress.length}
            </div>
            <p className="text-xs text-gray-600">Being addressed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {exceptions.filter(e => getDaysUntilDue(e.dueDate) < 0).length}
            </div>
            <p className="text-xs text-gray-600">Past due date</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved Today</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {filteredExceptions.resolved.filter(e => 
                new Date((e as any).resolvedAt || (e as any).updatedAt || new Date()).toDateString() === new Date().toDateString()
              ).length}
            </div>
            <p className="text-xs text-gray-600">Completed today</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exception List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Exception Queue</CardTitle>
              <CardDescription>Click on an exception to review and take action</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="open" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="open">Open ({filteredExceptions.open.length})</TabsTrigger>
                  <TabsTrigger value="inProgress">In Progress ({filteredExceptions.inProgress.length})</TabsTrigger>
                  <TabsTrigger value="resolved">Resolved ({filteredExceptions.resolved.length})</TabsTrigger>
                  <TabsTrigger value="all">All ({exceptions.length})</TabsTrigger>
                </TabsList>

                {Object.entries(filteredExceptions).map(([key, keyExceptions]) => (
                  <TabsContent key={key} value={key} className="space-y-3">
                    {keyExceptions.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        No exceptions in this category
                      </div>
                    ) : (
                      keyExceptions.map((exception) => (
                        <div
                          key={exception.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors hover:bg-gray-50 ${
                            selectedException?.id === exception.id ? "border-blue-500 bg-blue-50" : ""
                          }`}
                          onClick={() => {
                            setSelectedException(exception);
                            setNotes(exception.notes || "");
                            setStatus(exception.status);
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <Badge variant={getSeverityColor(exception.severity)}>
                                  {exception.severity}
                                </Badge>
                                <Badge variant={getStatusColor(exception.status)}>
                                  {exception.status.replace("_", " ")}
                                </Badge>
                                <Badge variant="outline">
                                  {exception.vendor.declaredTier}
                                </Badge>
                              </div>
                              <h4 className="font-medium mb-1">{exception.vendor.name}</h4>
                              <p className="text-sm text-gray-600 mb-2">
                                {exception.ruleResult.details}
                              </p>
                              <div className="flex items-center space-x-4 text-xs text-gray-500">
                                <span>Rule: {exception.ruleResult.ruleId}</span>
                                <span>Due: {new Date(exception.dueDate).toLocaleDateString()}</span>
                                <span className={
                                  getDaysUntilDue(exception.dueDate) < 0 ? "text-red-600 font-medium" : ""
                                }>
                                  {getDaysUntilDue(exception.dueDate) < 0 
                                    ? `${Math.abs(getDaysUntilDue(exception.dueDate))} days overdue`
                                    : `${getDaysUntilDue(exception.dueDate)} days remaining`
                                  }
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 ml-4">
                              {exception.owner && (
                                <div className="flex items-center space-x-1 text-xs text-gray-500">
                                  <User className="h-3 w-3" />
                                  <span>{exception.owner.name}</span>
                                </div>
                              )}
                              <Button size="sm" variant="outline">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Exception Details */}
        <div className="lg:col-span-1">
          {selectedException ? (
            <Card>
              <CardHeader>
                <CardTitle>Exception Details</CardTitle>
                <CardDescription>Review and update exception status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Vendor</Label>
                  <p className="text-sm">{selectedException.vendor.name}</p>
                  <Badge variant="outline" className="mt-1">
                    {selectedException.vendor.declaredTier}
                  </Badge>
                </div>

                <div>
                  <Label className="text-sm font-medium">Rule</Label>
                  <p className="text-sm font-mono">{selectedException.ruleResult.ruleId}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedException.ruleResult.details}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Review Type</Label>
                  <p className="text-sm">{selectedException.review.type}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(selectedException.review.reviewDate).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Due Date</Label>
                  <p className={`text-sm ${
                    getDaysUntilDue(selectedException.dueDate) < 0 ? "text-red-600 font-medium" : ""
                  }`}>
                    {new Date(selectedException.dueDate).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    {getDaysUntilDue(selectedException.dueDate) < 0 
                      ? `${Math.abs(getDaysUntilDue(selectedException.dueDate))} days overdue`
                      : `${getDaysUntilDue(selectedException.dueDate)} days remaining`
                    }
                  </p>
                </div>

                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">Open</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="RESOLVED">Resolved</SelectItem>
                      <SelectItem value="WAIVED">Waived</SelectItem>
                      <SelectItem value="ESCALATED">Escalated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Add notes about this exception..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="flex space-x-2">
                  <Button onClick={handleExceptionUpdate} className="flex-1">
                    Update Exception
                  </Button>
                  <Button variant="outline" asChild>
                    {/* TODO: Implement vendor detail page link */}
                    <a href={`/vendors/${selectedException.vendor.id}`}>
                      <FileText className="h-4 w-4 mr-2" />
                      View Vendor
                    </a>
                  </Button>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <MessageSquare className="h-3 w-3" />
                    <span>Created {new Date(selectedException.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <div className="text-6xl mb-4">📋</div>
                <h3 className="text-lg font-semibold mb-2">Select an Exception</h3>
                <p className="text-gray-600 text-sm">
                  Choose an exception from the list to view details and take action
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}