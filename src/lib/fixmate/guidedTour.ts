"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Guided Tour ("Judge Mode")
// Scripted ~35-second auto walkthrough of the complete inspection
// flow: selection → explorer → details → checklist → concern
// report → early-exit dialog → summary (auto-saved).
// The tour drives the same store actions a real user taps, so it
// demonstrates genuine behavior — no special demo state.
// A transparent blocker overlay (TourBanner) prevents stray taps
// from desyncing the script; ESC or SKIP stops it at any point.
// ═══════════════════════════════════════════════════════════════

import { useFixMate } from "./store";

const DEMO_CONCERN_NOTE = "Brake cable looks frayed near the lever mount.";

let timers: ReturnType<typeof setTimeout>[] = [];
let tourToken = 0;

function clearTimers(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers = [];
}

function at(token: number, delayMs: number, action: () => void): void {
  const timer = setTimeout(() => {
    if (token !== tourToken) return; // a newer tour (or a stop) superseded this one
    try {
      action();
    } catch (error) {
      console.error("[FixMate] guided tour step failed:", error);
      stopGuidedTour();
    }
  }, delayMs);
  timers.push(timer);
}

export function startGuidedTour(): void {
  stopGuidedTour();
  tourToken += 1;
  const token = tourToken;

  const s = useFixMate.getState();

  // Defensive reset — the tour is launched from WELCOME, where the
  // session is fresh, but never rely on that for correctness. The
  // tour inspects the built-in bicycle demo object.
  useFixMate.setState({
    appState: "welcome",
    selectedComponentId: null,
    currentStepIndex: 0,
    completedSteps: {},
    concerns: [],
    alert: null,
    pendingExit: false,
    concernDraftOpen: false,
    sessionSaved: false,
    savedSessionId: null,
    sessionId: `fm-${Date.now().toString(36)}`,
    startedAt: Date.now(),
    objectTypeId: "bicycle",
    customObjectName: "",
    customComponents: [],
  });
  useFixMate.setState({ tourActive: true });

  const run = useFixMate.getState;

  // 0.3s — WELCOME → SELECTION
  at(token, 300, () => run().startInspection());
  // 3.0s — place inspection anchor → EXPLORER
  at(token, 3000, () => run().confirmAnchor());
  // 5.4s — select Brake System → DETAILS
  at(token, 5400, () => run().selectComponent("brake_system"));
  // 7.8s — start checklist
  at(token, 7800, () => run().startChecklist());
  // 10.0s — complete step 1
  at(token, 10000, () => run().markComplete());
  // 12.0s — report a concern (opens draft)
  at(token, 12000, () => run().openConcernDraft());
  // 13.4s — submit the concern → SAFETY_WARNING overlay
  at(token, 13400, () => run().submitConcern(DEMO_CONCERN_NOTE));
  // 15.6s — acknowledge the safety overlay
  at(token, 15600, () => run().dismissAlert());
  // 17.6s / 19.6s / 21.6s — complete remaining brake steps
  at(token, 17600, () => run().markComplete());
  at(token, 19600, () => run().markComplete());
  at(token, 21600, () => run().markComplete());
  // 24.0s — exit inspection early (remaining steps exist) → exit dialog
  at(token, 24000, () => run().requestExit());
  // 26.0s — confirm exit → SUMMARY (summary screen auto-saves the report)
  at(token, 26000, () => run().confirmExit());
  // 30.5s — tour complete
  at(token, 30500, () => stopGuidedTour());
}

export function stopGuidedTour(): void {
  clearTimers();
  if (useFixMate.getState().tourActive) {
    useFixMate.setState({ tourActive: false });
  }
}
