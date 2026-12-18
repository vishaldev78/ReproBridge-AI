import type { FC } from "react";
import { EmptyState } from "./EmptyState";
import { InboxIcon } from "./icons";
import { formatDateTime, formatRelativeTime, getInitials } from "../lib/format";
import type { DashboardActivityEntry } from "../types";

interface ActivityFeedProps {
  entries: DashboardActivityEntry[];
}

const ActivityFeed: FC<ActivityFeedProps> = ({ entries }) => {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<InboxIcon className="h-5 w-5" />}
        title="No activity yet"
        description="Actions taken on changes will show up here as they happen."
      />
    );
  }

  return (
    <ul className="divide-y divide-navy-line">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-3 py-3">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-accentSoft text-[11px] font-medium text-blue-300"
          >
            {getInitials(entry.actor)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-300">
              <span className="font-medium text-slate-200">{entry.actor}</span>
              <span> {entry.action}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{entry.details}</p>
            {entry.changeId !== null && (
              <span className="mt-1.5 inline-flex max-w-full items-center truncate rounded border border-navy-line bg-navy-panel2 px-1.5 py-0.5 text-[10px] text-slate-400">
                {entry.changeTitle !== null ? `${entry.changeId} · ${entry.changeTitle}` : entry.changeId}
              </span>
            )}
          </div>
          <time
            dateTime={entry.timestamp}
            title={formatDateTime(entry.timestamp) ?? entry.timestamp}
            className="shrink-0 text-xs text-slate-500"
          >
            {formatRelativeTime(entry.timestamp)}
          </time>
        </li>
      ))}
    </ul>
  );
};

export { ActivityFeed };
