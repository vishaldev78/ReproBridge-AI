"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Risk Intelligence view
// Explainable, deterministic risk assessments per equipment unit
// plus recurring failure pattern detection over a rolling window.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CircleAlert,
  Info,
  Search,
  ShieldCheck,
} from "lucide-react";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { useApp } from "@/context/AppContext";
import type { Equipment, Incident, RiskAssessment, RiskLevel } from "@/types";
import {
  INCIDENT_CATEGORY_LABELS,
  RISK_LEVEL_LABELS,
} from "@/types";
import { EmptyState, SectionHeading } from "@/components/nightwatch/shared/primitives";
import {
  IncidentStatusBadge,
  RiskLevelBadge,
  SeverityBadge,
} from "@/components/nightwatch/shared/badges";
import { HealthScoreBar } from "@/components/nightwatch/shared/HealthScoreIndicator";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const RISK_LEVELS: RiskLevel[] = ["low", "medium", "high", "critical"];
const WINDOW_OPTIONS = [7, 30, 90] as const;

const RISK_SCORE_COLOR: Record<RiskLevel, string> = {
  low: "#22C55E",
  medium: "#F59E0B",
  high: "#F97316",
  critical: "#EF4444",
};

/** parseISO that never returns a live-throwing Date. */
function safeParse(value: string): Date | null {
  const d = parseISO(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function IntelligenceView() {
  const {
    filteredEquipment,
    incidents,
    matchesLocation,
    healthById,
    riskById,
    recurringPatterns,
  } = useApp();

  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | RiskLevel>("all");
  const [windowDays, setWindowDays] = useState<7 | 30 | 90>(30);
  const [expandedPatternId, setExpandedPatternId] = useState<string | null>(null);

  // ─── Risk assessments: search + risk filter, sorted worst first ─
  const assessments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredEquipment
      .map((unit) => ({ unit, risk: riskById(unit.id) }))
      .filter((entry): entry is { unit: Equipment; risk: RiskAssessment } =>
        Boolean(entry.risk)
      )
      .filter(({ unit, risk }) => {
        if (riskFilter !== "all" && risk.riskLevel !== riskFilter) return false;
        if (!q) return true;
        return (
          unit.name.toLowerCase().includes(q) ||
          unit.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.risk.riskScore - a.risk.riskScore);
  }, [filteredEquipment, riskById, search, riskFilter]);

  // ─── Recurring failure patterns for the selected window ─────────
  const patterns = useMemo(
    () =>
      recurringPatterns(windowDays).filter((p) =>
        matchesLocation(p.equipmentId)
      ),
    [recurringPatterns, windowDays, matchesLocation]
  );

  const incidentMap = useMemo(
    () => new Map(incidents.map((i) => [i.id, i])),
    [incidents]
  );

  const windowSelect = (
    <Select
      value={String(windowDays)}
      onValueChange={(v) => setWindowDays(Number(v) as 7 | 30 | 90)}
    >
      <SelectTrigger
        aria-label="Recurring pattern window"
        className="w-full sm:w-[210px]"
        size="sm"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {WINDOW_OPTIONS.map((d) => (
          <SelectItem key={d} value={String(d)}>
            Recurring window: {d} days
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <section className="space-y-6" aria-label="Risk intelligence">
      {/* ─── Disclaimer banner ─────────────────────────────────── */}
      <div className="flex gap-3 rounded-xl border border-[#A855F7]/25 bg-[#A855F7]/5 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#c084fc]" aria-hidden />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Risk assessments are deterministic, explainable indicators computed
          from recorded incidents, maintenance and equipment status. They are
          heuristic operational signals — not machine-failure predictions.
        </p>
      </div>

      {/* ─── Controls row ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search equipment by name or location…"
            aria-label="Search equipment by name or location"
            className="pl-9"
          />
        </div>
        <Select
          value={riskFilter}
          onValueChange={(v) => setRiskFilter(v as "all" | RiskLevel)}
        >
          <SelectTrigger
            aria-label="Filter by risk level"
            className="w-full sm:w-[170px]"
            size="sm"
          >
            <SelectValue placeholder="All Risk Levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Risk Levels</SelectItem>
            {RISK_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {RISK_LEVEL_LABELS[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {windowSelect}
        <p className="shrink-0 whitespace-nowrap text-xs text-muted-foreground sm:ml-auto">
          {assessments.length} units assessed
        </p>
      </div>

      {/* ─── Risk assessment cards ─────────────────────────────── */}
      {assessments.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No equipment matches"
          description="All monitored units are low risk or no units registered in this zone."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {assessments.map(({ unit, risk }) => {
            const health = healthById(unit.id);
            const solid = risk.riskLevel === "critical" || risk.riskLevel === "high";
            const reasonIconColor =
              risk.riskLevel === "critical" ? "text-[#EF4444]" : "text-[#F59E0B]";
            return (
              <Card
                key={unit.id}
                className="border-border/60 bg-[#171722] transition-colors hover:border-[#A855F7]/30"
              >
                <CardContent className="space-y-3 p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {unit.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {unit.location}
                      </p>
                    </div>
                    <RiskLevelBadge
                      level={risk.riskLevel}
                      solid={solid}
                      className="shrink-0"
                    />
                  </div>

                  {/* Score + health */}
                  <div className="space-y-2.5 rounded-lg border border-border/60 bg-[#14141f] p-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Risk Score
                      </p>
                      <p
                        className="mt-1 font-mono text-3xl font-semibold leading-none tabular-nums"
                        style={{ color: RISK_SCORE_COLOR[risk.riskLevel] }}
                      >
                        {risk.riskScore}
                        <span className="ml-1 text-xs font-medium text-muted-foreground">
                          /100
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Health
                      </span>
                      {health ? (
                        <HealthScoreBar health={health} className="flex-1" />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </div>

                  {/* Reasons */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#c084fc]">
                      Why This Level
                    </p>
                    {risk.reasons.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No risk factors recorded.
                      </p>
                    ) : (
                      risk.reasons.map((reason, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <CircleAlert
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${reasonIconColor}`}
                            aria-hidden
                          />
                          <p className="text-xs leading-snug text-foreground/90">
                            {reason}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Recommendations */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      Recommended Actions
                    </p>
                    {risk.recommendations.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No recommendations recorded.
                      </p>
                    ) : (
                      risk.recommendations.map((rec, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <ArrowRight
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]"
                            aria-hidden
                          />
                          <p className="text-xs leading-snug text-muted-foreground">
                            {rec}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-[10px] text-muted-foreground">
                    <span>
                      Assessed{" "}
                      {safeParse(risk.assessedAt)
                        ? formatDistanceToNowStrict(safeParse(risk.assessedAt) as Date, {
                            addSuffix: true,
                          })
                        : "recently"}
                    </span>
                    <span className="font-mono tabular-nums">
                      {safeParse(risk.assessedAt)
                        ? format(safeParse(risk.assessedAt) as Date, "MMM d, yyyy")
                        : "—"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─── Recurring failure detection ───────────────────────── */}
      <Card className="border-border/60 bg-[#171722]">
        <CardContent className="space-y-4 p-5">
          <SectionHeading
            title="Recurring Failure Detection"
            description="3+ incidents of the same category on the same unit within the selected window"
            actions={windowSelect}
          />

          {patterns.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No recurring patterns detected"
              description="No category has 3+ incidents on one unit within this window."
            />
          ) : (
            <div className="space-y-3">
              {patterns.map((pattern) => {
                const patternKey = `${pattern.equipmentId}-${pattern.category}`;
                const expanded = expandedPatternId === patternKey;
                const matching = pattern.incidentIds
                  .map((id) => incidentMap.get(id))
                  .filter((i): i is Incident => Boolean(i))
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                return (
                  <div
                    key={patternKey}
                    className="rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/5 p-3"
                  >
                    <div className="flex gap-3">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-medium text-foreground">
                            {pattern.equipmentName}
                          </span>
                          <span className="rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#fbbf24]">
                            {pattern.count} occurrences
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {INCIDENT_CATEGORY_LABELS[pattern.category]}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          First:{" "}
                          {safeParse(pattern.firstAt)
                            ? format(safeParse(pattern.firstAt) as Date, "MMM d")
                            : "—"}{" "}
                          · Last:{" "}
                          {safeParse(pattern.lastAt)
                            ? format(safeParse(pattern.lastAt) as Date, "MMM d")
                            : "—"}{" "}
                          · Window: {pattern.windowDays} days
                        </p>
                        <p className="text-xs text-foreground/80">
                          {pattern.recommendation}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPatternId(expanded ? null : patternKey)
                          }
                          aria-expanded={expanded}
                          className="rounded text-xs text-[#c084fc] hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#A855F7]/50"
                        >
                          View matching incidents ({matching.length})
                        </button>
                        {expanded && (
                          <div className="space-y-2 rounded-md border border-border/60 bg-[#14141f] p-2.5">
                            {matching.length === 0 ? (
                              <p className="text-xs text-muted-foreground">
                                Matching incidents are no longer available.
                              </p>
                            ) : (
                              matching.map((incident) => (
                                <div
                                  key={incident.id}
                                  className="flex flex-wrap items-center gap-2 text-xs"
                                >
                                  <SeverityBadge severity={incident.severity} />
                                  <IncidentStatusBadge status={incident.status} />
                                  <span className="min-w-0 flex-1 truncate text-foreground/90">
                                    {incident.title}
                                  </span>
                                  <span className="font-mono tabular-nums text-muted-foreground">
                                    {safeParse(incident.createdAt)
                                      ? format(
                                          safeParse(incident.createdAt) as Date,
                                          "MMM d, yyyy"
                                        )
                                      : "—"}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[10px] text-muted-foreground">
            A recurring pattern does not prove a future failure — it highlights
            repeated operational stress worth investigating.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
