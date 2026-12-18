# Demo Recording Script — AR FixMate

Purpose: produce the ~2:30 Devpost video from what actually exists in this repository. There are two recording paths:

- **Path 1 — Web simulation screen recording (fully supported).** Record the interactive web simulation running in the sandbox Preview Panel at `/`. This is the demonstrable prototype.
- **Path 2 — Lens Studio preview recording (optional; not yet captured).** Would record the assembled Lens preview after a developer wires `../lens-studio/Scripts/` inside Lens Studio. **Not captured — Lens Studio is unavailable in the build sandbox.** Do not ship Path 2 footage unless it has actually been recorded from a wired Lens.

Narration beats follow the PRD Part 5 script (see `../devpost/`). The quoted lines below are the lines to read for each shot; if the wording in the devpost planning docs differs, defer to the PRD text. Every claim in the narration must match the honest-status rules in [../README.md](../README.md).

## Runtime facts the narration must respect

- Component selection is manual (tapping anchored labels); there is no automatic object recognition.
- Safety alerts are user-reported concerns only; there is no AI diagnosis; the app never declares the bike safe to ride.
- The summary recommends professional inspection when concerns exist or steps are incomplete.
- Voice INPUT is not implemented — controls are Previous / Next / Mark Complete / Report Concern / Exit (plus keyboard shortcuts). Voice read-aloud OUTPUT is optional (v1.1): if the voice toggle is on, step titles and safety alerts are spoken via the browser's speech engine.
- The UI is bilingual: the HUD language button switches everything between English and Hindi (v1.1).
- The scene view defaults to a demo image; a camera toggle can switch to the device's live rear camera — if the camera is denied or unavailable, the app honestly falls back to the demo scene (v1.1).
- Session reports (totals, concerns, recommendation) are saved through the local sessions API when the summary opens; the summary shows a REPORT SAVED chip, a recent-sessions history panel, and an EXPORT REPORT button (v1.1). In-progress sessions are not persisted — a reload mid-inspection restarts.
- A GUIDED TOUR button on the welcome screen auto-runs the full flow in ~35 seconds — useful as a backup demo path or a quick judge walkthrough; SKIP/ESC aborts it.

## Capture settings

- Recording area: the sandbox Preview Panel window only; hide unrelated panels, tabs, and toolbars.
- Window: fixed size for all takes; browser zoom 100%.
- Frame rate: default screen capture is sufficient; do not resize the window mid-take.
- Audio: record the voiceover separately if pacing slips; the timecodes assume clean narration.
- File naming: keep takes per shot (`shot-1-take-2` and so on) so edits are traceable.

## Pre-recording checklist (Path 1)

1. Run `bun run dev` and confirm the Preview Panel at `/` renders the WELCOME state.
2. Set browser zoom to 100% so anchored labels render at their designed positions.
3. Choose a fixed window size; do not resize during takes.
4. Reset to a clean state before each take via Restart Inspection (or a page reload).
5. Do a silent dry run of all shots to confirm tap targets, transitions, and pacing.

## Path 1 — shot list (web simulation, target 2:30)

