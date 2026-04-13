import { BarChart3, Upload, Lightbulb, BrainCircuit } from "lucide-react";
import type { Page } from "@/App";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
  hasData: boolean;
}

const navItems: { id: Page; label: string; icon: React.ElementType; requiresData: boolean }[] = [
  { id: "upload", label: "Upload CSV", icon: Upload, requiresData: false },
  { id: "dashboard", label: "Dashboard", icon: BarChart3, requiresData: true },
  { id: "insights", label: "AI Insights", icon: Lightbulb, requiresData: true },
];

export function Sidebar({ activePage, setActivePage, hasData }: SidebarProps) {
  return (
    <aside className="w-60 flex-shrink-0 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border">
      <div className="p-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <BrainCircuit className="w-4.5 h-4.5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold text-sidebar-foreground leading-tight">DataLens</p>
            <p className="text-xs text-sidebar-foreground/50 leading-tight">ML Decision Support</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-2 py-1.5 mt-1">
          Analysis
        </p>
        {navItems.map(({ id, label, icon: Icon, requiresData }) => {
          const disabled = requiresData && !hasData;
          const active = activePage === id;
          return (
            <button
              key={id}
              data-testid={`nav-${id}`}
              onClick={() => !disabled && setActivePage(id)}
              disabled={disabled}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left",
                active
                  ? "bg-sidebar-primary/20 text-sidebar-primary"
                  : disabled
                  ? "text-sidebar-foreground/30 cursor-not-allowed"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground cursor-pointer"
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <p className="text-xs text-sidebar-foreground/30 text-center">
          Powered by Claude AI + Pandas
        </p>
      </div>
    </aside>
  );
}
