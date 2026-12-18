"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 7: INSPECTION SUMMARY (F08)
// Totals, per-component status, concerns, recommendation.
// The app never declares the bicycle safe to ride.
// v1.1: auto-saves the session report via POST /api/sessions,
// shows recent session history (GET /api/sessions) and offers a
// one-click JSON export for mechanic handoff.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  History,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  componentProgress,
  overallProgress,
  recommendationOf,
  remainingSteps,
  useActiveComponents,
  useFixMate,
  type ComponentStatus,
} from "@/lib/fixmate/store";
import { componentName, useTranslator } from "@/lib/fixmate/localize";
import { COMPONENT_ICONS, DEFAULT_ICON } from "../icons";
import { Chip, GlassPanel, StatusChip } from "../shared";

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "neutral" | "green" | "amber" | "red";
}) {
  const toneClass = {
    neutral: "text-white",
    green: "text-emerald-300",
    amber: "text-amber-300",
    red: "text-red-300",
  }[tone];
  return (
    <div className="rounded-xl border border-white/10 bg-neutral-950/60 p-3 text-center">
      <p className={`text-2xl font-bold ${toneClass}`}>{value}</p>
      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
        {label}
      </p>
    </div>
  );
}

function statusOf(done: number, total: number): ComponentStatus {
  if (done === 0) return "untouched";
  if (done === total) return "done";
  return "partial";
}

