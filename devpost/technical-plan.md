# AR FixMate — Technical Plan

**Project:** AR FixMate — AR bicycle-inspection assistant prototype (1-day timeline)
**Deliverables:** interactive web simulation (demonstrable prototype) + integration-ready Lens Studio scripts
**Companion documents:** `design-brief.md`, `user-personas.md`, `user-journey.md`

---

## 1. Scope and Honest Status

Two artifacts exist in this repository:

1. **Web simulation** — a fully interactive Next.js application implementing every PRD state (`WELCOME`, `INSPECTION_SELECTION`, `COMPONENT_EXPLORER`, `COMPONENT_DETAILS`, `CHECKLIST`, `INSPECTION_SUMMARY`, plus the `SAFETY_WARNING` overlay) client-side; fully testable in a browser via `bun run dev` at route `/`.
2. **Lens Studio integration sources** — six manager scripts (`lens-studio/Scripts/`) plus a setup guide (`lens-studio/README.md`), authored against documented Lens Studio scripting patterns but **not** executed in Lens Studio: the runtime is not installed in this sandbox. Wiring and runtime verification are follow-up steps for a machine with Lens Studio access.

No documentation in this repository claims Lens Studio preview verification or fabricated test results.

## 2. Stack

| Layer | Technology | Role | Status |
|---|---|---|---|
| Target runtime | Lens Studio (Snap) | Smart-glasses lens hosting the six manager scripts | Scripts delivered as source; runtime verification pending |
| Workflow / learning | Snap CLAD | Certification-aligned lens-authoring workflow | Referenced by project docs |
| Workflow / tooling | Lens Studio MCP | Assisted authoring/wiring workflow for Lens Studio scripts | Used as workflow context; scripts delivered as source |
| Curriculum | Devpost Learn Skill Pack | Hackathon skill-pack structure | Referenced by project docs |
| Lens scripting | JavaScript | Lens Studio scripting API (`@input`, events, SceneObject control) | Delivered in `lens-studio/Scripts/` |
| Simulation framework | Next.js 16 App Router + TypeScript | Single-route app at `/` implementing all states | Implemented |
| Styling | Tailwind CSS 4 + shadcn/ui | AR overlay panels and controls | Implemented |
| State | Zustand | Client-side session state machine | Implemented in `src/lib/fixmate/store.ts` |
| Motion | framer-motion | Overlay and panel transitions | Implemented |
| Version control | Git / GitHub | Source management | In use |
| PRD toolchain | LEAF | Named in the PRD stack | Not exercised by the sandbox prototype |

## 3. Sandbox Substitution

The build environment has no Lens Studio runtime and no camera/glasses hardware. The demonstrable prototype is therefore a web simulation that reuses the PRD's states, data, and logic:

- An AI-generated first-person "camera feed" image (`public/ar-view.jpg`) stands in for the live camera texture, with 7 spatially anchored component labels overlaid at representative positions; the same state machine that the Lens Studio managers implement runs client-side with Zustand.
- This substitution is disclosed everywhere; the simulation is never presented as a live AR capture.

## 4. Architecture

```text
                ┌──────────────────────────────────┐
                │               USER               │
                │  tap label / tap controls /      │
                │  report concern                  │
                └─────────────────┬────────────────┘
                                  │ input events
                ┌─────────────────▼────────────────┐
                │          AR VIEW (LENS)          │
                │  camera feed + 7 anchored labels │
                │  (manual hotspot targets)        │
                └─────────────────┬────────────────┘
                                  │
                ┌─────────────────▼────────────────┐
                │  WELCOME    (WelcomeManager)     │
                └─────────────────┬────────────────┘
                                  │ Start
                ┌─────────────────▼────────────────┐
                │  INSPECTION MODE (InspectionMgr) │
                │  INSPECTION_SELECTION            │
                └─────────────────┬────────────────┘
                                  │ select component (manual)
                ┌─────────────────▼────────────────┐
                │  COMPONENT EXPLORER (ComponentMgr)│
                │  └─ COMPONENT_INFO (details)     │
                └─────────────────┬────────────────┘
                                  │ begin guided inspection
        ┌─────────────────────────▼─────────────────────────┐
        │  GUIDED INSPECTION (ChecklistManager)             │
        │   ┌───────────┐  report concern  ┌─────────────┐  │
        │   │ CHECKLIST │ ───────────────▶ │ SAFETY      │  │
        │   │ step flow │ ◀─────────────── │ ALERTS      │  │
        │   └───────────┘   acknowledge    │ (SafetyMgr) │  │
        │                                  └─────────────┘  │
        └─────────────────────────┬─────────────────────────┘
                                  │ steps processed
                ┌─────────────────▼────────────────┐
                │  PROGRESS MANAGER                │
                │  Zustand store / FixMate         │
                │  namespace: 20 steps + concerns  │
                └─────────────────┬────────────────┘
                                  │ finish / exit
                ┌─────────────────▼────────────────┐
                │  SUMMARY   (SummaryManager)      │
                │  professional-inspection         │
                │  recommendation                  │
                └──────────────────────────────────┘
```

