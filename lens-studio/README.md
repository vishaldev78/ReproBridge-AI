# AR FixMate — Lens Studio Script Package

Integration-ready Lens Studio scripts for the AR FixMate inspection assistant.

**Status (honest):** these scripts were authored and reviewed against documented
Lens Studio scripting patterns, but this build environment has **no Lens Studio
runtime** — they have **not** been executed or preview-verified in Lens Studio.
A developer must wire them to scene objects and run the verification checklist
in `docs/testing.md` on a Lens Studio workstation.

## What is included

```
lens-studio/
└── Scripts/
    ├── InspectionManager.js   # orchestrator + state machine (TRD Module 2)
    ├── WelcomeManager.js      # STATE 1 — WELCOME (Module 1)
    ├── ComponentManager.js    # STATE 3/4 — explorer + details (Module 3)
    ├── ChecklistManager.js    # STATE 5 — checklist + progress (Module 4)
    ├── SafetyManager.js       # SAFETY_WARNING overlay (Module 5)
    └── SummaryManager.js      # STATE 7 — summary + restart (Module 6)
```

All six scripts communicate through a shared `global.FixMate` namespace that
each script creates idempotently, so they tolerate any script execution order
(placement order still recommended below).

## Requirements

- Lens Studio (current release) with the Scripting API enabled.
- No external packages required. Only long-standing APIs are used:
  `// @input` bindings, `TurnOnEvent`, `TapEvent`,
  `Interactible.onTapStart`, `DelayedCallbackEvent`, `SceneObject.enabled`,
  `Component.Text.text`, `Transform.setLocalScale`, `print()`.

## Recommended scene structure

Build the UI in **Screen Space** (Orthographic Camera, Orthographic fit mode)
so panels behave like glasses HUD layers:

```
Lens Root
├── Orthographic Camera
├── Device Camera (real-world view behind the UI)
└── ScreenSpaceUI
    ├── WelcomeRoot          (STATE 1 — title, tagline, start button)
    ├── SelectionRoot        (STATE 2 — instruction + anchor button)
    ├── ExplorerRoot         (STATE 3 — 7 spatial labels)
    │   └── Label_*  ×7      (each: Text + Image + Interactible)
    ├── DetailsRoot          (STATE 4 — name/purpose/description/safety)
    ├── ChecklistRoot        (STATE 5 — step text + controls + progress bar)
    │   └── ProgressFill     (bar fill — pivot left, scaled in X)
    ├── WarningRoot          (SAFETY_WARNING overlay)
    └── SummaryRoot          (STATE 7 — totals + restart)
```

## Script order (Inspector → Script Order)

1. `InspectionManager` — creates the namespace + session.
2. `ComponentManager` — publishes component data (`global.FixMate.data`).
3. `ChecklistManager` — depends on the data above.
4. `SafetyManager` — depends on the checklist API.
5. `SummaryManager` — depends on data + progress APIs.
6. `WelcomeManager` — standalone.

Registration is queued if a manager runs before the namespace is ready, so
strict ordering is recommended but not mandatory.

## Input binding

Attach each script to a scene object (e.g. the root of its screen), then bind
the `@input` fields listed in the header comment of every script. Buttons and
the 7 spatial labels each need an **Interactible** component; label objects
additionally require matching `labelIds` entries:

```
front_wheel | rear_wheel | brake_system | handlebar | seat | chain | pedals
```

### Label tap wiring

`ComponentManager` binds label taps automatically via
`Interactible.onTapStart`. If you prefer explicit per-label scripts instead,
attach a minimal script to each label:

```js
// LabelTap.js — attach to each spatial label object
// @input string componentId
script.createEvent("TapEvent").bind(function () {
  global.FixMate.selectComponent(script.componentId);
});
```

## Verification checklist (run inside Lens Studio)

Do **not** mark these complete until executed in the Lens Studio preview:

- [ ] Project opens without errors; scripts compile.
- [ ] Welcome shows; START INSPECTION advances to INSPECTION_SELECTION.
- [ ] Anchor tap transitions to COMPONENT_EXPLORER after the delay.
- [ ] All 7 labels select their component and open COMPONENT_DETAILS.
- [ ] Start Checklist opens the checklist at the first incomplete step.
- [ ] PREV / NEXT / MARK COMPLETE update step text and progress fill.
- [ ] Completing all steps of a component returns to the explorer.
- [ ] REPORT CONCERN shows the amber caution overlay and records the concern.
- [ ] EXIT with incomplete steps shows the red warning, then the summary.
- [ ] Summary totals match completed/incomplete/concern counts.
- [ ] RESTART resets the session and returns to INSPECTION_SELECTION.
- [ ] Preview recording captures each state for demo evidence.

## Known integration notes

- `SafetyManager` binds `TapEvent` for the acknowledge button — place that
  script on the acknowledge button object itself (see its header comment), or
  switch it to `Interactible.onTapStart` like the other managers.
- The prototype performs **manual selection** of components. There is no
  object recognition, and the summary never certifies the bicycle as safe.
- Voice input is not implemented; all interaction is tap-based.
