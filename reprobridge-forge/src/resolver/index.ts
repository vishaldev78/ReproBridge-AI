// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Forge resolver (single entry, route map)
//
// One service layer serves UI, Rovo and MCP — no parallel write
// paths. Every route:
//   1. binds the tenant (installationId derived SERVER-SIDE from
//      ctx.context — any tenant field in the payload is ignored,
//      never trusted),
//   2. runs the same service functions the preview harness used,
//   3. answers with { ok: true, data } | { ok: false, error } so
//      the Custom UI bridge client can rebuild ApiError faithfully.
//
// Route keys mirror the REST contract (see frontend api-client).
// ═══════════════════════════════════════════════════════════════

import Resolver from "@forge/resolver";
import { bindStorage, db } from "../storage/db";
import { ApiRouteError, toErrorEnvelope, zodMessage } from "../common/api-error";
import { recordAudit } from "../common/audit";
import {
  AddPrSchema,
  CreateCaseSchema,
  RejectKitSchema,
  ResolutionActionSchema,
  SaveKitSchema,
  SettingsPutSchema,
  UpdateLinkSchema,
  UpdatePrSchema,
} from "../common/types";
import type { SettingsDTO } from "../common/types";
import { getOverview, getAnalytics } from "../services/aggregations";
import { createCase, deleteCase, getCaseDetail, listCases } from "../services/case-service";
import { analyzeCase } from "../services/analysis";
import { diagnoseAi } from "../services/ai-diagnose";
import { confirmDuplicate, listDuplicates, scanDuplicates } from "../services/duplicates";
import { approveKit, generateKitDraft, handoffKit, rejectKit, saveKit, submitKit } from "../services/kit-service";
import { listResolutions, resolutionAction } from "../services/resolution";
import { clearThread, askAssistant, getHistory } from "../services/assistant";
import { purgeDemoData, seedDemoWorkspace } from "../services/seed";
import { toLinkDTO, toAuditDTO } from "../services/mappers";
import { getJiraConfig, probeJira } from "../integrations/jira";
import {
  discoverGraphSchema,
  fetchRelatedWork,
  probeTeamworkGraph,
  type DiscoveredSchema,
} from "../integrations/teamwork";
import { resolveCredentialsProbe } from "../integrations/ai";

type Payload = { params?: Record<string, string>; query?: Record<string, string>; body?: unknown };
type ResolverCtx = { payload?: Payload; context?: Record<string, unknown> };

