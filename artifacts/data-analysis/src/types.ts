export interface ColumnStats {
  mean: number | null;
  median: number | null;
  std: number | null;
  min: number | null;
  max: number | null;
  q25: number | null;
  q75: number | null;
}

export interface TopValue {
  value: string;
  count: number;
}

export interface Column {
  name: string;
  type: "numeric" | "categorical" | "datetime" | "text";
  missing_pct: number;
  missing_count: number;
  unique_count: number;
  stats?: ColumnStats;
  top_values?: TopValue[];
  outlier_count?: number;
}

export interface Correlation {
  col1: string;
  col2: string;
  correlation: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  outlier?: boolean;
}

export interface ChartEntry {
  type: "bar" | "line" | "scatter";
  data: ChartDataPoint[];
}

export interface AISummary {
  rows: number;
  columns: number;
  numeric_columns: Column[];
  categorical_columns: Column[];
  top_correlations: Correlation[];
  time_columns: string[];
}

export interface AnalysisResult {
  rows: number;
  columns: Column[];
  correlations: Correlation[];
  chart_data: Record<string, ChartEntry>;
  time_cols: string[];
  summary_for_ai: AISummary;
}

export interface Insight {
  title: string;
  description: string;
  severity: "info" | "warning" | "critical";
}

export interface Recommendation {
  title: string;
  description: string;
  action: string;
}

export interface AIInsightsResponse {
  insights: Insight[];
  recommendations: Recommendation[];
}
