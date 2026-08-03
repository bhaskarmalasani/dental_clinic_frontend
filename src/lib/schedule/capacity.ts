import { getCeramicCapacity, getDigitalCapacity, isProductionScheduleDay, isWorkingDay, nextProductionScheduleDay, previousProductionScheduleDay, snapToProductionScheduleDayOnOrAfter, snapToProductionScheduleDayOnOrBefore, type LabConfig } from "@/config/lab";
import { technicianNameForDepartment } from "@/lib/cases";
import { getDayAvailabilityStatus, getTechnicianAvailableHours, type DayAvailabilityStatus } from "@/lib/schedule/technicianAvailability";
import { toDateInputValue } from "@/lib/utils";
import {
  WORKFLOW_STEP_NAMES,
  type ProductStepHours,
  type WorkflowStep,
} from "@/config/workflow";
import type { LabCase, TechDepartment, TechnicianAvailabilityEvent, User } from "@/types";

export const DIGITAL_STATUSES = new Set<LabCase["status"]>([
  "not_started",
  "in_progress_model",
  "in_progress_design",
  "in_progress_manufacturing",
]);
export const CERAMIC_STATUSES = new Set<LabCase["status"]>([
  "in_progress_ceramics",
  "in_process_quality_check",
]);

export function hoursOnDate(
  c: LabCase,
  date: string,
  dept: TechDepartment,
  config: LabConfig,
): number {
  if (c.status === "completed" || c.status === "ready_for_dispatch") return 0;
  if (!isWorkingDay(new Date(date + "T12:00:00"), config)) return 0;

  if (dept === "digital") {
    if (!c.designStartDate || date !== c.designStartDate || c.designHoursRequired <= 0) return 0;
    return c.designHoursRequired;
  }

  if (!c.ceramicStartDate || date !== c.ceramicStartDate || c.ceramicHoursRequired <= 0) return 0;
  return c.ceramicHoursRequired;
}

export function departmentHoursOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  config: LabConfig,
): number {
  const total = cases.reduce((s, c) => s + hoursOnDate(c, date, dept, config), 0);
  return Math.round(total * 10) / 10;
}

export function departmentCaseCountOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  config: LabConfig,
): number {
  return cases.filter((c) => hoursOnDate(c, date, dept, config) > 0).length;
}

export interface DayCaseHours {
  id: string;
  caseNumber: string;
  hours: number;
  technicianName?: string;
  caseData: LabCase;
}

export function departmentCasesOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  config: LabConfig,
): DayCaseHours[] {
  return cases
    .map((c) => ({
      id: c.id,
      caseNumber: c.caseNumber,
      hours: hoursOnDate(c, date, dept, config),
      technicianName: technicianNameForDepartment(c, dept),
      caseData: c,
    }))
    .filter((x) => x.hours > 0)
    .sort((a, b) => a.caseNumber.localeCompare(b.caseNumber));
}

export function bookedHoursForTech(
  cases: LabCase[],
  techName: string,
  date: string,
  dept: TechDepartment,
  config: LabConfig,
): number {
  const total = cases
    .filter((c) => technicianNameForDepartment(c, dept) === techName)
    .reduce((s, c) => s + hoursOnDate(c, date, dept, config), 0);
  return Math.round(total * 10) / 10;
}

export function caseHoursForTech(c: LabCase, dept: TechDepartment): number {
  if (dept === "digital" && DIGITAL_STATUSES.has(c.status)) return c.designHoursRequired;
  if (dept === "ceramic" && CERAMIC_STATUSES.has(c.status)) return c.ceramicHoursRequired;
  return 0;
}

export type CapacityLevel = "good" | "full" | "over";

export interface DayTechnicianLoad {
  techId: string;
  techName: string;
  department: TechDepartment;
  booked: number;
  capacity: number;
  level: CapacityLevel;
  cases: DayCaseHours[];
}

export interface DayDepartmentLoad {
  date: string;
  digitalCount: number;
  ceramicCount: number;
  digitalHours: number;
  ceramicHours: number;
  digitalCapacity: number;
  ceramicCapacity: number;
  digitalTechCount: number;
  ceramicTechCount: number;
  hoursPerTech: number;
  digitalLevel: CapacityLevel;
  ceramicLevel: CapacityLevel;
  digitalCases: DayCaseHours[];
  ceramicCases: DayCaseHours[];
  digitalTechnicians: DayTechnicianLoad[];
  ceramicTechnicians: DayTechnicianLoad[];
  /** Set when viewing a single technician — drives week off / leave / holiday labels. */
  technicianStatus?: DayAvailabilityStatus;
}

