# AR FixMate — User Journey Document

This document maps the five journeys defined in the PRD (Journeys A–E) onto the implemented prototype. Every step names the exact application state it occurs in. The state vocabulary is fixed:

| State | Meaning |
|---|---|
| `WELCOME` | Boot/start card |
| `INSPECTION_SELECTION` | Real-world view with 7 anchored component labels |
| `COMPONENT_EXPLORER` | Component browsing |
| `COMPONENT_DETAILS` | Contextual info panel for one component |
| `CHECKLIST` | Guided per-component step flow |
| `SAFETY_WARNING` | Overlay raised when the user reports a concern |
| `INSPECTION_SUMMARY` | Final honest session report |

### Journey Map

```text
WELCOME ──tap Start──▶ INSPECTION_SELECTION ──tap label──▶ COMPONENT_EXPLORER
                                                                        │
                                                            open details▼
                                                            COMPONENT_DETAILS
                                                                        │
                                                         begin inspection▼
  INSPECTION_SUMMARY ◀──done / Exit── CHECKLIST ◀─acknowledge─ SAFETY_WARNING
        (Journey E)                    (Journeys C–D)          (overlay, EP-1)
```

Journeys are sequential but not rigid: from `CHECKLIST` the user can go back through the explorer and selection states at any time, and the state machine preserves recorded progress (see the state diagram in `technical-plan.md`).

---

## Journey A — Start Inspection

Purpose: get the user from opening the app to an active inspection session with minimal friction. Entry: app opened. Exit: a component label tapped (hands off to Journey B).

| # | User action | System response | State | Success criterion |
|---|---|---|---|---|
| A1 | Opens the app (browser at route `/`, or puts on the glasses in the target build) | Boot card shows the product name, a one-line purpose, and a Start control | `WELCOME` | User can start with a single tap; no accounts, no setup |
| A2 | Taps Start | Session initializes in memory; the real-world view appears with 7 spatially anchored component labels | `INSPECTION_SELECTION` | All 7 labels (Front Wheel, Rear Wheel, Brake System, Handlebar, Seat, Chain, Pedals) are visible and tappable |
| A3 | Reads the on-screen guidance | The interface states that selection is manual — there is no automatic object recognition — and how to tap labels | `INSPECTION_SELECTION` | User understands the interaction model before selecting anything |

## Journey B — Explore Components

Purpose: let the user browse what the bike is made of, before or during inspection. Entry: an anchored label tapped. Exit: the user commits to inspecting a component (hands off to Journey C).

| # | User action | System response | State | Success criterion |
|---|---|---|---|---|
| B1 | Taps an anchored label (for example, Chain) | Explorer opens with the tapped component highlighted; all 7 components remain browsable | `COMPONENT_EXPLORER` | Component list is reachable from any anchored label |
| B2 | Selects a component | Contextual info panel shows what the component is and what its inspection covers | `COMPONENT_DETAILS` | Info is presented without leaving the AR view |
| B3 | Returns and picks another component | Selection state is preserved; visited components remain tracked for the session | `COMPONENT_EXPLORER` | Browsing never loses session progress |

## Journey C — Inspect a Component

Purpose: guided, step-by-step inspection of one component. Entry: Begin inspection from `COMPONENT_DETAILS`. Exit: component steps finished or a concern reported (hands off to Journey D or EP-1).

| # | User action | System response | State | Success criterion |
|---|---|---|---|---|
| C1 | Chooses to inspect the selected component | Checklist opens at step 1 of N for that component | `CHECKLIST` | Step count matches the data model (Front Wheel 3, Rear Wheel 3, Brake System 4, Handlebar 3, Seat 2, Chain 3, Pedals 2) |
| C2 | Reads the instruction; taps Previous / Next | Step index and progress (x of y) update | `CHECKLIST` | Navigation never dead-ends |
| C3 | Taps Mark Complete | The step is recorded complete and the system advances | `CHECKLIST` | Status is stored for the session (in-memory, no persistence by design) |
| C4 | Notices something wrong; taps Report Concern | Warning overlay opens over the checklist | `SAFETY_WARNING` | The concern path is available on every step |

## Journey D — Complete Checklist

Purpose: finish all steps for the components the user chose to inspect, recording status honestly. Entry: checklist in progress. Exit: all chosen components processed (hands off to Journey E).

| # | User action | System response | State | Success criterion |
|---|---|---|---|---|
| D1 | Works through the remaining steps | Progress bar and per-step status update (complete / pending) | `CHECKLIST` | Progress reflects only actual user actions |
| D2 | Reports concerns where observed | Each concern is recorded against its step; the overlay confirms and returns to the checklist | `SAFETY_WARNING` → `CHECKLIST` | Reporting a concern never auto-completes a step |
| D3 | Completes the final step of a component | The component is marked finished; the user can move to the next component | `CHECKLIST` | Component completion is explicit, never inferred |

## Journey E — Finish Inspection

Purpose: produce an honest end-of-session report. Entry: Exit tapped or final component processed. Exit: summary read; session ends.

| # | User action | System response | State | Success criterion |
|---|---|---|---|---|
| E1 | Finishes the chosen components, or taps Exit early | If steps remain incomplete, a warning lists exactly what is outstanding | `CHECKLIST` | Nothing is silent: incomplete work is surfaced before finishing |
| E2 | Confirms finish | Summary renders: components inspected, steps complete / concern / pending | `INSPECTION_SUMMARY` | Counts match the session record |
| E3 | Reads the recommendation | The summary recommends professional inspection whenever concerns exist or steps are incomplete; it never declares the bicycle safe to ride | `INSPECTION_SUMMARY` | Wording matches the honest-status rule |

