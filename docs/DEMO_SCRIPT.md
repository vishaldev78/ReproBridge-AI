# ChangeRipple AI — Demo Script (YouTube, under 5 minutes)

Target: Codegeist 2026 Devpost submission video. Judging: Technological Implementation 20%, Design 20%, Potential Impact 20%, Innovation 20%, Presentation 20%. Every claim in this script must be true at recording time; if a feature is not implemented, its beat is cut, not faked.

Narration pacing: roughly 2.5 words per second; each beat below fits its window with two seconds of margin. Rehearse with a stopwatch before recording. Time codes are targets, not frame-locked cuts — beat boundaries may drift by a few seconds but the total must stay under 5:00.

## Time-Coded Beats

### 0:00–0:20 — Problem framing

- Visual: static slide — a supplier spec document icon, arrows silently splitting toward scattered Jira issues and Confluence pages; one arrow snaps.
- VO: "In automotive manufacturing, one supplier spec change can invalidate work scattered across dozens of Jira issues and Confluence pages — and nobody is told. Teams find out late, after rework. This is ChangeRipple AI: know the impact before it happens."
- On-screen text: "One change can affect everything."

### 0:20–1:00 — Command Center tour with real stored metrics

- Visual: Forge app open inside Jira (global page). Overview loads.
- VO: "ChangeRipple is a Forge app living inside Atlassian. The Command Center reads only real stored data: open changes by status, high-risk analyses, recommendations waiting for approval, and the latest audit events. Fresh install? It shows an honest empty state — no invented numbers."
- Action: hover each metric card; open Changes list; point at the clearly labeled SYNTHETIC_SEED badge on seeded records.
- Shot notes: do not blur anything; show the seed labels deliberately — honesty is a feature.

### 1:00–2:00 — Change + document comparison flow

- Visual: New Change form for "Brake caliper bracket — supplier spec revision" (supplier NordStahl, component BRK-CAL-4711).
- VO: "A supplier quality engineer logs the change in seconds."
- Action: submit form → change detail opens. Upload "Rev B" PDF → browser-side PDF.js extracts text (show the "extracted in your browser, raw file never stored" note) → compare Rev A vs Rev B: the torque spec 85 Nm → 110 Nm diff highlights.
- VO: "PDF text is extracted in the browser. Only extracted text and metadata are stored — never the raw file. The diff makes exactly what changed unmistakable."

### 2:00–3:00 — Impact analysis with evidence

- Visual: click "Run analysis" → progress states → Impact Analysis graph.
- VO: "ChangeRipple searches authorized Jira and Confluence for the affected work: component id, supplier name, part numbers from the document. Results become a graph: DIRECT impacts where identifiers match confirmed text, INDIRECT where the match is partial. Every node explains itself — relationship, rationale, confidence — and links to its evidence: the exact issue or page excerpt and why it was retained."
- Action: click one Jira-issue node → evidence panel shows excerpt + relevance reason. Click one node with no evidence → it reads "impact unknown — no accessible evidence found".
- Honesty beat: "Where there is no evidence, ChangeRipple says unknown. It never guesses."

### 3:00–3:45 — Risk report transparency

- Visual: Risk Reports view for the completed run.
- VO: "The risk report shows HIGH, MEDIUM, LOW — and every factor behind it: the weight, the contribution, the exact configuration used. Confidence is reported separately from priority. And the app is explicit: this is a transparent prioritization score to focus human review — not a validated failure probability."
- Action: scroll the factor list; open Settings, nudge a weight, show the change recorded (CONFIG_CHANGED in the audit trail).
- Shot notes: keep the disclaimer sentence on screen for at least three seconds.

### 3:45–4:30 — Action Center approval gate + Rovo assistant

- Visual: Action Center with two PROPOSED recommendations.
- VO: "Nothing is ever written to Jira without a human decision. Approve the review task — the Jira issue is created, the key is recorded, the audit trail captures who approved what, when. A second approval on the same item is blocked by design."
- Action: approve → Jira issue appears (show the created issue briefly); attempt duplicate approve → CONFLICT message.
- Visual: Rovo Assistant panel. Ask: "What changed for the caliper bracket and what does it affect?" → answer cites stored records.
- VO: "The Rovo Assistant answers only from stored records and never auto-approves anything. Every write still goes through this gate."
- If Rovo modules are not yet implemented at recording time: cut this beat and say so plainly — "Rovo integration is our next phase; the approval gate you just saw is the only write path."

### 4:30–5:00 — Architecture + honest limitations

- Visual: simple architecture slide: Forge Custom UI (React + TypeScript + Tailwind) → invoke() → Forge resolvers → shared pure domain core → installation-scoped storage; authorized Jira/Confluence APIs; rovo:mcp exposing five tools with create-review-task approval-gated.
- VO: "Under the hood: a Forge app with a pure, testable TypeScript domain core, deterministic analysis, zod validation on every input, installation-scoped storage, and a full audit trail. What it does not do: no auto-approvals, no failure probabilities, no invented impacts. What you saw is real; the rest is on our roadmap."
- End card: team, category declarations (Apps for Specialized Industries — manufacturing/automotive; bonus: Best Agents, Atlassian MCP — only if implemented), "Built on Atlassian Forge".

