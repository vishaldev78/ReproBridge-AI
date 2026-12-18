"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Error boundary
// Catches render-time crashes inside the experience and shows a
// glass-panel fallback with a reload action, instead of a blank
// screen. (Event-handler and async errors are caught separately
// by try/catch in the store and tour orchestrator.)
// ═══════════════════════════════════════════════════════════════

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FixMateErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[FixMate] render error:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-neutral-900/90 p-6 text-center shadow-2xl">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-400" aria-hidden />
          <h1 className="mt-3 text-sm font-bold tracking-[0.15em] text-red-300">
            EXPERIENCE ERROR
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            AR FixMate hit an unexpected error and paused the session.
          </p>
          <p className="mt-2 truncate text-[11px] text-white/40">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-cyan-500 px-6 text-xs font-bold tracking-[0.15em] text-neutral-950 hover:bg-cyan-400"
          >
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
            RELOAD EXPERIENCE
          </button>
        </div>
      </div>
    );
  }
}
