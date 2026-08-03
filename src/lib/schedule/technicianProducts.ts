import { jobRowUnits } from "@/lib/cases";
import { matchesScheduleSearch } from "@/lib/schedule/buildScheduleEvents";
import { technicianHoursOnDate, technicianStageAssignmentsOnDate, technicianStepLabelsOnDate } from "@/lib/schedule/capacity";
import { WORKFLOW_STEP_NAMES, type WorkflowStep } from "@/config/workflow";
import type { LabConfig } from "@/config/lab";
import type { CaseJobRow, LabCase, User } from "@/types";

export interface TechScheduleProductItem {
  key: string;
  case: LabCase;
  productId: string;
  productName: string;
  teeth: string;
  units: number;
  hours: number;
  stepLabel: string;
}

export interface DayCalendarStageItem {
  key: string;
  case: LabCase;
  step: WorkflowStep;
  stepLabel: string;
  productId: string;
  productName: string;
  teeth: string;
  units: number;
  hours: number;
}

export function caseJobRowsForSchedule(c: LabCase): CaseJobRow[] {
  const rows = c.jobRows?.filter((r) => r.productId || r.productName);
  if (rows && rows.length > 0) return rows;
  return [
    {
      id: `${c.id}-primary`,
      productId: c.productId,
      productName: c.productName,
      teeth: c.teeth?.length ? c.teeth.join(", ") : "",
      units: c.units,
      shade: c.shade ?? "",
      stumpShade: c.stumpShade ?? "",
      notes: "",
    },
  ];
}

export function expandCaseToProductItems(
  labCase: LabCase,
  caseHours: number,
  stepLabel: string,
): TechScheduleProductItem[] {
  const rows = caseJobRowsForSchedule(labCase);
  const totalUnits = rows.reduce((sum, row) => sum + jobRowUnits(row), 0) || rows.length;

  return rows.map((row, index) => ({
    key: `${labCase.id}-${row.id ?? index}`,
    case: labCase,
    productId: row.productId || labCase.productId,
    productName: row.productName || labCase.productName,
    teeth: row.teeth ?? "",
    units: jobRowUnits(row),
    hours: Math.round(((caseHours * jobRowUnits(row)) / totalUnits) * 10) / 10,
    stepLabel,
  }));
}

export function productsForTechnicianOnDate(
  cases: LabCase[],
  tech: User,
  date: string,
  config: LabConfig,
  search = "",
): TechScheduleProductItem[] {
  const items: TechScheduleProductItem[] = [];

  for (const c of cases) {
    const caseHours = technicianHoursOnDate(c, tech, date, config);
    if (caseHours <= 0) continue;
    const stepLabel = technicianStepLabelsOnDate(c, tech, date);
    items.push(...expandCaseToProductItems(c, caseHours, stepLabel));
  }

  const filtered = search.trim()
    ? items.filter((item) =>
        matchesScheduleSearch(item.case, search, {
          productName: item.productName,
          teeth: item.teeth,
        }),
      )
    : items;

  return filtered.sort(
    (a, b) =>
      a.case.caseNumber.localeCompare(b.case.caseNumber) ||
      a.productName.localeCompare(b.productName),
  );
}

/** One box per workflow stage on a date for a technician (stages may fall on different days). */
export function dayCalendarStagesForTechnician(
  cases: LabCase[],
  tech: User,
  date: string,
  config: LabConfig,
): DayCalendarStageItem[] {
  const items: DayCalendarStageItem[] = [];

  for (const c of cases) {
    const assignments = technicianStageAssignmentsOnDate(c, tech, date, config);
    for (const { step, hours } of assignments) {
      const stepLabel = WORKFLOW_STEP_NAMES[step];
      const productItems = expandCaseToProductItems(c, hours, stepLabel);
      for (const item of productItems) {
        items.push({
          key: `${c.id}-${step}-${item.key}`,
          case: c,
          step,
          stepLabel,
          productId: item.productId,
          productName: item.productName,
          teeth: item.teeth,
          units: item.units,
          hours: item.hours,
        });
      }
    }
  }

  return items.sort(
    (a, b) =>
      a.stepLabel.localeCompare(b.stepLabel) ||
      a.case.caseNumber.localeCompare(b.case.caseNumber) ||
      a.productName.localeCompare(b.productName),
  );
}
