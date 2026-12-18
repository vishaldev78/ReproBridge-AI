import type { FC } from "react";

const STATUS_PILL_STYLES: Record<string, string> = {
  DRAFT: "bg-slate-500/10 text-slate-300 border-slate-400/20",
  IN_REVIEW: "bg-amber-500/10 text-amber-300 border-amber-400/20",
  ANALYZED: "bg-blue-500/10 text-blue-300 border-blue-400/20",
  APPROVED: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
  CLOSED: "bg-gray-500/10 text-gray-400 border-gray-400/20"
};

const FALLBACK_PILL_STYLE = "bg-gray-500/10 text-gray-400 border-gray-400/20";

interface StatusPillProps {
  status: string;
}

const StatusPill: FC<StatusPillProps> = ({ status }) => {
  const style = STATUS_PILL_STYLES[status] ?? FALLBACK_PILL_STYLE;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${style}`}
    >
      {status}
    </span>
  );
};

export { StatusPill };
