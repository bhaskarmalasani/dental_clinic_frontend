"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { format, getDay, parseISO } from "date-fns";
import Box from "@mui/material/Box";
import { DragScrollBox } from "@/components/ui/DragScrollBox";
import Typography from "@mui/material/Typography";
import { ScheduleCaseEditPanel } from "@/features/schedule/ScheduleCaseEditPanel";
import type { Product } from "@/config/products";
import {
  getAvailabilityStatusTheme,
  getBlockingAvailabilityLabel,
  getCustomAvailabilityLabel,
  getDayAvailabilityStatus,
  technicianWorksAnyDay,
  type DayAvailabilityStatus,
} from "@/lib/schedule/technicianAvailability";
import {
  getProductScheduleColors,
  resolveScheduleProduct,
  scheduleTextOnColor,
} from "@/lib/products/scheduleColor";
import { productsForTechnicianOnDate, type TechScheduleProductItem } from "@/lib/schedule/technicianProducts";
import { bookedHoursForTechByAssignment } from "@/lib/schedule/capacity";
import { getTodayIso } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useLabSettings } from "@/providers/lab-settings-provider";
import { useListAvailabilityQuery } from "@/store";
import type { LabCase, TechnicianAvailabilityEvent, User } from "@/types";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ScheduleCardRow({ label, value }: { label: string; value: string }) {
  return (
    <Box className="tech-schedule-case-row">
      <Typography component="span" className="tech-schedule-case-label">
        {label}
      </Typography>
      <Typography component="span" className="tech-schedule-case-value">
        {value}
      </Typography>
    </Box>
  );
}

function ProductCard({
  item,
  products,
  onSelect,
}: {
  item: TechScheduleProductItem;
  products: Product[];
  onSelect: (id: string) => void;
}) {
  const { case: c } = item;
  const catalogProduct = resolveScheduleProduct(products, item.productId, item.productName);
  const colors = getProductScheduleColors(catalogProduct ?? { name: item.productName, scheduleColor: null });
  const labelColor = scheduleTextOnColor(colors.accent, 0.78);
  const valueColor = scheduleTextOnColor(colors.accent);
  const dentistLine = [c.dentistName, c.practiceName && c.practiceName !== c.dentistName ? c.practiceName : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onSelect(c.id)}
      className="tech-schedule-case-card"
      sx={{
        borderColor: colors.border,
        bgcolor: colors.bg,
        color: valueColor,
        "--tech-schedule-label-color": labelColor,
        "--tech-schedule-value-color": valueColor,
        "--tech-schedule-accent-color": colors.accent,
      } as CSSProperties}
    >
      <Box className="tech-schedule-case-card-top">
        <ScheduleCardRow label="Case" value={c.caseNumber} />
        <Typography className="tech-schedule-case-time">{item.hours}h</Typography>
      </Box>
      <ScheduleCardRow label="Product" value={item.productName} />
      {item.stepLabel ? <ScheduleCardRow label="Step" value={item.stepLabel} /> : null}
      {dentistLine ? <ScheduleCardRow label="Dentist" value={dentistLine} /> : null}
      {c.patientName ? <ScheduleCardRow label="Patient" value={c.patientName} /> : null}
      {item.teeth ? <ScheduleCardRow label="Teeth" value={item.teeth} /> : null}
      {item.units > 1 ? <ScheduleCardRow label="Qty" value={String(item.units)} /> : null}
    </Box>
  );
}

function DayStatusLabel({ status, children }: { status: DayAvailabilityStatus; children: React.ReactNode }) {
  const theme = getAvailabilityStatusTheme(status);
  return (
    <Typography
      className="tech-schedule-status-label"
      sx={{
        alignSelf: "center",
        mt: 1.5,
        fontSize: "0.75rem",
        fontWeight: 700,
        lineHeight: 1.2,
        color: theme.text,
        textAlign: "center",
      }}
    >
      {children}
    </Typography>
  );
}

function DayColumnHeader({ date }: { date: string }) {
  const d = parseISO(date);
  const isToday = date === getTodayIso();
  const weekdayIndex = (getDay(d) + 6) % 7;

  return (
    <Box
      className={`tech-schedule-day-col-header${isToday ? " tech-schedule-day-col-header--today" : ""}`}
    >
      <Typography component="span" className="tech-schedule-day-col-weekday">
        {WEEKDAY_LABELS[weekdayIndex]}
      </Typography>
      <Typography component="span" className="tech-schedule-day-col-date">
        {format(d, "d MMM")}
      </Typography>
    </Box>
  );
}

