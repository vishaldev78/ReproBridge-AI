import type {
  ActionRecommendationDTO,
  AnalysisRunDTO,
  AuditEventDTO,
  ChangeCategory,
  ChangeRecordDTO,
  ChangeStatus,
  DashboardData,
  DocumentVersionDTO,
  EvidenceReferenceDTO,
  ImpactEdgeDTO,
  ImpactEntityType,
  ImpactNodeDTO,
  IntegrationConfigDTO,
  RelationshipType,
  RiskLevel,
  Severity,
} from "../types";

// ─────────────────────────────────────────────────────────────────
// Synthetic demonstration dataset — automotive supplier changes.
// Clearly labeled: every record carries dataSource = "SYNTHETIC_SEED",
// every audit event uses the actor prefix "seed:"/"analysis:"/"system:",
// and descriptions state they are demo records. Nothing here pretends
// to be real production data and no Jira/Confluence writes happen from
// this dataset — it only populates local storage for the preview
// harness and first Forge installations.
// Deterministic: same input date → same content (only timestamps move).
// ─────────────────────────────────────────────────────────────────

export const SYNTHETIC_SEED_VERSION = "v1";

export interface SyntheticDataset {
  changes: ChangeRecordDTO[];
  documentVersions: DocumentVersionDTO[];
  analysisRuns: AnalysisRunDTO[];
  impactNodes: ImpactNodeDTO[];
  impactEdges: ImpactEdgeDTO[];
  evidence: EvidenceReferenceDTO[];
  actionRecommendations: ActionRecommendationDTO[];
  auditEvents: AuditEventDTO[];
  integrationConfigs: IntegrationConfigDTO[];
}

interface DocSpec {
  version: string;
  fileName: string;
  text: string;
}

interface NodeSpec {
  entityType: ImpactEntityType;
  externalId: string;
  label: string;
  severity: Severity;
  confidence: number;
  excerpt: string;
  relevanceReason: string;
}

interface AnalysisSpec {
  riskLevel: RiskLevel;
  confidence: number;
  warnings: string[];
  nodes: NodeSpec[];
  edges: { from: number; to: number; relationshipType: RelationshipType; explanation: string }[];
  recommendations?: {
    actionType: "CREATE_JIRA_REVIEW_TASK" | "UPDATE_CONFLUENCE_PAGE";
    title: string;
    description: string;
    owner: string;
  }[];
}

interface ChangeSpec {
  id: string;
  daysAgo: number;
  hour: number;
  title: string;
  supplier: string;
  component: string;
  category: ChangeCategory;
  status: ChangeStatus;
  effectiveInDays: number;
  description: string;
  docVersions: DocSpec[];
  analysis?: AnalysisSpec;
}

const DEMO_NOTE = "Synthetic demonstration record (Codegeist 2026 demo).";

