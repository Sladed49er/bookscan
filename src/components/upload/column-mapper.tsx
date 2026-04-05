"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { ColumnGuess } from "@/lib/csv-parser";

const FIELD_OPTIONS = [
  { value: "clientName", label: "Client Name" },
  { value: "clientEmail", label: "Client Email" },
  { value: "clientPhone", label: "Client Phone" },
  { value: "clientAddress", label: "Client Address" },
  { value: "clientCity", label: "City" },
  { value: "clientState", label: "State" },
  { value: "clientZip", label: "ZIP Code" },
  { value: "clientSince", label: "Client Since" },
  { value: "clientExternalId", label: "Client ID" },
  { value: "policyNumber", label: "Policy Number" },
  { value: "lineOfBusiness", label: "Line of Business" },
  { value: "carrier", label: "Carrier" },
  { value: "premium", label: "Premium" },
  { value: "effectiveDate", label: "Effective Date" },
  { value: "expirationDate", label: "Expiration Date" },
  { value: "policyStatus", label: "Policy Status" },
  { value: "coverages", label: "Coverages" },
];

interface ColumnMapperProps {
  guesses: ColumnGuess[];
  rowCount: number;
  sampleRows: Record<string, string>[];
  onConfirm: (mapping: Record<string, string | null>) => void;
  loading: boolean;
}

export function ColumnMapper({
  guesses,
  rowCount,
  sampleRows,
  onConfirm,
  loading,
}: ColumnMapperProps) {
  const [mapping, setMapping] = useState<Record<string, string | null>>(() => {
    const initial: Record<string, string | null> = {};
    for (const guess of guesses) {
      initial[guess.csvColumn] = guess.mappedTo;
    }
    return initial;
  });

  const handleChange = (csvColumn: string, value: string) => {
    setMapping((prev) => ({
      ...prev,
      [csvColumn]: value === "skip" ? null : value,
    }));
  };

  const mappedFieldCount = Object.values(mapping).filter(Boolean).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Map Your Columns</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {rowCount.toLocaleString()} rows detected. Confirm how each column maps to
              BookScan fields.
            </p>
          </div>
          <Badge variant="secondary">
            {mappedFieldCount} of {guesses.length} mapped
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {guesses.map((guess) => (
            <div
              key={guess.csvColumn}
              className="grid grid-cols-[1fr_1fr_1fr] gap-4 items-center rounded-lg border p-3"
            >
              <div>
                <p className="text-sm font-medium">{guess.csvColumn}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {guess.sampleValues.join(", ") || "—"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {guess.confidence >= 0.7 && mapping[guess.csvColumn] === guess.mappedTo && (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                )}
                <Select
                  value={mapping[guess.csvColumn] ?? "skip"}
                  onValueChange={(v) => handleChange(guess.csvColumn, v)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">-- Skip --</SelectItem>
                    {FIELD_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="text-xs text-muted-foreground">
                {guess.confidence >= 0.7 ? (
                  <span className="text-green-600">Auto-detected</span>
                ) : guess.confidence >= 0.5 ? (
                  <span className="text-amber-600">Best guess</span>
                ) : (
                  <span>Manual</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Sample data preview */}
        {sampleRows.length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm font-medium mb-2">Sample Data Preview</h4>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-muted">
                  <tr>
                    {guesses.map((g) => (
                      <th key={g.csvColumn} className="px-3 py-2 text-left font-medium">
                        {g.csvColumn}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sampleRows.slice(0, 3).map((row, i) => (
                    <tr key={i} className="border-t">
                      {guesses.map((g) => (
                        <td key={g.csvColumn} className="px-3 py-2 truncate max-w-[150px]">
                          {row[g.csvColumn] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button onClick={() => onConfirm(mapping)} disabled={loading || mappedFieldCount < 2}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              "Confirm & Import"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