function levelFor(used: number, capacity: number): CapacityLevel {
  if (capacity <= 0) return "good";
  if (used <= 0) return "good";
  if (used > capacity) return "over";
  if (used >= capacity * 0.85) return "full";
  return "good";
}

export function buildMonthCapacityDays(
  dates: string[],
  cases: LabCase[],
  config: LabConfig,
): DayDepartmentLoad[] {
  const digitalCap = getDigitalCapacity(config);
  const ceramicCap = getCeramicCapacity(config);

  return dates.map((date) => {
    const digitalHours = departmentHoursOnDate(cases, date, "digital", config);
    const ceramicHours = departmentHoursOnDate(cases, date, "ceramic", config);
    const digitalCount = departmentCaseCountOnDate(cases, date, "digital", config);
    const ceramicCount = departmentCaseCountOnDate(cases, date, "ceramic", config);

    return {
      date,
      digitalCount,
      ceramicCount,
      digitalHours,
      ceramicHours,
      digitalCapacity: digitalCap,
      ceramicCapacity: ceramicCap,
      digitalTechCount: config.digitalTechs,
      ceramicTechCount: config.ceramicTechs,
      hoursPerTech: config.hoursPerDay,
      digitalLevel: levelFor(digitalHours, digitalCap),
      ceramicLevel: levelFor(ceramicHours, ceramicCap),
      digitalCases: departmentCasesOnDate(cases, date, "digital", config),
      ceramicCases: departmentCasesOnDate(cases, date, "ceramic", config),
      digitalTechnicians: [],
      ceramicTechnicians: [],
    };
  });
}

export interface DayWorkloadLoad {
  date: string;
  caseCount: number;
  bookedHours: number;
  totalCapacity: number;
  level: CapacityLevel;
  cases: DayCaseHours[];
}

function dailyHoursPerTechnician(config: LabConfig): number {
  return Math.round(config.hoursPerDay > 0 ? config.hoursPerDay : 8);
}

export const CAPACITY_LEVEL_COLORS: Record<CapacityLevel, string> = {
  good: "#22c55e",
  full: "#eab308",
  over: "#ef4444",
};

/** Pastel swatches for capacity legend — aligned with CAPACITY_LEVEL_COLORS. */
export const CAPACITY_LEVEL_THEMES: Record<CapacityLevel, { bg: string; border: string; text: string }> = {
  good: { bg: "#ecfdf5", border: "#86efac", text: CAPACITY_LEVEL_COLORS.good },
  full: { bg: "#fefce8", border: "#fde047", text: CAPACITY_LEVEL_COLORS.full },
  over: { bg: "#fef2f2", border: "#f87171", text: CAPACITY_LEVEL_COLORS.over },
};

const INACTIVE_CASE_STATUSES = new Set<LabCase["status"]>(["completed", "ready_for_dispatch"]);

const WORKFLOW_STEP_DATE: Record<"model" | "design" | "milling" | "ceramic" | "qc", (c: LabCase) => string | undefined> = {
  model: (c) => c.modelDate,
  design: (c) => c.designStartDate,
  milling: (c) => c.millingDate,
  ceramic: (c) => c.ceramicStartDate,
  qc: (c) => c.qcDate,
};

function stepDateOnCase(c: LabCase, step: keyof typeof WORKFLOW_STEP_DATE): string {
  return toDateInputValue(WORKFLOW_STEP_DATE[step](c));
}

function isStepOnScheduleDate(c: LabCase, step: keyof typeof WORKFLOW_STEP_DATE, date: string): boolean {
  const stepDate = stepDateOnCase(c, step);
  const target = toDateInputValue(date);
  return !!stepDate && !!target && stepDate === target;
}

function designOnlyHours(c: LabCase): number {
  const milling = c.millingHoursRequired ?? 0;
  const legacy = c.designHoursRequired ?? 0;
  if (milling > 0 && legacy >= milling) return Math.max(0, legacy - milling);
  return legacy;
}

function ceramicOnlyHours(c: LabCase): number {
  const qc = c.qcHoursRequired ?? 0;
  const legacy = c.ceramicHoursRequired ?? 0;
  if (qc > 0 && legacy >= qc) return Math.max(0, legacy - qc);
  return legacy;
}

function designStepHours(c: LabCase): number {
  const legacy = c.designHoursRequired ?? 0;
  const milling = c.millingHoursRequired ?? 0;
  const model = c.modelHoursRequired ?? 0;
  if (c.millingDate && c.millingDate !== c.designStartDate) {
    const split = legacy - milling - (c.modelDate === c.designStartDate ? model : 0);
    return split > 0 ? split : legacy > 0 && legacy !== milling ? legacy : 0;
  }
  if (c.modelDate && c.modelDate !== c.designStartDate) {
    const split = legacy - milling - model;
    return split > 0 ? split : legacy > 0 ? legacy : 0;
  }
  return legacy;
}

