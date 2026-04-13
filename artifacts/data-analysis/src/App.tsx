import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/Sidebar";
import { UploadPage } from "@/pages/UploadPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { InsightsPage } from "@/pages/InsightsPage";
import type { AnalysisResult } from "@/types";

const queryClient = new QueryClient();

export type Page = "upload" | "dashboard" | "insights";

function App() {
  const [activePage, setActivePage] = useState<Page>("upload");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setAnalysisResult(result);
    setActivePage("dashboard");
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex h-screen bg-background overflow-hidden">
          <Sidebar
            activePage={activePage}
            setActivePage={setActivePage}
            hasData={!!analysisResult}
          />
          <main className="flex-1 overflow-y-auto">
            {activePage === "upload" && (
              <UploadPage onAnalysisComplete={handleAnalysisComplete} />
            )}
            {activePage === "dashboard" && analysisResult && (
              <DashboardPage result={analysisResult} />
            )}
            {activePage === "insights" && analysisResult && (
              <InsightsPage summary={analysisResult.summary_for_ai} />
            )}
            {(activePage === "dashboard" || activePage === "insights") && !analysisResult && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <p className="text-muted-foreground">Upload a CSV file first to see analysis</p>
                  <button
                    onClick={() => setActivePage("upload")}
                    className="mt-4 text-primary underline cursor-pointer"
                  >
                    Go to Upload
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
