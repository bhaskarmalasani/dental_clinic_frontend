import { STATUS_LABELS, WORKFLOW_STAGES } from "@/config/constants";
import { addDays } from "@/lib/utils";
import type { CaseStatus, LabCase } from "@/types";

function stageIndex(stage: CaseStatus): number {
  return WORKFLOW_STAGES.indexOf(stage);
}

/** Four milestone dates shown in cases table, detail, and calendar. */
export type ScheduleDisplayStage = "order_received" | "design" | "sintering" | "due";

export const SCHEDULE_DATE_COLUMNS: {
  key: ScheduleDisplayStage;
  label: string;
  getValue: (c: LabCase) => string | undefined;
}[] = [
  { key: "order_received", label: "Not Started", getValue: (c) => c.dateReceived },
  { key: "design", label: "Digital Date", getValue: (c) => c.designStartDate },
  { key: "sintering", label: "Ceramic Date", getValue: (c) => c.ceramicStartDate },
  { key: "due", label: "Due Date", getValue: (c) => c.dueDate },
];

export const SCHEDULE_STAGE_LABELS: Record<ScheduleDisplayStage, string> = {
  order_received: "Not Started",
  design: "Digital Date",
  sintering: "Ceramic Date",
  due: "Due",
};

export const SCHEDULE_STAGE_COLORS: Record<
  ScheduleDisplayStage,
  { bg: string; border: string; text: string }
> = {
  order_received: { bg: "#f1f5f9", border: "#cbd5e1", text: "#475569" },
  design: { bg: "#f5f3ff", border: "#c4b5fd", text: "#6d28d9" },
  sintering: { bg: "#fffbeb", border: "#fcd34d", text: "#b45309" },
  due: { bg: "#ecfdf5", border: "#6ee7b7", text: "#047857" },
};

/** Which of the four schedule stages a case is in on a given day (single digital / ceramic dates). */
export function getScheduleStageOnDate(c: LabCase, date: string): ScheduleDisplayStage {
  if (date < c.dateReceived) return "order_received";

  const designStart = c.designHoursRequired > 0 ? c.designStartDate : undefined;
  const ceramicStart = c.ceramicHoursRequired > 0 ? c.ceramicStartDate : undefined;
  const dispatchDay = c.deliveryDate ?? c.dueDate;

  if (designStart && date === designStart) return "design";
  if (ceramicStart && date === ceramicStart) return "sintering";
  if (date === dispatchDay) return "due";
  if (date < (designStart ?? ceramicStart ?? dispatchDay)) return "order_received";

  return "due";
}

export function getCaseScheduleRange(c: LabCase): { start: string; end: string } {
  return { start: c.dateReceived, end: c.deliveryDate ?? c.dueDate };
}

/** Same labels as the cases list / workflow chips. */
export const TIMELINE_STAGE_LABELS: Record<CaseStatus, string> = STATUS_LABELS;

/** Distinct fill colours per status (production calendar cells) — spaced across the colour wheel. */
export const TIMELINE_STAGE_COLORS: Record<
  CaseStatus,
  { bg: string; border: string; text: string }
> = {
  not_started: { bg: "#94a3b8", border: "#64748b", text: "#f8fafc" },
  in_progress_model: { bg: "#2563eb", border: "#1d4ed8", text: "#eff6ff" },
  in_progress_design: { bg: "#9333ea", border: "#7e22ce", text: "#faf5ff" },
  in_progress_manufacturing: { bg: "#e11d48", border: "#be123c", text: "#fff1f2" },
  in_progress_ceramics: { bg: "#0d9488", border: "#0f766e", text: "#f0fdfa" },
  in_process_quality_check: { bg: "#c026d3", border: "#a21caf", text: "#fdf4ff" },
  ready_for_dispatch: { bg: "#16a34a", border: "#15803d", text: "#ecfdf5" },
  completed: { bg: "#334155", border: "#1e293b", text: "#f8fafc" },
};

function getCompletedDate(c: LabCase): string | undefined {
  const completed = c.workflowLog?.find((e) => e.stage === "completed");
  if (completed) return completed.completedAt.slice(0, 10);
  if (c.status === "completed") return c.deliveryDate ?? c.dueDate;
  return undefined;
}

/** Quality-check milestone — use stored date or infer from production schedule. */
function getQualityCheckDate(c: LabCase): string | undefined {
  if (c.qcDate) return c.qcDate;
  const dispatch = c.deliveryDate ?? c.dueDate;
  const lastProduction = c.ceramicStartDate ?? c.millingDate ?? c.designStartDate;
  if (!lastProduction || dispatch <= lastProduction) return undefined;
  const qcDate = addDays(lastProduction, 1);
  if (qcDate >= dispatch) return undefined;
  return qcDate;
}

/** Single-day status milestones for the production calendar (no continuous bars). */
export function getCaseTimelineMilestones(c: LabCase): { date: string; stage: CaseStatus }[] {
  const dispatch = c.deliveryDate ?? c.dueDate;
  const items: { date: string; stage: CaseStatus }[] = [];

  items.push({ date: c.dateReceived, stage: "not_started" });

  if (c.modelDate) {
    items.push({ date: c.modelDate, stage: "in_progress_model" });
  }

  if (c.designHoursRequired > 0 && c.designStartDate) {
    items.push({ date: c.designStartDate, stage: "in_progress_design" });
  }

  if (c.millingDate) {
    items.push({ date: c.millingDate, stage: "in_progress_manufacturing" });
  }

  if (c.ceramicHoursRequired > 0 && c.ceramicStartDate) {
    items.push({ date: c.ceramicStartDate, stage: "in_progress_ceramics" });
  }

  const qcDate = getQualityCheckDate(c);
  if (qcDate) items.push({ date: qcDate, stage: "in_process_quality_check" });

  if (c.status === "completed") {
    const completedDate = getCompletedDate(c) ?? dispatch;
    items.push({ date: completedDate, stage: "completed" });
  } else {
    items.push({ date: dispatch, stage: "ready_for_dispatch" });
  }

  const byDate = new Map<string, CaseStatus>();
  for (const item of items) {
    const existing = byDate.get(item.date);
    if (!existing || stageIndex(item.stage) >= stageIndex(existing)) {
      byDate.set(item.date, item.stage);
    }
  }

  return [...byDate.entries()]
    .map(([date, stage]) => ({ date, stage }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Returns a status only on milestone dates — otherwise null (empty cell). */
export function getTimelineMilestoneOnDate(c: LabCase, date: string): CaseStatus | null {
  const hit = getCaseTimelineMilestones(c).find((m) => m.date === date);
  return hit?.stage ?? null;
}

export function scheduleTimelineLegend() {
  return WORKFLOW_STAGES.map((stage) => ({
    stage,
    label: STATUS_LABELS[stage],
    short: STATUS_LABELS[stage],
    colors: TIMELINE_STAGE_COLORS[stage],
  }));
}