function modelStepHours(c: LabCase): number {
  const model = c.modelHoursRequired ?? 0;
  if (model > 0) return model;
  if (!c.modelDate) return 0;

  const legacy = c.designHoursRequired ?? 0;
  const milling = c.millingHoursRequired ?? 0;
  const designOnly = designStepHours(c);

  if (c.designStartDate && c.designStartDate !== c.modelDate) {
    const remainder = legacy - milling - designOnly;
    if (remainder > 0) return remainder;
    if (legacy > 0) return Math.max(1, legacy - milling - designOnly);
  }
  if (c.millingDate && c.millingDate !== c.modelDate && legacy > milling) {
    return Math.max(1, legacy - milling - designOnly);
  }
  return 0;
}

function ceramicStepHours(c: LabCase): number {
  const legacy = c.ceramicHoursRequired ?? 0;
  const qc = c.qcHoursRequired ?? 0;
  if (c.qcDate && c.qcDate !== c.ceramicStartDate) {
    const split = legacy - qc;
    return split > 0 ? split : legacy > 0 ? legacy : 0;
  }
  return legacy;
}

function workflowStepHoursForCase(c: LabCase, step: WorkflowStep): number {
  const model = c.modelHoursRequired ?? 0;
  const milling = c.millingHoursRequired ?? 0;
  const qc = c.qcHoursRequired ?? 0;

  switch (step) {
    case "model":
      return model > 0 ? model : modelStepHours(c);
    case "design": {
      const split = designOnlyHours(c);
      return split > 0 ? split : designStepHours(c);
    }
    case "milling":
      return milling;
    case "ceramic": {
      const split = ceramicOnlyHours(c);
      return split > 0 ? split : ceramicStepHours(c);
    }
    case "qc":
      return qc;
    default:
      return 0;
  }
}

function workflowStepHoursOnDate(c: LabCase, date: string, dept: TechDepartment, config: LabConfig): number {
  if (INACTIVE_CASE_STATUSES.has(c.status)) return 0;
  if (!isWorkingDay(new Date(date + "T12:00:00"), config)) return 0;

  const steps = (dept === "digital" ? ["model", "design", "milling"] : ["ceramic", "qc"]) as Array<
    keyof typeof WORKFLOW_STEP_DATE
  >;
  let total = 0;

  for (const step of steps) {
    if (isStepOnScheduleDate(c, step, date)) {
      total += workflowStepHoursForCase(c, step);
    }
  }

  if (dept === "digital" && isStepOnScheduleDate(c, "design", date) && !c.modelDate && !c.millingDate) {
    total = Math.max(total, c.designHoursRequired ?? 0);
  }
  if (dept === "ceramic" && isStepOnScheduleDate(c, "ceramic", date) && !c.qcDate) {
    total = Math.max(total, c.ceramicHoursRequired ?? 0);
  }

  return total;
}

export function departmentWorkflowHoursOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  config: LabConfig,
  excludeCaseId?: string,
): number {
  const total = cases
    .filter((c) => c.id !== excludeCaseId)
    .reduce((sum, c) => sum + workflowStepHoursOnDate(c, date, dept, config), 0);
  return Math.round(total * 10) / 10;
}

function isTechAssignedToStep(
  c: LabCase,
  step: WorkflowStep,
  tech: { id: string; name: string },
): boolean {
  const assigned = c.workflowTechnicians?.[step];
  if (assigned?.id && assigned.id === tech.id) return true;
  if (assigned?.name && assigned.name.trim().toLowerCase() === tech.name.trim().toLowerCase()) return true;
  if (assigned?.id || assigned?.name) return false;
  if (step === "model" || step === "design" || step === "milling") {
    return c.digitalTechnicianId === tech.id || c.digitalTechnicianName === tech.name;
  }
  if (step === "ceramic" || step === "qc") {
    return c.ceramicTechnicianId === tech.id || c.ceramicTechnicianName === tech.name;
  }
  return false;
}

const TECHNICIAN_WORKFLOW_STEPS: Array<keyof typeof WORKFLOW_STEP_DATE> = [
  "model",
  "design",
  "milling",
  "ceramic",
  "qc",
];

