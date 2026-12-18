// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: SafetyManager (F06)
// SAFETY_WARNING overlay — amber caution / red warning states.
// User-reported inspection states only. Never an AI diagnosis.
//
// WIRING (Inspector):
//   script.warningRoot        : SceneObject — overlay panel
//   script.warningTitleText   : Component.Text
//   script.warningMessageText : Component.Text
//   script.acknowledgeButton  : SceneObject with Interactible
//   script.recommendationText : Component.Text — persistent
//                               recommendation line (optional)
//
// OVERLAY SEMANTICS: the overlay does not switch the main state.
// Acknowledge returns the user to whatever screen was active. If
// the user requested an exit with incomplete steps, acknowledge
// continues to the inspection summary.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject warningRoot
// @input Component.Text warningTitleText
// @input Component.Text warningMessageText
// @input SceneObject acknowledgeButton
// @input Component.Text recommendationText

var pendingExit = false;

function showWarning(level, title, message) {
  if (script.warningTitleText) {
    script.warningTitleText.text = title;
  }
  if (script.warningMessageText) {
    script.warningMessageText.text = message;
  }
  if (script.warningRoot) {
    script.warningRoot.enabled = true;
  }
  print("[FixMate] Safety overlay — " + level + ": " + title);
}

function hideWarning() {
  if (script.warningRoot) {
    script.warningRoot.enabled = false;
  }
}

function onAcknowledgeTap() {
  hideWarning();
  if (pendingExit) {
    pendingExit = false;
    if (global.FixMate.summary && global.FixMate.summary.showSummary) {
      global.FixMate.summary.showSummary();
    } else {
      print("[FixMate] SummaryManager not ready — cannot exit to summary.");
    }
  }
}

// ── Public API used by ChecklistManager ─────────────────────────
if (!global.FixMate) global.FixMate = {};

global.FixMate.safety = {
  showWarning: showWarning,
  hideWarning: hideWarning,

  // Called from the checklist "Report Concern" button. Records a
  // USER-REPORTED concern and shows the caution overlay.
  reportConcern: function (context) {
    var componentName = context && context.componentName ? context.componentName : "General";
    var stepTitle = context && context.stepTitle ? context.stepTitle : "General observation";
    if (global.FixMate.session) {
      global.FixMate.session.concerns.push({
        componentName: componentName,
        stepTitle: stepTitle,
        note: "User reported a concern via the checklist.",
      });
    }
    showWarning(
      "caution",
      "CAUTION — USER-REPORTED CONCERN",
      componentName + ': "' + stepTitle + '". Your concern has been recorded. ' +
        "Have a qualified technician inspect suspected damage."
    );
  },

  // Called from the checklist "Exit Inspection" button.
  requestExit: function () {
    var remaining = global.FixMate.checklist && global.FixMate.checklist.remainingCount
      ? global.FixMate.checklist.remainingCount()
      : 0;
    if (remaining > 0) {
      pendingExit = true;
      showWarning(
        "warning",
        "WARNING — INSPECTION INCOMPLETE",
        remaining + " inspection steps are not completed. You can view the " +
          "current summary now, or continue inspecting."
      );
    } else if (global.FixMate.summary && global.FixMate.summary.showSummary) {
      global.FixMate.summary.showSummary();
    }
  },
};

function setRecommendationCopy() {
  if (script.recommendationText) {
    script.recommendationText.text =
      "User-reported concerns are not automatic diagnoses. " +
      "Have a qualified technician inspect suspected damage.";
  }
}

script.createEvent("TurnOnEvent").bind(setRecommendationCopy);
script.createEvent("TapEvent").bind(onAcknowledgeTap);

print("[FixMate] SafetyManager ready.");
