"use client";

import { DayCalendarGrid } from "@/features/schedule/DayCalendarGrid";
import { useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";

export function DayCalendarPage() {
  const { selectedDay, cases, products, technicianUsers } = useScheduleFilters();

  return (
    <DayCalendarGrid
      date={selectedDay}
      cases={cases}
      products={products}
      technicians={technicianUsers}
    />
  );
}
