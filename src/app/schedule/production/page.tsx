"use client";

import { useMemo } from "react";
import Box from "@mui/material/Box";
import { CaseTimelineGrid, ScheduleTimelineLegend } from "@/features/schedule/CaseTimelineGrid";
import { useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { usePagination } from "@/hooks/usePagination";
import { buildTimelineRows } from "@/lib/schedule/buildScheduleEvents";

export default function Page() {
  const { visibleDays, filteredCases } = useScheduleFilters();
  const rows = useMemo(
    () => buildTimelineRows(filteredCases, visibleDays),
    [filteredCases, visibleDays],
  );
  const { paginatedItems, page, rowsPerPage, total, setPage, setRowsPerPage, rowsPerPageOptions } =
    usePagination(rows, 10);

  return (
    <>
      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper" }}>
        <CaseTimelineGrid
          visibleDays={visibleDays}
          rows={paginatedItems}
          viewMode="month"
          fixedPageSize={rowsPerPage}
        />
        <TablePaginationBar
          count={total}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={setRowsPerPage}
          rowsPerPageOptions={rowsPerPageOptions}
        />
      </Box>
      <ScheduleTimelineLegend />
    </>
  );
}
