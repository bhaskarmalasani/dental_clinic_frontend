import type { LabConfig } from "@/config/lab";
import type { WorkflowStep, WorkflowStepTechnicianIds } from "@/config/workflow";
import type { WorkflowStepDates } from "@/lib/schedule/workflowDates";
import type { TechnicianAvailabilityEvent, User } from "@/types";

export const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
] as const;

export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

export type DayAvailabilityStatus = "off" | "holiday" | "leave" | "partial" | "extra" | "working";

export const AVAILABILITY_TYPE_LABELS: Record<"leave" | "holiday" | "half_day", string> = {
  leave: "Leave",
  holiday: "Holiday",
  half_day: "Partial Working hours",
};

/** Short label shown on calendar cells and workload grid. */
export const DAY_STATUS_LABELS: Record<DayAvailabilityStatus, string> = {
  working: "",
  leave: "Leave",
  holiday: "Holiday",
  partial: "",
  extra: "",
  off: "Week off",
};

/** Shared colors for week off, leave, holiday, etc. across Workload, Availability, and Schedule. */
export const AVAILABILITY_STATUS_THEME = {
  working: { text: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
  off: { text: "#0f766e", bg: "#ccfbf1", border: "#5eead4" },
  leave: { text: "#b91c1c", bg: "#fee2e2", border: "#fca5a5" },
  holiday: { text: "#7c3aed", bg: "#f3e8ff", border: "#c084fc" },
  partial: { text: "#d97706", bg: "#fffbeb", border: "#fcd34d" },
  extra: { text: "#2563eb", bg: "#eff6ff", border: "#93c5fd" },
} as const;

/** Over-capacity on workload — distinct from leave (same family, stronger red). */
export const WORKLOAD_OVERLOAD_THEME = {
  text: "#dc2626",
  bg: "#fef2f2",
  border: "#f87171",
} as const;

export type AvailabilityLegendStatus = keyof typeof AVAILABILITY_STATUS_THEME;

export function availabilityLegendTheme(status: AvailabilityLegendStatus) {
  return AVAILABILITY_STATUS_THEME[status];
}

export const AVAILABILITY_CALENDAR_LEGEND_ITEMS = [
  { status: "working" as const, label: "Working day" },
  { status: "off" as const, label: "Week off" },
  { status: "leave" as const, label: "Leave" },
  { status: "holiday" as const, label: "Holiday" },
  { status: "partial" as const, label: "Partial hours" },
  { status: "extra" as const, label: "Extra day / hours" },
] as const;

export function availabilityCalendarLegendItems() {
  return AVAILABILITY_CALENDAR_LEGEND_ITEMS.map(({ status, label }) => ({
    label,
    theme: availabilityLegendTheme(status),
  }));
}

export function getAvailabilityStatusTheme(status: DayAvailabilityStatus) {
  return AVAILABILITY_STATUS_THEME[status];
}

export const MAX_AVAILABILITY_HOURS_PER_DAY = 24;

function resolveCustomAvailabilityHours(
  personal: TechnicianAvailabilityEvent,
  defaultHours: number,
): number {
  const raw = personal.hours != null ? Number(personal.hours) : defaultHours / 2;
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.round(Math.min(raw, MAX_AVAILABILITY_HOURS_PER_DAY) * 100) / 100;
}

export function isScheduledExtraWorkDay(
  tech: User,
  dateStr: string,
  events: TechnicianAvailabilityEvent[],
): boolean {
  const workingDays = normalizeWorkingDays(tech.workingDays);
  return !workingDays.includes(isoWeekday(dateStr)) || isLabHolidayOnDate(events, dateStr);
}

export function getExtraAvailabilitySubLabel(
  tech: User,
  dateStr: string,
  events: TechnicianAvailabilityEvent[],
): string {
  return isScheduledExtraWorkDay(tech, dateStr, events) ? "Extra day" : "Extra hours";
}

export function getDayStatusLabel(status: DayAvailabilityStatus): string {
  return DAY_STATUS_LABELS[status] ?? "";
}

/** Leave, holiday, or profile week-off — blocks work display. */
export function isBlockingAvailabilityStatus(status: DayAvailabilityStatus): boolean {
  return status === "leave" || status === "holiday" || status === "off";
}

/** Label for profile week-off / leave / lab holiday. */
export function getBlockingAvailabilityLabel(status: DayAvailabilityStatus): string {
  return isBlockingAvailabilityStatus(status) ? getDayStatusLabel(status) : "";
}

/** Label for availability overrides: partial working hours or extra work day. */
export function getCustomAvailabilityLabel(
  status: DayAvailabilityStatus,
  tech: User,
  date: string,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  committedBookedHours = 0,
): string {
  if (status === "partial") {
    const hours = getTechnicianAvailableHours(tech, date, config, events, committedBookedHours);
    return hours > 0 ? `${hours}h` : "";
  }
  if (status === "extra") {
    return getExtraAvailabilitySubLabel(tech, date, events);
  }
  return "";
}

/** Booked case hours on a date — used to auto-grant capacity on lab holidays / week off. */
export type CommittedBookedHoursResolver = (
  tech: Pick<User, "id" | "name">,
  dateStr: string,
) => number;

function hasAutoExtraDayFromCommittedWork(committedBookedHours: number): boolean {
  return committedBookedHours > 0;
}

function toDateOnly(value: string): string {
  return value.slice(0, 10);
}

export function isoWeekday(dateStr: string): number {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay();
  return day === 0 ? 7 : day;
}

export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  const d = toDateOnly(dateStr);
  return d >= toDateOnly(startDate) && d <= toDateOnly(endDate);
}

