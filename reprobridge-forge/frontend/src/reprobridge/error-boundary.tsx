import { Component, type ErrorInfo, type ReactNode } from "react";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — top-level crash boundary.
//
// A render crash inside a Custom UI iframe otherwise shows as a
// fully blank panel (React unmounts the root). This boundary keeps
// the failure VISIBLE and copyable so issues can be diagnosed from
// the user's screen instead of silence — consistent with the app's
// honest-states policy. Backend data is never lost: storage is
// scoped server-side and unrelated to the UI tree.
// ═══════════════════════════════════════════════════════════════

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
  info: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: "" };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({ info: info.componentStack ?? "" });
    // Client-side crash — surfaced on screen below (also to devtools).
    console.error("[reprobridge] render crash:", error, info.componentStack);
  }

  render(): ReactNode {
    const { error, info } = this.state;
    if (!error) return this.props.children;

    const details = `${error.message}\n${info.trim() || error.stack || ""}`;

    return (
      <div className="min-h-dvh bg-background p-4 text-foreground md:p-6">
        <div className="mx-auto max-w-2xl space-y-4 rounded-lg border border-danger/40 bg-card p-6">
          <h1 className="text-lg font-semibold">The interface hit an unexpected error</h1>
          <p className="text-sm text-muted-foreground">
            Your data is safe — it lives on the backend, not in this screen.
            Reload to continue. If it repeats, press &quot;Copy details&quot; and share the text.
          </p>
          <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-xs">
            {details}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => window.location.reload()}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
            >
              Reload
            </button>
            <button
              onClick={() => void navigator.clipboard?.writeText(details).catch(() => undefined)}
              className="rounded-md border border-border px-3 py-2 text-sm font-medium"
            >
              Copy details
            </button>
          </div>
        </div>
      </div>
    );
  }
}
