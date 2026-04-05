"use client";

import { use } from "react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  ANALYSIS_STATUS_COLORS,
  LOB_LABELS,
  CHART_COLORS,
  formatCurrency,
  formatPercent,
} from "@/lib/constants";
import {
  ArrowLeft,
  TrendingUp,
  Shield,
  AlertTriangle,
  PieChart as PieChartIcon,
  FileText,
  Download,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AnalysisDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: analysis, isLoading } = trpc.analysis.getById.useQuery({ id });
  const updateStatus = trpc.analysis.updateInsightStatus.useMutation();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="text-center py-16">
        <h2 className="text-lg font-semibold mb-2">Analysis Not Found</h2>
        <Link href="/analysis">
          <Button variant="outline">Back to Analyses</Button>
        </Link>
      </div>
    );
  }

  const metrics = (analysis.metrics ?? {}) as Record<string, unknown>;
  const lobBreakdown = (metrics.lobBreakdown ?? {}) as Record<
    string,
    { count: number; premium: number }
  >;

  const lobChartData = Object.entries(lobBreakdown)
    .map(([lob, data]) => ({
      name: LOB_LABELS[lob] || lob,
      premium: data.premium,
      count: data.count,
    }))
    .sort((a, b) => b.premium - a.premium);

  const carrierChartData = analysis.carrierConcentrations.map((c) => ({
    name: c.carrier,
    value: c.totalPremium,
    percentage: c.percentageOfBook,
    riskLevel: c.riskLevel,
  }));

  const handleExportCSV = () => {
    // Build CSV of cross-sell opportunities
    const headers = ["Client", "Opportunity", "Priority", "Est. Premium", "Status"];
    const rows = analysis.crossSellInsights.map((i) => [
      i.client.name,
      i.opportunityType,
      i.priority,
      i.estimatedPremium?.toString() ?? "",
      i.status,
    ]);
    const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analysis-${analysis.id}-cross-sell.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/analysis">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {analysis.type === "FULL_BOOK" ? "Full Book Analysis" : "Client Analysis"}
              </h1>
              <Badge
                variant="secondary"
                className={ANALYSIS_STATUS_COLORS[analysis.status] || ""}
              >
                {analysis.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {format(new Date(analysis.createdAt), "MMMM d, yyyy 'at' h:mm a")}
              {analysis.completedAt && (
                <>
                  {" "}
                  -- Completed in{" "}
                  {Math.round(
                    (new Date(analysis.completedAt).getTime() -
                      new Date(analysis.createdAt).getTime()) /
                      1000
                  )}
                  s
                </>
              )}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 p-2.5">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Cross-Sell Opportunities</p>
                <p className="text-2xl font-bold">{analysis.crossSellInsights.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-2.5">
                <Shield className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Coverage Gaps</p>
                <p className="text-2xl font-bold">{analysis.coverageGaps.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-red-50 dark:bg-red-950/30 p-2.5">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">High-Risk Clients</p>
                <p className="text-2xl font-bold">
                  {analysis.retentionRisks.filter((r) => r.riskScore >= 70).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-50 dark:bg-green-950/30 p-2.5">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Est. Revenue Potential</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(
                    analysis.crossSellInsights.reduce(
                      (sum, i) => sum + (i.estimatedPremium ?? 0),
                      0
                    )
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Executive Summary */}
      {analysis.summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Executive Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {analysis.summary.split("\n\n").map((paragraph, i) => (
                <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs for detailed data */}
      <Tabs defaultValue="cross-sell">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="cross-sell">
            Cross-Sell ({analysis.crossSellInsights.length})
          </TabsTrigger>
          <TabsTrigger value="coverage-gaps">
            Coverage Gaps ({analysis.coverageGaps.length})
          </TabsTrigger>
          <TabsTrigger value="retention">
            Retention Risk ({analysis.retentionRisks.length})
          </TabsTrigger>
          <TabsTrigger value="carriers">
            Carrier Mix ({analysis.carrierConcentrations.length})
          </TabsTrigger>
          <TabsTrigger value="lob">Line of Business</TabsTrigger>
        </TabsList>

        {/* Cross-Sell Tab */}
        <TabsContent value="cross-sell">
          <Card>
            <CardContent className="pt-6">
              {analysis.crossSellInsights.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Opportunity</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Est. Premium</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysis.crossSellInsights.map((insight) => (
                        <TableRow key={insight.id}>
                          <TableCell>
                            <Link
                              href={`/clients/${insight.clientId}`}
                              className="font-medium hover:underline"
                            >
                              {insight.client.name}
                            </Link>
                          </TableCell>
                          <TableCell className="font-medium">
                            {insight.opportunityType}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <p className="text-sm text-muted-foreground truncate">
                              {insight.description}
                            </p>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={PRIORITY_COLORS[insight.priority] || ""}
                            >
                              {insight.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {insight.estimatedPremium
                              ? formatCurrency(insight.estimatedPremium)
                              : "--"}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={insight.status}
                              onValueChange={(value) =>
                                updateStatus.mutate({
                                  insightId: insight.id,
                                  status: value as "NEW" | "CONTACTED" | "CONVERTED" | "DISMISSED",
                                })
                              }
                            >
                              <SelectTrigger className="h-8 w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="NEW">New</SelectItem>
                                <SelectItem value="CONTACTED">Contacted</SelectItem>
                                <SelectItem value="CONVERTED">Converted</SelectItem>
                                <SelectItem value="DISMISSED">Dismissed</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No cross-sell opportunities identified.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coverage Gaps Tab */}
        <TabsContent value="coverage-gaps">
          <Card>
            <CardContent className="pt-6">
              {analysis.coverageGaps.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Policy</TableHead>
                        <TableHead>Gap Type</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Recommendation</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysis.coverageGaps.map((gap) => (
                        <TableRow key={gap.id}>
                          <TableCell>
                            <Link
                              href={`/clients/${gap.clientId}`}
                              className="font-medium hover:underline"
                            >
                              {gap.client.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {gap.policy
                              ? `${gap.policy.policyNumber || LOB_LABELS[gap.policy.lineOfBusiness]}`
                              : "--"}
                          </TableCell>
                          <TableCell className="font-medium">{gap.gapType}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={PRIORITY_COLORS[gap.severity] || ""}
                            >
                              {gap.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <p className="text-sm text-muted-foreground truncate">
                              {gap.description}
                            </p>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <p className="text-sm text-muted-foreground truncate">
                              {gap.recommendation || "--"}
                            </p>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No coverage gaps identified.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Retention Risk Tab */}
        <TabsContent value="retention">
          <Card>
            <CardContent className="pt-6">
              {analysis.retentionRisks.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Risk Score</TableHead>
                        <TableHead>Factors</TableHead>
                        <TableHead>Recommended Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysis.retentionRisks.map((risk) => (
                        <TableRow key={risk.id}>
                          <TableCell>
                            <Link
                              href={`/clients/${risk.clientId}`}
                              className="font-medium hover:underline"
                            >
                              {risk.client.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    risk.riskScore >= 70
                                      ? "bg-red-500"
                                      : risk.riskScore >= 40
                                        ? "bg-amber-500"
                                        : "bg-green-500"
                                  }`}
                                  style={{ width: `${risk.riskScore}%` }}
                                />
                              </div>
                              <span
                                className={`text-sm font-medium ${
                                  risk.riskScore >= 70
                                    ? "text-red-600"
                                    : risk.riskScore >= 40
                                      ? "text-amber-600"
                                      : "text-green-600"
                                }`}
                              >
                                {risk.riskScore}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(risk.factors as string[]).map((factor, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {factor}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <p className="text-sm text-muted-foreground">
                              {risk.recommendedAction || "--"}
                            </p>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No retention risks identified.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Carrier Concentration Tab */}
        <TabsContent value="carriers">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Carrier Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {carrierChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={carrierChartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, percentage }) =>
                          `${name} (${formatPercent(percentage)})`
                        }
                        labelLine={false}
                      >
                        {carrierChartData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-sm text-muted-foreground py-8">
                    No carrier data.
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Concentration Risk</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analysis.carrierConcentrations.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{c.carrier}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.policyCount} policies -- {formatCurrency(c.totalPremium)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold">
                          {formatPercent(c.percentageOfBook)}
                        </span>
                        <Badge
                          variant="outline"
                          className={PRIORITY_COLORS[c.riskLevel] || ""}
                        >
                          {c.riskLevel}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* LOB Tab */}
        <TabsContent value="lob">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Line of Business Profitability</CardTitle>
            </CardHeader>
            <CardContent>
              {lobChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={lobChartData} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={150}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Bar
                      dataKey="premium"
                      fill="hsl(210, 80%, 55%)"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No line of business data.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