const CHANGE_SPECS: ChangeSpec[] = [
  {
    id: "chg-001",
    daysAgo: 54,
    hour: 8,
    title: "Brake caliper bracket tolerance revision — BC-114",
    supplier: "Bosch",
    component: "BC-114",
    category: "DIMENSIONAL",
    status: "IN_REVIEW",
    effectiveInDays: 21,
    description: `${DEMO_NOTE} Mounting flange bolt hole spacing tolerance tightened; downstream fixtures and fastening processes may be affected.`,
    docVersions: [
      {
        version: "v1",
        fileName: "BC-114_bracket_spec_revA.pdf",
        text: "Brake caliper bracket BC-114 — Rev A.\nMounting flange bolt hole spacing: 45.00 mm ±0.15 mm.\nMaterial: GJS-400-15.\nSupplier: Bosch. Component identifier: BC-114.",
      },
    ],
  },
  {
    id: "chg-002",
    daysAgo: 49,
    hour: 9,
    title: "Pedal feel sensor seal compound change — PS-223",
    supplier: "Bosch",
    component: "PS-223",
    category: "MATERIAL",
    status: "ANALYZED",
    effectiveInDays: 14,
    description: `${DEMO_NOTE} Seal compound changed from EPDM-2 to FKM-3 and temperature range extended to +150 °C; fluid compatibility widened to DOT 5.1.`,
    docVersions: [
      {
        version: "v1",
        fileName: "PS-223_pedal_sensor_spec_revA.pdf",
        text: "Pedal feel sensor PS-223 — Rev A.\nSeal compound: EPDM-2 (Shore A 70).\nOperating temperature: -40 °C to +120 °C.\nFluid compatibility: DOT 4.\nComponent identifier: PS-223.",
      },
      {
        version: "v2",
        fileName: "PS-223_pedal_sensor_spec_revB.pdf",
        text: "Pedal feel sensor PS-223 — Rev B.\nSeal compound: FKM-3 (Shore A 75).\nOperating temperature: -40 °C to +150 °C.\nFluid compatibility: DOT 4 / DOT 5.1.\nComponent identifier: PS-223.",
      },
    ],
    analysis: {
      riskLevel: "HIGH",
      confidence: 0.82,
      warnings: [
        "Confluence coverage partial: only 1 candidate page accessible to the app installation.",
        "Confidence reflects identifier matches, not validated field-level dependencies.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "VEH-1421",
          label: "Pedal feel sensor PS-223 — winter validation plan",
          severity: "DIRECT",
          confidence: 0.82,
          excerpt: "Winter validation scope for PS-223 references seal compound EPDM-2 in the fixture setup notes.",
          relevanceReason: "Component identifier PS-223 matched in both the changed specification (v2) and this validation issue.",
        },
        {
          entityType: "jira.issue",
          externalId: "SUPQ-887",
          label: "Bosch PS-223 PPAP submission tracking",
          severity: "DIRECT",
          confidence: 0.74,
          excerpt: "PPAP level 3 submission for PS-223 is pending material test reports for EPDM-2.",
          relevanceReason: "Supplier and component identifiers matched; pending material reports reference the replaced compound.",
        },
        {
          entityType: "confluence.page",
          externalId: "CHENG:48211",
          label: "Pedal sensor specification — PS-223",
          severity: "INDIRECT",
          confidence: 0.61,
          excerpt: "Design guideline recommends elastomer seals rated for the system maximum fluid temperature.",
          relevanceReason: "Topical match: specification page for the same component; no exact parameter overlap found.",
        },
      ],
      edges: [
        {
          from: 0,
          to: 1,
          relationshipType: "BLOCKS",
          explanation: "PPAP submission cannot close until the winter validation plan is re-run and approved.",
        },
      ],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Re-open PS-223 winter validation plan (relates to VEH-1421)",
          description: "Seal compound changed from EPDM-2 to FKM-3 and temperature range extended to +150 °C. Re-run cold and hot pedal-feel validation before the effective date.",
          owner: "QA Lead — Pedal Systems (synthetic)",
        },
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Check Bosch PPAP re-submission need for PS-223 (relates to SUPQ-887)",
          description: "Pending material test reports reference EPDM-2, which is being replaced by FKM-3. Confirm whether a PPAP level 3 re-submission is required.",
          owner: "Supplier Quality — Bosch account (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-003",
    daysAgo: 43,
    hour: 10,
    title: "BMS cell module connector crimp force update — CM-08",
    supplier: "Denso",
    component: "CM-08",
    category: "PROCESS",
    status: "ANALYZED",
    effectiveInDays: 30,
    description: `${DEMO_NOTE} Crimp pull-off force minimum raised from 80 N to 100 N on the CM-08 connector process.`,
    docVersions: [
      {
        version: "v1",
        fileName: "CM-08_connector_crimp_revA.pdf",
        text: "CM-08 cell module connector — Rev A.\nCrimp pull-off force: >= 80 N.\nCrimp height: 1.10 mm ±0.05 mm.\nSupplier: Denso.",
      },
      {
        version: "v2",
        fileName: "CM-08_connector_crimp_revB.pdf",
        text: "CM-08 cell module connector — Rev B.\nCrimp pull-off force: >= 100 N.\nCrimp height unchanged: 1.10 mm ±0.05 mm.",
      },
    ],
    analysis: {
      riskLevel: "MEDIUM",
      confidence: 0.58,
      warnings: [
        "Single Jira project in scope; other projects were not accessible to the installation.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "SUPQ-902",
          label: "CM-08 connector crimp process audit",
          severity: "DIRECT",
          confidence: 0.7,
          excerpt: "Process audit checklist records pull-off force verification at 80 N threshold.",
          relevanceReason: "Component identifier CM-08 matched; audited threshold equals the superseded specification value.",
        },
        {
          entityType: "confluence.page",
          externalId: "CHENG:47980",
          label: "High-voltage connector crimp standard",
          severity: "INDIRECT",
          confidence: 0.55,
          excerpt: "Crimp standard defines pull-off force requirements and audit cadence for HV connectors.",
          relevanceReason: "Topical match: the standard governs the changed parameter for this connector class.",
        },
      ],
      edges: [
        {
          from: 1,
          to: 0,
          relationshipType: "SPECIFIES",
          explanation: "The crimp standard page defines the pull-off force the audited process must meet.",
        },
      ],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Schedule crimp pull-force re-audit for CM-08 (relates to SUPQ-902)",
          description: "Specification minimum raised from 80 N to 100 N. Re-audit the crimp press setup and update audit checklist thresholds.",
          owner: "Process Quality — HV Connectors (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-004",
    daysAgo: 36,
    hour: 8,
    title: "ADAS radar bracket corrosion resistance upgrade — RC-77",
    supplier: "Continental",
    component: "RC-77",
    category: "COMPLIANCE",
    status: "ANALYZED",
    effectiveInDays: 45,
    description: `${DEMO_NOTE} Neutral salt spray requirement extended from 480 h to 720 h; coating changed to Zn-Ni 12 µm passivated.`,
    docVersions: [
      {
        version: "v1",
        fileName: "RC-77_radar_bracket_revA.pdf",
        text: "ADAS radar RC-77 mounting bracket — Rev A.\nCorrosion resistance: 480 h neutral salt spray per ISO 9227.\nCoating: Zn-Ni 8 µm.",
      },
      {
        version: "v2",
        fileName: "RC-77_radar_bracket_revB.pdf",
        text: "ADAS radar RC-77 mounting bracket — Rev B.\nCorrosion resistance: 720 h neutral salt spray per ISO 9227.\nCoating: Zn-Ni 12 µm, passivated.",
      },
    ],
    analysis: {
      riskLevel: "HIGH",
      confidence: 0.79,
      warnings: [
        "Compliance mapping to ISO 16750-4 is keyword-based and requires engineer confirmation.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "VEH-1508",
          label: "ADAS radar RC-77 — coastal durability campaign",
          severity: "DIRECT",
          confidence: 0.8,
          excerpt: "Coastal durability campaign validated RC-77 brackets against the 480 h salt spray requirement.",
          relevanceReason: "Component identifier RC-77 matched; campaign conclusion is based on the superseded 480 h requirement.",
        },
        {
          entityType: "jira.issue",
          externalId: "ELEC-233",
          label: "Radar bracket corrosion field monitoring",
          severity: "DIRECT",
          confidence: 0.72,
          excerpt: "Field monitoring tasks reference the Zn-Ni 8 µm coating batch numbers for RC-77 brackets.",
          relevanceReason: "Monitoring issue references the replaced coating specification.",
        },
        {
          entityType: "confluence.page",
          externalId: "SUPQ:12033",
          label: "Continental supplier compliance portal notes",
          severity: "INDIRECT",
          confidence: 0.52,
          excerpt: "Supplier portal notes list corrosion standards applied to Continental brackets.",
          relevanceReason: "Topical match: compliance notes for the same supplier; no exact parameter overlap found.",
        },
      ],
      edges: [
        {
          from: 0,
          to: 1,
          relationshipType: "RELATES_TO",
          explanation: "Both issues track durability of the same RC-77 bracket on different vehicles.",
        },
      ],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Re-test RC-77 coastal durability campaign (relates to VEH-1508)",
          description: "Salt spray requirement extended to 720 h and coating changed to Zn-Ni 12 µm passivated. Re-run the coastal durability campaign on the new coating.",
          owner: "Validation Lead — ADAS (synthetic)",
        },
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Confirm ISO 16750-4 mapping for RC-77 (relates to ELEC-233)",
          description: "Corrosion requirement upgrade may change the compliance clause mapping. Confirm with the standards owner and update the monitoring plan.",
          owner: "Compliance Engineer — Electrical (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-005",
    daysAgo: 28,
    hour: 9,
    title: "Infotainment bezel surface finish spec — HMI-12",
    supplier: "Lear",
    component: "HMI-12",
    category: "PERFORMANCE",
    status: "IN_REVIEW",
    effectiveInDays: 40,
    description: `${DEMO_NOTE} Gloss and scratch-resistance targets restated for the HMI-12 bezel; change under engineering review.`,
    docVersions: [
      {
        version: "v1",
        fileName: "HMI-12_bezel_finish_revA.pdf",
        text: "Infotainment bezel HMI-12 — Rev A.\nSurface finish: gloss 3 GU.\nScratch resistance: >= 2 H pencil hardness.",
      },
    ],
  },
  {
    id: "chg-006",
    daysAgo: 24,
    hour: 11,
    title: "Seat belt pretensioner spring rate revision — SB-31",
    supplier: "ZF Friedrichshafen",
    component: "SB-31",
    category: "PERFORMANCE",
    status: "ANALYZED",
    effectiveInDays: 35,
    description: `${DEMO_NOTE} Spring rate changed from 24 N/mm to 26 N/mm (±5 %); wire diameter unchanged.`,
    docVersions: [
      {
        version: "v1",
        fileName: "SB-31_pretensioner_revA.pdf",
        text: "Seat belt pretensioner SB-31 — Rev A.\nSpring rate: 24 N/mm ±5 %.\nWire diameter: 2.6 mm.",
      },
      {
        version: "v2",
        fileName: "SB-31_pretensioner_revB.pdf",
        text: "Seat belt pretensioner SB-31 — Rev B.\nSpring rate: 26 N/mm ±5 %.\nWire diameter unchanged: 2.6 mm.",
      },
    ],
    analysis: {
      riskLevel: "MEDIUM",
      confidence: 0.57,
      warnings: [
        "Safety-relevant component: heuristic priority only, requires certified engineer confirmation.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "VEH-1388",
          label: "SB-31 pretensioner DVP&R sign-off",
          severity: "DIRECT",
          confidence: 0.66,
          excerpt: "DVP&R plan records spring rate verification at 24 N/mm for SB-31.",
          relevanceReason: "Component identifier SB-31 matched; sign-off plan references the superseded spring rate.",
        },
        {
          entityType: "confluence.page",
          externalId: "CHENG:45510",
          label: "Restraint system component standards",
          severity: "INDIRECT",
          confidence: 0.5,
          excerpt: "Standards page describes spring rate tolerance conventions for restraint components.",
          relevanceReason: "Topical match: restraint standards page; no exact identifier found on the page.",
        },
      ],
      edges: [],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Update SB-31 DVP&R sign-off plan (relates to VEH-1388)",
          description: "Spring rate changed from 24 N/mm to 26 N/mm. Update the DVP&R verification targets and re-check test fixtures.",
          owner: "Safety Engineering — Restraints (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-007",
    daysAgo: 19,
    hour: 8,
    title: "EV inverter coolant passage revision — INV-9",
    supplier: "BorgWarner",
    component: "INV-9",
    category: "DIMENSIONAL",
    status: "ANALYZED",
    effectiveInDays: 28,
    description: `${DEMO_NOTE} Coolant passage diameter increased 8.0 → 10.0 mm; thermal resistance target improved to ≤ 0.28 K/W; working pressure raised to 2.5 bar.`,
    docVersions: [
      {
        version: "v1",
        fileName: "INV-9_inverter_revA.pdf",
        text: "EV inverter INV-9 — Rev A.\nCoolant passage diameter: 8.0 mm.\nThermal resistance junction-to-coolant: <= 0.35 K/W.\nWorking pressure: <= 2.0 bar.",
      },
      {
        version: "v2",
        fileName: "INV-9_inverter_revB.pdf",
        text: "EV inverter INV-9 — Rev B.\nCoolant passage diameter: 10.0 mm.\nThermal resistance junction-to-coolant: <= 0.28 K/W.\nWorking pressure: <= 2.5 bar.",
      },
    ],
    analysis: {
      riskLevel: "HIGH",
      confidence: 0.83,
      warnings: [
        "Thermal simulation data referenced in issues was not accessible; confidence limited to text matches.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "VEH-1610",
          label: "INV-9 thermal validation re-run",
          severity: "DIRECT",
          confidence: 0.85,
          excerpt: "Thermal validation plan references the 0.35 K/W junction-to-coolant target for INV-9.",
          relevanceReason: "Component identifier INV-9 matched; validation target equals the superseded thermal resistance.",
        },
        {
          entityType: "jira.issue",
          externalId: "ELEC-245",
          label: "INV-9 cooling loop integration",
          severity: "DIRECT",
          confidence: 0.76,
          excerpt: "Cooling loop integration task checks hose and clamp sizing for the 8.0 mm passage.",
          relevanceReason: "Integration task is dimensionally coupled to the changed coolant passage diameter.",
        },
        {
          entityType: "confluence.page",
          externalId: "CHENG:50122",
          label: "Power electronics cooling design guide",
          severity: "INDIRECT",
          confidence: 0.6,
          excerpt: "Design guide lists coolant passage sizing rules and pressure limits for traction inverters.",
          relevanceReason: "Topical match: cooling design guide for the same component class.",
        },
      ],
      edges: [
        {
          from: 0,
          to: 1,
          relationshipType: "BLOCKS",
          explanation: "Cooling loop integration cannot be signed off until thermal validation re-run completes.",
        },
      ],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Re-run INV-9 thermal validation (relates to VEH-1610)",
          description: "Thermal resistance target improved to 0.28 K/W and working pressure raised to 2.5 bar. Re-run thermal validation and update the report.",
          owner: "Validation Lead — Power Electronics (synthetic)",
        },
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Verify INV-9 cooling loop hardware against new passage size (relates to ELEC-245)",
          description: "Passage diameter increased to 10.0 mm. Verify hose, clamp and flow sensor sizing on the cooling loop integration task.",
          owner: "Integration Engineer — Thermal Systems (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-008",
    daysAgo: 14,
    hour: 10,
    title: "Door latch actuator noise limit — DL-88",
    supplier: "Magna",
    component: "DL-88",
    category: "PERFORMANCE",
    status: "DRAFT",
    effectiveInDays: 60,
    description: `${DEMO_NOTE} Draft record: noise limit revision proposed; document extraction pending upload.`,
    docVersions: [],
  },
  {
    id: "chg-009",
    daysAgo: 11,
    hour: 9,
    title: "Wheel speed sensor cable jacket material — WS-15",
    supplier: "Valeo",
    component: "WS-15",
    category: "MATERIAL",
    status: "IN_REVIEW",
    effectiveInDays: 50,
    description: `${DEMO_NOTE} Cable jacket material substitution under review; single spec version extracted so far.`,
    docVersions: [
      {
        version: "v1",
        fileName: "WS-15_wheel_sensor_revA.pdf",
        text: "Wheel speed sensor WS-15 — Rev A.\nCable jacket: PVC, temperature range -40 °C to +85 °C.",
      },
    ],
  },
  {
    id: "chg-010",
    daysAgo: 9,
    hour: 8,
    title: "Horn relay contact plating change — HR-04",
    supplier: "Bosch",
    component: "HR-04",
    category: "PROCESS",
    status: "ANALYZED",
    effectiveInDays: 42,
    description: `${DEMO_NOTE} Contact plating thickness increased to 5 µm with anti-tarnish topcoat; low-impact signal expected.`,
    docVersions: [
      {
        version: "v1",
        fileName: "HR-04_relay_revA.pdf",
        text: "Horn relay HR-04 — Rev A.\nContact plating: Ag 3 µm.\nContact resistance: <= 30 mΩ.",
      },
      {
        version: "v2",
        fileName: "HR-04_relay_revB.pdf",
        text: "Horn relay HR-04 — Rev B.\nContact plating: Ag 5 µm with anti-tarnish topcoat.\nContact resistance unchanged: <= 30 mΩ.",
      },
    ],
    analysis: {
      riskLevel: "LOW",
      confidence: 0.41,
      warnings: [
        "Low impact signal: single indirect keyword match, no direct identifier match found.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "SUPQ-869",
          label: "Bosch relay supplier quarterly review",
          severity: "INDIRECT",
          confidence: 0.45,
          excerpt: "Quarterly supplier review lists plating process improvements for Bosch relay parts.",
          relevanceReason: "Topical match only: plating process mentioned generically; component identifier not present in the issue.",
        },
      ],
      edges: [],
      recommendations: [],
    },
  },
  {
    id: "chg-011",
    daysAgo: 7,
    hour: 9,
    title: "Rear camera lens coating spec — RC-77B",
    supplier: "Continental",
    component: "RC-77",
    category: "COMPLIANCE",
    status: "DRAFT",
    effectiveInDays: 55,
    description: `${DEMO_NOTE} Draft record: lens coating compliance revision proposed for the RC-77 camera variant; no documents uploaded yet.`,
    docVersions: [],
  },
  {
    id: "chg-012",
    daysAgo: 5,
    hour: 10,
    title: "HV battery enclosure gasket material change — CM-08G",
    supplier: "Denso",
    component: "CM-08",
    category: "MATERIAL",
    status: "ANALYZED",
    effectiveInDays: 25,
    description: `${DEMO_NOTE} Gasket material changed from NBR 65 ShA to EPDM 70 ShA; compression set target tightened to 20 %.`,
    docVersions: [
      {
        version: "v1",
        fileName: "CM-08G_gasket_revA.pdf",
        text: "HV battery enclosure gasket CM-08G — Rev A.\nMaterial: NBR 65 ShA.\nCompression set: <= 25 %.",
      },
      {
        version: "v2",
        fileName: "CM-08G_gasket_revB.pdf",
        text: "HV battery enclosure gasket CM-08G — Rev B.\nMaterial: EPDM 70 ShA.\nCompression set: <= 20 %.",
      },
    ],
    analysis: {
      riskLevel: "MEDIUM",
      confidence: 0.59,
      warnings: [
        "Sealing compatibility with battery coolant checked by keyword only.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "SUPQ-913",
          label: "Denso gasket material qualification",
          severity: "DIRECT",
          confidence: 0.68,
          excerpt: "Material qualification plan references NBR 65 ShA gaskets for the battery enclosure.",
          relevanceReason: "Component identifier CM-08 matched; qualification plan covers the replaced material.",
        },
        {
          entityType: "confluence.page",
          externalId: "CHENG:48220",
          label: "Battery enclosure sealing guideline",
          severity: "INDIRECT",
          confidence: 0.53,
          excerpt: "Sealing guideline discusses elastomer selection criteria for battery enclosures.",
          relevanceReason: "Topical match: sealing guideline for the same assembly.",
        },
      ],
      edges: [],
      recommendations: [
        {
          actionType: "CREATE_JIRA_REVIEW_TASK",
          title: "Re-qualify CM-08G gasket in EPDM (relates to SUPQ-913)",
          description: "Material changed from NBR 65 ShA to EPDM 70 ShA with tighter compression set. Re-qualify the gasket against coolant and temperature exposure.",
          owner: "Materials Engineer — Battery (synthetic)",
        },
      ],
    },
  },
  {
    id: "chg-013",
    daysAgo: 3,
    hour: 8,
    title: "Steering knuckle forging process window — SK-21",
    supplier: "Magna",
    component: "SK-21",
    category: "PROCESS",
    status: "IN_REVIEW",
    effectiveInDays: 30,
    description: `${DEMO_NOTE} Forging temperature window and grain flow reference under engineering review.`,
    docVersions: [
      {
        version: "v1",
        fileName: "SK-21_knuckle_forging_revA.pdf",
        text: "Steering knuckle SK-21 — Rev A.\nForging temperature: 1180 °C ±20 °C.\nGrain flow: per GMF-7.",
      },
    ],
  },
  {
    id: "chg-014",
    daysAgo: 1,
    hour: 9,
    title: "Headlamp lens UV stability spec — HL-33",
    supplier: "Valeo",
    component: "HL-33",
    category: "PERFORMANCE",
    status: "ANALYZED",
    effectiveInDays: 38,
    description: `${DEMO_NOTE} UV stability requirement tightened: delta-E limit 2 after 2000 h exposure (previously 3 after 1500 h).`,
    docVersions: [
      {
        version: "v1",
        fileName: "HL-33_lens_uv_revA.pdf",
        text: "Headlamp lens HL-33 — Rev A.\nUV stability: dE <= 3 after 1500 h per ISO 4892-2.",
      },
      {
        version: "v2",
        fileName: "HL-33_lens_uv_revB.pdf",
        text: "Headlamp lens HL-33 — Rev B.\nUV stability: dE <= 2 after 2000 h per ISO 4892-2.",
      },
    ],
    analysis: {
      riskLevel: "LOW",
      confidence: 0.44,
      warnings: [
        "Low impact signal: related issue found by component family keyword, not by exact identifier.",
      ],
      nodes: [
        {
          entityType: "jira.issue",
          externalId: "VEH-1633",
          label: "Exterior lighting durability backlog review",
          severity: "INDIRECT",
          confidence: 0.47,
          excerpt: "Lighting durability backlog mentions UV exposure follow-ups for Valeo lenses.",
          relevanceReason: "Topical match: UV exposure backlog for the same supplier family; exact identifier not present.",
        },
      ],
      edges: [],
      recommendations: [],
    },
  },
];

