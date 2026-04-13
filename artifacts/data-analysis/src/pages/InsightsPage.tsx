import { useState } from "react";
import { Lightbulb, Zap, AlertTriangle, Info, Loader2, Sparkles, ChevronRight } from "lucide-react";
import type { AIInsightsResponse, AISummary } from "@/types";
import { cn } from "@/lib/utils";

interface InsightsPageProps {
  summary: AISummary;
}

const severityConfig = {
  critical: {
    label: "Critical",
    icon: AlertTriangle,
    className: "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800",
    badgeClassName: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    iconClassName: "text-red-500",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    className: "bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800",
    badgeClassName: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
    iconClassName: "text-yellow-500",
  },
  info: {
    label: "Info",
    icon: Info,
    className: "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800",
    badgeClassName: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    iconClassName: "text-blue-500",
  },
};

export function InsightsPage({ summary }: InsightsPageProps) {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<AIInsightsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);

  const generateInsights = async () => {
    setLoading(true);
    setError(null);
    setInsights(null);

    try {
      const res = await fetch("/flask-api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary }),
      });

      if (!res.ok) {
        const text = await res.text();
        let message = "Failed to generate insights";
        try { message = JSON.parse(text).error || message; } catch { /* non-JSON error body */ }
        throw new Error(message);
      }

      const data: AIInsightsResponse = await res.json();
      setInsights(data);
      setGenerated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">AI Decision Insights</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Claude analyzes your dataset and surfaces key findings and recommendations
        </p>
      </div>

      {/* Dataset summary quick view */}
      <div className="bg-card rounded-xl border border-card-border p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div>
          <p className="text-muted-foreground text-xs">Rows</p>
          <p className="font-semibold text-foreground">{summary.rows.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Numeric Columns</p>
          <p className="font-semibold text-foreground">{summary.numeric_columns.length}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Categorical Columns</p>
          <p className="font-semibold text-foreground">{summary.categorical_columns.length}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Top Correlations</p>
          <p className="font-semibold text-foreground">{summary.top_correlations.length}</p>
        </div>
      </div>

      {!generated && !loading && (
        <div className="bg-card rounded-xl border border-card-border p-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground text-lg">Generate AI Analysis</h2>
            <p className="text-muted-foreground text-sm mt-1 max-w-sm">
              Claude will analyze your dataset summary and provide 3 key insights and 2 actionable recommendations.
            </p>
          </div>
          <button
            data-testid="generate-insights-btn"
            onClick={generateInsights}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
          >
            <Sparkles className="w-4 h-4" />
            Generate Insights
          </button>
        </div>
      )}

      {loading && (
        <div className="bg-card rounded-xl border border-card-border p-8 flex flex-col items-center text-center gap-4">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <div>
            <p className="font-semibold text-foreground">Analyzing with Claude...</p>
            <p className="text-muted-foreground text-sm mt-1">This may take a few seconds</p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 text-sm text-destructive flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {insights && (
        <>
          {/* Insights */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-4.5 h-4.5 text-primary" />
              <h2 className="font-semibold text-foreground">Key Insights</h2>
            </div>
            <div className="space-y-3">
              {insights.insights.map((insight, i) => {
                const config = severityConfig[insight.severity] ?? severityConfig.info;
                const Icon = config.icon;
                return (
                  <div
                    key={i}
                    data-testid={`insight-card-${i}`}
                    className={cn("rounded-xl border p-4", config.className)}
                  >
                    <div className="flex items-start gap-3">
                      <Icon className={cn("w-4.5 h-4.5 mt-0.5 flex-shrink-0", config.iconClassName)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-foreground text-sm">{insight.title}</p>
                          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", config.badgeClassName)}>
                            {config.label}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/80 mt-1">{insight.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recommendations */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4.5 h-4.5 text-primary" />
              <h2 className="font-semibold text-foreground">Actionable Recommendations</h2>
            </div>
            <div className="space-y-3">
              {insights.recommendations.map((rec, i) => (
                <div
                  key={i}
                  data-testid={`recommendation-card-${i}`}
                  className="bg-card rounded-xl border border-card-border p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground text-sm">{rec.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">{rec.description}</p>
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-primary font-medium">
                        <ChevronRight className="w-3.5 h-3.5" />
                        <span>{rec.action}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center">
            <button
              data-testid="regenerate-insights-btn"
              onClick={generateInsights}
              disabled={loading}
              className="text-sm text-muted-foreground hover:text-primary transition-colors underline cursor-pointer disabled:opacity-50"
            >
              Regenerate insights
            </button>
          </div>
        </>
      )}
    </div>
  );
}
