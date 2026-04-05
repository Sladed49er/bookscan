"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Users, FileText, DollarSign, TrendingUp } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/constants";

interface StatsCardsProps {
  totalClients: number;
  totalPolicies: number;
  totalPremium: number;
  avgPoliciesPerClient: number;
}

export function StatsCards({
  totalClients,
  totalPolicies,
  totalPremium,
  avgPoliciesPerClient,
}: StatsCardsProps) {
  const cards = [
    {
      label: "Total Clients",
      value: formatNumber(totalClients),
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      label: "Active Policies",
      value: formatNumber(totalPolicies),
      icon: FileText,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Total Premium",
      value: formatCurrency(totalPremium),
      icon: DollarSign,
      color: "text-amber-600",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
    },
    {
      label: "Avg Policies / Client",
      value: avgPoliciesPerClient.toFixed(1),
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950/30",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="text-2xl font-bold mt-1">{card.value}</p>
              </div>
              <div className={`rounded-lg p-2.5 ${card.bgColor}`}>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