// The Forge runtime does NOT guarantee a specific tenant field on the resolver
// context. @forge/resolver spreads the runtime context and adds installContext,
// installation and accountId (see @forge/resolver out/index.js). Instead of
// trusting one field name, derive a stable per-site key from the first
// available candidate. Every candidate is scoped to THIS app's installation on
// THIS site — never an app-global value — so storage stays tenant-isolated.
// KVS keys only allow the charset [a-zA-Z0-9:._\s-#] (live-verified:
// ForgeKvsAPIError INVALID_KEY at deploy time — see VERIFICATION_REGISTER V12).
// ARIs can contain '/' (e.g. installContext), so prefer the cloudId embedded
// after '::' and otherwise strip illegal characters deterministically. Both
// paths yield a stable, per-site tenant key.
function safeTenantKey(raw: string): string {
  const match = raw.match(/::([a-zA-Z0-9._-]+)/);
  if (match?.[1]) return match[1];
  return raw.replace(/[^a-zA-Z0-9:._\s-#]/g, "-").slice(0, 120);
}

function resolveTenantKey(context: Record<string, unknown> | undefined): { key: string; source: string } {
  const c = context ?? {};
  const inst = c.installation as { id?: unknown; ari?: unknown } | undefined;
  const candidates: Array<[string, string]> = [];
  if (typeof c.installationId === "string" && c.installationId) candidates.push(["installationId", c.installationId]);
  if (typeof c.installContext === "string" && c.installContext) candidates.push(["installContext", c.installContext]);
  if (typeof c.cloudId === "string" && c.cloudId) candidates.push(["cloudId", c.cloudId]);
  if (typeof inst?.id === "string" && inst.id) candidates.push(["installation.id", inst.id]);
  if (typeof inst?.ari === "string" && inst.ari) candidates.push(["installation.ari", inst.ari]);
  for (const [source, raw] of candidates) {
    const key = safeTenantKey(raw);
    if (key) return { key, source };
  }
  return { key: "", source: "none" };
}

const resolver = new Resolver();

function defineRoute(
  key: string,
  fn: (input: { params: Record<string, string>; query: Record<string, string>; body: unknown }) => Promise<unknown>
): void {
  resolver.define(key, async (ctx: ResolverCtx) => {
    try {
      const tenant = resolveTenantKey(ctx.context);
      if (!tenant.key) {
        console.error("[reprobridge] no tenant context; available keys:", JSON.stringify(Object.keys(ctx.context ?? {}).sort()));
        throw new ApiRouteError("PERMISSION", "Missing installation context — cannot scope storage to this site.");
      }
      if (tenant.source !== "installationId") {
        console.log(`[reprobridge] tenant key derived from ${tenant.source}`);
      }
      console.log(`[reprobridge] route ${key}`); // route-level trace: makes 25s Forge timeouts attributable
      bindStorage(tenant.key);
      const payload = (ctx.payload ?? {}) as Payload;
      const data = await fn({
        params: payload.params ?? {},
        query: payload.query ?? {},
        body: payload.body,
      });
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: toErrorEnvelope(err) };
    }
  });
}

// ── Health ──────────────────────────────────────────────────────

defineRoute("health", async () => ({ ok: true, service: "reprobridge-ai", time: new Date().toISOString() }));

// Live AI provider diagnostics (Settings → AI engine → Run live test).
defineRoute("ai.diagnose", async () => diagnoseAi());

// ── Overview & analytics ────────────────────────────────────────

defineRoute("overview.get", async () => getOverview());
defineRoute("analytics.get", async () => getAnalytics());

// ── Cases ───────────────────────────────────────────────────────

defineRoute("cases.list", async ({ query }) => {
  const page = Math.max(1, parseInt(query.page ?? "1", 10) || 1);
  const pageSize = Math.min(50, Math.max(5, parseInt(query.pageSize ?? "20", 10) || 20));
  return listCases({
    query: query.query ?? undefined,
    status: query.status ?? undefined,
    severity: query.severity ?? undefined,
    dataSource: query.dataSource ?? undefined,
    page,
    pageSize,
  });
});

defineRoute("cases.create", async ({ body }) => {
  const parsed = CreateCaseSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error), { retryable: false });
  return createCase(parsed.data);
});

defineRoute("cases.get", async ({ params }) => getCaseDetail(params.caseId));
defineRoute("cases.delete", async ({ params }) => {
  await deleteCase(params.caseId);
  return { ok: true };
});
defineRoute("cases.analyze", async ({ params }) => analyzeCase(params.caseId));

// ── Duplicate intelligence ──────────────────────────────────────

defineRoute("duplicates.list", async ({ params }) => ({ candidates: await listDuplicates(params.caseId) }));
defineRoute("duplicates.scan", async ({ params }) => ({ candidates: await scanDuplicates(params.caseId) }));
defineRoute("duplicates.confirm", async ({ params, body }) => {
  const confirmed = (body as { confirmed?: unknown } | undefined)?.confirmed;
  if (confirmed !== undefined && typeof confirmed !== "boolean") {
    throw new ApiRouteError("VALIDATION", "confirmed must be a boolean.");
  }
  return confirmDuplicate(params.candidateId, confirmed !== false);
});

// ── Reproduction kits ───────────────────────────────────────────

defineRoute("kits.create", async ({ params }) => generateKitDraft(params.caseId));

defineRoute("kits.save", async ({ params, body }) => {
  const parsed = SaveKitSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
  return saveKit(params.kitId, parsed.data);
});