| # | Timecode | Screen / state to show | Interaction to perform | Narration |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:20 | Intro: WELCOME state (title and tagline visible) | None — hold on the welcome screen | "This is AR FixMate — your hands-free inspection assistant. It turns a bicycle safety check into a guided, step-by-step AR experience: anchored labels, contextual info, and a checklist you can actually follow." |
| 2 | 0:20–0:50 | WELCOME → INSPECTION_SELECTION | Tap Start Inspection; optionally tap the camera toggle to show the LIVE CAMERA chip; hold on the 7 anchored labels | "Starting an inspection overlays the real-world view with spatially anchored labels for the seven key components — front wheel, rear wheel, brakes, handlebar, seat, chain, and pedals. You tap a label to select that component. On a device with a camera, the view can switch to the live feed — and if no camera is available, it falls back to this demo scene honestly." |
| 3 | 0:50–1:20 | INSPECTION_SELECTION → COMPONENT_EXPLORER → COMPONENT_DETAILS | Tap the Brake System chip; browse the contextual info; open the details view | "Each label opens contextual information. Selecting the brake system shows what to inspect and why it matters — before you touch a single tool. And the whole interface switches between English and Hindi with one tap." |
| 4 | 1:20–1:55 | COMPONENT_DETAILS → CHECKLIST | Tap Start Checklist; advance steps with Next or the arrow keys; tap Mark Complete; let the progress bar update on screen | "The guided checklist walks through each inspection step — hands can stay on the bike; on a laptop the arrow keys and Enter drive it too. Marking a step complete updates progress across all twenty inspection steps in the session." |
| 5 | 1:55–2:15 | CHECKLIST → SAFETY_WARNING → INSPECTION_SUMMARY | Tap Report Concern; observe the safety overlay; finish the inspection; hold on the summary — point out REPORT SAVED, RECENT SESSIONS, and EXPORT REPORT | "Anything worrying is reported as a concern — the app records it; it does not auto-diagnose. The summary totals the session, lists the concerns, and recommends a professional inspection whenever concerns exist or steps are incomplete. Every session report is saved and exportable for a mechanic handoff." |
| 6 | 2:15–2:30 | INSPECTION_SUMMARY hold (or reset to WELCOME) | None | "AR FixMate: a one-day prototype for hands-free, guided equipment inspection — built AR-glasses-first. The next stop is the real Lens." |

Per-shot acceptance checks:

- Shot 2: all 7 labels (Front Wheel, Rear Wheel, Brake System, Handlebar, Seat, Chain, Pedals) are readable before moving on; if the camera toggle is shown, the LIVE CAMERA / DEMO SCENE chip must be visible in the frame.
- Shot 4: the progress bar totals are visible on screen when a step is marked complete.
- Shot 5: the SAFETY_WARNING overlay is fully visible for at least two seconds; the summary screen shows the totals, the professional-inspection recommendation, and the REPORT SAVED chip.
- Shot 6: no text on screen claims diagnosis, certification, or recognition.

Timing notes: if pacing runs long, shorten the hold in Shot 3 — never shorten the safety wording in Shot 5.

## Backup path — Guided Tour (Judge Mode)

If a live take is interrupted or time is short, the GUIDED TOUR button on the WELCOME screen auto-runs the complete flow in ~35 seconds: selection → explorer → Brake System details → checklist → a reported concern with the safety overlay → the early-exit dialog → the saved summary. A banner with SKIP TOUR stays visible; ESC aborts instantly. Use it as:

- a fallback take when a manual run misses its timecodes, or
- a quick walkthrough when a judge wants to drive alone — hand them the tour button instead of narrating.

Guard: the tour is a scripted run of the same store actions a real user taps — narrate it as "a guided walkthrough", never as hands-free voice control (it is not voice-driven).

## Shot details (Path 1)

### Shot 1 (0:00–0:20) — Intro

- Show: WELCOME state with the title "AR FixMate" and the tagline "Your Hands-Free Inspection Assistant".
- Do: no interaction; let the screen breathe for the full 20 seconds minus the voiceover lead-in.
- Say: the Shot 1 narration line from the table.
- Guard: do not scroll or move the pointer during the hold.
- Fallback: if the app is mid-session, Restart Inspection (or reload) before the take.

### Shot 2 (0:20–0:50) — Welcome and start

- Show: the transition from WELCOME to INSPECTION_SELECTION; the simulated camera view with all 7 anchored labels.
- Do: tap Start Inspection once; pause so viewers can read the labels.
- Say: the Shot 2 narration line; name the seven components in order while visible.
- Guard: do not narrate recognition — the labels are tapped manually.
- Fallback: if a chip is unreadable, re-take at 100% zoom rather than zooming mid-video.

### Shot 3 (0:50–1:20) — Component exploration (brake selection)

- Show: COMPONENT_EXPLORER for the Brake System, then COMPONENT_DETAILS with contextual info.
- Do: tap the Brake System chip; open the details view; hold on the contextual content.
- Say: the Shot 3 narration line.
- Guard: hold long enough that a screenshot of this moment shows real content, not an empty panel.
- Fallback: if pacing is tight, this shot's hold is the first place to trim.

### Shot 4 (1:20–1:55) — Checklist workflow and progress

