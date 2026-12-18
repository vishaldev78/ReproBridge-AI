// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: InspectionManager (F02)
// Application orchestrator. Owns the global FixMate namespace
// and the top-level state machine (TRD §6):
//
//   WELCOME → INSPECTION_SELECTION → COMPONENT_EXPLORER →
//   COMPONENT_DETAILS → CHECKLIST → INSPECTION_SUMMARY
//
// SAFETY_WARNING overlays are controlled by SafetyManager.
//
// WIRING (Inspector):
//   script.selectionRoot : SceneObject — inspection mode panel
//   script.anchorButton  : SceneObject with an Interactible
//                          component ("Place Inspection Anchor")
//   script.statusText    : Component.Text — instruction copy
//   script.anchorDelay   : number (seconds, default 0.8)
//
// NOTE: this prototype uses a demo object with a MANUAL placement
// flow. It does not perform automatic object recognition.
//
// SCRIPT ORDER: place this script first in the scene's script
// order (Inspector → Script Order) whenever possible. Managers
// registered before this script runs are queued and adopted
// automatically, so the experience is resilient either way.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject selectionRoot
// @input SceneObject anchorButton
// @input Component.Text statusText
// @input float anchorDelay

const SELECTION_INSTRUCTION = "Look at the bicycle and explore its components.";
const STATES = [
  "WELCOME",
  "INSPECTION_SELECTION",
  "COMPONENT_EXPLORER",
  "COMPONENT_DETAILS",
  "CHECKLIST",
  "INSPECTION_SUMMARY",
];

// Maps a manager name to the single main state it displays.
var MANAGER_STATE = {
  welcome: "WELCOME",
  inspection: "INSPECTION_SELECTION",
  explorer: "COMPONENT_EXPLORER",
  details: "COMPONENT_DETAILS",
  checklist: "CHECKLIST",
  summary: "INSPECTION_SUMMARY",
};

// ── Shared application namespace (idempotent) ───────────────────
function ensureNamespace() {
  if (!global.FixMate) {
    global.FixMate = { managers: {}, pending: [] };
  }
  if (!global.FixMate.managers) global.FixMate.managers = {};
  if (!global.FixMate.pending) global.FixMate.pending = [];

  if (!global.FixMate.setState) {
    global.FixMate.setState = function (nextState) {
      if (STATES.indexOf(nextState) === -1) {
        print("[FixMate] Unknown state requested: " + nextState);
        return;
      }
      global.FixMate.state = nextState;
      for (var name in global.FixMate.managers) {
        if (!global.FixMate.managers.hasOwnProperty(name)) continue;
        var handler = global.FixMate.managers[name];
        var managerState = MANAGER_STATE[name];
        // SAFETY_WARNING is an overlay managed by SafetyManager.
        if (!managerState) continue;
        if (managerState === nextState && handler.show) handler.show();
        else if (handler.hide) handler.hide();
      }
      print("[FixMate] State → " + nextState);
    };
  }

  if (!global.FixMate.register) {
    global.FixMate.register = function (name, handler) {
      global.FixMate.managers[name] = handler;
      var managerState = MANAGER_STATE[name];
      if (managerState && managerState === global.FixMate.state && handler.show) {
        handler.show();
      } else if (handler.hide) {
        handler.hide();
      }
    };
  }

  if (!global.FixMate.session) {
    global.FixMate.session = {
      sessionId: "demo-session-001",
      objectType: "bicycle",
      status: "in_progress",
      completedSteps: {},
      concerns: [],
    };
  }
}

function adoptPending() {
  if (!global.FixMate.pending || global.FixMate.pending.length === 0) return;
  var queued = global.FixMate.pending;
  global.FixMate.pending = [];
  for (var i = 0; i < queued.length; i++) {
    global.FixMate.register(queued[i].name, queued[i].handlers);
  }
}

function onTurnOn() {
  ensureNamespace();
  if (script.statusText) {
    script.statusText.text = SELECTION_INSTRUCTION;
  }
  print("[FixMate] InspectionManager ready — state machine: " + STATES.join(" → "));
}

// Anchor placed → brief settle delay → explorer.
function onAnchorTap() {
  print("[FixMate] Inspection anchor placed (manual demo flow).");
  var delayed = script.createEvent("DelayedCallbackEvent");
  delayed.bind(function () {
    global.FixMate.setState("COMPONENT_EXPLORER");
  });
  delayed.reset(script.anchorDelay > 0 ? script.anchorDelay : 0.8);
}

script.createEvent("TurnOnEvent").bind(onTurnOn);
script.createEvent("TapEvent").bind(onAnchorTap);

// Register the INSPECTION_SELECTION screen handler.
ensureNamespace();
global.FixMate.register("inspection", {
  show: function () {
    if (script.selectionRoot) script.selectionRoot.enabled = true;
  },
  hide: function () {
    if (script.selectionRoot) script.selectionRoot.enabled = false;
  },
});
adoptPending();
