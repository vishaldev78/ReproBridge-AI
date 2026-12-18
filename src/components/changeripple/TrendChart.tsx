"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendPoint } from "@changeripple-core/types";

function TrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number | string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const value = payload[0]?.value ?? 0;
  return (
    <div className="rounded-md border border-white/10 bg-[#0D1526] px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-slate-200">Week of {label}</p>
      <p className="mt-0.5 text-slate-400">
        {value} change{value === 1 ? "" : "s"} created
      </p>
    </div>
  );
}

export function TrendChart({ trends }: { trends: TrendPoint[] }) {
  if (trends.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-xs text-slate-500">
        No trend data available yet.
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`Bar chart of changes created per week over the last ${trends.length} weeks`}
      className="h-[220px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={trends} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="crTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
          <Area
            type="monotone"
            dataKey="created"
            stroke="#3B82F6"
            strokeWidth={2}
            fill="url(#crTrendFill)"
            activeDot={{ r: 4, fill: "#3B82F6", stroke: "#0A0F1E" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
