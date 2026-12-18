import { describe, expect, it } from "vitest";
import {
  actionRecommendationSchema,
  analysisRunSchema,
  changeRecordSchema,
  getChangesInputSchema,
  impactNodeSchema,
} from "../src/core/types";

const validChange = {
  id: "chg-test-1",
  title: "Test change",
  description: "Valid test record",
  supplierName: "Bosch",
  componentId: "BC-114",
  category: "DIMENSIONAL",
  effectiveDate: "2026-12-20T00:00:00.000Z",
  status: "DRAFT",
  dataSource: "USER",
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T09:00:00.000Z",
};

describe("changeRecordSchema", () => {
  it("accepts a valid change record", () => {
    const parsed = changeRecordSchema.safeParse(validChange);
    expect(parsed.success).toBe(true);
  });

  it("accepts synthetic data source labels", () => {
    const parsed = changeRecordSchema.safeParse({
      ...validChange,
      dataSource: "SYNTHETIC_SEED",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a missing supplier name", () => {
    const { supplierName: _omitted, ...rest } = validChange;
    const parsed = changeRecordSchema.safeParse(rest);
    expect(parsed.success).toBe(false);
  });

  it("rejects an empty supplier name", () => {
    const parsed = changeRecordSchema.safeParse({ ...validChange, supplierName: "" });
    expect(parsed.success).toBe(false);
  });

  it("rejects an unknown status", () => {
    const parsed = changeRecordSchema.safeParse({ ...validChange, status: "MAYBE" });
    expect(parsed.success).toBe(false);
  });

  it("rejects an unknown category", () => {
    const parsed = changeRecordSchema.safeParse({ ...validChange, category: "MECHANICAL" });
    expect(parsed.success).toBe(false);
  });

  it("rejects an unknown data source", () => {
    const parsed = changeRecordSchema.safeParse({ ...validChange, dataSource: "IMPORT" });
    expect(parsed.success).toBe(false);
  });

  it("rejects an oversized title", () => {
    const parsed = changeRecordSchema.safeParse({ ...validChange, title: "x".repeat(201) });
    expect(parsed.success).toBe(false);
  });
});

describe("analysisRunSchema", () => {
  const validRun = {
    id: "run-1",
    changeId: "chg-001",
    status: "COMPLETE",
    riskLevel: "HIGH",
    confidence: 0.8,
    warnings: "[]",
    generatedAt: "2026-12-02T14:00:00.000Z",
  };

  it("accepts a valid analysis run", () => {
    expect(analysisRunSchema.safeParse(validRun).success).toBe(true);
  });

  it("rejects confidence above 1", () => {
    expect(
      analysisRunSchema.safeParse({ ...validRun, confidence: 1.4 }).success,
    ).toBe(false);
  });

  it("rejects negative confidence", () => {
    expect(
      analysisRunSchema.safeParse({ ...validRun, confidence: -0.1 }).success,
    ).toBe(false);
  });

  it("rejects an unknown risk level", () => {
    expect(
      analysisRunSchema.safeParse({ ...validRun, riskLevel: "CRITICAL" }).success,
    ).toBe(false);
  });

  it("rejects an unknown run status", () => {
    expect(
      analysisRunSchema.safeParse({ ...validRun, status: "QUEUED" }).success,
    ).toBe(false);
  });
});

describe("impactNodeSchema", () => {
  const validNode = {
    id: "nd-1",
    changeId: "chg-001",
    entityType: "jira.issue",
    externalId: "VEH-1421",
    label: "Validation plan",
    severity: "DIRECT",
    confidence: 0.8,
    lastCheckedAt: "2026-12-02T14:00:00.000Z",
  };

  it("accepts a valid impact node", () => {
    expect(impactNodeSchema.safeParse(validNode).success).toBe(true);
  });

  it("rejects an unsupported entity type", () => {
    expect(
      impactNodeSchema.safeParse({ ...validNode, entityType: "email" }).success,
    ).toBe(false);
  });

  it("rejects an unknown severity", () => {
    expect(
      impactNodeSchema.safeParse({ ...validNode, severity: "CRITICAL" }).success,
    ).toBe(false);
  });
});

describe("actionRecommendationSchema", () => {
  const validRec = {
    id: "rec-1",
    analysisId: "run-1",
    actionType: "CREATE_JIRA_REVIEW_TASK",
    title: "Review task",
    description: "Check updated spec",
    owner: "QA Lead (synthetic)",
    status: "PROPOSED",
    jiraIssueKey: null,
    createdAt: "2026-12-02T15:00:00.000Z",
  };

  it("accepts a proposed recommendation without a Jira key", () => {
    expect(actionRecommendationSchema.safeParse(validRec).success).toBe(true);
  });

  it("rejects an unknown action type", () => {
    expect(
      actionRecommendationSchema.safeParse({ ...validRec, actionType: "DELETE_PAGE" })
        .success,
    ).toBe(false);
  });

  it("rejects an unknown status", () => {
    expect(
      actionRecommendationSchema.safeParse({ ...validRec, status: "AUTO_APPROVED" })
        .success,
    ).toBe(false);
  });
});

describe("getChangesInputSchema", () => {
  it("accepts an empty payload", () => {
    expect(getChangesInputSchema.safeParse({}).success).toBe(true);
  });

  it("accepts a valid status filter", () => {
    expect(
      getChangesInputSchema.safeParse({ status: "IN_REVIEW" }).success,
    ).toBe(true);
  });

  it("rejects an invalid status filter", () => {
    expect(getChangesInputSchema.safeParse({ status: "NOPE" }).success).toBe(false);
  });

  it("rejects non-object payloads", () => {
    expect(getChangesInputSchema.safeParse("IN_REVIEW").success).toBe(false);
  });
});
