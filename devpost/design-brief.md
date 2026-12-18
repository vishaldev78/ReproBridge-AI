# AR FixMate — Design Brief

**Project:** AR FixMate — AR bicycle-inspection assistant prototype
**Workflow:** Devpost Learn skill-pack + Snap CLAD + Lens Studio MCP hackathon (1-day prototype timeline)
**Form factor:** Snap SPECS-style smart-glasses concept, demonstrated through a fully interactive web simulation
**Companion documents:** `user-personas.md`, `user-journey.md`, `technical-plan.md` (same directory)

---

## 1. Product Vision

AR FixMate assists a person inspecting a bicycle by putting guidance where the work happens: over the bicycle itself. The user sees the bike, sees spatially anchored labels for the seven components that matter most, taps a label to learn what that component is, then follows a guided checklist that records completion and user-reported concerns. The prototype is deliberately honest about scope: it does not recognize objects automatically, does not diagnose faults, and never declares a bicycle safe to ride.

### Vision statement

> **Transform everyday mechanical inspection into an interactive augmented reality experience.**

### What this means in practice

- Guidance is spatial: labels sit over component regions in the user's view, not inside an abstract menu.
- Guidance is structured: 7 components, 20 inspection steps, one consistent flow.
- Guidance is honest: every safety statement originates from the user ("Report Concern"); the final summary recommends professional inspection whenever concerns exist or steps are incomplete.

## 2. Problem Statement

The PRD defines five problems the concept addresses:

| # | Problem | Concrete manifestation for a bicycle owner |
|---|---|---|
| P1 | Screen-switching | Instructions live on a phone or laptop; the user looks away from the bike after every step. |
| P2 | Component identification for beginners | New owners cannot reliably name or locate components such as brake calipers or the chain. |
| P3 | Memorizing procedures | Inspection sequences are forgotten or performed in inconsistent order. |
| P4 | Manuals lacking spatial context | Written manuals describe parts abstractly, with no anchor to the physical object in front of the reader. |
| P5 | Overlooked safety info | Safety-critical observations are skipped, or noticed but never recorded, so nothing reaches a mechanic. |

AR FixMate answers each problem within its declared scope:

- **P1:** the interface overlays the real-world view (in simulation, an AI-generated first-person camera image), so guidance and bicycle share one visual field.
- **P2:** seven anchored labels make component location explicit; tapping a label opens contextual information about that component.
- **P3:** the guided checklist presents one step at a time with visible progress.
- **P4:** labels are anchored to component regions; info panels describe each component in place.
- **P5:** "Report Concern" is available on every checklist step, and every reported concern appears in the final summary.

### 2.1 Explicit non-goals

The following are out of scope per the PRD and are restated here so the design never drifts into implying them:

- Automatic object recognition — component selection is manual, by tapping anchored labels.
- Voice input — interaction is tap/click on a minimal control set.
- AI fault diagnosis — the prototype describes and structures an inspection; it does not interpret results.
- Backend, accounts, or persistence — a session lives in memory and ends when the app closes.
- A "safe to ride" verdict — the application records user-reported concerns and recommends professional inspection; it never certifies the bicycle.

## 3. Target Users

**Primary:**

- Beginner bicycle owners and commuters who want to check their bike without prior mechanical knowledge (Persona: Alex).
- Maintenance trainees and technical-education students who need a structured, repeatable procedure (Persona: Priya).

**Secondary:**

- Junior workshop technicians performing pre-service checks under supervision (Persona: Marco).
- AR technology enthusiasts and hackathon evaluators assessing glasses-first interaction design (Persona: Sam).

Full personas, including goals, frustrations, and feature mapping: see `user-personas.md`.

## 4. Design Principles

| Principle | Application in the prototype |
|---|---|
| Glasses-first | Every screen is designed as a transparent overlay over the real-world view, not as an app page. `WELCOME` acts as the single boot/start card; everything else floats over the camera view. |
| Minimal | One decision per screen. Each state exposes at most one primary action plus a minimal, glasses-style control set: Previous / Next / Mark Complete / Report Concern / Exit. |
| High contrast | Dark charcoal panels with white text keep content legible over an unpredictable camera background. |
| Spatial | Component labels are anchored to component regions in the view; selection is manual (tap the label) because automatic object recognition is out of scope per the PRD. |
| Hands-free-friendly | The flow assumes minimal input: forward motion through steps is the default path; menus and dense forms are avoided. Voice input is not implemented in this prototype — interaction is tap/click. |
| Honest UX | The prototype states what it does not do: no automatic object recognition, no AI diagnosis, no "bike is safe" verdicts. Concerns are user-reported only; the summary always recommends professional inspection when concerns exist or steps are incomplete. |

## 5. Visual Language

### 5.1 Palette

| Color | Role | Semantic usage |
|---|---|---|
| Dark charcoal | Panel background | All overlay panels and cards; keeps white text readable over the live camera view. |
| White | Primary text | Titles, instructions, step text, component names. |
| Cyan | Accent / interactive | Component labels and hotspots, active controls, progress highlights. Signals "tappable" and "current". |
| Green | Completed | Steps marked complete; completed components in checklist and summary. |
| Amber | Caution | Attention states: pending steps, partial progress indicators. |
| Red | Warning | `SAFETY_WARNING` overlay, reported concerns, concern rows in the summary. |

Color is semantic only — never decorative. A user should be able to infer inspection status from color alone: green = done, amber = outstanding, red = concern.