Event flow summary: user input reaches the active manager; managers toggle scene objects or UI panels; all state mutations go through the progress layer so the summary always reflects actual actions.

## 5. Modules

| Module | File | State(s) owned | Responsibilities (per PRD) |
|---|---|---|---|
| WelcomeManager | `lens-studio/Scripts/WelcomeManager.js` | `WELCOME` | Present product name and start prompt; initialize listeners (`TurnOnEvent`); transition to inspection on tap. |
| InspectionManager | `lens-studio/Scripts/InspectionManager.js` | `INSPECTION_SELECTION` | Show/hide the 7 anchored component labels (SceneObject enable/disable); handle manual selection taps (`TapEvent`); open the inspection session. |
| ComponentManager | `lens-studio/Scripts/ComponentManager.js` | `COMPONENT_EXPLORER`, `COMPONENT_DETAILS` | Render the component explorer; display contextual info text (`Component.Text`) for the selected component; hand off to the checklist. |
| ChecklistManager | `lens-studio/Scripts/ChecklistManager.js` | `CHECKLIST` | Present one step at a time; Previous / Next navigation; Mark Complete; advance through the component's steps; report progress. |
| SafetyManager | `lens-studio/Scripts/SafetyManager.js` | `SAFETY_WARNING` (overlay) | Show the warning overlay when a concern is reported; record user-reported concerns; display safety copy; never generate a "safe to ride" verdict. |
| SummaryManager | `lens-studio/Scripts/SummaryManager.js` | `INSPECTION_SUMMARY` | Aggregate step status and concerns; render the summary; recommend professional inspection when concerns exist or steps are incomplete. |

Shared scripting patterns across all six modules: a global `FixMate` namespace for cross-script state, Behavior system messaging for inter-manager events, `DelayedCallbackEvent` for timed transitions, and `@input` bindings declared for scene objects; all bindings must be wired inside Lens Studio by the developer (see `lens-studio/README.md`). Web-simulation counterpart: the same responsibilities are implemented client-side in `src/lib/fixmate/store.ts` (state), `src/lib/fixmate/data.ts` (data), and `src/components/fixmate/` (UI), behind the single route `src/app/page.tsx`.

## 6. State Machine

```text
                     ┌─────────────┐
      boot ────────▶ │   WELCOME   │
                     └──────┬──────┘
                            │ tap Start
                            ▼
              ┌────────────────────────┐
              │  INSPECTION_SELECTION  │ ◀────────────┐
              └───────────┬────────────┘              │ back to
                          │ tap anchored component    │ selection
                          │ label (manual selection)  │
                          ▼                           │
              ┌────────────────────────┐              │
              │   COMPONENT_EXPLORER   │ ─────────────┘
              └───────────┬────────────┘
                          │ open component details
                          ▼
              ┌────────────────────────┐
              │   COMPONENT_DETAILS    │
              └───────────┬────────────┘
                          │ begin guided inspection
                          ▼
              ┌────────────────────────┐   Report Concern   ┌──────────────────┐
              │        CHECKLIST       │ ─────────────────▶ │  SAFETY_WARNING  │
              │ (per-component steps)  │ ◀────────────────  │    (overlay)     │
              └───────────┬────────────┘    acknowledge    └──────────────────┘
                          │ component steps done, or Exit
                          ▼
              ┌────────────────────────┐
              │  INSPECTION_SUMMARY    │
              └────────────────────────┘
```

Notes: `SAFETY_WARNING` is an overlay on top of `CHECKLIST` — the checklist remains the underlying state. Exiting early with incomplete steps triggers an incomplete-warning inside `CHECKLIST` before `INSPECTION_SUMMARY` renders (see `user-journey.md`, EP-2).

