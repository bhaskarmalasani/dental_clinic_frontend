import {
  COMPONENTS_ORDERED_OPTIONS,
  IMPRESSION_OPTIONS,
  REDO_OPTIONS,
  YES_NO_OPTIONS,
} from "@/config/case-entry-options";
import { LAB_CASE_PREFIXES } from "@/config/lab";
import { PRIORITY_LABELS } from "@/config/constants";
import { calcLegacyDeptHours, calcProductHours, EMPTY_PRODUCT_STEP_DAYS, normalizeProductStepDays, type Product, type ProductStepDays } from "@/config/products";
import {
  CASE_PRODUCTION_SCHEDULE_STEPS,
  EMPTY_STEP_HOURS,
  sumStepHours,
  type ProductStepHours,
  type WorkflowStep,
  type WorkflowStepTechnicianIds,
  type WorkflowStepTechnicians,
} from "@/config/workflow";
import {
  legacyScheduleToWorkflowDates,
  type WorkflowStepDates,
  maxProductStepDays,
  workflowDatesToLegacySchedule,
} from "@/lib/schedule/workflowDates";
import { formatDate, getTodayIso, addDays, toDateInputValue } from "@/lib/utils";
import type {
  CaseComponentItem,
  CaseJobRow,
  CaseNote,
  CaseStatus,
  ComponentsOrdered,
  ImpressionType,
  LabCase,
  LabLocation,
  Priority,
  RedoType,
  TechDepartment,
  User,
  YesNo,
} from "@/types";
import type { Dentist } from "@/types";

// ——— Access / technician helpers ———

export function isTechnicianAssignedToCase(
  labCase: LabCase,
  user: { id: string; name: string },
): boolean {
  if (
    labCase.digitalTechnicianId === user.id ||
    labCase.ceramicTechnicianId === user.id ||
    labCase.digitalTechnicianName === user.name ||
    labCase.ceramicTechnicianName === user.name
  ) {
    return true;
  }
  if (labCase.workflowTechnicians) {
    return Object.values(labCase.workflowTechnicians).some(
      (tech) => tech?.id === user.id || tech?.name === user.name,
    );
  }
  return false;
}

export function filterCasesForTechnician<T extends LabCase>(
  cases: T[],
  user: { id: string; name: string },
): T[] {
  return cases.filter((c) => isTechnicianAssignedToCase(c, user));
}

export function areWorkflowTechniciansComplete(
  ids: WorkflowStepTechnicianIds,
  steps: readonly WorkflowStep[] = CASE_PRODUCTION_SCHEDULE_STEPS,
): boolean {
  return steps.every((step) => Boolean(ids[step]?.trim()));
}

/** Explicit empty strings for cleared step technicians so updates remove prior assignments. */
export function normalizeWorkflowTechnicianIdsForSubmit(
  ids: WorkflowStepTechnicianIds,
  originalIds?: WorkflowStepTechnicianIds,
): WorkflowStepTechnicianIds {
  const normalized = { ...ids };
  if (!originalIds) return normalized;

  for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
    if (originalIds[step]?.trim() && !ids[step]?.trim()) {
      normalized[step] = "";
    }
  }
  return normalized;
}

export function areWorkflowDatesComplete(
  dates: WorkflowStepDates,
  steps: readonly WorkflowStep[] = CASE_PRODUCTION_SCHEDULE_STEPS,
): boolean {
  return steps.every((step) => Boolean(dates[step]?.trim()));
}

export function areJobRowsTeethAndQtyComplete(rows: CaseJobRow[]): boolean {
  const activeRows = rows.filter((row) => row.productId);
  if (activeRows.length === 0) return false;
  return activeRows.every((row) => row.teeth.trim() !== "" && (row.units ?? 0) >= 1);
}

export function caseHasTechnician(c: LabCase, name: string): boolean {
  if (c.digitalTechnicianName === name || c.ceramicTechnicianName === name) return true;
  if (c.workflowTechnicians) {
    return Object.values(c.workflowTechnicians).some((tech) => tech?.name === name);
  }
  return false;
}

export function technicianNameForDepartment(c: LabCase, dept: TechDepartment): string | undefined {
  return dept === "digital" ? c.digitalTechnicianName : c.ceramicTechnicianName;
}

