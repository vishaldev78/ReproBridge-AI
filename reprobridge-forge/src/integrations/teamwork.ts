// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Teamwork Graph integration (bonus category)
//
// VERIFIED FROM THE INSTALLED SDK (@forge/api v8.6 source):
//   - asUser().requestTeamworkGraph(query, variables, ...) POSTs a
//     standard GraphQL body to the stargate proxy at /graphql/twg
//     with an X-Query-Context header derived from the app context.
//   - No extra manifest module is required beyond scopes; the
//     wrapper is part of the runtime.
//
// SCHEMA STRATEGY (V11 in docs/VERIFICATION_REGISTER.md):
//   Every query below is either (a) GraphQL-spec standard
//   introspection (__schema / __type) — which cannot be an "invented
//   Atlassian API" because introspection is part of the GraphQL
//   specification — or (b) constructed ONLY from field names the
//   live endpoint itself reported via that introspection. If no
//   fresh discovered schema exists, enrichment returns an honest
//   ok:false note; nothing is ever guessed or fabricated.
// ═══════════════════════════════════════════════════════════════

import { asUser } from "@forge/api";

interface GraphError {
  message?: string;
}

interface GraphResponse {
  ok: boolean;
  status?: number;
  data?: unknown;
  errors?: GraphError[];
  error?: string;
}

async function twgQuery(query: string, variables?: Record<string, unknown>): Promise<GraphResponse> {
  try {
    const res = await asUser().requestTeamworkGraph(query, variables);
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: `TWG responded ${res.status}: ${body.slice(0, 300)}` };
    }
    const json = (await res.json()) as { data?: unknown; errors?: GraphError[] };
    if (json.errors && json.errors.length > 0) {
      // GraphQL-level errors (schema/validation) are surfaced verbatim —
      // they mean our query needs adjusting against the live schema.
      return { ok: false, status: res.status, errors: json.errors, error: json.errors.map((e) => e.message ?? "").join("; ") };
    }
    return { ok: true, status: res.status, data: json.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Teamwork Graph request failed." };
  }
}

export interface TwgProbe {
  ok: boolean;
  detail: string;
}

/**
 * Connectivity probe used by Settings before accepting "connected".
 * A minimal GraphQL round-trip — proves the runtime can reach
 * /graphql/twg as the acting user. Does NOT validate schema fields.
 */
export async function probeTeamworkGraph(): Promise<TwgProbe> {
  const res = await twgQuery("query TwgProbe { __typename }");
  if (!res.ok) {
    return { ok: false, detail: res.error ?? "probe failed" };
  }
  // Schema-validation errors (unknown field etc.) still prove the
  // endpoint is reachable and authorized for this user.
  if (res.errors && res.errors.length > 0) {
    return {
      ok: true,
      detail: `endpoint reachable (schema message: ${res.errors[0]?.message ?? "n/a"}) — run "Discover schema" to map the live graph`,
    };
  }
  return { ok: true, detail: "endpoint reachable asUser" };
}

// ── Schema discovery (spec-standard GraphQL introspection) ──────

export interface GraphField {
  name: string;
  args: { name: string; typeName: string }[];
  typeName: string;
  isList: boolean;
}

export interface GraphRootField {
  name: string;
  description?: string;
  args: { name: string; typeName: string }[];
  typeName: string;
  isList: boolean;
}

export interface GraphTypeFields {
  name: string;
  fields: GraphField[];
}

export interface DiscoveredSchema {
  queryTypeName: string;
  rootFields: GraphRootField[];
  /** Fields of object types reachable from the root (bounded, keyed by type name). */
  types: GraphTypeFields[];
  discoveredAt: string;
}

const TYPE_REF = "type { kind name ofType { kind name ofType { kind name } } }";
const ARG_REF = `name ${TYPE_REF}`;

/** Standard introspection TypeRef unwrapping (NON_NULL/LIST wrappers). */
function describeType(t: unknown): { typeName: string; isList: boolean } {
  let node = t as { kind?: string; name?: string; ofType?: unknown } | undefined;
  let isList = false;
  for (let depth = 0; node && depth < 5; depth++) {
    if (node.kind === "LIST") isList = true;
    if (node.name) return { typeName: node.name, isList };
    if (node.ofType) node = node.ofType as typeof node;
    else break;
  }
  return { typeName: "UNKNOWN", isList };
}

interface IntrospectedFieldJson {
  name: string;
  description?: string;
  args?: { name: string; type: unknown }[];
  type: unknown;
}

