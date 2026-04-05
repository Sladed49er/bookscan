"use client";

import { trpc } from "@/lib/trpc";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { CarrierChart } from "@/components/dashboard/carrier-chart";
import { LOBChart } from "@/components/dashboard/lob-chart";
import { RecentAnalyses } from "@/components/dashboard/recent-analyses";
import { TopClients } from "@/components/dashboard/top-clients";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Brain, Upload } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const { data, isLoading } = trpc.client.dashboardStats.useQuery();
  const triggerAnalysis = trpc.analysis.trigger.useMutation();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  const isEmpty = !data || data.totalClients === 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of your book of business intelligence.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/upload">
            <Button variant="outline" size="sm" className="gap-2">
              <Upload className="h-4 w-4" />
              Upload
            </Button>
          </Link>
          <Button
            size="sm"
            className="gap-2"
            onClick={() => triggerAnalysis.mutate({})}
            disabled={triggerAnalysis.isPending || isEmpty}
          >
            <Brain className="h-4 w-4" />
            {triggerAnalysis.isPending ? "Starting..." : "Run Analysis"}
          </Button>
        </div>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="rounded-full bg-primary/10 p-6 mb-6">
            <Upload className="h-10 w-10 text-primary" />
          </div>
          <h2 className="text-xl font-semibold mb-2">No Data Yet</h2>
          <p className="text-muted-foreground max-w-md mb-6">
            Upload a CSV export from your existing management system or connect via API to get
            started with AI-powered analysis.
          </p>
          <div className="flex gap-3">
            <Link href="/upload">
              <Button className="gap-2">
                <Upload className="h-4 w-4" />
                Upload CSV
              </Button>
            </Link>
            <Link href="/api-setup">
              <Button variant="outline">Setup API</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <StatsCards
            totalClients={data.totalClients}
            totalPolicies={data.totalPolicies}
            totalPremium={data.totalPremium}
            avgPoliciesPerClient={data.avgPoliciesPerClient}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <CarrierChart data={data.carrierBreakdown} />
            <LOBChart data={data.lobBreakdown} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <RecentAnalyses analyses={data.recentAnalyses} />
            <TopClients clients={data.topClients} />
          </div>
        </>
      )}
    </div>
  );
}