### 5.2 Typography

- Large, readable type: step titles and instructions are the largest text elements, because a glasses display is read at arm's length from the task.
- Strict hierarchy: component name → step instruction → supporting hint → control labels.
- No long paragraphs: instructions are single sentences; deeper detail lives in the `COMPONENT_DETAILS` panel and is read once, not during a step.
- High-contrast pairings only: white on charcoal; cyan reserved for interactive text.

### 5.3 Layout principles

- Transparent background over the real-world camera view; panels float.
- Anchored labels occupy component regions; info and checklist panels occupy predictable lower/side regions so the bicycle stays visible.
- One primary action per state; secondary controls are smaller and grouped.
- No persistent navigation bars, tab bars, or dashboards — a glasses display cannot afford them and the flow is linear.

### 5.4 Motion and feedback

- Motion is functional, not decorative: state transitions use short, restrained animations (framer-motion in the web simulation) so the user always knows which panel changed.
- Every action produces immediate visible feedback: Mark Complete turns a step green in place; Report Concern opens the warning overlay; progress counters increment.
- No spinners, toasts, or modal chains that would block the view of the bicycle longer than necessary.

### 5.5 Accessibility and legibility

- Large type sizes and high-contrast color pairs assume outdoor lighting and a small optical viewport.
- Status is never conveyed by color alone: green/amber/red states are always paired with text labels ("Complete", "Pending", "Concern").
- Touch targets (anchored labels, controls) are oversized for accuracy at arm's length.

## 6. Anti-Patterns Avoided

| Anti-pattern | Why it is avoided |
|---|---|
| Oversized mobile navigation (tab bars, hamburger menus, dashboards) | Incompatible with a glasses-first overlay; the prototype is a single linear flow, not an app with navigation. |
| Visual clutter (stacked panels, badges, charts) | Obscures the bicycle, which is the entire point of an AR overlay. |
| Fake AI claims (implying object recognition or automatic fault diagnosis) | Recognition and diagnosis are on the PRD out-of-scope list; claiming them would mislead users and evaluators. Selection is manual by design. |
| Safety overreach (declaring the bike "safe to ride") | The prototype only records user-reported concerns and always recommends professional inspection when concerns exist or steps are incomplete. |
| Desktop-style dense forms | Interaction is one tap per decision; no text entry exists anywhere in the flow. |
| Fabricated verification claims | Documentation never claims Lens Studio runtime verification that did not happen; Lens Studio is not available in the build sandbox. |

## 7. How This Brief Maps to the Prototype

The implemented web simulation (Next.js App Router route `/`) realizes every state below; the Lens Studio scripts (`lens-studio/Scripts/`) implement the same flow for glasses hardware and must be wired to scene objects by the developer.

| State | Screen purpose | Dominant design principles |
|---|---|---|
| `WELCOME` | Boot/start card explaining the inspection flow and the manual-selection interaction model. | Minimal, honest UX |
| `INSPECTION_SELECTION` | Real-world view with 7 spatially anchored component labels; user taps a label to choose what to inspect. | Spatial, glasses-first |
| `COMPONENT_EXPLORER` | Browse the 7 components; entry point to per-component information. | Minimal, spatial |
| `COMPONENT_DETAILS` | Contextual information panel for the selected component (what it is, what its inspection covers). | High contrast, honest UX |
| `CHECKLIST` | Guided step-by-step inspection with progress (x of y) and Previous / Next / Mark Complete / Report Concern. | Minimal, hands-free-friendly |
| `SAFETY_WARNING` | Overlay shown when the user reports a concern; records the concern and reinforces safety framing. | Honest UX |
| `INSPECTION_SUMMARY` | Final report: components inspected, steps complete / concern / pending, professional-inspection recommendation. | Honest UX, high contrast |

Implementation locations: state transitions in `src/lib/fixmate/store.ts`, component and step data in `src/lib/fixmate/data.ts`, UI in `src/components/fixmate/`, simulated first-person camera image at `public/ar-view.jpg` with 7 anchored labels overlaid.

### 7.1 Implementation notes per state

- `WELCOME` — the only full-bleed card in the flow; it exists to set expectations (manual selection, no auto-recognition) before the AR view appears.
- `INSPECTION_SELECTION` — the 7 anchored labels are the primary interface; nothing else competes with the view of the bicycle.
- `COMPONENT_EXPLORER` — one compact list/panel over the view; selecting from the list is equivalent to tapping a label, which is the fallback for missed hotspots.
- `COMPONENT_DETAILS` — single info panel per component: what it is, what its inspection covers; entry point to `CHECKLIST`.
- `CHECKLIST` — one step visible at a time with an x-of-y progress indicator; controls are Previous / Next / Mark Complete / Report Concern / Exit, nothing more.
- `SAFETY_WARNING` — overlay only; it never replaces the checklist underneath and returns the user to the exact step they left.
- `INSPECTION_SUMMARY` — counts derived solely from recorded actions (complete steps, concerns, pending steps) plus the professional-inspection recommendation.

## 8. References

- `docs/` — architecture, testing approach, and limitations of the prototype.
- `lens-studio/README.md` — setup guide for wiring the provided scripts inside Lens Studio.
- `demo/demo-script.md` — demonstration walkthrough.
- PRD source: Devpost Learn skill-pack materials for the Snap CLAD + Lens Studio MCP hackathon workflow.