defineRoute("kits.submit", async ({ params }) => submitKit(params.kitId));
defineRoute("kits.approve", async ({ params }) => approveKit(params.kitId));
defineRoute("kits.handoff", async ({ params }) => handoffKit(params.kitId));

defineRoute("kits.reject", async ({ params, body }) => {
  const parsed = RejectKitSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
  return rejectKit(params.kitId, parsed.data.reason);
});

// ── Engineering bridge ──────────────────────────────────────────

defineRoute("engineering.list", async () => {
  const rows = await db.engineeringLink.findMany({
    include: { case: true, kit: true, pullRequests: true },
    orderBy: { createdAt: "desc" },
  });
  return { items: rows.map(toLinkDTO) };
});

defineRoute("engineering.update", async ({ params, body }) => {
  const parsed = UpdateLinkSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

  const existing = await db.engineeringLink.findUnique({ where: { id: params.linkId } });
  if (!existing) throw new ApiRouteError("NOT_FOUND", "Engineering link not found.");

  const data: { bugStatus?: string; fixVersion?: string | null; linkStatus?: string } = {};
  if (parsed.data.bugStatus) data.bugStatus = parsed.data.bugStatus;
  if (parsed.data.fixVersion !== undefined) {
    data.fixVersion = parsed.data.fixVersion || null;
    if (parsed.data.fixVersion && existing.linkStatus === "PR_LINKED") data.linkStatus = "FIX_VERSION_SET";
  }

  const updated = await db.engineeringLink.update({ where: { id: params.linkId }, data });
  await recordAudit({
    actor: "user",
    action: "ENGINEERING_STATUS_UPDATED",
    entityType: "engineering_link",
    entityId: params.linkId,
    details: { bugRef: existing.bugRef, ...data },
  });

  const full = await db.engineeringLink.findUnique({
    where: { id: params.linkId },
    include: { case: true, kit: true, pullRequests: true },
  });
  return toLinkDTO(full!);
});

defineRoute("engineering.addPR", async ({ params, body }) => {
  const parsed = AddPrSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

  const link = await db.engineeringLink.findUnique({ where: { id: params.linkId } });
  if (!link) throw new ApiRouteError("NOT_FOUND", "Engineering link not found.");

  // Upsert on the compound unique (engineeringLinkId, repo, prNumber).
  const compoundWhere = { engineeringLinkId: params.linkId, repo: parsed.data.repo, prNumber: parsed.data.prNumber };
  const existingPr = await db.pullRequestLink.findFirst({ where: compoundWhere });
  if (existingPr) {
    await db.pullRequestLink.update({
      where: { id: existingPr.id },
      data: { title: parsed.data.title, prUrl: parsed.data.prUrl, checkedAt: new Date() },
    });
  } else {
    await db.pullRequestLink.create({
      data: {
        engineeringLinkId: params.linkId,
        repo: parsed.data.repo,
        prNumber: parsed.data.prNumber,
        title: parsed.data.title,
        prUrl: parsed.data.prUrl,
        state: "OPEN",
      },
    });
  }
  await db.engineeringLink.update({ where: { id: params.linkId }, data: { linkStatus: "PR_LINKED" } });

  await recordAudit({
    actor: "user",
    action: "PR_LINK_RECORDED",
    entityType: "engineering_link",
    entityId: params.linkId,
    details: { bugRef: link.bugRef, repo: parsed.data.repo, prNumber: parsed.data.prNumber, source: "manual (Bitbucket integration disconnected)" },
  });

  const full = await db.engineeringLink.findUnique({
    where: { id: params.linkId },
    include: { case: true, kit: true, pullRequests: true },
  });
  return toLinkDTO(full!);
});

// ── Pull requests ───────────────────────────────────────────────

