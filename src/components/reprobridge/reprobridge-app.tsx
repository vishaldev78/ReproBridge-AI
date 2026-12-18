"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowRightLeft,
  BadgeCheck,
  BarChart3,
  Bot,
  FlaskConical,
  GitPullRequest,
  Inbox,
  LayoutDashboard,
  Menu,
  Moon,
  ScanSearch,
  Settings2,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useHashRoute, type ViewProps } from "./use-hash-route";
import { cn } from "@/lib/utils";

import { OverviewView } from "./views/overview";
import { InboxView } from "./views/inbox";
import { IntelligenceView } from "./views/intelligence";
import { KitsView } from "./views/kits";
import { KitDetailView } from "./views/kit-detail";
import { BridgeView } from "./views/bridge";
import { PullRequestsView } from "./views/pull-requests";
import { ResolutionView } from "./views/resolution";
import { AnalyticsView } from "./views/analytics";
import { AssistantView } from "./views/assistant";
import { SettingsView } from "./views/settings";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, route: "/overview" },
  { id: "inbox", label: "Support Inbox", icon: Inbox, route: "/inbox" },
  { id: "intelligence", label: "Ticket Intelligence", icon: ScanSearch, route: "/intelligence" },
  { id: "kits", label: "Reproduction Kits", icon: FlaskConical, route: "/kits" },
  { id: "bridge", label: "Engineering Bridge", icon: ArrowRightLeft, route: "/bridge" },
  { id: "pull-requests", label: "Pull Requests", icon: GitPullRequest, route: "/pull-requests" },
  { id: "resolution", label: "Resolution Tracking", icon: BadgeCheck, route: "/resolution" },
  { id: "analytics", label: "Analytics", icon: BarChart3, route: "/analytics" },
  { id: "assistant", label: "Rovo Assistant", icon: Bot, route: "/assistant" },
  { id: "settings", label: "Settings", icon: Settings2, route: "/settings" },
] as const;

function isActive(current: string, route: string): boolean {
  if (route === "/overview") return current === "/overview" || current === "/";
  return current === route || current.startsWith(`${route}/`);
}

const emptySubscribe = () => () => {};
// next-themes: `theme` is undefined during SSR. useSyncExternalStore gives
// false on the server snapshot and true on the client, without setState-in-effect.
function useMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function SidebarContent({ path, navigate, onNavigate }: { path: string; navigate: (to: string) => void; onNavigate?: () => void }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GitPullRequest className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight">ReproBridge AI</p>
          <p className="truncate text-xs text-muted-foreground">Bugs in. Reproductions out.</p>
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {NAV.map((item) => {
          const active = isActive(path, item.route);
          return (
            <button
              key={item.id}
              onClick={() => {
                navigate(item.route);
                onNavigate?.();
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              )}
            >
              <item.icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} aria-hidden />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3">
        {mounted ? (
          <Button
            variant="ghost"
            size="sm"
            className="min-h-[36px] w-full justify-start px-2 text-muted-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="mr-2 h-4 w-4" aria-hidden /> : <Moon className="mr-2 h-4 w-4" aria-hidden />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </Button>
        ) : (
          <div className="h-9" aria-hidden />
        )}
        <p className="mt-2 px-2 text-[11px] leading-4 text-muted-foreground">
          Evidence-backed AI · facts vs hypotheses separated · human-approved writes
        </p>
      </div>
    </div>
  );
}

function TitleFor(path: string): string {
  if (path.startsWith("/intelligence")) return "Ticket Intelligence";
  if (path.startsWith("/kits")) return "Reproduction Kits";
  const item = NAV.find((n) => isActive(path, n.route));
  return item?.label ?? "ReproBridge AI";
}

export function ReproBridgeApp() {
  const { path, navigate } = useHashRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const mounted = useMounted();

  const intelCaseId = path.startsWith("/intelligence/") ? path.split("/")[2] : undefined;
  const kitId = path.startsWith("/kits/") ? path.split("/")[2] : undefined;

  let view: React.ReactNode;
  if (path === "/" || path === "/overview") view = <OverviewView navigate={navigate} />;
  else if (path === "/inbox") view = <InboxView navigate={navigate} />;
  else if (path === "/intelligence") view = <IntelligenceView navigate={navigate} />;
  else if (path.startsWith("/intelligence/")) view = <IntelligenceView navigate={navigate} caseId={intelCaseId} />;
  else if (path === "/kits") view = <KitsView navigate={navigate} />;
  else if (path.startsWith("/kits/")) view = <KitDetailView navigate={navigate} kitId={kitId} />;
  else if (path === "/bridge") view = <BridgeView navigate={navigate} />;
  else if (path === "/pull-requests") view = <PullRequestsView navigate={navigate} />;
  else if (path === "/resolution") view = <ResolutionView navigate={navigate} />;
  else if (path === "/analytics") view = <AnalyticsView navigate={navigate} />;
  else if (path === "/assistant") view = <AssistantView navigate={navigate} />;
  else if (path === "/settings") view = <SettingsView navigate={navigate} />;
  else view = <OverviewView navigate={navigate} />;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:block">
        <SidebarContent path={path} navigate={navigate} />
      </aside>

      {/* Mobile top bar + drawer. The Radix Sheet renders only after client
          mount — SSR'ing it caused a hydration attribute mismatch. */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-12 items-center gap-2 border-b border-border bg-sidebar px-3 md:hidden">
        {mounted ? (
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open navigation menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 bg-sidebar p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SidebarContent path={path} navigate={navigate} onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
        ) : (
          <span className="h-9 w-9" aria-hidden />
        )}
        <span className="text-sm font-semibold">{TitleFor(path)}</span>
      </div>

      {/* Main content */}
      <main id="rb-main" className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:px-6">{view}</div>
      </main>

      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