function normalizeWorkingDays(days: number[] | undefined): number[] {
  if (!days?.length) return DEFAULT_WORKING_DAYS;
  return [...new Set(days.filter((d) => d >= 1 && d <= 7))].sort((a, b) => a - b);
}

export function isTechnicianWeekOffDay(tech: User, dateStr: string): boolean {
  return !normalizeWorkingDays(tech.workingDays).includes(isoWeekday(dateStr));
}

export function techDefaultHoursPerDay(tech: User, config: LabConfig): number {
  return tech.hoursPerDay ?? config.hoursPerDay ?? 8;
}

function findLabHoliday(events: TechnicianAvailabilityEvent[], dateStr: string) {
  return events.find(
    (event) =>
      event.type === "holiday" &&
      !event.userId &&
      isDateInRange(dateStr, event.startDate, event.endDate),
  );
}

export function isLabHolidayOnDate(events: TechnicianAvailabilityEvent[], dateStr: string): boolean {
  return !!findLabHoliday(events, dateStr);
}

function findPersonalEvent(events: TechnicianAvailabilityEvent[], dateStr: string, userId: string) {
  return events.find(
    (event) =>
      event.userId === userId &&
      event.type !== "holiday" &&
      isDateInRange(dateStr, event.startDate, event.endDate),
  );
}

/** Available production hours for a technician on a date (0 = off / full leave / holiday). */
export function getTechnicianAvailableHours(
  tech: User,
  dateStr: string,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  committedBookedHours = 0,
): number {
  const defaultHours = techDefaultHoursPerDay(tech, config);
  const workingDays = normalizeWorkingDays(tech.workingDays);
  const personal = findPersonalEvent(events, dateStr, tech.id);
  const autoExtra = hasAutoExtraDayFromCommittedWork(committedBookedHours);

  if (personal?.type === "leave") return 0;

  if (personal?.type === "half_day") {
    const customHours = resolveCustomAvailabilityHours(personal, defaultHours);
    if (customHours <= 0) return 0;
    return customHours;
  }

  if (!workingDays.includes(isoWeekday(dateStr))) {
    return autoExtra ? Math.round(defaultHours * 100) / 100 : 0;
  }
  if (findLabHoliday(events, dateStr)) {
    return autoExtra ? Math.round(defaultHours * 100) / 100 : 0;
  }

  return Math.round(defaultHours * 100) / 100;
}

export function getDayAvailabilityStatus(
  tech: User,
  dateStr: string,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  committedBookedHours = 0,
): DayAvailabilityStatus {
  const defaultHours = techDefaultHoursPerDay(tech, config);
  const workingDays = normalizeWorkingDays(tech.workingDays);
  const personal = findPersonalEvent(events, dateStr, tech.id);
  const autoExtra = hasAutoExtraDayFromCommittedWork(committedBookedHours);

  if (personal?.type === "leave") return "leave";
  if (personal?.type === "half_day") {
    const customHours = resolveCustomAvailabilityHours(personal, defaultHours);
    if (customHours <= 0) return "leave";
    const isWeekOff = !workingDays.includes(isoWeekday(dateStr));
    const isHoliday = !!findLabHoliday(events, dateStr);
    if (isWeekOff || isHoliday) return "extra";
    if (customHours > defaultHours) return "extra";
    if (customHours < defaultHours) return "partial";
    return "working";
  }

  if (findLabHoliday(events, dateStr)) {
    return autoExtra ? "extra" : "holiday";
  }
  if (!workingDays.includes(isoWeekday(dateStr))) {
    return autoExtra ? "extra" : "off";
  }

  return "working";
}

export function isTechnicianWorkingDay(
  tech: User,
  dateStr: string,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  committedBookedHours = 0,
): boolean {
  return getTechnicianAvailableHours(tech, dateStr, config, events, committedBookedHours) > 0;
}

export function eventsForTechnician(events: TechnicianAvailabilityEvent[], userId: string) {
  return events.filter((e) => e.userId === userId);
}

