// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — live AI provider diagnostics (evidence-first)
//
// One resolver route ("ai.diagnose"), fully budget-guarded inside
// Forge's 25s invocation limit:
//   1. credential resolution (no network) — honest config state
//   2. live model list — which models does THIS key see right now?
//   3. minimal generateContent probes: primary + up to two discovered
//      flash candidates, each with latency and the REAL error string
//
// The full result is console-logged so production logs always carry
// the evidence, and returned to the Settings UI for honest display.
// Nothing here can fake a working provider.
// ═══════════════════════════════════════════════════════════════

import {
  listGeminiModelNames,
  probeModel,
  resolveCredentials,
  type ByoProvider,
} from "../common/llm";

export interface DiagnoseResult {
  configured: boolean;
  provider?: ByoProvider;
  primaryModel?: string;
  keyResolved?: boolean;
  availableModels?: string[];
  probes?: { model: string; ok: boolean; latencyMs: number; error?: string; skipped?: boolean }[];
  elapsedMs: number;
  message?: string;
}

const DIAGNOSE_BUDGET_MS = 20_000; // Forge kills at 25s — leave room for the envelope
const PROBE_CAP_MS = 8_000;

export async function diagnoseAi(): Promise<DiagnoseResult> {
  const started = Date.now();
  const remaining = () => DIAGNOSE_BUDGET_MS - (Date.now() - started);

  // 1) credentials (no network)
  let provider: ByoProvider;
  let key: string;
  let primaryModel: string;
  try {
    const creds = await resolveCredentials();
    provider = creds.provider;
    key = creds.key;
    primaryModel = creds.model;
  } catch (err) {
    const out: DiagnoseResult = {
      configured: false,
      elapsedMs: Date.now() - started,
      message: err instanceof Error ? err.message : "Provider is not configured.",
    };
    console.log(`[reprobridge] ai.diagnose ${JSON.stringify(out)}`);
    return out;
  }

  const out: DiagnoseResult = {
    configured: true,
    provider,
    primaryModel,
    keyResolved: true,
    availableModels: [],
    probes: [],
    elapsedMs: 0,
  };

  // 2) live model list (Gemini only — the one provider with a cheap
  //    list endpoint; Anthropic/OpenAI models are caller-pinned)
  if (provider === "byo-gemini" && remaining() > 7_000) {
    try {
      out.availableModels = (await listGeminiModelNames(key)).slice(0, 25);
    } catch (err) {
      out.availableModels = [];
      out.message = `Model list unavailable: ${err instanceof Error ? err.message : "unknown"}`;
    }
  }

  // 3) minimal live probes — primary first, then discovered flash candidates
  const runProbe = async (model: string): Promise<void> => {
    if (remaining() < 9_000) {
      out.probes!.push({
        model,
        ok: false,
        latencyMs: 0,
        error: "skipped — invocation budget exhausted",
        skipped: true,
      });
      return;
    }
    out.probes!.push(await probeModel(provider, key, model, Math.min(PROBE_CAP_MS, remaining() - 1_000)));
  };

  await runProbe(primaryModel);
  if (provider === "byo-gemini") {
    const flashCandidates = (out.availableModels ?? [])
      .filter(
        (n) =>
          /flash/i.test(n) &&
          !/thinking|image|tts|embedding|audio|live|native|robotics|computer|vision/i.test(n) &&
          n !== primaryModel
      )
      .slice(0, 2);
    for (const m of flashCandidates) await runProbe(m);
  }

  out.elapsedMs = Date.now() - started;
  console.log(`[reprobridge] ai.diagnose ${JSON.stringify(out)}`);
  return out;
}
