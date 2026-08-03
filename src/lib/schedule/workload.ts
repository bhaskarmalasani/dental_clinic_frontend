import type { LabConfig } from "@/config/lab";
import { getTodayIso, addDays } from "@/lib/utils";
import { bookedHoursForTechByAssignment, caseHoursForTech } from "@/lib/schedule/capacity";
import {
  getTechnicianAvailableHours,
  getDayAvailabilityStatus,
  getDayStatusLabel,
  techDefaultHoursPerDay,
  AVAILABILITY_STATUS_THEME,
  availabilityLegendTheme,
  WORKLOAD_OVERLOAD_THEME,
} from "@/lib/schedule/technicianAvailability";
import type { LabCase, LabLocation, TechDepartment, TechnicianAvailabilityEvent, User } from "@/types";

export interface TechCaseItem {
  id: string;
  caseNumber: string;
  productName: string;
  hours: number;
  dueDate: string;
  status: string;
}

export interface TechnicianWorkload {
  id: string;
  name: string;
  department: TechDepartment;
  hoursPerDay: number;
  bookedToday: number;
  freeToday: number;
  bookedThisWeek: number;
  freeThisWeek: number;
  activeCases: TechCaseItem[];
  nextFreeDate: string | null;
}

function techCasesForDept(cases: LabCase[], lab: LabLocation, tech: User) {
  return cases.filter(
    (c) =>
      c.lab === lab &&
      c.status !== "ready_for_dispatch" &&
      c.status !== "completed" &&
      (c.digitalTechnicianName === tech.name ||
        c.ceramicTechnicianName === tech.name ||
        Object.values(c.workflowTechnicians ?? {}).some(
          (assigned) => assigned?.id === tech.id || assigned?.name === tech.name,
        )),
  );
}

export interface TechDayAvailability {
  id: string;
  name: string;
  department: TechDepartment;
  hoursPerDay: number;
  booked: number;
  free: number;
}

export function getTechnicianAvailabilityForDate(
  technicians: User[],
  cases: LabCase[],
  lab: LabLocation,
  config: LabConfig,
  date: string,
  events: TechnicianAvailabilityEvent[] = [],
): TechDayAvailability[] {
  const labCases = cases.filter((c) => c.lab === lab);

  return technicians
    .filter((t) => t.lab === lab && t.role === "technician" && t.active)
    .map((tech) => {
      const dept = tech.department ?? "digital";
      const booked = bookedHoursForTechByAssignment(labCases, tech, date, config);
      const hoursPerDay = getTechnicianAvailableHours(tech, date, config, events, booked);
      if (hoursPerDay <= 0) {
        return {
          id: tech.id,
          name: tech.name,
          department: dept as TechDepartment,
          hoursPerDay: techDefaultHoursPerDay(tech, config),
          booked: 0,
          free: 0,
        };
      }
      return {
        id: tech.id,
        name: tech.name,
        department: dept as TechDepartment,
        hoursPerDay,
        booked,
        free: Math.round(Math.max(0, hoursPerDay - booked) * 10) / 10,
      };
    });
}

export interface TechPeriodAvailability {
  id: string;
  name: string;
  hoursPerDay: number;
  booked: number;
  free: number;
  capacity: number;
}

export function getTechnicianAvailabilityForRange(
  technicians: User[],
  cases: LabCase[],
  lab: LabLocation,
  config: LabConfig,
  startDate: string,
  endDate: string,
  events: TechnicianAvailabilityEvent[] = [],
): TechPeriodAvailability[] {
  const dates: string[] = [];
  const d = new Date(startDate + "T12:00:00");
  const end = new Date(endDate + "T12:00:00");
  while (d <= end) {
    const date = d.toISOString().slice(0, 10);
    dates.push(date);
    d.setDate(d.getDate() + 1);
  }

  const labCases = cases.filter((c) => c.lab === lab);

  return technicians
    .filter((t) => t.lab === lab && t.role === "technician" && t.active)
    .map((tech) => {
      const workingDates = dates.filter((date) => {
        const booked = bookedHoursForTechByAssignment(labCases, tech, date, config);
        return getTechnicianAvailableHours(tech, date, config, events, booked) > 0;
      });
      const dailyCapacity = workingDates.reduce((sum, date) => {
        const booked = bookedHoursForTechByAssignment(labCases, tech, date, config);
        return sum + getTechnicianAvailableHours(tech, date, config, events, booked);
      }, 0);
      const booked = Math.round(
        workingDates.reduce(
          (s, date) => s + bookedHoursForTechByAssignment(labCases, tech, date, config),
          0,
        ) * 10,
      ) / 10;
      return {
        id: tech.id,
        name: tech.name,
        hoursPerDay: techDefaultHoursPerDay(tech, config),
        booked,
        free: Math.round(Math.max(0, dailyCapacity - booked) * 10) / 10,
        capacity: Math.round(dailyCapacity * 10) / 10,
      };
    });
}

