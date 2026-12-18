# ReproBridge AI — Verification Register

Rule (from the master build plan): **no integration code ships without checking the
official docs first.** Every row records what was verified, HOW it was verified in
this sandbox, and what still needs a live check at deploy time (the sandbox cannot
run `forge login` / `forge deploy` without the owner's Atlassian credentials).

| # | Area | Status | Evidence / How verified | Remaining check |
|---|------|--------|------------------------|-----------------|
| V1 | Custom UI module schema (`jira:globalPage` with resource + resolver) | **VERIFIED (offline)** | `@forge/manifest` `validate()` → success, 0 errors, 0 warnings. Resource variant requires `resource, title, key` + nested `resolver.function` (NOT top-level `function`, NOT `resolver.functionKey`) | none |
| V2 | `rovo:agent` / `rovo:action` / `rovo:skill` modules | **N/A this phase** | Assistant ships as an in-app module; Rovo module registration is a planned follow-up phase. No invented module names in the manifest | verify module schema via `validate()` when the phase starts |
| V3 | Custom Entity Store vs KVS | **DECIDED: KVS** | `@forge/kvs` v2.1.4 installed; `Kvs` interface verified from `out/interfaces/kvs.d.ts` (get/set/delete/query/batchGet/getSecret/entity). Entity Store deferred — KVS collections + composite keys cover current scale | revisit Entity Store if a workspace outgrows single-key collections |
| V4 | KVS limits (per-value size, key cap, throughput) | **PARTIALLY MITIGATED, VERIFY** | Guard in `src/storage/kvs.ts`: >480KB payload → explicit `KVS_VALUE_TOO_LARGE` error (never silent); audit collection trimmed to 400 rows | confirm current limits on the official storage docs page before demo scale |
| V5 | Scope strings | **VERIFIED (offline)** | All 5 scopes validated against the `@forge/manifest` scope registry shipped in the CLI: `read:jira-work`, `write:jira-work`, `read:jira-user`, `read:servicedesk-request`, `storage:app`. The invalid `read:servicedesk:jira` was caught and corrected by this validation | none |
| V6 | JSM ticket pull (`/rest/servicedeskapi/request` asUser) | **SCOPE VERIFIED, PAYLOAD TO RE-CHECK** | `read:servicedesk-request` validated; endpoint wrapped in `route` template (safeUrl brand enforced by @forge/api types) | run one real pull on the installed site; confirm response field names (`requestFieldValues`, `created.iso8601`) via `forge logs` |
| V7 | Bitbucket authentication | **N/A this phase** | PR links are user-recorded facts; no Bitbucket calls in this phase | verify OAuth/external-auth module when the Bitbucket phase starts |
| V8 | Resolver payload/timeout limits | **MITIGATED** | Envelope contract (`{ok,data}` \| `{ok,error}`) keeps payloads JSON-serializable; list routes paginated (cases ≤50/page, audit ≤100/page) | confirm resolver timeout budget with a full-pipeline run post-install |
| V9 | Jira issue create (REST v3, ADF description) | **SHAPE USED, VERIFY LIVE** | `createBugIssue` builds ADF doc (doc/paragraph/heading/bulletList), labels, issuetype by name; failures return `ok:false` and NEVER set `jiraIssueKey` | first real handoff on the installed site: confirm ADF accepted + `issuetype: { name: "Bug" }` resolves in the target project |
| V10 | Issue-link / remote-link API | **N/A this phase** | PR links stored internally; no remote-link writes | verify remoteLink API if a later phase links Jira↔PR automatically |
| V11 | Teamwork Graph API | **RUNTIME-VERIFIED STRATEGY (introspection-gated)** | `@forge/api` v8.6 source (`out/api/fetch.js`): `asUser().requestTeamworkGraph()` POSTs `{query, variables, operationName, extensions}` to `/graphql/twg` with `X-Query-Context` — no extra manifest module needed. Schema is NEVER guessed: `discoverGraphSchema()` runs spec-standard GraphQL introspection (`__schema`/`__type` — part of the GraphQL spec, cannot be an invented API) at 3 bounded levels and caches the result (24h freshness) in the integration config. `fetchRelatedWork` builds queries ONLY from names the live endpoint itself reported; without a fresh discovered schema it returns an honest ok:false note. Settings exposes "Save & verify connection" (probe) + "Discover graph schema" (introspection + summary); the Ticket Intelligence view shows the related-work card with honest states | at deploy time: probe → discover → confirm the introspected types include a root→list→leaf path; if yes, related work goes live with zero code changes |
| V12 | KVS key charset + resolver tenant context | **LIVE-VERIFIED (production logs, 2026-12-15)** | Two production findings: (1) `@forge/resolver` v2 handler context does NOT guarantee `installationId` — its `getDefinitions()` injects `installContext`/`installation`/`accountId` from the backend runtime payload; observed in production: tenant key derives from `installContext`. (2) KVS rejects keys outside `^(?!\s+$)[a-zA-Z0-9:._\s-#]+$` — `installContext` ARI contains `/` → `ForgeKvsAPIError INVALID_KEY`. Fix shipped in v2.2.0: `resolveTenantKey()` tries installationId → installContext → cloudId → installation.id/ari, extracts the cloudId after `::` (or deterministically strips illegal chars); unknown-context invocations log the actual key set to `forge logs` | none — golden path retried against production after fix |
| V13 | Prisma `@default` emulation in the KVS adapter | **LIVE-VERIFIED (user-reported crash → boundary stack, 2026-12-15)** | The harness relied on Prisma column defaults for fields services don't set (e.g. `SupportCase.status @default("NEW")`). The KVS adapter stored only explicit fields → `status` undefined → `CaseStatusBadge` crashed on `status.replaceAll()` (captured by the new ErrorBoundary as "Cannot read properties of undefined (reading 'replaceAll')"). Fix shipped in v2.5.0: `MODEL_DEFAULTS` in `src/storage/schema.ts` mirrors every Prisma `@default`; `db.ts` applies defaults on create AND self-heals legacy rows on load. Custom UI root now has an ErrorBoundary (visible, copyable crash card) + unhandledrejection banner — no failure renders as a blank panel | none — golden path retried against production after fix |

## Re-verification commands (offline, no login needed)

```bash
cd reprobridge-forge
bunx tsc --noEmit                 # backend typecheck
bun -e 'import { validate } from "@forge/manifest";
const r = await validate(false, "manifest.yml");
console.log(r.success, r.errors, r.warnings);'   # manifest + scopes
cd frontend && bun run typecheck && bun run build   # Custom UI build to static/
```

## Verification that REQUIRES the owner's Atlassian account

```bash
forge login                        # user credentials
forge register                     # assigns real app.id (replaces placeholder in manifest.yml)
forge deploy
forge install                      # choose your Jira/JSM site
forge variables set ANTHROPIC_API_KEY=<key>   # or OPENAI_API_KEY — optional, for BYO AI
```

Then in-app: Settings → save Jira project key (probe verifies asUser live) →
run the demo golden path → check `forge logs` for the V6/V9 items above.
