"use client";

import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ANALYSIS_STATUS_COLORS } from "@/lib/constants";
import { Brain, Loader2, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AnalysisListPage() {
  const { data: analyses, isLoading, refetch } = trpc.analysis.list.useQuery();
  const triggerAnalysis = trpc.analysis.trigger.useMutation({
    onSuccess: () => {
      toast.success("Analysis started!");
      refetch();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analyses</h1>
          <p className="text-sm text-muted-foreground">
            View all AI analyses of your book of business.
          </p>
        </div>
        <Button
          onClick={() => triggerAnalysis.mutate({})}
          disabled={triggerAnalysis.isPending}
          className="gap-2"
        >
          {triggerAnalysis.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Brain className="h-4 w-4" />
          )}
          New Analysis
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : analyses && analyses.length > 0 ? (
        <div className="space-y-3">
          {analyses.map((analysis) => (
            <Link key={analysis.id} href={`/analysis/${analysis.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer mb-3">
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">
                          {analysis.type === "FULL_BOOK"
                            ? "Full Book Analysis"
                            : "Client Analysis"}
                        </h3>
                        <Badge
                          variant="secondary"
                          className={ANALYSIS_STATUS_COLORS[analysis.status] || ""}
                        >
                          {analysis.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(analysis.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                        {analysis.dataSource && (
                          <> -- Source: {analysis.dataSource.name}</>
                        )}
                      </p>
                      {analysis.status === "COMPLETED" && (
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span>
                            {analysis._count.crossSellInsights} cross-sell opportunities
                          </span>
                          <span>{analysis._count.coverageGaps} coverage gaps</span>
                          <span>{analysis._count.retentionRisks} retention risks</span>
                        </div>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <Brain className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">No Analyses Yet</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Upload your book of business data, then run an AI analysis to get insights.
            </p>
            <Button
              onClick={() => triggerAnalysis.mutate({})}
              disabled={triggerAnalysis.isPending}
              className="gap-2"
            >
              <Brain className="h-4 w-4" />
              Run First Analysis
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
