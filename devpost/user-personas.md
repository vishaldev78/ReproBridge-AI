# AR FixMate — User Personas

These personas are derived from the PRD target-user groups and are constrained to features actually implemented in the prototype. Every "How AR FixMate helps" entry maps to a real capability: spatial component labels (7, manually tapped), the contextual info panel, the guided checklist with progress, user-reported safety concerns, and the final summary. No persona assumes voice input, automatic object recognition, AI diagnosis, accounts, or persistence — none of these exist in the prototype.

## Persona Overview

| # | Persona | User type | Core need | Primary features used |
|---|---|---|---|---|
| 1 | Alex | Bicycle commuter, beginner owner | Know what to check without mechanical training | Anchored labels, info panel, guided checklist, summary recommendation |
| 2 | Priya | Maintenance trainee / technical education student | Learn and rehearse a consistent procedure | 20-step checklist, per-component structure, progress tracking |
| 3 | Marco | Junior workshop technician | Consistent intake checks and clean escalation | Concern reporting, summary handoff, professional-inspection referral |
| 4 | Sam | AR technology enthusiast / hackathon evaluator | Judge a glasses-first concept honestly and quickly | Runnable web simulation, Lens Studio scripts, documented limitations |

---

## Persona 1 — Alex: Bicycle Commuter and Beginner Owner

**Type:** Primary user.

**Background.** Alex is in their early thirties, commutes to work by bicycle most days, and owns an entry-level hybrid. Maintenance so far means pumping tires and one shop visit for a squealing brake. No mechanical training; learns from videos and forum posts.

**Goals**

- Feel reasonably confident the bike is fine before riding to work.
- Learn what the main components are and where they actually sit on the bike.
- Do basic checks without booking a workshop visit for every doubt.

**Frustrations**

- Does not know component names or locations, so written guides are hard to follow.
- Video tutorials force constant screen-switching: look at the phone, then the bike, then back.
- Online safety advice is either alarmist or absent; Alex cannot tell which noises or wobbles matter.
- Afraid of making things worse by adjusting the wrong thing.

**How AR FixMate helps**

| Need | Implemented feature that addresses it |
|---|---|
| Identify parts in place | 7 spatially anchored labels (Front Wheel, Rear Wheel, Brake System, Handlebar, Seat, Chain, Pedals) over the real-world view; selected manually by tapping — no recognition claimed |
| Understand a part | Contextual info panel in `COMPONENT_DETAILS` explains the component and what its inspection covers |
| Know what to check | Guided checklist presents one step at a time (20 steps total across the 7 components) with visible progress |
| Record a worry without fixing it | Report Concern raises the `SAFETY_WARNING` overlay and logs the concern against that step |
| Know when to stop | `INSPECTION_SUMMARY` recommends professional inspection whenever concerns exist or steps are incomplete — it never claims the bike is safe |

**Scenario quote.** "I don't want to become a mechanic. I want the bike to show me which parts to look at, and the app to tell me when to hand it to a professional."

---

## Persona 2 — Priya: Maintenance Trainee and Technical Education Student

**Type:** Primary user.

**Background.** Priya is completing a technical education program that includes a bicycle maintenance module. She studies from handouts and practices on training bikes in a workshop classroom, preparing for supervised practical assessments.

**Goals**

- Memorize a consistent inspection procedure she can reproduce under assessment.
- Practice systematically rather than ad hoc.
- Track what she has covered and what she has not.
- Keep a record of anything unusual she noticed during practice.

**Frustrations**

- Handouts describe components abstractly, with no spatial reference to an actual bike.
- Different sources order the same checks differently, which makes memorization harder.
- During hands-on practice it is easy to lose track of which steps are done.
- Nothing captures "things I noticed but could not evaluate yet."

**How AR FixMate helps**

| Need | Implemented feature |
|---|---|
| Spatial learning | Anchored labels tie each of the 7 components to a position on the bike in the user's view |
| Fixed structure | The same 7 components and 20 steps (3+3+4+3+2+3+2) every run, so repetition builds recall |
| Self-tracking | Checklist progress (x of y) and completion states are visible at all times |
| Noted observations | Report Concern records user-reported concerns per step via the `SAFETY_WARNING` overlay |
| Practice record | `INSPECTION_SUMMARY` lists completed steps, pending steps, and concerns — a reviewable session record |

