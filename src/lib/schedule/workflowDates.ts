import type { LabConfig } from "@/config/lab";
import {
  formatLocalDateString,
  isProductionScheduleDay,
  snapToProductionScheduleDayOnOrAfter,
  snapToProductionScheduleDayOnOrBefore,
} from "@/config/lab";
import type { ProductStepDays } from "@/config/products";
import { EMPTY_PRODUCT_STEP_DAYS } from "@/config/products";
import {
  findAvailableScheduleDateBackwards,
  findAvailableScheduleDateForwards,
  hoursForWorkflowStep,
} from "@/lib/schedule/capacity";
import {
  CASE_PRODUCTION_SCHEDULE_STEPS,
  getWorkflowStepOrder,
  WORKFLOW_STEP_LABELS,
  type ProductStepHours,
  type WorkflowStep,
} from "@/config/workflow";
import type { LabCase, TechnicianAvailabilityEvent, User } from "@/types";

export type WorkflowStepDates = Partial<Record<WorkflowStep, string>>;

export interface WorkflowDateRules {
  minDays: Partial<Record<WorkflowStep, number>>;
  hoursPerDay: number;
}

export const DEFAULT_WORKFLOW_DATE_RULES: WorkflowDateRules = {
  minDays: {
    model: 0,
    design: 0,
    milling: 1,
    ceramic: 0,
    qc: 0,
    dispatch: 0,
  },
  hoursPerDay: 8,
};

function subtractWorkingDays(from: string, days: number, _config: LabConfig): string {
  if (!from || days <= 0) return from;
  const d = new Date(from + "T12:00:00");
  let remaining = days;
  while (remaining > 0) {
    d.setDate(d.getDate() - 1);
    if (isProductionScheduleDay(d)) remaining--;
  }
  return formatLocalDateString(d);
}

function addWorkingDays(from: string, days: number, _config: LabConfig): string {
  if (!from || days <= 0) return from;
  const d = new Date(from + "T12:00:00");
  let remaining = days;
  while (remaining > 0) {
    d.setDate(d.getDate() + 1);
    if (isProductionScheduleDay(d)) remaining--;
  }
  return formatLocalDateString(d);
}

function snapToWorkingDay(date: string, _config: LabConfig): string {
  return snapToProductionScheduleDayOnOrBefore(date);
}

function snapToWorkingDayOnOrAfter(date: string, _config: LabConfig): string {
  return snapToProductionScheduleDayOnOrAfter(date);
}

