"use client";

import { useMemo, useState } from "react";
import { format, getDay, parseISO } from "date-fns";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import { DragScrollBox } from "@/components/ui/DragScrollBox";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ScheduleCaseEditPanel } from "@/features/schedule/ScheduleCaseEditPanel";
import { SidePanel, SidePanelContent, SidePanelTitle } from "@/components/ui/SidePanel";
import { getTodayIso } from "@/lib/utils";
import {
  buildMonthAssignmentCapacityDays,
  CAPACITY_LEVEL_COLORS,
  CAPACITY_LEVEL_THEMES,
  type CapacityLevel,
  type DayDepartmentLoad,
} from "@/lib/schedule/capacity";
import { formatDate } from "@/lib/utils";
import Chip from "@mui/material/Chip";
import {
  AVAILABILITY_STATUS_THEME,
  availabilityLegendTheme,
  getAvailabilityStatusTheme,
  getDayStatusLabel,
  getExtraAvailabilitySubLabel,
  type DayAvailabilityStatus,
} from "@/lib/schedule/technicianAvailability";
import { ScheduleLegendSwatch } from "@/components/ui/ScheduleLegend";
import { useLabSettings } from "@/providers/lab-settings-provider";
import { useListAvailabilityQuery } from "@/store";
import type { LabCase, TechDepartment, TechnicianAvailabilityEvent, User } from "@/types";

const CASE_LIST_MAX_HEIGHT = 200;
const hiddenScrollbarSx = {
  overflowY: "auto",
  maxHeight: CASE_LIST_MAX_HEIGHT,
  scrollbarWidth: "none",
  msOverflowStyle: "none",
  "&::-webkit-scrollbar": { display: "none" },
} as const;

const DEPT_LABEL: Record<TechDepartment, string> = {
  digital: "Digital",
  ceramic: "Ceramic",
};

