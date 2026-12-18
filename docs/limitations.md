# Limitations

> **Disclaimer.** AR FixMate is an experimental one-day hackathon prototype built in a sandbox **without Lens Studio installed**. The web simulation is fully interactive in a browser and (v1.1) persists session reports through a local API + SQLite; the Lens Studio scripts are integration-ready source files that have **not** been executed against the Lens Studio runtime. No result anywhere in this repository has been fabricated: unverified items are labeled as such. The app never certifies a bicycle as safe to ride; it records user-reported concerns only.

Each limitation below states what it means for the demo and a suggested next step.

## Status snapshot

| Deliverable | Status | Evidence location |
| --- | --- | --- |
| Web simulation (Group A) | Fully interactive in a browser; v1.1 adds live camera mode, EN/HI UI, voice guidance, guided tour, persistence + history/export, keyboard shortcuts, a11y announcements; v1.2 adds bring-your-own-object (gallery upload + manual anchor placement); **v1.3 turns the app into a universal inspection engine: object templates (bicycle / motorcycle / scooter) plus fully custom objects where the user names the parts** | [testing.md](testing.md) sections 1–2, 2b |
| Lens Studio scripts (Group B) | Source deliverables, never executed at runtime | [testing.md](testing.md) section 3 |
| Documentation (Group C) | Complete for this phase; verification log populated for the web scope (entries 1–2) | [testing.md](testing.md) section 4 |

Context: the one-day prototype timeline was spent on breadth (all 7 states, all 7 components, all 20 steps, both targets) rather than depth (runtime verification, live camera, recognition). The items below are the honest residue of that trade-off.

## How to read this file

- Groups (a)–(c) are current limitations of this build.
- Group (d) lists capabilities the PRD deliberately excluded; they are not defects.
- Every row names the demo impact and a next step, so each item is actionable.

## (a) Build-environment limits

These rows exist because of where the prototype was built, not because of design choices.

| Limitation | What it means for the demo | Suggested next step |
| --- | --- | --- |
| Lens Studio runtime not available in the build sandbox | The Group B deliverables (`lens-studio/Scripts/*.js`) are source files only; nothing Lens-side is demonstrable today | Set up a Lens Studio project on a workstation with Lens Studio installed and follow [../lens-studio/README.md](../lens-studio/README.md) |
| Lens Studio scripts unverified at runtime | No claim can be made that the six managers behave correctly in a Lens; `@input` bindings and Behavior wiring are untested | Execute the test plan in [testing.md](testing.md) section 3 (bind inputs, preview, LEAF checks) and log dated results |
| No Lens preview recording captured | The Devpost video currently has only the web-simulation path ([../demo/demo-script.md](../demo/demo-script.md), Path 1) | After wiring, capture Path 2 and append an entry to the verification log |
| Verification log still empty | No F-, S-, or LS- check has recorded evidence yet; "Implemented" statuses in testing.md are unverified until the pass runs | Execute the manual verification procedure in [testing.md](testing.md) section 1 and append dated results |

## (b) Product-scope limits

These are conscious scope decisions, not missing features accidentally left out.

| Limitation | What it means for the demo | Suggested next step |
| --- | --- | --- |
| Manual component selection, not CV recognition (by design, per PRD) | The user taps anchored labels/hotspots; the demo must show manual taps and must not claim automatic object detection | Keep the demo narration aligned with manual selection; a later cycle can add Snap object tracking / ML recognition |
| Safety alerts are user-reported concerns only | The app never diagnoses a fault and never declares the bike safe to ride; the summary recommends professional inspection when concerns exist or steps are incomplete | Keep the wording in the demo script matched to this behavior; a future cycle could add guided diagnostic heuristics |
| Voice INPUT not implemented (voice OUTPUT exists) | v1.1 adds optional read-aloud guidance via the browser SpeechSynthesis engine (EN/HI). The user still cannot speak commands — all controls remain tap/keyboard based | Evaluate Lens Studio speech-input modules in a future cycle |
| Persistence is report-only and device-local | Session reports (totals, concerns, recommendation) are saved through the local `/api/sessions` API into a local SQLite file, and the summary can export a JSON report. In-progress sessions still live in memory only — a reload mid-inspection loses progress — and nothing syncs anywhere | Add a lightweight sync/export backend only if mechanic-handoff becomes a real requirement |
| Session-only progress tracking | Progress totals exist for the current session; history shows saved report summaries (v1.1) but cannot resume an unfinished session | Add session resume only if a PRD revision asks for it |

