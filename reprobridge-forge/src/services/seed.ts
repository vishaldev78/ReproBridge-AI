// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Synthetic demo workspace
//
// Every record created here is labeled SYNTHETIC_SEED and the UI
// shows a visible "SYNTHETIC" badge + banner. Purge removes ONLY
// synthetic records — user-created data is never touched.
// Seeding creates RAW tickets only: any intelligence shown on top
// of them comes from REAL AI runs, never pre-baked fake output.
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";
import { recordAudit } from "../common/audit";

interface SeedCase {
  key: string;
  title: string;
  customer: string;
  severity: string;
  product: string;
  productVersion: string;
  daysAgo: number;
  rawText: string;
}

const SEED_CASES: SeedCase[] = [
  {
    key: "SUP-1042",
    title: "CSV export fails with 500 error on workspaces larger than 10k rows",
    customer: "Jane Doe — Acme Corp",
    severity: "P2",
    product: "CloudMetrics",
    productVersion: "2024.6.1",
    daysAgo: 9,
    rawText: `From: jane.doe@acme-corp.io
Subject: Export broken - urgent for quarterly review

Hi team,

We are blocked ahead of our quarterly review. When I export a dashboard to CSV, the job starts and then fails after about two minutes. The UI shows "Export failed - internal error" and we also got a 500 from the API.

Steps we do:
1. Open the Revenue dashboard (workspace "Acme Global", 48,000 rows)
2. Click Export > CSV
3. Wait — job fails at ~2 min with "ExportError: worker timeout after 120s" in the browser network tab

Expected: the CSV downloads like it did last month.
Actual: 500 error, no file. This happens every time on the big workspace; smaller workspaces (a few hundred rows) still export fine.

Request id from the error dialog: req_9f3c81ba77e2
We are on CloudMetrics 2024.6.1 in Chrome 126 on macOS 14.5 (M3 MacBook Pro).
Tried Safari too — same failure.

If it helps, our support token is sk-live-9f3Kk20XcVvBnM4QpL8wZ1aSdE — please don't share it. You can call me at +1 415-555-0132.

Thanks,
Jane`,
  },
  {
    key: "SUP-1043",
    title: "Export job hangs for big boards (worked on 2024.5.9)",
    customer: "Tom Iverson — Northwind Retail",
    severity: "P3",
    product: "CloudMetrics",
    productVersion: "2024.5.9",
    daysAgo: 6,
    rawText: `From: t.iverson@northwind-retail.example
Subject: CSV export stuck

Hello,

Since our workspace grew past ~30k rows, CSV export of the Inventory board starts and then never finishes. It hangs for minutes and eventually fails with "ExportError: worker timeout after 120s".

On CloudMetrics 2024.5.9, Chrome 125, Windows 11 Pro (Dell Latitude).
Expected: CSV file download. Actual: timeout, no file. Request id shown: req_2b81ac41de09

Small boards export fine. Is there a row limit?

Tom`,
  },
  {
    key: "SUP-1044",
    title: "Mobile app crashes immediately after login on iOS 17.4.2",
    customer: "Mark Chen — Brightside Media",
    severity: "P1",
    product: "TaskFlow Pro",
    productVersion: "3.2.1 (iOS)",
    daysAgo: 4,
    rawText: `From: mark@brightside-media.example
Subject: App crashes on open — P1

The TaskFlow Pro iOS app crashes right after login on my iPhone 15 Pro since I updated to 3.2.1. I see the dashboard for a split second, then it closes.

Crash log from Console app:
"NSInvalidArgumentException: unrecognized selector sent to instance 0x2810f4b20 (TaskFlow_WidgetRibbon reloadData)"

Expected: dashboard loads. Actual: app exits to home screen every time.
iOS 17.4.2, iPhone 15 Pro, TaskFlow Pro 3.2.1. Our Android users are fine (same account).
Contact: mark@brightside-media.example or 212-555-0173.

Mark Chen`,
  },
  {
    key: "SUP-1045",
    title: "SSO login loops back to the sign-in page (Azure AD / SAML)",
    customer: "Priya Nair — Helios Health",
    severity: "P2",
    product: "VaultDocs",
    productVersion: "8.1.0",
    daysAgo: 2,
    rawText: `From: priya.nair@helios-health.example
Subject: SSO loop for all users since yesterday

Since yesterday morning our whole org (about 400 users) cannot log in via SSO. After entering Azure AD credentials, we are redirected back to the VaultDocs sign-in page. No error is shown in the browser, but the URL contains:
error=SAMLResponse&reason=audience_mismatch

From our IdP logs: "SAMLResponse audience mismatch (aud=vaultdocs-prod, expected vaultdocs-staging)" — looks like your SAML metadata points at the staging audience?

Expected: login lands in VaultDocs. Actual: endless redirect loop.
VaultDocs 8.1.0, Edge 126, Windows 11 Enterprise.
This is P2 for us — compliance review is on Monday. Reach Priya at priya.nair@helios-health.example.`,
  },
  {
    key: "SUP-1046",
    title: "Dashboard widgets show stale data after a workspace rename",
    customer: "Lena Park — Copperfield Labs",
    severity: "P3",
    product: "InsightBoard",
    productVersion: "5.4.0",
    daysAgo: 1,
    rawText: `From: lena@copperfield-labs.example
Subject: Widgets stuck on old workspace name

Hi,

We renamed our workspace from "Copperfield Alpha" to "Copperfield Labs" three days ago. Since then, several dashboard widgets still show the old workspace name and data stops updating for those widgets (the ones referencing the renamed workspace). Widgets on unaffected workspaces refresh normally.

Expected: widgets follow the rename. Actual: stale name + frozen data until we manually add the widget again.
Trace id from devtools: trace-8811ffc2aa
InsightBoard 5.4.0, Safari 17.4, macOS 14.4.

Lena Park
Copperfield Labs`,
  },
];