/** Hours booked for a technician on a date from per-step case assignments. */
export function technicianHoursOnDate(
  c: LabCase,
  tech: { id: string; name: string },
  date: string,
  config: LabConfig,
): number {
  if (INACTIVE_CASE_STATUSES.has(c.status)) return 0;
  if (!isWorkingDay(new Date(date + "T12:00:00"), config)) return 0;

  let total = 0;
  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (!isStepOnScheduleDate(c, step, date) || !isTechAssignedToStep(c, step, tech)) continue;
    total += workflowStepHoursForCase(c, step);
  }

  if (
    !c.modelDate &&
    !c.millingDate &&
    isStepOnScheduleDate(c, "design", date) &&
    (c.digitalTechnicianId === tech.id || c.digitalTechnicianName === tech.name)
  ) {
    total = Math.max(total, c.designHoursRequired ?? 0);
  }
  if (
    !c.qcDate &&
    isStepOnScheduleDate(c, "ceramic", date) &&
    (c.ceramicTechnicianId === tech.id || c.ceramicTechnicianName === tech.name)
  ) {
    total = Math.max(total, c.ceramicHoursRequired ?? 0);
  }

  return total;
}

/** Workflow step name(s) for a technician on a case date (e.g. Design, Ceramic). */
export function technicianStepLabelsOnDate(
  c: LabCase,
  tech: { id: string; name: string },
  date: string,
): string {
  const steps: WorkflowStep[] = [];

  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (isStepOnScheduleDate(c, step, date) && isTechAssignedToStep(c, step, tech)) {
      steps.push(step);
    }
  }

  if (
    steps.length === 0 &&
    !c.modelDate &&
    !c.millingDate &&
    isStepOnScheduleDate(c, "design", date) &&
    (c.digitalTechnicianId === tech.id || c.digitalTechnicianName === tech.name)
  ) {
    steps.push("design");
  }
  if (
    steps.length === 0 &&
    !c.qcDate &&
    isStepOnScheduleDate(c, "ceramic", date) &&
    (c.ceramicTechnicianId === tech.id || c.ceramicTechnicianName === tech.name)
  ) {
    steps.push("ceramic");
  }

  return [...new Set(steps)].map((step) => WORKFLOW_STEP_NAMES[step]).join(", ");
}

export interface TechnicianStageAssignment {
  step: WorkflowStep;
  hours: number;
}

/** Each workflow stage scheduled on a date for a technician (one entry per step).
 * Day calendar shows stages by date even when the case is completed / ready for dispatch.
 */
export function technicianStageAssignmentsOnDate(
  c: LabCase,
  tech: { id: string; name: string },
  date: string,
  _config: LabConfig,
): TechnicianStageAssignment[] {
  const assignments: TechnicianStageAssignment[] = [];

  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (!isStepOnScheduleDate(c, step, date) || !isTechAssignedToStep(c, step, tech)) continue;
    const hours = workflowStepHoursForCase(c, step);
    assignments.push({ step, hours });
  }

  if (
    assignments.length === 0 &&
    !c.modelDate &&
    !c.millingDate &&
    isStepOnScheduleDate(c, "design", date) &&
    (c.digitalTechnicianId === tech.id || c.digitalTechnicianName === tech.name)
  ) {
    assignments.push({ step: "design", hours: c.designHoursRequired ?? 0 });
  }
  if (
    assignments.length === 0 &&
    !c.qcDate &&
    isStepOnScheduleDate(c, "ceramic", date) &&
    (c.ceramicTechnicianId === tech.id || c.ceramicTechnicianName === tech.name)
  ) {
    assignments.push({ step: "ceramic", hours: c.ceramicHoursRequired ?? 0 });
  }

  return assignments;
}

export function bookedHoursForTechByAssignment(
  cases: LabCase[],
  tech: { id: string; name: string },
  date: string,
  config: LabConfig,
): number {
  const total = cases.reduce((sum, c) => sum + technicianHoursOnDate(c, tech, date, config), 0);
  return Math.round(total * 10) / 10;
}

/** Capacity on a date, including auto extra days when the tech has committed case work. */
export function technicianCapacityOnDate(
  cases: LabCase[],
  tech: User,
  date: string,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
): number {
  const committed = bookedHoursForTechByAssignment(cases, tech, date, config);
  return getTechnicianAvailableHours(tech, date, config, events, committed);
}

function caseWorkloadHoursOnDate(c: LabCase, date: string, config: LabConfig): number {
  if (INACTIVE_CASE_STATUSES.has(c.status)) return 0;
  if (!isWorkingDay(new Date(date + "T12:00:00"), config)) return 0;

  let total = 0;
  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (isStepOnScheduleDate(c, step, date)) total += workflowStepHoursForCase(c, step);
  }

  if (!c.modelDate && !c.millingDate && isStepOnScheduleDate(c, "design", date)) {
    total = Math.max(total, c.designHoursRequired ?? 0);
  }
  if (!c.qcDate && isStepOnScheduleDate(c, "ceramic", date)) {
    total = Math.max(total, c.ceramicHoursRequired ?? 0);
  }

  return total;
}