function hoursForStep(step: WorkflowStep, totals: ProductStepHours): number {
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

function stepDurationDays(
  step: WorkflowStep,
  totals: ProductStepHours,
  rules: WorkflowDateRules,
): number {
  if (step === "dispatch") return 0;
  const hours = hoursForStep(step, totals);
  if (hours <= 0) return 0;
  const minDays = rules.minDays[step] ?? 0;
  const fromHours = Math.ceil(hours / rules.hoursPerDay);
  return Math.max(minDays, fromHours);
}

/** Prepopulate workflow dates working backwards from delivery / dispatch. */
export function calcWorkflowDatesFromDelivery(
  deliveryDate: string,
  stepHours: ProductStepHours,
  impressionType: "digital" | "analog" | "",
  config: LabConfig,
  rules: WorkflowDateRules = DEFAULT_WORKFLOW_DATE_RULES,
): WorkflowStepDates {
  if (!deliveryDate) return {};

  const mergedRules: WorkflowDateRules = {
    ...rules,
    hoursPerDay: config.hoursPerDay || rules.hoursPerDay,
  };

  const order = getWorkflowStepOrder(impressionType);
  const dates: WorkflowStepDates = {};
  let cursor = deliveryDate;
  dates.dispatch = deliveryDate;

  const productionSteps = [...order].reverse().filter((s) => s !== "dispatch");

  for (const step of productionSteps) {
    const duration = stepDurationDays(step, stepHours, mergedRules);
    if (duration <= 0) continue;
    cursor = subtractWorkingDays(cursor, duration, config);
    dates[step] = cursor;
  }

  return dates;
}

export function countWorkingDaysBetween(start: string, end: string, _config: LabConfig): number {
  if (!start || !end || end <= start) return 0;
  let count = 0;
  const cursor = new Date(start + "T12:00:00");
  const endDate = new Date(end + "T12:00:00");
  while (cursor < endDate) {
    cursor.setDate(cursor.getDate() + 1);
    if (isProductionScheduleDay(cursor)) count++;
  }
  return count;
}

export function totalProductScheduleDays(stepDays: ProductStepDays): number {
  return (
    stepDays.modelToDesignDays +
    stepDays.designToManufacturingDays +
    stepDays.manufacturingToCeramicDays +
    stepDays.ceramicToQcDays +
    stepDays.qcToDeliveryDays
  );
}

export interface WorkflowScheduleContext {
  cases?: LabCase[];
  stepHours?: ProductStepHours;
  excludeCaseId?: string;
  technicians?: User[];
  events?: TechnicianAvailabilityEvent[];
}

const PRODUCT_SCHEDULE_STEPS: WorkflowStep[] = ["qc", "ceramic", "milling", "design", "model"];

const FORWARD_SCHEDULE_STEPS: { step: WorkflowStep; gapDays: (days: ProductStepDays) => number }[] = [
  { step: "model", gapDays: () => 0 },
  { step: "design", gapDays: (d) => d.modelToDesignDays },
  { step: "milling", gapDays: (d) => d.designToManufacturingDays },
  { step: "ceramic", gapDays: (d) => d.manufacturingToCeramicDays },
  { step: "qc", gapDays: (d) => d.ceramicToQcDays },
];

function adjustDatesForCapacityBackwards(
  dates: WorkflowStepDates,
  context: WorkflowScheduleContext,
  config: LabConfig,
): void {
  const { cases = [], stepHours, excludeCaseId, technicians = [], events = [] } = context;
  if (!stepHours) return;

  for (const step of PRODUCT_SCHEDULE_STEPS) {
    const raw = dates[step];
    if (!raw) continue;

    const hours = hoursForWorkflowStep(step, stepHours);
    dates[step] = findAvailableScheduleDateBackwards(
      snapToWorkingDay(raw, config),
      hours,
      cases,
      config,
      excludeCaseId,
      technicians,
      events,
    );
  }
}

function adjustDatesForCapacityForwards(
  dates: WorkflowStepDates,
  stepDays: ProductStepDays,
  context: WorkflowScheduleContext,
  config: LabConfig,
): void {
  const { cases = [], stepHours, excludeCaseId, technicians = [], events = [] } = context;
  if (!stepHours) return;

  let previous = dates.model;
  for (const { step, gapDays } of FORWARD_SCHEDULE_STEPS) {
    const raw = dates[step];
    if (!raw) continue;

    let candidate = raw;
    if (step !== "model" && previous) {
      const gap = gapDays(stepDays);
      const minDate = gap > 0 ? addWorkingDays(previous, gap, config) : previous;
      if (candidate < minDate) candidate = minDate;
    }

    const hours = hoursForWorkflowStep(step, stepHours);
    dates[step] = findAvailableScheduleDateForwards(
      snapToWorkingDayOnOrAfter(candidate, config),
      hours,
      cases,
      config,
      excludeCaseId,
      technicians,
      events,
    );
    previous = dates[step];
  }
}

function isInsufficientProductSchedule(
  dates: WorkflowStepDates,
  orderDate: string,
  deliveryDate: string,
  stepDays: ProductStepDays,
  config: LabConfig,
): boolean {
  const required = totalProductScheduleDays(stepDays);
  const available = orderDate ? countWorkingDaysBetween(orderDate, deliveryDate, config) : required;
  const modelDate = dates.model;
  return (
    !!orderDate &&
    required > 0 &&
    (required > available || (!!modelDate && modelDate < orderDate))
  );
}

function calcWorkflowDatesBackwardsFromDelivery(
  deliveryDate: string,
  stepDays: ProductStepDays,
  config: LabConfig,
): WorkflowStepDates {
  const gaps: { step: WorkflowStep; days: number }[] = [
    { step: "qc", days: stepDays.qcToDeliveryDays },
    { step: "ceramic", days: stepDays.ceramicToQcDays },
    { step: "milling", days: stepDays.manufacturingToCeramicDays },
    { step: "design", days: stepDays.designToManufacturingDays },
    { step: "model", days: stepDays.modelToDesignDays },
  ];

  const dates: WorkflowStepDates = { dispatch: deliveryDate };
  let cursor = deliveryDate;

  for (const { step, days } of gaps) {
    if (days <= 0) continue;
    cursor = subtractWorkingDays(cursor, days, config);
    dates[step] = snapToWorkingDay(cursor, config);
  }

  return dates;
}

function calcWorkflowDatesForwardFromOrder(
  orderDate: string,
  deliveryDate: string,
  stepDays: ProductStepDays,
  config: LabConfig,
  context: WorkflowScheduleContext,
): WorkflowStepDates {
  const dates: WorkflowStepDates = { dispatch: deliveryDate };
  let cursor = snapToWorkingDayOnOrAfter(orderDate, config);

  for (const { step, gapDays } of FORWARD_SCHEDULE_STEPS) {
    const gap = gapDays(stepDays);
    if (gap > 0) {
      cursor = addWorkingDays(cursor, gap, config);
    }
    dates[step] = snapToWorkingDayOnOrAfter(cursor, config);
    cursor = dates[step]!;
  }

  adjustDatesForCapacityForwards(dates, stepDays, context, config);

  return dates;
}

/** Schedule workflow dates backwards from delivery using product day gaps between steps. */
export function calcWorkflowDatesFromProductDays(
  deliveryDate: string,
  orderDate: string,
  stepDays: ProductStepDays,
  config: LabConfig,
  context: WorkflowScheduleContext = {},
): { dates: WorkflowStepDates; insufficient: boolean; scheduledFromOrder: boolean } {
  if (!deliveryDate) return { dates: {}, insufficient: false, scheduledFromOrder: false };

  const backwardDates = calcWorkflowDatesBackwardsFromDelivery(deliveryDate, stepDays, config);
  adjustDatesForCapacityBackwards(backwardDates, context, config);

  const insufficient = isInsufficientProductSchedule(
    backwardDates,
    orderDate,
    deliveryDate,
    stepDays,
    config,
  );

  if (insufficient && orderDate) {
    const forwardDates = calcWorkflowDatesForwardFromOrder(
      orderDate,
      deliveryDate,
      stepDays,
      config,
      context,
    );
    return { dates: normalizeWorkflowScheduleDates(forwardDates), insufficient: true, scheduledFromOrder: true };
  }

  return { dates: normalizeWorkflowScheduleDates(backwardDates), insufficient: false, scheduledFromOrder: false };
}

function normalizeWorkflowScheduleDates(dates: WorkflowStepDates): WorkflowStepDates {
  const normalized: WorkflowStepDates = { ...dates };
  for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
    const value = normalized[step];
    if (value) normalized[step] = snapToProductionScheduleDayOnOrAfter(value);
  }
  return normalized;
}