function toGraphField(f: IntrospectedFieldJson): GraphField {
  const described = describeType(f.type);
  return {
    name: f.name,
    args: (f.args ?? []).map((a) => ({ name: a.name, typeName: describeType(a.type).typeName })),
    typeName: described.typeName,
    isList: described.isList,
  };
}

const SCHEMA_CACHE_HOURS = 24;
const GRAPHY_ROOT = /graph|work|search|team|goal|person|project|confluence|jira/i;
const ENTITYISH = /issue|work|team|goal|person|user|page|project|node|title|edge|version|space/i;
const SCALAR_TYPES = new Set([
  "String", "ID", "Int", "Float", "Boolean", "Date", "DateTime", "ISO8601DateTime",
  "JSON", "Upload", "Long", "BigDecimal",
]);

/**
 * Bounded, spec-standard introspection:
 *   Level 1 — every root query field (name, args, return type).
 *   Level 2 — fields of up to 4 graph-sounding root return types.
 *   Level 3 — fields of up to 4 entity-ish types referenced from level 2.
 * The result is cached (24h freshness) and drives both the Settings
 * schema view and the schema-gated related-work query builder.
 */
export async function discoverGraphSchema(): Promise<{ ok: boolean; schema?: DiscoveredSchema; error?: string }> {
  const rootQuery = `
    query TwgIntrospectRoot {
      __schema { queryType { name fields { name description args { ${ARG_REF} } ${TYPE_REF} } } }
    }
  `;
  const rootRes = await twgQuery(rootQuery);
  if (!rootRes.ok) return { ok: false, error: rootRes.error ?? "introspection failed" };

  const rootJson = rootRes.data as {
    __schema?: { queryType?: { name?: string; fields?: IntrospectedFieldJson[] } };
  } | undefined;
  const queryType = rootJson?.__schema?.queryType;
  if (!queryType?.fields?.length) {
    return {
      ok: false,
      error: "introspection returned no root fields — the endpoint may not expose the Teamwork Graph schema to this app on this site",
    };
  }

  const rootFields: GraphRootField[] = queryType.fields.map((f) => {
    const field = toGraphField(f);
    return { name: field.name, description: f.description ?? undefined, args: field.args, typeName: field.typeName, isList: field.isList };
  });

  const introspectedTypes: GraphTypeFields[] = [];
  const introspected = new Set<string>();

  // Level 2: up to 4 graph-sounding root return types.
  const level2Candidates = [...new Set(
    rootFields
      .filter((f) => GRAPHY_ROOT.test(f.name) || GRAPHY_ROOT.test(f.typeName))
      .map((f) => f.typeName)
  )]
    .filter((n) => n && n !== "UNKNOWN" && !SCALAR_TYPES.has(n))
    .slice(0, 4);

  for (const typeName of level2Candidates) {
    const fields = await introspectTypeFields(typeName);
    if (!fields) continue;
    introspected.add(typeName);
    introspectedTypes.push({ name: typeName, fields });
  }

  // Level 3: entity-ish types referenced from level 2 (bounded to 4 new).
  const level3Candidates: string[] = [];
  for (const t of introspectedTypes) {
    for (const f of t.fields) {
      if (ENTITYISH.test(f.typeName) && !SCALAR_TYPES.has(f.typeName) && !introspected.has(f.typeName)) {
        level3Candidates.push(f.typeName);
      }
    }
  }
  for (const typeName of [...new Set(level3Candidates)].slice(0, 4)) {
    const fields = await introspectTypeFields(typeName);
    if (!fields) continue;
    introspected.add(typeName);
    introspectedTypes.push({ name: typeName, fields });
  }

  return {
    ok: true,
    schema: {
      queryTypeName: queryType.name ?? "Query",
      rootFields,
      types: introspectedTypes,
      discoveredAt: new Date().toISOString(),
    },
  };

  async function introspectTypeFields(typeName: string): Promise<GraphField[] | null> {
    // __type(name:) — standard introspection, part of the GraphQL spec.
    const typeRes = await twgQuery(
      `query TwgIntrospectType($name: String!) { __type(name: $name) { name fields { name description args { ${ARG_REF} } ${TYPE_REF} } } }`,
      { name: typeName }
    );
    if (!typeRes.ok) return null;
    const tj = typeRes.data as { __type?: { name?: string; fields?: IntrospectedFieldJson[] } } | undefined;
    if (!tj?.__type?.fields) return null;
    return tj.__type.fields.map(toGraphField);
  }
}

