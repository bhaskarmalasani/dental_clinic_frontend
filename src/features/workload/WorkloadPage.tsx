"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import { DragScrollTableContainer } from "@/components/ui/DragScrollTableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { PageFilterDate, PageFilterSelect } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { getSerialNumber, SNO_LABEL, snoCellSx, snoHeadCellSx, tableHeadCellSx } from "@/components/ui/tableStyles";
import { buildTechAvailabilityList, getTechHoursDisplay, WORKLOAD_LEGEND_ITEMS } from "@/lib/schedule/workload";
import { ScheduleLegendBadge, ScheduleLegendBar } from "@/components/ui/ScheduleLegend";
import { usePagination } from "@/hooks/usePagination";
import { useLabSettings } from "@/providers/lab-settings-provider";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { listCalendarDates } from "@/config/lab";
import { getTodayIso, addDays } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useCases } from "@/providers/cases-provider";
import { useListAvailabilityQuery, useUsers } from "@/store";

function TechHoursCell({
  booked,
  capacity,
  status,
}: {
  booked: number | null;
  capacity: number;
  status?: "off" | "holiday" | "leave" | "partial" | "extra" | "working";
}) {
  const { label, theme } = getTechHoursDisplay(booked, capacity, status);
  return <ScheduleLegendBadge theme={theme} label={label} />;
}

function TechHoursLegend() {
  return (
    <ScheduleLegendBar
      items={[...WORKLOAD_LEGEND_ITEMS]}
      sx={{ px: 1.5, py: 0.75 }}
    />
  );
}

type DateFilter = "today" | "this_week" | "this_month" | "this_year" | "custom";

const FILTER_LABEL: Record<DateFilter, string> = {
  today: "Today",
  this_week: "This Week",
  this_month: "This Month",
  this_year: "This Year",
  custom: "Custom Date Range",
};

