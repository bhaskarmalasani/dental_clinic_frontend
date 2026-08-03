import type { Product } from "@/config/products";
import { STATUS_LABELS, WORKFLOW_STAGES } from "@/config/constants";
import { getTodayIso, addDays } from "@/lib/utils";
import type { CaseStatus, LabCase } from "@/types";

export interface DashboardMetrics {
  activeCases: number;
  overdue: number;
  dueThisWeek: number;
  forDispatch: number;
  urgent: number;
  dueToday: number;
  dueTomorrow: number;
  redoPercent: number;
  newCasesLast24h: number;
}

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
}

function monthKey(date: string) {
  return date.slice(0, 7);
}

function formatMonthLabel(ym: string) {
  const d = new Date(ym + "-01T12:00:00");
  return d.toLocaleDateString("en-NZ", { month: "long" });
}

function getActiveCases(cases: LabCase[]) {
  return cases.filter((c) => c.status !== "ready_for_dispatch" && c.status !== "completed");
}

export function buildDashboardMetrics(cases: LabCase[], today = getTodayIso()): DashboardMetrics {
  const active = getActiveCases(cases);
  const endWeek = addDays(today, 7);

  const monthStart = `${today.slice(0, 7)}-01`;
  const deliveredThisMonth = cases.filter(
    (c) =>
      (c.status === "completed" || c.status === "ready_for_dispatch") &&
      (c.deliveryDate ?? c.dueDate) >= monthStart &&
      (c.deliveryDate ?? c.dueDate) <= today,
  );
  const redoThisMonth = deliveredThisMonth.filter((c) => c.isRemake || (c.redoType && c.redoType !== "no")).length;
  const redoPercent =
    deliveredThisMonth.length > 0 ? Math.round((redoThisMonth / deliveredThisMonth.length) * 100) : 0;

  const windowStart = addDays(today, -1);

  return {
    activeCases: active.length,
    overdue: active.filter((c) => c.dueDate < today).length,
    dueThisWeek: active.filter((c) => c.dueDate >= today && c.dueDate <= endWeek).length,
    forDispatch: cases.filter((c) => c.status === "ready_for_dispatch").length,
    urgent: active.filter((c) => c.priority === "urgent" || c.priority === "rush" || c.priority === "same_day").length,
    dueToday: active.filter((c) => c.dueDate === today).length,
    dueTomorrow: active.filter((c) => c.dueDate === addDays(today, 1)).length,
    newCasesLast24h: cases.filter((c) => c.dateReceived >= windowStart && c.dateReceived <= today).length,
    redoPercent,
  };
}

/** Distinct, semantic fills for the dashboard “Cases by Stage” pie chart. */
const DASHBOARD_STAGE_COLORS: Record<CaseStatus, string> = {
  not_started: "#f59e0b",
  in_progress_model: "#3b82f6",
  in_progress_design: "#8b5cf6",
  in_progress_manufacturing: "#ef4444",
  in_progress_ceramics: "#14b8a6",
  in_process_quality_check: "#ec4899",
  ready_for_dispatch: "#22c55e",
  completed: "#10b981",
};

export function buildCasesByStageChart(cases: LabCase[]): ChartSlice[] {
  const counts = new Map<CaseStatus, number>();
  for (const c of cases) {
    counts.set(c.status, (counts.get(c.status) ?? 0) + 1);
  }
  return WORKFLOW_STAGES.filter((status) => (counts.get(status) ?? 0) > 0)
    .map((status) => ({
      label: STATUS_LABELS[status],
      value: counts.get(status) ?? 0,
      color: DASHBOARD_STAGE_COLORS[status],
    }))
    .sort((a, b) => b.value - a.value);
}

export function buildCasesByProductCategoryChart(
  cases: LabCase[],
  products: Product[],
  getCategoryName: (categoryId: string) => string,
): ChartSlice[] {
  const counts = new Map<string, number>();
  for (const c of cases) {
    const rows = c.jobRows?.filter((r) => r.productId) ?? [];
    const items =
      rows.length > 0
        ? rows
        : c.productId
          ? [{ productId: c.productId }]
          : [];
    for (const row of items) {
      const product = products.find((p) => p.id === row.productId);
      const label = (product?.categoryName ?? getCategoryName(product?.category ?? "")) || "Uncategorised";
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  const colors = ["#0d9488", "#7c3aed", "#f59e0b", "#3b82f6", "#ec4899", "#22c55e", "#ef4444"];
  return [...counts.entries()].map(([label, value], i) => ({
    label,
    value,
    color: colors[i % colors.length],
  }));
}

export function buildUpcomingDeadlines(cases: LabCase[], limit = 6, today = getTodayIso()): LabCase[] {
  return getActiveCases(cases)
    .sort((a, b) => {
      const aOverdue = a.dueDate < today ? 0 : 1;
      const bOverdue = b.dueDate < today ? 0 : 1;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, limit);
}

export function buildMonthlyReceivedChart(cases: LabCase[], months = 7, today = getTodayIso()) {
  const end = new Date(today + "T12:00:00");
  const bars: { label: string; value: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setMonth(d.getMonth() - i);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const value = cases.filter((c) => monthKey(c.dateReceived) === ym).length;
    bars.push({ label: formatMonthLabel(ym), value });
  }
  return bars;
}

export function buildMonthlyRedoChart(cases: LabCase[], months = 7, today = getTodayIso()) {
  const end = new Date(today + "T12:00:00");
  const bars: { label: string; value: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setMonth(d.getMonth() - i);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const value = cases.filter(
      (c) =>
        monthKey(c.dateReceived) === ym &&
        (c.isRemake || (c.redoType && c.redoType !== "no")),
    ).length;
    bars.push({ label: formatMonthLabel(ym), value });
  }
  return bars;
}
