// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Prisma-shaped storage adapter over Forge KVS
//
// The service layer was written against the Prisma client API in
// the local preview harness. This adapter implements the EXACT
// subset of that API surface the services use, backed by the
// Forge app storage (KVS), so services port with a single import
// change and behave identically:
//
//   Supported per model: findMany({where, select, include, orderBy,
//   skip, take}), findUnique({where}), findFirst, create({data}),
//   update({where, data}), upsert({where, update, create}),
//   delete({where}), deleteMany({where}), count({where}),
//   and $transaction(fn) (sequential execution — documented).
//
//   Where engine: scalar equality, {not}, {in}, {isNull}, null,
//   {contains}, {gte|lte|gt|lt} (Date fields), relation
//   {some: subWhere} / {none: subWhere}.
//
//   Include/select: recursive relation resolution, nested orderBy/
//   take, and _count.{relation}.
//
// Not implemented (never used by services): aggregate, groupBy,
// createMany, updateMany, raw SQL, cursor pagination. Any attempt
// throws at runtime instead of silently misbehaving.
//
// Scaling notes (V4 in docs/VERIFICATION_REGISTER.md): each model
// is one KVS collection; audit events are trimmed to AUDIT_MAX_ROWS.
// ═══════════════════════════════════════════════════════════════

import {
  AUDIT_MAX_ROWS,
  collectionKey,
  kvsGet,
  kvsSet,
} from "./kvs";
import {
  MODEL_DEFAULTS,
  MODEL_NAMES,
  MODEL_RELATIONS,
  MODEL_UNIQUE_KEYS,
  type AuditEvent,
  type CaseAnalysis,
  type DuplicateCandidate,
  type EngineeringLink,
  type EvidenceReference,
  type IntegrationConfig,
  type KitRevision,
  type ModelName,
  type PullRequestLink,
  type ReproductionKit,
  type ResolutionRecord,
  type SupportCase,
  type AssistantMessage,
} from "./schema";

type RowMap = {
  supportCase: SupportCase;
  caseAnalysis: CaseAnalysis;
  evidenceReference: EvidenceReference;
  reproductionKit: ReproductionKit;
  kitRevision: KitRevision;
  duplicateCandidate: DuplicateCandidate;
  engineeringLink: EngineeringLink;
  pullRequestLink: PullRequestLink;
  resolutionRecord: ResolutionRecord;
  auditEvent: AuditEvent;
  integrationConfig: IntegrationConfig;
  assistantMessage: AssistantMessage;
};

type AnyRow = RowMap[ModelName];

type WhereInput = Record<string, unknown>;

interface RelationOptions {
  where?: WhereInput;
  orderBy?: Record<string, "asc" | "desc">;
  skip?: number;
  take?: number;
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
}

interface FindOptions {
  where?: WhereInput;
  select?: Record<string, unknown>;
  include?: Record<string, unknown>;
  orderBy?: Record<string, "asc" | "desc">;
  skip?: number;
  take?: number;
}

type WriteOptions = { include?: Record<string, unknown>; select?: Record<string, unknown> };

type DbModel<M extends ModelName> = {
  findMany(opts?: FindOptions): Promise<RowMap[M][]>;
  findUnique(opts: { where: Record<string, unknown>; include?: Record<string, unknown>; select?: Record<string, unknown> }): Promise<RowMap[M] | null>;
  findFirst(opts?: FindOptions): Promise<RowMap[M] | null>;
  create(opts: { data: Record<string, unknown> } & WriteOptions): Promise<RowMap[M]>;
  update(opts: { where: Record<string, unknown>; data: Record<string, unknown> } & WriteOptions): Promise<RowMap[M]>;
  upsert(opts: {
    where: Record<string, unknown>;
    update: Record<string, unknown>;
    create: Record<string, unknown>;
  }): Promise<RowMap[M]>;
  delete(opts: { where: Record<string, unknown> }): Promise<RowMap[M]>;
  deleteMany(opts?: { where?: WhereInput }): Promise<{ count: number }>;
  count(opts?: { where?: WhereInput }): Promise<number>;
};