defineRoute("prs.update", async ({ params, body }) => {
  const parsed = UpdatePrSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

  const pr = await db.pullRequestLink.findUnique({ where: { id: params.prId }, include: { engineering: true } });
  if (!pr) throw new ApiRouteError("NOT_FOUND", "Pull request link not found.");

  await db.pullRequestLink.update({
    where: { id: params.prId },
    data: { state: parsed.data.state, note: parsed.data.note, checkedAt: new Date() },
  });

  await recordAudit({
    actor: "user",
    action: "PR_STATE_RECORDED",
    entityType: "pull_request_link",
    entityId: params.prId,
    outcome: "OK",
    details: {
      repo: pr.repo,
      prNumber: pr.prNumber,
      state: parsed.data.state,
      bugRef: pr.engineering?.bugRef,
      note: "PR fact only — resolution status intentionally untouched (merged PRs never auto-resolve).",
    },
  });

  const full = await db.engineeringLink.findUnique({
    where: { id: pr.engineeringLinkId },
    include: { case: true, kit: true, pullRequests: true },
  });
  return toLinkDTO(full!);
});

// ── Resolution tracking ─────────────────────────────────────────

defineRoute("resolution.list", async () => ({ items: await listResolutions() }));

defineRoute("resolution.action", async ({ params, body }) => {
  const parsed = ResolutionActionSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
  return resolutionAction(params.caseId, parsed.data.action, {
    confirmedBy: parsed.data.confirmedBy,
    note: parsed.data.note,
  });
});

// ── Assistant ("ReproBridge Engineer") ──────────────────────────

defineRoute("assistant.get", async ({ query }) => ({ messages: await getHistory(query.threadId ?? "default") }));
defineRoute("assistant.ask", async ({ body }) => {
  const message = (body as { message?: unknown } | undefined)?.message;
  const threadId = (body as { threadId?: unknown } | undefined)?.threadId;
  if (typeof message !== "string" || !message.trim()) {
    throw new ApiRouteError("VALIDATION", "message is required.");
  }
  if (threadId !== undefined && typeof threadId !== "string") {
    throw new ApiRouteError("VALIDATION", "threadId must be a string.");
  }
  return askAssistant(typeof threadId === "string" && threadId ? threadId : "default", message);
});
defineRoute("assistant.clear", async ({ query }) => {
  await clearThread(query.threadId ?? "default");
  return { ok: true };
});

// ── Audit log ───────────────────────────────────────────────────

