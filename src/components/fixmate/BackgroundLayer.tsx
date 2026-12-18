"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Ambient background layer
// The blurred camera feed stands in for the real-world view so
// UI panels always keep contrast outside the scene viewport.
// ═══════════════════════════════════════════════════════════════

import Image from "next/image";

export function BackgroundLayer() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-neutral-950">
      <Image
        src="/ar-view.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-35 blur-sm"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/85 via-neutral-950/55 to-neutral-950/90" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, rgba(9,9,9,0.85) 100%)",
        }}
      />
      {/* faint HUD grid */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
