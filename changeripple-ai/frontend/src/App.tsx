import { useCallback, useEffect, useState } from "react";
import type { FC, ReactNode } from "react";
import { invoke } from "@forge/bridge";
import { MetricCard } from "./components/MetricCard";
import { StatusPill } from "./components/StatusPill";
import { TrendBars } from "./components/TrendBars";
import { ActivityFeed } from "./components/ActivityFeed";
import { EmptyState } from "./components/EmptyState";
import {
  AlertTriangleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  InboxIcon,
  LayersIcon,
  NetworkIcon,
  PulseIcon
} from "./components/icons";
import { formatDateTime, formatDate } from "./lib/format";
import type {
  ChangeRow,
  DashboardActivityEntry,
  DashboardMetrics,
  DashboardMetricsResponse,
  DashboardTotals
} from "./types";

type DashboardView = "loading" | "error" | "success";

interface MetricCardConfig {
  key: keyof DashboardTotals;
  label: string;
  icon: ReactNode;
  highlighted?: boolean;
}

interface NavItemConfig {
  label: string;
  enabled: boolean;
  phase: number | null;
}

const NAV_ITEMS: NavItemConfig[] = [
  { label: "Overview", enabled: true, phase: null },
  { label: "Changes", enabled: false, phase: 2 },
  { label: "New Change", enabled: false, phase: 2 },
  { label: "Impact Analysis", enabled: false, phase: 5 },
  { label: "Risk Reports", enabled: false, phase: 6 },
  { label: "Action Center", enabled: false, phase: 7 },
  { label: "Integrations", enabled: false, phase: 4 },
  { label: "Settings", enabled: false, phase: 2 }
];

