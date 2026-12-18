// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — AI provider verification (Forge edition)
//
// Settings uses this probe to flip ai.connected to true ONLY when a
// provider is actually usable: provider configured AND the BYO key
// resolvable from the pasted UI key, Forge secrets or runtime env. No
// LLM API call is made here (no token spend); the real proof happens
// on the next AI pipeline run, where failures degrade to honest
// PARTIAL states.
// ═══════════════════════════════════════════════════════════════

import {
  getProviderConfig,
  getStoredProviderKey,
  LlmError,
  type ByoProvider,
} from "../common/llm";
import { readSecret } from "../storage/kvs";

export interface CredentialsProbe {
  ok: boolean;
  provider?: string;
  error?: string;
}

export async function resolveCredentialsProbe(): Promise<CredentialsProbe> {
  try {
    const cfg = await getProviderConfig();
    if (cfg.provider === "unset") {
      return { ok: false, error: "no provider configured (unset)" };
    }
    // Fully honest probe: a provider selection without a resolvable
    // BYO key must NOT report connected. Secrets are app-scoped, so
    // this check needs no tenant binding (verified against @forge/kvs).
    const secretName =
      cfg.provider === "byo-anthropic"
        ? "ANTHROPIC_API_KEY"
        : cfg.provider === "byo-gemini"
          ? "GEMINI_API_KEY"
          : "OPENAI_API_KEY";
    const storedKey = await getStoredProviderKey(cfg.provider as ByoProvider);
    const key = storedKey ?? (await readSecret(secretName));
    if (!key || !key.trim()) {
      return {
        ok: false,
        error: `provider=${cfg.provider} but no API key was found — paste one in Settings → AI engine (step 2), or run: forge variables set ${secretName}=<key>`,
      };
    }
    return { ok: true, provider: cfg.provider };
  } catch (err) {
    return { ok: false, error: err instanceof LlmError ? err.message : "probe failed" };
  }
}
