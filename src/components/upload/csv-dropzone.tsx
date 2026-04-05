"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSpreadsheet } from "lucide-react";

interface CSVDropzoneProps {
  onFileAccepted: (file: File, content: string) => void;
}

export function CSVDropzone({ onFileAccepted }: CSVDropzoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        onFileAccepted(file, content);
      };
      reader.readAsText(file);
    },
    [onFileAccepted]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  return (
    <div
      {...getRootProps()}
      className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors cursor-pointer ${
        isDragActive
          ? "border-primary bg-primary/5"
          : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
      }`}
    >
      <input {...getInputProps()} />
      <div className="rounded-full bg-primary/10 p-4 mb-4">
        {isDragActive ? (
          <FileSpreadsheet className="h-8 w-8 text-primary" />
        ) : (
          <Upload className="h-8 w-8 text-primary" />
        )}
      </div>
      {isDragActive ? (
        <p className="font-medium text-primary">Drop your CSV file here</p>
      ) : (
        <>
          <p className="font-medium mb-1">
            Drag & drop your CSV file here
          </p>
          <p className="text-sm text-muted-foreground">
            Or click to browse. Exported from any management system. Max 50MB.
          </p>
        </>
      )}
    </div>
  );
}
