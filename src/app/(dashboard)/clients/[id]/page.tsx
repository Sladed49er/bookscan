"use client";

import { use } from "react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
  formatCurrency,
  LOB_LABELS,
  PRIORITY_COLORS,
  STATUS_COLORS,
} from "@/lib/constants";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  TrendingUp,
  Shield,
  AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";

export default function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: client, isLoading } = trpc.client.getById.useQuery({ id });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-40 rounded-xl md:col-span-1" />
          <Skeleton className="h-40 rounded-xl md:col-span-2" />
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-16">
        <h2 className="text-lg font-semibold mb-2">Client Not Found</h2>
        <Link href="/clients">
          <Button variant="outline">Back to Clients</Button>
        </Link>
      </div>
    );
  }

  const activePolicies = client.policies.filter((p) => p.status === "ACTIVE");
  const totalPremium = activePolicies.reduce((sum, p) => sum + p.premium, 0);
  const latestRisk = client.retentionRisks[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/clients">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{client.name}</h1>
          <p className="text-sm text-muted-foreground">
            Client since{" "}
            {client.clientSince
              ? format(new Date(client.clientSince), "MMMM yyyy")
              : "Unknown"}
            {" -- "}Source: {client.dataSource.name}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Client info card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Client Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {client.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a href={`mailto:${client.email}`} className="hover:underline">
                  {client.email}
                </a>
              </div>
            )}
            {client.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {client.phone}
              </div>
            )}
            {(client.address || client.city) && (
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  {client.address && <p>{client.address}</p>}
                  <p>
                    {[client.city, client.state, client.zip].filter(Boolean).join(", ")}
                  </p>
                </div>
              </div>
            )}
            {client.clientSince && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Member since {format(new Date(client.clientSince), "MMM d, yyyy")}
              </div>
            )}

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Active Policies</p>
                <p className="text-lg font-bold">{activePolicies.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Premium</p>
                <p className="text-lg font-bold">{formatCurrency(totalPremium)}</p>
              </div>
            </div>

            {latestRisk && (
              <>
                <Separator />
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Retention Risk</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          latestRisk.riskScore >= 70
                            ? "bg-red-500"
                            : latestRisk.riskScore >= 40
                              ? "bg-amber-500"
                              : "bg-green-500"
                        }`}
                        style={{ width: `${latestRisk.riskScore}%` }}
                      />
                    </div>
                    <span
                      className={`text-sm font-bold ${
                        latestRisk.riskScore >= 70
                          ? "text-red-600"
                          : latestRisk.riskScore >= 40
                            ? "text-amber-600"
                            : "text-green-600"
                      }`}
                    >
                      {latestRisk.riskScore}/100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(latestRisk.factors as string[]).map((f, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {f}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Policies */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Policies ({client.policies.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Policy #</TableHead>
                      <TableHead>Line</TableHead>
                      <TableHead>Carrier</TableHead>
                      <TableHead>Premium</TableHead>
                      <TableHead>Effective</TableHead>
                      <TableHead>Expiration</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {client.policies.map((policy) => (
                      <TableRow key={policy.id}>
                        <TableCell className="font-medium">
                          {policy.policyNumber || "--"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {LOB_LABELS[policy.lineOfBusiness] || policy.lineOfBusiness}
                          </Badge>
                        </TableCell>
                        <TableCell>{policy.carrier}</TableCell>
                        <TableCell>{formatCurrency(policy.premium)}</TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(policy.effectiveDate), "MM/dd/yyyy")}
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(policy.expirationDate), "MM/dd/yyyy")}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              policy.status === "ACTIVE"
                                ? "text-green-600 bg-green-50 border-green-200"
                                : policy.status === "EXPIRED"
                                  ? "text-gray-600 bg-gray-50 border-gray-200"
                                  : "text-red-600 bg-red-50 border-red-200"
                            }
                          >
                            {policy.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Cross-sell opportunities */}
          {client.crossSellInsights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Cross-Sell Opportunities ({client.crossSellInsights.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {client.crossSellInsights.map((insight) => (
                    <div
                      key={insight.id}
                      className="flex items-start justify-between rounded-lg border p-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">
                            {insight.opportunityType}
                          </span>
                          <Badge
                            variant="outline"
                            className={PRIORITY_COLORS[insight.priority] || ""}
                          >
                            {insight.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {insight.description}
                        </p>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        {insight.estimatedPremium && (
                          <p className="text-sm font-semibold">
                            {formatCurrency(insight.estimatedPremium)}
                          </p>
                        )}
                        <Badge
                          variant="outline"
                          className={STATUS_COLORS[insight.status] || ""}
                        >
                          {insight.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Coverage gaps */}
          {client.coverageGaps.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4 text-amber-600" />
                  Coverage Gaps ({client.coverageGaps.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {client.coverageGaps.map((gap) => (
                    <div key={gap.id} className="rounded-lg border p-3 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{gap.gapType}</span>
                        <Badge
                          variant="outline"
                          className={PRIORITY_COLORS[gap.severity] || ""}
                        >
                          {gap.severity}
                        </Badge>
                        {gap.policy && (
                          <span className="text-xs text-muted-foreground">
                            {gap.policy.policyNumber ||
                              LOB_LABELS[gap.policy.lineOfBusiness]}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{gap.description}</p>
                      {gap.recommendation && (
                        <p className="text-sm text-primary">
                          Recommendation: {gap.recommendation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
