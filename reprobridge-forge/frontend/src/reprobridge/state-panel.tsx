"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — StatePanel: the 9 required UI states, one
// consistent component so every module degrades honestly.
// ═══════════════════════════════════════════════════════════════

import { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  HelpCircle,
  Inbox,
  Loader2,
  RefreshCw,
  ShieldOff,
  Unplug,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PanelState =
  | "loading"
  | "empty"
  | "error"
  | "success"
  | "permission"
  | "disconnected"
  | "partial"
  | "confirmation"
  | "retry";

export interface StatePanelProps {
  state: PanelState;
  title?: string;
  description?: ReactNode;
  action?: { label: string; onClick: () => void; variant?: "default" | "outline" | "secondary"; disabled?: boolean };
  secondaryAction?: { label: string; onClick: () => void };
  details?: ReactNode;
  className?: string;
  compact?: boolean;
}

const DEFAULTS: Record<PanelState, { title: string; description: string }> = {
  loading: { title: "Loading", description: "Fetching live workspace data…" },
  empty: { title: "Nothing here yet", description: "Create the first item to get started." },
  error: { title: "Something went wrong", description: "An unexpected error occurred." },
  success: { title: "Done", description: "The action completed successfully." },
  permission: {
    title: "Permission required",
    description: "You don't have the required scope for this action.",
  },
  disconnected: {
    title: "Integration not connected",
    description: "This action needs an integration that isn't connected in this environment.",
  },
  partial: {
    title: "Partial results",
    description: "Some information could not be determined — gaps are listed below.",
  },
  confirmation: { title: "Confirm this action", description: "Review the details before continuing." },
  retry: { title: "Action failed", description: "This action can be retried." },
};

export function StatePanel({
  state,
  title,
  description,
  action,
  secondaryAction,
  details,
  className,
  compact,
}: StatePanelProps) {
  const d = DEFAULTS[state];
  const t = title ?? d.title;
  const desc = description ?? d.description;

  const icon = (() => {
    switch (state) {
      case "loading":
        return <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden />;
      case "empty":
        return <Inbox className="h-7 w-7 text-muted-foreground" aria-hidden />;
      case "error":
      case "retry":
        return <AlertTriangle className="h-7 w-7 text-danger" aria-hidden />;
      case "permission":
        return <ShieldOff className="h-7 w-7 text-warning" aria-hidden />;
      case "disconnected":
        return <Unplug className="h-7 w-7 text-warning" aria-hidden />;
      case "partial":
        return <FileWarning className="h-7 w-7 text-warning" aria-hidden />;
      case "confirmation":
        return <HelpCircle className="h-7 w-7 text-primary" aria-hidden />;
      case "success":
        return <CheckCircle2 className="h-7 w-7 text-success" aria-hidden />;
    }
  })();

  return (
    <div
      role={state === "loading" ? "status" : "alert"}
      aria-live={state === "loading" ? "polite" : "assertive"}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed text-center",
        compact ? "gap-2 px-6 py-6" : "gap-3 px-6 py-12",
        className
      )}
    >
      {icon}
      <div>
        <p className={cn("font-semibold", compact ? "text-sm" : "text-base")}>{t}</p>
        {desc ? (
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{desc}</p>
        ) : null}
      </div>
      {details ? <div className="w-full max-w-xl text-sm text-muted-foreground">{details}</div> : null}
      {action || secondaryAction ? (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action ? (
            <Button
              size={compact ? "sm" : "default"}
              variant={action.variant ?? "default"}
              onClick={action.onClick}
              disabled={action.disabled}
            >
              {action.label}
            </Button>
          ) : null}
          {secondaryAction ? (
            <Button size={compact ? "sm" : "default"} variant="outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// Skeleton row helpers used by loading states in views
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 w-full animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}