export function SummaryScreen() {
  const sessionId = useFixMate((s) => s.sessionId);
  const startedAt = useFixMate((s) => s.startedAt);
  const lang = useFixMate((s) => s.lang);
  const objectTypeId = useFixMate((s) => s.objectTypeId);
  const customObjectName = useFixMate((s) => s.customObjectName);
  const completedSteps = useFixMate((s) => s.completedSteps);
  const concerns = useFixMate((s) => s.concerns);
  const sessionSaved = useFixMate((s) => s.sessionSaved);
  const savingSession = useFixMate((s) => s.savingSession);
  const savedSessionId = useFixMate((s) => s.savedSessionId);
  const history = useFixMate((s) => s.history);
  const saveSession = useFixMate((s) => s.saveSession);
  const fetchHistory = useFixMate((s) => s.fetchHistory);
  const restart = useFixMate((s) => s.restart);
  const backToExplorer = useFixMate((s) => s.backToExplorer);
  const components = useActiveComponents();
  const { tr } = useTranslator();

  // Auto-save once when the summary opens, then refresh history.
  useEffect(() => {
    void saveSession();
    void fetchHistory();
  }, [saveSession, fetchHistory]);

  const overall = overallProgress(completedSteps, components);
  const incomplete = remainingSteps(completedSteps, components);
  const recommendation = recommendationOf(completedSteps, concerns.length, components);
  const durationSec = startedAt > 0 ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : 0;
  const objectLabel =
    objectTypeId === "custom"
      ? customObjectName || "custom object"
      : tr(`object.${objectTypeId}`);

  const exportReport = useMemo(() => {
    return {
      app: "AR FixMate",
      version: "1.3",
      sessionId,
      objectType: objectLabel,
      generatedAt: new Date().toISOString(),
      durationSec,
      language: lang,
      totals: { ...overall, concerns: concerns.length },
      recommendation,
      components: components.map((component) => {
        const progress = componentProgress(completedSteps, component);
        return {
          componentId: component.id,
          component: componentName(lang, component),
          done: progress.done,
          total: progress.total,
          status: statusOf(progress.done, progress.total),
        };
      }),
      completedStepIds: Object.entries(completedSteps)
        .filter(([, done]) => done)
        .map(([id]) => id),
      concerns,
      disclaimer: tr("summary.disclaimer"),
    };
  }, [sessionId, durationSec, lang, overall, concerns, recommendation, completedSteps, tr, components, objectLabel]);

  function downloadReport() {
    try {
      const blob = new Blob([JSON.stringify(exportReport, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${tr("export.filename")}-${sessionId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(tr("summary.export"));
    } catch (error) {
      console.error("[FixMate] export failed:", error);
      toast.error(tr("summary.saveFailed"));
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-bold tracking-[0.25em] text-white sm:text-2xl">
              {tr("summary.title")}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <Chip>{tr("hud.session", { id: sessionId })}</Chip>
            <Chip tone="cyan">{objectLabel}</Chip>
              {savingSession && <Chip tone="cyan">{tr("summary.saving")}</Chip>}
              {!savingSession && sessionSaved && (
                <Chip tone="green">
                  <CheckCircle2 className="h-3 w-3" aria-hidden />
                  {tr("summary.saved")}
                </Chip>
              )}
            </div>
          </div>

          {/* stats */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label={tr("summary.totalItems")} value={overall.total} tone="neutral" />
            <StatTile label={tr("summary.completed")} value={overall.done} tone="green" />
            <StatTile
              label={tr("summary.incomplete")}
              value={incomplete}
              tone={incomplete > 0 ? "red" : "neutral"}
            />
            <StatTile
              label={tr("summary.concerns")}
              value={concerns.length}
              tone={concerns.length > 0 ? "amber" : "neutral"}
            />
          </div>

          {/* per-component results */}
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
              {tr("summary.componentResults")}
            </p>
            <div className="scrollbar-thin mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
              {components.map((component) => {
                const Icon = COMPONENT_ICONS[component.id] ?? DEFAULT_ICON;
                const progress = componentProgress(completedSteps, component);
                const status = statusOf(progress.done, progress.total);
                return (
                  <div
                    key={component.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-neutral-950/50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-white/50" aria-hidden />
                      <span className="text-sm text-white/85">
                        {componentName(lang, component)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-white/40">
                        {progress.done}/{progress.total}
                      </span>
                      <StatusChip status={status} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* user-reported concerns */}
          {concerns.length > 0 && (
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">
                {tr("summary.userConcerns")}
              </p>
              <div className="scrollbar-thin mt-2 max-h-40 space-y-2 overflow-y-auto pr-1">
                {concerns.map((concern) => (
                  <div
                    key={concern.id}
                    className="rounded-lg border-l-4 border-amber-400/70 bg-amber-400/5 px-3 py-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-white/85">
                        {concern.componentName} — {concern.stepTitle}
                      </p>
                      <span className="shrink-0 text-[11px] text-white/40">
                        {new Date(concern.reportedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm italic text-white/55">
                      &ldquo;{concern.note}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* recommendation banner */}
          {incomplete > 0 ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border-l-4 border-red-500 bg-red-500/10 p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden />
              <div>
                <p className="text-sm font-bold tracking-wide text-red-300">
                  {tr("summary.recIncompleteTitle")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">
                  {tr("summary.recIncompleteBody", { n: incomplete })}
                </p>
              </div>
            </div>
          ) : concerns.length > 0 ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border-l-4 border-amber-400 bg-amber-400/10 p-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden />
              <div>
                <p className="text-sm font-bold tracking-wide text-amber-300">
                  {tr("summary.recCautionTitle")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">
                  {tr("summary.recCautionBody")}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-3 rounded-xl border-l-4 border-cyan-400 bg-cyan-400/10 p-4">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" aria-hidden />
              <div>
                <p className="text-sm font-bold tracking-wide text-cyan-300">
                  {tr("summary.recCompleteTitle")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">
                  {tr("summary.recCompleteBody")}
                </p>
              </div>
            </div>
          )}

          {/* disclaimer */}
          <p className="mt-5 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-white/45">
            {tr("summary.disclaimer")}
          </p>

          {/* actions */}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              onClick={restart}
              className="h-12 rounded-full bg-cyan-500 px-7 text-xs font-bold tracking-[0.15em] text-neutral-950 hover:bg-cyan-400"
            >
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
              {tr("summary.restart")}
            </Button>
            <Button
              variant="outline"
              onClick={backToExplorer}
              className="h-12 rounded-full border-white/20 bg-neutral-950/60 px-7 text-xs font-semibold tracking-[0.15em] text-white hover:bg-neutral-800"
            >
              {tr("summary.review")}
            </Button>
            <Button
              variant="outline"
              onClick={downloadReport}
              className="h-12 rounded-full border-cyan-400/40 bg-neutral-950/60 px-7 text-xs font-semibold tracking-[0.15em] text-cyan-200 hover:bg-cyan-400/10"
            >
              <Download className="mr-2 h-4 w-4" aria-hidden />
              {tr("summary.export")}
            </Button>
          </div>

          {/* recent sessions */}
          <div className="mt-6 border-t border-white/10 pt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
              <History className="h-3.5 w-3.5" aria-hidden />
              {tr("summary.history")}
            </p>
            {history.length === 0 ? (
              <p className="mt-2 text-xs text-white/40">{tr("summary.historyEmpty")}</p>
            ) : (
              <div className="scrollbar-thin mt-2 max-h-44 space-y-2 overflow-y-auto pr-1">
                {history.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-neutral-950/50 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-white/60">
                      <Clock className="h-3 w-3 text-white/30" aria-hidden />
                      {new Date(session.createdAt).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-white/40">
                        {session.completedSteps}/{session.totalSteps}
                      </span>
                      {session.concernsCount > 0 && (
                        <Chip tone="amber">{session.concernsCount}</Chip>
                      )}
                      <StatusChip
                        status={
                          session.recommendation === "complete"
                            ? "done"
                            : session.recommendation === "caution"
                              ? "partial"
                              : "untouched"
                        }
                      />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassPanel>
      </motion.div>
    </section>
  );
}