/** True when every production step is set, ordered, and falls between order and delivery. */
export function isWorkflowScheduleBetweenOrderAndDelivery(
  dates: WorkflowStepDates,
  orderDate: string,
  deliveryDate: string,
): boolean {
  if (!orderDate || !deliveryDate) return false;

  for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
    if (!dates[step]?.trim()) return false;
  }

  const dispatch = dates.dispatch?.trim() || deliveryDate;
  if (dispatch > deliveryDate) return false;

  const modelDate = dates.model!.trim();
  const qcDate = dates.qc!.trim();
  if (modelDate < orderDate || qcDate > deliveryDate) return false;

  let previous = orderDate;
  for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
    const value = dates[step]!.trim();
    if (value < previous) return false;
    previous = value;
  }

  return true;
}

/** Per-step error when a production date falls outside order/delivery or before a prior step. */
export function getWorkflowStepDateRangeError(
  step: WorkflowStep,
  date: string | undefined,
  orderDate: string,
  deliveryDate: string,
  previousStep: WorkflowStep | undefined,
  previousStepDate: string | undefined,
): string | null {
  const value = date?.trim();
  if (!value) return null;

  if (orderDate?.trim() && value < orderDate) {
    return "Must be on or after order date";
  }
  if (deliveryDate?.trim() && value > deliveryDate) {
    return "Must be on or before delivery date";
  }
  if (previousStepDate && value < previousStepDate) {
    const previousLabel = previousStep ? WORKFLOW_STEP_LABELS[previousStep] : "the previous step";
    return `Must be on or after ${previousLabel}`;
  }
  return null;
}