function technicianNamesForCaseOnDate(c: LabCase, date: string): string {
  const names = new Set<string>();

  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (WORKFLOW_STEP_DATE[step](c) !== date) continue;
    const assigned = c.workflowTechnicians?.[step];
    if (assigned?.name) {
      names.add(assigned.name);
      continue;
    }
    if (step === "model" || step === "design" || step === "milling") {
      if (c.digitalTechnicianName) names.add(c.digitalTechnicianName);
    } else if (c.ceramicTechnicianName) {
      names.add(c.ceramicTechnicianName);
    }
  }

  if (!c.modelDate && !c.millingDate && c.designStartDate === date && c.digitalTechnicianName) {
    names.add(c.digitalTechnicianName);
  }
  if (!c.qcDate && c.ceramicStartDate === date && c.ceramicTechnicianName) {
    names.add(c.ceramicTechnicianName);
  }

  return [...names].join(", ");
}

function casesWithWorkloadOnDate(cases: LabCase[], date: string, config: LabConfig): DayCaseHours[] {
  return cases
    .map((c) => ({
      id: c.id,
      caseNumber: c.caseNumber,
      hours: caseWorkloadHoursOnDate(c, date, config),
      technicianName: technicianNamesForCaseOnDate(c, date),
      caseData: c,
    }))
    .filter((x) => x.hours > 0)
    .sort((a, b) => a.caseNumber.localeCompare(b.caseNumber));
}

function getAssignedTechnicianForStep(
  c: LabCase,
  step: WorkflowStep,
): { id: string; name: string } | null {
  const assigned = c.workflowTechnicians?.[step];
  if (assigned?.id || assigned?.name) {
    return { id: assigned.id ?? "", name: assigned.name ?? "" };
  }
  if (step === "model" || step === "design" || step === "milling") {
    if (c.digitalTechnicianId || c.digitalTechnicianName) {
      return { id: c.digitalTechnicianId ?? "", name: c.digitalTechnicianName ?? "" };
    }
  }
  if (step === "ceramic" || step === "qc") {
    if (c.ceramicTechnicianId || c.ceramicTechnicianName) {
      return { id: c.ceramicTechnicianId ?? "", name: c.ceramicTechnicianName ?? "" };
    }
  }
  return null;
}

function technicianDepartment(
  assigned: { id: string; name: string },
  technicians: User[],
): TechDepartment {
  if (assigned.id) {
    const match = technicians.find((t) => t.id === assigned.id);
    if (match?.department) return match.department;
  }
  if (assigned.name) {
    const match = technicians.find((t) => t.name === assigned.name);
    if (match?.department) return match.department;
  }
  return "digital";
}

function technicianNamesForDepartmentOnDate(
  c: LabCase,
  date: string,
  dept: TechDepartment,
  technicians: User[],
): string {
  const names = new Set<string>();

  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    if (WORKFLOW_STEP_DATE[step](c) !== date) continue;
    const assigned = getAssignedTechnicianForStep(c, step);
    if (!isAssignedTechnician(assigned) || technicianDepartment(assigned, technicians) !== dept) continue;
    if (assigned.name) names.add(assigned.name);
  }

  if (
    dept === "digital" &&
    !c.modelDate &&
    !c.millingDate &&
    c.designStartDate === date &&
    c.digitalTechnicianName
  ) {
    const assigned = getAssignedTechnicianForStep(c, "design");
    if (isAssignedTechnician(assigned) && technicianDepartment(assigned, technicians) === "digital") {
      names.add(c.digitalTechnicianName);
    }
  }
  if (dept === "ceramic" && !c.qcDate && c.ceramicStartDate === date && c.ceramicTechnicianName) {
    const assigned = getAssignedTechnicianForStep(c, "ceramic");
    if (isAssignedTechnician(assigned) && technicianDepartment(assigned, technicians) === "ceramic") {
      names.add(c.ceramicTechnicianName);
    }
  }

  return [...names].join(", ");
}

function isAssignedTechnician(assigned: { id: string; name: string } | null | undefined): assigned is {
  id: string;
  name: string;
} {
  if (!assigned) return false;
  return Boolean(assigned.id?.trim() || assigned.name?.trim());
}

