"use client";

import { FileStack, Inbox } from "lucide-react";
import { useMemo, useState } from "react";
import type { ChangeRecordDTO, ChangeStatus } from "@changeripple-core/types";
import { cn } from "@/lib/utils";
import { CategoryPill, SeedTag, StatusPill } from "./primitives";
import { EmptyState } from "./shell";

const FILTERS: Array<{ id: ChangeStatus | "ALL"; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "DRAFT", label: "Draft" },
  { id: "IN_REVIEW", label: "In review" },
  { id: "ANALYZED", label: "Analyzed" },
  { id: "APPROVED", label: "Approved" },
  { id: "CLOSED", label: "Closed" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ChangesView({ changes }: { changes: ChangeRecordDTO[] }) {
  const [filter, setFilter] = useState<ChangeStatus | "ALL">("ALL");

  const filtered = useMemo(
    () =>
      filter === "ALL"
        ? changes
        : changes.filter((change) => change.status === filter),
    [changes, filter],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Change register
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Every stored supplier change. Creation, document upload and version
            comparison arrive in Phase 2-3 — this Phase 1 view is read-only and
            honest about it.
          </p>
        </div>
        <p className="text-[11px] text-slate-600">
          {filtered.length} of {changes.length} shown
        </p>
      </div>

      <div
        role="group"
        aria-label="Filter changes by status"
        className="flex flex-wrap gap-2"
      >
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={cn(
              "min-h-[32px] rounded-full border px-3 py-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400",
              filter === item.id
                ? "border-blue-500/40 bg-blue-500/15 font-medium text-blue-200"
                : "border-white/[0.08] text-slate-400 hover:bg-white/[0.05] hover:text-slate-200",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-[#101828]">
        {changes.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="No changes recorded yet"
            description="Once supplier changes are ingested they will appear here. Nothing is faked in the meantime."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileStack className="h-5 w-5" />}
            title={`No ${item(filter)} changes`}
            description="Try a different status filter."
          />
        ) : (
          <div className="max-h-[520px] overflow-y-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#101828]">
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-4 py-2.5 font-medium">Title</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Supplier</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Component</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Category</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Effective</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((change) => (
                  <tr
                    key={change.id}
                    className="border-b border-white/[0.05] last:border-b-0 hover:bg-white/[0.02]"
                  >
                    <td className="px-4 py-2.5 text-slate-200">
                      <span className="line-clamp-1">{change.title}</span>
                      {change.dataSource === "SYNTHETIC_SEED" ? <SeedTag /> : null}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {change.supplierName}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-400">
                      {change.componentId}
                    </td>
                    <td className="px-4 py-2.5">
                      <CategoryPill category={change.category} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill status={change.status} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {formatDate(change.effectiveDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function item(filter: ChangeStatus | "ALL"): string {
  return filter === "ALL" ? "matched" : filter.toLowerCase();
}
