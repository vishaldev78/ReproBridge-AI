// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Forge KVS wrapper (@forge/kvs, v2 API)
//
// Low-level persistence over the app storage API. Every key is
// namespaced by installationId so two Atlassian sites sharing one
// app installation CANNOT read each other's data (tenant isolation
// invariant, SYSTEM_DESIGN §9).
//
// Collection layout:
//   rb:{installationId}:{model}          -> JSON array of rows
//
// Secrets (BYO LLM keys, set via `forge variables set`) come from the
// same package — never stored in KVS values, never returned to the
// UI, never logged.
//
// Known limits (VERIFY V4 in docs/VERIFICATION_REGISTER.md):
//   - per-value cap (~512KB). We guard: a collection whose JSON
//     exceeds MAX_COLLECTION_BYTES throws with a clear message.
//   - audit events are trimmed to AUDIT_MAX_ROWS (oldest dropped).
// ═══════════════════════════════════════════════════════════════

import { kvs } from "@forge/kvs";

export const AUDIT_MAX_ROWS = 400;
export const MAX_COLLECTION_BYTES = 480 * 1024; // stay under the documented per-key cap

export function tenantPrefix(installationId: string): string {
  return `rb:${installationId}`;
}

export function collectionKey(installationId: string, model: string): string {
  return `${tenantPrefix(installationId)}:${model}`;
}

export async function kvsGet<T>(key: string): Promise<T | null> {
  const raw = await kvs.get<T>(key);
  if (raw === undefined || raw === null) return null;
  return raw;
}

export async function kvsSet(key: string, value: unknown): Promise<void> {
  const bytes = JSON.stringify(value ?? null).length;
  if (bytes > MAX_COLLECTION_BYTES) {
    throw new Error(
      `KVS_VALUE_TOO_LARGE: persisted payload for "${key}" is ${bytes} bytes (limit ${MAX_COLLECTION_BYTES}). ` +
        `Archive or delete old records — see docs/VERIFICATION_REGISTER.md (V4).`
    );
  }
  await kvs.set(key, value);
}

export async function kvsDelete(key: string): Promise<void> {
  await kvs.delete(key);
}

// Secret storage for BYO LLM keys. Checks Forge secrets first, then
// runtime env vars (also supported by `forge variables set`).
export async function readSecret(name: string): Promise<string | undefined> {
  const fromSecretStore = await kvs.getSecret<string>(name);
  if (typeof fromSecretStore === "string" && fromSecretStore.trim()) return fromSecretStore;
  const fromEnv = process.env[name];
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv;
  return undefined;
}
