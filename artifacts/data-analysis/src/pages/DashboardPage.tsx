import { useState } from "react";
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import { AlertTriangle, TrendingUp, Database, LayoutGrid } from "lucide-react";
import type { AnalysisResult, Column } from "@/types";
import { cn } from "@/lib/utils";

interface DashboardPageProps {
  result: AnalysisResult;
}

const OUTLIER_COLOR = "#ef4444";
const NORMAL_COLOR = "hsl(217, 91%, 60%)";

function StatCard({ col }: { col: Column }) {
  const missingBad = col.missing_pct > 20;
  const missingMid = col.missing_pct > 5;

  return (
    <div className="bg-card rounded-xl border border-card-border p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-foreground text-sm truncate flex-1">{col.name}</p>
        <span className={cn(
          "text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0",
          col.type === "numeric" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" :
          col.type === "categorical" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300" :
          col.type === "datetime" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" :
          "bg-muted text-muted-foreground"
        )}>
          {col.type}
        </span>
      </div>

      {col.type === "numeric" && col.stats && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {[
            { k: "Mean", v: col.stats.mean },
            { k: "Median", v: col.stats.median },
            { k: "Std", v: col.stats.std },
            { k: "Min", v: col.stats.min },
            { k: "Max", v: col.stats.max },
          ].map(({ k, v }) => (
            <div key={k} className="flex justify-between gap-2">
              <span className="text-muted-foreground">{k}</span>
              <span className="font-mono font-medium text-foreground">{v?.toLocaleString(undefined, { maximumFractionDigits: 4 }) ?? "—"}</span>
            </div>
          ))}
          {col.outlier_count !== undefined && col.outlier_count > 0 && (
            <div className="col-span-2 flex items-center gap-1.5 text-destructive">
              <AlertTriangle className="w-3 h-3" />
              <span>{col.outlier_count} outlier{col.outlier_count !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>
      )}

      {col.type === "categorical" && col.top_values && (
        <div className="space-y-1">
          {col.top_values.slice(0, 3).map((tv) => (
            <div key={tv.value} className="flex justify-between text-xs">
              <span className="text-muted-foreground truncate max-w-[70%]">{tv.value}</span>
              <span className="font-medium text-foreground">{tv.count}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border">
        <span>{col.unique_count} unique</span>
        <span className={cn(
          missingBad ? "text-destructive font-medium" : missingMid ? "text-yellow-500 font-medium" : ""
        )}>
          {col.missing_pct}% missing
        </span>
      </div>
    </div>
  );
}

function ChartView({ result, selectedCol }: { result: AnalysisResult; selectedCol: string }) {
  const entry = result.chart_data[selectedCol];
  if (!entry) return <div className="flex items-center justify-center h-64 text-muted-foreground">No chart data available</div>;

  const { type, data } = entry;

  if (type === "bar") {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} angle={-30} textAnchor="end" interval={0} />
          <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
          />
          <Bar dataKey="value" fill={NORMAL_COLOR} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (type === "line") {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} angle={-30} textAnchor="end" interval={Math.floor(data.length / 8)} />
          <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={NORMAL_COLOR}
            strokeWidth={2}
            dot={(props) => {
              const { cx, cy, payload } = props;
              if (payload.outlier) {
                return <circle key={props.key} cx={cx} cy={cy} r={4} fill={OUTLIER_COLOR} stroke="white" strokeWidth={1.5} />;
              }
              return <circle key={props.key} cx={cx} cy={cy} r={2} fill={NORMAL_COLOR} />;
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (type === "scatter") {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="name" name="Index" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis dataKey="value" name="Value" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
            cursor={{ strokeDasharray: "3 3" }}
          />
          <Scatter
            data={data}
            shape={(props: { cx?: number; cy?: number; payload?: { outlier?: boolean } }) => {
              const { cx = 0, cy = 0, payload } = props;
              const isOutlier = payload?.outlier;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isOutlier ? 5 : 3}
                  fill={isOutlier ? OUTLIER_COLOR : NORMAL_COLOR}
                  opacity={isOutlier ? 1 : 0.7}
                  stroke={isOutlier ? "#dc2626" : "none"}
                  strokeWidth={isOutlier ? 1 : 0}
                />
              );
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  return null;
}

export function DashboardPage({ result }: DashboardPageProps) {
  const chartableColumns = Object.keys(result.chart_data);
  const [selectedCol, setSelectedCol] = useState<string>(chartableColumns[0] ?? "");

  const totalOutliers = result.columns.reduce((acc, col) => acc + (col.outlier_count ?? 0), 0);
  const avgMissing = result.columns.length
    ? result.columns.reduce((acc, col) => acc + col.missing_pct, 0) / result.columns.length
    : 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dataset Overview</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Statistical analysis and visualization</p>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Rows", value: result.rows.toLocaleString(), icon: Database, color: "text-blue-500" },
          { label: "Total Columns", value: result.columns.length, icon: LayoutGrid, color: "text-purple-500" },
          { label: "Outliers Found", value: totalOutliers, icon: AlertTriangle, color: totalOutliers > 0 ? "text-red-500" : "text-green-500" },
          { label: "Avg Missing", value: `${avgMissing.toFixed(1)}%`, icon: TrendingUp, color: avgMissing > 10 ? "text-yellow-500" : "text-green-500" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card rounded-xl border border-card-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon className={cn("w-4 h-4", color)} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Chart Section */}
      {chartableColumns.length > 0 && (
        <div className="bg-card rounded-xl border border-card-border p-5">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <h2 className="font-semibold text-foreground">Interactive Chart</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {result.chart_data[selectedCol]?.type === "bar" ? "Bar chart — categorical distribution" :
                 result.chart_data[selectedCol]?.type === "line" ? "Line chart — time series trend" :
                 "Scatter plot — numeric values (red = outlier)"}
              </p>
            </div>
            <select
              data-testid="column-selector"
              value={selectedCol}
              onChange={(e) => setSelectedCol(e.target.value)}
              className="text-sm bg-background border border-input rounded-lg px-3 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {chartableColumns.map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>

          <ChartView result={result} selectedCol={selectedCol} />

          {/* Outlier legend */}
          {result.chart_data[selectedCol]?.type !== "bar" && (
            <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span>Normal</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span>Outlier (IQR method)</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Correlations */}
      {result.correlations.length > 0 && (
        <div className="bg-card rounded-xl border border-card-border p-5">
          <h2 className="font-semibold text-foreground mb-3">Top Correlations</h2>
          <div className="space-y-2">
            {result.correlations.slice(0, 6).map((corr) => {
              const absCorr = Math.abs(corr.correlation);
              const color = absCorr > 0.7 ? "bg-blue-500" : absCorr > 0.4 ? "bg-purple-500" : "bg-muted-foreground/40";
              const isPositive = corr.correlation > 0;
              return (
                <div key={`${corr.col1}-${corr.col2}`} className="flex items-center gap-3 text-sm">
                  <div className="flex-1 min-w-0">
                    <span className="text-foreground font-medium truncate">{corr.col1}</span>
                    <span className="text-muted-foreground mx-1.5">↔</span>
                    <span className="text-foreground font-medium truncate">{corr.col2}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", color)}
                        style={{ width: `${absCorr * 100}%` }}
                      />
                    </div>
                    <span className={cn("text-xs font-mono font-semibold w-12 text-right", isPositive ? "text-blue-500" : "text-red-500")}>
                      {corr.correlation.toFixed(3)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Column Stats Grid */}
      <div>
        <h2 className="font-semibold text-foreground mb-3">Column Statistics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {result.columns.map((col) => (
            <StatCard key={col.name} col={col} />
          ))}
        </div>
      </div>
    </div>
  );
}
