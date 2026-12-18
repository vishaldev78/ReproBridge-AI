import type { FC, ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  highlighted?: boolean;
  subtitle?: string;
}

const MetricCard: FC<MetricCardProps> = ({
  label,
  value,
  icon,
  highlighted = false,
  subtitle = "Computed from stored data"
}) => (
  <div
    className={`rounded-lg border border-navy-line bg-navy-panel p-4 ${
      highlighted ? "border-l-2 border-l-navy-accent" : ""
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-navy-accentSoft text-blue-400"
      >
        {icon}
      </div>
    </div>
    <p className="mt-2 text-3xl font-semibold text-slate-100">{value.toLocaleString()}</p>
    <p className="mt-2 text-[11px] text-slate-600">{subtitle}</p>
  </div>
);

export { MetricCard };
export type { MetricCardProps };
