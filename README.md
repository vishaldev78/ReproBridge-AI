# AR FixMate

**Your Hands-Free Inspection Assistant**

AR FixMate is an AR bicycle-inspection assistant that guides a rider through a structured, hands-free safety check using spatially anchored on-screen labels, contextual component information, and a guided checklist — replacing paper manuals and memorized routines with a glanceable AR flow. It is a Snap SPECS smart-glasses concept produced on a one-day hackathon timeline (Devpost Learn skill-pack + Snap CLAD + Lens Studio MCP workflow) and is delivered in two implementation forms: a fully interactive web simulation of the complete AR experience, and integration-ready Lens Studio scripts for assembling the actual Lens.

> **Status: experimental prototype (v1.3).** The web simulation is fully interactive in a browser, with a verified v1.1 feature set (EN/HI bilingual UI, optional live camera mode, voice read-aloud guidance, a ~35 s Guided Tour (Judge Mode), session persistence through a local API + SQLite, report history + JSON export, keyboard shortcuts), the v1.2 bring-your-own-object flow (upload any photo, place anchors by tapping), and the v1.3 universal inspection engine: bicycle / motorcycle / scooter templates plus fully custom objects where the user names the parts. The Lens Studio scripts have **not** been executed against the Lens Studio runtime — Lens Studio is not available in this build sandbox — so they are source deliverables that a developer must wire to a Lens Studio scene. Nothing in this repository should be read as "verified in Lens Studio preview". See [docs/limitations.md](docs/limitations.md).

## What is in this repository

The repository contains three deliverable groups:

| Group | Description | Location |
| --- | --- | --- |
| A — Web simulation | The working, demonstrable prototype: the full AR experience (7 states, 7 components, 20 inspection steps) running as a single Next.js route, plus a sessions API | `src/`, `prisma/` |
| B — Lens Studio scripts | Six integration-ready manager scripts plus a setup guide for wiring them into a Lens Studio scene | `lens-studio/` |
| C — Documentation | Planning documents, engineering documentation, and the demo recording script | `devpost/`, `docs/`, `demo/` |

File tree (matching the real paths):

```text
AR-FixMate/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Single route "/" — the complete AR experience simulation
│   │   └── layout.tsx
│   ├── lib/
│   │   ├── fixmate/
│   │   │   ├── data.ts               # Component catalog, inspection steps, safety content
│   │   │   └── store.ts              # Zustand state machine (phases, actions, derived totals)
│   │   └── utils.ts
│   └── components/
│       └── fixmate/                  # Simulation UI: screens, anchored labels, glass panels, overlays
├── lens-studio/
│   ├── README.md                     # Lens Studio setup and wiring guide
│   └── Scripts/
│       ├── WelcomeManager.js
│       ├── InspectionManager.js
│       ├── ComponentManager.js
│       ├── ChecklistManager.js
│       ├── SafetyManager.js
│       └── SummaryManager.js
├── devpost/                          # Planning docs: design brief, user personas, user journey, technical plan
├── docs/
│   ├── architecture.md               # System overview, state machine, module map, data model
│   ├── testing.md                    # Test matrix, Lens Studio test plan, verification log
│   └── limitations.md                # Honest limitation list
├── demo/
│   └── demo-script.md                # 2:30 recording script for the Devpost video
└── public/
    └── ar-view.jpg                   # AI-generated first-person "camera feed" stand-in image
```

## Quick start

Dependencies are already installed in this sandbox (`bun install` has been run). To run the web simulation:

```bash
bun run dev
```

Then open the sandbox **Preview Panel** at `/`. The dev server listens on port 3000, but `localhost:3000` is only reachable inside the sandbox — use the Preview Panel rather than an external browser.

Optional quality check:

```bash
bun run lint
```

## Experience walkthrough

The simulation moves through seven states on the single route `/`:

1. **WELCOME** — Title screen with the app name, tagline, brief guidance, and the Start Inspection action.
2. **INSPECTION_SELECTION** — The simulated real-world view (AI-generated first-person camera image) with 7 spatially anchored component labels that the user taps.
3. **COMPONENT_EXPLORER** — Browsable component information layered over the simulated view.
4. **COMPONENT_DETAILS** — Contextual detail for the selected component, including its inspection steps and a Report Concern action.
5. **CHECKLIST** — Step-by-step inspection for the selected component with Previous / Next / Mark Complete / Report Concern / Exit controls and a progress bar with totals.
6. **INSPECTION_SUMMARY** — Session totals (completed vs. 20 steps), the list of reported concerns, and a closing recommendation.
7. **SAFETY_WARNING** *(overlay)* — Warning overlay reachable from the CHECKLIST and COMPONENT_DETAILS contexts when a concern is reported.