defineRoute("audit.get", async ({ query }) => {
  const page = Math.max(1, parseInt(query.page ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(10, parseInt(query.pageSize ?? "40", 10) || 40));
  const action = query.action ?? undefined;
  const where = action && action !== "ALL" ? { action } : {};
  const [rows, total] = await Promise.all([
    db.auditEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    db.auditEvent.count({ where }),
  ]);
  return { items: rows.map(toAuditDTO), total, page, pageSize };
});

// ── Demo data (explicit, labeled SYNTHETIC, user-triggered) ─────

defineRoute("demo.action", async ({ body }) => {
  const action = (body as { action?: unknown } | undefined)?.action;
  if (action !== "seed" && action !== "purge") {
    throw new ApiRouteError("VALIDATION", "action must be 'seed' or 'purge'.");
  }
  if (action === "seed") return seedDemoWorkspace();
  return purgeDemoData();
});

// ── Teamwork Graph (bonus category — enrichment, default OFF) ────

async function readTeamworkConfig(): Promise<{ connected: boolean; config: Record<string, string> }> {
  const cfg = await db.integrationConfig.findUnique({ where: { product: "teamwork" } });
  return {
    connected: Boolean(cfg?.connected),
    config: (() => {
      try {
        return JSON.parse(cfg?.configJson ?? "{}") as Record<string, string>;
      } catch {
        return {};
      }
    })(),
  };
}

defineRoute("teamwork.related", async ({ query }) => {
  const caseKey = (query.caseKey ?? "").trim();
  const product = (query.product ?? "").trim();
  if (!caseKey) throw new ApiRouteError("VALIDATION", "caseKey query parameter is required.");
  const { connected, config } = await readTeamworkConfig();
  if (!connected) {
    return {
      ok: false,
      items: [],
      note: "Teamwork Graph integration is not connected — enable it in Settings after the probe succeeds.",
    };
  }
  const cachedSchema = config.discoveredSchema
    ? (JSON.parse(config.discoveredSchema) as DiscoveredSchema)
    : undefined;
  return fetchRelatedWork(caseKey, product, cachedSchema);
});

/**
 * Spec-standard GraphQL introspection against the live Teamwork
 * Graph endpoint. Stores the discovered schema (24h freshness) in
 * the integration config and returns a summary for Settings. Never
 * flips `connected` on its own — connectivity stays probe-owned.
 */
defineRoute("teamwork.discover", async () => {
  const result = await discoverGraphSchema();
  const { config } = await readTeamworkConfig();

  if (!result.ok || !result.schema) {
    await recordAudit({
      actor: "system",
      action: "TWG_SCHEMA_DISCOVERY_FAILED",
      entityType: "integration",
      entityId: "teamwork",
      outcome: "PARTIAL",
      details: { error: result.error ?? "unknown" },
    });
    return { discovered: false, error: result.error ?? "introspection failed", schema: undefined };
  }

  const summary = {
    queryTypeName: result.schema.queryTypeName,
    rootFieldNames: result.schema.rootFields.map((f) => f.name),
    introspectedTypes: result.schema.types.map((t) => ({ name: t.name, fieldCount: t.fields.length })),
    discoveredAt: result.schema.discoveredAt,
  };

  await db.integrationConfig.update({
    where: { product: "teamwork" },
    data: { configJson: JSON.stringify({ ...config, discoveredSchema: result.schema }) },
  });
  await recordAudit({
    actor: "system",
    action: "TWG_SCHEMA_DISCOVERED",
    entityType: "integration",
    entityId: "teamwork",
    outcome: "OK",
    details: summary,
  });

  return { discovered: true, summary, schema: result.schema };
});

// ── Settings ────────────────────────────────────────────────────

// Public shape of an integration config for the UI: BYO API keys are
// write-only. They are stripped from every response; their presence is
// reported as an apiKeyStored flag so the UI can say "a key is stored
// (hidden)" without ever revealing it.
function publicIntegrationConfig(raw: Record<string, string>): Record<string, string> {
  const rest: Record<string, string> = {};
  let keyStored = false;
  for (const [k, v] of Object.entries(raw)) {
    if (k === "apiKey" || k === "geminiApiKey" || k === "anthropicApiKey" || k === "openaiApiKey") {
      if (typeof v === "string" && v.trim()) keyStored = true;
      continue;
    }
    rest[k] = v;
  }
  return { ...rest, apiKeyStored: keyStored ? "true" : "false" };
}

async function readSettings(): Promise<SettingsDTO> {
  const rows = await db.integrationConfig.findMany({ orderBy: { product: "asc" } });
  const retentionRow = await db.integrationConfig.findUnique({ where: { product: "ai" } });
  const cfg = (() => {
    try {
      return JSON.parse(retentionRow?.configJson ?? "{}") as Record<string, string>;
    } catch {
      return {};
    }
  })();
  const dataRetentionDays = parseInt(cfg.dataRetentionDays ?? "90", 10) || 90;

  return {
    integrations: rows.map((r) => ({
      product: r.product,
      connected: r.connected,
      config: publicIntegrationConfig(
        (() => {
          try {
            return JSON.parse(r.configJson) as Record<string, string>;
          } catch {
            return {};
          }
        })()
      ),
      updatedAt: r.updatedAt.toISOString(),
    })),
    dataRetentionDays,
  };
}

async function ensureIntegrationRows(): Promise<void> {
  for (const product of ["ai", "jira", "jsm", "bitbucket", "confluence", "teamwork"]) {
    await db.integrationConfig.upsert({
      where: { product },
      update: {},
      create: {
        product,
        connected: false,
        configJson: product === "ai" ? JSON.stringify({ provider: "unset" }) : "{}",
      },
    });
  }
}

defineRoute("settings.get", async () => {
  await ensureIntegrationRows();
  return readSettings();
});

defineRoute("settings.put", async ({ body }) => {
  const parsed = SettingsPutSchema.safeParse(body);
  if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

  const row = await db.integrationConfig.findUnique({ where: { product: parsed.data.product } });
  if (!row) throw new ApiRouteError("NOT_FOUND", "Unknown integration product.");

  const currentCfg = (() => {
    try {
      return JSON.parse(row.configJson) as Record<string, string>;
    } catch {
      return {};
    }
  })();
  const nextCfg = { ...currentCfg, ...parsed.data.config };

  // BYO API keys pasted in the UI: route to a provider-specific
  // write-only field. Never stored under the generic `apiKey`, never
  // returned to the client, never logged.
  if (parsed.data.product === "ai") {
    const pastedKey = (parsed.data.config.apiKey ?? "").trim();
    delete nextCfg.apiKey;
    if (pastedKey) {
      const provider = (parsed.data.config.provider ?? currentCfg.provider ?? "").trim();
      const keyField =
        provider === "byo-gemini"
          ? "geminiApiKey"
          : provider === "byo-anthropic"
            ? "anthropicApiKey"
            : provider === "byo-openai"
              ? "openaiApiKey"
              : "";
      if (!keyField) {
        throw new ApiRouteError("VALIDATION", "Pick a provider before saving an API key.");
      }
      if (pastedKey.length < 8) {
        throw new ApiRouteError("VALIDATION", "That API key looks too short to be valid.");
      }
      nextCfg[keyField] = pastedKey;
    }
  }

  // Honest connectivity: `connected` flips to true ONLY after a real
  // verification, never directly from the client. The requested config
  // is persisted FIRST, then probed — so a freshly pasted key is part
  // of what gets verified.
  await db.integrationConfig.update({
    where: { product: parsed.data.product },
    data: { configJson: JSON.stringify(nextCfg) },
  });

  let connected = row.connected;
  let verification: string;
  if (parsed.data.product === "jira" || parsed.data.product === "jsm") {
    const probe = await probeJira();
    connected = probe.ok;
    verification = probe.ok
      ? `verified asUser=${probe.displayName ?? "unknown"}`
      : `probe failed: ${probe.error ?? "unknown"}`;
  } else if (parsed.data.product === "ai") {
    const probe = await resolveCredentialsProbe();
    connected = probe.ok;
    verification = probe.ok ? `provider=${probe.provider}` : `probe failed: ${probe.error ?? "not configured"}`;
  } else if (parsed.data.product === "teamwork") {
    const probe = await probeTeamworkGraph();
    connected = probe.ok;
    verification = probe.ok ? probe.detail : `probe failed: ${probe.detail}`;
  } else {
    connected = false;
    verification = "integration not implemented in this phase — stays disconnected (honest state)";
  }

  await db.integrationConfig.update({
    where: { product: parsed.data.product },
    data: { connected },
  });

  if (parsed.data.dataRetentionDays) {
    const aiRow = await db.integrationConfig.findUnique({ where: { product: "ai" } });
    const aiCfg = (() => {
      try {
        return JSON.parse(aiRow?.configJson ?? "{}") as Record<string, string>;
      } catch {
        return {};
      }
    })();
    aiCfg.dataRetentionDays = String(parsed.data.dataRetentionDays);
    await db.integrationConfig.update({ where: { product: "ai" }, data: { configJson: JSON.stringify(aiCfg) } });
  }

  await recordAudit({
    actor: "user",
    action: "CONFIG_UPDATED",
    entityType: "integration",
    entityId: parsed.data.product,
    outcome: connected ? "OK" : "PARTIAL",
    details: {
      product: parsed.data.product,
      savedKeys: Object.keys(parsed.data.config),
      connected: connected ? "verified live" : verification,
      retentionDays: parsed.data.dataRetentionDays ?? undefined,
    },
  });

  return readSettings();
});

export const handler = resolver.getDefinitions();