**Scenario quote.** "It is like having the module checklist floating over the training bike — I always know which step comes next and what I still owe the instructor."

---

## Persona 3 — Marco: Junior Workshop Technician

**Type:** Secondary user.

**Background.** Marco recently started at a bicycle workshop. He performs intake and pre-service checks on customer bikes, always supervised by a senior mechanic, often under time pressure.

**Goals**

- Run the same consistent check on every bike that comes in.
- Never miss a safety-relevant observation.
- Communicate findings to the senior mechanic without relying on memory.

**Frustrations**

- Shop checklists are verbal or inconsistent between staff members.
- As a junior, he is unsure which observations warrant escalation.
- Findings jotted on paper get lost between intake and service.

**How AR FixMate helps**

| Need | Implemented feature |
|---|---|
| Consistency | One guided flow through 7 components and 20 steps, identical every run |
| Capture at the moment of noticing | Report Concern on any step records the concern immediately |
| Escalation framing | The `SAFETY_WARNING` overlay reinforces that concerns are user-reported and serious; the summary recommends professional inspection when concerns exist |
| Handoff artifact | `INSPECTION_SUMMARY` (components inspected; complete / concern / pending steps) can be shown to the senior mechanic at handover |

**Scope note.** Marco's shop workflow is a concept scenario: the current prototype runs as a web simulation on route `/` and has no backend or persistence, so it supports one session per run.

**Scenario quote.** "If I flag the rubbing brake the moment I see it, I do not have to reconstruct the whole bike from memory at the end of the shift."

---

## Persona 4 — Sam: AR Technology Enthusiast and Hackathon Evaluator

**Type:** Secondary user (evaluator audience).

**Background.** Sam follows the Snap AR ecosystem — SPECS-style smart glasses, the Snap CLAD track, Lens Studio and its MCP workflow — and evaluates hackathon submissions. Strong opinions about honest scoping.

**Goals**

- Understand within minutes what the concept does and does not claim.
- Interact with a working prototype, not slides.
- Judge whether the UX is genuinely glasses-first rather than a mobile app reskinned.
- See a credible path from prototype to a Lens Studio build.

**Frustrations**

- Submissions that claim computer-vision or AI features that are not implemented.
- Cluttered interfaces that would be unusable on a glasses display.
- No documentation of limitations or testing status.
- Demos that cannot be run by anyone else.

**How AR FixMate helps**

| Need | Implemented evidence |
|---|---|
| Immediately runnable prototype | Interactive web simulation on route `/` (`bun run dev`), all PRD states implemented client-side |
| Honest scope | Manual hotspot selection stated openly (recognition is out of scope per PRD); no AI diagnosis; concerns are user-reported only |
| Glasses-first design | Transparent overlays over the simulated first-person camera view (`public/ar-view.jpg`), minimal controls, high-contrast charcoal panels |
| Path to hardware | Six Lens Studio manager scripts using documented patterns (`@input` bindings, `TurnOnEvent`/`TapEvent`/`DelayedCallbackEvent`, SceneObject enable/disable, `Component.Text`, Behavior messaging) plus a wiring README |
| Verification honesty | Documentation states plainly that the Lens Studio scripts are unverified against the runtime, because Lens Studio is not available in the build sandbox |

**Scenario quote.** "A demo that says precisely what it does not do, and still runs end to end, is easier to trust than one that overclaims."

---

## Persona–Feature Matrix

| Implemented feature | Alex | Priya | Marco | Sam |
|---|---|---|---|---|
| Spatial component labels (7, manual tap selection) | Primary | Primary | Supporting | Evaluates |
| Contextual info panel (`COMPONENT_DETAILS`) | Primary | Primary | Familiar | Evaluates |
| Guided checklist with progress (20 steps) | Primary | Primary | Primary | Evaluates |
| User-reported concerns (`SAFETY_WARNING` overlay) | Occasional | Practice notes | Primary | Evaluates |
| Summary with professional-inspection recommendation (`INSPECTION_SUMMARY`) | Primary | Review record | Handoff | Evaluates |

All personas operate the same single flow; the difference is which features carry the most weight for them. Every capability referenced above is implemented in the web simulation, and every safety statement remains user-reported — the application never generates its own verdict about the bicycle.