function mondayOfWeek(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

function getFilterRange(filter: DateFilter, today: string, customStart: string, customEnd: string) {
  const ref = new Date(today + "T12:00:00");

  switch (filter) {
    case "today":
      return { start: today, end: today };
    case "this_week": {
      const start = mondayOfWeek(today);
      return { start, end: addDays(start, 6) };
    }
    case "this_month": {
      const start = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}-01`;
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).toISOString().slice(0, 10);
      return { start, end };
    }
    case "this_year": {
      const year = ref.getFullYear();
      return { start: `${year}-01-01`, end: `${year}-12-31` };
    }
    case "custom":
      return {
        start: customStart <= customEnd ? customStart : customEnd,
        end: customStart <= customEnd ? customEnd : customStart,
      };
  }
}

function dayLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-NZ", { weekday: "short", day: "numeric", month: "short" });
}

function formatRangeLabel(start: string, end: string) {
  const startDate = parseISO(start);
  const endDate = parseISO(end);
  if (start === end) return format(startDate, "EEE, d MMM yyyy");
  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${format(startDate, "d")} – ${format(endDate, "d MMM yyyy")}`;
  }
  return `${format(startDate, "d MMM yyyy")} – ${format(endDate, "d MMM yyyy")}`;
}

const workloadSnoHeadSx = {
  ...snoHeadCellSx,
  width: "1%",
  whiteSpace: "nowrap",
  pl: 2,
  pr: 5,
};
const workloadSnoCellSx = {
  ...snoCellSx,
  width: "1%",
  whiteSpace: "nowrap",
  pl: 2,
  pr: 5,
};
const workloadDateHeadSx = {
  ...tableHeadCellSx,
  width: "1%",
  whiteSpace: "nowrap",
  pl: 3,
  pr: 2,
};
const workloadDateCellSx = {
  width: "1%",
  whiteSpace: "nowrap",
  pl: 3,
  pr: 2,
};
const workloadTechHeadSx = {
  ...tableHeadCellSx,
  width: "auto",
};

export function WorkloadPage() {
  const { config } = useLabSettings();
  const { user } = useAuth();
  const { getTechnicians } = useUsers();
  const today = getTodayIso();

  const [filter, setFilter] = useState<DateFilter>("this_week");
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(addDays(today, 6));

  const range = useMemo(() => getFilterRange(filter, today, customStart, customEnd), [filter, today, customStart, customEnd]);

  const { data: availabilityEvents = [] } = useListAvailabilityQuery({
    from: range.start,
    to: range.end,
  });

  const technicians = useMemo(
    () => (user?.lab ? getTechnicians(user.lab) : []),
    [getTechnicians, user?.lab],
  );
  const { cases } = useCases();

  const dates = useMemo(() => listCalendarDates(range.start, range.end), [range]);

  const grid = useMemo(
    () =>
      dates.map((date) => ({
        date,
        rows: user?.lab
          ? buildTechAvailabilityList(technicians, date, config, cases, user.lab, availabilityEvents)
          : [],
      })),
    [dates, technicians, config, cases, user?.lab, availabilityEvents],
  );

  const { paginatedItems, page, rowsPerPage, total, setPage, setRowsPerPage, rowsPerPageOptions } =
    usePagination(grid, 10);

  const defaultWeekStart = mondayOfWeek(today);
  const defaultWeekEnd = addDays(defaultWeekStart, 6);
  const canClearFilters = filter !== "this_week";

  const handleClearFilters = () => {
    setFilter("this_week");
    setCustomStart(today);
    setCustomEnd(defaultWeekEnd);
  };

  const rangeLabel = formatRangeLabel(range.start, range.end);

  return (
    <>
      <PageHeader title="Workload" />

      <Card sx={{ overflow: "hidden" }}>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 1,
            px: 1.5,
            py: 1,
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          <PageFilterSelect
            label="Period"
            labelId="workload-period-filter"
            value={filter}
            onChange={(v) => setFilter(v as DateFilter)}
            sx={{ width: { xs: "100%", sm: 168 } }}
          >
            {(Object.keys(FILTER_LABEL) as DateFilter[]).map((key) => (
              <MenuItem key={key} value={key}>
                {FILTER_LABEL[key]}
              </MenuItem>
            ))}
          </PageFilterSelect>

          {filter === "custom" ? (
            <>
              <PageFilterDate
                label="From"
                value={customStart}
                onChange={setCustomStart}
                sx={{ width: { xs: "100%", sm: 148 } }}
              />
              <PageFilterDate
                label="To"
                value={customEnd}
                onChange={setCustomEnd}
                sx={{ width: { xs: "100%", sm: 148 } }}
              />
            </>
          ) : null}

          {canClearFilters ? (
            <Button
              variant="contained"
              size="small"
              onClick={handleClearFilters}
              disableElevation
              sx={{
                flexShrink: 0,
                minWidth: "auto",
                height: 36,
                px: 1.5,
                whiteSpace: "nowrap",
                fontSize: "0.8125rem",
                fontWeight: 600,
                textTransform: "none",
                bgcolor: "#dc2626",
                color: "#fff",
                boxShadow: "none",
                "&:hover": { bgcolor: "#b91c1c", boxShadow: "none" },
              }}
            >
              Clear
            </Button>
          ) : null}

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              ml: { sm: "auto" },
              width: { xs: "100%", sm: "auto" },
              fontWeight: 500,
              fontSize: "0.8125rem",
            }}
          >
            {rangeLabel}
            {total > 0 ? ` · ${total} day${total === 1 ? "" : "s"}` : null}
          </Typography>
        </Box>

        <TechHoursLegend />

        <CardContent sx={{ p: 0 }}>
          <DragScrollTableContainer sx={{ overflow: "auto" }}>
            <Table size="small" stickyHeader sx={{ width: "100%" }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={workloadSnoHeadSx}>{SNO_LABEL}</TableCell>
                  <TableCell sx={workloadDateHeadSx}>Date</TableCell>
                  {technicians.map((t) => (
                    <TableCell key={t.id} sx={workloadTechHeadSx} align="center">
                      {t.name}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedItems.map((row, i) => (
                  <TableRow
                    key={row.date}
                    hover
                    sx={{
                      bgcolor: row.date === today ? "rgba(13, 148, 136, 0.06)" : undefined,
                      "& td": { py: 1 },
                    }}
                  >
                    <TableCell sx={workloadSnoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                    <TableCell
                      sx={{
                        ...workloadDateCellSx,
                        fontWeight: row.date === today ? 600 : 400,
                      }}
                    >
                      {dayLabel(row.date)}
                    </TableCell>
                    {row.rows.map(({ tech, booked, dailyCapacity: cellCapacity, status }) => (
                      <TableCell key={tech.id} align="center" sx={{ px: 1.5 }}>
                        <TechHoursCell booked={booked} capacity={cellCapacity} status={status} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DragScrollTableContainer>
          <TablePaginationBar
            count={total}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
            rowsPerPageOptions={rowsPerPageOptions}
          />
        </CardContent>
      </Card>
    </>
  );
}
