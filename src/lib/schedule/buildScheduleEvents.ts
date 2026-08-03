import { format, endOfWeek, startOfWeek } from "date-fns";
import { listCalendarDates } from "@/config/lab";
import type { LabCase } from "@/types";
import {
  getCaseScheduleRange,
  getScheduleStageOnDate,
  getTimelineMilestoneOnDate,
  SCHEDULE_STAGE_LABELS,
  scheduleTimelineLegend,
  TIMELINE_STAGE_LABELS,
  type ScheduleDisplayStage,
} from "@/lib/schedule/scheduleDates";
import { caseMatchesTechnicianFilter } from "@/lib/cases";
import type { CaseStatus } from "@/types";

function formatCaseTechnicians(c: LabCase): string {
  const parts = [c.digitalTechnicianName, c.ceramicTechnicianName].filter(Boolean);
  return parts.length > 0 ? parts.join(" / ") : "Unassigned";
}

export type ScheduleStatusFilter = CaseStatus | "all";

export {
  scheduleTimelineLegend as timelineLegend,
};

export interface ScheduleCaseItem {
  id: string;
  caseNumber: string;
  dentistName: string;
  practiceName: string;
  currentStatus: CaseStatus;
  stageOnDay: ScheduleDisplayStage;
  stageLabel: string;
  digitalTechnicianName?: string;
  ceramicTechnicianName?: string;
  dueDate: string;
}

export interface TechnicianDayGroup {
  name: string;
  cases: ScheduleCaseItem[];
}

export interface DayOrders {
  date: string;
  cases: ScheduleCaseItem[];
  byTechnician: TechnicianDayGroup[];
}

function listAllDates(start: string, end: string): string[] {
  return listCalendarDates(start, end);
}

function listWorkingDates(start: string, end: string): string[] {
  return listAllDates(start, end);
}

function toDayItem(c: LabCase, date: string, stageOnDay: ScheduleDisplayStage): ScheduleCaseItem {
  return {
    id: c.id,
    caseNumber: c.caseNumber,
    dentistName: c.dentistName,
    practiceName: c.practiceName,
    currentStatus: c.status,
    stageOnDay,
    stageLabel: SCHEDULE_STAGE_LABELS[stageOnDay],
    digitalTechnicianName: c.digitalTechnicianName,
    ceramicTechnicianName: c.ceramicTechnicianName,
    dueDate: c.dueDate,
  };
}

/** One row per case per day across the full workflow span. */
export function expandCaseToScheduleDays(c: LabCase): { date: string; item: ScheduleCaseItem }[] {
  const { start, end } = getCaseScheduleRange(c);
  return listWorkingDates(start, end).map((date) => {
    const stageOnDay = getScheduleStageOnDate(c, date);
    return { date, item: toDayItem(c, date, stageOnDay) };
  });
}

export function normalizeScheduleSearchQuery(search: string): string {
  return search.trim().toLowerCase();
}

export function matchesScheduleSearch(
  c: LabCase,
  search: string,
  item?: { productName?: string; teeth?: string },
): boolean {
  const q = normalizeScheduleSearchQuery(search);
  if (!q) return true;

  const shared = [
    c.caseNumber,
    c.id,
    c.patientName,
    c.dentistName,
    c.practiceName,
    c.digitalTechnicianName,
    c.ceramicTechnicianName,
    ...(c.workflowTechnicians
      ? Object.values(c.workflowTechnicians).map((tech) => tech?.name)
      : []),
  ];

  if (item) {
    const haystack = [...shared, item.productName, item.teeth, c.productName]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  }

  const haystack = [
    ...shared,
    c.productName,
    c.productId,
    ...(c.jobRows?.flatMap((row) => [row.productName, row.productId, row.teeth, row.notes]) ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(q);
}

export function filterScheduleCases(
  cases: LabCase[],
  status: ScheduleStatusFilter,
  search: string,
  technicianName?: string,
): LabCase[] {
  const q = normalizeScheduleSearchQuery(search);

  return cases.filter((c) => {
    if (status !== "all" && c.status !== status) return false;
    if (technicianName && !caseMatchesTechnicianFilter(c, technicianName)) return false;
    if (!q) return true;
    return matchesScheduleSearch(c, search);
  });
}

export function groupCasesByScheduleDay(cases: LabCase[]): DayOrders[] {
  const map = new Map<string, Map<string, ScheduleCaseItem>>();

  for (const c of cases) {
    for (const { date, item } of expandCaseToScheduleDays(c)) {
      const day = map.get(date) ?? new Map<string, ScheduleCaseItem>();
      day.set(`${c.id}-${date}`, item);
      map.set(date, day);
    }
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, itemsMap]) => {
      const items = [...itemsMap.values()];
      const techMap = new Map<string, ScheduleCaseItem[]>();
      for (const item of items) {
        const tech =
          item.digitalTechnicianName && item.ceramicTechnicianName
            ? `${item.digitalTechnicianName} / ${item.ceramicTechnicianName}`
            : item.digitalTechnicianName ?? item.ceramicTechnicianName ?? "Unassigned";
        const list = techMap.get(tech) ?? [];
        list.push(item);
        techMap.set(tech, list);
      }
      return {
        date,
        cases: items,
        byTechnician: [...techMap.entries()].map(([name, techCases]) => ({
          name,
          cases: techCases,
        })),
      };
    });
}

