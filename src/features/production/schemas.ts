import { z } from "zod";

import type { BadgeTone } from "@/components/ui/badge";

export type JobStatus = "planned" | "in_progress" | "on_hold" | "completed" | "cancelled";

export const JOB_STATUS: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  planned: { label: "Planned", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  on_hold: { label: "On hold", tone: "warn" },
  completed: { label: "Completed", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** Moves offered on a job card; the database checks them again (and the production gate). */
export const JOB_MOVES: Record<JobStatus, { to: JobStatus; label: string }[]> = {
  planned: [
    { to: "in_progress", label: "Start job" },
    { to: "on_hold", label: "Put on hold" },
    { to: "cancelled", label: "Cancel job" },
  ],
  in_progress: [
    { to: "completed", label: "Mark completed" },
    { to: "on_hold", label: "Put on hold" },
    { to: "cancelled", label: "Cancel job" },
  ],
  on_hold: [
    { to: "in_progress", label: "Resume" },
    { to: "cancelled", label: "Cancel job" },
  ],
  completed: [{ to: "in_progress", label: "Rework (reopen job)" }],
  cancelled: [],
};

export const QC_RESULT: Record<string, { label: string; tone: BadgeTone }> = {
  pass: { label: "Passed", tone: "ok" },
  fail: { label: "Failed", tone: "danger" },
  rework: { label: "Needs rework", tone: "warn" },
};

const date = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a date.");
const qty = (label: string, allowEmpty = true) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/,/g, ""))
    .refine((v) => (allowEmpty && v === "") || /^\d{1,11}(\.\d{1,3})?$/.test(v), {
      message: `Enter ${label} as a number.`,
    });

export const jobSchema = z
  .object({
    quantity: qty("the quantity").refine((v) => v === "" || Number(v) > 0, {
      message: "Enter a quantity above zero.",
    }),
    route: z.enum(["in_house", "partner"]),
    partnerId: z.string().trim(),
    instructions: z.string().trim().max(10000, "Keep instructions under 10,000 characters."),
    plannedStart: date,
    plannedDue: date,
    assignedTo: z.string().trim(),
  })
  .refine((j) => j.route === "in_house" || j.partnerId !== "", {
    path: ["partnerId"],
    message: "Choose the partner doing this job.",
  })
  .refine((j) => !j.plannedStart || !j.plannedDue || j.plannedDue >= j.plannedStart, {
    path: ["plannedDue"],
    message: "The due date cannot be before the start date.",
  });

export const qcSchema = z
  .object({
    result: z.enum(["pass", "fail", "rework"]),
    checklist: z.string().trim().max(4000, "Keep the checklist under 4,000 characters."),
    inspected: qty("the quantity inspected"),
    rejected: qty("the quantity rejected"),
    notes: z.string().trim().max(5000, "Keep notes under 5,000 characters."),
  })
  .refine((q) => q.result === "pass" || q.notes !== "", {
    path: ["notes"],
    message: "Say what was wrong.",
  })
  .refine((q) => !q.inspected || !q.rejected || Number(q.rejected) <= Number(q.inspected), {
    path: ["rejected"],
    message: "Rejected cannot be more than inspected.",
  });

/** "One check per line" → stored as [{item}] (the checklist itself is open question Q10). */
export const checklistFromText = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((item) => ({ item: item.slice(0, 200) }));

export const partnerSchema = z.object({
  name: z.string().trim().min(1, "Enter the partner's name.").max(200),
  contactName: z.string().trim().max(200),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\+?[0-9 ()-]{6,32}$/.test(v), "Enter a phone number."),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter an email address."),
  capabilities: z.string().trim().max(4000),
});
