"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { CSVDropzone } from "@/components/upload/csv-dropzone";
import { ColumnMapper } from "@/components/upload/column-mapper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, FileSpreadsheet, Brain } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import Link from "next/link";
import type { ColumnGuess } from "@/lib/csv-parser";

type Step = "upload" | "mapping" | "complete";

export default function UploadPage() {
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState("");
  const [csvText, setCsvText] = useState("");
  const [parseResult, setParseResult] = useState<{
    guesses: ColumnGuess[];
    rowCount: number;
    sampleRows: Record<string, string>[];
  } | null>(null);
  const [importResult, setImportResult] = useState<{
    dataSourceId: string;
    clientsImported: number;
    policiesImported: number;
  } | null>(null);

  const parseCSV = trpc.dataSource.parseCSV.useMutation();
  const importCSV = trpc.dataSource.importCSV.useMutation();
  const dataSources = trpc.dataSource.list.useQuery();
  const triggerAnalysis = trpc.analysis.trigger.useMutation();

  const handleFileAccepted = async (file: File, content: string) => {
    setFileName(file.name);
    setCsvText(content);

    try {
      const result = await parseCSV.mutateAsync({ csvText: content, name: file.name });
      setParseResult({
        guesses: result.guesses,
        rowCount: result.rowCount,
        sampleRows: result.sampleRows,
      });
      setStep("mapping");
      toast.success(`Parsed ${result.rowCount.toLocaleString()} rows from ${file.name}`);
    } catch {
      toast.error("Failed to parse CSV file. Please check the format.");
    }
  };

  const handleConfirmMapping = async (mapping: Record<string, string | null>) => {
    try {
      const result = await importCSV.mutateAsync({
        name: fileName,
        csvText,
        columnMapping: mapping,
      });
      setImportResult(result);
      setStep("complete");
      dataSources.refetch();
      toast.success(
        `Imported ${result.clientsImported} clients and ${result.policiesImported} policies`
      );
    } catch {
      toast.error("Failed to import data. Please check your column mapping.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Upload Data</h1>
        <p className="text-sm text-muted-foreground">
          Import your book of business from a CSV export.
        </p>
      </div>

      {step === "upload" && (
        <CSVDropzone onFileAccepted={handleFileAccepted} />
      )}

      {step === "mapping" && parseResult && (
        <ColumnMapper
          guesses={parseResult.guesses}
          rowCount={parseResult.rowCount}
          sampleRows={parseResult.sampleRows}
          onConfirm={handleConfirmMapping}
          loading={importCSV.isPending}
        />
      )}

      {step === "complete" && importResult && (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Import Complete</h2>
            <p className="text-muted-foreground mb-6">
              Successfully imported{" "}
              <strong>{importResult.clientsImported.toLocaleString()}</strong> clients and{" "}
              <strong>{importResult.policiesImported.toLocaleString()}</strong> policies from{" "}
              {fileName}.
            </p>
            <div className="flex gap-3 justify-center">
              <Button
                onClick={() => {
                  triggerAnalysis.mutate({
                    dataSourceId: importResult.dataSourceId,
                  });
                  toast.success("Analysis started! Check the Analyses page for results.");
                }}
                disabled={triggerAnalysis.isPending}
                className="gap-2"
              >
                <Brain className="h-4 w-4" />
                Run Analysis Now
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setStep("upload");
                  setParseResult(null);
                  setImportResult(null);
                }}
              >
                Upload Another
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload History</CardTitle>
        </CardHeader>
        <CardContent>
          {dataSources.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : dataSources.data && dataSources.data.length > 0 ? (
            <div className="space-y-2">
              {dataSources.data
                .filter((ds) => ds.type === "CSV_UPLOAD")
                .map((ds) => (
                  <div
                    key={ds.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{ds.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {ds._count.clients} clients, {ds._count.policies} policies
                          {ds.lastSyncAt &&
                            ` -- ${format(new Date(ds.lastSyncAt), "MMM d, yyyy")}`}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {ds.status}
                    </Badge>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No uploads yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