## v1.3 features (universal inspection engine)

- **Object templates** — pick Bicycle, Motorcycle or Scooter after uploading a photo (or stick with the built-in bicycle demo scene). Each template ships real inspection content: 7 parts, 20 steps, safety levels, safety info — fully bilingual (EN/HI).
- **Fully custom objects** — "Something else" mode: name the object (drone, trolley, gym machine, anything) and add up to 8 parts; every part automatically gets the universal 4-step checklist (condition → fasteners → wear → operation, EN/HI).
- **Dynamic everything** — anchored labels, explorer chips, details, checklists, progress totals, the summary and the JSON report export always reflect the active object; the summary chip shows the inspected object name.
- **Template switching** — change the object type anytime via the viewport's grid button without re-uploading the photo; anchors reset and the wizard re-opens.

## v1.2 features (bring your own object)

- **Gallery upload** — the photo button in the scene viewport opens the device gallery/camera chooser; any image (any object, any angle) becomes the scene background. Images are downscaled client-side (≤1600 px JPEG) and stay on the device (`sessionStorage`) — nothing is uploaded to a server.
- **Tap-to-place anchors** — after upload, a "point out components" wizard asks the user to tap each of the 7 component regions on their photo (progress dots, undo, restart, auto-place fallback). Honest by design: manual placement, no object recognition.
- **Scene controls** — replace photo, re-place anchors and back-to-demo controls live in the viewport; the uploaded scene survives a restart and page refresh (this browser session only).
- **Clearer camera fallback** — when live camera is denied/unsupported (e.g. restricted iframe), the toast now points users to the photo-upload path instead of leaving them with just the demo scene.

## v1.1 features (on top of the PRD baseline)

- **EN/HI bilingual UI** — every string (screens, overlays, toasts, component content, step titles) switches between English and Hindi from the HUD language button.
- **Live camera mode** — optionally replace the demo scene with the device's real rear camera (`getUserMedia`) inside the scene viewport; permission denial or missing hardware degrades gracefully back to the demo scene with an explanatory toast.
- **Voice guidance** — optional read-aloud of step titles, completions and safety alerts via the browser's built-in SpeechSynthesis engine (EN-US / HI-IN); no network calls.
- **Guided Tour (Judge Mode)** — a ~35-second scripted walkthrough on the welcome screen that runs the complete flow end-to-end (including a concern report and the early-exit dialog) and lands on the saved summary; ESC or SKIP aborts anytime.
- **Session persistence** — the summary auto-saves the report to `POST /api/sessions` (zod-validated; Prisma + SQLite), shows the 12 most recent sessions in a history panel, and offers a one-click JSON report export for mechanic handoff.
- **Keyboard shortcuts** — `←`/`→` step navigation, `Enter` mark complete, `R` report concern, `ESC` dismiss overlays / stop the tour.
- **Accessibility & resilience** — aria-live announcements, reduced-motion support, a render error boundary, and honest fallbacks for camera/speech unavailability.

## Content model

The inspection content is static and ships with the app (`src/lib/fixmate/data.ts`). No network requests are involved:

| Component | Inspection steps |
| --- | --- |
| Front Wheel | 3 |
| Rear Wheel | 3 |
| Brake System | 4 |
| Handlebar | 3 |
| Seat | 2 |
| Chain | 3 |
| Pedals | 2 |
| **Total** | **20** |

Each step carries a title, an instruction, and a tip; each component additionally carries the anchor position used by the anchored label layer. The data shapes are documented in [docs/architecture.md](docs/architecture.md).

## Features

Per the PRD (Part 6), the experience delivers:

- **AR-first interface** — transparent real-world background with dark charcoal glass panels, white text, cyan accent, green = completed, amber = caution, red = warning; large sans-serif typography and minimal UI designed AR-glasses-first.
- **Component explorer** — 7 components: Front Wheel, Rear Wheel, Brake System, Handlebar, Seat, Chain, Pedals.
- **Contextual info** — what to look for on each component before inspecting it.
- **Interactive checklist** — 20 inspection steps total (3 + 3 + 4 + 3 + 2 + 3 + 2) with explicit completion control.
- **Progress tracking** — a progress bar with totals across the whole session.
- **Safety reminders** — user-reported concerns trigger the SAFETY_WARNING overlay; the app never diagnoses a fault and never declares the bike safe to ride.
- **Inspection summary** — completion totals, the concern list, and a recommendation of professional inspection when concerns exist or steps are incomplete.

Controls are tap- and keyboard-based: **Previous / Next / Mark Complete / Report Concern / Exit** (plus `←` `→` `Enter` `R` `ESC`). Voice **input** is not implemented; voice **read-aloud output** is optional (v1.1). There are no accounts and no AI diagnosis. Inspection content ships client-side; the only network surface is the local sessions API (save + list) and it is optional — the experience degrades gracefully if it fails.