function caseDepartmentAssignmentHoursOnDate(
  c: LabCase,
  date: string,
  dept: TechDepartment,
  technicians: User[],
  config: LabConfig,
): number {
  if (INACTIVE_CASE_STATUSES.has(c.status)) return 0;
  if (!isWorkingDay(new Date(date + "T12:00:00"), config)) return 0;

  let total = 0;
  for (const step of TECHNICIAN_WORKFLOW_STEPS) {
    const stepDate = WORKFLOW_STEP_DATE[step](c);
    if (stepDate !== date) continue;
    const assigned = getAssignedTechnicianForStep(c, step);
    if (!isAssignedTechnician(assigned)) continue;
    if (technicianDepartment(assigned, technicians) !== dept) continue;
    total += workflowStepHoursForCase(c, step);
  }

  if (dept === "digital" && !c.modelDate && !c.millingDate && c.designStartDate === date) {
    const assigned = getAssignedTechnicianForStep(c, "design");
    if (isAssignedTechnician(assigned) && technicianDepartment(assigned, technicians) === "digital") {
      total = Math.max(total, designStepHours(c));
    }
  }
  if (dept === "ceramic" && !c.qcDate && c.ceramicStartDate === date) {
    const assigned = getAssignedTechnicianForStep(c, "ceramic");
    if (isAssignedTechnician(assigned) && technicianDepartment(assigned, technicians) === "ceramic") {
      total = Math.max(total, ceramicStepHours(c));
    }
  }

  return total;
}

function casesForDepartmentOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  technicians: User[],
  config: LabConfig,
): DayCaseHours[] {
  return cases
    .map((c) => ({
      id: c.id,
      caseNumber: c.caseNumber,
      hours: caseDepartmentAssignmentHoursOnDate(c, date, dept, technicians, config),
      technicianName: technicianNamesForDepartmentOnDate(c, date, dept, technicians),
      caseData: c,
    }))
    .filter((x) => x.hours > 0)
    .sort((a, b) => a.caseNumber.localeCompare(b.caseNumber));
}

/** Booked hours for a department on a date — sum of each technician's workload (matches /workload). */
export function departmentBookedHoursOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  technicians: User[],
  config: LabConfig,
): number {
  const deptTechs = technicians.filter(
    (t) => t.role === "technician" && t.active && (t.department ?? "digital") === dept,
  );
  const total = deptTechs.reduce(
    (sum, tech) => sum + bookedHoursForTechByAssignment(cases, tech, date, config),
    0,
  );
  return Math.round(total * 10) / 10;
}

/** Booked hours for a department on a date (sum per-step hours by technician type). */
export function departmentAssignmentHoursOnDate(
  cases: LabCase[],
  date: string,
  dept: TechDepartment,
  technicians: User[],
  config: LabConfig,
  excludeCaseId?: string,
): number {
  const filtered = cases.filter((c) => c.id !== excludeCaseId);
  const total = filtered.reduce(
    (sum, c) => sum + caseDepartmentAssignmentHoursOnDate(c, date, dept, technicians, config),
    0,
  );
  return Math.round(total * 10) / 10;
}

function casesForTechnicianOnDate(
  cases: LabCase[],
  date: string,
  tech: User,
  config: LabConfig,
): DayCaseHours[] {
  return cases
    .map((c) => ({
      id: c.id,
      caseNumber: c.caseNumber,
      hours: technicianHoursOnDate(c, tech, date, config),
      technicianName: tech.name,
      caseData: c,
    }))
    .filter((x) => x.hours > 0)
    .sort((a, b) => a.caseNumber.localeCompare(b.caseNumber));
}

function uniqueCaseCountFromLoads(techLoads: DayTechnicianLoad[]): number {
  const ids = new Set<string>();
  for (const load of techLoads) {
    for (const item of load.cases) ids.add(item.id);
  }
  return ids.size;
}

function buildTechnicianLoadsForDate(
  techs: User[],
  department: TechDepartment,
  date: string,
  cases: LabCase[],
  config: LabConfig,
  events: TechnicianAvailabilityEvent[],
): DayTechnicianLoad[] {
  return techs.map((tech) => {
    const booked = bookedHoursForTechByAssignment(cases, tech, date, config);
    const capacity = getTechnicianAvailableHours(tech, date, config, events, booked);
    return {
      techId: tech.id,
      techName: tech.name,
      department,
      booked,
      capacity,
      level: capacity > 0 ? levelFor(booked, capacity) : "good",
      cases: casesForTechnicianOnDate(cases, date, tech, config),
    };
  });
}