- Show: CHECKLIST with a step advanced via Next, one Mark Complete, and the progress bar updating.
- Do: Start Checklist, Next, Mark Complete, Next; keep the progress bar in frame.
- Say: the Shot 4 narration line, including the twenty-step total.
- Guard: make sure the completed state (green) is on screen when mentioned.
- Fallback: pre-count the steps before recording so the totals claim matches the screen.

### Shot 5 (1:55–2:15) — Safety states and summary recommendation

- Show: Report Concern from the checklist, the SAFETY_WARNING overlay, then INSPECTION_SUMMARY with totals, concerns, and the professional-inspection recommendation.
- Do: tap Report Concern; hold on the overlay for at least two seconds; finish the inspection; hold on the summary.
- Say: the Shot 5 narration line — concern reporting, no auto-diagnosis, professional-inspection recommendation.
- Guard: this is the most safety-sensitive shot; the app must never appear to certify the bike.
- Fallback: if the summary lacks a concern, re-take with the concern reported earlier in the take.

### Shot 6 (2:15–2:30) — Closing

- Show: INSPECTION_SUMMARY hold, or a reset back to WELCOME for a clean closing frame.
- Do: no interaction.
- Say: the Shot 6 narration line.
- Guard: the closing frame must not imply features beyond the honest-status list.

## Post-production notes

- Add captions only for on-screen text that actually appears; never caption a feature that does not exist.
- If a lower-third lists capabilities, use the honest list in Runtime facts above.
- Keep the prototype status visible somewhere (title card or closing frame) — "one-day prototype" framing is accurate and safe.
- Do not add B-roll of glasses hardware that implies a working device build; none exists yet.

## Path 2 — Lens Studio preview recording (optional; NOT yet captured)

Status: **Not executed — Lens Studio unavailable in the build sandbox.** Capture this path only after a developer has wired the six scripts per [../lens-studio/README.md](../lens-studio/README.md) and run the test plan in [../docs/testing.md](../docs/testing.md) section 3. Log any capture in the verification log ([../docs/testing.md](../docs/testing.md) section 4).

Shot checklist (mirrors the Path 1 beats, inside Lens Studio preview):

- [ ] Lens preview opens on the welcome scene (WelcomeManager).
- [ ] Tap starts the inspection and shows the component selection (InspectionManager).
- [ ] Component hotspots present explorer/details content (ComponentManager).
- [ ] Checklist steps advance and completion updates (ChecklistManager).
- [ ] Reporting a concern shows the safety state (SafetyManager).
- [ ] The summary screen totals the session (SummaryManager).

Narration: reuse the Path 1 lines, replacing "simulation" phrasing with the Lens preview framing only if the Lens footage genuinely shows it.

Capture requirements for Path 2:

- Only record after LS-01..LS-07 in [../docs/testing.md](../docs/testing.md) section 3 have been executed and logged.
- Record the full flow in one take where possible; re-take any manager whose scene objects misfire.
- Name and archive the file alongside the Devpost submission and log the capture date in the verification log.

## Recording tips

- Keep the pointer steady: move deliberately, pause on targets, avoid hovering jitter across panels.
- Pre-reset the state before every take via Restart Inspection (or reload) so each take starts at WELCOME.
- Record at browser zoom 100% so the anchored labels sit at their designed positions.
- Match narration to the timecodes; record the voiceover separately if pacing slips.
- Never narrate capabilities that do not exist: no automatic object recognition, no AI diagnosis, no voice input, no safety certification. Do say "web simulation", "optional live camera", "user-reported concerns", "saved + exportable reports", and "English/Hindi" — all of those are real (v1.1).
- Do one silent dry run per shot before rolling; the weakest take is almost always the first.
- Keep a copy of the pre-recording checklist next to the capture window.

## Timing rehearsal

1. Read the full narration against a stopwatch; adjust any line that exceeds its slot.
2. Rehearse the pointer path for Shots 2–5 until each interaction lands within its window.
3. Confirm every take starts from WELCOME (Restart Inspection) and that Shot 5's overlay and summary appear in the same take.

## After recording

- Append capture notes (date, path used, shots captured) to the verification log in [../docs/testing.md](../docs/testing.md) section 4.
- Re-read [../docs/limitations.md](../docs/limitations.md) before publishing so the video description stays aligned with the honest status.
