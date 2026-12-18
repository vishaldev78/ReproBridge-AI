"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Anchor placement wizard (v1.2 Bring Your Own Object)
// The user taps each of the 7 component regions directly on their
// uploaded photo. Honest scope: this is MANUAL placement — there is
// no automatic object recognition anywhere in this flow.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  RotateCcw,
  SkipForward,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useActiveComponents, useFixMate } from "@/lib/fixmate/store";
import { componentName, useTranslator } from "@/lib/fixmate/localize";
import { COMPONENT_ICONS, DEFAULT_ICON } from "./icons";

function AnchorSetupOverlayInner() {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const anchorSetupOpen = useFixMate((s) => s.anchorSetupOpen);
  const uploadedImageUrl = useFixMate((s) => s.uploadedImageUrl);
  const customAnchors = useFixMate((s) => s.customAnchors);
  const setCustomAnchor = useFixMate((s) => s.setCustomAnchor);
  const undoLastCustomAnchor = useFixMate((s) => s.undoLastCustomAnchor);
  const clearAllCustomAnchors = useFixMate((s) => s.clearAllCustomAnchors);
  const autoPlaceRemainingAnchors = useFixMate((s) => s.autoPlaceRemainingAnchors);
  const closeAnchorSetup = useFixMate((s) => s.closeAnchorSetup);
  const lang = useFixMate((s) => s.lang);
  const { tr } = useTranslator();

  // The wizard always works on the ACTIVE object's parts
  // (template or user-defined custom components).
  const components = useActiveComponents();

  const placed = useMemo(
    () => components.filter((component) => customAnchors[component.id]),
    [components, customAnchors],
  );
  const current = components.find((component) => !customAnchors[component.id]);
  const allPlaced = !current;

  const handleImageTap = (event: React.MouseEvent<HTMLImageElement>) => {
    if (!current) return;
    const element = imageRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setCustomAnchor(current.id, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  };

  const finishIfComplete = () => {
    if (allPlaced) closeAnchorSetup();
  };

  return (
    <AnimatePresence>
      {anchorSetupOpen && uploadedImageUrl && (
        <motion.div
          key="anchor-setup"
          role="dialog"
          aria-modal="true"
          aria-label={tr("anchor.title")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/85 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-2xl border border-cyan-400/25 bg-neutral-900/90 p-4 shadow-2xl sm:p-6"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25 }}
          >
            {/* header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm font-bold tracking-[0.25em] text-white sm:text-base">
                  {tr("anchor.title")}
                </h2>
                <p className="text-[11px] uppercase tracking-wide text-white/45">
                  {tr("anchor.progress", {
                    done: placed.length,
                    total: components.length,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={closeAnchorSetup}
                aria-label={tr("checklist.cancel")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-neutral-950/70 text-white/70 transition-all hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            {/* progress dots */}
            <div className="flex items-center justify-center gap-1.5" aria-hidden>
              {components.map((component) => (
                <span
                  key={component.id}
                  className={cn(
                    "h-1.5 w-6 rounded-full transition-colors duration-300",
                    customAnchors[component.id]
                      ? "bg-cyan-400"
                      : component.id === current?.id
                        ? "bg-cyan-400/40"
                        : "bg-white/15",
                  )}
                />
              ))}
            </div>

            {/* tappable image */}
            <div className="flex items-center justify-center rounded-xl border border-white/10 bg-neutral-950/60 p-2">
              <img
                ref={imageRef}
                src={uploadedImageUrl}
                alt={tr("anchor.tap", {
                  name: current
                    ? componentName(lang, current)
                    : tr("scene.yourPhoto"),
                })}
                onClick={handleImageTap}
                draggable={false}
                className={cn(
                  "max-h-[42vh] w-auto max-w-full cursor-crosshair select-none rounded-lg object-contain",
                  !current && "cursor-default",
                )}
              />
            </div>

            {/* current prompt */}
            <div className="flex min-h-[2.5rem] flex-col items-center gap-2 text-center">
              {current ? (
                <>
                  <p className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3.5 py-1.5 text-sm font-semibold text-cyan-200">
                    {(() => {
                      const Icon = COMPONENT_ICONS[current.id] ?? DEFAULT_ICON;
                      return <Icon className="h-4 w-4 shrink-0" aria-hidden />;
                    })()}
                    {tr("anchor.tap", { name: componentName(lang, current) })}
                  </p>
                  <p aria-live="polite" className="sr-only">
                    {tr("anchor.tap", { name: componentName(lang, current) })}
                  </p>
                </>
              ) : (
                <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-1.5 text-sm font-semibold text-emerald-300">
                  <Check className="h-4 w-4" aria-hidden />
                  {tr("anchor.completedToast")}
                </p>
              )}
              <p className="text-[11px] uppercase tracking-wide text-white/40">
                {tr("anchor.note")}
              </p>
            </div>

            {/* actions */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={undoLastCustomAnchor}
                disabled={placed.length === 0}
                className="border-white/20 bg-neutral-950/60 text-white/80 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <Undo2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {tr("anchor.undo")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllCustomAnchors}
                disabled={placed.length === 0}
                className="border-white/20 bg-neutral-950/60 text-white/80 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {tr("anchor.restart")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={autoPlaceRemainingAnchors}
                disabled={allPlaced}
                className="border-white/20 bg-neutral-950/60 text-white/80 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <SkipForward className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {tr("anchor.autoRest")}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={finishIfComplete}
                disabled={!allPlaced}
                className="bg-cyan-500 font-bold tracking-wide text-neutral-950 hover:bg-cyan-400"
              >
                <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {tr("anchor.done")}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const AnchorSetupOverlay = AnchorSetupOverlayInner;