export interface DbClient {
  supportCase: DbModel<"supportCase">;
  caseAnalysis: DbModel<"caseAnalysis">;
  evidenceReference: DbModel<"evidenceReference">;
  reproductionKit: DbModel<"reproductionKit">;
  kitRevision: DbModel<"kitRevision">;
  duplicateCandidate: DbModel<"duplicateCandidate">;
  engineeringLink: DbModel<"engineeringLink">;
  pullRequestLink: DbModel<"pullRequestLink">;
  resolutionRecord: DbModel<"resolutionRecord">;
  auditEvent: DbModel<"auditEvent">;
  integrationConfig: DbModel<"integrationConfig">;
  assistantMessage: DbModel<"assistantMessage">;
  $transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
}

// ── Runtime context (set once per resolver invocation) ──────────

let installationId = "";

/** Must be called at the start of every resolver route. */
export function bindStorage(installation: string): void {
  installationId = installation;
}

function requireInstallation(): string {
  if (!installationId) {
    throw new Error("STORAGE_NOT_BOUND: bindStorage(installationId) must run before any db call.");
  }
  return installationId;
}

// ── Row (de)serialization — Date fields as Date objects ─────────

function isDateField(key: string): boolean {
  return key.endsWith("At");
}

// Prisma @default emulation (MODEL_DEFAULTS in schema.ts): applied on load
// so legacy rows written before a default existed behave like Prisma rows,
// and on create so services that omit a defaulted field get the same value
// Prisma would have stored.
function applyDefaults(model: ModelName, row: Record<string, unknown>): void {
  const defs = MODEL_DEFAULTS[model];
  if (!defs) return;
  for (const [k, v] of Object.entries(defs)) {
    if (row[k] === undefined) row[k] = v;
  }
}

function materialize(model: ModelName, row: Record<string, unknown>): Record<string, unknown> {
  applyDefaults(model, row);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = isDateField(k) && typeof v === "string" ? new Date(v) : v;
  }
  return out;
}

function serialize(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) out[k] = v.toISOString();
    else if (v === undefined) continue; // Prisma `undefined` = "leave unchanged"
    else out[k] = v;
  }
  return out;
}