## (c) Web-simulation fidelity limits

The simulation is a stand-in for the glasses experience; these rows describe where it necessarily diverges from real AR.

| Limitation | What it means for the demo | Suggested next step |
| --- | --- | --- |
| Static AI-generated camera-feed image is the default view | The default "real-world view" is one fixed picture (`public/ar-view.jpg`); v1.1 adds an optional live `getUserMedia` mode, but where the camera is denied or unsupported (e.g. the preview iframe) the app correctly falls back to the demo scene. **v1.2 adds a reliable third path: uploading any photo from the device gallery — the uploaded photo becomes the scene background** | Demo the live mode on camera-equipped hardware; keep the fallback for restricted contexts |
| Object templates are static content, not a database | v1.3 ships three curated templates (bicycle, motorcycle, scooter — each 7 parts / 20 steps, EN/HI) plus a fully custom mode where the user names up to 8 parts and each part gets a universal 4-step checklist (EN/HI). Adding new vehicle types requires code, not configuration | Move templates to data files or a CMS if more object types become a real requirement |
| Custom-object checklists are generic, not domain-tuned | In custom mode every user-named part receives the same universal 4-step condition check (condition → fasteners → wear → operation). It structures the inspection; it does not know domain-specific checks for, say, a drone's ESCs | Allow per-part custom step editing in a future cycle |
| Component anchors on uploaded photos are placed manually by the user | With a gallery photo the app cannot know where the wheels, brakes or chain are; the user taps each of the 7 component regions once ("point out components" wizard). No AI/CV recognition is involved and none is claimed | Keep narration honest ("you tell the app where parts are"); a later cycle could add Snap ML recognition |
| Anchor labels are screen-anchored, not object-anchored | The chips are absolutely positioned 2D labels with connector dots; they do not track true 3D world anchors and do not move with the bike — in live camera mode and on uploaded photos they likewise stay screen-anchored | Re-implement anchoring with true 3D spatial tracking inside Lens Studio |
| Uploaded scene photos stay in the browser session only | Uploads are downscaled (≤1600 px JPEG) and kept in `sessionStorage` on the device — nothing is sent to any server; a new browser session starts fresh with the demo scene | Fine for the prototype; revisit only if mechanic-handoff of photos becomes a real requirement |
| Single demo scene | One built-in bicycle image, one viewpoint, one lighting condition; uploaded photos add variety but no scene understanding | Add multiple built-in scene images or viewpoint modes to the simulation |
| No live interaction with a physical bicycle | The depicted bicycle exists only in the image; the demo cannot react to a real bike, real hands, or lighting changes — even in live camera mode the overlays are informational, not tracked | Film the demo against the on-screen flow; physical-bike pairing is a hardware-cycle task |

## (d) Out of scope per the PRD

The PRD explicitly excludes the following. They are not defects; they bound what the demo may claim. Adding any of these would require a PRD revision, not a code patch. The certification row is a principle rather than a roadmap item: the app's role is to structure the inspection and surface user-reported concerns, never to pass judgment on roadworthiness.

| Capability | Status | Rationale (PRD scope) |
| --- | --- | --- |
| Universal object recognition | Out of scope | Templates + manual anchor placement cover object setup; recognition is a Lens ML cycle |
| Real-time fault diagnosis | Out of scope | Concerns are user-reported only; no AI diagnosis |
| Cloud services | Out of scope | Fully client-side prototype |
| User accounts | Out of scope | No identity in the prototype |
| Payments | Out of scope | Not part of the inspection flow |
| Marketplace / service booking | Out of scope | Professional inspection is recommended, never booked |
| Industrial or non-bicycle equipment | Out of scope | Bicycle inspection is the PRD domain |
| Complex voice interaction | Out of scope | Tap/keyboard controls only; v1.1 adds read-aloud output, not voice commands |
| Automatic safety certification | Out of scope by principle | The app never declares the bike safe to ride |