function TechnicianBox({
  tech,
  weekDays,
  cases,
  config,
  products,
  events,
  onSelectCase,
}: {
  tech: User;
  weekDays: string[];
  cases: LabCase[];
  config: ReturnType<typeof useLabSettings>["config"];
  products: Product[];
  events: TechnicianAvailabilityEvent[];
  onSelectCase: (id: string) => void;
}) {
  return (
    <Box className="tech-schedule-tech-box">
      <Box className="tech-schedule-tech-header">
        <Box className="tech-schedule-tech-avatar">{tech.name.charAt(0).toUpperCase()}</Box>
        <Box>
          <Typography className="tech-schedule-tech-name">{tech.name}</Typography>
          <Typography className="tech-schedule-tech-dept">{tech.department ?? "digital"} technician</Typography>
        </Box>
      </Box>

      <DragScrollBox className="tech-schedule-week-grid">
        {weekDays.map((date) => {
          const dayProducts = productsForTechnicianOnDate(cases, tech, date, config);
          const isToday = date === getTodayIso();
          const committedBooked = bookedHoursForTechByAssignment(cases, tech, date, config);
          const dayStatus = getDayAvailabilityStatus(tech, date, config, events, committedBooked);
          const blockingLabel = getBlockingAvailabilityLabel(dayStatus);
          const customLabel = getCustomAvailabilityLabel(
            dayStatus,
            tech,
            date,
            config,
            events,
            committedBooked,
          );

          return (
            <Box
              key={date}
              className={`tech-schedule-day-col${isToday ? " tech-schedule-day-col--today" : ""}`}
            >
              <DayColumnHeader date={date} />
              <Box className="tech-schedule-day-col-body">
                {blockingLabel ? (
                  <DayStatusLabel status={dayStatus}>{blockingLabel}</DayStatusLabel>
                ) : dayProducts.length === 0 ? (
                  customLabel ? (
                    <DayStatusLabel status={dayStatus}>{customLabel}</DayStatusLabel>
                  ) : (
                    <Typography className="tech-schedule-empty">—</Typography>
                  )
                ) : (
                  dayProducts.map((item) => (
                    <ProductCard
                      key={`${date}-${item.key}`}
                      item={item}
                      products={products}
                      onSelect={onSelectCase}
                    />
                  ))
                )}
              </Box>
            </Box>
          );
        })}
      </DragScrollBox>
    </Box>
  );
}

export function TechnicianScheduleGrid({
  weekDays,
  cases,
  technicianFilter,
  products,
  technicians: allTechnicians,
}: {
  weekDays: string[];
  cases: LabCase[];
  technicianFilter: string | null;
  products: Product[];
  technicians: User[];
}) {
  const { config } = useLabSettings();
  const { user } = useAuth();
  const [editCaseId, setEditCaseId] = useState<string | null>(null);

  const availabilityRange = useMemo(() => {
    if (!weekDays.length) return null;
    const sorted = [...weekDays].sort();
    return { from: sorted[0], to: sorted[sorted.length - 1] };
  }, [weekDays]);

  const { data: availabilityEvents = [] } = useListAvailabilityQuery(
    availabilityRange ?? { from: "", to: "" },
    { skip: !availabilityRange },
  );

  const legendProducts = useMemo(() => {
    const ids = new Set<string>();
    for (const c of cases) {
      const rows = c.jobRows?.filter((r) => r.productId) ?? [];
      if (rows.length > 0) {
        rows.forEach((r) => ids.add(String(r.productId)));
      } else if (c.productId) {
        ids.add(String(c.productId));
      }
    }
    return products.filter((p) => ids.has(String(p.id))).sort((a, b) => a.name.localeCompare(b.name));
  }, [cases, products]);

  const technicians = useMemo(() => {
    if (!user?.lab) return [];
    const filtered = technicianFilter
      ? allTechnicians.filter((t) => t.name === technicianFilter)
      : allTechnicians;
    return filtered.filter((tech) =>
      technicianWorksAnyDay(tech, weekDays, config, availabilityEvents, (t, date) =>
        bookedHoursForTechByAssignment(cases, t, date, config),
      ),
    );
  }, [allTechnicians, user?.lab, technicianFilter, weekDays, config, availabilityEvents, cases]);

  if (technicians.length === 0) {
    return (
      <Box className="schedule-timeline-empty">
        <Typography variant="body2" color="text.secondary">
          No technicians to display.
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <Box className="tech-schedule-list">
        {technicians.map((tech) => (
          <TechnicianBox
            key={tech.id}
            tech={tech}
            weekDays={weekDays}
            cases={cases}
            config={config}
            products={products}
            events={availabilityEvents}
            onSelectCase={setEditCaseId}
          />
        ))}
      </Box>

      {legendProducts.length > 0 && (
        <Box className="tech-schedule-legend">
          {legendProducts.map((product) => {
            const hex = getProductScheduleColors(product).accent;
            return (
              <Box key={product.id} className="tech-schedule-legend-item">
                <Box
                  className="tech-schedule-legend-swatch"
                  sx={{ bgcolor: hex, borderColor: "divider" }}
                />
                <Typography variant="caption" color="text.secondary">
                  {product.name}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}

      <ScheduleCaseEditPanel caseId={editCaseId} cases={cases} open={!!editCaseId} onClose={() => setEditCaseId(null)} />
    </>
  );
}
