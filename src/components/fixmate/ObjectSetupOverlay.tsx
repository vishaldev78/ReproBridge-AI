"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Object setup wizard (v1.3 Universal Inspection Engine)
// Shown right after a photo upload:
//   Step 1 — "What object is this?" → template cards
//            (bicycle / motorcycle / scooter / something else)
//   Step 2 — custom mode: name the object + name the parts
//            (each part gets the universal 4-step checklist)
// Choosing a template hands over to the anchor placement wizard.
// Honest scope: templates are static content; custom parts are
// user-defined — no automatic object recognition anywhere.
// ═══════════════════════════════════════════════════════════════

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Armchair,
  BatteryCharging,
  Bike,
  Boxes,
  CircleDot,
  Disc3,
  Lightbulb,
  Link2,
  MoveHorizontal,
  Plus,
  SquareStack,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  templateComponents,
  totalStepsOf,
  type TemplateId,
} from "@/lib/fixmate/data";
import { useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";

const MAX_PARTS = 8;

const TEMPLATE_ICONS: Record<TemplateId, typeof Bike> = {
  bicycle: Bike,
  motorcycle: Disc3,
  scooter: BatteryCharging,
};

const CUSTOM_STEP_ICONS = [
  SquareStack,
  CircleDot,
  CircleDot,
  Disc3,
  MoveHorizontal,
  Link2,
  Lightbulb,
  Armchair,
];

type SetupStage = "pick" | "custom";

function TemplateCard({
  icon: Icon,
  title,
  note,
  onClick,
}: {
  icon: typeof Bike;
  title: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-neutral-950/60 px-4 py-4 text-center transition-all hover:border-cyan-400/60 hover:bg-cyan-400/10"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-neutral-900/80">
        <Icon className="h-5 w-5 text-cyan-300" aria-hidden />
      </span>
      <span className="text-sm font-bold tracking-wide text-white">{title}</span>
      <span className="text-[11px] leading-snug text-white/50">{note}</span>
    </button>
  );
}

function ObjectSetupOverlayInner() {
  const objectSetupOpen = useFixMate((s) => s.objectSetupOpen);
  const uploadedImageUrl = useFixMate((s) => s.uploadedImageUrl);
  const applyObjectTemplate = useFixMate((s) => s.applyObjectTemplate);
  const setCustomObject = useFixMate((s) => s.setCustomObject);
  const resetSceneToDemo = useFixMate((s) => s.resetSceneToDemo);
  const { tr } = useTranslator();

  const [stage, setStage] = useState<SetupStage>("pick");
  const [objectName, setObjectName] = useState("");
  const [parts, setParts] = useState<string[]>([]);
  const [partDraft, setPartDraft] = useState("");

  const resetWizard = () => {
    setStage("pick");
    setObjectName("");
    setParts([]);
    setPartDraft("");
  };

  const addPart = () => {
    const value = partDraft.trim().slice(0, 40);
    if (!value || parts.length >= MAX_PARTS) return;
    // de-duplicate case-insensitively
    if (parts.some((part) => part.toLowerCase() === value.toLowerCase())) {
      setPartDraft("");
      return;
    }
    setParts((prev) => [...prev, value]);
    setPartDraft("");
  };

  const removePart = (index: number) => {
    setParts((prev) => prev.filter((_, i) => i !== index));
  };

  const templateNote = (id: TemplateId) => {
    const components = templateComponents(id);
    return `${components.length} ${tr("scene.parts")} · ${totalStepsOf(components)} ${tr("scene.steps")}`;
  };

  return (
    <AnimatePresence onExitComplete={resetWizard}>
      {objectSetupOpen && uploadedImageUrl && (
        <motion.div
          key="object-setup"
          role="dialog"
          aria-modal="true"
          aria-label={tr("object.title")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/85 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-2xl border border-cyan-400/25 bg-neutral-900/90 p-5 shadow-2xl sm:p-6"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25 }}
          >
            {/* header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm font-bold tracking-[0.25em] text-white sm:text-base">
                  {stage === "pick" ? tr("object.title") : tr("object.custom")}
                </h2>
                <p className="text-xs leading-relaxed text-white/55">
                  {stage === "pick"
                    ? tr("object.subtitle")
                    : tr("object.partsHint")}
                </p>
              </div>
              {stage === "pick" ? (
                <button
                  type="button"
                  onClick={resetSceneToDemo}
                  aria-label={tr("object.cancelUpload")}
                  title={tr("object.cancelUpload")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-neutral-950/70 text-white/70 transition-all hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStage("pick")}
                  aria-label={tr("checklist.cancel")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-neutral-950/70 text-white/70 transition-all hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>

            {stage === "pick" ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(["bicycle", "motorcycle", "scooter"] as TemplateId[]).map(
                    (id) => (
                      <TemplateCard
                        key={id}
                        icon={TEMPLATE_ICONS[id]}
                        title={tr(`object.${id}`)}
                        note={templateNote(id)}
                        onClick={() => applyObjectTemplate(id)}
                      />
                    ),
                  )}
                  <TemplateCard
                    icon={Boxes}
                    title={tr("object.custom")}
                    note={tr("object.customNote")}
                    onClick={() => setStage("custom")}
                  />
                </div>
                <p className="text-center text-[11px] uppercase tracking-wide text-white/40">
                  {tr("anchor.note")}
                </p>
              </>
            ) : (
              <>
                {/* object name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="object-name-input"
                    className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80"
                  >
                    {tr("object.customNameLabel")}
                  </label>
                  <Input
                    id="object-name-input"
                    value={objectName}
                    onChange={(event) => setObjectName(event.target.value)}
                    placeholder={tr("object.customNamePlaceholder")}
                    maxLength={60}
                    className="border-white/15 bg-neutral-950/60 text-sm text-white placeholder:text-white/30"
                  />
                </div>

                {/* parts editor */}
                <div className="space-y-2">
                  <label
                    htmlFor="object-part-input"
                    className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80"
                  >
                    {tr("object.partsLabel")}
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="object-part-input"
                      value={partDraft}
                      onChange={(event) => setPartDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addPart();
                        }
                      }}
                      placeholder={tr("object.partPlaceholder")}
                      maxLength={40}
                      className="border-white/15 bg-neutral-950/60 text-sm text-white placeholder:text-white/30"
                    />
                    <Button
                      type="button"
                      onClick={addPart}
                      disabled={!partDraft.trim() || parts.length >= MAX_PARTS}
                      className="h-10 shrink-0 rounded-full bg-cyan-500 px-4 text-[11px] font-bold tracking-wide text-neutral-950 hover:bg-cyan-400"
                    >
                      <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      {tr("object.addPart")}
                    </Button>
                  </div>

                  {parts.length === 0 ? (
                    <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-xs text-amber-300/90">
                      {tr("object.minParts")}
                    </p>
                  ) : (
                    <div className="scrollbar-thin max-h-44 space-y-1.5 overflow-y-auto pr-1">
                      {parts.map((part, index) => {
                        const Icon =
                          CUSTOM_STEP_ICONS[index % CUSTOM_STEP_ICONS.length];
                        return (
                          <div
                            key={`${part}-${index}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-neutral-950/50 px-3 py-2"
                          >
                            <span className="flex items-center gap-2.5 text-sm text-white/85">
                              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-cyan-400/30 bg-neutral-900/80">
                                <Icon
                                  className="h-3.5 w-3.5 text-cyan-300"
                                  aria-hidden
                                />
                              </span>
                              {part}
                            </span>
                            <button
                              type="button"
                              onClick={() => removePart(index)}
                              aria-label={`${tr("checklist.cancel")} ${part}`}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 text-white/50 transition-all hover:border-red-400/50 hover:text-red-300"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* continue */}
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-wide text-white/40">
                    {parts.length > 0
                      ? `${parts.length} × 4 = ${parts.length * 4} ${tr("scene.steps")}`
                      : tr("object.minParts")}
                  </p>
                  <Button
                    type="button"
                    onClick={() => setCustomObject(objectName, parts)}
                    disabled={parts.length === 0}
                    className={cn(
                      "h-11 rounded-full bg-cyan-500 px-7 text-xs font-bold tracking-[0.15em] text-neutral-950 hover:bg-cyan-400",
                    )}
                  >
                    {tr("object.continue")}
                  </Button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const ObjectSetupOverlay = ObjectSetupOverlayInner;
