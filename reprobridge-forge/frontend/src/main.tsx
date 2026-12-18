import { createRoot } from "react-dom/client";
import "./index.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ReproBridgeApp } from "@/reprobridge/reprobridge-app";
import { ErrorBoundary } from "@/reprobridge/error-boundary";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Custom UI entry point (Forge).
//
// Mirrors the preview harness composition (layout.tsx + page.tsx):
// ThemeProvider wraps the app; the sonner <Toaster> is rendered
// INSIDE ReproBridgeApp, so it is intentionally NOT duplicated here.
//
// The ErrorBoundary keeps render crashes visible (a blank Custom UI
// panel otherwise hides the failure entirely). Unhandled async
// rejections surface as a dismissible bottom banner so no failure
// is ever silent.
// ═══════════════════════════════════════════════════════════════

const container = document.getElementById("root");
if (!container) {
  throw new Error("ReproBridge AI: #root container is missing from index.html");
}

function showRejectionBanner(reason: unknown): void {
  const existing = document.getElementById("rb-rejection-banner");
  if (existing) return;
  const banner = document.createElement("div");
  banner.id = "rb-rejection-banner";
  banner.className = "fixed inset-x-0 bottom-0 z-[100] cursor-pointer bg-danger px-4 py-2 text-xs text-white";
  banner.textContent = `Background error: ${reason instanceof Error ? reason.message : String(reason)} — click to dismiss`;
  banner.addEventListener("click", () => banner.remove());
  document.body.appendChild(banner);
}

window.addEventListener("unhandledrejection", (event) => {
  showRejectionBanner(event.reason);
});

createRoot(container).render(
  <ThemeProvider>
    <ErrorBoundary>
      <ReproBridgeApp />
    </ErrorBoundary>
  </ThemeProvider>
);