## Design language

The visual system follows the PRD's AR-glasses-first direction:

- Transparent / real-world camera background as the base layer.
- Dark charcoal translucent glass panels for content.
- White body text with a cyan accent for interactive elements.
- State colors: green = completed, amber = caution, red = warning.
- Large sans-serif typography and minimal chrome, optimized for glanceability on a glasses-class display.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), single route `/` (`src/app/page.tsx`) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI primitives | shadcn/ui |
| State | Zustand (`src/lib/fixmate/store.ts`) |
| Animation | framer-motion (phase transitions, `reducedMotion="user"`) |
| Persistence | Prisma + SQLite (`InspectionSession`) behind `GET/POST /api/sessions` (zod-validated) |
| i18n | Custom EN/HI dictionaries (`src/lib/fixmate/i18n.ts`, `data.i18n.ts`) |
| Voice | Browser SpeechSynthesis (client-side, no network) |
| Camera | `getUserMedia` singleton with demo-scene fallback |
| Runtime / package manager | Bun |
| Lens target | Lens Studio (JavaScript manager scripts; external tool, not required to run the simulation) |

## Development notes

- Single route: all seven states render inside `src/app/page.tsx`; there is no page-to-page navigation.
- No environment variables beyond the Prisma `DATABASE_URL` (already configured to `db/custom.db`). The sessions API is optional at runtime — the experience works with persistence disabled.
- `bun run lint` runs ESLint across the project; the dev script fixes the server on port 3000; `bun run db:push` syncs the Prisma schema.
- State lives in the Zustand store (`src/lib/fixmate/store.ts`); content lives in `src/lib/fixmate/data.ts` + the EN/HI dictionaries (`i18n.ts`, `data.i18n.ts`).

## Using the Lens Studio scripts

The files in `lens-studio/Scripts/` are the source deliverables for the real Lens. They use `// @input` bindings, `TurnOnEvent` / `TapEvent` / `DelayedCallbackEvent`, `SceneObject` enable/disable, `Component.Text`, a shared global `FixMate` namespace, and Behavior system messages. To assemble the Lens, a developer wires these scripts to actual Lens Studio scene objects following the setup guide in [lens-studio/README.md](lens-studio/README.md).

**Honest caveat:** these scripts have not been executed against the Lens Studio runtime because Lens Studio is unavailable in the build sandbox. They are integration-ready source files, not a verified Lens. The post-wiring steps a developer must run are listed in [docs/testing.md](docs/testing.md) (Lens Studio test plan, section 3).

## Project status

- **Classification:** experimental prototype (one-day hackathon build, v1.1 polish pass).
- **Web simulation:** fully interactive in a browser; the demonstrable deliverable. v1.1 features verified in [docs/testing.md](docs/testing.md) section 2b (entries 1–2), with pending-human-pass rows honestly marked (live camera on real hardware, audible speech, export file, reduced-motion).
- **Lens Studio scripts:** unverified at runtime; pending wiring and preview by a developer with Lens Studio.
- **Timeline:** one-day prototype; the docs describe what exists, not what is planned.

## Limitations (summary)

- Lens Studio was not available in the build environment; the scripts are unverified at runtime and no Lens preview recording exists.
- Component selection is manual (tap an anchored label) — there is no automatic object recognition, by design per the PRD.
- Safety alerts are user-reported concerns only; the app never certifies the bike as safe to ride.
- Voice input is not implemented (voice read-aloud output is optional, v1.1).
- Persistence covers saved session reports (local API + SQLite + JSON export); an in-progress session still lives in memory only.

The full list, with demo impact and suggested next steps: [docs/limitations.md](docs/limitations.md).

## Vision

From the PRD: make routine equipment inspections hands-free, guided, and consistent with AR glasses — starting with bicycles — so anyone can complete a safety check with confidence, without tools, manuals, or memorized steps.

## Related documents

- [docs/architecture.md](docs/architecture.md) — system overview, state machine, module map, data model, event flow.
- [docs/testing.md](docs/testing.md) — functional matrix, AR/simulation checks, Lens Studio test plan, verification log.
- [docs/limitations.md](docs/limitations.md) — full honest limitation list.
- [demo/demo-script.md](demo/demo-script.md) — 2:30 recording script mapped to the real UI states.
- [lens-studio/README.md](lens-studio/README.md) — Lens Studio setup and wiring guide.
- [devpost/](devpost/) — design brief, user personas, user journey, technical plan (PRD).
#   R e p r o B r i d g e - A I  
 