export function labHolidayEvents(events: TechnicianAvailabilityEvent[]) {
  return events.filter((e) => e.type === "holiday" && !e.userId);
}

export function labHolidayRangesOverlap(
  startDate: string,
  endDate: string,
  holidays: TechnicianAvailabilityEvent[],
  excludeId?: number,
): boolean {
  const start = toDateOnly(startDate);
  const end = toDateOnly(endDate);
  return holidays.some((holiday) => {
    if (excludeId != null && holiday.id === excludeId) return false;
    const hStart = toDateOnly(holiday.startDate);
    const hEnd = toDateOnly(holiday.endDate);
    return start <= hEnd && end >= hStart;
  });
}

export function isPersonalLeaveType(type: TechnicianAvailabilityEvent["type"]): boolean {
  return type === "leave" || type === "half_day";
}

export function isFullLeaveType(type: TechnicianAvailabilityEvent["type"]): boolean {
  return type === "leave";
}

export function formatPartialDayHours(hours: number, defaultHours: number): string {
  return `${hours}h day (${defaultHours}h usual)`;
}

export function findPersonalLeaveOnDate(
  events: TechnicianAvailabilityEvent[],
  userId: string,
  dateStr: string,
): TechnicianAvailabilityEvent | undefined {
  return events.find(
    (event) =>
      event.userId === userId &&
      isPersonalLeaveType(event.type) &&
      isDateInRange(dateStr, event.startDate, event.endDate),
  );
}

/** Date span covering all provided ISO date strings (inclusive). */
export function availabilityRangeFromDates(dates: (string | undefined)[]): { from: string; to: string } | null {
  const valid = dates
    .filter((d): d is string => Boolean(d?.trim()))
    .map((d) => toDateOnly(d))
    .sort();
  if (!valid.length) return null;
  return { from: valid[0], to: valid[valid.length - 1] };
}

/**
 * Active technicians with available hours on a date (leave / holiday / week off excluded).
 * Technician type (digital/ceramic) does not restrict who can be assigned.
 */
export function availableTechniciansOnDate(
  technicians: User[],
  date: string | undefined,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  getCommittedBookedHours?: CommittedBookedHoursResolver,
): { id: string; name: string }[] {
  if (!date?.trim()) {
    return technicians.map((t) => ({ id: t.id, name: t.name }));
  }

  return technicians
    .filter((t) => {
      const committed = getCommittedBookedHours?.(t, date) ?? 0;
      return isTechnicianWorkingDay(t, date, config, events, committed);
    })
    .map((t) => ({ id: t.id, name: t.name }));
}

/** @deprecated Use availableTechniciansOnDate — step does not affect eligibility. */
export function techniciansForWorkflowStep(
  technicians: User[],
  _step: WorkflowStep,
  date: string | undefined,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  getCommittedBookedHours?: CommittedBookedHoursResolver,
): { id: string; name: string }[] {
  return availableTechniciansOnDate(technicians, date, config, events, getCommittedBookedHours);
}

export type WorkflowTechnicianAvailabilityIssue = {
  step: WorkflowStep;
  date: string;
  reason: "no_technicians" | "assigned_unavailable";
  technicianId?: string;
};

/** Steps where the assigned technician is unavailable or no technician can work on the date. */
export function getWorkflowTechnicianAvailabilityIssues(
  steps: readonly WorkflowStep[],
  dates: WorkflowStepDates,
  technicianIds: WorkflowStepTechnicianIds,
  technicians: User[],
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  getCommittedBookedHours?: CommittedBookedHoursResolver,
): WorkflowTechnicianAvailabilityIssue[] {
  const issues: WorkflowTechnicianAvailabilityIssue[] = [];

  for (const step of steps) {
    const date = dates[step]?.trim();
    if (!date) continue;

    const assignedId = technicianIds[step]?.trim();
    const available = availableTechniciansOnDate(
      technicians,
      date,
      config,
      events,
      getCommittedBookedHours,
    );

    if (assignedId) {
      if (!available.some((t) => t.id === assignedId)) {
        issues.push({ step, date, reason: "assigned_unavailable", technicianId: assignedId });
      }
    } else if (available.length === 0) {
      issues.push({ step, date, reason: "no_technicians" });
    }
  }

  return issues;
}

/** True if technician has at least one working day in the date list. */
export function technicianWorksAnyDay(
  tech: User,
  dates: string[],
  config: LabConfig,
  events: TechnicianAvailabilityEvent[] = [],
  getCommittedBookedHours?: CommittedBookedHoursResolver,
): boolean {
  return dates.some((date) => {
    const committed = getCommittedBookedHours?.(tech, date) ?? 0;
    return isTechnicianWorkingDay(tech, date, config, events, committed);
  });
}
