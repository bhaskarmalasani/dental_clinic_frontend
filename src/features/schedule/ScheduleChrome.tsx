"use client";

import { format } from "date-fns";
import { DataLoader } from "@/components/ui/DataLoader";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import CalendarViewMonthIcon from "@mui/icons-material/CalendarViewMonth";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import EngineeringIcon from "@mui/icons-material/Engineering";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageFilterFieldSx } from "@/components/layout/PageFilterBar";
import { WeekdayFilterDateField } from "@/components/ui/WeekdayDateField";
import { ScheduleFiltersProvider, useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";
import { getTodayIso } from "@/lib/utils";

const SCHEDULE_VIEWS = [
  { href: "/schedule/day", label: "Day Calendar", icon: CalendarViewMonthIcon },
  { href: "/schedule/capacity", label: "Capacity", icon: CalendarViewMonthIcon },
  // { href: "/schedule/technician", label: "Technician Schedule", icon: EngineeringIcon },
  { href: "/schedule/availability", label: "Technician Availability", icon: CalendarViewMonthIcon },
  // Production — hidden for now; keep route and PAGE_META below when re-enabling
  // { href: "/schedule/production", label: "Production", icon: ViewTimelineIcon },
] as const;

function ScheduleSubNav() {
  const pathname = usePathname();
  const active =
    SCHEDULE_VIEWS.find((v) => pathname === v.href || pathname.startsWith(`${v.href}/`))?.href ??
    "/schedule/capacity";

  return (
    <Tabs
      value={active}
      sx={{
        mb: 2,
        minHeight: 40,
        borderBottom: 1,
        borderColor: "divider",
        "& .MuiTab-root": { minHeight: 40, textTransform: "none", fontWeight: 600, fontSize: "0.875rem" },
      }}
    >
      {SCHEDULE_VIEWS.map((view) => {
        const Icon = view.icon;
        return (
          <Tab
            key={view.href}
            value={view.href}
            label={view.label}
            icon={<Icon sx={{ fontSize: 18 }} />}
            iconPosition="start"
            component={Link}
            href={view.href}
          />
        );
      })}
    </Tabs>
  );
}

export function ScheduleLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const content = (
    <>
      <link rel="stylesheet" href="/assets/css/schedule-calendar.css" />
      <ScheduleChrome>{children}</ScheduleChrome>
    </>
  );

  if (pathname === "/schedule/availability") {
    return content;
  }

  return <ScheduleFiltersProvider>{content}</ScheduleFiltersProvider>;
}

const PAGE_META: Record<string, { title: string; description: string }> = {
  "/schedule/day": {
    title: "Schedule — Day Calendar",
    description:
      "Daily view by technician — each box is one workflow stage (Model, Design, Manufacturing, Ceramic, QC) for that day.",
  },
  "/schedule/capacity": {
    title: "Schedule — Capacity",
    description:
      "Design and Ceramic capacity per day — booked hours by technician type from step assignments. Click case count to open and edit.",
  },
  "/schedule/technician": {
    title: "Schedule — Technician Schedule",
    description:
      "Weekly view per technician — each technician has their own box with Mon–Sun columns. Use week navigation to move between weeks.",
  },
  "/schedule/availability": {
    title: "Schedule — Technician Availability",
    description: "Technician availability — working hours, leave, and lab holidays on a monthly calendar.",
  },
  "/schedule/production": {
    title: "Schedule — Production",
    description:
      "Case workflow milestones across the month — each row is a case; only milestone dates are coloured (not continuous bars).",
  },
};

const TECHNICIAN_FILTER_ALL = "All";