function formatHoursShort(h: number) {
  return Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`;
}

function formatHoursRatio(hours: number, capacity: number) {
  const h = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return `${h}/${capacity}`;
}

function worstLevel(a: CapacityLevel, b: CapacityLevel): CapacityLevel {
  const order: Record<CapacityLevel, number> = { good: 0, full: 1, over: 2 };
  return order[a] >= order[b] ? a : b;
}

function worstDayAccentLevel(day: DayDepartmentLoad): CapacityLevel {
  const levels: CapacityLevel[] = [];
  if (day.digitalCapacity > 0) levels.push(day.digitalLevel);
  if (day.ceramicCapacity > 0) levels.push(day.ceramicLevel);
  if (levels.length === 0) return "good";
  return levels.reduce((worst, level) => worstLevel(worst, level), "good");
}

function deptMetrics(day: DayDepartmentLoad, dept: TechDepartment) {
  if (dept === "digital") {
    return {
      count: day.digitalCount,
      hours: day.digitalHours,
      capacity: day.digitalCapacity,
      level: day.digitalLevel,
      cases: day.digitalCases,
    };
  }
  return {
    count: day.ceramicCount,
    hours: day.ceramicHours,
    capacity: day.ceramicCapacity,
    level: day.ceramicLevel,
    cases: day.ceramicCases,
  };
}

function CapacityDayTooltip({ day }: { day: DayDepartmentLoad }) {
  const d = parseISO(day.date);

  return (
    <Box sx={{ p: 0.5, minWidth: 280, maxWidth: 380 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.8125rem", color: "#fff", display: "block", mb: 0.85, textAlign: "center" }}>
        {format(d, "EEE, d MMM yyyy")}
      </Typography>
      {(["digital", "ceramic"] as const).map((dept) => {
        const m = deptMetrics(day, dept);
        const color = m.capacity > 0 ? CAPACITY_LEVEL_COLORS[m.level] : "rgba(255,255,255,0.45)";
        return (
          <Box key={dept} sx={{ mb: 1, "&:last-child": { mb: 0 } }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color, display: "block", textAlign: "center", mb: 0.5 }}>
              {DEPT_LABEL[dept]} · {m.count} case{m.count === 1 ? "" : "s"} · {formatHoursRatio(m.hours, m.capacity)}h
            </Typography>
            {m.cases.length === 0 ? (
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.45)", fontStyle: "italic", textAlign: "center", display: "block" }}>
                No {DEPT_LABEL[dept].toLowerCase()} work
              </Typography>
            ) : (
              <Box sx={hiddenScrollbarSx}>
                {m.cases.map((item) => {
                  const c = item.caseData;
                  return (
                    <Box key={`${dept}-${item.id}`} sx={{ py: 0.45, "&:not(:last-child)": { borderBottom: "1px solid rgba(255,255,255,0.08)" } }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: "#fff", display: "block", lineHeight: 1.25 }}>
                        {c.caseNumber}
                        <Box component="span" sx={{ fontWeight: 600, color: "rgba(255,255,255,0.7)", ml: 0.5 }}>
                          · {formatHoursShort(item.hours)}
                        </Box>
                      </Typography>
                      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)", display: "block", lineHeight: 1.3, mt: 0.1 }}>
                        {c.productName} · {item.technicianName || "Unassigned"}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

function CapacityCasesDialog({
  day,
  dept,
  open,
  onClose,
  onSelectCase,
}: {
  day: DayDepartmentLoad | null;
  dept: TechDepartment | null;
  open: boolean;
  onClose: () => void;
  onSelectCase: (caseId: string) => void;
}) {
  if (!day || !dept) return null;

  const d = parseISO(day.date);
  const m = deptMetrics(day, dept);

  return (
    <SidePanel open={open} onClose={onClose} width="xs">
      <SidePanelTitle sx={{ pb: 1 }}>
        {DEPT_LABEL[dept]} — {format(d, "d MMM yyyy")}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontWeight: 400 }}>
          {m.count} case{m.count === 1 ? "" : "s"} ·{" "}
          <Box component="span" sx={{ color: CAPACITY_LEVEL_COLORS[m.level], fontWeight: 600 }}>
            {formatHoursRatio(m.hours, m.capacity)}h
          </Box>
        </Typography>
      </SidePanelTitle>
      <SidePanelContent dividers sx={{ p: 0 }}>
        {m.cases.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
            No {DEPT_LABEL[dept].toLowerCase()} work on this day.
          </Typography>
        ) : (
          <List disablePadding>
            {m.cases.map((item) => {
              const c = item.caseData;
              return (
                <ListItemButton key={item.id} onClick={() => onSelectCase(c.id)} sx={{ py: 1.25, borderBottom: 1, borderColor: "divider" }}>
                  <ListItemText
                    primary={<Typography variant="body2" sx={{ fontWeight: 700 }}>{c.caseNumber}</Typography>}
                    secondary={`${c.patientName} · ${c.productName} · ${item.hours}h · ${item.technicianName || "Unassigned"} · Due ${formatDate(c.dueDate)}`}
                  />
                  <ChevronRightIcon fontSize="small" color="action" />
                </ListItemButton>
              );
            })}
          </List>
        )}
      </SidePanelContent>
    </SidePanel>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_PER_ROW = 7;

function DepartmentRow({
  label,
  count,
  hours,
  capacity,
  level,
  onOpen,
}: {
  label: string;
  count: number;
  hours: number;
  capacity: number;
  level: CapacityLevel;
  onOpen: () => void;
}) {
  const color = capacity > 0 ? CAPACITY_LEVEL_COLORS[level] : "text.disabled";
  const clickable = count > 0;

  const inner = (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 0.5, minWidth: 0, width: "100%" }}>
      <Typography component="span" variant="caption" sx={{ color: "text.secondary", fontWeight: 600, fontSize: "0.62rem", lineHeight: 1.3, whiteSpace: "nowrap" }}>
        {label}{" "}
        <Box component="span" sx={{ color: clickable ? "primary.main" : "text.primary", fontWeight: 700, textDecoration: clickable ? "underline" : "none" }}>
          {count}
        </Box>
      </Typography>
      <Typography component="span" variant="caption" sx={{ fontWeight: 700, fontSize: "0.68rem", lineHeight: 1.3, color, whiteSpace: "nowrap", flexShrink: 0 }}>
        {capacity > 0 ? formatHoursRatio(hours, capacity) : "—"}
      </Typography>
    </Box>
  );

  if (!clickable) {
    return (
      <Box sx={{ px: 0.25, py: 0.2, width: "100%" }}>
        {inner}
      </Box>
    );
  }

  return (
    <ListItemButton
      dense
      disableGutters
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      sx={{ px: 0.25, py: 0.2, borderRadius: 1, minHeight: "unset", width: "100%", cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}
    >
      {inner}
    </ListItemButton>
  );
}

const TOOLTIP_SLOT_PROPS = {
  tooltip: {
    sx: {
      bgcolor: "#1e293b",
      border: "1px solid #334155",
      boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
      p: 1.5,
      maxWidth: "none",
    },
  },
  arrow: { sx: { color: "#1e293b" } },
};

function filteredTechDept(day: DayDepartmentLoad): TechDepartment {
  return day.digitalTechCount > 0 ? "digital" : "ceramic";
}

function TechnicianStatusChip({ status }: { status: DayAvailabilityStatus }) {
  const label = getDayStatusLabel(status);
  if (!label) return null;
  const theme = getAvailabilityStatusTheme(status);
  return (
    <Chip
      size="small"
      label={label}
      sx={{
        height: 22,
        fontWeight: 700,
        fontSize: "0.6875rem",
        bgcolor: theme.bg,
        color: theme.text,
        border: 1,
        borderColor: theme.border,
        maxWidth: "100%",
        "& .MuiChip-label": { px: 0.75 },
      }}
    />
  );
}

function DayCell({
  day,
  technicianFilter,
  filterTech,
  events,
  onOpen,
}: {
  day: DayDepartmentLoad;
  technicianFilter?: string | null;
  filterTech?: User | null;
  events: TechnicianAvailabilityEvent[];
  onOpen: (day: DayDepartmentLoad, dept: TechDepartment) => void;
}) {
  const isToday = day.date === getTodayIso();
  const d = parseISO(day.date);
  const accent = worstDayAccentLevel(day);
  const filtered = Boolean(technicianFilter);
  const dept = filtered ? filteredTechDept(day) : null;
  const filteredMetrics = dept ? deptMetrics(day, dept) : null;
  const status = day.technicianStatus;
  const blocking =
    filtered &&
    status &&
    (filteredMetrics?.capacity ?? 0) <= 0 &&
    Boolean(getDayStatusLabel(status));
  const statusTheme = status ? getAvailabilityStatusTheme(status) : null;

  return (
    <Box
      className="capacity-day-cell"
      sx={{
        minHeight: 88,
        p: 1,
        borderRadius: 1.5,
        border: "1px solid",
        borderColor: isToday ? "primary.main" : blocking && statusTheme ? statusTheme.border : "divider",
        borderTop: `3px solid ${
          blocking && statusTheme ? statusTheme.border : CAPACITY_LEVEL_COLORS[accent]
        }`,
        bgcolor: isToday
          ? "rgba(13,148,136,0.06)"
          : blocking && statusTheme
            ? statusTheme.bg
            : "background.paper",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      <Tooltip title={<CapacityDayTooltip day={day} />} placement="top" arrow enterDelay={400} slotProps={TOOLTIP_SLOT_PROPS}>
        <Typography
          component="span"
          variant="caption"
          sx={{ fontWeight: 700, color: isToday ? "primary.main" : "text.primary", fontSize: "0.8125rem", lineHeight: 1.2, display: "inline-block", width: "fit-content" }}
        >
          {format(d, "d")}
        </Typography>
      </Tooltip>
      <Stack spacing={0.35} sx={{ mt: "auto", width: "100%" }}>
        {filtered && filteredMetrics && filteredMetrics.capacity > 0 ? (
          <DepartmentRow
            label={DEPT_LABEL[dept!]}
            count={filteredMetrics.count}
            hours={filteredMetrics.hours}
            capacity={filteredMetrics.capacity}
            level={filteredMetrics.level}
            onOpen={() => onOpen(day, dept!)}
          />
        ) : filtered && filteredMetrics && filteredMetrics.capacity <= 0 && status && getDayStatusLabel(status) ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 0.25 }}>
            <TechnicianStatusChip status={status} />
          </Box>
        ) : (
          <>
            {(!technicianFilter || day.digitalCapacity > 0 || day.digitalCount > 0) && (
              <DepartmentRow
                label="Digital"
                count={day.digitalCount}
                hours={day.digitalHours}
                capacity={day.digitalCapacity}
                level={day.digitalLevel}
                onOpen={() => onOpen(day, "digital")}
              />
            )}
            {(!technicianFilter || day.ceramicCapacity > 0 || day.ceramicCount > 0) && (
              <DepartmentRow
                label="Ceramic"
                count={day.ceramicCount}
                hours={day.ceramicHours}
                capacity={day.ceramicCapacity}
                level={day.ceramicLevel}
                onOpen={() => onOpen(day, "ceramic")}
              />
            )}
          </>
        )}
        {filtered && status === "extra" && filteredMetrics && filteredMetrics.capacity > 0 && filterTech && (
          <Typography variant="caption" sx={{ fontSize: "0.625rem", color: AVAILABILITY_STATUS_THEME.extra.text, fontWeight: 600, textAlign: "center" }}>
            {getExtraAvailabilitySubLabel(filterTech, day.date, events)}
          </Typography>
        )}
        {filtered && status === "partial" && filteredMetrics && filteredMetrics.capacity > 0 && (
          <Typography variant="caption" sx={{ fontSize: "0.625rem", color: AVAILABILITY_STATUS_THEME.partial.text, fontWeight: 600, textAlign: "center" }}>
            {filteredMetrics.capacity}h partial
          </Typography>
        )}
      </Stack>
    </Box>
  );
}

function CapacityLegend({ technicianFilter }: { technicianFilter?: string | null }) {
  const capacityItems = (
    [
      ["good", "Below Capacity"],
      ["full", "At Capacity"],
      ["over", "Over Capacity"],
    ] as const
  ).map(([level, label]) => ({
    label,
    theme: CAPACITY_LEVEL_THEMES[level],
  }));

  const availabilityItems = technicianFilter
    ? [
        { label: "Leave", theme: availabilityLegendTheme("leave") },
        { label: "Holiday", theme: availabilityLegendTheme("holiday") },
      ]
    : [];

  const items = [
    ...capacityItems,
    { label: "Week off / no capacity (—)", theme: availabilityLegendTheme("off") },
    ...availabilityItems,
  ];

  return (
    <Stack direction="row" spacing={2} sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: "divider", flexWrap: "wrap", justifyContent: "center", gap: 1 }}>
      {items.map(({ label, theme }) => (
        <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <ScheduleLegendSwatch theme={theme} />
          <Typography variant="caption" color="text.secondary">
            {label}
          </Typography>
        </Box>
      ))}
      <Typography variant="caption" color="text.secondary" sx={{ width: "100%", textAlign: "center", mt: 0.5 }}>
        {technicianFilter
          ? `${technicianFilter} — booked / daily capacity (matches Workload) · Click case count to open and edit`
          : "Digital & Ceramic totals by technician type — booked hours sum each tech's assigned work · Click case count to open and edit"}
      </Typography>
    </Stack>
  );
}

function WeekdayRow() {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${DAYS_PER_ROW}, minmax(0, 1fr))`, gap: 1, mb: 1 }}>
      {WEEKDAYS.map((d) => (
        <Typography key={d} variant="caption" align="center" sx={{ fontWeight: 600, color: "text.disabled", textTransform: "uppercase", fontSize: "0.65rem" }}>
          {d}
        </Typography>
      ))}
    </Box>
  );
}

