// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: ComponentManager (F03/F04)
// STATE 3 — COMPONENT EXPLORER + STATE 4 — COMPONENT DETAILS
//
// Holds the supported-component data (7 components, 20 steps),
// wires the spatial label taps, and fills the details panel.
//
// WIRING (Inspector):
//   script.explorerRoot          : SceneObject — explorer screen
//   script.labelObjects          : SceneObject[] — 7 spatial labels,
//                                  each with an Interactible component
//   script.labelIds              : string[] — matching component ids:
//                                  ["front_wheel","rear_wheel",
//                                   "brake_system","handlebar",
//                                   "seat","chain","pedals"]
//   script.detailsRoot           : SceneObject — details screen
//   script.detailsTitleText      : Component.Text
//   script.detailsPurposeText    : Component.Text
//   script.detailsDescriptionText: Component.Text
//   script.detailsSafetyText     : Component.Text
//   script.startChecklistButton  : SceneObject with Interactible
//   script.backButton            : SceneObject with Interactible
//
// LABEL TAPS: this script uses Interactible.onTapStart on each
// label object. See lens-studio/README.md for the fallback
// per-label mini-script if you prefer explicit tap scripts.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject explorerRoot
// @input SceneObject[] labelObjects
// @input string[] labelIds
// @input SceneObject detailsRoot
// @input Component.Text detailsTitleText
// @input Component.Text detailsPurposeText
// @input Component.Text detailsDescriptionText
// @input Component.Text detailsSafetyText
// @input SceneObject startChecklistButton
// @input SceneObject backButton

var COMPONENTS = [
  {
    id: "front_wheel",
    name: "Front Wheel",
    purpose: "Supports steering, balance and front braking response.",
    description:
      "The front wheel carries part of the rider's weight, rolls over road surfaces and steers the bicycle together with the handlebar.",
    safetyInfo:
      "A loose, wobbling or under-inflated front wheel directly affects steering. Stop riding and have the wheel inspected by a professional if you find a problem.",
    inspectionSteps: [
      "Check tire condition and inflation.",
      "Spin the wheel and watch for wobble.",
      "Check that the axle nuts or quick-release are secure.",
    ],
  },
  {
    id: "rear_wheel",
    name: "Rear Wheel",
    purpose: "Propels the bicycle forward and stabilizes the rear of the frame.",
    description:
      "The rear wheel transfers pedaling power to the ground through the drivetrain and carries most of the rider's weight.",
    safetyInfo:
      "A misaligned or loose rear wheel can derail the chain under load. Seek professional inspection if any problem is detected.",
    inspectionSteps: [
      "Check tire condition and inflation.",
      "Spin the wheel and watch for wobble.",
      "Confirm the wheel is firmly seated in the frame.",
    ],
  },
  {
    id: "brake_system",
    name: "Brake System",
    purpose: "Helps the bicycle slow down and stop.",
    description:
      "The brake system uses levers, cables and pads to press against the wheel rim or disc, creating the friction that slows the bicycle down.",
    safetyInfo:
      "Brakes are the primary safety system of the bicycle. Any suspected fault requires immediate professional inspection before the next ride.",
    inspectionSteps: [
      "Check visible brake pad condition.",
      "Look for loose or damaged parts.",
      "Check whether the brake lever feels unusual.",
      "Request professional inspection if something appears damaged.",
    ],
  },
  {
    id: "handlebar",
    name: "Handlebar",
    purpose: "Controls steering direction, balance and front control reach.",
    description:
      "The handlebar connects to the front fork through the stem and headset, letting the rider steer, balance and operate the brake levers.",
    safetyInfo:
      "A slipping handlebar causes sudden loss of steering control. Tighten it and inspect professionally if any movement is detected.",
    inspectionSteps: [
      "Check that the handlebar is aligned with the front wheel.",
      "Try to twist the handlebar — it should not move.",
      "Check that grips and levers are secure.",
    ],
  },
  {
    id: "seat",
    name: "Seat",
    purpose: "Supports the rider and enables an efficient, comfortable pedaling position.",
    description:
      "The saddle supports the rider's weight and sets the pedaling position. It clamps to the seatpost, which adjusts in height.",
    safetyInfo:
      "An unsecured saddle can tilt or slip during rides. Re-clamp it at the correct height before riding.",
    inspectionSteps: [
      "Check that the saddle is clamped at your riding height.",
      "Try to twist the saddle — it should not move.",
    ],
  },
  {
    id: "chain",
    name: "Chain",
    purpose: "Transfers pedaling power from the cranks to the rear wheel.",
    description:
      "The chain links the front chainrings to the rear cassette, transferring every pedal stroke into forward motion.",
    safetyInfo:
      "A worn or damaged chain can snap or jam under load. Replace worn chains promptly and have the drivetrain checked.",
    inspectionSteps: [
      "Look for rust, stiff links or visible damage.",
      "Check chain tension — not loose, not overly tight.",
      "Pedal by hand and listen for grinding noises.",
    ],
  },
  {
    id: "pedals",
    name: "Pedals",
    purpose: "Converts the rider's leg power into rotating motion.",
    description:
      "The pedals are the contact points where leg power enters the drivetrain. They thread into the crank arms on each side.",
    safetyInfo:
      "A loose pedal can damage the crank arm thread. Tighten pedals securely and check for unusual play.",
    inspectionSteps: [
      "Check that both pedals spin freely without grinding.",
      "Confirm the pedals are tightened into the crank arms.",
    ],
  },
];