function newId(): string {
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

// ── Collection IO ───────────────────────────────────────────────

async function loadCollection(model: ModelName): Promise<Record<string, unknown>[]> {
  const rows = await kvsGet<Record<string, unknown>[]>(collectionKey(requireInstallation(), model));
  return (rows ?? []).map((r) => materialize(model, r));
}

async function saveCollection(model: ModelName, rows: Record<string, unknown>[]): Promise<void> {
  const payload = rows.map(serialize);
  // Audit events grow without bound — trim to the newest N.
  if (model === "auditEvent" && payload.length > AUDIT_MAX_ROWS) {
    payload.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    payload.splice(0, payload.length - AUDIT_MAX_ROWS);
  }
  await kvsSet(collectionKey(requireInstallation(), model), payload);
}

function assertSupported(model: ModelName): void {
  if (!MODEL_NAMES.includes(model)) throw new Error(`UNKNOWN_MODEL: ${model}`);
}

// ── Where engine ────────────────────────────────────────────────

function compareScalar(fieldValue: unknown, op: Record<string, unknown>): boolean {
  for (const [opKey, opVal] of Object.entries(op)) {
    switch (opKey) {
      case "not": {
        if (opVal !== null && typeof opVal === "object" && !Array.isArray(opVal) && !(opVal instanceof Date)) {
          if (!compareScalar(fieldValue, opVal as Record<string, unknown>)) return false;
        } else if (!matchesEquality(fieldValue, opVal, true)) return false;
        break;
      }
      case "in": {
        const list = opVal as unknown[];
        const hit = list.some((item) => matchesEquality(fieldValue, item, false));
        if (!hit) return false;
        break;
      }
      case "contains": {
        if (typeof fieldValue !== "string" || !fieldValue.includes(String(opVal))) return false;
        break;
      }
      case "startsWith": {
        if (typeof fieldValue !== "string" || !fieldValue.startsWith(String(opVal))) return false;
        break;
      }
      case "equals": {
        if (!matchesEquality(fieldValue, opVal, false)) return false;
        break;
      }
      case "gte":
      case "gt":
      case "lte":
      case "lt": {
        if (!compareOrder(fieldValue, opVal, opKey)) return false;
        break;
      }
      case "isNull": {
        const isNull = fieldValue === null || fieldValue === undefined;
        if (opVal !== isNull) return false;
        break;
      }
      default:
        throw new Error(`UNSUPPORTED_WHERE_OPERATOR: ${opKey}`);
    }
  }
  return true;
}

function matchesEquality(fieldValue: unknown, expected: unknown, negate: boolean): boolean {
  let equal: boolean;
  if (fieldValue instanceof Date || expected instanceof Date) {
    equal = asTime(fieldValue) === asTime(expected);
  } else {
    equal = fieldValue === expected;
  }
  return negate ? !equal : equal;
}

function asTime(value: unknown): number {
  const t = value instanceof Date ? value.getTime() : new Date(String(value)).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function compareOrder(fieldValue: unknown, expected: unknown, op: string): boolean {
  let a: number | string;
  let b: number | string;
  if (fieldValue instanceof Date || expected instanceof Date) {
    a = asTime(fieldValue);
    b = asTime(expected);
  } else if (typeof fieldValue === "number" && typeof expected === "number") {
    a = fieldValue;
    b = expected;
  } else {
    a = String(fieldValue ?? "");
    b = String(expected ?? "");
  }
  switch (op) {
    case "gte": return a >= b;
    case "gt": return a > b;
    case "lte": return a <= b;
    case "lt": return a < b;
    default: return false;
  }
}

function matchesWhere(row: Record<string, unknown>, where: WhereInput | undefined, model: ModelName): boolean {
  if (!where) return true;
  for (const [key, condition] of Object.entries(where)) {
    const relations = MODEL_RELATIONS[model] as Record<string, { model: ModelName; kind: string; fk: string }>;
    const relation = relations[key];

    if (relation) {
      // Only relation-count style filters are used by services:
      //   { some: {} } / { some: { subWhere } } / { none: { subWhere } }
      const sub = (condition ?? {}) as { some?: WhereInput; none?: WhereInput };
      if (sub.some !== undefined || sub.none !== undefined) {
        return matchesRelationFilter(row, model, key, sub);
      }
      throw new Error(`UNSUPPORTED_RELATION_FILTER: ${model}.${key}`);
    }

    if (condition === null) {
      if (row[key] !== null && row[key] !== undefined) return false;
      continue;
    }
    if (condition !== null && typeof condition === "object" && !Array.isArray(condition) && !(condition instanceof Date)) {
      if (!compareScalar(row[key], condition as Record<string, unknown>)) return false;
      continue;
    }
    if (!matchesEquality(row[key], condition, false)) return false;
  }
  return true;
}

function matchesRelationFilter(
  row: Record<string, unknown>,
  model: ModelName,
  relationKey: string,
  sub: { some?: WhereInput; none?: WhereInput }
): boolean {
  const relation = (MODEL_RELATIONS[model] as Record<string, { model: ModelName; kind: string; fk: string }>)[relationKey];
  // Synchronous sibling lookup: relation rows are loaded from the same
  // snapshot set via loadCollection — but to keep matching synchronous we
  // accept preloaded related rows cached per invocation.
  const related = (SYNC_RELATED_ROWS[relation.model] ?? []).filter(
    (r) => r[relation.fk] === row.id
  );
  if (sub.some !== undefined) {
    return related.some((r) => matchesWhere(r, sub.some, relation.model));
  }
  if (sub.none !== undefined) {
    return related.every((r) => !matchesWhere(r, sub.none, relation.model));
  }
  return false;
}

// Synchronous relation cache filled before any where-matching that
// could use relation filters (populated by `preloadRelations`).
const SYNC_RELATED_ROWS: Record<string, Record<string, unknown>[]> = {};

async function preloadRelations(models: ModelName[]): Promise<void> {
  const unique = [...new Set(models)];
  await Promise.all(unique.map(async (m) => {
    SYNC_RELATED_ROWS[m] = await loadCollection(m);
  }));
}

// ── orderBy / take / skip ───────────────────────────────────────

function applyOrderAndRange(
  rows: Record<string, unknown>[],
  opts: FindOptions | undefined
): Record<string, unknown>[] {
  let out = [...rows];
  const orderBy = opts?.orderBy;
  if (orderBy) {
    const entries = Object.entries(orderBy);
    out.sort((a, b) => {
      for (const [field, dir] of entries) {
        const av = a[field];
        const bv = b[field];
        let cmp: number;
        if (av instanceof Date || bv instanceof Date) cmp = asTime(av) - asTime(bv);
        else if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
        else cmp = String(av ?? "").localeCompare(String(bv ?? ""));
        if (cmp !== 0) return dir === "desc" ? -cmp : cmp;
      }
      return 0;
    });
  }
  if (opts?.skip) out = out.slice(opts.skip);
  if (opts?.take !== undefined) out = out.slice(0, Math.max(0, opts.take));
  return out;
}

// ── include / select resolution ─────────────────────────────────

function resolveRelationOptions(
  model: ModelName,
  relationKey: string,
  relatedRows: Record<string, unknown>[],
  opts: RelationOptions | true | undefined
): Promise<Record<string, unknown>[]> {
  const relation = (MODEL_RELATIONS[model] as Record<string, { model: ModelName; kind: string; fk: string }>)[relationKey];
  let rows = relatedRows;
  if (opts !== true && opts !== undefined) {
    if (opts.where) rows = rows.filter((r) => matchesWhere(r, opts.where, relation.model));
    rows = applyOrderAndRange(rows, opts as FindOptions);
  }
  return Promise.all(
    rows.map((r) => hydrateRow(relation.model, r, opts !== true ? opts : undefined))
  );
}

async function hydrateRow(
  model: ModelName,
  row: Record<string, unknown>,
  opts: FindOptions | undefined
): Promise<Record<string, unknown>> {
  const shape = opts?.select ?? opts?.include;
  if (!shape || typeof shape !== "object") return { ...row };

  const out: Record<string, unknown> = { ...row };
  const relations = MODEL_RELATIONS[model] as Record<string, { model: ModelName; kind: string; fk: string }>;

  for (const [key, spec] of Object.entries(shape as Record<string, unknown>)) {
    if (key === "_count") {
      const countSpec = (spec ?? {}) as { select?: Record<string, unknown> };
      const counts: Record<string, number> = {};
      for (const relName of Object.keys(countSpec.select ?? {})) {
        const relation = relations[relName];
        if (!relation) throw new Error(`UNKNOWN_RELATION_COUNT: ${model}.${relName}`);
        const related = (SYNC_RELATED_ROWS[relation.model] ?? []).filter(
          (r) => r[relation.fk] === row.id
        );
        counts[relName] = related.length;
      }
      out._count = counts;
      continue;
    }

    if (spec !== true && (spec === undefined || spec === null || typeof spec !== "object")) continue;
    if (!spec) { delete out[key]; continue; }

    const relation = relations[key];
    if (!relation) continue; // selected plain scalar — already present

    const relatedRaw = (SYNC_RELATED_ROWS[relation.model] ?? []).filter(
      (r) => r[relation.fk] === row.id
    );

    if (relation.kind === "one") {
      const first = relatedRaw[0];
      out[key] = first
        ? await hydrateRow(relation.model, first, spec === true ? undefined : (spec as RelationOptions))
        : null;
    } else {
      out[key] = await resolveRelationOptions(model, key, relatedRaw, spec === true ? undefined : (spec as RelationOptions));
    }
  }
  return out;
}

// ── Uniqueness enforcement ──────────────────────────────────────

function assertUnique(model: ModelName, rows: Record<string, unknown>[], incoming: Record<string, unknown>, selfId?: string): void {
  const uniqueKeys = ["id", ...MODEL_UNIQUE_KEYS[model]];
  for (const key of uniqueKeys) {
    const value = incoming[key];
    if (value === undefined || value === null) continue;
    const clash = rows.find((r) => r[key] === value && r.id !== selfId);
    if (clash) throw new Error(`UNIQUE_CONSTRAINT: ${model}.${key}="${String(value)}" already exists.`);
  }
}

// ── Model delegate factory ──────────────────────────────────────

function makeModel<M extends ModelName>(model: M): DbModel<M> {
  assertSupported(model);

  async function findRows(opts?: FindOptions): Promise<Record<string, unknown>[]> {
    const rows = await loadCollection(model);
    const relationModels = relationModelsUsedIn(opts, model);
    if (relationModels.length > 0) await preloadRelations(relationModels);
    const filtered = rows.filter((r) => matchesWhere(r, opts?.where, model));
    return applyOrderAndRange(filtered, opts);
  }

  const delegate: DbModel<M> = {
    async findMany(opts?: FindOptions): Promise<RowMap[M][]> {
      const rows = await findRows(opts);
      if (!opts?.select && !opts?.include) return rows as unknown as RowMap[M][];
      return (await Promise.all(rows.map((r) => hydrateRow(model, r, opts)))) as unknown as RowMap[M][];
    },

    async findUnique({ where, include, select }): Promise<RowMap[M] | null> {
      const rows = await loadCollection(model);
      for (const hit of rows) {
        if (!matchesUniqueWhere(hit, where)) continue;
        if (!include && !select) return hit as unknown as RowMap[M];
        const relationModels = relationModelsUsedIn({ include, select }, model);
        if (relationModels.length > 0) await preloadRelations(relationModels);
        return (await hydrateRow(model, hit, { include, select })) as unknown as RowMap[M];
      }
      return null;
    },

    async findFirst(opts?: FindOptions): Promise<RowMap[M] | null> {
      const rows = await findRows(opts);
      if (rows.length === 0) return null;
      const hydrated = opts?.select || opts?.include
        ? await hydrateRow(model, rows[0], opts)
        : rows[0];
      return hydrated as unknown as RowMap[M];
    },

    async create({ data, include, select }): Promise<RowMap[M]> {
      const rows = await loadCollection(model);
      const now = new Date();
      const record: Record<string, unknown> = { ...data };
      if (!record.id) record.id = newId();
      if (isDateField("createdAt") && !record.createdAt) record.createdAt = now;
      if (isDateField("updatedAt") && record.updatedAt === undefined) record.updatedAt = now;
      applyDefaults(model, record);
      assertUnique(model, rows, record);
      rows.push(record);
      await saveCollection(model, rows);
      if (include || select) {
        const relationModels = relationModelsUsedIn({ include, select }, model);
        if (relationModels.length > 0) await preloadRelations(relationModels);
        return (await hydrateRow(model, record, { include, select })) as unknown as RowMap[M];
      }
      return materialize(model, record) as unknown as RowMap[M];
    },

    async update({ where, data, include, select }): Promise<RowMap[M]> {
      const rows = await loadCollection(model);
      const index = rows.findIndex((r) => matchesUniqueWhere(r, where));
      if (index === -1) throw new Error(`RECORD_NOT_FOUND: ${model} where ${JSON.stringify(where)}`);
      const updated: Record<string, unknown> = { ...rows[index] };
      for (const [k, v] of Object.entries(data)) {
        if (v === undefined) continue;
        updated[k] = v;
      }
      if (isDateField("updatedAt")) updated.updatedAt = new Date();
      assertUnique(model, rows, updated, String(rows[index].id));
      rows[index] = updated;
      await saveCollection(model, rows);
      if (include || select) {
        const relationModels = relationModelsUsedIn({ include, select }, model);
        if (relationModels.length > 0) await preloadRelations(relationModels);
        return (await hydrateRow(model, updated, { include, select })) as unknown as RowMap[M];
      }
      return materialize(model, updated) as unknown as RowMap[M];
    },

    async upsert({ where, update, create }): Promise<RowMap[M]> {
      const rows = await loadCollection(model);
      const index = rows.findIndex((r) => matchesUniqueWhere(r, where));
      if (index === -1) return delegate.create({ data: create });
      return delegate.update({ where, data: update });
    },

    async delete({ where }): Promise<RowMap[M]> {
      const rows = await loadCollection(model);
      const index = rows.findIndex((r) => matchesUniqueWhere(r, where));
      if (index === -1) throw new Error(`RECORD_NOT_FOUND: ${model} where ${JSON.stringify(where)}`);
      const [removed] = rows.splice(index, 1);
      await saveCollection(model, rows);
      return materialize(model, removed) as unknown as RowMap[M];
    },

    async deleteMany(opts?: { where?: WhereInput }): Promise<{ count: number }> {
      const rows = await loadCollection(model);
      const keep = rows.filter((r) => !matchesWhere(r, opts?.where, model));
      const removed = rows.length - keep.length;
      await saveCollection(model, keep);
      return { count: removed };
    },

    async count(opts?: { where?: WhereInput }): Promise<number> {
      const rows = await loadCollection(model);
      const relationModels = relationModelsUsedIn(opts, model);
      if (relationModels.length > 0) await preloadRelations(relationModels);
      return rows.filter((r) => matchesWhere(r, opts?.where, model)).length;
    },
  };

  return delegate;
}

function matchesUniqueWhere(
  row: Record<string, unknown>,
  where: Record<string, unknown>
): boolean {
  return Object.entries(where).every(([key, value]) => {
    if (value !== null && typeof value === "object" && !(value instanceof Date)) {
      // Compound unique keys (e.g. engineeringLinkId_repo_prNumber:
      // { engineeringLinkId, repo, prNumber }) — every subfield must
      // match the row.
      return Object.entries(value as Record<string, unknown>).every(
        ([subKey, subValue]) => row[subKey] === subValue
      );
    }
    return row[key] === value;
  });
}

// Collect models referenced by where-relation filters / include trees
// so they can be preloaded for synchronous matching.
function relationModelsUsedIn(
  opts: { where?: WhereInput; include?: Record<string, unknown>; select?: Record<string, unknown> } | undefined,
  model: ModelName
): ModelName[] {
  if (!opts) return [];
  const found: ModelName[] = [];
  const relations = MODEL_RELATIONS[model] as Record<string, { model: ModelName }>;

  if (opts.where) {
    for (const key of Object.keys(opts.where)) {
      const relation = relations[key];
      if (relation) found.push(relation.model);
    }
  }
  const tree = opts.include ?? opts.select;
  if (tree && typeof tree === "object") {
    for (const [key, spec] of Object.entries(tree as Record<string, unknown>)) {
      const relation = relations[key];
      if (!relation || key === "_count") { found.push(...Object.values(relations).map((r) => r.model)); continue; }
      found.push(relation.model);
      if (spec && spec !== true && typeof spec === "object") {
        const sub = spec as { include?: Record<string, unknown>; select?: Record<string, unknown> };
        found.push(...relationModelsUsedIn(sub, relation.model));
      }
    }
  }
  return found;
}

// ── Public db singleton ─────────────────────────────────────────

export const db: DbClient = {
  supportCase: makeModel("supportCase"),
  caseAnalysis: makeModel("caseAnalysis"),
  evidenceReference: makeModel("evidenceReference"),
  reproductionKit: makeModel("reproductionKit"),
  kitRevision: makeModel("kitRevision"),
  duplicateCandidate: makeModel("duplicateCandidate"),
  engineeringLink: makeModel("engineeringLink"),
  pullRequestLink: makeModel("pullRequestLink"),
  resolutionRecord: makeModel("resolutionRecord"),
  auditEvent: makeModel("auditEvent"),
  integrationConfig: makeModel("integrationConfig"),
  assistantMessage: makeModel("assistantMessage"),

  // Sequential execution — the app never relies on snapshot atomicity,
  // only on "all these writes happen together or not at all" being a
  // best effort (same as the preview harness). Documented in TRD §6.
  async $transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
    return fn(db);
  },
};