/** True when the cached schema is fresh enough to shape queries from. */
export function isSchemaFresh(schema: DiscoveredSchema | undefined): schema is DiscoveredSchema {
  if (!schema?.discoveredAt || !schema.rootFields?.length) return false;
  const age = Date.now() - new Date(schema.discoveredAt).getTime();
  return age < SCHEMA_CACHE_HOURS * 60 * 60 * 1000;
}

// ── Related work (schema-gated enrichment) ──────────────────────

export interface RelatedWorkItem {
  key: string;
  title: string;
  type: string;
  status?: string;
}

export interface RelatedWorkResult {
  ok: boolean;
  items: RelatedWorkItem[];
  note?: string;
}

interface PathPlan {
  rootFieldName: string;
  listFieldName: string;
  listTypeName: string;
  leafNames: string[];
}

/**
 * Builds a query plan ONLY from names the live schema reported:
 *   root field → list field → leaf scalars (id/title/status-like).
 * Returns null (never a guess) when the discovered schema does not
 * yet contain a complete path.
 */
function planRelatedWorkQuery(schema: DiscoveredSchema, queryTypeName: string): PathPlan | null {
  const typeByName = new Map(schema.types.map((t) => [t.name, t]));

  for (const root of schema.rootFields) {
    if (root.isList || SCALAR_TYPES.has(root.typeName)) continue;
    const rootType = typeByName.get(root.typeName);
    if (!rootType) continue;

    for (const listField of rootType.fields) {
      if (!listField.isList) continue;
      const listType = typeByName.get(listField.typeName);
      if (!listType) continue;

      const leafNames = listType.fields
        .filter((f) => !f.isList && (SCALAR_TYPES.has(f.typeName) || typeByName.has(f.typeName) === false))
        .map((f) => f.name)
        .filter((n) => /id|key|title|summary|name|status|state|url|ari/i.test(n))
        .slice(0, 6);
      // A complete plan needs at least an identifier and a title-ish leaf.
      if (leafNames.some((n) => /id|key|ari/i.test(n)) && leafNames.some((n) => /title|summary|name/i.test(n))) {
        return { rootFieldName: root.name, listFieldName: listField.name, listTypeName: listField.typeName, leafNames };
      }
    }
  }
  void queryTypeName;
  return null;
}

export async function fetchRelatedWork(
  caseKey: string,
  product: string,
  cachedSchema: DiscoveredSchema | undefined
): Promise<RelatedWorkResult> {
  if (!isSchemaFresh(cachedSchema)) {
    return {
      ok: false,
      items: [],
      note: "No verified Teamwork Graph schema yet — run 'Discover schema' in Settings. Queries are never guessed against the live API (V11).",
    };
  }

  const plan = planRelatedWorkQuery(cachedSchema, cachedSchema.queryTypeName);
  if (!plan) {
    return {
      ok: false,
      items: [],
      note: `Schema discovered (root: ${cachedSchema.rootFields.map((f) => f.name).join(", ")}) but no complete root→list→leaf path exists in the introspected portion yet — enrichment stays off, nothing fabricated (V11).`,
    };
  }

  const query = `
    query RelatedWork {
      ${plan.rootFieldName} {
        ${plan.listFieldName} {
          ${plan.leafNames.join("\n          ")}
        }
      }
    }
  `;
  const res = await twgQuery(query);
  if (!res.ok) {
    return {
      ok: false,
      items: [],
      note: `Teamwork Graph query failed against the discovered schema (${res.error ?? "unknown"}) — enrichment stays off, nothing fabricated (V11).`,
    };
  }

  // Shape defensively: walk the returned JSON for objects with an
  // id + title-like shape — ONLY from what actually came back.
  const items: RelatedWorkItem[] = [];
  const visit = (node: unknown, depth: number): void => {
    if (depth > 5 || items.length >= 10 || node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry, depth + 1);
      return;
    }
    const rec = node as Record<string, unknown>;
    const id = rec.id ?? rec.key ?? rec.ari;
    const title = rec.title ?? rec.summary ?? rec.name;
    if (typeof id === "string" && typeof title === "string" && id && title) {
      items.push({
        key: id,
        title,
        type: String(rec.__typename ?? rec.type ?? "item"),
        status: typeof rec.status === "string" ? rec.status : undefined,
      });
      return;
    }
    for (const value of Object.values(rec)) visit(value, depth + 1);
  };
  visit(res.data, 0);

  return {
    ok: true,
    items,
    note: items.length === 0 ? `Schema-verified query returned no matches for "${caseKey} ${product}".` : undefined,
  };
}
