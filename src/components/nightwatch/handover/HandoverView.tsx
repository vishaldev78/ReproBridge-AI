"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Shift Handover View
// Structured, data-driven shift handover reports. The preview is
// recomputed live from stored records as the supervisor types;
// saving freezes the report into the handover history.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useRef, useState } from "react";
import { format, parseISO, subHours } from "date-fns";
import { ArrowLeftRight, Copy, Eye, FileText, Save } from "lucide-react";

import { useApp } from "@/context/AppContext";
import { generateHandoverReport } from "@/lib/handover-engine";
import {
  handoverFormSchema,
  validateForm,
  type FieldErrors,
} from "@/lib/validation";
import { useToast } from "@/hooks/use-toast";
import type { Handover, ShiftDetails } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  EmptyState,
  SectionHeading,
} from "@/components/nightwatch/shared/primitives";

function buildDefaultShift(): ShiftDetails {
  const now = new Date();
  return {
    outgoingSupervisor: "",
    incomingSupervisor: "",
    shiftStart: format(subHours(now, 8), "yyyy-MM-dd'T'HH:mm"),
    shiftEnd: format(now, "yyyy-MM-dd'T'HH:mm"),
    productionNotes: "",
    safetyNotes: "",
    observations: "",
  };
}

export function HandoverView() {
  const {
    filteredEquipment,
    incidents,
    maintenance,
    handovers,
    matchesLocation,
    addHandover,
    riskMap,
  } = useApp();
  const { toast } = useToast();

  const [form, setForm] = useState<ShiftDetails>(buildDefaultShift);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [lastSaved, setLastSaved] = useState<Handover | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Scope the report to the currently selected factory location.
  const scopedIncidents = useMemo(
    () => incidents.filter((i) => matchesLocation(i.equipmentId)),
    [incidents, matchesLocation]
  );
  const scopedMaintenance = useMemo(
    () => maintenance.filter((m) => matchesLocation(m.equipmentId)),
    [maintenance, matchesLocation]
  );

  // Live report — recomputed from stored records as the form changes.
  const report = useMemo(
    () =>
      generateHandoverReport(
        filteredEquipment,
        scopedIncidents,
        scopedMaintenance,
        form,
        riskMap
      ),
    [filteredEquipment, scopedIncidents, scopedMaintenance, form, riskMap]
  );

  const sortedHandovers = useMemo(
    () => [...handovers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [handovers]
  );

  function setField<K extends keyof ShiftDetails>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handlePreview() {
    const result = validateForm(handoverFormSchema, form);
    if (!result.success) {
      setErrors(result.errors);
      toast({
        title: "Incomplete shift details",
        description:
          "Fix the highlighted fields. The live preview still updates as you type.",
        variant: "destructive",
      });
      return;
    }
    setErrors({});
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    toast({
      title: "Live preview ready",
      description:
        "The report reflects the current shift details and stored records.",
    });
  }

  function handleGenerate() {
    const result = validateForm(handoverFormSchema, form);
    if (!result.success) {
      setErrors(result.errors);
      toast({
        title: "Cannot save handover",
        description: "Fix the highlighted fields, then generate again.",
        variant: "destructive",
      });
      return;
    }
    setErrors({});
    const record = addHandover(form);
    setLastSaved(record);
    toast({
      title: "Handover generated & saved",
      description: `Shift record stored at ${format(new Date(), "HH:mm")}.`,
    });
  }

  async function copyText(text: string) {
    const successToast = () =>
      toast({
        title: "Report copied",
        description: "The handover report is on your clipboard.",
      });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        successToast();
      } else {
        throw new Error("clipboard API unavailable");
      }
    } catch {
      // Fallback for contexts without the async clipboard API.
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!ok) throw new Error("copy command failed");
        successToast();
      } catch {
        toast({
          title: "Clipboard unavailable",
          description:
            "Select the report text in the preview and copy it manually.",
          variant: "destructive",
        });
      }
    }
  }

  const fieldError = (key: string) =>
    errors[key] ? (
      <p className="text-[11px] text-[#f87171]">{errors[key]}</p>
    ) : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* ─── Shift details form ───────────────────────────── */}
        <Card className="nw-card-glow gap-0 border-border/60 bg-[#171722] p-5">
          <SectionHeading
            title="Shift Details"
            description="Both supervisors and the shift window are required. Notes are optional but strongly encouraged."
          />

          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="handover-outgoing"
                  className="text-xs text-muted-foreground"
                >
                  Outgoing supervisor *
                </Label>
                <Input
                  id="handover-outgoing"
                  value={form.outgoingSupervisor}
                  onChange={(e) => setField("outgoingSupervisor", e.target.value)}
                  placeholder="e.g. M. Vasquez"
                  aria-invalid={Boolean(errors.outgoingSupervisor)}
                  className="border-border/60 bg-[#14141f]"
                />
                {fieldError("outgoingSupervisor")}
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="handover-incoming"
                  className="text-xs text-muted-foreground"
                >
                  Incoming supervisor *
                </Label>
                <Input
                  id="handover-incoming"
                  value={form.incomingSupervisor}
                  onChange={(e) => setField("incomingSupervisor", e.target.value)}
                  placeholder="e.g. R. Okafor"
                  aria-invalid={Boolean(errors.incomingSupervisor)}
                  className="border-border/60 bg-[#14141f]"
                />
                {fieldError("incomingSupervisor")}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="handover-shift-start"
                  className="text-xs text-muted-foreground"
                >
                  Shift start *
                </Label>
                <Input
                  id="handover-shift-start"
                  type="datetime-local"
                  value={form.shiftStart}
                  onChange={(e) => setField("shiftStart", e.target.value)}
                  aria-invalid={Boolean(errors.shiftStart)}
                  className="border-border/60 bg-[#14141f] font-mono tabular-nums"
                />
                {fieldError("shiftStart")}
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="handover-shift-end"
                  className="text-xs text-muted-foreground"
                >
                  Shift end *
                </Label>
                <Input
                  id="handover-shift-end"
                  type="datetime-local"
                  value={form.shiftEnd}
                  onChange={(e) => setField("shiftEnd", e.target.value)}
                  aria-invalid={Boolean(errors.shiftEnd)}
                  className="border-border/60 bg-[#14141f] font-mono tabular-nums"
                />
                {fieldError("shiftEnd")}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="handover-production"
                className="text-xs text-muted-foreground"
              >
                Production notes
              </Label>
              <Textarea
                id="handover-production"
                rows={3}
                value={form.productionNotes}
                onChange={(e) => setField("productionNotes", e.target.value)}
                placeholder="Throughput, changeovers, delays…"
                className="resize-none border-border/60 bg-[#14141f]"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="handover-safety"
                className="text-xs text-muted-foreground"
              >
                Safety observations
              </Label>
              <Textarea
                id="handover-safety"
                rows={3}
                value={form.safetyNotes}
                onChange={(e) => setField("safetyNotes", e.target.value)}
                placeholder="Near-misses, blocked walkways, PPE issues…"
                className="resize-none border-border/60 bg-[#14141f]"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="handover-observations"
                className="text-xs text-muted-foreground"
              >
                Additional observations
              </Label>
              <Textarea
                id="handover-observations"
                rows={3}
                value={form.observations}
                onChange={(e) => setField("observations", e.target.value)}
                placeholder="Anything the incoming shift should know…"
                className="resize-none border-border/60 bg-[#14141f]"
              />
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={handlePreview}
                className="border-border/60 bg-[#14141f] hover:bg-[#1c1c28] hover:text-foreground sm:w-44"
              >
                <Eye className="h-4 w-4" aria-hidden />
                Preview Report
              </Button>
              <Button
                type="button"
                onClick={handleGenerate}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Save className="h-4 w-4" aria-hidden />
                Generate &amp; Save Handover
              </Button>
            </div>
          </div>
        </Card>

        {/* ─── Live report preview ──────────────────────────── */}
        <Card
          ref={previewRef}
          className="flex flex-col gap-0 overflow-hidden border-border/60 bg-[#171722] p-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-[#c084fc]">
                Report Preview
              </h2>
              {lastSaved && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 text-[10px] font-medium text-[#4ade80]">
                  <span
                    className="h-1 w-1 rounded-full bg-[#22C55E]"
                    aria-hidden
                  />
                  Saved {format(parseISO(lastSaved.createdAt), "HH:mm")}
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyText(report.summary)}
              aria-label="Copy report to clipboard"
              className="border-border/60 bg-[#14141f] hover:bg-[#1c1c28] hover:text-foreground"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden />
              Copy Report
            </Button>
          </div>

          <div className="max-h-[560px] flex-1 overflow-y-auto">
            {report.sections.map((section) => (
              <section
                key={section.title}
                className="border-b border-border/50 p-4 last:border-0"
                aria-label={section.title}
              >
                <h3 className="text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
                  {section.title}
                </h3>
                <ul className="mt-2 space-y-1">
                  {section.lines.map((line, idx) => (
                    <li
                      key={idx}
                      className="flex gap-2 text-xs text-foreground/85"
                    >
                      <span
                        className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#A855F7]"
                        aria-hidden
                      />
                      <span className="min-w-0 break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="border-t border-border/50 px-4 py-2.5">
            <p className="text-[10px] text-muted-foreground">
              Live preview — updates automatically as shift details change.
            </p>
          </div>
        </Card>
      </div>

      {/* ─── Handover history ───────────────────────────────── */}
      <Card className="nw-card-glow gap-0 border-border/60 bg-[#171722] p-5">
        <SectionHeading
          title="Previous Handovers"
          description="Reports derive exclusively from stored records and your notes — nothing is invented."
          actions={
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/30 bg-[#A855F7]/10 px-2.5 py-0.5 font-mono text-xs tabular-nums text-[#c084fc]"
              aria-label={`${sortedHandovers.length} saved handovers`}
            >
              {sortedHandovers.length}
            </span>
          }
        />

        <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {sortedHandovers.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No handovers saved yet"
              description="Fill in the shift details and generate the first handover report. It will be stored here with a full timestamped summary."
            />
          ) : (
            sortedHandovers.map((handover) => (
              <div
                key={handover.id}
                className="rounded-lg border border-border/50 bg-[#14141f] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <ArrowLeftRight
                      className="h-3.5 w-3.5 shrink-0 text-[#A855F7]"
                      aria-hidden
                    />
                    <span className="truncate text-sm font-medium text-foreground">
                      {handover.outgoingSupervisor || "—"} →{" "}
                      {handover.incomingSupervisor || "—"}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                      {format(parseISO(handover.createdAt), "MMM d, yyyy HH:mm")}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => copyText(handover.generatedSummary)}
                      aria-label="Copy handover report"
                      className="h-7 w-7 text-muted-foreground hover:bg-[#1c1c28] hover:text-foreground"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                  </div>
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  Shift {format(parseISO(handover.shiftStart), "MMM d HH:mm")} –{" "}
                  {format(parseISO(handover.shiftEnd), "HH:mm")}
                </p>

                <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border/50 bg-[#101019] p-3 font-mono text-[11px] leading-relaxed text-foreground/75">
                  {handover.generatedSummary}
                </pre>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