type DayModalState = { day: DayDepartmentLoad; dept: TechDepartment } | null;

export function CapacityCalendar({
  visibleDays,
  cases,
  technicianFilter,
  technicians,
  onUpdateCase,
}: {
  visibleDays: string[];
  cases: LabCase[];
  technicianFilter?: string | null;
  technicians: User[];
  onUpdateCase: (id: string, partial: Partial<LabCase>) => void;
}) {
  const { config } = useLabSettings();

  const range = useMemo(() => {
    if (visibleDays.length === 0) return null;
    const sorted = [...visibleDays].sort();
    return { from: sorted[0], to: sorted[sorted.length - 1] };
  }, [visibleDays]);

  const { data: availabilityEvents = [] } = useListAvailabilityQuery(range ?? { from: "", to: "" }, {
    skip: !range,
  });

  const [dayModal, setDayModal] = useState<DayModalState>(null);
  const [editCaseId, setEditCaseId] = useState<string | null>(null);

  const days = useMemo(
    () =>
      buildMonthAssignmentCapacityDays(
        visibleDays,
        cases,
        technicians,
        config,
        availabilityEvents,
        technicianFilter,
      ),
    [visibleDays, cases, technicians, config, availabilityEvents, technicianFilter],
  );

  const filterTech = useMemo(
    () => (technicianFilter ? technicians.find((t) => t.name === technicianFilter) ?? null : null),
    [technicianFilter, technicians],
  );

  const modalDay = useMemo(() => {
    if (!dayModal) return null;
    return days.find((d) => d.date === dayModal.day.date) ?? dayModal.day;
  }, [days, dayModal]);

  if (days.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 6 }}>
        No days in this period.
      </Typography>
    );
  }

  const firstDow = getDay(parseISO(visibleDays[0]));
  const padStart = firstDow === 0 ? 6 : firstDow - 1;
  const cells: (DayDepartmentLoad | null)[] = [...Array(padStart).fill(null), ...days];
  while (cells.length % DAYS_PER_ROW !== 0) cells.push(null);
  const monthWeeks: (DayDepartmentLoad | null)[][] = [];
  for (let i = 0; i < cells.length; i += DAYS_PER_ROW) {
    monthWeeks.push(cells.slice(i, i + DAYS_PER_ROW));
  }

  return (
    <>
      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2, bgcolor: "grey.50" }}>
        <DragScrollBox sx={{ overflowX: "auto" }}>
          <Box sx={{ minWidth: 560 }}>
            <WeekdayRow />
            <Stack spacing={1}>
              {monthWeeks.map((week, wi) => (
                <Box key={wi} sx={{ display: "grid", gridTemplateColumns: `repeat(${DAYS_PER_ROW}, minmax(0, 1fr))`, gap: 1 }}>
                  {week.map((day, di) =>
                    day ? (
                      <DayCell
                        key={day.date}
                        day={day}
                        technicianFilter={technicianFilter}
                        filterTech={filterTech}
                        events={availabilityEvents}
                        onOpen={(d, dept) => setDayModal({ day: d, dept })}
                      />
                    ) : (
                      <Box key={`e-${wi}-${di}`} sx={{ minHeight: 88 }} />
                    ),
                  )}
                </Box>
              ))}
            </Stack>
          </Box>
        </DragScrollBox>

        <CapacityLegend technicianFilter={technicianFilter} />
      </Paper>

      <CapacityCasesDialog
        day={modalDay}
        dept={dayModal?.dept ?? null}
        open={!!dayModal && !editCaseId}
        onClose={() => {
          setDayModal(null);
          setEditCaseId(null);
        }}
        onSelectCase={setEditCaseId}
      />

      <ScheduleCaseEditPanel
        caseId={editCaseId}
        cases={cases}
        open={!!editCaseId}
        onClose={() => setEditCaseId(null)}
      />
    </>
  );
}
