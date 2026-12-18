import type { FC } from "react";
import { EmptyState } from "./EmptyState";
import { TrendingUpIcon } from "./icons";
import type { DashboardTrendPoint } from "../types";

interface TrendBarsProps {
  trends: DashboardTrendPoint[];
}

const CHART_HEIGHT_PX = 120;
const MIN_BAR_HEIGHT_PX = 4;

const TrendBars: FC<TrendBarsProps> = ({ trends }) => {
  if (trends.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUpIcon className="h-5 w-5" />}
        title="No trend data yet"
        description="Weekly creation counts will appear here once changes are recorded in the backend."
      />
    );
  }

  const maxCreated = trends.reduce((max, point) => Math.max(max, point.created), 0);
  const safeMax = maxCreated > 0 ? maxCreated : 1;

  return (
    <div
      role="img"
      aria-label={`Bar chart of changes created per week across ${trends.length} weeks. Peak week had ${maxCreated} created.`}
      className="flex items-end gap-2 pt-2"
    >
      {trends.map((point) => {
        const barHeight = Math.max(
          MIN_BAR_HEIGHT_PX,
          Math.round((point.created / safeMax) * CHART_HEIGHT_PX)
        );
        return (
          <div
            key={point.weekStart}
            className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            title={`${point.label} (week of ${point.weekStart}): ${point.created} created`}
          >
            <span className="text-[10px] text-slate-400">{point.created}</span>
            <div className="flex h-[120px] w-full items-end justify-center">
              <div
                className="w-full max-w-[28px] rounded-t bg-navy-accent/70"
                style={{ height: `${barHeight}px` }}
              />
            </div>
            <span className="w-full truncate text-center text-[10px] text-slate-500">
              {point.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export { TrendBars };
