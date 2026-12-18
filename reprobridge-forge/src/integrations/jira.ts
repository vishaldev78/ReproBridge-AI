// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Jira integration (Forge edition)
//
// All calls run asUser() (the acting Atlassian user's permissions
// apply — never asApp for writes). Jira REST v3 via requestJira.
//
// Honesty invariants:
//   - jiraIssueKey is ONLY ever set from a real API response.
//   - A failed write leaves the link untouched and records a
//     PARTIAL audit event with the API's error message.
//   - "connected" is verified with a live probe (GET /rest/api/3/
//     myself) before the Settings toggle accepts it — no fake
//     connected states.
//
// VERIFY (V6/V9 in docs/VERIFICATION_REGISTER.md): scope strings
// in manifest.yml and the /rest/api/3/issue payload shape (ADF)
// against current Atlassian docs before deploy.
// ═══════════════════════════════════════════════════════════════

import { requestJira, route } from "@forge/api";
import { db } from "../storage/db";

export interface JiraConfig {
  projectKey?: string;
  issueTypeName?: string;
}

export async function getJiraConfig(): Promise<{ connected: boolean; config: JiraConfig }> {
  const row = await db.integrationConfig.findUnique({ where: { product: "jira" } });
  if (!row || !row.connected) return { connected: false, config: {} };
  try {
    return { connected: true, config: JSON.parse(row.configJson) as JiraConfig };
  } catch {
    return { connected: true, config: {} };
  }
}

export interface JiraProbe {
  ok: boolean;
  displayName?: string;
  error?: string;
}

/** Live asUser probe used by Settings before accepting "connected". */
export async function probeJira(): Promise<JiraProbe> {
  try {
    const res = await requestJira(route`/rest/api/3/myself`, {
      headers: { accept: "application/json" },
    });
    if (!res.ok) {
      return { ok: false, error: `Jira responded ${res.status} — user may lack access.` };
    }
    const me = (await res.json()) as { displayName?: string };
    return { ok: true, displayName: me.displayName };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Jira probe failed." };
  }
}

// ── ADF helpers (Jira REST v3 requires Atlassian Document Format) ──

function adfParagraph(text: string) {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function adfHeading(text: string) {
  return { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text }] };
}

function adfBullet(text: string) {
  return {
    type: "bulletList",
    content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text }] }] }],
  };
}

function kitDescriptionAdf(bugRef: string, kit: {
  summary: string;
  environment: Record<string, string>;
  preconditions: string[];
  steps: { action: string; result: string; hypothesis: boolean; evidenceCount: number }[];
}): unknown {
  const content: unknown[] = [
    adfParagraph(`Reproduction kit for ${bugRef}, produced by ReproBridge AI and approved by a human. Every step cites ticket evidence or is explicitly labeled a hypothesis.`),
    adfHeading("Summary"),
    adfParagraph(kit.summary || "(no summary)"),
  ];
  const envEntries = Object.entries(kit.environment ?? {});
  if (envEntries.length > 0) {
    content.push(adfHeading("Environment"));
    content.push(adfBullet(envEntries.map(([k, v]) => `${k}: ${v}`).join(" · ")));
  }
  if (kit.preconditions?.length) {
    content.push(adfHeading("Preconditions"));
    for (const p of kit.preconditions) content.push(adfBullet(p));
  }
  content.push(adfHeading("Reproduction steps"));
  kit.steps?.forEach((s, i) => {
    const label = s.hypothesis ? `${i + 1}. [HYPOTHESIS] ${s.action}` : `${i + 1}. ${s.action}`;
    content.push(adfBullet(`${label} — expected: ${s.result}`));
  });
  content.push(adfParagraph("Source of truth: the Reproduction Kits module in ReproBridge AI."));
  return { type: "doc", version: 1, content };
}

export interface CreateBugInput {
  bugRef: string;
  summary: string;
  caseKey: string;
  kit: {
    summary: string;
    environment: Record<string, string>;
    preconditions: string[];
    steps: { action: string; result: string; hypothesis: boolean; evidenceCount: number }[];
  };
}

export interface CreateBugResult {
  ok: boolean;
  issueKey?: string;
  error?: string;
}

/**
 * Creates the REAL Jira bug for an approved kit handoff.
 * Returns ok:false (never throws) so the caller can keep the link
 * honest (jiraIssueKey stays null) and audit a PARTIAL outcome.
 */
export async function createBugIssue(input: CreateBugInput): Promise<CreateBugResult> {
  const { config } = await getJiraConfig();
  if (!config.projectKey) {
    return {
      ok: false,
      error: "Jira integration is connected but no project key is configured — set it in Settings.",
    };
  }
  const issueTypeName = config.issueTypeName || "Bug";

  try {
    const res = await requestJira(route`/rest/api/3/issue`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fields: {
          project: { key: config.projectKey },
          summary: `[${input.bugRef}] ${input.summary}`.slice(0, 250),
          issuetype: { name: issueTypeName },
          description: kitDescriptionAdf(input.bugRef, input.kit),
          labels: ["reprobridge", `source:${input.caseKey}`],
        },
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, error: `Jira issue create failed (${res.status}): ${body.slice(0, 300)}` };
    }
    const created = (await res.json()) as { key?: string };
    if (!created.key) return { ok: false, error: "Jira did not return an issue key." };
    return { ok: true, issueKey: created.key };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Jira write failed." };
  }
}

// ── JSM ticket pull (Support Inbox live source) ─────────────────

export interface JsmTicket {
  issueKey: string;
  summary: string;
  reporter: string;
  status: string;
  descriptionText: string;
  createdAt: string;
}

function adfToPlainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { type?: string; text?: string; content?: unknown[] };
  if (n.text) return n.text;
  if (!n.content) return "";
  return n.content.map(adfToPlainText).filter(Boolean).join(n.type === "paragraph" ? "\n" : " ");
}

/**
 * Pulls recent JSM customer requests asUser. VERIFY (V6): JSM REST
 * endpoint + scope strings against current Atlassian docs.
 */
export async function pullJsmTickets(maxResults = 20): Promise<{ ok: boolean; tickets?: JsmTicket[]; error?: string }> {
  try {
    const res = await requestJira(
      route`/rest/servicedeskapi/request?limit=${String(maxResults)}`,
      { headers: { accept: "application/json" } }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, error: `JSM request search failed (${res.status}): ${body.slice(0, 300)}` };
    }
    const json = (await res.json()) as {
      values?: {
        key: string;
        summary?: string;
        status?: { status?: string };
        reporter?: { name?: string; emailAddress?: string };
        requestFieldValues?: { label?: string; value?: unknown }[];
        created?: { iso8601?: string; friendly?: string };
      }[];
    };
    const tickets: JsmTicket[] = (json.values ?? []).map((v) => {
      const description = v.requestFieldValues?.find((f) => f.label === "Description")?.value;
      return {
        issueKey: v.key,
        summary: v.summary ?? "(no summary)",
        reporter: v.reporter?.name ?? v.reporter?.emailAddress ?? "customer",
        status: v.status?.status ?? "OPEN",
        descriptionText: adfToPlainText(description),
        createdAt: v.created?.iso8601 ?? new Date().toISOString(),
      };
    });
    return { ok: true, tickets };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "JSM pull failed." };
  }
}