export function getWorkflowScheduleRangeErrors(
  dates: WorkflowStepDates,
  orderDate: string,
  deliveryDate: string,
  steps: readonly WorkflowStep[] = CASE_PRODUCTION_SCHEDULE_STEPS,
): Partial<Record<WorkflowStep, string>> {
  const errors: Partial<Record<WorkflowStep, string>> = {};
  if (!orderDate?.trim() || !deliveryDate?.trim()) return errors;

  let previousStep: WorkflowStep | undefined;
  let previousDate: string | undefined;

  for (const step of steps) {
    const error = getWorkflowStepDateRangeError(
      step,
      dates[step],
      orderDate,
      deliveryDate,
      previousStep,
      previousDate,
    );
    if (error) errors[step] = error;

    const value = dates[step]?.trim();
    if (value) {
      previousStep = step;
      previousDate = value;
    }
  }

  return errors;
}

export function hasWorkflowScheduleRangeErrors(
  dates: WorkflowStepDates,
  orderDate: string,
  deliveryDate: string,
  steps?: readonly WorkflowStep[],
): boolean {
  return Object.keys(getWorkflowScheduleRangeErrors(dates, orderDate, deliveryDate, steps)).length > 0;
}

export function getOrderDeliveryRangeError(orderDate: string, deliveryDate: string): string | null {
  if (!orderDate?.trim() || !deliveryDate?.trim()) return null;
  if (orderDate > deliveryDate) return "Must be on or before delivery date";
  return null;
}

export function getDeliveryDateScheduleError(
  deliveryDate: string,
  dates: WorkflowStepDates,
  orderDate: string,
): string | null {
  const delivery = deliveryDate?.trim();
  if (!delivery) return null;

  if (orderDate?.trim() && delivery < orderDate) {
    return "Delivery date must be on or after order date";
  }

  const qc = dates.qc?.trim();
  if (qc && delivery < qc) {
    return "Delivery date must be on or after quality check date";
  }

  return null;
}

export function maxProductStepDays(a: ProductStepDays, b: ProductStepDays): ProductStepDays {
  const day = (value: unknown) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return {
    modelToDesignDays: Math.max(a.modelToDesignDays, day(b.modelToDesignDays)),
    designToManufacturingDays: Math.max(a.designToManufacturingDays, day(b.designToManufacturingDays)),
    manufacturingToCeramicDays: Math.max(a.manufacturingToCeramicDays, day(b.manufacturingToCeramicDays)),
    ceramicToQcDays: Math.max(a.ceramicToQcDays, day(b.ceramicToQcDays)),
    qcToDeliveryDays: Math.max(a.qcToDeliveryDays, day(b.qcToDeliveryDays)),
  };
}

export { EMPTY_PRODUCT_STEP_DAYS };

export function mergeWorkflowDates(
  auto: WorkflowStepDates,
  current: WorkflowStepDates,
  manualSteps: Set<WorkflowStep>,
): WorkflowStepDates {
  const merged: WorkflowStepDates = { ...auto };
  for (const step of manualSteps) {
    if (current[step]) merged[step] = current[step];
  }
  return merged;
}

/** When the schedule cannot fit before delivery, leave production steps blank for manual entry. */
export function applyScheduleSuggestionToWorkflowDates(
  suggestion: { dates: WorkflowStepDates; insufficient: boolean; scheduledFromOrder: boolean },
  current: WorkflowStepDates,
  manualSteps: Set<WorkflowStep>,
): WorkflowStepDates {
  if (suggestion.insufficient && suggestion.scheduledFromOrder) {
    const next: WorkflowStepDates = {};
    if (current.dispatch?.trim()) {
      next.dispatch = current.dispatch;
    } else if (suggestion.dates.dispatch) {
      next.dispatch = suggestion.dates.dispatch;
    }
    for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
      if (manualSteps.has(step) && current[step]?.trim()) {
        next[step] = current[step];
      }
    }
    return next;
  }
  return mergeWorkflowDates(suggestion.dates, current, manualSteps);
}

export function workflowDatesToLegacySchedule(dates: WorkflowStepDates) {
  return {
    designStartDate: dates.design,
    ceramicStartDate: dates.ceramic,
    deliveryDate: dates.dispatch,
    modelDate: dates.model,
    millingDate: dates.milling,
    qcDate: dates.qc,
  };
}

export function legacyScheduleToWorkflowDates(c: {
  modelDate?: string;
  designStartDate?: string;
  millingDate?: string;
  ceramicStartDate?: string;
  qcDate?: string;
  deliveryDate?: string;
}): WorkflowStepDates {
  return {
    model: c.modelDate,
    design: c.designStartDate,
    milling: c.millingDate,
    ceramic: c.ceramicStartDate,
    qc: c.qcDate,
    dispatch: c.deliveryDate,
  };
}
