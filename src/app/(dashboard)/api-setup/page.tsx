"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { format } from "date-fns";
import { Copy, Key, Plus, Trash2, CheckCircle2, Plug } from "lucide-react";

export default function ApiSetupPage() {
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const apiKeys = trpc.apiKey.list.useQuery();
  const createKey = trpc.apiKey.create.useMutation({
    onSuccess: (data) => {
      setGeneratedKey(data.key);
      setNewKeyName("");
      apiKeys.refetch();
      toast.success("API key created successfully");
    },
  });
  const revokeKey = trpc.apiKey.revoke.useMutation({
    onSuccess: () => {
      apiKeys.refetch();
      toast.success("API key revoked");
    },
  });

  const dataSources = trpc.dataSource.list.useQuery();
  const apiSource = dataSources.data?.find((ds) => ds.type === "API_SYNC");

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">API Integration</h1>
        <p className="text-sm text-muted-foreground">
          Connect your existing management system for continuous, real-time data sync.
        </p>
      </div>

      {/* Connection status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Plug className="h-4 w-4" />
              Connection Status
            </CardTitle>
            {apiSource ? (
              <Badge className="bg-green-50 text-green-600 border-green-200">Connected</Badge>
            ) : (
              <Badge variant="secondary">Not Connected</Badge>
            )}
          </div>
        </CardHeader>
        {apiSource && (
          <CardContent className="text-sm text-muted-foreground">
            <p>
              Last sync:{" "}
              {apiSource.lastSyncAt
                ? format(new Date(apiSource.lastSyncAt), "MMM d, yyyy h:mm a")
                : "Never"}
            </p>
            <p>
              {apiSource._count.clients} clients, {apiSource._count.policies} policies
            </p>
          </CardContent>
        )}
      </Card>

      {/* API Keys */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API Keys</CardTitle>
          <CardDescription>
            Generate API keys to authenticate requests from your source system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Generate new key */}
          <div className="flex gap-2">
            <Input
              placeholder="Key name (e.g. Production, Staging)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
            />
            <Button
              onClick={() => createKey.mutate({ name: newKeyName })}
              disabled={!newKeyName.trim() || createKey.isPending}
              className="gap-2 shrink-0"
            >
              <Plus className="h-4 w-4" />
              Generate Key
            </Button>
          </div>

          {/* Show generated key (only once) */}
          {generatedKey && (
            <div className="rounded-lg border border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-900 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">
                    API Key Created - Copy it now! This will only be shown once.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-white dark:bg-black/20 px-3 py-2 text-xs font-mono break-all">
                      {generatedKey}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(generatedKey)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-2 text-xs"
                    onClick={() => setGeneratedKey(null)}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Key list */}
          {apiKeys.data && apiKeys.data.length > 0 ? (
            <div className="space-y-2">
              {apiKeys.data.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <Key className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{key.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {key.prefix}... -- Created{" "}
                        {format(new Date(key.createdAt), "MMM d, yyyy")}
                        {key.lastUsedAt &&
                          ` -- Last used ${format(new Date(key.lastUsedAt), "MMM d, yyyy")}`}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => revokeKey.mutate({ id: key.id })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No API keys generated yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Separator />

      {/* API Documentation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API Reference</CardTitle>
          <CardDescription>
            Use these endpoints to sync data from your source system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sync endpoint */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-blue-50 text-blue-600 border-blue-200 text-xs">POST</Badge>
              <code className="text-sm font-mono">{baseUrl}/api/v1/sync</code>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => copyToClipboard(`${baseUrl}/api/v1/sync`)}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Push client and policy data in batch. Upserts by external ID.
            </p>
            <div className="rounded-lg bg-muted p-4 font-mono text-xs overflow-x-auto">
              <pre>{`curl -X POST ${baseUrl}/api/v1/sync \\
  -H "Authorization: Bearer bks_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "clients": [
      {
        "externalId": "CLT-001",
        "name": "John Smith",
        "email": "john@example.com",
        "phone": "555-0100",
        "state": "TX",
        "policies": [
          {
            "externalId": "POL-001",
            "policyNumber": "PA-12345",
            "lineOfBusiness": "Personal Auto",
            "carrier": "National General",
            "premium": 1250.00,
            "effectiveDate": "2025-01-15",
            "expirationDate": "2026-01-15",
            "status": "Active"
          }
        ]
      }
    ]
  }'`}</pre>
            </div>
          </div>

          {/* CSV endpoint */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-blue-50 text-blue-600 border-blue-200 text-xs">POST</Badge>
              <code className="text-sm font-mono">{baseUrl}/api/v1/sync/csv</code>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Upload a CSV file programmatically. Auto-detects column mapping.
            </p>
            <div className="rounded-lg bg-muted p-4 font-mono text-xs overflow-x-auto">
              <pre>{`curl -X POST ${baseUrl}/api/v1/sync/csv \\
  -H "Authorization: Bearer bks_your_api_key" \\
  -F "file=@book_export.csv"`}</pre>
            </div>
          </div>

          {/* Trigger analysis */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-blue-50 text-blue-600 border-blue-200 text-xs">POST</Badge>
              <code className="text-sm font-mono">{baseUrl}/api/v1/analysis/trigger</code>
            </div>
            <p className="text-sm text-muted-foreground">
              Trigger a new AI analysis of the full book of business.
            </p>
          </div>

          {/* Get latest analysis */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-green-50 text-green-600 border-green-200 text-xs">GET</Badge>
              <code className="text-sm font-mono">{baseUrl}/api/v1/analysis/latest</code>
            </div>
            <p className="text-sm text-muted-foreground">
              Get the most recent completed analysis results.
            </p>
          </div>

          {/* Status */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-green-50 text-green-600 border-green-200 text-xs">GET</Badge>
              <code className="text-sm font-mono">{baseUrl}/api/v1/status</code>
            </div>
            <p className="text-sm text-muted-foreground">
              Health check and connection status.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