function buildFilteredTechnicianDayLoad(
  filterTech: User,
  date: string,
  cases: LabCase[],
  config: LabConfig,
  events: TechnicianAvailabilityEvent[],
  hoursPerTech: number,
): DayDepartmentLoad {
  const dept = (filterTech.department ?? "digital") as TechDepartment;
  const techLoads = buildTechnicianLoadsForDate([filterTech], dept, date, cases, config, events);
  const load = techLoads[0];
  const technicianStatus = getDayAvailabilityStatus(filterTech, date, config, events, load.booked);
  const caseCount = uniqueCaseCountFromLoads(techLoads);
  const emptyDept = {
    count: 0,
    hours: 0,
    capacity: 0,
    level: "good" as CapacityLevel,
    cases: [] as DayCaseHours[],
    technicians: [] as DayTechnicianLoad[],
    techCount: 0,
  };
  const active = {
    count: caseCount,
    hours: load.booked,
    capacity: load.capacity,
    level: load.level,
    cases: load.cases,
    technicians: techLoads,
    techCount: 1,
  };
  const digital = dept === "digital" ? active : emptyDept;
  const ceramic = dept === "ceramic" ? active : emptyDept;

  return {
    date,
    digitalCount: digital.count,
    ceramicCount: ceramic.count,
    digitalHours: digital.hours,
    ceramicHours: ceramic.hours,
    digitalCapacity: digital.capacity,
    ceramicCapacity: ceramic.capacity,
    digitalTechCount: digital.techCount,
    ceramicTechCount: ceramic.techCount,
    hoursPerTech,
    digitalLevel: digital.level,
    ceramicLevel: ceramic.level,
    digitalCases: digital.cases,
    ceramicCases: ceramic.cases,
    digitalTechnicians: digital.technicians,
    ceramicTechnicians: ceramic.technicians,
    technicianStatus,
  };
}

/** Capacity per day by technician type — each tech shows booked/available hours for all assigned work. */
export function buildMonthAssignmentCapacityDays(
  dates: string[],
  cases: LabCase[],
  technicians: User[],
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  technicianFilter?: string | null,
): DayDepartmentLoad[] {
  const activeTechs = technicians.filter((t) => t.role === "technician" && t.active);
  const digitalTechs = activeTechs.filter((t) => (t.department ?? "digital") === "digital");
  const ceramicTechs = activeTechs.filter((t) => t.department === "ceramic");
  const filterTech = technicianFilter
    ? activeTechs.find((t) => t.name === technicianFilter)
    : undefined;
  const hoursPerTech = config.hoursPerDay;

  if (filterTech) {
    return dates.map((date) =>
      buildFilteredTechnicianDayLoad(filterTech, date, cases, config, events, hoursPerTech),
    );
  }

  return dates.map((date) => {
    const digitalTechnicians = buildTechnicianLoadsForDate(
      digitalTechs,
      "digital",
      date,
      cases,
      config,
      events,
    );
    const ceramicTechnicians = buildTechnicianLoadsForDate(
      ceramicTechs,
      "ceramic",
      date,
      cases,
      config,
      events,
    );

    const digitalCapacity = Math.round(
      digitalTechnicians.reduce((sum, tech) => sum + tech.capacity, 0) * 10,
    ) / 10;
    const ceramicCapacity = Math.round(
      ceramicTechnicians.reduce((sum, tech) => sum + tech.capacity, 0) * 10,
    ) / 10;
    const working = digitalCapacity > 0 || ceramicCapacity > 0;
    const digitalHours = working
      ? Math.round(digitalTechnicians.reduce((sum, tech) => sum + tech.booked, 0) * 10) / 10
      : 0;
    const ceramicHours = working
      ? Math.round(ceramicTechnicians.reduce((sum, tech) => sum + tech.booked, 0) * 10) / 10
      : 0;
    const digitalCases = working ? casesForDepartmentOnDate(cases, date, "digital", technicians, config) : [];
    const ceramicCases = working ? casesForDepartmentOnDate(cases, date, "ceramic", technicians, config) : [];

    return {
      date,
      digitalCount: working ? uniqueCaseCountFromLoads(digitalTechnicians) : 0,
      ceramicCount: working ? uniqueCaseCountFromLoads(ceramicTechnicians) : 0,
      digitalHours,
      ceramicHours,
      digitalCapacity,
      ceramicCapacity,
      digitalTechCount: digitalTechs.length,
      ceramicTechCount: ceramicTechs.length,
      hoursPerTech,
      digitalLevel: working ? levelFor(digitalHours, digitalCapacity) : "good",
      ceramicLevel: working ? levelFor(ceramicHours, ceramicCapacity) : "good",
      digitalCases,
      ceramicCases,
      digitalTechnicians,
      ceramicTechnicians,
    };
  });
}