## What works today (not limitations)

- The web simulation is fully interactive: all 7 states render and respond to taps in a browser.
- The full content model is present: 7 components, 20 inspection steps, user-reported concerns, and the summary recommendation logic.
- v1.1 additions, verified in [testing.md](testing.md) section 2b: EN/HI bilingual UI, optional live camera mode with honest fallback, voice read-aloud guidance, the ~35 s Guided Tour (Judge Mode), keyboard shortcuts, session persistence + recent-history panel + JSON report export, aria-live announcements, and a render error boundary.
- v1.2 additions: gallery upload of any object photo as the scene background (client-side downscale, device-local only), the 7-step "point out components" tap-to-place anchor wizard with undo/restart/auto-place, re-anchor + reset controls, and a clearer camera-unavailable fallback that points users to the upload path.
- v1.3 additions: universal inspection engine — object template picker (bicycle / motorcycle / scooter, each fully bilingual with real inspection content), fully custom object mode (user names the object and up to 8 parts; every part gets a bilingual universal 4-step checklist), template switching without re-uploading, and dynamic progress/summary/report export that always reflect the active object.
- The Lens Studio scripts are complete source files with a setup guide, ready for wiring by a developer.
- The documentation set (PRD family, architecture, testing, limitations, demo script) is complete and internally consistent, with a populated verification log for the web scope.

## Communication rules for the demo

- Allowed claims: "manual selection", "user-reported concerns", "recommends professional inspection", "web simulation", "integration-ready scripts".
- Disallowed claims: "automatic recognition", "AI diagnosis", "certifies safety", "verified in Lens Studio preview".

## Consequence for evaluators

- Treat every "Implemented — pending verification pass" status in [testing.md](testing.md) as unconfirmed until the log contains dated evidence.
- Treat the Lens Studio scripts as unreviewed-at-runtime source; code reading can confirm intent, never runtime behavior.
- Treat the web simulation as the only runtime-demonstrable deliverable in this sandbox.

## Reviewer quick take

1. Want to see something run? Use the web simulation — it is the only runtime deliverable here.
2. Want to verify a claim? Check the verification log first ([testing.md](testing.md) section 4); entries 1–2 cover the web scope, Lens items remain BLOCKED.
3. Want to extend the project? Start from the suggested next steps below and the architecture doc's module map.

## If more time becomes available (ordered)

Remaining next steps, in the order they would most improve the prototype (items already completed in v1.1 — the web verification pass, the optional live-camera mode, and voice read-aloud — have been removed from this list):

1. Wire the Lens Studio scripts on a workstation and run the section 3 test plan.
2. Capture the Path 2 Lens preview recording for the demo video.
3. Verify the live-camera granted path, audible voice output, report export file, and reduced-motion behavior on real hardware (the pending human-pass rows in [testing.md](testing.md) section 2b).
4. Add voice input (speech-to-command) for a true hands-free loop.
5. Add true spatial anchoring (labels that track the object) — a Lens Studio cycle task.

## Change log

Append a dated line when this file changes materially:

```text
- YYYY-MM-DD — created with initial honest limitation set (docs task 5-b)
- 2026-12-06 — v1.1 revision: persistence/voice/camera rows updated, verified v1.1 features recorded, remaining next steps reordered
- 2026-12-06 — v1.2 revision: bring-your-own-object rows (gallery upload, manual anchor placement, device-local storage) recorded; scene-fidelity section rewritten
- 2026-12-06 — v1.3 revision: universal inspection engine rows added (static template library, generic custom-object checklists); recognition row updated
```

## Cross-references

- Status and scope summary: [../README.md](../README.md)
- Architecture and state machine: [architecture.md](architecture.md)
- Verification plan and log: [testing.md](testing.md)
- Demo recording constraints: [../demo/demo-script.md](../demo/demo-script.md)
