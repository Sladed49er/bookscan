"use client";

import { useState } from "react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, LOB_LABELS } from "@/lib/constants";
import { Search, ChevronLeft, ChevronRight, Users } from "lucide-react";

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 25;

  const { data, isLoading } = trpc.client.list.useQuery({
    search: search || undefined,
    page,
    limit,
  });

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
        <p className="text-sm text-muted-foreground">
          Browse and search your book of business clients.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, email, or city..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : data && data.clients.length > 0 ? (
        <>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Policies</TableHead>
                      <TableHead>Total Premium</TableHead>
                      <TableHead>Lines</TableHead>
                      <TableHead>Insights</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.clients.map((client) => {
                      const totalPremium = client.policies.reduce(
                        (sum, p) => sum + p.premium,
                        0
                      );
                      const lobs = [
                        ...new Set(client.policies.map((p) => p.lineOfBusiness)),
                      ];
                      return (
                        <TableRow key={client.id}>
                          <TableCell>
                            <Link
                              href={`/clients/${client.id}`}
                              className="font-medium hover:underline"
                            >
                              {client.name}
                            </Link>
                            {client.email && (
                              <p className="text-xs text-muted-foreground">{client.email}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {[client.city, client.state].filter(Boolean).join(", ") || "--"}
                          </TableCell>
                          <TableCell>{client.policies.length}</TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(totalPremium)}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {lobs.slice(0, 3).map((lob) => (
                                <Badge
                                  key={lob}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {LOB_LABELS[lob] || lob}
                                </Badge>
                              ))}
                              {lobs.length > 3 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{lobs.length - 3}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-xs">
                              {client._count.crossSellInsights > 0 && (
                                <Badge
                                  variant="outline"
                                  className="text-blue-600 border-blue-200 bg-blue-50"
                                >
                                  {client._count.crossSellInsights} cross-sell
                                </Badge>
                              )}
                              {client._count.coverageGaps > 0 && (
                                <Badge
                                  variant="outline"
                                  className="text-amber-600 border-amber-200 bg-amber-50"
                                >
                                  {client._count.coverageGaps} gaps
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * limit + 1}-{Math.min(page * limit, data.total)} of{" "}
              {data.total.toLocaleString()} clients
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <Users className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">
              {search ? "No Clients Found" : "No Clients Yet"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {search
                ? "Try a different search term."
                : "Upload your book of business data to see clients here."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