export function caseMatchesTechnicianFilter(c: LabCase, technicianName: string): boolean {
  return caseHasTechnician(c, technicianName);
}

// ——— Cases list display ———

function jobRowTeethCount(teeth: string): number {
  if (!teeth?.trim()) return 0;
  return teeth
    .split(/[\s,&]+/)
    .map((part) => parseInt(part.trim(), 10))
    .filter((n) => !Number.isNaN(n)).length;
}

export function jobRowUnits(row: { teeth?: string; units?: number }): number {
  const teethCount = jobRowTeethCount(row.teeth ?? "");
  const explicit = row.units;
  if (explicit != null && explicit > 0) {
    return Math.max(teethCount, explicit, 1);
  }
  return Math.max(teethCount, 1);
}

/** Max product lines shown in the cases table before "more" link */
export const CASE_PRODUCT_LIST_PREVIEW = 4;

function formatToothLabel(part: string): string {
  const trimmed = part.trim();
  if (!trimmed) return "";
  const withoutT = trimmed.replace(/^T/i, "");
  const num = parseInt(withoutT, 10);
  if (!Number.isNaN(num)) return `T${num}`;
  return trimmed;
}

function formatTeethDisplay(teeth: string): string {
  if (!teeth?.trim()) return "";
  return teeth
    .split(/[\s,&]+/)
    .map(formatToothLabel)
    .filter(Boolean)
    .join(", ");
}

function formatProductWithTeeth(productName: string, teeth: string): string {
  const name = productName.trim() || "—";
  const t = formatTeethDisplay(teeth);
  return t ? `${name} - ${t}` : name;
}

/** One line per product row: "1) Product name - 14" */
export function formatCaseProductLines(c: LabCase): string[] {
  const rows = c.jobRows?.filter((r) => r.productId || r.productName);
  let lines: string[];
  if (rows && rows.length > 0) {
    lines = rows.map((row) =>
      formatProductWithTeeth(row.productName ?? "", row.teeth ?? ""),
    );
  } else {
    const teeth = c.teeth.length ? formatTeethDisplay(c.teeth.join(", ")) : "";
    lines = [formatProductWithTeeth(c.productName ?? "", teeth)];
  }
  return lines.map((line, i) => `${i + 1}) ${line}`);
}

export function caseDisplayQty(c: LabCase): number {
  const rows = c.jobRows?.filter((r) => r.productId);
  if (rows && rows.length > 0) {
    return rows.reduce((sum, row) => sum + jobRowUnits(row), 0);
  }
  return c.units;
}

export function caseProductSortKey(c: LabCase): string {
  return formatCaseProductLines(c).join(", ");
}

// ——— List filters ———

export type CaseListFilter =
  | "newCasesLast24h"
  | "activeCases"
  | "dueToday"
  | "dueTomorrow"
  | "overdue"
  | "redoThisMonth";

export const CASE_LIST_FILTER_LABELS: Record<CaseListFilter, string> = {
  newCasesLast24h: "New Cases (24h)",
  activeCases: "Active Cases",
  dueToday: "Due Today",
  dueTomorrow: "Due Tomorrow",
  overdue: "Overdue",
  redoThisMonth: "Redo This Month",
};

const VALID_FILTERS = new Set<string>(Object.keys(CASE_LIST_FILTER_LABELS));

export function parseCaseListFilter(value: string | null): CaseListFilter | "" {
  if (!value || !VALID_FILTERS.has(value)) return "";
  return value as CaseListFilter;
}

export function casesFilterHref(filter: CaseListFilter | "forDispatch"): string {
  if (filter === "forDispatch") return "/cases?status=ready_for_dispatch";
  return `/cases?filter=${filter}`;
}

function getActiveCases(cases: LabCase[]) {
  return cases.filter((c) => c.status !== "ready_for_dispatch" && c.status !== "completed");
}

