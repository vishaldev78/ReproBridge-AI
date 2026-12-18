// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Lens Studio Script: ChecklistManager (F05/F07)
// STATE 5 — INSPECTION CHECKLIST
// Step navigation, completion tracking and progress display.
//
// WIRING (Inspector):
//   script.checklistRoot       : SceneObject — checklist screen
//   script.componentTitleText  : Component.Text
//   script.stepCounterText     : Component.Text — "STEP 2/4"
//   script.stepText            : Component.Text — current step copy
//   script.overallProgressText : Component.Text — "8/20 steps"
//   script.componentProgressText: Component.Text — "2/4 steps"
//   script.progressFill        : SceneObject — bar fill; scaled in X
//                                (0 → empty, 1 → full, pivot at left)
//   script.prevButton          : SceneObject with Interactible
//   script.nextButton          : SceneObject with Interactible
//   script.completeButton      : SceneObject with Interactible
//   script.concernButton       : SceneObject with Interactible
//   script.exitButton          : SceneObject with Interactible
//
// DEPENDENCY: ComponentManager must run first (script order) so
// global.FixMate.data holds the component definitions.
// ═══════════════════════════════════════════════════════════════

// @input SceneObject checklistRoot
// @input Component.Text componentTitleText
// @input Component.Text stepCounterText
// @input Component.Text stepText
// @input Component.Text overallProgressText
// @input Component.Text componentProgressText
// @input SceneObject progressFill
// @input SceneObject prevButton
// @input SceneObject nextButton
// @input SceneObject completeButton
// @input SceneObject concernButton
// @input SceneObject exitButton

var currentComponentId = null;
var currentStepIndex = 0;

function currentComponent() {
  if (!global.FixMate || !global.FixMate.data) return null;
  for (var i = 0; i < global.FixMate.data.length; i++) {
    if (global.FixMate.data[i].id === currentComponentId) {
      return global.FixMate.data[i];
    }
  }
  return null;
}

function sessionSteps() {
  if (global.FixMate && global.FixMate.session) {
    return global.FixMate.session.completedSteps;
  }
  return {};
}

function stepKey(componentId, index) {
  return componentId + "_step_" + (index < 9 ? "0" : "") + (index + 1);
}

function componentDoneCount(component) {
  var completed = sessionSteps();
  var done = 0;
  for (var i = 0; i < component.inspectionSteps.length; i++) {
    if (completed[stepKey(component.id, i)]) done++;
  }
  return done;
}

function overallCounts() {
  var completed = sessionSteps();
  var total = 0;
  var done = 0;
  if (global.FixMate && global.FixMate.data) {
    for (var c = 0; c < global.FixMate.data.length; c++) {
      var component = global.FixMate.data[c];
      total += component.inspectionSteps.length;
      for (var s = 0; s < component.inspectionSteps.length; s++) {
        if (completed[stepKey(component.id, s)]) done++;
      }
    }
  }
  return { done: done, total: total };
}

function remainingCount() {
  var counts = overallCounts();
  return counts.total - counts.done;
}

function currentContext() {
  var component = currentComponent();
  if (!component) return null;
  return {
    componentName: component.name,
    stepTitle: component.inspectionSteps[currentStepIndex],
  };
}

function refresh() {
  var component = currentComponent();
  if (!component) return;

  var counts = overallCounts();
  var doneInComponent = componentDoneCount(component);
  var totalInComponent = component.inspectionSteps.length;

  if (script.componentTitleText) {
    script.componentTitleText.text = component.name.toUpperCase();
  }
  if (script.stepCounterText) {
    script.stepCounterText.text = "STEP " + (currentStepIndex + 1) + "/" + totalInComponent;
  }
  if (script.stepText) {
    script.stepText.text = component.inspectionSteps[currentStepIndex];
  }
  if (script.overallProgressText) {
    script.overallProgressText.text = counts.done + "/" + counts.total + " steps";
  }
  if (script.componentProgressText) {
    script.componentProgressText.text = doneInComponent + "/" + totalInComponent + " steps";
  }

  // Progress bar fill: scale X by ratio (pivot at the left edge).
  if (script.progressFill) {
    var ratio = counts.total > 0 ? counts.done / counts.total : 0;
    var transform = script.progressFill.getTransform();
    var scale = transform.getLocalScale();
    transform.setLocalScale(new vec3(Math.max(ratio, 0.001), scale.y, scale.z));
  }
  print("[FixMate] Checklist refreshed — " + counts.done + "/" + counts.total);
}

// ── Public API used by ComponentManager / SafetyManager ─────────
if (!global.FixMate) global.FixMate = {};

global.FixMate.checklist = {
  startFor: function (componentId) {
    currentComponentId = componentId;
    // Jump to the first incomplete step of this component.
    var component = currentComponent();
    var completed = sessionSteps();
    currentStepIndex = 0;
    if (component) {
      for (var i = 0; i < component.inspectionSteps.length; i++) {
        if (!completed[stepKey(componentId, i)]) {
          currentStepIndex = i;
          break;
        }
      }
    }
    refresh();
  },
  next: function () {
    var component = currentComponent();
    if (component && currentStepIndex < component.inspectionSteps.length - 1) {
      currentStepIndex++;
      refresh();
    }
  },
  prev: function () {
    if (currentStepIndex > 0) {
      currentStepIndex--;
      refresh();
    }
  },
  complete: function () {
    var component = currentComponent();
    if (!component) return;
    var completed = sessionSteps();
    completed[stepKey(component.id, currentStepIndex)] = true;

    // Advance to the next incomplete step, or finish the component.
    var nextIncomplete = -1;
    for (var i = 0; i < component.inspectionSteps.length; i++) {
      if (!completed[stepKey(component.id, i)]) {
        nextIncomplete = i;
        break;
      }
    }
    if (nextIncomplete >= 0) {
      currentStepIndex = nextIncomplete;
      refresh();
    } else {
      print("[FixMate] " + component.name + " checklist complete.");
      global.FixMate.setState("COMPONENT_EXPLORER");
    }
  },
  remainingCount: remainingCount,
  currentContext: currentContext,
};

// ── Button wiring (Interactible.onTapStart) ─────────────────────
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
  bindTap(script.prevButton, function () {
    global.FixMate.checklist.prev();
  }, "prev");
  bindTap(script.nextButton, function () {
    global.FixMate.checklist.next();
  }, "next");
  bindTap(script.completeButton, function () {
    global.FixMate.checklist.complete();
  }, "complete");
  bindTap(script.concernButton, function () {
    if (global.FixMate.safety && global.FixMate.safety.reportConcern) {
      global.FixMate.safety.reportConcern(global.FixMate.checklist.currentContext());
    }
  }, "concern");
  bindTap(script.exitButton, function () {
    if (global.FixMate.safety && global.FixMate.safety.requestExit) {
      global.FixMate.safety.requestExit();
    }
  }, "exit");

  print("[FixMate] ChecklistManager ready.");
}

// Register the CHECKLIST screen handler.
if (!global.FixMate.pending) global.FixMate.pending = [];
var checklistHandler = {
  show: function () {
    if (script.checklistRoot) script.checklistRoot.enabled = true;
    refresh();
  },
  hide: function () {
    if (script.checklistRoot) script.checklistRoot.enabled = false;
  },
};
if (global.FixMate.setState) {
  global.FixMate.register("checklist", checklistHandler);
} else {
  global.FixMate.pending.push({ name: "checklist", handlers: checklistHandler });
}

script.createEvent("TurnOnEvent").bind(onTurnOn);