export interface SeedResult {
  created: { key: string; id: string }[];
  skipped: number;
}

export async function seedDemoWorkspace(): Promise<SeedResult> {
  const created: { key: string; id: string }[] = [];
  let skipped = 0;

  for (const c of SEED_CASES) {
    const exists = await db.supportCase.findUnique({ where: { key: c.key } });
    if (exists) {
      skipped += 1;
      continue;
    }
    const row = await db.supportCase.create({
      data: {
        key: c.key,
        title: c.title,
        customer: c.customer,
        severity: c.severity,
        product: c.product,
        productVersion: c.productVersion,
        rawText: c.rawText,
        dataSource: "SYNTHETIC_SEED",
        createdAt: new Date(Date.now() - c.daysAgo * 86400000),
      },
    });
    created.push({ key: c.key, id: row.id });
  }

  await recordAudit({
    actor: "system",
    action: "DEMO_SEEDED",
    entityType: "workspace",
    outcome: "OK",
    details: { created: created.map((c) => c.key), skipped, notice: "All seeded records are SYNTHETIC_SEED-labeled demo tickets" },
  });

  return { created, skipped };
}

export async function purgeDemoData(): Promise<{ deleted: number }> {
  const synthetic = await db.supportCase.findMany({ where: { dataSource: "SYNTHETIC_SEED" }, select: { id: true } });
  // Delete in explicit FK order (self-referencing duplicate candidates first)
  for (const c of synthetic) {
    await db.duplicateCandidate.deleteMany({ where: { OR: [{ caseId: c.id }, { similarCaseId: c.id }] } });
  }
  const deleted = await db.supportCase.deleteMany({ where: { dataSource: "SYNTHETIC_SEED" } });
  await recordAudit({
    actor: "user",
    action: "DEMO_PURGED",
    entityType: "workspace",
    outcome: "OK",
    details: { deleted: deleted.count, notice: "Only SYNTHETIC_SEED records were removed" },
  });
  return { deleted: deleted.count };
}

export async function nextCaseKey(): Promise<string> {
  const all = await db.supportCase.findMany({ select: { key: true } });
  let max = 1000;
  for (const c of all) {
    const m = c.key.match(/^SUP-(\d+)$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `SUP-${max + 1}`;
}
