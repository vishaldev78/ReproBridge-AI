"use client";

import type { ActivityItem } from "@changeripple-core/types";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

const ACTION_DOT: Record<string, string> = {
  CHANGE_CREATED: "bg-emerald-400",
  DOCUMENT_VERSION_ADDED: "bg-slate-400",
  ANALYSIS_COMPLETED: "bg-blue-400",
  RECOMMENDATION_CREATED: "bg-amber-400",
  CONFIG_CHANGED: "bg-slate-500",
};

const ACTION_LABEL: Record<string, string> = {
  CHANGE_CREATED: "Change created",
  DOCUMENT_VERSION_ADDED: "Document version added",
  ANALYSIS_COMPLETED: "Analysis completed",
  RECOMMENDATION_CREATED: "Recommendation created",
  CONFIG_CHANGED: "Configuration changed",
};

export function ActivityFeed({ entries }: { entries: ActivityItem[] }) {
  if (entries.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-xs text-slate-500">
        No activity recorded yet.
      </p>
    );
  }
  return (
    <ul className="max-h-96 divide-y divide-white/[0.05] overflow-y-auto px-4 py-1">
      {entries.map((entry) => {
        const timeAgo = formatDistanceToNow(new Date(entry.timestamp), {
          addSuffix: true,
        });
        return (
          <li key={entry.id} className="flex gap-3 py-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                ACTION_DOT[entry.action] ?? "bg-slate-500",
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-sm font-medium text-slate-200">
                  {ACTION_LABEL[entry.action] ?? entry.action}
                </span>
                {entry.changeTitle ? (
                  <span className="truncate text-xs text-slate-400">
                    {entry.changeTitle}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">
                {entry.details}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                {entry.actor} · {timeAgo}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
