"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Settings view.
// Integrations (honest, never fake-connected), AI engine, data
// retention, full audit trail and clearly-labeled demo data.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Activity, Check, Copy, Database, Loader2, Network, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { AuditDTO, IntegrationConfigDTO, SettingsDTO, TwgDiscoverResponse } from "@/lib/reprobridge/types";
import { cn } from "@/lib/utils";

import { SkeletonList, StatePanel } from "../state-panel";
import { PageHeader } from "../widgets";
import type { ViewProps } from "../use-hash-route";

type LoadState = "loading" | "ready" | "error";
type ProductKey = "jira" | "jsm" | "bitbucket" | "confluence" | "teamwork";

interface AiDiagnoseResult {
  configured: boolean;
  provider?: string;
  primaryModel?: string;
  keyResolved?: boolean;
  availableModels?: string[];
  probes?: { model: string; ok: boolean; latencyMs: number; error?: string; skipped?: boolean }[];
  elapsedMs: number;
  message?: string;
}

const PRODUCTS: ProductKey[] = ["jira", "jsm", "bitbucket", "confluence"];
const AUDIT_PAGE_SIZE = 60;

const PRODUCT_META: Record<ProductKey, { title: string; description: string; fields: { key: string; label: string; placeholder: string }[] }> = {
  jira: {
    title: "Jira",
    description: "Bug creation, fix versions and issue status writes happen here once credentials are verified.",
    fields: [
      { key: "siteUrl", label: "Site URL", placeholder: "https://your-site.atlassian.net" },
      { key: "projectKey", label: "Project key", placeholder: "SUP" },
    ],
  },
  jsm: {
    title: "Jira Service Management",
    description: "Service desk projects that feed support cases into ReproBridge.",
    fields: [
      { key: "siteUrl", label: "Site URL", placeholder: "https://your-site.atlassian.net" },
      { key: "serviceDeskId", label: "Service desk ID", placeholder: "12" },
    ],
  },
  bitbucket: {
    title: "Bitbucket",
    description: "Repository and pull request checks for the engineering bridge.",
    fields: [
      { key: "workspace", label: "Workspace", placeholder: "acme" },
      { key: "repoSlug", label: "Repository slug", placeholder: "web-app" },
    ],
  },
  confluence: {
    title: "Confluence",
    description: "Knowledge base lookups used for similar-issue context.",
    fields: [
      { key: "siteUrl", label: "Site URL", placeholder: "https://your-site.atlassian.net" },
      { key: "spaceKey", label: "Space key", placeholder: "ENG" },
    ],
  },
  // Teamwork Graph renders via its own dedicated card (no config fields).
  teamwork: {
    title: "Teamwork Graph",
    description: "Bonus-category enrichment; managed by the dedicated Teamwork Graph card.",
    fields: [],
  },
};

const HONESTY_POINTS = [
  "Evidence-backed AI — every fact cites verbatim evidence from the ticket",
  "Facts vs hypotheses separated — assumptions are never presented as truth",
  "Human-approved writes — Jira updates happen only after explicit approval",
  "One bounded retry, then PARTIAL — invented data is never shown",
  "Ticket text is redacted before the AI sees it",
  "No key configured? AI steps stay disabled — never faked",
] as const;

function TrustHonestyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
          Trust &amp; honesty model
        </CardTitle>
        <CardDescription>
          The guarantees this workspace runs by — collected here so the rest of the UI stays clean.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">
          {HONESTY_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success/70" aria-hidden />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

const OUTCOME_STYLE: Record<string, string> = {
  OK: "border-success/30 bg-success/15 text-success",
  PARTIAL: "border-warning/30 bg-warning/15 text-warning",
  ERROR: "border-danger/30 bg-danger/15 text-danger",
};

function timestampLabel(iso: string, pattern: string, fallback: string): string {
  const ts = new Date(iso);
  return Number.isNaN(ts.getTime()) ? fallback : format(ts, pattern);
}

function ActorBadge({ actor }: { actor: string }) {
  if (actor === "user") return <Badge variant="default" className="text-xs">user</Badge>;
  if (actor === "ai") return <Badge variant="secondary" className="text-xs">ai</Badge>;
  if (actor === "system") return <Badge variant="outline" className="text-xs">system</Badge>;
  return (
    <Badge variant="outline" className="border-transparent bg-muted text-xs text-muted-foreground">
      {actor}
    </Badge>
  );
}

function AuditRow({ item }: { item: AuditDTO }) {
  return (
    <div className="grid gap-1 rounded-lg border border-border/70 px-3 py-2 md:grid-cols-[112px_72px_minmax(0,1.2fr)_minmax(0,1.3fr)_92px_118px] md:items-center md:gap-3">
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {timestampLabel(item.createdAt, "MMM d, HH:mm:ss", item.createdAt)}
      </span>
      <span className="flex"><ActorBadge actor={item.actor} /></span>
      <span className="truncate font-mono text-xs font-medium">{item.action}</span>
      <span className="truncate font-mono text-xs text-muted-foreground">
        {item.entityType ?? "—"}
        {item.entityId ? ` · ${item.entityId}` : ""}
      </span>
      <span className="flex">
        <Badge variant="outline" className={cn("text-xs", OUTCOME_STYLE[item.outcome] ?? "border-transparent bg-muted text-muted-foreground")}>
          {item.outcome}
        </Badge>
      </span>
      <span className="truncate font-mono text-[11px] text-muted-foreground" title={`Correlation ${item.correlationId}`}>
        {item.correlationId.slice(0, 14)}
      </span>
    </div>
  );
}

function IntegrationCard({
  integration,
  onSave,
  saving,
}: {
  integration: IntegrationConfigDTO;
  onSave: (product: ProductKey, config: Record<string, string>) => void;
  saving: boolean;
}) {  const product = PRODUCTS.includes(integration.product as ProductKey)
    ? (integration.product as ProductKey)
    : null;
  const meta = product ? PRODUCT_META[product] : null;

  const [draft, setDraft] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of meta?.fields ?? []) initial[field.key] = integration.config[field.key] ?? "";
    return initial;
  });

  if (!product || !meta) return null;

  const handleSave = () => {
    const config: Record<string, string> = {};
    for (const field of meta.fields) config[field.key] = (draft[field.key] ?? "").trim();
    onSave(product, config);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{meta.title}</CardTitle>
        <CardDescription>{meta.description}</CardDescription>
        <CardAction>
          {integration.connected ? (
            <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
              Disconnected
            </Badge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <StatePanel
          state="disconnected"
          compact
          title="Not connected"
          description="Configuration can be saved, but the integration stays disconnected until real credentials are verified by the platform (Forge OAuth scopes in production)."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {meta.fields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={`${product}-${field.key}`}>{field.label}</Label>
              <Input
                id={`${product}-${field.key}`}
                value={draft[field.key] ?? ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                autoComplete="off"
                className="min-h-[44px]"
              />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Last updated {timestampLabel(integration.updatedAt, "MMM d, HH:mm", "never")}
          </p>
          <Button onClick={handleSave} disabled={saving} className="min-h-[44px]">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Save configuration
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── AI engine card (BYO provider — honest states only) ─────────────

const AI_PROVIDER_OPTIONS = [
  { value: "unset", label: "Not configured — AI stays honestly disabled" },
  { value: "byo-gemini", label: "Google Gemini — free tier available (fastest to try)" },
  { value: "byo-anthropic", label: "Anthropic (Claude) — bring your own key" },
  { value: "byo-openai", label: "OpenAI (GPT) — bring your own key" },
] as const;

const DEFAULT_MODEL_HINT: Record<string, string> = {
  unset: "",
  "byo-anthropic": "claude-3-5-haiku-latest",
  "byo-openai": "gpt-4o-mini",
  "byo-gemini": "gemini-3.8-flash",
};

const PROVIDER_HELP: Record<string, string> = {
  unset: "Ticket extraction, kit drafting and the assistant stay honestly disabled — no fake output.",
  "byo-anthropic": "Uses claude-3-5-haiku-latest by default — fast and inexpensive.",
  "byo-openai": "Uses gpt-4o-mini by default — fast and inexpensive.",
  "byo-gemini": "Uses gemini-3.8-flash by default — Google AI Studio offers a free API key, no credit card needed.",
};

const SECRET_COMMAND: Record<string, string> = {
  "byo-anthropic": "forge variables set ANTHROPIC_API_KEY=<your-anthropic-key>",
  "byo-openai": "forge variables set OPENAI_API_KEY=<your-openai-key>",
  "byo-gemini": "forge variables set GEMINI_API_KEY=<your-gemini-key>",
};

const KEY_CONSOLE_URL: Record<string, { label: string; url: string }> = {
  "byo-anthropic": { label: "console.anthropic.com", url: "https://console.anthropic.com/settings/keys" },
  "byo-openai": { label: "platform.openai.com/api-keys", url: "https://platform.openai.com/api-keys" },
  "byo-gemini": { label: "aistudio.google.com/apikey (free)", url: "https://aistudio.google.com/apikey" },
};

function StepBadge({ n }: { n: number }) {
  return (
    <span
      aria-hidden
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
    >
      {n}
    </span>
  );
}

function AiEngineCard({
  integration,
  onSave,
  saving,
}: {
  integration: IntegrationConfigDTO;
  onSave: (product: "ai", config: Record<string, string>) => void;
  saving: boolean;
}) {
  const [providerDraft, setProviderDraft] = useState<string>(integration.config.provider ?? "unset");
  const [modelDraft, setModelDraft] = useState<string>(integration.config.model ?? "");
  const [keyDraft, setKeyDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [diagRunning, setDiagRunning] = useState(false);
  const [diag, setDiag] = useState<AiDiagnoseResult | null>(null);
  const [diagError, setDiagError] = useState("");

  const provider = integration.config.provider ?? "unset";
  const keyMissing = provider !== "unset" && !integration.connected;
  const keyStored = integration.config.apiKeyStored === "true";

  const handleSave = () => {
    const config: Record<string, string> = { provider: providerDraft };
    if (modelDraft.trim()) config.model = modelDraft.trim();
    if (keyDraft.trim()) config.apiKey = keyDraft.trim();
    onSave("ai", config);
    setKeyDraft("");
  };

  const copyCommand = async () => {
    const cmd = SECRET_COMMAND[providerDraft];
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable inside the iframe — the text stays selectable.
    }
  };

  const runDiagnostics = async () => {
    setDiagRunning(true);
    setDiagError("");
    try {
      setDiag(await api<AiDiagnoseResult>("/api/ai/diagnose", { method: "POST", json: {} }));
    } catch (err) {
      setDiag(null);
      setDiagError(err instanceof ApiError ? err.message : "Diagnostics failed — check the app logs.");
    } finally {
      setDiagRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI engine</CardTitle>
        <CardAction>
          {provider === "unset" ? (
            <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
              Not configured
            </Badge>
          ) : integration.connected ? (
            <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
              Connected · {provider.replace("byo-", "")}
            </Badge>
          ) : (
            <Badge variant="outline" className="border-warning/30 bg-warning/15 text-warning">
              Key missing
            </Badge>
          )}
        </CardAction>
        <CardDescription>
          Ticket extraction and kit drafting run real LLM calls. Connect a provider in three steps — the key is
          stored encrypted on Atlassian, never displayed again, never returned to this UI, never logged.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {provider === "unset" ? (
          <StatePanel
            state="disconnected"
            compact
            title="AI steps are disabled until a provider is configured"
            description="Run AI Analysis, kit drafting and the assistant will return a clear disabled message instead of fake output. Connect a provider below to enable them."
          />
        ) : keyMissing ? (
          <StatePanel
            state="disconnected"
            compact
            title="Provider selected, API key missing"
            description="The connection cannot be verified until an API key resolves — finish step 2 below (paste the key), then Save & verify again."
          />
        ) : null}

        {/* Step 1 — pick a provider */}
        <div className="space-y-3 rounded-xl border border-border/70 p-4">
          <div className="flex items-center gap-2.5">
            <StepBadge n={1} />
            <p className="text-sm font-semibold">Pick a provider</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ai-provider">Provider</Label>
              <Select value={providerDraft} onValueChange={setProviderDraft}>
                <SelectTrigger id="ai-provider" className="min-h-[44px]" aria-label="AI provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AI_PROVIDER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-model">Model override (optional)</Label>
              <Input
                id="ai-model"
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value)}
                placeholder={DEFAULT_MODEL_HINT[providerDraft] || "provider default"}
                autoComplete="off"
                disabled={providerDraft === "unset"}
                className="min-h-[44px] font-mono"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{PROVIDER_HELP[providerDraft]}</p>
        </div>

        {/* Step 2 — add the API key (paste here, no CLI required) */}
        <div className={cn("space-y-3 rounded-xl border border-border/70 p-4", providerDraft === "unset" && "opacity-60")}>
          <div className="flex items-center gap-2.5">
            <StepBadge n={2} />
            <p className="text-sm font-semibold">Add your API key — paste it here</p>
          </div>
          {providerDraft === "unset" ? (
            <p className="text-xs text-muted-foreground">Choose a provider first — the key field appears here.</p>
          ) : (
            <>
              {keyStored ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  A key is already stored (hidden) — paste a new one only to replace it.
                </p>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="ai-api-key">API key</Label>
                <Input
                  id="ai-api-key"
                  type="password"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="Paste your API key"
                  autoComplete="off"
                  className="min-h-[44px] font-mono"
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Get a key:{" "}
                <a
                  href={KEY_CONSOLE_URL[providerDraft].url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary underline underline-offset-2"
                >
                  {KEY_CONSOLE_URL[providerDraft].label}
                </a>
                . Stored encrypted on Atlassian — never displayed again, never returned to this UI, never logged.
              </p>
              <details className="rounded-lg border border-border/70">
                <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                  Prefer the CLI? Developers can set the key with one command instead
                </summary>
                <div className="space-y-2 border-t border-border/70 p-3">
                  <div className="flex items-stretch gap-2">
                    <code className="min-h-[44px] flex-1 overflow-x-auto rounded-lg border border-border bg-muted/50 px-3 py-2.5 font-mono text-xs text-foreground">
                      {SECRET_COMMAND[providerDraft]}
                    </code>
                    <Button variant="outline" className="min-h-[44px] shrink-0" onClick={() => void copyCommand()}>
                      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Same result as pasting — both paths store the key server-side only.
                  </p>
                </div>
              </details>
            </>
          )}
        </div>

        {/* Step 3 — save & verify */}
        <div className="space-y-3 rounded-xl border border-border/70 p-4">
          <div className="flex items-center gap-2.5">
            <StepBadge n={3} />
            <p className="text-sm font-semibold">Save &amp; verify</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Saving runs the honest probe: the badge flips to Connected only when the provider AND its key resolve.
            Nothing here can fake a connection.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Last updated {timestampLabel(integration.updatedAt, "MMM d, HH:mm", "never")}
            </p>
            <Button onClick={handleSave} disabled={saving} className="min-h-[44px]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
              Save &amp; verify provider
            </Button>
          </div>
        </div>

        {/* Live diagnostics — evidence, not marketing */}
        <div className="space-y-3 rounded-xl border border-dashed border-border/70 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold">Live diagnostics</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Lists the models this key can actually see right now and makes one minimal live call per model —
                real latencies, real errors, nothing invented. Takes up to ~20 seconds.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => void runDiagnostics()}
              disabled={diagRunning || provider === "unset"}
              className="min-h-[44px] shrink-0"
            >
              {diagRunning ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Activity aria-hidden />}
              Run live test
            </Button>
          </div>
          {diagError ? <p className="text-xs font-medium text-destructive">{diagError}</p> : null}
          {diag ? (
            <div className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                Provider <span className="font-medium text-foreground">{diag.provider ?? "?"}</span>
                {" \u00b7 "}primary <span className="font-mono text-foreground">{diag.primaryModel ?? "?"}</span>
                {" \u00b7 "}{diag.elapsedMs} ms total
                {" \u00b7 "}{diag.configured && diag.keyResolved ? "key resolved" : "key NOT resolved"}
              </p>
              {diag.availableModels && diag.availableModels.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                    Models this key can use ({diag.availableModels.length}+ shown first)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {diag.availableModels.slice(0, 12).map((m) => (
                      <Badge key={m} variant="outline" className="font-mono text-[10px]">{m}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="space-y-1">
                {(diag.probes ?? []).map((p) => (
                  <div key={p.model} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-mono" title={p.model}>{p.model}</span>
                    {p.skipped ? (
                      <span className="shrink-0 text-muted-foreground">skipped ({p.error})</span>
                    ) : p.ok ? (
                      <span className="shrink-0 font-medium text-success">ok · {p.latencyMs} ms</span>
                    ) : (
                      <span className="max-w-[55%] shrink-0 truncate text-right font-medium text-destructive" title={p.error}>
                        fail · {p.latencyMs} ms
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {diag.message ? <p className="text-xs text-muted-foreground">{diag.message}</p> : null}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Teamwork Graph card (bonus category — probe + schema discovery) ──

function TeamworkCard({
  integration,
  onSave,
  saving,
}: {
  integration: IntegrationConfigDTO;
  onSave: (product: ProductKey, config: Record<string, string>) => void;
  saving: boolean;
}) {
  const [discovering, setDiscovering] = useState(false);
  const [discovery, setDiscovery] = useState<TwgDiscoverResponse | null>(null);

  const cachedAt = (() => {
    try {
      const parsed = JSON.parse(integration.config.discoveredSchema ?? "null") as { discoveredAt?: string } | null;
      return parsed?.discoveredAt ?? "";
    } catch {
      return "";
    }
  })();

  async function discover() {
    setDiscovering(true);
    try {
      const res = await api<TwgDiscoverResponse>("/api/teamwork/discover", { json: {} });
      setDiscovery(res);
      if (res.discovered) {
        toast.success(`Schema discovered: ${res.summary?.rootFieldNames.length ?? 0} root fields`);
      } else {
        toast.warning(res.error ?? "Schema discovery returned nothing — stays off, nothing fabricated");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Schema discovery failed.");
    } finally {
      setDiscovering(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Teamwork Graph
          <Badge variant="outline" className="text-[10px]">bonus</Badge>
        </CardTitle>
        <CardDescription>
          Atlassian Teamwork Graph enrichment for support cases (related goals, teams, work).
          Queries are built ONLY from the schema the live endpoint reports via GraphQL
          introspection — never guessed, never fabricated.
        </CardDescription>
        <CardAction>
          {integration.connected ? (
            <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
              Disconnected
            </Badge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => onSave("teamwork", {})} disabled={saving} className="min-h-[44px]">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
            Save &amp; verify connection
          </Button>
          <Button variant="outline" onClick={() => void discover()} disabled={discovering} className="min-h-[44px]">
            {discovering ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Network aria-hidden />}
            Discover graph schema
          </Button>
        </div>
        {cachedAt ? (
          <p className="text-xs text-muted-foreground">
            Discovered schema cached {timestampLabel(cachedAt, "MMM d, HH:mm", cachedAt)} — related-work queries are shaped from it (24h freshness).
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No discovered schema cached yet — related-work enrichment stays off until discovery succeeds (honest state).
          </p>
        )}
        {discovery && !discovery.discovered && discovery.error ? (
          <p className="rounded-md border border-warning/30 bg-warning/15 px-3 py-2 text-xs text-warning">
            Discovery failed: {discovery.error}
          </p>
        ) : null}
        {discovery?.discovered && discovery.summary ? (
          <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs font-semibold">Discovered schema ({discovery.summary.queryTypeName})</p>
            <div className="flex flex-wrap gap-1.5">
              {discovery.summary.rootFieldNames.map((name) => (
                <Badge key={name} variant="outline" className="font-mono text-[10px]">{name}</Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Introspected types: {discovery.summary.introspectedTypes.map((t) => `${t.name} (${t.fieldCount})`).join(", ") || "none"}
            </p>
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Last updated {timestampLabel(integration.updatedAt, "MMM d, HH:mm", "never")}
        </p>
      </CardContent>
    </Card>
  );
}

export function SettingsView({ navigate }: ViewProps) {
  // ── Settings (integrations + retention) ─────────────────────────
  const [settings, setSettings] = useState<SettingsDTO | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");
  const [savingProduct, setSavingProduct] = useState<string | null>(null);
  const [retentionDays, setRetentionDays] = useState("");
  const [savingRetention, setSavingRetention] = useState(false);

  // ── Audit log (kept at this level so state survives tab switches)
  const [auditItems, setAuditItems] = useState<AuditDTO[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [auditAction, setAuditAction] = useState("ALL");
  const [knownActions, setKnownActions] = useState<string[]>([]);

  // ── Demo data ───────────────────────────────────────────────────
  const [demoPending, setDemoPending] = useState<"seed" | "purge" | null>(null);

  const loadSettings = useCallback(async () => {
    setLoadState("loading");
    setLoadError("");
    try {
      const res = await api<SettingsDTO>("/api/settings");
      setSettings(res);
      setRetentionDays(String(res.dataRetentionDays));
      setLoadState("ready");
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Unexpected error while loading settings.");
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const saveIntegration = useCallback(async (product: ProductKey | "ai", config: Record<string, string>) => {
    setSavingProduct(product);
    try {
      const updated = await api<SettingsDTO>("/api/settings", { method: "PUT", json: { product, config } });
      setSettings(updated);
      const state = updated.integrations.find((i) => i.product === product)?.connected;
      if (state === true) {
        toast.success("Saved — connection verified by a live platform probe (honest state)");
      } else {
        toast.warning("Saved — connection NOT verified by the platform yet (honest state)");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save the configuration.");
    } finally {
      setSavingProduct(null);
    }
  }, []);

  const saveRetention = useCallback(async () => {
    const days = Number.parseInt(retentionDays, 10);
    if (!Number.isFinite(days) || days < 30 || days > 365) {
      toast.error("Data retention must be a whole number between 30 and 365 days.");
      return;
    }
    setSavingRetention(true);
    try {
      const updated = await api<SettingsDTO>("/api/settings", {
        method: "PUT",
        json: { product: "jira", config: {}, dataRetentionDays: days },
      });
      setSettings(updated);
      setRetentionDays(String(updated.dataRetentionDays));
      toast.success(`Data retention set to ${updated.dataRetentionDays} days`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update data retention.");
    } finally {
      setSavingRetention(false);
    }
  }, [retentionDays]);

  // ── Audit log plumbing ──────────────────────────────────────────
  const loadAudit = useCallback(async (page: number, action: string) => {
    setAuditLoading(true);
    setAuditError("");
    try {
      const res = await api<{ items: AuditDTO[]; total: number; page: number; pageSize: number }>(
        `/api/audit?page=${page}&pageSize=${AUDIT_PAGE_SIZE}&action=${encodeURIComponent(action)}`
      );
      setAuditItems(res.items);
      setAuditTotal(res.total);
      setAuditPage(res.page);
      setKnownActions((prev) => {
        const next = new Set(prev);
        for (const item of res.items) next.add(item.action);
        return Array.from(next);
      });
    } catch (err) {
      setAuditError(err instanceof ApiError ? err.message : "Could not load the audit log.");
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAudit(1, "ALL");
  }, [loadAudit]);

  const auditPageCount = Math.max(1, Math.ceil(auditTotal / AUDIT_PAGE_SIZE));

  const onAuditActionChange = useCallback(
    (value: string) => {
      setAuditAction(value);
      void loadAudit(1, value);
    },
    [loadAudit]
  );

  // ── Demo data actions ───────────────────────────────────────────
  const runSeed = useCallback(async () => {
    setDemoPending("seed");
    try {
      const res = await api<{ created: { key: string; id: string }[]; skipped: number }>("/api/demo", {
        json: { action: "seed" },
      });
      toast.success(`Seeded ${res.created.length} synthetic tickets`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not seed demo data.");
    } finally {
      setDemoPending(null);
    }
  }, []);

  const runPurge = useCallback(async () => {
    setDemoPending("purge");
    try {
      const res = await api<{ deleted: number }>("/api/demo", { json: { action: "purge" } });
      toast.success(`${res.deleted} synthetic records removed`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not remove demo data.");
    } finally {
      setDemoPending(null);
    }
  }, []);

  const aiIntegration = useMemo(
    () => settings?.integrations.find((i) => i.product === "ai") ?? null,
    [settings]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Integrations, AI engine, retention and the audit trail."
      />

      {loadState === "loading" ? (
        <SkeletonList rows={4} />
      ) : loadState === "error" || !settings ? (
        <StatePanel
          state="error"
          title="Could not load settings"
          description={loadError || "An unexpected error occurred."}
          action={{ label: "Retry", onClick: () => void loadSettings() }}
        />
      ) : (
        <Tabs defaultValue="integrations" className="space-y-4">
          <TabsList className="flex flex-wrap">
            <TabsTrigger value="integrations" className="min-h-[44px]">
              Integrations
            </TabsTrigger>
            <TabsTrigger value="ai" className="min-h-[44px]">
              AI engine
            </TabsTrigger>
            <TabsTrigger value="audit" className="min-h-[44px]">
              Audit log
            </TabsTrigger>
            <TabsTrigger value="demo" className="min-h-[44px]">
              Demo data
            </TabsTrigger>
          </TabsList>

          {/* ── Integrations ──────────────────────────────────────── */}
          <TabsContent value="integrations" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Configure your integrations below. A connection flips to Connected only after the platform verifies it —
              nothing here can fake a connection.
            </p>
            {PRODUCTS.map((product) => {
              const integration =
                settings.integrations.find((i) => i.product === product) ?? {
                  product,
                  connected: false,
                  config: {},
                  updatedAt: "",
                };
              return (
                <IntegrationCard
                  key={`${product}-${integration.updatedAt}`}
                  integration={integration}
                  onSave={(p, config) => void saveIntegration(p, config)}
                  saving={savingProduct === product}
                />
              );
            })}
            {(() => {
              const twg = settings.integrations.find((i) => i.product === "teamwork") ?? {
                product: "teamwork",
                connected: false,
                config: {},
                updatedAt: "",
              };
              return (
                <TeamworkCard
                  key={`teamwork-${twg.updatedAt}`}
                  integration={twg}
                  onSave={(p, config) => void saveIntegration(p, config)}
                  saving={savingProduct === "teamwork"}
                />
              );
            })()}
          </TabsContent>

          {/* ── AI engine ─────────────────────────────────────────── */}
          <TabsContent value="ai" className="space-y-4">
            {(() => {
              const ai = aiIntegration ?? {
                product: "ai",
                connected: false,
                config: { provider: "unset" },
                updatedAt: "",
              };
              return (
                <AiEngineCard
                  key={`ai-${ai.updatedAt}`}
                  integration={ai}
                  onSave={(p, config) => void saveIntegration(p, config)}
                  saving={savingProduct === "ai"}
                />
              );
            })()}

            <TrustHonestyCard />

            <Card>
              <CardHeader>
                <CardTitle>Data retention</CardTitle>
                <CardDescription>
                  How long workspace and audit records are kept before cleanup.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="retention-days">Data retention (days)</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      id="retention-days"
                      type="number"
                      min={30}
                      max={365}
                      step={1}
                      value={retentionDays}
                      onChange={(e) => setRetentionDays(e.target.value)}
                      className="min-h-[44px] w-32"
                    />
                    <Button
                      onClick={() => void saveRetention()}
                      disabled={savingRetention || loadState !== "ready"}
                      className="min-h-[44px]"
                    >
                      {savingRetention ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                      Save
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Minimum 30 days (audit continuity), maximum 365.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Audit log ─────────────────────────────────────────── */}
          <TabsContent value="audit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Audit trail</CardTitle>
                <CardDescription>
                  Every user, AI and system action with outcome and correlation id.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={auditAction} onValueChange={onAuditActionChange}>
                    <SelectTrigger className="min-h-[44px] w-[240px]" aria-label="Filter audit log by action">
                      <SelectValue placeholder="All actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All actions</SelectItem>
                      {Array.from(knownActions)
                        .sort()
                        .map((action) => (
                          <SelectItem key={action} value={action}>
                            {action}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {auditTotal} event{auditTotal === 1 ? "" : "s"}
                  </p>
                </div>

                {auditLoading ? (
                  <SkeletonList rows={5} />
                ) : auditError ? (
                  <StatePanel
                    state="error"
                    compact
                    title="Could not load the audit log"
                    description={auditError}
                    action={{
                      label: "Retry",
                      onClick: () => void loadAudit(auditPage, auditAction),
                    }}
                  />
                ) : auditItems.length === 0 ? (
                  <StatePanel
                    state="empty"
                    compact
                    title="No audit events"
                    description="Actions will appear here as they happen in the workspace."
                  />
                ) : (
                  <ScrollArea className="max-h-96 overflow-y-auto rounded-md border">
                    <div className="space-y-2 p-3">
                      {auditItems.map((item) => (
                        <AuditRow key={item.id} item={item} />
                      ))}
                    </div>
                  </ScrollArea>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Page {auditPage} of {auditPageCount}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[44px]"
                      disabled={auditLoading || auditPage <= 1}
                      onClick={() => void loadAudit(auditPage - 1, auditAction)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[44px]"
                      disabled={auditLoading || auditPage >= auditPageCount}
                      onClick={() => void loadAudit(auditPage + 1, auditAction)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Demo data ─────────────────────────────────────────── */}
          <TabsContent value="demo" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Demo data</CardTitle>
                <CardDescription>Synthetic tickets for exploring the full pipeline safely.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Demo tickets are clearly labeled SYNTHETIC everywhere. They exist so the full pipeline can be
                  explored without real customer data. Purging removes ONLY synthetic records — user-created cases
                  are never touched.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={() => void runSeed()} disabled={demoPending !== null} className="min-h-[44px]">
                    {demoPending === "seed" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Database className="h-4 w-4" aria-hidden />
                    )}
                    Load 5 synthetic demo tickets
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        disabled={demoPending !== null}
                        className="min-h-[44px] border-danger/40 text-danger hover:bg-danger/10 hover:text-danger"
                      >
                        {demoPending === "purge" ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden />
                        )}
                        Remove demo data
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove demo data?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Only SYNTHETIC_SEED-labeled records are deleted. User-created cases are never touched.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={demoPending === "purge"}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void runPurge()} disabled={demoPending === "purge"}>
                          {demoPending === "purge" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                          Remove synthetic records
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
