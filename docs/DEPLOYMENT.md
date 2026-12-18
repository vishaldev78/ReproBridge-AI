# ChangeRipple AI — Deployment Guide

## 1. Deliverable vs Preview Harness (read this first)

| Artifact | What it is | Where it runs |
| --- | --- | --- |
| Forge app | The deliverable: manifest, resolvers, storage, Custom UI | Atlassian cloud (development / staging / production environments) |
| Next.js 16 harness | Local preview of the same Command Center UI running the same pure core against Prisma/SQLite with clearly-labeled SYNTHETIC_SEED data | This sandbox / developer machines only |

The harness is a development and preview surface. Behavior observed in the harness is not evidence of Forge platform behavior; the Forge app is the only submission artifact.

## 2. Forge App — Prerequisites

1. Node.js LTS installed; Atlassian account with access to a Jira + Confluence development site.
2. Forge CLI installed: `npm install -g @forge/cli` (verify current install command with Forge docs at deployment time).
3. Logged in: `forge whoami` → `forge login` if needed.

## 3. Forge App — Deploy Flow

```bash
cd changeripple-ai

# 1. Register the app (once per app; creates the app id)
forge register

# 2. Validate the manifest (run on EVERY manifest change)
forge lint

# 3. Build and deploy to the development environment
forge deploy

# 4. Install into your development site
forge install

# 5. Grant OAuth scopes at install time
#    When the manifest declares scopes (Phase 4+), the install/upgrade flow
#    prompts the site admin to consent to each scope. Review the consent
#    screen and confirm the list matches SECURITY.md — nothing extra.

# 6. Local development with live tunneling
forge tunnel          # streams logs; code changes hot-reload against your dev site
```

Environment promotion:

| Environment | Command | Use |
| --- | --- | --- |
| development | `forge deploy` (default) | Daily work, `forge tunnel` debugging |
| staging | `forge deploy -e staging` | Pre-submission verification on a clean site |
| production | `forge deploy -e production` + `forge install -e production -p <product>` | Final demo site; keep identical to staging |

Notes:
- Scope changes require an `forge install` upgrade flow on already-installed sites; admins must re-consent.
- Phase 8/9 module syntax (rovo:agent, rovo:action, rovo:mcp) must pass `forge lint` against the current CLI version before deployment; if lint rejects a module shape, the phase is not done.
- Custom UI bundle: build the frontend (webpack, see `changeripple-ai/frontend/package.json`) so output lands in `static/changeripple/dist` referenced by the manifest resource — verify resource paths with `forge lint`.

## 4. Local Next.js Harness — Dev Guide

```bash
# from the harness workspace root
bun install          # install dependencies (Bun)
bun run db:push      # create/update the Prisma schema in SQLite (db/custom.db)
bun run dev          # start the Next.js dev server on port 3000
```

