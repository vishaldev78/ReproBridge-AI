"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Footer HUD (sticky bottom status line)
// ═══════════════════════════════════════════════════════════════

import { memo } from "react";
import { useTranslator } from "@/lib/fixmate/localize";

function FooterHudInner() {
  const { tr } = useTranslator();
  return (
    <footer className="mt-auto w-full border-t border-white/10 bg-neutral-950/70 px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 text-[11px] uppercase tracking-wide text-white/45">
        <span>{tr("footer.line1")}</span>
        <span className="hidden sm:inline">{tr("footer.line2")}</span>
      </div>
    </footer>
  );
}

export const FooterHud = memo(FooterHudInner);