export function buildSyntheticDataset(now: Date = new Date()): SyntheticDataset {
  const clamp0 = (n: number) => Math.max(n, 0);
  const day = (daysAgo: number, hour: number, minute = 0): Date => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - daysAgo);
    dt.setHours(hour, minute, 0, 0);
    return dt;
  };
  const iso = (d: Date) => d.toISOString();

  const changes: ChangeRecordDTO[] = [];
  const documentVersions: DocumentVersionDTO[] = [];
  const analysisRuns: AnalysisRunDTO[] = [];
  const impactNodes: ImpactNodeDTO[] = [];
  const impactEdges: ImpactEdgeDTO[] = [];
  const evidence: EvidenceReferenceDTO[] = [];
  const actionRecommendations: ActionRecommendationDTO[] = [];
  const auditEvents: AuditEventDTO[] = [];

  let auditSeq = 0;
  const addAudit = (
    changeId: string | null,
    actor: string,
    action: string,
    details: string,
    timestamp: Date,
  ) => {
    auditSeq += 1;
    auditEvents.push({
      id: `aud-${String(auditSeq).padStart(3, "0")}`,
      changeId,
      actor,
      action,
      details,
      timestamp: iso(timestamp),
    });
  };

  let edgeSeq = 0;

  for (const spec of CHANGE_SPECS) {
    const createdAt = day(spec.daysAgo, spec.hour);
    const updatedAt = day(clamp0(spec.daysAgo - 1), spec.hour + 2);

    changes.push({
      id: spec.id,
      title: spec.title,
      description: spec.description,
      supplierName: spec.supplier,
      componentId: spec.component,
      category: spec.category,
      effectiveDate: iso(day(-spec.effectiveInDays, 9)),
      status: spec.status,
      dataSource: "SYNTHETIC_SEED",
      createdAt: iso(createdAt),
      updatedAt: iso(updatedAt),
    });
    addAudit(
      spec.id,
      "seed:demo-script",
      "CHANGE_CREATED",
      "Synthetic change record created by the demo seed script.",
      createdAt,
    );

    for (const doc of spec.docVersions) {
      documentVersions.push({
        id: `doc-${spec.id}-${doc.version}`,
        changeId: spec.id,
        version: doc.version,
        fileName: doc.fileName,
        extractedText: doc.text,
        createdAt: iso(day(clamp0(spec.daysAgo), spec.hour + 1)),
      });
    }
    if (spec.docVersions.length > 0) {
      addAudit(
        spec.id,
        "seed:demo-script",
        "DOCUMENT_VERSION_ADDED",
        `${spec.docVersions.length} spec version(s) extracted and stored.`,
        day(clamp0(spec.daysAgo), spec.hour + 1, 30),
      );
    }

    if (spec.analysis) {
      const generatedAt = day(clamp0(spec.daysAgo - 1), 14);
      const runId = `run-${spec.id}`;
      analysisRuns.push({
        id: runId,
        changeId: spec.id,
        status: "COMPLETE",
        riskLevel: spec.analysis.riskLevel,
        confidence: spec.analysis.confidence,
        warnings: JSON.stringify(spec.analysis.warnings),
        generatedAt: iso(generatedAt),
      });
      addAudit(
        spec.id,
        "analysis:engine",
        "ANALYSIS_COMPLETED",
        `Deterministic analysis completed — risk ${spec.analysis.riskLevel} (confidence ${spec.analysis.confidence}). Warnings list evidence gaps; this is a prioritization heuristic, not a validated failure probability.`,
        generatedAt,
      );

      spec.analysis.nodes.forEach((node, index) => {
        const nodeId = `nd-${spec.id.slice(4)}-${index + 1}`;
        impactNodes.push({
          id: nodeId,
          changeId: spec.id,
          entityType: node.entityType,
          externalId: node.externalId,
          label: node.label,
          severity: node.severity,
          confidence: node.confidence,
          lastCheckedAt: iso(generatedAt),
        });
        evidence.push({
          id: `ev-${spec.id.slice(4)}-${index + 1}`,
          changeId: spec.id,
          sourceType: node.entityType,
          sourceId: node.externalId,
          sourceTitle: node.label,
          excerpt: node.excerpt,
          relevanceReason: node.relevanceReason,
          createdAt: iso(generatedAt),
        });
      });

      for (const edge of spec.analysis.edges) {
        edgeSeq += 1;
        const sourceIndex = edge.from;
        const targetIndex = edge.to;
        const source = spec.analysis.nodes[sourceIndex];
        const target = spec.analysis.nodes[targetIndex];
        if (!source || !target) continue;
        impactEdges.push({
          id: `eg-${String(edgeSeq).padStart(3, "0")}`,
          sourceNodeId: `nd-${spec.id.slice(4)}-${sourceIndex + 1}`,
          targetNodeId: `nd-${spec.id.slice(4)}-${targetIndex + 1}`,
          relationshipType: edge.relationshipType,
          explanation: edge.explanation,
        });
      }

      (spec.analysis.recommendations ?? []).forEach((rec, index) => {
        const recId = `rec-${spec.id.slice(4)}-${index + 1}`;
        const recAt = day(clamp0(spec.daysAgo - 1), 15);
        actionRecommendations.push({
          id: recId,
          analysisId: runId,
          actionType: rec.actionType,
          title: rec.title,
          description: rec.description,
          owner: rec.owner,
          status: "PROPOSED",
          jiraIssueKey: null,
          createdAt: iso(recAt),
        });
        addAudit(
          spec.id,
          "analysis:engine",
          "RECOMMENDATION_CREATED",
          `Review action proposed ("${rec.title}") — awaiting explicit human approval before any Jira/Confluence write.`,
          recAt,
        );
      });
    }
  }

  const integrationConfigs: IntegrationConfigDTO[] = [
    {
      id: "icfg-jira",
      product: "jira",
      enabled: false,
      configuration: JSON.stringify({
        mode: "harness-sandbox",
        note: "The Forge app connects to Jira via authorized Forge APIs on deployment. Integrations are intentionally disabled in the local preview harness.",
      }),
      updatedAt: iso(now),
    },
    {
      id: "icfg-confluence",
      product: "confluence",
      enabled: false,
      configuration: JSON.stringify({
        mode: "harness-sandbox",
        note: "The Forge app connects to Confluence via authorized Forge APIs on deployment. Integrations are intentionally disabled in the local preview harness.",
      }),
      updatedAt: iso(now),
    },
  ];
  addAudit(
    null,
    "system",
    "CONFIG_CHANGED",
    "Integration configs (jira, confluence) registered in disabled state for the sandbox harness.",
    now,
  );
  addAudit(
    null,
    "system",
    "CONFIG_CHANGED",
    `Synthetic seed v${SYNTHETIC_SEED_VERSION.replace("v", "")} applied. All records are labeled synthetic.`,
    now,
  );

  return {
    changes,
    documentVersions,
    analysisRuns,
    impactNodes,
    impactEdges,
    evidence,
    actionRecommendations,
    auditEvents,
    integrationConfigs,
  };
}

/** Project the full dataset onto the snapshot used by the dashboard service. */
export function toDashboardData(dataset: SyntheticDataset): DashboardData {
  return {
    changes: dataset.changes,
    analysisRuns: dataset.analysisRuns,
    impactNodes: dataset.impactNodes,
    actionRecommendations: dataset.actionRecommendations,
    auditEvents: dataset.auditEvents,
  };
}