export function ScheduleChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/schedule/availability") {
    const meta = PAGE_META["/schedule/availability"];
    return (
      <>
        <PageHeader title={meta.title} description={meta.description} />
        <ScheduleSubNav />
        {children}
      </>
    );
  }
  const meta = PAGE_META[pathname] ?? PAGE_META["/schedule/capacity"];
  const {
    technicianFilter,
    setTechnicianFilter,
    technicians,
    canClear,
    handleClear,
    viewTitle,
    weekViewTitle,
    weekDays,
    goToday,
    goPrev,
    goNext,
    goPrevWeek,
    goNextWeek,
    goPrevDay,
    goNextDay,
    dayViewTitle,
    selectedDay,
    goToDay,
    loading,
  } = useScheduleFilters();

  const technicianOptions = useMemo(
    () => [TECHNICIAN_FILTER_ALL, ...technicians],
    [technicians],
  );

  const isTechnicianView = pathname === "/schedule/technician";
  const isDayView = pathname === "/schedule/day";
  const isCurrentWeek = weekDays.includes(getTodayIso());
  const isCurrentDay = selectedDay === getTodayIso();
  const toolbarTitle = isDayView ? dayViewTitle : isTechnicianView ? weekViewTitle : viewTitle;
  const isCurrentMonth = toolbarTitle === format(new Date(), "MMMM yyyy");
  const handlePrev = isDayView ? goPrevDay : isTechnicianView ? goPrevWeek : goPrev;
  const handleNext = isDayView ? goNextDay : isTechnicianView ? goNextWeek : goNext;
  const todayDisabled = isDayView ? isCurrentDay : isTechnicianView ? isCurrentWeek : isCurrentMonth;
  const todayLabel = isDayView ? "Today" : isTechnicianView ? "This Week" : "This Month";
  const prevLabel = isDayView ? "Previous day" : isTechnicianView ? "Previous week" : "Previous month";
  const nextLabel = isDayView ? "Next day" : isTechnicianView ? "Next week" : "Next month";

  return (
    <>
      <PageHeader title={meta.title} description={meta.description} />

      <ScheduleSubNav />

      <Box className="schedule-calendar-card">
        <Box className="schedule-timeline-toolbar">
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ flexWrap: "wrap", gap: 1, minWidth: 0, alignItems: "center" }}
          >
            <Stack direction="row" spacing={0.5} className="schedule-timeline-nav">
              <IconButton
                size="small"
                onClick={handlePrev}
                aria-label={prevLabel}
                className="schedule-timeline-nav-btn"
              >
                <ChevronLeftIcon />
              </IconButton>
              <Button
                size="small"
                variant="outlined"
                onClick={goToday}
                disabled={todayDisabled}
                className="schedule-timeline-today-btn"
              >
                {todayLabel}
              </Button>
              <IconButton
                size="small"
                onClick={handleNext}
                aria-label={nextLabel}
                className="schedule-timeline-nav-btn"
              >
                <ChevronRightIcon />
              </IconButton>
            </Stack>

            <Typography variant="subtitle1" className="schedule-timeline-title">
              {toolbarTitle}
            </Typography>
          </Stack>

          {!isDayView && (
            <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: "center" }}>
              <Autocomplete
                size="small"
                disableClearable
                options={technicianOptions}
                value={technicianFilter ?? TECHNICIAN_FILTER_ALL}
                onChange={(_, value) =>
                  setTechnicianFilter(value === TECHNICIAN_FILTER_ALL ? null : value)
                }
                sx={{ ...pageFilterFieldSx, width: { xs: "100%", sm: 200 } }}
                renderInput={(params) => (
                  <TextField {...params} label="Technician" size="small" />
                )}
                isOptionEqualToValue={(opt, val) => opt === val}
              />
              {canClear && (
                <Button
                  size="small"
                  variant="contained"
                  color="error"
                  onClick={handleClear}
                  startIcon={<CloseIcon sx={{ fontSize: 16 }} />}
                  sx={{ height: 36, flexShrink: 0, textTransform: "none", fontWeight: 600 }}
                >
                  Clear
                </Button>
              )}
            </Stack>
          )}

          {isDayView && (
            <WeekdayFilterDateField
              label="Select date"
              value={selectedDay}
              onChange={goToDay}
              sx={{ ...pageFilterFieldSx, width: { xs: "100%", sm: 168 }, flexShrink: 0 }}
            />
          )}
        </Box>

        {loading ? (
          <DataLoader centered size="md" />
        ) : (
          children
        )}
      </Box>
    </>
  );
}
