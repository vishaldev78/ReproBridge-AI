# Architecture

Audience: developers extending AR FixMate. Companion documents: [testing.md](testing.md), [limitations.md](limitations.md), root [README](../README.md). Planning context: [../devpost/](../devpost/) (design brief, user personas, user journey, technical plan / PRD).

## 1. System overview

AR FixMate is a client-side AR bicycle-inspection assistant with two implementation targets that share one logical architecture:

| Target | Technology | Status |
| --- | --- | --- |
| Web simulation | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + shadcn/ui + Zustand + framer-motion; single route `/` (`src/app/page.tsx`); session persistence via `POST/GET /api/sessions` (Prisma + SQLite) | Fully interactive in a browser; the demonstrable prototype |
| Lens Studio scripts | Six JavaScript manager scripts (`lens-studio/Scripts/`) wired to a Lens Studio scene | Integration-ready source files; NOT executed against the Lens Studio runtime (Lens Studio unavailable in the build sandbox) |

Both targets implement the same logical model: a linear state machine, six manager responsibilities, a static catalog of 7 components / 20 inspection steps, user-reported safety concerns, and a closing summary. Neither target has accounts, AI diagnosis, or automatic recognition. The web target additionally persists session reports to a local SQLite database through an API route (v1.1); the Lens target remains fully on-device by design.

## 2. State machine

### 2.1 Main flow

```text
+---------+  Start Inspection  +----------------------+  tap anchored label  +--------------------+
| WELCOME | -----------------> | INSPECTION_SELECTION | -------------------> | COMPONENT_EXPLORER |
+---------+                    | (7 anchored labels   |                      +---------+----------+
                               |  over camera view)   |                                | open details
                               +----------------------+                                v
                                                                              +---------------------+
                                                                              |  COMPONENT_DETAILS  |
                                                                              +----------+----------+
                                                                                         | start checklist
                                                                                         v
                                                                                +-----------------+
                                                                                |    CHECKLIST    |
                                                                                +---------+-------+
                                                                                         | finish inspection
                                                                                         v
                                                                                +---------------------+
                                                                                | INSPECTION_SUMMARY  |
                                                                                +---------------------+
```

### 2.2 Safety overlay

`SAFETY_WARNING` is an overlay state, not a linear stop. It is reachable from two contexts and returns to the context that raised it:

```text
                    +-------------------+
                    |  SAFETY_WARNING   |
                    |  (overlay state)  |
                    +-------------------+
                       ^             ^
        Report Concern |             |  Report Concern
      (COMPONENT_DETAILS)      (CHECKLIST)
```

- Triggered by the Report Concern control in COMPONENT_DETAILS or in CHECKLIST.
- Records the user-reported concern in the session, then resumes the interrupted context.
- Exit is the only control that abandons the session.

### 2.3 Transition triggers

| From | Trigger | To |
| --- | --- | --- |
| WELCOME | Start Inspection | INSPECTION_SELECTION |
| INSPECTION_SELECTION | tap a component label | COMPONENT_EXPLORER |
| COMPONENT_EXPLORER | open details | COMPONENT_DETAILS |
| COMPONENT_EXPLORER / COMPONENT_DETAILS | Report Concern | SAFETY_WARNING (overlay) |
| COMPONENT_DETAILS | start checklist | CHECKLIST |
| CHECKLIST | Previous / Next | CHECKLIST (step index changes) |
| CHECKLIST | Mark Complete | CHECKLIST (step marked; progress updates) |
| CHECKLIST | Report Concern | SAFETY_WARNING (overlay) |
| CHECKLIST | finish inspection | INSPECTION_SUMMARY |
| Explorer / Details / Checklist | Exit | WELCOME (session reset) or INSPECTION_SUMMARY when the session is ended, per the in-app flow |

## 3. Module map (six managers)

The same six responsibilities exist in both targets. In the web simulation they are implemented as Zustand store actions plus React components; in Lens Studio they are one script per manager.

