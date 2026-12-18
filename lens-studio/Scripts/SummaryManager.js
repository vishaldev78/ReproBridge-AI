// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: SummaryManager (F08)
// STATE 7 — INSPECTION SUMMARY
// Totals, concerns, professional-inspection recommendation and
// session restart. The summary never declares the bicycle safe.
//
// WIRING (Inspector):
//   script.summaryRoot        : SceneObject — summary screen
//   script.sessionText        : Component.Text — session info
//   script.totalText          : Component.Text
//   script.completedText      : Component.Text
//   script.incompleteText     : Component.Text
//   script.concernsText       : Component.Text
//   script.recommendationText : Component.Text
//   script.disclaimerText     : Component.Text
//   script.restartButton      : SceneObject with Interactible
//
// DEPENDENCIES: ComponentManager (data) and ChecklistManager
// (progress API) should run earlier in the script order.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject summaryRoot
// @input Component.Text sessionText
// @input Component.Text totalText
// @input Component.Text completedText
// @input Component.Text incompleteText
// @input Component.Text concernsText
// @input Component.Text recommendationText
// @input Component.Text disclaimerText
// @input SceneObject restartButton

const DISCLAIMER =
  "AR FixMate records user-reported inspection states only. It does not " +
  "diagnose mechanical faults and does not certify the bicycle as safe to ride.";

function counts() {
  var done = 0;
  var total = 0;
  var completed = global.FixMate.session ? global.FixMate.session.completedSteps : {};
  if (global.FixMate.data) {
    for (var c = 0; c < global.FixMate.data.length; c++) {
      var component = global.FixMate.data[c];
      total += component.inspectionSteps.length;
      for (var s = 0; s < component.inspectionSteps.length; s++) {
        var key = component.id + "_step_" + (s < 9 ? "0" : "") + (s + 1);
        if (completed[key]) done++;
      }
    }
  }
  return { done: done, total: total, incomplete: total - done };
}

function showSummary() {
  var countsResult = counts();
  var concerns =
    global.FixMate.session && global.FixMate.session.concerns
      ? global.FixMate.session.concerns.length
      : 0;

  if (script.sessionText) {
    script.sessionText.text = "SESSION demo-session-001 · BICYCLE";
  }
  if (script.totalText) {
    script.totalText.text = "Total items: " + countsResult.total;
  }
  if (script.completedText) {
    script.completedText.text = "Completed: " + countsResult.done;
  }
  if (script.incompleteText) {
    script.incompleteText.text = "Incomplete: " + countsResult.incomplete;
  }
  if (script.concernsText) {
    script.concernsText.text = "User-reported concerns: " + concerns;
  }

  // Recommendation reflects the ACTUAL session state (TRD quality
  // rule — never declare the bicycle safe to ride).
  if (script.recommendationText) {
    if (countsResult.incomplete > 0) {
      script.recommendationText.text =
        "WARNING — INSPECTION INCOMPLETE: " + countsResult.incomplete +
        " steps were not completed. Have any suspected damage checked by a " +
        "qualified technician.";
    } else if (concerns > 0) {
      script.recommendationText.text =
        "CAUTION — PROFESSIONAL INSPECTION RECOMMENDED: user-reported " +
        "concerns were recorded. Have a qualified technician inspect the " +
        "reported components before your next ride.";
    } else {
      script.recommendationText.text =
        "ALL STEPS COMPLETED: routine professional servicing is still " +
        "recommended at regular intervals.";
    }
  }

  if (script.disclaimerText) {
    script.disclaimerText.text = DISCLAIMER;
  }

  print("[FixMate] Summary — done " + countsResult.done + "/" + countsResult.total +
    ", incomplete " + countsResult.incomplete + ", concerns " + concerns);
  global.FixMate.setState("INSPECTION_SUMMARY");
}

function onRestartTap() {
  print("[FixMate] Restart requested — resetting session.");
  if (global.FixMate.session) {
    global.FixMate.session.completedSteps = {};
    global.FixMate.session.concerns = [];
    global.FixMate.session.status = "in_progress";
  }
  if (global.FixMate.safety && global.FixMate.safety.hideWarning) {
    global.FixMate.safety.hideWarning();
  }
  global.FixMate.currentComponentId = null;
  global.FixMate.setState("INSPECTION_SELECTION");
}

if (!global.FixMate) global.FixMate = {};
global.FixMate.summary = { showSummary: showSummary };

function bindTap(buttonObject, handler, label) {
  if (!buttonObject) return;
  var interactible = buttonObject.getComponent("Component.Interactible");
  if (interactible && interactible.onTapStart) {
    interactible.onTapStart.add(handler);
  } else {
    print("[FixMate] Missing Interactible on " + label + " button.");
  }
}

function onTurnOn() {
  bindTap(script.restartButton, onRestartTap, "restart");
  print("[FixMate] SummaryManager ready.");
}

// Register the INSPECTION_SUMMARY screen handler.
if (!global.FixMate.pending) global.FixMate.pending = [];
var summaryHandler = {
  show: function () {
    if (script.summaryRoot) script.summaryRoot.enabled = true;
  },
  hide: function () {
    if (script.summaryRoot) script.summaryRoot.enabled = false;
  },
};
if (global.FixMate.setState) {
  global.FixMate.register("summary", summaryHandler);
} else {
  global.FixMate.pending.push({ name: "summary", handlers: summaryHandler });
}

script.createEvent("TurnOnEvent").bind(onTurnOn);
