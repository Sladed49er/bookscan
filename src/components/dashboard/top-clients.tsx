"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/constants";

interface TopClientsProps {
  clients: {
    id: string;
    name: string;
    totalPremium: number;
    policyCount: number;
  }[];
}

export function TopClients({ clients }: TopClientsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Top Clients by Premium</CardTitle>
      </CardHeader>
      <CardContent>
        {clients.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No client data available.
          </p>
        ) : (
          <div className="space-y-2">
            {clients.map((client, index) => (
              <Link
                key={client.id}
                href={`/clients/${client.id}`}
                className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground w-6">
                    {index + 1}.
                  </span>
                  <div>
                    <p className="text-sm font-medium">{client.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {client.policyCount} {client.policyCount === 1 ? "policy" : "policies"}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold">
                  {formatCurrency(client.totalPremium)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