| Manager | Responsibility | Web simulation target | Lens Studio target |
| --- | --- | --- | --- |
| WelcomeManager | Intro screen, tagline, Start Inspection entry point | Welcome section of `src/app/page.tsx`; `startInspection()` action in `src/lib/fixmate/store.ts` | `lens-studio/Scripts/WelcomeManager.js` |
| InspectionManager | Session lifecycle: phase transitions, Exit reset, session-wide progress totals | Phase machine + progress selectors in `src/lib/fixmate/store.ts` | `lens-studio/Scripts/InspectionManager.js` |
| ComponentManager | Component catalog, anchored label layer, explorer/details content | `src/lib/fixmate/data.ts` + explorer/details components in `src/components/fixmate/` | `lens-studio/Scripts/ComponentManager.js` |
| ChecklistManager | Per-component step navigation, step completion, step-level progress | Checklist component + `completeStep()` / navigation actions in `src/lib/fixmate/store.ts` | `lens-studio/Scripts/ChecklistManager.js` |
| SafetyManager | Concern capture and SAFETY_WARNING overlay display | Safety overlay component + `reportConcern()` action in `src/lib/fixmate/store.ts` | `lens-studio/Scripts/SafetyManager.js` |
| SummaryManager | Aggregate completion, concern list, professional-inspection recommendation | Summary component + derived selectors in `src/lib/fixmate/store.ts` | `lens-studio/Scripts/SummaryManager.js` |

Shared contracts: in the web target the Zustand store is the single source of truth; in the Lens target the managers coordinate through a shared global `FixMate` namespace and Behavior system messages.

## 4. Data model

The logical shapes follow the PRD (technical plan in `../devpost/`):

```json
// Component (PRD shape)
{
  "id": "brake-system",
  "name": "Brake System",
  "summary": "Short contextual description shown in the explorer.",
  "details": "Longer guidance shown on the details screen.",
  "inspectionSteps": ["brake-1", "brake-2", "brake-3", "brake-4"],
  "anchor": { "x": 0.62, "y": 0.34 }
}
```

```json
// InspectionStep (PRD shape)
{
  "id": "brake-1",
  "componentId": "brake-system",
  "title": "Check lever feel",
  "instruction": "Pull each brake lever and confirm firm, consistent resistance.",
  "tip": "A spongy lever usually points to cable slack or pad wear."
}
```

```json
// Inspection Session (PRD shape)
{
  "status": "in-progress",
  "startedAt": "2025-01-01T10:00:00Z",
  "currentComponentId": "brake-system",
  "completedSteps": { "brake-1": true, "front-wheel-1": true },
  "concerns": [
    { "componentId": "brake-system", "stepId": "brake-2", "note": "Left lever feels soft" }
  ]
}
```

Implementation notes (web target):

- The catalog is a static module (`src/lib/fixmate/data.ts`): 7 components, 20 steps (3 + 3 + 4 + 3 + 2 + 3 + 2). It is imported at build time; the catalog itself involves no fetch.
- The web implementation stores `completedSteps` as a `stepId -> boolean` map and `concerns` as an array of concern records in the Zustand store (`src/lib/fixmate/store.ts`).
- Derived values (completion counts, per-component progress, whether to recommend professional inspection) are computed from the map/array at render time, not stored.
- v1.1 persistence: when the summary opens, the session is serialized and `POST`ed to `/api/sessions`, which validates it with zod and stores an `InspectionSession` row (Prisma, SQLite at `db/custom.db`; concerns as a JSON string in `concernsJson`). The summary also `GET`s the 12 most recent sessions for the history panel. Display strings (component names, step titles, UI copy) additionally resolve through `src/lib/fixmate/data.i18n.ts` + `src/lib/fixmate/i18n.ts` (EN/HI).

## 5. Event flow

### 5.1 Web simulation

