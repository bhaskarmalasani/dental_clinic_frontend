"use client";

import { TechnicianScheduleGrid } from "@/features/schedule/TechnicianScheduleGrid";
import { useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";

export function ScheduleTechnicianPage() {
  const { weekDays, filteredCases, technicianFilter, products, technicianUsers } = useScheduleFilters();

  return (
    <TechnicianScheduleGrid
      weekDays={weekDays}
      cases={filteredCases}
      technicianFilter={technicianFilter}
      products={products}
      technicians={technicianUsers}
    />
  );
}