export function getTechnicianWorkloads(
  technicians: User[],
  cases: LabCase[],
  lab: LabLocation,
  config: LabConfig,
  today = getTodayIso(),
  events: TechnicianAvailabilityEvent[] = [],
): TechnicianWorkload[] {
  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const labCases = cases.filter((c) => c.lab === lab);

  return technicians
    .filter((t) => t.lab === lab && t.role === "technician" && t.active)
    .map((tech) => {
      const dept = tech.department ?? "digital";
      const techCases = techCasesForDept(cases, lab, tech);
      const defaultHours = techDefaultHoursPerDay(tech, config);

      const todayBooked = bookedHoursForTechByAssignment(labCases, tech, today, config);
      const todayCapacity = getTechnicianAvailableHours(tech, today, config, events, todayBooked);
      const bookedToday = todayCapacity > 0 ? todayBooked : 0;

      const workingWeekDates = weekDates.filter((d) => {
        const booked = bookedHoursForTechByAssignment(labCases, tech, d, config);
        return getTechnicianAvailableHours(tech, d, config, events, booked) > 0;
      });
      const weekCapacity = workingWeekDates.reduce((sum, d) => {
        const booked = bookedHoursForTechByAssignment(labCases, tech, d, config);
        return sum + getTechnicianAvailableHours(tech, d, config, events, booked);
      }, 0);
      const bookedThisWeek = workingWeekDates.reduce(
        (s, d) => s + bookedHoursForTechByAssignment(labCases, tech, d, config),
        0,
      );

      let nextFreeDate: string | null = null;
      for (let i = 0; i < 14; i++) {
        const d = addDays(today, i);
        const booked = bookedHoursForTechByAssignment(labCases, tech, d, config);
        const cap = getTechnicianAvailableHours(tech, d, config, events, booked);
        if (cap <= 0) continue;
        if (booked < cap) {
          nextFreeDate = d;
          break;
        }
      }

      const activeCases: TechCaseItem[] = techCases
        .map((c) => ({
          id: c.id,
          caseNumber: c.caseNumber,
          productName: c.productName,
          hours: caseHoursForTech(c, dept as TechDepartment),
          dueDate: c.dueDate,
          status: c.status,
        }))
        .filter((c) => c.hours > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

      return {
        id: tech.id,
        name: tech.name,
        department: dept as TechDepartment,
        hoursPerDay: defaultHours,
        bookedToday,
        freeToday: Math.round(Math.max(0, todayCapacity - bookedToday) * 10) / 10,
        bookedThisWeek: Math.round(bookedThisWeek * 10) / 10,
        freeThisWeek: Math.round(Math.max(0, weekCapacity - bookedThisWeek) * 10) / 10,
        activeCases,
        nextFreeDate,
      };
    });
}

export const WORKLOAD_STATUS_COLORS = {
  off: AVAILABILITY_STATUS_THEME.off.text,
  leave: AVAILABILITY_STATUS_THEME.leave.text,
  holiday: AVAILABILITY_STATUS_THEME.holiday.text,
  partial: AVAILABILITY_STATUS_THEME.partial.text,
  extra: AVAILABILITY_STATUS_THEME.extra.text,
  capacity: AVAILABILITY_STATUS_THEME.working.text,
  overload: WORKLOAD_OVERLOAD_THEME.text,
} as const;

export const WORKLOAD_LEGEND_ITEMS = [
  { label: "Week off", theme: availabilityLegendTheme("off") },
  { label: "Leave", theme: availabilityLegendTheme("leave") },
  { label: "Holiday", theme: availabilityLegendTheme("holiday") },
  { label: "Partial hours", theme: availabilityLegendTheme("partial") },
  { label: "Extra day / hours", theme: availabilityLegendTheme("extra") },
  { label: "Booked / capacity", theme: availabilityLegendTheme("working") },
  { label: "Over capacity", theme: WORKLOAD_OVERLOAD_THEME },
] as const;

export type TechHoursState = "unavailable" | "free" | "full" | "overload";

export interface TechHoursDisplay {
  state: TechHoursState;
  label: string;
  color: string;
  theme: { bg: string; border: string; text: string };
  status?: "off" | "holiday" | "leave" | "partial" | "extra" | "working";
}

export const TECH_DEPARTMENT_LABEL: Record<TechDepartment, string> = {
  digital: "Design",
  ceramic: "Ceramic",
};

export interface TechAvailabilityRow {
  tech: User;
  booked: number | null;
  dailyCapacity: number;
  status?: "off" | "holiday" | "leave" | "partial" | "extra" | "working";
}

function formatWorkloadHours(hours: number): string {
  if (Number.isInteger(hours)) return String(hours);
  const fixed = hours.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
}

/** Daily hours capacity for a technician (default profile hours). */
export function technicianDailyCapacity(tech: User, config: LabConfig): number {
  return Math.round(techDefaultHoursPerDay(tech, config) > 0 ? techDefaultHoursPerDay(tech, config) : 8);
}

const OFF_LABELS: Record<string, string> = {
  holiday: getDayStatusLabel("holiday"),
  leave: getDayStatusLabel("leave"),
  off: getDayStatusLabel("off"),
};

export function getTechHoursDisplay(
  booked: number | null,
  dailyCapacity: number,
  status?: TechAvailabilityRow["status"],
): TechHoursDisplay {
  if (status === "holiday" || status === "leave" || status === "off") {
    const theme = availabilityLegendTheme(status);
    return {
      state: "unavailable",
      label: OFF_LABELS[status] ?? "—",
      color: theme.text,
      theme,
      status,
    };
  }

  if (booked === null || dailyCapacity <= 0) {
    const theme = availabilityLegendTheme("off");
    return { state: "unavailable", label: "—", color: theme.text, theme, status };
  }

  const capacity = Math.round(dailyCapacity > 0 ? dailyCapacity : 8);
  const label = `${formatWorkloadHours(booked)}/${capacity}`;
  if (status === "extra") {
    const theme = availabilityLegendTheme("extra");
    return { state: "free", label, color: theme.text, theme, status };
  }
  if (status === "partial") {
    if (booked > capacity) {
      return {
        state: "overload",
        label,
        color: WORKLOAD_OVERLOAD_THEME.text,
        theme: WORKLOAD_OVERLOAD_THEME,
        status,
      };
    }
    const theme = availabilityLegendTheme("partial");
    return { state: "free", label, color: theme.text, theme, status };
  }
  if (booked > capacity) {
    return {
      state: "overload",
      label,
      color: WORKLOAD_OVERLOAD_THEME.text,
      theme: WORKLOAD_OVERLOAD_THEME,
      status,
    };
  }
  const theme = availabilityLegendTheme("working");
  return { state: "free", label, color: theme.text, theme, status };
}

export function buildTechAvailabilityList(
  technicians: User[],
  date: string,
  config: LabConfig,
  cases: LabCase[],
  lab: LabLocation,
  events: TechnicianAvailabilityEvent[] = [],
): TechAvailabilityRow[] {
  const availability = getTechnicianAvailabilityForDate(technicians, cases, lab, config, date, events);
  const byId = new Map(availability.map((a) => [a.id, a]));

  return technicians.map((tech) => {
    const booked = bookedHoursForTechByAssignment(
      cases.filter((c) => c.lab === lab),
      tech,
      date,
      config,
    );
    const dayStatus = getDayAvailabilityStatus(tech, date, config, events, booked);
    const available = getTechnicianAvailableHours(tech, date, config, events, booked);
    const row = byId.get(tech.id);

    if (available <= 0) {
      return {
        tech,
        booked: null,
        dailyCapacity: technicianDailyCapacity(tech, config),
        status: dayStatus === "working" ? "off" : dayStatus,
      };
    }

    return {
      tech,
      booked: row?.booked ?? 0,
      dailyCapacity: available,
      status: dayStatus,
    };
  });
}
