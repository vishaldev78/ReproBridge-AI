// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: WelcomeManager (F01)
// STATE 1 — WELCOME
//
// WIRING (Inspector):
//   script.welcomeRoot    : SceneObject containing the welcome UI
//   script.startButton    : SceneObject with an Interactible component
//                           (this script must sit on that same object
//                           so the TapEvent below fires on tap)
//   script.taglineText    : Component.Text (optional tagline label)
//
// The start tap asks InspectionManager to advance to
// INSPECTION_SELECTION via the shared global FixMate namespace.
// See lens-studio/README.md for the full setup guide.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject welcomeRoot
// @input SceneObject startButton
// @input Component.Text taglineText

const TAGLINE = "Your Hands-Free Inspection Assistant";

function onTurnOn() {
  if (script.taglineText) {
    script.taglineText.text = TAGLINE;
  }
  if (script.welcomeRoot) {
    script.welcomeRoot.enabled = true;
  }

  // Register this manager with the shared application namespace.
  // InspectionManager owns the namespace lifecycle.
  if (global.FixMate && global.FixMate.register) {
    global.FixMate.register("welcome", {
      show: function () {
        if (script.welcomeRoot) script.welcomeRoot.enabled = true;
      },
      hide: function () {
        if (script.welcomeRoot) script.welcomeRoot.enabled = false;
      },
    });
  }

  print("[FixMate] WelcomeManager ready.");
}

function onStartTap() {
  print("[FixMate] START INSPECTION tapped.");
  if (global.FixMate) {
    global.FixMate.setState("INSPECTION_SELECTION");
  }
}

script.createEvent("TurnOnEvent").bind(onTurnOn);
script.createEvent("TapEvent").bind(onStartTap);