What to expect:
- The Command Center UI renders with the same design system as the Forge app (dark navy #0A0F1E, panels #101828, borders white/6%, accent #3B82F6).
- Data comes from Prisma/SQLite via the same StorageAdapter interface and the same pure core used by Forge resolvers.
- All seeded records are clearly labeled SYNTHETIC_SEED; the UI shows this label wherever seed data appears.
- The harness never calls Jira/Confluence; integration-dependent views show explicit "not available in harness" states rather than fake data.

Harness limitations (honest):
1. `invoke()` from @forge/bridge does not exist in the harness; the harness uses a local adapter instead. Resolver-level behavior (permission re-checks, envelope codes) is exercised in Forge, not here.
2. Harness storage (SQLite file) is single-tenant and disposable; it must never be described as multi-tenant.
3. PDF extraction, Jira/Confluence searches, Rovo, and MCP cannot be demonstrated in the harness.
4. The harness is excluded from hackathon submission claims except as an explicitly labeled development tool.

## 5. Devpost Submission Requirements (Codegeist 2026)

- Deadline: 23 December 2026, 1:30am GMT+5:30. Prizes total $120K.
- Required: public YouTube demo video (<5 minutes), working installation link (Forge app installable on a dev site), category and bonus declarations.
- Primary category: Apps for Specialized Industries (manufacturing/automotive). Bonus targets declared: Best Agents (rovo:agent), Best app with Atlassian MCP (rovo:mcp); Teamwork Graph integration is a stretch — declare only what is actually implemented.
- Judging weights: Technological Implementation 20%, Design 20%, Potential Impact 20%, Innovation 20%, Presentation 20%. The demo script (DEMO_SCRIPT.md) is written against these.
- Honesty rule for the submission: declare only shipped modules; any module not passing `forge lint` + manual checklist is not claimed.

## 6. Marketplace Listing (stretch; bonus)

1. Prepare listing assets: name, summary, detailed description, screenshots (Command Center, Impact Analysis, Risk Report, Action Center), support links, privacy policy URL.
2. Draft the listing in the Marketplace developer portal; declare scopes with plain-language justifications.
3. Complete Atlassian's security/self-assessment requirements for listed apps (validate the current checklist at submission time).
4. Submit for review; expect iteration. This is a stretch goal after the hackathon submission — not required for Codegeist judging.

## 7. Pre-Deploy Checklist (run before every `forge deploy`)

| Check | Command / action |
| --- | --- |
| Manifest lint | `forge lint` — zero errors, zero scope surprises |
| Unit tests | `bunx vitest run` — green |
| Frontend build | webpack build in `changeripple-ai/frontend`; output present in `static/changeripple/dist` |
| Scope delta review | Diff manifest scopes against SECURITY.md matrix for the current phase |
| Seed compatibility | If `cr:*` payload shapes changed, bump seed version and plan re-seed |
| Error envelope spot check | All new resolvers return `{ ok, ... }` shapes; no raw exceptions leak |

## 8. Post-Deploy Verification

1. Open the app in the target site; `invoke('health')` returns ok.
2. Dashboard renders real metrics or the honest empty state (fresh install).
3. Create one change (when Phase 2 is deployed) and confirm the AuditEvent appears.
4. For phase-specific flows, run the matching manual checklist in TEST_PLAN.md Section 5.
5. Record deployment date, environment, and app version in the submission notes.

## 9. Rollback Strategy

- Forge deployments are versioned per environment; redeploy the previous known-good manifest + bundle (`forge deploy` from the last tagged commit).
- Scope downgrades on an installed app may require admin re-consent; communicate scope removals before rolling back.
- Storage shape changes are forward-compatible by zod validation on read: older records that fail validation surface as STORAGE_ERROR, never crash the UI; fix forward rather than migrating backwards.
- Keep a tagged git commit per deployed phase; the tag message lists manifest deltas and scope changes.

## 10. Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| `forge lint` fails on module syntax | Manifest uses an outdated/invalid module shape (most likely for rovo:* modules) | Align with current Forge docs for that phase; re-run lint; do not deploy unlinted manifests |
| Install prompts more scopes than expected | Manifest declares scopes from a later phase | Trim scopes to the phase matrix in SECURITY.md |
| Dashboard shows all zeros | Fresh installation with no seed run | Verify `cr:seedVersion` exists; re-run the seed path; confirm empty-state copy (honest zeros are correct behavior) |
| `invoke()` fails with unknown function | Resolver not deployed or manifest function name mismatch | Re-run `forge deploy`; cross-check function keys in manifest vs frontend calls |
| Tunnel logs show storage errors | KVS key schema drift (cr:* payloads changed shape) | Bump seed version, re-seed, and re-validate stored JSON with core zod schemas |
| Harness renders but data missing | Prisma schema not pushed or seed not run | `bun run db:push`, then re-seed; verify SYNTHETIC_SEED labels |
| Scope consent loop after upgrade | Manifest scope set changed without matching code path | Confirm the phase that introduced the scope is actually implemented; otherwise revert scopes |

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