## 7. Data Model

Illustrative JSON shapes matching the structures in `src/lib/fixmate/data.ts` (components/steps) and `src/lib/fixmate/store.ts` (session).

```json
// Component — one of 7 (src/lib/fixmate/data.ts)
{
  "id": "brake-system",
  "name": "Brake System",
  "summary": "One-line description shown with the anchored label.",
  "details": "Contextual panel copy shown in COMPONENT_DETAILS: what the brakes do, which inspection steps apply, and why pad contact matters.",
  "anchor": { "x": 0.34, "y": 0.55 },
  "stepIds": ["brake-1", "brake-2", "brake-3", "brake-4"]
}

// InspectionStep — 20 total across the 7 components (3+3+4+3+2+3+2)
{
  "id": "brake-2",
  "componentId": "brake-system",
  "order": 2,
  "title": "Check pad contact",
  "instruction": "Squeeze the brake lever and watch both pads touch the rim together.",
  "hint": "Uneven contact can mean the wheel is out of true or the pads are misaligned."
}

// InspectionSession — in-memory Zustand state; no persistence by design (src/lib/fixmate/store.ts)
{
  "sessionId": "local-session",
  "state": "CHECKLIST",
  "activeComponentId": "brake-system",
  "activeStepIndex": 1,
  "visitedComponentIds": ["front-wheel", "brake-system"],
  "stepStatus": {
    "brake-1": "complete",
    "brake-2": "pending",
    "brake-3": "pending",
    "brake-4": "pending"
  },
  "concerns": [
    {
      "stepId": "front-1",
      "componentId": "front-wheel",
      "note": "Right pad rubs the rim slightly",
      "reportedAt": "session-relative timestamp"
    }
  ]
}
```

Rules encoded by this model:

- Step status is `pending` or `complete`; concerns are a separate list keyed by step, so a step can be complete and still carry a concern.
- All concerns are user-reported; the application computes no safety verdict.
- The summary derives from `stepStatus` + `concerns` only.

## 8. AR Interaction Approach

- **Spatial labels.** 7 labels are anchored to component regions of the view. In the web simulation they are positioned over `public/ar-view.jpg` at normalized coordinates; in a Lens Studio build they are scene objects toggled via enable/disable and positioned by the developer per `lens-studio/README.md`.
- **Manual hotspot selection.** Tapping a label is the only selection mechanism. Automatic object recognition is on the PRD out-of-scope list and is not implemented; the UI states this openly in `WELCOME` and `INSPECTION_SELECTION`.
- **Anchoring limits (honest note).** Anchoring is static per session: labels sit at representative positions over the simulated view and are not continuously re-registered to a moving bicycle. If the bike moves, label alignment drifts; the user re-selects from the visible labels. In a Lens Studio build, world-anchoring quality depends on device tracking and scene setup, and the scripts assume statically positioned scene objects. This limitation is documented, not hidden.
- **Controls.** Minimal glasses-style set only: Previous / Next / Mark Complete / Report Concern / Exit. No text entry anywhere. Voice input is not implemented.

## 9. Error Handling

Per PRD §8, the prototype defines behavior for the following conditions:

| # | Error / edge condition | Prototype behavior | User-facing result |
|---|---|---|---|
| 1 | Missed hotspot tap (fat-finger on a small label) | Anchored labels have generous tap areas; components can also be selected from the explorer list | Selection always recoverable without losing progress |
| 2 | Ambiguous component identification | Selection is manual by design; each label names its component explicitly | No wrong auto-identification is possible; the user always confirms the target |
| 3 | User exits before finishing | Exit warns that steps are incomplete and lists them before confirming | `INSPECTION_SUMMARY` shows pending steps as incomplete |
| 4 | Concern reported on a step not yet completed | Concern is recorded independently of completion status | Step stays pending unless separately marked complete; concern still appears in summary |
| 5 | Simulated view does not match the user's actual bike | The interface labels the view as a simulated first-person feed; anchors are representative positions | No false claim of live recognition; inspection remains usable as a guided procedure |
| 6 | Lens Studio scene objects not wired to scripts | `lens-studio/README.md` lists required objects and `@input` bindings | Missing bindings surface in the Lens Studio console at wiring time (to be checked by a developer with Lens Studio access — not verified in this sandbox) |
| 7 | Session loss (page reload) | No persistence by design (PRD out-of-scope); the session restarts at `WELCOME` | Documented limitation, not a silent failure |