export function filterCasesByListFilter(cases: LabCase[], filter: CaseListFilter, today = getTodayIso()): LabCase[] {
  const active = getActiveCases(cases);
  const monthStart = `${today.slice(0, 7)}-01`;

  switch (filter) {
    case "newCasesLast24h": {
      const windowStart = addDays(today, -1);
      return cases.filter((c) => c.dateReceived >= windowStart && c.dateReceived <= today);
    }
    case "activeCases":
      return active;
    case "dueToday":
      return active.filter((c) => c.dueDate === today);
    case "dueTomorrow":
      return active.filter((c) => c.dueDate === addDays(today, 1));
    case "overdue":
      return active.filter((c) => c.dueDate < today);
    case "redoThisMonth":
      return cases.filter(
        (c) =>
          (c.status === "completed" || c.status === "ready_for_dispatch") &&
          (c.deliveryDate ?? c.dueDate) >= monthStart &&
          (c.deliveryDate ?? c.dueDate) <= today &&
          (c.isRemake || (c.redoType && c.redoType !== "no")),
      );
  }
}

// ——— Important dates (cases list columns) ———

export type ImportantDateFieldKind = "date" | "datetime" | "text";

export interface ImportantDateField {
  key: string;
  label: string;
  kind: ImportantDateFieldKind;
  getValue: (c: LabCase) => string | undefined;
}

function getInternalNotesText(c: LabCase): string | undefined {
  if ((c.caseNotes?.length ?? 0) > 0) {
    const text = c.caseNotes.map((n) => n.message.trim()).filter(Boolean).join(" · ");
    if (text) return text;
  }
  const legacy = c.internalNotes?.trim();
  return legacy || undefined;
}

function getComponentsEta(c: LabCase): string | undefined {
  const fromItems = (c.componentItems ?? [])
    .map((item) => item.orderEta)
    .filter(Boolean)
    .sort();
  if (fromItems.length > 0) return fromItems.join(", ");
  return c.componentsOrderEta || undefined;
}