const describeInvokeFailure = (resolverName: string, reason: unknown): string => {
  if (reason instanceof Error && reason.message.length > 0) {
    return `${resolverName} failed: ${reason.message}`;
  }
  if (typeof reason === "string" && reason.length > 0) {
    return `${resolverName} failed: ${reason}`;
  }
  return `${resolverName} failed. The Forge backend resolver did not return a response.`;
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const normalizeMetricsPayload = (payload: DashboardMetricsResponse): DashboardMetrics | null => {
  if (payload === null || typeof payload !== "object") {
    return null;
  }
  const metrics: unknown = payload.metrics;
  if (metrics === null || typeof metrics !== "object") {
    return null;
  }
  const candidate = metrics as DashboardMetrics;
  const totals: unknown = candidate.totals;
  if (totals === null || typeof totals !== "object") {
    return null;
  }
  const requiredTotalKeys: Array<keyof DashboardTotals> = [
    "changes",
    "analyzed",
    "highPriority",
    "pendingReviews",
    "impactedProjects",
    "actionsPendingApproval"
  ];
  for (const key of requiredTotalKeys) {
    if (!isFiniteNumber((totals as DashboardTotals)[key])) {
      return null;
    }
  }
  if (
    !Array.isArray(candidate.trends) ||
    !Array.isArray(candidate.statusBreakdown) ||
    !Array.isArray(candidate.recentActivity)
  ) {
    return null;
  }
  return candidate;
};

const Sidebar: FC = () => (
  <nav
    aria-label="Primary navigation"
    className="hidden w-56 shrink-0 flex-col border-r border-navy-line bg-navy-panel2 md:flex"
  >
    <div className="flex items-center gap-2 px-4 py-4">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-accent text-sm font-bold text-white"
      >
        CR
      </span>
      <span className="text-sm font-semibold text-slate-200">ChangeRipple AI</span>
    </div>
    <ul className="mt-2 flex-1 space-y-1 px-2">
      {NAV_ITEMS.map((item) =>
        item.enabled ? (
          <li key={item.label}>
            <button
              type="button"
              aria-current="page"
              className="w-full rounded-md bg-navy-accentSoft px-3 py-2 text-left text-sm font-medium text-blue-300 outline-none focus-visible:ring-2 focus-visible:ring-navy-accent"
            >
              {item.label}
            </button>
          </li>
        ) : (
          <li key={item.label}>
            <button
              type="button"
              disabled
              title={`Phase ${item.phase} scope — not implemented yet`}
              className="w-full cursor-not-allowed rounded-md px-3 py-2 text-left text-sm text-slate-500"
            >
              {item.label}
            </button>
          </li>
        )
      )}
    </ul>
    <div className="border-t border-navy-line px-4 py-3">
      <p className="text-[11px] leading-4 text-slate-500">
        Phase 1 prototype. Disabled items ship in later phases.
      </p>
    </div>
  </nav>
);

const Header: FC = () => (
  <header className="border-b border-navy-line bg-navy-panel2 px-4 py-4 sm:px-6 lg:px-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-slate-100">ChangeRipple AI</h1>
          <span className="rounded-full border border-navy-line bg-navy-accentSoft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-blue-300">
            Forge app
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          One change can affect everything. Know the impact before it happens.
        </p>
      </div>
    </div>
  </header>
);

const LoadingSkeleton: FC = () => (
  <>
    <p role="status" className="sr-only">
      Loading dashboard data from the Forge backend
    </p>
    <div aria-hidden="true" className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="rounded-lg border border-navy-line bg-navy-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="h-3 w-28 rounded bg-white/10" />
              <div className="h-8 w-8 rounded-md bg-white/5" />
            </div>
            <div className="mt-3 h-8 w-16 rounded bg-white/10" />
            <div className="mt-3 h-2 w-36 rounded bg-white/5" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-navy-line bg-navy-panel p-4 lg:col-span-2">
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="mt-6 flex h-[120px] items-end gap-2">
            {[40, 72, 56, 96, 64, 88, 48, 80, 60, 100, 52, 76].map((height, index) => (
              <div
                key={index}
                className="w-full max-w-[28px] flex-1 rounded-t bg-white/5"
                style={{ height: `${height}px` }}
              />
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-navy-line bg-navy-panel p-4">
          <div className="h-3 w-28 rounded bg-white/10" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-6 w-full rounded bg-white/5" />
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-lg border border-navy-line bg-navy-panel p-4">
        <div className="h-3 w-36 rounded bg-white/10" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="h-6 w-full rounded bg-white/5" />
          ))}
        </div>
      </div>
    </div>
  </>
);

interface ErrorBannerProps {
  message: string;
  onRetry: () => void;
}

const ErrorBanner: FC<ErrorBannerProps> = ({ message, onRetry }) => (
  <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-red-500/10 text-red-400"
      >
        <AlertTriangleIcon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-red-200">Dashboard data could not be loaded</h2>
        <p className="mt-1 break-words text-sm text-red-200/80">{message}</p>
        <p className="mt-2 text-xs leading-5 text-red-200/60">
          This dashboard renders live data from the Forge backend only. No sample data is shown
          while the resolvers are unavailable.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center justify-center rounded-md border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-sm font-medium text-red-100 outline-none transition-colors hover:bg-red-500/30 focus-visible:ring-2 focus-visible:ring-red-400"
        >
          Retry
        </button>
      </div>
    </div>
  </div>
);

const CategoryPill: FC<{ category: string }> = ({ category }) => (
  <span className="inline-flex items-center rounded-full border border-navy-line bg-navy-panel2 px-2 py-0.5 text-[11px] text-slate-300">
    {category}
  </span>
);

interface ChangesTableCardProps {
  changes: ChangeRow[] | null;
  error: string | null;
  onRetry: () => void;
}

const ChangesTableCard: FC<ChangesTableCardProps> = ({ changes, error, onRetry }) => {
  let body: ReactNode;
  if (error !== null) {
    body = (
      <EmptyState
        icon={<InboxIcon className="h-5 w-5" />}
        title="Recent changes unavailable"
        description={error}
      />
    );
  } else if (changes === null) {
    body = (
      <EmptyState
        icon={<InboxIcon className="h-5 w-5" />}
        title="Recent changes unavailable"
        description="Change data could not be loaded from the Forge backend."
      />
    );
  } else if (changes.length === 0) {
    body = (
      <EmptyState
        icon={<InboxIcon className="h-5 w-5" />}
        title="No changes recorded yet"
        description="Once changes are ingested from your suppliers they will appear in this table."
      />
    );
  } else {
    body = (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-navy-line text-[11px] uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-4 py-2 font-medium">
                Title
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Supplier
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Component
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Effective date
              </th>
            </tr>
          </thead>
          <tbody>
            {changes.map((change) => (
              <tr
                key={change.id}
                className="border-b border-navy-line last:border-b-0 hover:bg-navy-panel2"
              >
                <td className="px-4 py-2.5 text-slate-200">{change.title}</td>
                <td className="px-4 py-2.5 text-slate-400">{change.supplierName}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-400">
                  {change.componentId}
                </td>
                <td className="px-4 py-2.5">
                  <CategoryPill category={change.category} />
                </td>
                <td className="px-4 py-2.5">
                  <StatusPill status={change.status} />
                </td>
                <td className="px-4 py-2.5 text-slate-400">{formatDate(change.effectiveDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section aria-label="Recent changes" className="rounded-lg border border-navy-line bg-navy-panel">
      <div className="flex items-center justify-between border-b border-navy-line px-4 py-3">
        <div>
          <h3 className="text-sm font-medium text-slate-200">Recent changes</h3>
          <p className="text-xs text-slate-500">
            Supplier change requests synced into the Forge backend.
          </p>
        </div>
        {changes !== null && error === null && (
          <span className="text-xs text-slate-500">{changes.length} shown</span>
        )}
      </div>
      {body}
      {error !== null && (
        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center rounded-md border border-navy-line bg-navy-panel2 px-3 py-1.5 text-sm font-medium text-slate-300 outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-navy-accent"
          >
            Retry
          </button>
        </div>
      )}
    </section>
  );
};

interface DashboardProps {
  metrics: DashboardMetrics;
  changes: ChangeRow[] | null;
  changesError: string | null;
  onRetry: () => void;
}

const Dashboard: FC<DashboardProps> = ({ metrics, changes, changesError, onRetry }) => {
  const { totals } = metrics;
  const metricCards: MetricCardConfig[] = [
    { key: "changes", label: "Total changes", icon: <LayersIcon className="h-4 w-4" /> },
    { key: "analyzed", label: "Analyzed changes", icon: <PulseIcon className="h-4 w-4" /> },
    {
      key: "highPriority",
      label: "High priority",
      icon: <AlertTriangleIcon className="h-4 w-4" />,
      highlighted: true
    },
    { key: "pendingReviews", label: "Pending reviews", icon: <ClockIcon className="h-4 w-4" /> },
    {
      key: "impactedProjects",
      label: "Impacted projects",
      icon: <NetworkIcon className="h-4 w-4" />
    },
    {
      key: "actionsPendingApproval",
      label: "Actions pending approval",
      icon: <ClipboardCheckIcon className="h-4 w-4" />,
      highlighted: true
    }
  ];
  const generatedLabel = formatDateTime(metrics.generatedAt);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">ChangeRipple Command Center</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Live snapshot of supplier changes and the projects they ripple into.
          </p>
        </div>
        {generatedLabel !== null && (
          <p className="text-[11px] text-slate-600">Metrics generated {generatedLabel}</p>
        )}
      </div>

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {metricCards.map((card) => (
          <MetricCard
            key={card.key}
            label={card.label}
            value={totals[card.key]}
            icon={card.icon}
            highlighted={card.highlighted}
          />
        ))}
      </section>

      <section
        aria-label="Creation trend and status breakdown"
        className="grid gap-4 lg:grid-cols-3"
      >
        <div className="rounded-lg border border-navy-line bg-navy-panel p-4 lg:col-span-2">
          <h3 className="text-sm font-medium text-slate-200">Creation trend</h3>
          <p className="text-xs text-slate-500">Changes created per week, computed from stored data.</p>
          <div className="mt-3">
            <TrendBars trends={metrics.trends} />
          </div>
        </div>
        <div className="rounded-lg border border-navy-line bg-navy-panel p-4">
          <h3 className="text-sm font-medium text-slate-200">Status breakdown</h3>
          <p className="text-xs text-slate-500">Current status of all tracked changes.</p>
          <div className="mt-3">
            {metrics.statusBreakdown.length === 0 ? (
              <EmptyState
                icon={<LayersIcon className="h-5 w-5" />}
                title="No statuses to show"
                description="Status counts will appear once changes are recorded."
              />
            ) : (
              <ul className="space-y-2">
                {metrics.statusBreakdown.map((item) => (
                  <li
                    key={item.status}
                    className="flex items-center justify-between rounded-md border border-navy-line bg-navy-panel2 px-3 py-2"
                  >
                    <StatusPill status={item.status} />
                    <span className="text-sm text-slate-300">{item.count.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <ChangesTableCard changes={changes} error={changesError} onRetry={onRetry} />

      <section
        aria-label="Recent activity"
        className="rounded-lg border border-navy-line bg-navy-panel px-4 py-3"
      >
        <div className="border-b border-navy-line pb-3">
          <h3 className="text-sm font-medium text-slate-200">Recent activity</h3>
          <p className="text-xs text-slate-500">Audit trail of what happened and when.</p>
        </div>
        <ActivityFeed entries={metrics.recentActivity} />
      </section>
    </div>
  );
};

const App: FC = () => {
  const [view, setView] = useState<DashboardView>("loading");
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [changes, setChanges] = useState<ChangeRow[] | null>(null);
  const [changesError, setChangesError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async (): Promise<void> => {
      setView("loading");
      setMetrics(null);
      setChanges(null);
      setChangesError(null);
      setErrorMessage("");

      const [metricsResult, changesResult] = await Promise.allSettled([
        invoke<DashboardMetricsResponse>("getDashboardMetrics"),
        invoke<unknown>("getChanges", {})
      ]);

      if (cancelled) {
        return;
      }

      if (metricsResult.status === "rejected") {
        setErrorMessage(describeInvokeFailure("getDashboardMetrics", metricsResult.reason));
        setView("error");
        return;
      }

      const normalizedMetrics = normalizeMetricsPayload(metricsResult.value);
      if (normalizedMetrics === null) {
        setErrorMessage(
          'The "getDashboardMetrics" resolver responded, but the payload did not match the expected metrics contract.'
        );
        setView("error");
        return;
      }

      setMetrics(normalizedMetrics);

      if (changesResult.status === "fulfilled") {
        const changesEnvelope = changesResult.value as
          | { ok?: boolean; changes?: ChangeRow[]; message?: string }
          | undefined;
        if (changesEnvelope && changesEnvelope.ok === true && Array.isArray(changesEnvelope.changes)) {
          setChanges(changesEnvelope.changes);
        } else {
          setChangesError(
            'The "getChanges" resolver responded, but the payload did not match the { ok, changes } contract.' +
              (changesEnvelope && changesEnvelope.message
                ? ` Resolver message: ${changesEnvelope.message}`
                : "")
          );
        }
      } else {
        setChangesError(describeInvokeFailure("getChanges", changesResult.reason));
      }

      setView("success");
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const handleRetry = useCallback((): void => {
    setReloadToken((token) => token + 1);
  }, []);

  return (
    <div className="min-h-screen bg-navy-base text-slate-200">
      <div className="mx-auto flex min-h-screen w-full max-w-[1400px]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
            {view === "loading" && <LoadingSkeleton />}
            {view === "error" && <ErrorBanner message={errorMessage} onRetry={handleRetry} />}
            {view === "success" && metrics !== null && (
              <Dashboard
                metrics={metrics}
                changes={changes}
                changesError={changesError}
                onRetry={handleRetry}
              />
            )}
          </main>
          <footer className="border-t border-navy-line px-4 py-3 sm:px-6 lg:px-8">
            <p className="text-[11px] text-slate-600">
              ChangeRipple AI — Codegeist 2026 prototype (Phase 1) • Forge Custom UI build
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};

export { App };