## Pre-Recording Checklist

- [ ] Every beat planned for the video is implemented and verified on the recording site (manual checklist signed off); unimplemented beats are cut, not faked.
- [ ] Recording site has a clean seed: SYNTHETIC_SEED labels visible, no leftover test garbage in lists.
- [ ] Sample PDF ready: two versions of a small supplier spec (Rev A 85 Nm vs Rev B 110 Nm) — synthetic content only.
- [ ] Jira issue creation confirmed working on the recording site; a project exists to receive the review task.
- [ ] Browser at 100% zoom, dark theme consistent with the app design; no personal data visible (bookmarks, tabs, notifications off).
- [ ] Timer rehearsed: full run-through under 4:45 to leave upload headroom under the 5:00 limit.

## Recording Settings

- Resolution: 1920x1080 or higher; frame rate 30 fps minimum; capture the full browser window with the Forge app centered.
- Audio: single narrator take, quiet room, script read at natural pace; re-record any beat with a stumble rather than editing mid-sentence.
- Captions: upload the transcript as YouTube captions (the script sections double as caption text) — presentation is 20% of judging.
- On-screen text: use the app's own palette (dark navy background, #3B82F6 accents) for slides and end card.

## Fallback Plan per Beat

| Beat | If not implemented at recording time |
| --- | --- |
| Document comparison (1:00–2:00) | Show the change creation and version list; state extraction is browser-side and mark the diff as in progress — or cut to keep the video honest |
| Impact analysis (2:00–3:00) | Show the stored graph from a seeded run, labeled SYNTHETIC_SEED; never present seeded data as a live Jira result |
| Risk report (3:00–3:45) | Keep only if factor-level transparency renders; otherwise show the Settings weights UI |
| Rovo assistant (3:45–4:30) | Cut and say plainly it is the next phase; the approval gate beat stands on its own |
| MCP tools | Mention only if Phase 9 passed forge lint; otherwise omit from declarations |

## YouTube / Devpost Description Copy

"ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing, built on Atlassian Forge. A supplier spec change can silently invalidate work scattered across Jira and Confluence. ChangeRipple identifies the change, discovers affected work with evidence, scores risk transparently (a prioritization signal, not a failure probability), and routes every write through an explicit human approval gate with a full audit trail. Declared category: Apps for Specialized Industries (manufacturing/automotive). Bonus declarations appear here only for modules actually implemented and verified. Seed data shown in the demo is labeled SYNTHETIC_SEED."

## Shot List

| # | Time | Shot | Screen/Asset | Must show |
| --- | --- | --- | --- | --- |
| S1 | 0:00 | Slide | Problem framing graphic | Scattered-work visual |
| S2 | 0:20 | Screen capture | Forge global page — Overview | Real metrics or honest empty state |
| S3 | 0:45 | Screen capture | Changes list | SYNTHETIC_SEED labels visible |
| S4 | 1:05 | Screen capture | New Change form | Full form, submit |
| S5 | 1:25 | Screen capture | Upload + extraction note | "extracted in your browser" copy |
| S6 | 1:40 | Screen capture | Version diff | 85 → 110 Nm highlight |
| S7 | 2:05 | Screen capture | Analysis run + graph | DIRECT/INDIRECT distinction |
| S8 | 2:30 | Screen capture | Evidence panel | Excerpt + relevance reason |
| S9 | 2:45 | Screen capture | Unknown-impact node | "impact unknown" copy |
| S10 | 3:05 | Screen capture | Risk report | Weights, contributions, disclaimer |
| S11 | 3:30 | Screen capture | Settings weight change + audit entry | CONFIG_CHANGED |
| S12 | 3:50 | Screen capture | Approval → Jira issue | Issue key recorded |
| S13 | 4:05 | Screen capture | Duplicate approval blocked | CONFLICT message |
| S14 | 4:15 | Screen capture | Rovo assistant Q&A (or cut) | Cited, stored-record answers |
| S15 | 4:30 | Slide | Architecture + limitations | Honest limits stated |
| S16 | 4:50 | End card | Team + declarations | Category + bonus claims match reality |

## Honest-Disclaimer Lines (include verbatim in VO or on-screen text)

1. "The risk score is a transparent prioritization signal for human review — not a validated failure probability."
2. "Where there is no evidence, ChangeRipple shows impact as unknown. It never fabricates."
3. "PDF text is extracted in your browser; only the extracted text and metadata are stored — never the raw file."
4. "Nothing is written to Jira or Confluence without explicit human approval, and every write is audited."
5. "Seed data in this demo is clearly labeled SYNTHETIC_SEED; user data is always distinguishable."
6. "Only modules that are implemented and verified are shown; anything else is stated as roadmap, not implied."

## Editing and Upload Rules

- Do not overlay music or effects that obscure narration; keep cuts hard (no simulated loading states).
- Upload publicly on YouTube, title "ChangeRipple AI — Codegeist 2026 demo (<5 minutes)"; add captions from this script; link the Devpost page in the description.
- Archive the raw take and the edited master with the submission assets in case judges request clarification.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