## 10. One-Day Priority Plan

| Tier | Item | Rationale |
|---|---|---|
| P0 | Data model: 7 components, 20 steps (`src/lib/fixmate/data.ts`) | Everything else depends on it |
| P0 | Core state machine: all 6 states + `SAFETY_WARNING` overlay (`src/lib/fixmate/store.ts`) | The PRD flow must run end to end |
| P0 | Checklist flow with progress, Mark Complete, Previous/Next | Core user value |
| P0 | Summary logic: honest recommendation rule (concerns or incomplete → professional inspection) | Safety-honesty guarantee |
| P1 | Anchored-label visuals over the simulated camera view (`public/ar-view.jpg`) | AR feel of the demo |
| P1 | `SAFETY_WARNING` overlay copy and concern recording | Safety path |
| P1 | Lens Studio manager scripts + setup README | Hardware deliverable (source only) |
| P2 | framer-motion transition polish | Presentation quality |
| P2 | Documentation set (`docs/`, `devpost/`, `README.md`, `demo/demo-script.md`) | Evaluator clarity |

## 11. Verification Checkpoints (PRD Part 4, Checkpoints 1–5)

| # | Checkpoint | Procedure | Expected result |
|---|---|---|---|
| 1 | Simulation boots | Run `bun run dev`; open preview at `/` | Route renders `WELCOME` without console errors |
| 2 | Happy path | Walk `WELCOME` → `INSPECTION_SELECTION` → `COMPONENT_EXPLORER` → `COMPONENT_DETAILS` → `CHECKLIST` → `INSPECTION_SUMMARY`, marking all steps complete | Flow completes with no dead ends; summary shows all steps complete |
| 3 | Concern path | On any checklist step, tap Report Concern | `SAFETY_WARNING` overlay opens; concern recorded; concern appears in summary |
| 4 | Summary honesty | Inspect summary with (a) concerns present, (b) steps pending, (c) both | Summary recommends professional inspection in all three cases; "safe to ride" wording appears nowhere |
| 5 | Lens Studio readiness | Open `lens-studio/Scripts/*.js`; review against `lens-studio/README.md` for documented API usage and required scene-object bindings | Scripts are integration-ready source. Runtime verification in Lens Studio is **pending** — it cannot be performed in this sandbox and must be done by a developer with Lens Studio installed |

Checkpoints 1–4 are executable in a browser. Checkpoint 5 is a source-level review plus a deferred wiring task; it is not claimed as passed.

## 12. Risks and Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| 1 | No Lens Studio runtime in the sandbox — scripts cannot be executed or previewed | High | Certain | Deliver integration-ready scripts following documented Lens Studio patterns; ship the fully interactive web simulation as the demonstrable prototype; provide `lens-studio/README.md` and a verification checklist for a Lens Studio-equipped machine |
| 2 | No voice input API | Medium | Certain | Tap-based minimal controls (Previous / Next / Mark Complete / Report Concern / Exit); one-tap-per-decision design keeps the flow glasses-viable |
| 3 | No computer-vision recognition | Medium | By design | Manual hotspot selection is the specified interaction (PRD out-of-scope list); anchored labels make manual selection spatial and fast; UI states this openly |
| 4 | No backend or persistence | Low | Accepted | All client-side per PRD; state held in the Zustand store for the session; reload restarts at `WELCOME`; documented limitation |
| 5 | One-day timeline pressure | High | High | P0/P1/P2 tiers; P0 is the complete runnable flow; polish and docs are P2 |
| 6 | Simulated camera image mistaken for live footage | Medium | Low | Image is labeled as a simulated first-person view in UI copy and documentation |
| 7 | Evaluator expects fabricated AR test results | Medium | Low | Honest-status rule enforced across all documents: browser-testable simulation confirmed, Lens Studio runtime verification explicitly pending |

## 13. Out of Scope (Reaffirmed)

Automatic object recognition; voice input; backend, accounts, and persistence; AI fault diagnosis; any "safe to ride" verdict; any fabricated claim of Lens Studio runtime verification. These exclusions are per the PRD and are restated consistently across `design-brief.md`, `user-personas.md`, and `user-journey.md`.