export function formatImportantDateValue(value: string, kind: ImportantDateFieldKind): string {
  if (kind === "text") return value;
  if (kind === "datetime") {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString("en-NZ", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return formatDate(value.slice(0, 10));
  }
  return formatDate(value);
}

const CASE_ORDER_DATE_FIELD: ImportantDateField = {
  key: "order",
  label: "Order Date",
  kind: "date",
  getValue: (c) => c.dateReceived,
};

const CASE_DUE_DATE_FIELD: ImportantDateField = {
  key: "due",
  label: "Due Date",
  kind: "date",
  getValue: (c) => c.dueDate,
};

const CASE_INTERNAL_NOTES_FIELD: ImportantDateField = {
  key: "internal_notes",
  label: "Internal Notes",
  kind: "text",
  getValue: getInternalNotesText,
};

const CASE_WORKFLOW_DATE_FIELDS: ImportantDateField[] = [
  { key: "model", label: "Model Date", kind: "date", getValue: (c) => c.modelDate },
  { key: "design", label: "Design Date", kind: "date", getValue: (c) => c.designStartDate },
  { key: "manufacturing", label: "Manufacturing Date", kind: "date", getValue: (c) => c.millingDate },
  { key: "ceramics", label: "Ceramics Date", kind: "date", getValue: (c) => c.ceramicStartDate },
  { key: "qc", label: "Quality Check Date", kind: "date", getValue: (c) => c.qcDate },
  { key: "delivery", label: "Delivery Date", kind: "date", getValue: (c) => c.deliveryDate },
  { key: "shade", label: "Shade Date", kind: "date", getValue: (c) => c.patientShadeDate },
  { key: "components_eta", label: "Components ETA", kind: "date", getValue: getComponentsEta },
];

export const CASE_INTERNAL_DATE_FIELDS: ImportantDateField[] = [
  CASE_ORDER_DATE_FIELD,
  CASE_DUE_DATE_FIELD,
  ...CASE_WORKFLOW_DATE_FIELDS,
];

export const CASE_INTERNAL_NOTES_FIELDS: ImportantDateField[] = [CASE_INTERNAL_NOTES_FIELD];

// ——— Detail page labels ———

export function caseLabelYesNo(value?: YesNo): string | undefined {
  if (!value) return undefined;
  return YES_NO_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function caseLabelComponentsOrdered(value?: ComponentsOrdered): string | undefined {
  if (!value) return undefined;
  if (value === "na") return "N/A";
  return COMPONENTS_ORDERED_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function caseLabelImpression(value?: ImpressionType | ""): string | undefined {
  if (!value) return undefined;
  return IMPRESSION_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function caseLabelRedo(value?: RedoType): string | undefined {
  if (!value) return undefined;
  return REDO_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function caseLabelDelivery(value?: LabCase["deliveryMethod"]): string | undefined {
  if (!value) return undefined;
  return value === "hand" ? "Hand Delivery" : "Courier";
}

export function caseLabelPriority(value: Priority): string {
  return PRIORITY_LABELS[value] ?? value;
}

export function formatCaseDate(value?: string): string | undefined {
  if (!value) return undefined;
  return formatDate(value);
}

export function formatCaseDateTime(value?: string): string | undefined {
  if (!value) return undefined;
  return formatImportantDateValue(value, "datetime");
}

export function calcCaseTurnaroundDays(orderDate: string, dueDate: string): number | null {
  if (!orderDate || !dueDate) return null;
  const start = new Date(orderDate + "T12:00:00");
  const end = new Date(dueDate + "T12:00:00");
  const days = Math.round((end.getTime() - start.getTime()) / 86400000);
  return days >= 0 ? days : null;
}

export function getDateOnOrAfterOrderDateError(
  value: string,
  orderDate: string,
  fieldLabel: string,
): string | null {
  if (!value || !orderDate) return null;
  if (value < orderDate) {
    return `${fieldLabel} must be on or after order date`;
  }
  return null;
}

export type CaseComponentRow = CaseComponentItem;

export type { CaseJobRow };

export function createJobRow(): CaseJobRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    teeth: "",
    units: 0,
    productId: "",
    shade: "",
    stumpShade: "",
    notes: "",
  };
}

export function createComponentRow(): CaseComponentRow {
  return {
    id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    orderEta: "",
  };
}

export function parseTeethInput(value: string): number[] {
  return value
    .split(/[\s,&]+/)
    .map((part) => parseInt(part.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

export interface CaseFormCatalog {
  dentists?: Dentist[];
  products?: Product[];
  /** @deprecated Use technicians — type does not restrict assignment. */
  digital?: User[];
  /** @deprecated Use technicians — type does not restrict assignment. */
  ceramic?: User[];
  technicians?: User[];
}

export function suggestNextCaseNumber(lab: LabLocation, cases: { caseNumber: string; lab: LabLocation }[]): string {
  const prefix = LAB_CASE_PREFIXES[lab];
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let max = 0;
  for (const c of cases) {
    if (c.lab !== lab) continue;
    const match = c.caseNumber.match(pattern);
    if (match) max = Math.max(max, Number.parseInt(match[1], 10));
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, "0")}`;
}

export function getCaseNumberValidationError(
  caseNumber: string,
  existingCases: { id?: string; caseNumber: string; lab: LabLocation }[],
  lab: LabLocation,
  excludeCaseId?: string,
): string | null {
  const normalized = caseNumber.trim();
  if (!normalized) return null;

  const taken = existingCases.some((c) => {
    if (c.lab !== lab) return false;
    if (excludeCaseId && c.id === excludeCaseId) return false;
    return c.caseNumber.trim().toLowerCase() === normalized.toLowerCase();
  });

  return taken ? `Case number "${normalized}" is already in use` : null;
}

function resolveProducts(products?: Product[]) {
  return products ?? [];
}

function resolveDentists(dentists?: Dentist[]) {
  return dentists ?? [];
}

export interface CaseFormValues {
  dentistId: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  caseNumber: string;
  orderDate: string;
  dueDate: string;
  fitDate: string;
  priority: string;
  status: CaseStatus;
  impressionType: ImpressionType | "";
  workflowDates: WorkflowStepDates;
  workflowTechnicianIds: WorkflowStepTechnicianIds;
  deliveryMethod: "hand" | "courier";
  trackingNumber: string;
  redoType: RedoType;
  patientShadeTaking: YesNo;
  patientShadeDate: string;
  componentsRequired: YesNo;
  componentsOrdered: ComponentsOrdered;
  componentRows: CaseComponentRow[];
  dentistNotes: CaseNote[];
  internalNotes: CaseNote[];
  jobRows: CaseJobRow[];
}

function legacyTextToCaseNotes(
  text: string | undefined,
  fallbackDate: string,
  options?: { author?: string; idPrefix?: string },
): CaseNote[] {
  if (!text?.trim()) return [];
  const date = toDateInputValue(fallbackDate) || toDateInputValue(new Date().toISOString()) || "1970-01-01";
  const author = options?.author ?? "";
  const prefix = options?.idPrefix ?? "legacy";
  return text
    .split(/\r?\n+/)
    .map((message) => message.trim())
    .filter(Boolean)
    .map((message, index) => ({
      id: `${prefix}-${index}`,
      author,
      message,
      createdAt: `${date}T12:00:00Z`,
    }));
}

export function technicianNameForWorkflowStep(c: LabCase, step: WorkflowStep): string | undefined {
  const assigned = c.workflowTechnicians?.[step];
  if (assigned?.name) return assigned.name;
  if (step === "model" || step === "design" || step === "milling") {
    return c.digitalTechnicianName;
  }
  if (step === "ceramic" || step === "qc") {
    return c.ceramicTechnicianName;
  }
  return undefined;
}

function mapWorkflowDatesForForm(c: LabCase): WorkflowStepDates {
  const raw = legacyScheduleToWorkflowDates(c);
  const mapped: WorkflowStepDates = {};
  for (const [step, value] of Object.entries(raw) as [WorkflowStep, string | undefined][]) {
    const normalized = toDateInputValue(value);
    if (normalized) mapped[step] = normalized;
  }
  return mapped;
}

function normalizeJobRowsForCompare(rows: CaseJobRow[]): string {
  return JSON.stringify(
    rows
      .filter((r) => r.productId)
      .map((r) => ({
        productId: r.productId,
        teeth: (r.teeth ?? "").trim(),
        units: Math.max(r.units ?? 1, 1),
        shade: (r.shade ?? "").trim(),
        stumpShade: (r.stumpShade ?? "").trim(),
        notes: (r.notes ?? "").trim(),
      })),
  );
}

function mapJobRowsForForm(c: LabCase): CaseJobRow[] {
  if (c.jobRows?.length) {
    return c.jobRows.map((row) => ({
      id: row.id,
      teeth: row.teeth ?? "",
      units: row.units ?? 1,
      productId: row.productId ?? "",
      productName: row.productName,
      shade: row.shade ?? "",
      stumpShade: row.stumpShade ?? "",
      notes: row.notes ?? "",
    }));
  }
  return [
    {
      ...createJobRow(),
      id: `row-${c.id}`,
      teeth: c.teeth.join(", "),
      units: c.units ?? 1,
      productId: c.productId,
      shade: c.shade ?? "",
      stumpShade: c.stumpShade ?? "",
      notes: "",
    },
  ];
}

export function mapWorkflowTechnicianIdsForForm(c: LabCase): WorkflowStepTechnicianIds {
  if (c.workflowTechnicians) {
    const ids: WorkflowStepTechnicianIds = {};
    for (const [step, tech] of Object.entries(c.workflowTechnicians) as [
      WorkflowStep,
      { id: string; name: string } | undefined,
    ][]) {
      if (tech?.id) ids[step] = tech.id;
    }
    if (Object.keys(ids).length > 0) return ids;
  }

  const ids: WorkflowStepTechnicianIds = {};
  if (c.digitalTechnicianId) {
    ids.model = c.digitalTechnicianId;
    ids.design = c.digitalTechnicianId;
    ids.milling = c.digitalTechnicianId;
  }
  if (c.ceramicTechnicianId) {
    ids.ceramic = c.ceramicTechnicianId;
    ids.qc = c.ceramicTechnicianId;
  }
  return ids;
}

/** Fill missing step technician ids from legacy names when editing an older case. */
export function enrichWorkflowTechnicianIds(
  c: LabCase,
  ids: WorkflowStepTechnicianIds,
  technicians: { id: string; name: string }[],
): WorkflowStepTechnicianIds {
  const next = { ...ids };
  for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
    if (next[step] && technicians.some((t) => t.id === next[step])) continue;
    const name = technicianNameForWorkflowStep(c, step);
    if (!name) continue;
    const tech = technicians.find((t) => t.name === name);
    if (tech) next[step] = tech.id;
  }
  return next;
}

function findTechnicianById(catalog: CaseFormCatalog | undefined, _step: WorkflowStep, id: string) {
  const pool =
    catalog?.technicians ?? [...(catalog?.digital ?? []), ...(catalog?.ceramic ?? [])];
  return pool.find((tech) => tech.id === id);
}

export function resolveWorkflowTechnicians(
  ids: WorkflowStepTechnicianIds,
  catalog?: CaseFormCatalog,
): WorkflowStepTechnicians {
  const result: WorkflowStepTechnicians = {};
  for (const [step, id] of Object.entries(ids) as [WorkflowStep, string | undefined][]) {
    if (!id) continue;
    const tech = findTechnicianById(catalog, step, id);
    if (tech) result[step] = { id: tech.id, name: tech.name };
  }
  return result;
}

function deriveLegacyTechnicians(workflowTechnicians: WorkflowStepTechnicians) {
  const digital =
    workflowTechnicians.design ??
    workflowTechnicians.model ??
    workflowTechnicians.milling;
  const ceramic = workflowTechnicians.ceramic ?? workflowTechnicians.qc;
  return {
    digitalTechnicianId: digital?.id,
    digitalTechnicianName: digital?.name,
    ceramicTechnicianId: ceramic?.id,
    ceramicTechnicianName: ceramic?.name,
  };
}

export function labCaseToFormValues(c: LabCase): CaseFormValues {
  const componentItems = c.componentItems ?? [];
  const orderDate = toDateInputValue(c.dateReceived);

  return {
    dentistId: c.dentistId,
    patientName: c.patientName,
    patientPhone: c.patientPhone ?? "",
    patientEmail: c.patientEmail ?? "",
    caseNumber: c.caseNumber,
    orderDate,
    dueDate: toDateInputValue(c.dueDate),
    fitDate: toDateInputValue(c.fitDate),
    priority: c.priority,
    status: c.status,
    impressionType: c.impressionType ?? "",
    workflowDates: mapWorkflowDatesForForm(c),
    workflowTechnicianIds: mapWorkflowTechnicianIdsForForm(c),
    deliveryMethod: c.deliveryMethod ?? "hand",
    trackingNumber: c.trackingNumber ?? "",
    redoType: c.redoType ?? "no",
    patientShadeTaking: c.patientShadeTaking ?? "no",
    patientShadeDate: toDateInputValue(c.patientShadeDate),
    componentsRequired: c.componentsRequired ?? "no",
    componentsOrdered: c.componentsOrdered === "na" ? "no" : (c.componentsOrdered ?? "no"),
    componentRows:
      componentItems.length > 0
        ? componentItems.map((item) => ({
            ...item,
            orderEta: toDateInputValue(item.orderEta),
          }))
        : c.componentsRequired === "yes" && c.componentsOrdered === "yes"
          ? [createComponentRow()]
          : [],
    dentistNotes: (c.dentistCaseNotes ?? []).map((n) => ({ ...n })),
    internalNotes:
      (c.caseNotes?.length ?? 0) > 0
        ? c.caseNotes.map((n) => ({ ...n }))
        : legacyTextToCaseNotes(c.internalNotes, orderDate, { idPrefix: "internal" }),
    jobRows: mapJobRowsForForm(c),
  };
}

export function calcJobStepHours(jobRows: CaseJobRow[], products?: Product[]): ProductStepHours {
  const catalog = resolveProducts(products);
  return jobRows.reduce((acc, row) => {
    const product = catalog.find((p) => p.id === row.productId);
    if (!product) return acc;
    const rowUnits = jobRowUnits(row);
    return sumStepHours(acc, calcProductHours(product, rowUnits));
  }, { ...EMPTY_STEP_HOURS });
}

export function calcJobStepDays(jobRows: CaseJobRow[], products?: Product[]): ProductStepDays {
  const catalog = resolveProducts(products);
  return jobRows.reduce((acc, row) => {
    const product = catalog.find((p) => p.id === row.productId);
    if (!product) return acc;
    return maxProductStepDays(acc, normalizeProductStepDays(product));
  }, { ...EMPTY_PRODUCT_STEP_DAYS });
}

export function calcJobLegacyDeptHours(jobRows: CaseJobRow[], products?: Product[]) {
  const catalog = resolveProducts(products);
  return jobRows.reduce(
    (acc, row) => {
      const product = catalog.find((p) => p.id === row.productId);
      if (!product) return acc;
      const rowUnits = jobRowUnits(row);
      const rowHours = calcLegacyDeptHours(product, rowUnits);
      return {
        designHours: acc.designHours + rowHours.designHours,
        ceramicHours: acc.ceramicHours + rowHours.ceramicHours,
      };
    },
    { designHours: 0, ceramicHours: 0 },
  );
}

/** Apply per-unit × quantity hours so workload/capacity match the case form. */
export function resolveCaseWorkloadHours(c: LabCase, products?: Product[]): LabCase {
  if (!products?.length) return c;

  const jobRows = c.jobRows?.filter((row) => row.productId) ?? [];
  if (jobRows.length > 0) {
    const stepHours = calcJobStepHours(jobRows, products);
    const legacyHours = calcJobLegacyDeptHours(jobRows, products);
    return {
      ...c,
      designHoursRequired: legacyHours.designHours,
      ceramicHoursRequired: legacyHours.ceramicHours,
      modelHoursRequired: stepHours.modelHours,
      millingHoursRequired: stepHours.millingHours,
      qcHoursRequired: stepHours.qcHours,
    };
  }

  const product = products.find((p) => p.id === c.productId);
  if (!product) return c;

  const units = Math.max(c.teeth?.length ?? 0, c.units ?? 1, 1);
  const stepHours = calcProductHours(product, units);
  const legacyHours = calcLegacyDeptHours(product, units);
  return {
    ...c,
    designHoursRequired: legacyHours.designHours,
    ceramicHoursRequired: legacyHours.ceramicHours,
    modelHoursRequired: stepHours.modelHours,
    millingHoursRequired: stepHours.millingHours,
    qcHoursRequired: stepHours.qcHours,
  };
}

export function formValuesToCasePatch(
  original: LabCase,
  values: CaseFormValues,
  catalog?: CaseFormCatalog,
): Partial<LabCase> {
  const patch: Partial<LabCase> = {};
  const dentistList = resolveDentists(catalog?.dentists);
  const productList = resolveProducts(catalog?.products);
  const dentist = dentistList.find((d) => d.id === values.dentistId);
  const allTechnicians =
    catalog?.technicians ??
    [...(catalog?.digital ?? []), ...(catalog?.ceramic ?? [])];
  const originalTechnicianIds = mapWorkflowTechnicianIdsForForm(original);
  const normalizedTechnicianIds = normalizeWorkflowTechnicianIdsForSubmit(
    values.workflowTechnicianIds,
    originalTechnicianIds,
  );
  const workflowTechnicians = resolveWorkflowTechnicians(normalizedTechnicianIds, {
    technicians: allTechnicians,
  });
  const legacyTechnicians = deriveLegacyTechnicians(workflowTechnicians);
  const primaryJob = values.jobRows.find((r) => r.productId) ?? values.jobRows[0];
  const product = productList.find((p) => p.id === primaryJob?.productId);
  const teeth = parseTeethInput(primaryJob?.teeth ?? "");
  const stepHours = calcJobStepHours(values.jobRows, productList);
  const legacyHours = calcJobLegacyDeptHours(values.jobRows, productList);
  const schedule = workflowDatesToLegacySchedule(values.workflowDates);

  const set = <K extends keyof LabCase>(key: K, value: LabCase[K]) => {
    if (JSON.stringify(original[key]) !== JSON.stringify(value)) {
      patch[key] = value;
    }
  };

  if (values.dentistId !== original.dentistId) {
    patch.dentistId = values.dentistId;
    patch.dentistName = dentist?.name ?? original.dentistName;
    patch.practiceName = dentist?.practiceName ?? original.practiceName;
  }
  set("patientName", values.patientName);
  set("patientPhone", values.patientPhone || undefined);
  set("patientEmail", values.patientEmail || undefined);
  set("dateReceived", values.orderDate);
  set("dueDate", values.dueDate);
  set("fitDate", values.fitDate || undefined);
  set("priority", values.priority as LabCase["priority"]);
  set("status", values.status);
  set("impressionType", values.impressionType || undefined);
  set("modelDate", schedule.modelDate);
  set("millingDate", schedule.millingDate);
  set("qcDate", schedule.qcDate);
  set("designStartDate", schedule.designStartDate);
  set("ceramicStartDate", schedule.ceramicStartDate);
  set("deliveryDate", schedule.deliveryDate);
  set("deliveryMethod", values.deliveryMethod);
  set(
    "trackingNumber",
    values.deliveryMethod === "courier" ? values.trackingNumber.trim() || undefined : undefined,
  );
  set("redoType", values.redoType);
  set("patientShadeTaking", values.patientShadeTaking);
  set("patientShadeDate", values.patientShadeDate || undefined);
  set("componentsRequired", values.componentsRequired);
  set("componentsOrdered", values.componentsOrdered);
  set(
    "componentItems",
    values.componentsRequired === "yes" && values.componentsOrdered === "yes"
      ? values.componentRows.filter((r) => r.name.trim())
      : undefined,
  );
  const componentEtas = values.componentRows.map((r) => r.orderEta).filter(Boolean).sort();
  set("componentsOrderEta", componentEtas[0] || undefined);

  set("workflowTechnicians", Object.keys(workflowTechnicians).length > 0 ? workflowTechnicians : undefined);
  set("digitalTechnicianId", legacyTechnicians.digitalTechnicianId);
  set("digitalTechnicianName", legacyTechnicians.digitalTechnicianName);
  set("ceramicTechnicianId", legacyTechnicians.ceramicTechnicianId);
  set("ceramicTechnicianName", legacyTechnicians.ceramicTechnicianName);

  if (JSON.stringify(normalizedTechnicianIds) !== JSON.stringify(originalTechnicianIds)) {
    patch.workflowTechnicians =
      Object.keys(workflowTechnicians).length > 0 ? workflowTechnicians : undefined;
    patch.digitalTechnicianId = legacyTechnicians.digitalTechnicianId;
    patch.digitalTechnicianName = legacyTechnicians.digitalTechnicianName;
    patch.ceramicTechnicianId = legacyTechnicians.ceramicTechnicianId;
    patch.ceramicTechnicianName = legacyTechnicians.ceramicTechnicianName;
  }

  const originalWorkflowDates = mapWorkflowDatesForForm(original);
  if (JSON.stringify(values.workflowDates ?? {}) !== JSON.stringify(originalWorkflowDates)) {
    patch.modelDate = schedule.modelDate;
    patch.millingDate = schedule.millingDate;
    patch.qcDate = schedule.qcDate;
    patch.designStartDate = schedule.designStartDate;
    patch.ceramicStartDate = schedule.ceramicStartDate;
    patch.deliveryDate = schedule.deliveryDate;
  }

  if (product) {
    set("productId", product.id);
    set("productName", product.name);
    set("units", jobRowUnits(primaryJob));
    set("teeth", teeth);
    set("shade", primaryJob.shade || undefined);
    set("stumpShade", primaryJob.stumpShade || undefined);
    set("designHoursRequired", legacyHours.designHours);
    set("ceramicHoursRequired", legacyHours.ceramicHours);
    set("modelHoursRequired", stepHours.modelHours);
    set("millingHoursRequired", stepHours.millingHours);
    set("qcHoursRequired", stepHours.qcHours);
  }

  const dentistNotesChanged =
    JSON.stringify(values.dentistNotes) !== JSON.stringify(original.dentistCaseNotes ?? []);
  if (dentistNotesChanged) {
    patch.dentistCaseNotes = values.dentistNotes;
  }

  const caseNotesChanged =
    JSON.stringify(values.internalNotes) !==
    JSON.stringify(
      (original.caseNotes?.length ?? 0) > 0
        ? original.caseNotes
        : legacyTextToCaseNotes(original.internalNotes, toDateInputValue(original.dateReceived), {
            idPrefix: "internal",
          }),
    );
  if (caseNotesChanged) {
    patch.caseNotes = values.internalNotes;
  }

  const jobRowsChanged =
    normalizeJobRowsForCompare(values.jobRows) !==
    normalizeJobRowsForCompare(mapJobRowsForForm(original));
  if (jobRowsChanged) {
    patch.jobRows = values.jobRows;
  }

  return patch;
}