```text
user action (tap)
  -> React event handler (src/components/fixmate/)
    -> Zustand store action (src/lib/fixmate/store.ts)
      -> state change (phase, currentComponentId, completedSteps map, concerns array)
        -> derived selectors recompute (progress totals, recommendation flag)
          -> React re-render + framer-motion phase transition
```

Example: tapping the Brake System anchored chip on INSPECTION_SELECTION calls the component-selection store action; the store sets `currentComponentId` and advances the phase; the explorer panel renders Brake System content over the simulated camera view.

### 5.2 Lens Studio scripts (source-level flow; runtime unverified)

The scripts coordinate through a shared global `FixMate` namespace and Behavior system messages:

```text
TapEvent on a hotspot / UI button
  -> manager script handler (e.g. ComponentManager.js)
    -> updates the shared FixMate global (phase, current component, step index)
      -> sends a Behavior system message to listening scripts
        -> target script (e.g. ChecklistManager.js) enables/disables its SceneObjects
           and writes text via Component.Text
```

Supporting patterns used across the scripts:

- `// @input` bindings attach scene objects and Text components to each manager.
- `TurnOnEvent` initializes each manager when its SceneObject turns on.
- `DelayedCallbackEvent` implements timed transitions (for example, a splash delay).
- `SceneObject` enable/disable swaps screens instead of instantiating objects.

Status caveat: this is the flow the source files are written to perform. The scripts have not been executed in Lens Studio; `@input` bindings and Behavior wiring must be validated by a developer following `../lens-studio/README.md` and the test plan in [testing.md](testing.md) section 3.

## 6. Rendering approach (web simulation)

- **Camera feed substitute:** an AI-generated first-person "camera feed" image (`public/ar-view.jpg`) fills the viewport as the real-world view. v1.1 adds an optional **live camera mode**: the user can toggle `getUserMedia` (rear-facing camera preferred) inside the scene viewport. Permission denial, missing hardware, or unsupported contexts (e.g. an iframe without camera permissions) degrade honestly back to the demo scene with an explanatory toast; the stream is a shared singleton (`src/hooks/use-camera.ts`) so screens can remount without re-prompting.
- **Anchored labels:** the 7 component labels are absolutely positioned chips with connector dots anchored to regions of the depicted bicycle. They are tap targets that drive the state machine. Positions are approximate 2D regions, not true 3D world anchors (see [limitations.md](limitations.md)).
- **Glass panels:** dark charcoal translucent panels with white text, cyan accent, green = completed, amber = caution, red = warning; large sans-serif typography; minimal AR-glasses-first chrome.
- **Transitions:** framer-motion animates phase changes; `MotionConfig reducedMotion="user"` respects the OS reduced-motion preference. Step text in the checklist animates per step.
- **Single route:** all states render inside `src/app/page.tsx`; there is no client-side routing.

## 6.1 v1.1 runtime services (web target)

| Capability | Implementation | File(s) |
| --- | --- | --- |
| Session persistence + history | `POST /api/sessions` (zod-validated) and `GET /api/sessions` (12 latest) over Prisma `InspectionSession` | `src/app/api/sessions/route.ts`, `prisma/schema.prisma` |
| Live camera mode | Shared `MediaStream` singleton; per-viewport `<video>` layer with honest fallback | `src/hooks/use-camera.ts`, `SceneViewport.tsx` |
| Voice guidance | Browser `SpeechSynthesis` read-aloud of step titles, completions and safety alerts; EN-US / HI-IN voices; no network calls | `src/hooks/use-voice.ts`, `VoiceAnnouncer.tsx` |
| EN/HI bilingual UI | String dictionaries + localized component content; language state in the store; `tmpl` token interpolation | `src/lib/fixmate/i18n.ts`, `src/lib/fixmate/data.i18n.ts`, `src/lib/fixmate/localize.ts` |
| Guided Tour (Judge Mode) | Scripted ~35 s walkthrough driving the same store actions a real user taps; tap-blocking overlay + banner; ESC / SKIP abort | `src/lib/fixmate/guidedTour.ts`, `TourBanner.tsx` |
| Keyboard shortcuts | `←`/`→` step navigation, `Enter` complete, `R` concern draft, `ESC` dismiss/stop tour (ignored while typing) | `KeyboardShortcuts.tsx` |
| Accessibility announcements | `aria-live` regions for state changes, voice announcements and the tour banner | `VoiceAnnouncer.tsx`, `page.tsx` |
| Crash containment | Render-phase error boundary with reload action; async paths try/catch in store and tour | `ErrorBoundary.tsx`, `store.ts`, `guidedTour.ts` |
| Report export | Client-side JSON report download (session, totals, per-component status, concerns, disclaimer) | `SummaryScreen.tsx` |

