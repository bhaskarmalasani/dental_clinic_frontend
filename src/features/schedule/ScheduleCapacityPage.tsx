"use client";

import { CapacityCalendar } from "@/features/schedule/CapacityCalendar";
import { useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";

export function ScheduleCapacityPage() {
  const { visibleDays, cases, technicianFilter, updateCase, technicianUsers } = useScheduleFilters();

  return (
    <CapacityCalendar
      visibleDays={visibleDays}
      cases={cases}
      technicianFilter={technicianFilter}
      technicians={technicianUsers}
      onUpdateCase={updateCase}
    />
  );
}