/** @deprecated Use buildMonthAssignmentCapacityDays */
export function buildMonthWorkloadCapacityDays(
  dates: string[],
  cases: LabCase[],
  technicians: User[],
  config: LabConfig,
): DayWorkloadLoad[] {
  const hoursPerTech = dailyHoursPerTechnician(config);
  const activeTechs = technicians.filter((t) => t.role === "technician" && t.active);

  return dates.map((date) => {
    const working = isWorkingDay(new Date(date + "T12:00:00"), config);
    const dayCases = working ? casesWithWorkloadOnDate(cases, date, config) : [];
    const totalCapacity = working ? activeTechs.length * hoursPerTech : 0;
    const bookedHours = working
      ? Math.round(
          activeTechs.reduce(
            (sum, tech) => sum + bookedHoursForTechByAssignment(cases, tech, date, config),
            0,
          ) * 10,
        ) / 10
      : 0;

    return {
      date,
      caseCount: dayCases.length,
      bookedHours,
      totalCapacity,
      level: working ? levelFor(bookedHours, totalCapacity) : "good",
      cases: dayCases,
    };
  });
}

function hasTechnicianCapacityOnDate(
  cases: LabCase[],
  date: string,
  additionalHours: number,
  config: LabConfig,
  technicians: User[],
  excludeCaseId?: string,
  events: TechnicianAvailabilityEvent[] = [],
): boolean {
  if (!isProductionScheduleDay(new Date(date + "T12:00:00"))) return false;

  const filtered = excludeCaseId ? cases.filter((c) => c.id !== excludeCaseId) : cases;
  const activeTechs = technicians.filter((t) => t.role === "technician" && t.active);

  if (activeTechs.length > 0) {
    return activeTechs.some((tech) => {
      const committed = bookedHoursForTechByAssignment(cases, tech, date, config);
      const cap = getTechnicianAvailableHours(tech, date, config, events, committed);
      if (cap <= 0) return false;
      const booked = bookedHoursForTechByAssignment(filtered, tech, date, config);
      return booked + additionalHours <= cap;
    });
  }

  const used = activeTechs.reduce(
    (sum, tech) => sum + bookedHoursForTechByAssignment(filtered, tech, date, config),
    0,
  );
  const totalCapacity = activeTechs.reduce(
    (sum, tech) => {
      const committed = bookedHoursForTechByAssignment(cases, tech, date, config);
      return sum + getTechnicianAvailableHours(tech, date, config, events, committed);
    },
    0,
  );
  return used + additionalHours <= totalCapacity;
}

/** Move to an earlier working day until any technician has capacity for additional hours. */
export function findAvailableScheduleDateBackwards(
  candidate: string,
  additionalHours: number,
  cases: LabCase[],
  config: LabConfig,
  excludeCaseId?: string,
  technicians: User[] = [],
  events: TechnicianAvailabilityEvent[] = [],
): string {
  if (!candidate) return candidate;
  let date = snapToProductionScheduleDayOnOrBefore(candidate);
  if (additionalHours <= 0) return date;

  for (let i = 0; i < 120; i++) {
    while (!isProductionScheduleDay(new Date(date + "T12:00:00"))) {
      date = previousProductionScheduleDay(date);
    }

    if (
      hasTechnicianCapacityOnDate(
        cases,
        date,
        additionalHours,
        config,
        technicians,
        excludeCaseId,
        events,
      )
    ) {
      return date;
    }

    date = previousProductionScheduleDay(date);
  }

  return date;
}

/** Move to a later working day until any technician has capacity for additional hours. */
export function findAvailableScheduleDateForwards(
  candidate: string,
  additionalHours: number,
  cases: LabCase[],
  config: LabConfig,
  excludeCaseId?: string,
  technicians: User[] = [],
  events: TechnicianAvailabilityEvent[] = [],
): string {
  if (!candidate) return candidate;
  let date = snapToProductionScheduleDayOnOrAfter(candidate);
  if (additionalHours <= 0) return date;

  for (let i = 0; i < 120; i++) {
    while (!isProductionScheduleDay(new Date(date + "T12:00:00"))) {
      date = nextProductionScheduleDay(date);
    }

    if (
      hasTechnicianCapacityOnDate(
        cases,
        date,
        additionalHours,
        config,
        technicians,
        excludeCaseId,
        events,
      )
    ) {
      return date;
    }

    date = nextProductionScheduleDay(date);
  }

  return date;
}

export function hoursForWorkflowStep(step: WorkflowStep, totals: ProductStepHours): number {
  switch (step) {
    case "model":
      return totals.modelHours;
    case "design":
      return totals.designHours;
    case "milling":
      return totals.millingHours;
    case "ceramic":
      return totals.ceramicHours;
    case "qc":
      return totals.qcHours;
    default:
      return 0;
  }
}
