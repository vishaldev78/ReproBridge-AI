// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Deterministic duplicate similarity scoring
//
// NO LLM here. The score is a transparent weighted composition of
// five signals and is ONLY a ranking/display signal — never proof
// that two cases are duplicates. A human confirms duplicates.
//
//   score = 0.35·tokenJaccard + 0.25·errorSignature
//         + 0.15·envOverlap     + 0.15·versionDistance
//         + 0.10·componentMatch
// ═══════════════════════════════════════════════════════════════

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "if", "then", "of", "to", "in", "on", "for", "with",
  "is", "are", "was", "were", "be", "been", "being", "it", "its", "this", "that", "these",
  "those", "i", "we", "you", "they", "he", "she", "my", "our", "your", "their", "not", "no",
  "when", "after", "before", "from", "at", "by", "as", "so", "do", "does", "did", "have",
  "has", "had", "will", "would", "can", "could", "should", "just", "very", "also", "get",
  "got", "any", "all", "am", "me", "us",
]);

export interface CaseFacts {
  title: string;
  problemSummary: string;
  errorSignatures: string[];
  environment: Record<string, string>;
  productVersion: string;
  product: string;
}

export interface ScoreSignals {
  tokenJaccard: number;
  errorSignature: number;
  envOverlap: number;
  versionDistance: number;
  componentMatch: number;
}

const tokenize = (text: string): Set<string> => {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().split(/[^a-z0-9._-]+/)) {
    const t = raw.trim();
    if (t.length >= 3 && !STOPWORDS.has(t)) out.add(t);
  }
  return out;
};

const jaccard = (a: Set<string>, b: Set<string>): number => {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
};

// Loose containment for error signatures: normalize spaces/lowercase,
// score 1 when any pair has significant overlap
const errorSignatureScore = (a: string[], b: string[]): number => {
  if (a.length === 0 || b.length === 0) return 0;
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  let best = 0;
  for (const sa of a) {
    const na = norm(sa);
    if (na.length < 6) continue;
    for (const sb of b) {
      const nb = norm(sb);
      if (nb.length < 6) continue;
      let s = 0;
      if (na === nb) s = 1;
      else if (na.includes(nb) || nb.includes(na)) s = 0.9;
      else {
        const jac = jaccard(tokenize(na), tokenize(nb));
        s = jac > 0.5 ? jac : 0;
      }
      if (s > best) best = s;
    }
  }
  return best;
};

const envOverlapScore = (a: Record<string, string>, b: Record<string, string>): number => {
  const keys = ["browser", "os", "version"];
  let hits = 0;
  let considered = 0;
  for (const k of keys) {
    const va = (a[k] ?? "").toLowerCase().trim();
    const vb = (b[k] ?? "").toLowerCase().trim();
    if (!va || !vb || va === "unknown" || vb === "unknown") continue;
    considered += 1;
    if (va === vb) hits += 1;
  }
  return considered === 0 ? 0 : hits / considered;
};

const versionDistanceScore = (a: string, b: string): number => {
  const pa = (a ?? "").split(".").map((n) => parseInt(n, 10)).filter((n) => !isNaN(n));
  const pb = (b ?? "").split(".").map((n) => parseInt(n, 10)).filter((n) => !isNaN(n));
  if (pa.length === 0 || pb.length === 0) return 0;
  const len = Math.max(pa.length, pb.length);
  let diff = 0;
  for (let i = 0; i < len; i++) {
    diff += Math.abs((pa[i] ?? 0) - (pb[i] ?? 0)) / Math.pow(100, i);
  }
  // same version => 1; adjacent minor => ~0.8; far apart => →0
  return Math.max(0, 1 - diff);
};

const componentMatchScore = (a: CaseFacts, b: CaseFacts): number => {
  const ta = (a.product ?? "").toLowerCase().trim();
  const tb = (b.product ?? "").toLowerCase().trim();
  if (!ta || !tb) return 0.5; // unknown on either side — neutral, not evidence
  return ta === tb ? 1 : 0;
};

export function scoreSimilarity(a: CaseFacts, b: CaseFacts): { score: number; signals: ScoreSignals } {
  const tokensA = tokenize(`${a.title} ${a.problemSummary}`);
  const tokensB = tokenize(`${b.title} ${b.problemSummary}`);
  const signals: ScoreSignals = {
    tokenJaccard: jaccard(tokensA, tokensB),
    errorSignature: errorSignatureScore(a.errorSignatures, b.errorSignatures),
    envOverlap: envOverlapScore(a.environment, b.environment),
    versionDistance: versionDistanceScore(a.productVersion, b.productVersion),
    componentMatch: componentMatchScore(a, b),
  };
  const score =
    0.35 * signals.tokenJaccard +
    0.25 * signals.errorSignature +
    0.15 * signals.envOverlap +
    0.15 * signals.versionDistance +
    0.1 * signals.componentMatch;
  return { score: Math.round(score * 1000) / 1000, signals };
}

export const DUPLICATE_SCAN_MIN_SCORE = 0.2;