---

## Edge Paths

### EP-1: Reporting a Concern (`SAFETY_WARNING`)

1. User taps Report Concern on any checklist step.
2. System opens the `SAFETY_WARNING` overlay on top of `CHECKLIST` (the checklist remains the underlying state).
3. User acknowledges the warning.
4. The concern is recorded against that step and its component.
5. System returns to the same step; step status is unchanged unless the user separately marks it complete.
6. The concern appears in `INSPECTION_SUMMARY` and strengthens the professional-inspection recommendation.

Invariants that hold on this path: reporting a concern never completes a step; the overlay always returns to the exact step the user left; the concern is stored against both its step and its component.

### EP-2: Early Exit with Incomplete Steps

1. User taps Exit before completing all steps of the open component.
2. System warns that steps are incomplete and lists them.
3. User either returns to the checklist or confirms the exit.
4. On confirmation, `INSPECTION_SUMMARY` renders with pending steps shown as incomplete.
5. In this path the professional-inspection recommendation is always present, because incomplete steps exist.

### Honesty Invariants Across All Journeys

- Progress is derived only from recorded user actions; no step is ever completed automatically or by inference.
- Concerns are user-reported only; the application never generates its own safety assessment.
- No journey ever produces a "safe to ride" outcome; the only verdict the summary can express is a recommendation to have the bicycle inspected professionally when concerns exist or steps are incomplete.
- No journey requires text entry, an account, a network call, or voice input.

### Session Lifecycle Notes

- A session lives entirely in memory (no backend, no persistence). Reloading the web simulation or restarting the lens returns the user to `WELCOME` with a fresh session; this is documented behavior, not a failure mode.
- Reporting a concern never completes a step, and marking a step complete never records a concern; the two actions are independent and both are reflected in `INSPECTION_SUMMARY`.
- The summary is the only place a session is "closed". There is no other destructive action besides Exit, which always passes through the EP-2 warning when steps are incomplete.

---

## Reproducing the Journeys

### (a) Web Simulation — testable today

Every journey above is implemented client-side in the Next.js App Router application: states and transitions in `src/lib/fixmate/store.ts`, component and step data in `src/lib/fixmate/data.ts`, UI in `src/components/fixmate/`, single route `/`. The simulated real-world view is the AI-generated first-person image `public/ar-view.jpg` with 7 spatially anchored labels overlaid. Run `bun run dev` and open the preview panel at `/`; all journeys are fully testable in a browser.

### (b) Lens Studio Build — source delivered, wiring pending

The six scripts in `lens-studio/Scripts/` implement the same journeys for glasses hardware:

| Journey | Lens Studio module |
|---|---|
| A — Start inspection | `WelcomeManager.js`, `InspectionManager.js` |
| B — Explore components | `ComponentManager.js` |
| C — Inspect a component | `ComponentManager.js`, `ChecklistManager.js` |
| D — Complete checklist | `ChecklistManager.js`, `SafetyManager.js` |
| E — Finish inspection | `SummaryManager.js` |
| EP-1 / EP-2 (edge paths) | `SafetyManager.js`, `SummaryManager.js` |

The scripts use documented Lens Studio scripting patterns (`@input` bindings, `TurnOnEvent` / `TapEvent` / `DelayedCallbackEvent`, SceneObject enable/disable, `Component.Text`, a global `FixMate` namespace, Behavior system messaging) and must be wired to scene objects by the developer following `lens-studio/README.md`. Status: source delivered; runtime verification has not been performed because Lens Studio is not available in the build sandbox. These journeys are not claimed as verified on glasses hardware.

### (c) Demonstration Path

For evaluator-facing walkthroughs, the two paths above are demonstrated in the order described by `demo/demo-script.md`: first the interactive web simulation (live, testable), then the Lens Studio script set as source-level evidence of the hardware path, with the pending-verification status stated explicitly during the demo.

### Traceability Summary

| Journey | States traversed | Web simulation | Lens Studio scripts |
|---|---|---|---|
| A | `WELCOME` → `INSPECTION_SELECTION` | Implemented | `WelcomeManager.js`, `InspectionManager.js` (unwired) |
| B | `INSPECTION_SELECTION` → `COMPONENT_EXPLORER` → `COMPONENT_DETAILS` | Implemented | `ComponentManager.js` (unwired) |
| C | `COMPONENT_DETAILS` → `CHECKLIST` | Implemented | `ComponentManager.js`, `ChecklistManager.js` (unwired) |
| D | `CHECKLIST` ⇄ `SAFETY_WARNING` | Implemented | `ChecklistManager.js`, `SafetyManager.js` (unwired) |
| E | `CHECKLIST` → `INSPECTION_SUMMARY` | Implemented | `SummaryManager.js` (unwired) |
| EP-1 | `CHECKLIST` → `SAFETY_WARNING` → `CHECKLIST` | Implemented | `SafetyManager.js` (unwired) |
| EP-2 | `CHECKLIST` (warning) → `INSPECTION_SUMMARY` | Implemented | `SummaryManager.js` (unwired) |
