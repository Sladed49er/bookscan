"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CHART_COLORS, formatCurrency, formatPercent } from "@/lib/constants";

interface CarrierChartProps {
  data: {
    carrier: string;
    premium: number;
    count: number;
    percentage: number;
  }[];
}

export function CarrierChart({ data }: CarrierChartProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Carrier Distribution</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64 text-muted-foreground text-sm">
          No carrier data available. Upload your book of business to see distribution.
        </CardContent>
      </Card>
    );
  }

  const chartData = data.slice(0, 8).map((d) => ({
    name: d.carrier,
    value: d.premium,
    percentage: d.percentage,
    count: d.count,
  }));

  // Group remaining into "Other"
  if (data.length > 8) {
    const others = data.slice(8);
    chartData.push({
      name: "Other",
      value: others.reduce((sum, d) => sum + d.premium, 0),
      percentage: others.reduce((sum, d) => sum + d.percentage, 0),
      count: others.reduce((sum, d) => sum + d.count, 0),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Carrier Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              outerRadius={100}
              dataKey="value"
              label={({ name, percentage }) =>
                `${name} (${formatPercent(percentage)})`
              }
              labelLine={false}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => formatCurrency(value)}
              labelFormatter={(label: string) => label}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
