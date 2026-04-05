"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { format } from "date-fns";
import { Settings, Database, Trash2, AlertTriangle, Plug, CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const org = trpc.organization.getCurrent.useQuery();
  const dataSources = trpc.dataSource.list.useQuery();
  const deleteDataSource = trpc.dataSource.delete.useMutation({
    onSuccess: () => {
      dataSources.refetch();
      toast.success("Data source deleted");
    },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your organization and data sources.
        </p>
      </div>

      {/* Organization info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Organization
          </CardTitle>
        </CardHeader>
        <CardContent>
          {org.isLoading ? (
            <Skeleton className="h-16" />
          ) : org.data ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{org.data.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Created {format(new Date(org.data.createdAt), "MMMM d, yyyy")}
                  </p>
                </div>
                <Badge variant="secondary">Active</Badge>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No organization found. Please set up your agency.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Data sources */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4" />
            Data Sources
          </CardTitle>
          <CardDescription>
            Manage your connected data sources. Deleting a source removes all associated
            clients, policies, and analysis data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dataSources.isLoading ? (
            <div className="space-y-2">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : dataSources.data && dataSources.data.length > 0 ? (
            <div className="space-y-3">
              {dataSources.data.map((ds) => (
                <div
                  key={ds.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{ds.name}</p>
                      <Badge variant="secondary" className="text-xs">
                        {ds.type === "CSV_UPLOAD" ? "CSV" : "API"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          ds.status === "ACTIVE"
                            ? "text-green-600 bg-green-50 border-green-200"
                            : "text-gray-600 bg-gray-50 border-gray-200"
                        }
                      >
                        {ds.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {ds._count.clients} clients, {ds._count.policies} policies
                      {ds.lastSyncAt &&
                        ` -- Last sync: ${format(new Date(ds.lastSyncAt), "MMM d, yyyy h:mm a")}`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (
                        confirm(
                          `Delete "${ds.name}" and all associated data? This cannot be undone.`
                        )
                      ) {
                        deleteDataSource.mutate({ id: ds.id });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No data sources connected yet.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Integrations */}
      <IntegrationsCard />

      {/* Danger zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Delete All Data</p>
              <p className="text-xs text-muted-foreground">
                Remove all clients, policies, analyses, and insights. This cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() =>
                toast.error("This action is not yet implemented for safety reasons.")
              }
            >
              Delete All Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function IntegrationsCard() {
  const integrationStatus = trpc.integrations.status.useQuery();
  const testAgencyMail = trpc.integrations.testAgencyMail.useMutation({
    onSuccess: (result) => {
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Plug className="h-4 w-4" />
          Integrations
        </CardTitle>
        <CardDescription>
          Connect BookScan to other apps to automatically share analysis insights.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <p className="font-medium text-sm">AgencyMail</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Push high-priority cross-sell insights to trigger targeted campaigns.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {integrationStatus.data?.agencymail?.configured ? (
                <Badge variant="secondary" className="gap-1 text-xs">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  Configured
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1 text-xs">
                  <XCircle className="h-3 w-3" />
                  Not Configured
                </Badge>
              )}
            </div>
          </div>
          <Separator className="my-3" />
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Set <code className="bg-muted px-1 py-0.5 rounded text-xs">AGENCYMAIL_API_URL</code>,{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-xs">AGENCYMAIL_API_KEY</code>, and{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-xs">AGENCYMAIL_AUTO_PUSH_INSIGHTS=true</code>{" "}
              to enable automatic sync after each analysis.
            </p>
            {integrationStatus.data?.agencymail?.autoPushInsights && (
              <p className="text-xs text-green-600">
                Auto-push is enabled. HIGH-priority cross-sell insights will sync to AgencyMail after each analysis.
              </p>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => testAgencyMail.mutate()}
              disabled={testAgencyMail.isPending || !integrationStatus.data?.agencymail?.configured}
            >
              {testAgencyMail.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Testing...</>
              ) : (
                "Test Connection"
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
