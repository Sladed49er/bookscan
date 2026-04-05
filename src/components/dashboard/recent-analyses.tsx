"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ANALYSIS_STATUS_COLORS } from "@/lib/constants";
import { format } from "date-fns";

interface RecentAnalysesProps {
  analyses: {
    id: string;
    type: string;
    status: string;
    createdAt: Date;
    _count: {
      crossSellInsights: number;
      coverageGaps: number;
      retentionRisks: number;
    };
  }[];
}

export function RecentAnalyses({ analyses }: RecentAnalysesProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent Analyses</CardTitle>
      </CardHeader>
      <CardContent>
        {analyses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No analyses yet. Upload data and trigger your first analysis.
          </p>
        ) : (
          <div className="space-y-3">
            {analyses.map((analysis) => (
              <Link
                key={analysis.id}
                href={`/analysis/${analysis.id}`}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">
                    {analysis.type === "FULL_BOOK" ? "Full Book Analysis" : "Client Analysis"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(analysis.createdAt), "MMM d, yyyy h:mm a")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {analysis.status === "COMPLETED" && (
                    <div className="text-xs text-muted-foreground">
                      {analysis._count.crossSellInsights} opportunities
                    </div>
                  )}
                  <Badge
                    variant="secondary"
                    className={ANALYSIS_STATUS_COLORS[analysis.status] || ""}
                  >
                    {analysis.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
