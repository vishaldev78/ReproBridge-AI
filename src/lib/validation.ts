// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Validation (Zod)
// Shared form schemas + a tiny helper that converts safeParse
// issues into a field → error-message map for form rendering.
// ═══════════════════════════════════════════════════════════════

import { z } from "zod";

export const equipmentFormSchema = z.object({
  name: z.string().trim().min(1, "Equipment name is required."),
  category: z.enum(
    ["electrical", "mechanical", "production", "packaging", "cooling", "other"],
    { message: "Select a category." }
  ),
  manufacturer: z.string().trim().min(1, "Manufacturer is required."),
  model: z.string().trim().min(1, "Model number is required."),
  location: z.string().trim().min(1, "Factory location is required."),
  installationDate: z
    .string()
    .min(1, "Installation date is required.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date."),
  operationalStatus: z.enum(
    ["running", "warning", "critical", "maintenance", "offline"],
    { message: "Select an operational status." }
  ),
  lastMaintenanceDate: z.string().nullable().optional(),
  nextMaintenanceDate: z.string().nullable().optional(),
});

export const incidentFormSchema = z.object({
  equipmentId: z.string().min(1, "Select the affected equipment."),
  title: z.string().trim().min(3, "Incident title must be at least 3 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Describe the problem in at least 10 characters."),
  category: z.enum(
    [
      "electrical_failure",
      "mechanical_failure",
      "overheating",
      "vibration",
      "leakage",
      "safety_issue",
      "production_issue",
      "other",
    ],
    { message: "Select an incident category." }
  ),
  severity: z.enum(["low", "medium", "high", "critical"], {
    message: "Select a severity.",
  }),
  status: z.enum(["open", "investigating", "in_progress", "resolved"], {
    message: "Select a status.",
  }),
  reportedBy: z.string().trim().min(1, "Reporter name is required."),
  assignedTo: z.string().trim().optional().or(z.literal("")),
  resolutionNotes: z.string().trim().optional().or(z.literal("")),
});

export const maintenanceFormSchema = z.object({
  equipmentId: z.string().min(1, "Select the equipment to service."),
  title: z.string().trim().min(3, "Maintenance title must be at least 3 characters."),
  description: z.string().trim().min(5, "Describe the work in at least 5 characters."),
  type: z.enum(["preventive", "corrective", "inspection"], {
    message: "Select a maintenance type.",
  }),
  priority: z.enum(["low", "medium", "high", "critical"], {
    message: "Select a priority.",
  }),
  assignedTo: z.string().trim().min(1, "Technician name is required."),
  dueDate: z
    .string()
    .min(1, "Due date is required.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date."),
  status: z.enum(["scheduled", "in_progress", "completed", "overdue"], {
    message: "Select a status.",
  }),
  notes: z.string().trim().optional().or(z.literal("")),
});

export const handoverFormSchema = z.object({
  outgoingSupervisor: z.string().trim().min(1, "Outgoing supervisor is required."),
  incomingSupervisor: z.string().trim().min(1, "Incoming supervisor is required."),
  shiftStart: z.string().min(1, "Shift start time is required."),
  shiftEnd: z.string().min(1, "Shift end time is required."),
  productionNotes: z.string().trim().optional().or(z.literal("")),
  safetyNotes: z.string().trim().optional().or(z.literal("")),
  observations: z.string().trim().optional().or(z.literal("")),
});

export type FieldErrors = Record<string, string>;

/** Run a schema and flatten failures into { field: message }. */
export function validateForm<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: FieldErrors } {
  const result = schema.safeParse(data);
  if (result.success) return { success: true, data: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { success: false, errors };
}
