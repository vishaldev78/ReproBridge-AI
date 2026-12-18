"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — System Settings View
// Local-first data management: versioned JSON export / validated
// import / demo reset, storage status, privacy notice, about.
// ═══════════════════════════════════════════════════════════════

import { useRef } from "react";
import { format } from "date-fns";
import { Database, Download, RotateCcw, ShieldAlert, Upload } from "lucide-react";

import { useApp } from "@/context/AppContext";
import { STORAGE_KEYS } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/nightwatch/shared/primitives";

const STORAGE_KEY_LIST = [
  STORAGE_KEYS.equipment,
  STORAGE_KEYS.incidents,
  STORAGE_KEYS.maintenance,
  STORAGE_KEYS.activities,
  STORAGE_KEYS.handovers,
  STORAGE_KEYS.settings,
];

export function SettingsView() {
  const {
    equipment,
    incidents,
    maintenance,
    activities,
    handovers,
    exportData,
    importData,
    resetDemoData,
  } = useApp();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── Export ──────────────────────────────────────────────
  function handleExport() {
    try {
      const payload = exportData();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `nightwatch-backup-${format(new Date(), "yyyy-MM-dd-HHmm")}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast({
        title: "Backup exported",
        description: `${payload.equipment.length} equipment units and all associated records included (v${payload.version} format).`,
      });
    } catch {
      toast({
        title: "Export failed",
        description: "The backup could not be generated in this browser.",
        variant: "destructive",
      });
    }
  }

  // ─── Import ──────────────────────────────────────────────
  function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset so selecting the same file again still fires onChange.
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const result = importData(text);
      if (result.success && result.imported) {
        toast({
          title: "Backup imported",
          description: `Imported ${result.imported.equipment} equipment, ${result.imported.incidents} incidents, ${result.imported.maintenance} maintenance records, ${result.imported.activities} activities and ${result.imported.handovers} handovers.`,
        });
      } else {
        toast({
          title: "Import failed",
          description:
            result.error ?? "The file is not a valid NightWatch backup.",
          variant: "destructive",
        });
      }
    };
    reader.onerror = () => {
      toast({
        title: "Import failed",
        description: "The selected file could not be read.",
        variant: "destructive",
      });
    };
    reader.readAsText(file);
  }

  // ─── Reset ───────────────────────────────────────────────
  function handleReset() {
    resetDemoData();
    toast({
      title: "Demo data restored",
      description: "The original demo dataset has been loaded into this browser.",
    });
  }

  const storageTiles = [
    { label: "Equipment", value: equipment.length },
    { label: "Incidents", value: incidents.length },
    { label: "Maintenance", value: maintenance.length },
    { label: "Activities", value: activities.length },
    { label: "Handovers", value: handovers.length },
  ];

  return (
    <div className="max-w-3xl space-y-5">
      {/* ─── Data management ───────────────────────────────── */}
      <Card className="nw-card-glow gap-0 border-border/60 bg-[#171722] p-5">
        <SectionHeading
          title="Data Management"
          description="Back up, restore or reset the workspace stored in this browser."
        />

        <div className="mt-4 space-y-5">
          {/* Export */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 sm:max-w-md">
              <p className="text-sm font-medium text-foreground">
                Export backup
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Download every record as a versioned NightWatch JSON backup
                (v1 format).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              className="shrink-0 border-border/60 bg-[#14141f] hover:bg-[#1c1c28] hover:text-foreground"
            >
              <Download className="h-4 w-4" aria-hidden />
              Export JSON
            </Button>
          </div>

          {/* Import */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 sm:max-w-md">
              <p className="text-sm font-medium text-foreground">
                Import backup
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Import a NightWatch backup. The current workspace is replaced
                with the backup contents after validation.
              </p>
            </div>
            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
                tabIndex={-1}
                aria-label="NightWatch backup JSON file"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="border-border/60 bg-[#14141f] hover:bg-[#1c1c28] hover:text-foreground"
              >
                <Upload className="h-4 w-4" aria-hidden />
                Import JSON
              </Button>
            </div>
          </div>

          {/* Reset */}
          <div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 sm:max-w-md">
              <p className="text-sm font-medium text-foreground">
                Reset demo data
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Restores the original demo dataset. All current records in
                this browser will be replaced.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  className="shrink-0"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  Reset Demo Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border/60 bg-[#20202d]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset to demo data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    All current equipment, incidents, maintenance, activity
                    and handover records stored in this browser will be
                    replaced with the demo dataset. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleReset}
                    className="bg-[#EF4444] text-white hover:bg-[#EF4444]/90 focus-visible:ring-[#EF4444]/40"
                  >
                    Reset
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </Card>

      {/* ─── Storage status ────────────────────────────────── */}
      <Card className="nw-card-glow gap-0 border-border/60 bg-[#171722] p-5">
        <SectionHeading
          title="Storage Status"
          description="Live record counts and the localStorage keys backing this workspace."
        />

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {storageTiles.map((tile) => (
            <div
              key={tile.label}
              className="rounded-lg border border-border/50 bg-[#14141f] p-3 text-center"
            >
              <p className="font-mono text-xl font-semibold tabular-nums text-foreground">
                {tile.value}
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                {tile.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-border/50 bg-[#14141f] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Key registry
          </p>
          <ul className="mt-2 space-y-1 font-mono text-[11px] text-muted-foreground">
            {STORAGE_KEY_LIST.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <Database className="h-3 w-3 shrink-0 text-[#A855F7]/70" aria-hidden />
                {key}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {/* ─── Privacy notice ────────────────────────────────── */}
      <Card className="gap-0 border-[#F59E0B]/25 bg-[#F59E0B]/5 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F59E0B]">
              Privacy Notice
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              All records are stored locally in THIS browser via localStorage.
              Data is not synchronized between users, devices, or factory
              sites. Export backups regularly — clearing browser storage
              erases all records.
            </p>
          </div>
        </div>
      </Card>

      {/* ─── About ─────────────────────────────────────────── */}
      <Card className="nw-card-glow gap-0 border-border/60 bg-[#171722] p-5">
        <SectionHeading title="About" />

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="font-bold tracking-widest text-foreground">
              NIGHTWATCH
            </span>
            <span className="rounded-full border border-[#A855F7]/30 bg-[#A855F7]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#c084fc]">
              v2.0
            </span>
          </div>

          <p className="text-xs italic text-[#c084fc]">
            &ldquo;See the Risk. Predict the Failure. Protect the
            Operation.&rdquo;
          </p>

          <p className="text-xs leading-relaxed text-muted-foreground">
            AI-powered industrial intelligence &amp; factory operations
            platform — industrial gothic command center prototype. Health and
            risk indicators are deterministic heuristics computed from
            recorded data; they are not machine-failure predictions.
          </p>

          <p className="text-[10px] text-muted-foreground/70">
            Built for Kiroween 2026 — Costume Contest.
          </p>
        </div>
      </Card>
    </div>
  );
}
