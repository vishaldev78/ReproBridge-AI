# ReproBridge AI — Forge Deployment Guide

Everything needed to take the app from this repo to a running Atlassian Forge
installation. Total time from a logged-in machine: ~15–20 minutes.

## 1. Prerequisites

- Node.js 20+ and bun (or npm) installed
- An Atlassian account with a Jira (Cloud) site where you can install apps
- Forge CLI: `npm install -g @forge/cli@latest` (already vendored in `node_modules`)

```bash
forge login        # opens browser — YOUR Atlassian credentials; sandbox cannot do this
```

## 2. Build

```bash
cd reprobridge-forge
bun install        # or npm install
bun run build:ui   # Vite build → static/reprobridge-ui/ (relative asset paths, verified)
bunx tsc --noEmit  # backend typecheck (must be clean)
```

## 3. Register + deploy + install

```bash
forge register     # creates the app — REPLACES the placeholder app.id in manifest.yml
forge deploy
forge install      # choose your Jira site; accept the 5 scopes listed in manifest.yml
```

Notes:
- `forge lint` runs automatically during deploy and re-validates everything already
  verified offline (see `docs/VERIFICATION_REGISTER.md`).
- The app appears as a **global page** in Jira's left sidebar: "ReproBridge AI".

## 4. First-run configuration (in-app, honest states only)

1. **Settings** → *AI analysis engine*: choose provider (`byo-anthropic` or
   `byo-openai`) and model, save. `connected` flips to true only if the API key
   resolves. Without it, AI steps degrade to honest PARTIAL states — the rest of
   the app works.
2. **API key** (shell, not UI):
   ```bash
   forge variables set ANTHROPIC_API_KEY=sk-ant-...     # or OPENAI_API_KEY=sk-...
   ```
3. **Settings** → *Jira*: enter `projectKey` (and optional `issueTypeName`, default
   "Bug"), save. The save runs a LIVE asUser probe; connected=true only if it
   succeeds. This enables real bug creation at handoff.
4. **JSM** (support ticket pull): same probe on save. Once connected, tickets can be
   pulled into the Support Inbox.
5. **Teamwork Graph**: probe on save; the related-work enrichment stays off until
   the GraphQL field names are verified live (V11).

## 5. Golden-path verification (first 10 minutes on a real site)

1. Create (or pull from JSM) a support case with a realistic bug report
2. **Run AI analysis** → facts carry verbatim evidence quotes; gaps listed honestly
3. **Draft reproduction kit** → evidence gate must pass → submit → approve
4. **Hand off** → bug record `ENG-…` created; if Jira connected, a REAL Jira issue
   is created asUser and `jiraIssueKey` is set from the API response
5. **Resolution Tracking** → request confirmation → confirm → case RESOLVED
   (only ever by explicit human confirmation)
6. Check `forge logs tail` — no unexpected errors; audit trail shows each step

## 6. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Global page blank | Custom UI bundle missing | `bun run build:ui` then `forge deploy` again |
| "AI provider is not configured" | provider unset / secret missing | Settings → set provider; `forge variables set …` |
| Jira handoff PARTIAL, `jiraIssueKey` stays null | probe passed but issue create failed | read the audit detail — usually wrong `projectKey` or missing Bug issuetype |
| JSM save flips back to disconnected | asUser probe failed | user lacks JSM access on that site — probe message shows why |
| `KVS_VALUE_TOO_LARGE` | one collection >480KB | delete/trim old records (audit auto-trims at 400) |

## 7. Demo video flow (Codegeist submission — <5 min)

1. Problem framing (20s): support tickets → engineering fixes, evidence gaps
2. Create case → Run AI analysis: show evidence-anchored facts + honest gaps (45s)
3. Kit: evidence gate, hypothesis toggle, approve (45s)
4. Handoff → REAL Jira bug created asUser (45s)
5. PR link + resolution confirmation — merged PR ≠ resolved (30s)
6. Assistant grounded answer (20s)
7. Settings honest-states + audit trail (20s)