## 7. Error handling

PRD §8 requirements mapped to actual implemented behaviors in this build. The web target's only network surface is the sessions API (v1.1); every other row below is a client-side behavior.

| PRD §8 scenario | Required behavior | Implemented behavior in this build |
| --- | --- | --- |
| Real-world view unavailable (no camera / missing image) | Degrade to a usable non-camera view; session remains functional | Demo scene image always renders as the base layer; the optional live camera degrades back to the demo scene on denial/unavailability with a toast, and the session continues (v1.1) |
| Unknown component or step id requested | Reject invalid navigation; remain on the current state | Navigation is driven only by ids from the static catalog in `src/lib/fixmate/data.ts` (TypeScript); unknown ids fall back to the explorer per TRD §8 |
| Session interrupted (Exit control or page reload) | Return to a clean start; no partial data carried forward | Exit with incomplete steps shows the warning dialog, then the summary; completed reports are persisted via the API, but an in-progress session itself still lives only in memory — a reload restarts cleanly |
| Concern reported mid-checklist | Record the concern without losing the user's step position | The concern is stored via the store action and the SAFETY_WARNING overlay appears above the interrupted context; dismissing resumes it |
| Summary produced with incomplete steps | Summary must disclose incomplete work and recommend professional inspection | The summary totals completed vs. 20 steps and recommends professional inspection when concerns exist or steps are incomplete; the same recommendation enum is persisted with the report |
| Save/history API failure | The experience must keep working without persistence | `saveSession()`/`fetchHistory()` catch failures, log them, and surface a "save failed" toast; the summary remains fully usable |
| Render-time crash | Fail visibly with a recovery path | `FixMateErrorBoundary` shows a glass-panel fallback with a reload action instead of a blank screen |
| Lens script binding failure (missing SceneObject / unbound `@input`) | Fail visibly rather than silently | The scripts follow the binding conventions documented in `../lens-studio/README.md`; runtime behavior is NOT verified (Lens Studio unavailable) |

## 8. Performance notes

- Single static route; the catalog and both language dictionaries are bundled at build time — the only runtime fetches are the two persistence calls on the summary screen.
- Assets: one demo image (`public/ar-view.jpg`) plus CSS overlay layers; optional live camera uses the browser's native `MediaStream` pipeline (no WebGL, no computer vision).
- Hot components are memoized (`SceneViewport`, `AnchoredLabels`, `HudTop`, `FooterHud`); store subscriptions use fine-grained selectors so a progress change does not re-render the HUD chrome.
- `MotionConfig reducedMotion="user"` disables animations for users with the OS reduced-motion preference; framer-motion is confined to phase/step transitions.
- The camera stream is a singleton: toggling screens in live mode re-attaches the existing `MediaStream` instead of re-opening the device; switching to demo mode releases the hardware.
- Speech runs entirely on the client's `SpeechSynthesis` engine — zero network cost; utterances are canceled before each new one to avoid overlap.
- The heaviest render pass is the initial viewport paint of the background image and the 7 anchored chips.
