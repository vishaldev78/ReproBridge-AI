"use client";

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type {
  ChangeRecordDTO,
  DashboardMetrics,
  ResolverResult,
} from "@changeripple-core/types";
import { ChangesView } from "./ChangesView";
import { OverviewView } from "./OverviewView";
import { PlaceholderView } from "./PlaceholderView";
import {
  AppFooter,
  AppHeader,
  AppSidebar,
  DashboardError,
  DashboardSkeleton,
  MobileNav,
  VIEWS,
  type ViewId,
} from "./shell";

// ─────────────────────────────────────────────────────────────────
// ChangeRipple AI — local preview harness of the Forge app.
// Talks to the Next.js API routes, which run the SAME pure domain
// core as the Forge resolvers (changeripple-ai/src/core).
// The Forge production target swaps the data source for the resolver
// invoke() calls — the UI contract stays identical.
// ─────────────────────────────────────────────────────────────────

type MetricsResponse = ResolverResult<{ metrics: DashboardMetrics }>;
type ChangesResponse = ResolverResult<{ changes: ChangeRecordDTO[] }>;

async function fetchEnvelope<T extends { ok: boolean; message?: string }>(
  url: string,
): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`API returned a non-JSON response (HTTP ${response.status}).`);
  }
  const envelope = body as T;
  if (!response.ok || envelope.ok !== true) {
    throw new Error(
      envelope.message ?? `API request failed (HTTP ${response.status}).`,
    );
  }
  return envelope;
}

function useDashboardData() {
  const metricsQuery = useQuery({
    queryKey: ["changeripple", "metrics"],
    queryFn: () =>
      fetchEnvelope<MetricsResponse>("/api/changeripple/metrics"),
  });
  const changesQuery = useQuery({
    queryKey: ["changeripple", "changes"],
    queryFn: () =>
      fetchEnvelope<ChangesResponse>("/api/changeripple/changes"),
  });
  return { metricsQuery, changesQuery };
}

function Dashboard() {
  const [view, setView] = useState<ViewId>("overview");
  const { metricsQuery, changesQuery } = useDashboardData();

  const retry = useCallback(() => {
    void metricsQuery.refetch();
    void changesQuery.refetch();
  }, [metricsQuery, changesQuery]);

  const activeView = VIEWS.find((item) => item.id === view) ?? VIEWS[0];

  let content: React.ReactNode;
  if (metricsQuery.isPending) {
    content = <DashboardSkeleton />;
  } else if (metricsQuery.isError) {
    content = (
      <DashboardError
        message={
          metricsQuery.error instanceof Error
            ? metricsQuery.error.message
            : "Unknown error while loading metrics."
        }
        onRetry={retry}
      />
    );
  } else {
    const metrics = metricsQuery.data.metrics;
    switch (view) {
      case "overview":
        content = <OverviewView metrics={metrics} />;
        break;
      case "changes":
        content = (
          <ChangesView changes={changesQuery.data?.changes ?? []} />
        );
        break;
      default:
        content = <PlaceholderView view={activeView} />;
        break;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0F1E] text-slate-200">
      <div className="flex flex-1 items-stretch">
        <AppSidebar active={view} onSelect={setView} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <MobileNav active={view} onSelect={setView} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-6xl">{content}</div>
          </main>
          <AppFooter />
        </div>
      </div>
    </div>
  );
}

export function ChangeRippleApp() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}