function findComponent(id) {
  for (var i = 0; i < COMPONENTS.length; i++) {
    if (COMPONENTS[i].id === id) return COMPONENTS[i];
  }
  return null;
}

function selectComponent(componentId) {
  var component = findComponent(componentId);
  if (!component) {
    // TRD §8 — invalid component → return to explorer
    print("[FixMate] Invalid component id: " + componentId);
    global.FixMate.setState("COMPONENT_EXPLORER");
    return;
  }
  global.FixMate.currentComponentId = componentId;
  if (script.detailsTitleText) script.detailsTitleText.text = component.name.toUpperCase();
  if (script.detailsPurposeText) script.detailsPurposeText.text = component.purpose;
  if (script.detailsDescriptionText) {
    script.detailsDescriptionText.text = component.description;
  }
  if (script.detailsSafetyText) {
    script.detailsSafetyText.text = component.safetyInfo;
  }
  print("[FixMate] Component selected: " + component.name);
  global.FixMate.setState("COMPONENT_DETAILS");
}

function onStartChecklistTap() {
  var componentId = global.FixMate.currentComponentId;
  if (!componentId || !findComponent(componentId)) {
    global.FixMate.setState("COMPONENT_EXPLORER");
    return;
  }
  if (global.FixMate.checklist && global.FixMate.checklist.startFor) {
    global.FixMate.checklist.startFor(componentId);
  }
  global.FixMate.setState("CHECKLIST");
}

function onBackTap() {
  global.FixMate.setState("COMPONENT_EXPLORER");
}

function onTurnOn() {
  // Publish shared data + selection API for other managers.
  if (!global.FixMate) global.FixMate = {};
  global.FixMate.data = COMPONENTS;
  global.FixMate.selectComponent = selectComponent;

  // Wire spatial label taps through Interactible.onTapStart.
  if (script.labelObjects && script.labelIds) {
    for (var i = 0; i < script.labelObjects.length && i < script.labelIds.length; i++) {
      var labelObject = script.labelObjects[i];
      var componentId = script.labelIds[i];
      var interactible = labelObject.getComponent("Component.Interactible");
      if (interactible && interactible.onTapStart) {
        (function (capturedId) {
          interactible.onTapStart.add(function () {
            selectComponent(capturedId);
          });
        })(componentId);
      } else {
        print("[FixMate] Missing Interactible on label: " + labelObject.name);
      }
    }
  }

  // Wire details buttons.
  if (script.startChecklistButton) {
    var startInteractible = script.startChecklistButton.getComponent("Component.Interactible");
    if (startInteractible && startInteractible.onTapStart) {
      startInteractible.onTapStart.add(onStartChecklistTap);
    }
  }
  if (script.backButton) {
    var backInteractible = script.backButton.getComponent("Component.Interactible");
    if (backInteractible && backInteractible.onTapStart) {
      backInteractible.onTapStart.add(onBackTap);
    }
  }

  print("[FixMate] ComponentManager ready — " + COMPONENTS.length + " components.");
}

// Register both screens this manager displays.
if (!global.FixMate) global.FixMate = { pending: [] };
if (!global.FixMate.pending) global.FixMate.pending = [];

var handlers = [
  { name: "explorer", root: script.explorerRoot, state: "COMPONENT_EXPLORER" },
  { name: "details", root: script.detailsRoot, state: "COMPONENT_DETAILS" },
];

for (var h = 0; h < handlers.length; h++) {
  (function (entry) {
    var handler = {
      show: function () {
        if (entry.root) entry.root.enabled = true;
      },
      hide: function () {
        if (entry.root) entry.root.enabled = false;
      },
    };
    if (global.FixMate.setState) {
      global.FixMate.register(entry.name, handler);
    } else {
      global.FixMate.pending.push({ name: entry.name, handlers: handler });
    }
  })(handlers[h]);
}

script.createEvent("TurnOnEvent").bind(onTurnOn);
