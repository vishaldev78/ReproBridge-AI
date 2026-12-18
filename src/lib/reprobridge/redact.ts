// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — PII / secret redaction (deterministic, cataloged)
//
// Runs on the fixed pipeline order: fetch → normalize → REDACT → AI
// → validate → store. The AI never sees unredacted customer text.
//
// Catalog (evaluated in this fixed order):
//   1. AUTHORIZATION   Authorization: / Bearer / Basic headers
//   2. API_KEY         sk-…, AKIA…, ghp_…, gho_…, xox[baprs]-…
//   3. JWT             eyJ… three-segment tokens
//   4. URL_CREDENTIALS https://user:pass@host
//   5. EMAIL
//   6. PHONE           intl/US-style numbers (kept conservative)
//   7. CREDIT_CARD     13–19 digit groups passing Luhn check
//
// Request IDs / trace IDs (req_…, trace-…, UUIDs) are intentionally
// preserved — they are diagnostic facts, not secrets.
// ═══════════════════════════════════════════════════════════════

export interface RedactionFinding {
  type: string;
  count: number;
}

export interface RedactionResult {
  text: string;
  findings: RedactionFinding[];
  total: number;
}

interface Rule {
  type: string;
  regex: RegExp;
  extraCheck?: (match: string) => boolean;
}

const LUHN = (digits: string): boolean => {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
};

const RULES: Rule[] = [
  {
    type: "AUTHORIZATION",
    // "Authorization: Bearer xyz", "Bearer xyz", "Basic xyz…"
    regex: /((?:authorization|auth)\s*[:=]\s*[^\s,;]{6,}|bearer\s+[A-Za-z0-9\-._~+/=]{8,}|basic\s+[A-Za-z0-9+/=]{8,})/gi,
  },
  {
    type: "API_KEY",
    regex: /\b(sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36,}|gho_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
  },
  {
    type: "JWT",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g,
  },
  {
    type: "URL_CREDENTIALS",
    regex: /\b(https?:\/\/)[^\s/@:$]+:[^\s/@]+@[^\s/]+/gi,
  },
  {
    type: "EMAIL",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: "PHONE",
    // Conservative: +CC and national formats with separators; avoids dates/times
    regex: /(\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4})|(\b\d{3}-\d{3}-\d{4}\b)/g,
    extraCheck: (m) => {
      const digits = m.replace(/\D/g, "");
      // Dates like 2024-06-01 or timestamps 12:30:00 won't match this shape;
      // reject obvious years-only sequences
      return digits.length >= 10 && digits.length <= 15;
    },
  },
  {
    type: "CREDIT_CARD",
    regex: /\b(?:\d[ -]?){13,19}\b/g,
    extraCheck: (m) => {
      const digits = m.replace(/\D/g, "");
      return digits.length >= 13 && digits.length <= 19 && LUHN(digits);
    },
  },
];

export function redactText(input: string): RedactionResult {
  let text = input;
  const findings: RedactionFinding[] = [];
  let total = 0;

  for (const rule of RULES) {
    const matches = text.match(rule.regex) ?? [];
    const unique = new Set(matches.filter((m) => (rule.extraCheck ? rule.extraCheck(m) : true)));
    let count = 0;
    for (const m of unique) {
      const parts = text.split(m);
      count += parts.length - 1;
      text = parts.join(`[REDACTED:${rule.type}]`);
    }
    if (count > 0) {
      findings.push({ type: rule.type, count });
      total += count;
    }
  }

  return { text, findings, total };
}

export function normalizeTicketText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