export function buildMonthEvents(days: DayOrders[]) {
  return days.map((day) => ({
    id: `day-${day.date}`,
    title: `cases - ${day.cases.length}`,
    start: day.date,
    allDay: true,
    extendedProps: { day, count: day.cases.length },
  }));
}

export interface TimelineDaySegment {
  date: string;
  active: boolean;
  stage: CaseStatus | null;
  stageLabel: string;
}

export interface TimelineCaseRow {
  id: string;
  caseNumber: string;
  patientName: string;
  dentistName: string;
  technicianName: string;
  rangeStart: string;
  rangeEnd: string;
  segments: TimelineDaySegment[];
  caseData: LabCase;
}

export type ScheduleViewMode = "day" | "week" | "month";

export function getMonthDayStrings(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return listAllDates(format(first, "yyyy-MM-dd"), format(last, "yyyy-MM-dd"));
}

export function getVisibleDayStrings(viewDate: Date, mode: ScheduleViewMode): string[] {
  if (mode === "day") {
    return [format(viewDate, "yyyy-MM-dd")];
  }
  if (mode === "week") {
    const start = startOfWeek(viewDate, { weekStartsOn: 1 });
    const end = endOfWeek(viewDate, { weekStartsOn: 1 });
    return listAllDates(format(start, "yyyy-MM-dd"), format(end, "yyyy-MM-dd"));
  }
  return getMonthDayStrings(viewDate.getFullYear(), viewDate.getMonth());
}

export function formatScheduleViewTitle(viewDate: Date, mode: ScheduleViewMode): string {
  if (mode === "day") {
    return format(viewDate, "EEEE, d MMMM yyyy");
  }
  if (mode === "week") {
    const start = startOfWeek(viewDate, { weekStartsOn: 1 });
    const end = endOfWeek(viewDate, { weekStartsOn: 1 });
    return `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`;
  }
  return format(viewDate, "MMMM yyyy");
}

/** One row per case with per-day stage segments across the visible date range. */
export function buildTimelineRows(cases: LabCase[], visibleDays: string[]): TimelineCaseRow[] {
  if (visibleDays.length === 0) return [];

  const rangeStart = visibleDays[0];
  const rangeEnd = visibleDays[visibleDays.length - 1];

  return cases
    .map((c) => {
      const { start, end } = getCaseScheduleRange(c);
      if (end < rangeStart || start > rangeEnd) return null;

      const segments: TimelineDaySegment[] = visibleDays.map((date) => {
        const inRange = date >= start && date <= end;
        const stage = inRange ? getTimelineMilestoneOnDate(c, date) : null;
        return {
          date,
          active: stage !== null,
          stage,
          stageLabel: stage ? TIMELINE_STAGE_LABELS[stage] : "",
        };
      });

      if (end < rangeStart || start > rangeEnd) return null;

      return {
        id: c.id,
        caseNumber: c.caseNumber,
        patientName: c.patientName,
        dentistName: c.dentistName,
        technicianName: formatCaseTechnicians(c),
        rangeStart: start,
        rangeEnd: end,
        segments,
        caseData: c,
      };
    })
    .filter((row): row is TimelineCaseRow => row !== null)
    .sort((a, b) => a.rangeStart.localeCompare(b.rangeStart) || a.caseNumber.localeCompare(b.caseNumber));
}

export function buildStageDayEvents(cases: LabCase[]) {
  const events: {
    id: string;
    title: string;
    start: string;
    allDay: boolean;
    extendedProps: Record<string, unknown>;
    classNames: string[];
  }[] = [];

  for (const c of cases) {
    for (const { date, item } of expandCaseToScheduleDays(c)) {
      events.push({
        id: `${c.id}-${date}`,
        title: `${c.caseNumber} · ${item.stageLabel}`,
        start: date,
        allDay: true,
        classNames: [`fc-stage-${item.stageOnDay}`],
        extendedProps: {
          caseItem: item,
          dentistName: c.dentistName,
          technicianName: formatCaseTechnicians(c),
          stageOnDay: item.stageOnDay,
        },
      });
    }
  }

  return events;
}
