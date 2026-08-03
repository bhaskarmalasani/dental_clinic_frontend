"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import Box from "@mui/material/Box";
import { DragScrollBox } from "@/components/ui/DragScrollBox";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { getCaseStatusLabel, PRIORITY_LABELS } from "@/config/constants";
import { getTodayIso } from "@/lib/utils";
import type { ScheduleViewMode, TimelineCaseRow } from "@/lib/schedule/buildScheduleEvents";
import { ScheduleLegendSwatch } from "@/components/ui/ScheduleLegend";
import { timelineLegend } from "@/lib/schedule/buildScheduleEvents";
import { TIMELINE_STAGE_COLORS } from "@/lib/schedule/scheduleDates";
import { formatDate } from "@/lib/utils";
import type { LabCase } from "@/types";

function TooltipRow({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: "flex", gap: 1, py: 0.2 }}>
      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)", minWidth: 108, flexShrink: 0 }}>{label}</Typography>
      <Typography variant="caption" sx={{ fontWeight: 500, color: "#fff" }}>{value}</Typography>
    </Box>
  );
}

function CaseTimelineCaseTooltip({ c }: { c: LabCase }) {
  const totalHours = c.designHoursRequired + c.ceramicHoursRequired;
  const teeth = c.teeth.length > 0 ? c.teeth.join(", ") : "—";
  const dateOrDash = (d?: string) => (d ? formatDate(d) : "—");
  const formatHours = (h: number) => (Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`);

  return (
    <Box sx={{ p: 0.5, minWidth: 280, maxWidth: 340 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.8125rem", color: "#fff", display: "block" }}>
        {c.caseNumber}
      </Typography>
      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.75)", display: "block", mb: 1 }}>
        {c.productName} · {c.units} unit{c.units === 1 ? "" : "s"}
      </Typography>
      <TooltipRow label="Status" value={getCaseStatusLabel(c.status)} />
      <TooltipRow label="Priority" value={PRIORITY_LABELS[c.priority]} />
      <TooltipRow label="Patient" value={c.patientName} />
      <TooltipRow label="Dentist" value={c.dentistName} />
      <TooltipRow label="Practice" value={c.practiceName} />
      <TooltipRow label="Teeth" value={teeth} />
      {c.shade && <TooltipRow label="Shade" value={c.shade} />}
      <Divider sx={{ my: 1, borderColor: "rgba(255,255,255,0.15)" }} />
      <TooltipRow label="Received" value={dateOrDash(c.dateReceived)} />
      <TooltipRow label="Digital Date" value={dateOrDash(c.designStartDate)} />
      <TooltipRow label="Ceramic Date" value={dateOrDash(c.ceramicStartDate)} />
      <TooltipRow label="Due" value={dateOrDash(c.dueDate)} />
      <TooltipRow label="Delivery" value={dateOrDash(c.deliveryDate)} />
      <Divider sx={{ my: 1, borderColor: "rgba(255,255,255,0.15)" }} />
      <TooltipRow label="Digital Tech" value={c.digitalTechnicianName ?? "—"} />
      <TooltipRow label="Ceramic Tech" value={c.ceramicTechnicianName ?? "—"} />
      <Divider sx={{ my: 1, borderColor: "rgba(255,255,255,0.15)" }} />
      <TooltipRow label="Digital" value={formatHours(c.designHoursRequired)} />
      <TooltipRow label="Ceramic" value={formatHours(c.ceramicHoursRequired)} />
      <TooltipRow label="Total" value={formatHours(totalHours)} />
    </Box>
  );
}

export function ScheduleTimelineLegend() {
  const items = timelineLegend();
  return (
    <Stack direction="row" spacing={2} className="schedule-timeline-legend">
      {items.map((item) => (
        <Box key={item.stage} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <ScheduleLegendSwatch theme={{ bg: item.colors.bg, border: item.colors.border }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{item.label}</Typography>
        </Box>
      ))}
    </Stack>
  );
}

const CASE_COL_WIDTH = 168;
const TIMELINE_HEADER_HEIGHT = 52;

const VIEW_LAYOUT: Record<ScheduleViewMode, { dayMin: number; rowHeight: number }> = {
  day: { dayMin: 280, rowHeight: 48 },
  week: { dayMin: 100, rowHeight: 44 },
  month: { dayMin: 38, rowHeight: 40 },
};

export function CaseTimelineGrid({
  visibleDays,
  rows,
  viewMode,
  fixedPageSize,
}: {
  visibleDays: string[];
  rows: TimelineCaseRow[];
  viewMode: ScheduleViewMode;
  /** When set, grid height matches this many rows — horizontal scroll only (no vertical scroll). */
  fixedPageSize?: number;
}) {
  const layout = VIEW_LAYOUT[viewMode];
  const gridCols = `${CASE_COL_WIDTH}px 1fr`;
  const dayGridCols = `repeat(${visibleDays.length}, minmax(${layout.dayMin}px, 1fr))`;
  const horizontalOnly = fixedPageSize != null && fixedPageSize > 0;
  const rowSlots: (TimelineCaseRow | null)[] = horizontalOnly
    ? Array.from({ length: fixedPageSize }, (_, i) => rows[i] ?? null)
    : rows;
  if (rows.length === 0) {
    return (
      <Box className="schedule-timeline-empty">
        <Typography variant="body2" color="text.secondary">
          No cases in this period for the current filters.
        </Typography>
      </Box>
    );
  }

  return (
    <DragScrollBox
      className={[
        "schedule-timeline-scroll",
        horizontalOnly ? "schedule-timeline-scroll--horizontal-only" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Box sx={{ minWidth: CASE_COL_WIDTH + visibleDays.length * layout.dayMin }}>
        <Box
          className="schedule-timeline-header-row"
          sx={{
            display: "grid",
            gridTemplateColumns: gridCols,
            height: TIMELINE_HEADER_HEIGHT,
            minHeight: TIMELINE_HEADER_HEIGHT,
          }}
        >
          <Box className="schedule-timeline-corner">
            <Typography variant="caption" className="schedule-timeline-label">
              Case ID
            </Typography>
          </Box>
          <Box className="schedule-timeline-days-header" sx={{ display: "grid", gridTemplateColumns: dayGridCols }}>
            {visibleDays.map((date) => {
              const isToday = date === getTodayIso();
              const d = parseISO(date);
              return (
                <Box
                  key={date}
                  className={[
                    "schedule-timeline-header-cell",
                    "schedule-timeline-vline",
                    isToday ? "schedule-timeline-today" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <Typography
                    variant="caption"
                    className={`schedule-timeline-date-num${isToday ? " schedule-timeline-date-num--today" : ""}`}
                  >
                    {format(d, viewMode === "day" ? "d MMM" : "d")}
                  </Typography>
                  {viewMode !== "day" && (
                    <Typography variant="caption" className="schedule-timeline-date-dow">
                      {format(d, "EEE")}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Box>
        </Box>

        {rowSlots.map((row, rowIndex) => (
          <Box
            key={row?.id ?? `empty-${rowIndex}`}
            className={`schedule-timeline-data-row${rowIndex % 2 === 1 ? " schedule-timeline-data-row--alt" : ""}`}
            sx={{ display: "grid", gridTemplateColumns: gridCols, height: layout.rowHeight, minHeight: layout.rowHeight }}
          >
            <Box className="schedule-timeline-case-cell schedule-timeline-vline">
              {row ? (
                <Tooltip
                  title={<CaseTimelineCaseTooltip c={row.caseData} />}
                  placement="right"
                  arrow
                  enterDelay={300}
                  slotProps={{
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
                  }}
                >
                  <Box component="span" sx={{ display: "block", width: "100%", minWidth: 0 }}>
                    <Link href={`/cases/${row.id}`} className="schedule-timeline-case-link">
                      {row.caseNumber}
                    </Link>
                  </Box>
                </Tooltip>
              ) : null}
            </Box>

            <Box
              className="schedule-timeline-track"
              sx={{ display: "grid", gridTemplateColumns: dayGridCols, height: layout.rowHeight, minHeight: layout.rowHeight }}
            >
              {(row?.segments ?? visibleDays.map((date) => ({ date, active: false, stage: null, stageLabel: "" }))).map(
                (segment) => {
                  const isToday = segment.date === getTodayIso();

                  if (!segment.active) {
                    return (
                      <Box
                        key={segment.date}
                        className={[
                          "schedule-timeline-day-cell",
                          "schedule-timeline-vline",
                          "schedule-timeline-day-cell--empty",
                          isToday ? "schedule-timeline-today" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    );
                  }

                  const colors = TIMELINE_STAGE_COLORS[segment.stage!];

                  return (
                    <Box
                      key={segment.date}
                      component={Link}
                      href={`/cases/${row!.id}`}
                      className={[
                        "schedule-timeline-day-cell",
                        "schedule-timeline-vline",
                        "schedule-timeline-day-segment",
                        isToday ? "schedule-timeline-today" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      sx={{
                        bgcolor: colors.bg,
                        borderTop: `3px solid ${colors.border}`,
                      }}
                      aria-label={`${row!.caseNumber} — ${segment.stageLabel}`}
                    />
                  );
                },
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </DragScrollBox>
  );
}
