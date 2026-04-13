import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/types";

interface UploadPageProps {
  onAnalysisComplete: (result: AnalysisResult) => void;
}

export function UploadPage({ onAnalysisComplete }: UploadPageProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    const file = acceptedFiles[0];
    if (!file.name.endsWith(".csv")) {
      setError("Please upload a CSV file");
      return;
    }

    setFileName(file.name);
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/flask-api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        let message = "Analysis failed";
        try { message = JSON.parse(text).error || message; } catch { /* non-JSON error body */ }
        throw new Error(message);
      }

      const result: AnalysisResult = await res.json();
      onAnalysisComplete(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error occurred");
      setLoading(false);
    }
  }, [onAnalysisComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
    disabled: loading,
  });

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-foreground mb-2">Upload Your Dataset</h1>
          <p className="text-muted-foreground">
            Drop a CSV file to get instant statistical analysis, interactive charts, and AI-powered insights.
          </p>
        </div>

        <div
          {...getRootProps()}
          data-testid="dropzone"
          className={cn(
            "relative border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200",
            isDragActive
              ? "border-primary bg-primary/5 scale-[1.01]"
              : loading
              ? "border-border bg-muted/30 cursor-not-allowed"
              : "border-border hover:border-primary/60 hover:bg-muted/30"
          )}
        >
          <input {...getInputProps()} data-testid="file-input" />

          {loading ? (
            <>
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-foreground">Analyzing {fileName}...</p>
                <p className="text-sm text-muted-foreground mt-1">Computing statistics with pandas</p>
              </div>
            </>
          ) : isDragActive ? (
            <>
              <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-primary" />
              </div>
              <p className="font-semibold text-primary">Release to analyze</p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
                <Upload className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-foreground">Drag & drop your CSV file here</p>
                <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="w-3.5 h-3.5" />
                <span>Supports .csv files — any size, any structure</span>
              </div>
            </>
          )}
        </div>

        {error && (
          <div
            data-testid="upload-error"
            className="mt-4 flex items-center gap-2.5 bg-destructive/10 border border-destructive/20 rounded-lg p-3.5 text-sm text-destructive"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-8 grid grid-cols-3 gap-4">
          {[
            { label: "Auto Type Detection", desc: "Numeric, categorical, datetime" },
            { label: "Statistical Analysis", desc: "Mean, median, std, quartiles" },
            { label: "AI Insights", desc: "Claude-powered recommendations" },
          ].map(({ label, desc }) => (
            <div key={label} className="bg-card rounded-xl p-4 border border-card-border">
              <p className="text-sm font-semibold text-foreground">{label}</p>
              <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
