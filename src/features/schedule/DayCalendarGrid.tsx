"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { DragScrollBox } from "@/components/ui/DragScrollBox";
import { ScheduleCaseEditPanel } from "@/features/schedule/ScheduleCaseEditPanel";
import type { Product } from "@/config/products";
import {
  getProductScheduleColors,
  resolveScheduleProduct,
  scheduleTextOnColor,
} from "@/lib/products/scheduleColor";
import {
  dayCalendarStagesForTechnician,
  type DayCalendarStageItem,
} from "@/lib/schedule/technicianProducts";
import { useLabSettings } from "@/providers/lab-settings-provider";
import type { LabCase, User } from "@/types";

function formatDentistLine(c: LabCase): string {
  const name = c.dentistName?.trim();
  const practice = c.practiceName?.trim();
  if (name && practice) return `${name} - ${practice}`;
  return name || practice || "—";
}

function StageCardLine({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Typography className="day-calendar-stage-line" component="div">
      <Box component="span" className="day-calendar-stage-label">
        {label}:
      </Box>{" "}
      <Box component="span" className="day-calendar-stage-value">
        {children}
      </Box>
    </Typography>
  );
}

function StageCard({
  item,
  products,
  onSelect,
}: {
  item: DayCalendarStageItem;
  products: Product[];
  onSelect: (id: string) => void;
}) {
  const { case: c } = item;
  const catalogProduct = resolveScheduleProduct(products, item.productId, item.productName);
  const colors = getProductScheduleColors(catalogProduct ?? { name: item.productName, scheduleColor: null });
  const labelColor = scheduleTextOnColor(colors.accent, 0.78);
  const valueColor = scheduleTextOnColor(colors.accent);

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onSelect(c.id)}
      className="day-calendar-stage-card"
      sx={{
        borderColor: colors.border,
        bgcolor: colors.bg,
        color: valueColor,
        "--day-calendar-label-color": labelColor,
        "--day-calendar-value-color": valueColor,
      } as CSSProperties}
    >
      <Box className="day-calendar-stage-card-top">
        <Typography className="day-calendar-stage-line day-calendar-stage-line--case" component="div">
          <Box component="span" className="day-calendar-stage-label">
            Case:
          </Box>{" "}
          <Box component="span" className="day-calendar-stage-value">
            {c.caseNumber}
          </Box>
        </Typography>
        <Typography className="day-calendar-stage-hours">{item.hours}h</Typography>
      </Box>
      <StageCardLine label="Product">{item.productName}</StageCardLine>
      <StageCardLine label="Step">{item.stepLabel}</StageCardLine>
      <StageCardLine label="Dentist">{formatDentistLine(c)}</StageCardLine>
      {c.patientName ? <StageCardLine label="Patient">{c.patientName}</StageCardLine> : null}
      {item.teeth?.trim() ? <StageCardLine label="Teeth">{item.teeth}</StageCardLine> : null}
    </Box>
  );
}

function TechnicianColumn({
  tech,
  date,
  cases,
  config,
  products,
  onSelect,
}: {
  tech: User;
  date: string;
  cases: LabCase[];
  config: ReturnType<typeof useLabSettings>["config"];
  products: Product[];
  onSelect: (id: string) => void;
}) {
  const items = useMemo(
    () => dayCalendarStagesForTechnician(cases, tech, date, config),
    [cases, tech, date, config],
  );

  return (
    <Box className="day-calendar-tech-col">
      <Box className="day-calendar-tech-header">
        <Typography className="day-calendar-tech-name">{tech.name}</Typography>
      </Box>
      <Box className="day-calendar-tech-body">
        {items.length === 0 ? (
          <Typography className="day-calendar-empty">—</Typography>
        ) : (
          items.map((item) => (
            <StageCard key={item.key} item={item} products={products} onSelect={onSelect} />
          ))
        )}
      </Box>
    </Box>
  );
}

export function DayCalendarGrid({
  date,
  cases,
  products,
  technicians,
}: {
  date: string;
  cases: LabCase[];
  products: Product[];
  technicians: User[];
}) {
  const { config } = useLabSettings();
  const [editCaseId, setEditCaseId] = useState<string | null>(null);

  const dayItems = useMemo(() => {
    const all: DayCalendarStageItem[] = [];
    for (const tech of technicians) {
      all.push(...dayCalendarStagesForTechnician(cases, tech, date, config));
    }
    return all;
  }, [technicians, cases, date, config]);

  const legendProducts = useMemo(() => {
    const ids = new Set<string>();
    for (const item of dayItems) {
      if (item.productId) ids.add(String(item.productId));
    }
    return products.filter((p) => ids.has(String(p.id))).sort((a, b) => a.name.localeCompare(b.name));
  }, [dayItems, products]);

  const productCounts = useMemo(() => {
    const map = new Map<string, { name: string; count: number; color: string }>();
    for (const item of dayItems) {
      const catalogProduct = resolveScheduleProduct(products, item.productId, item.productName);
      const colors = getProductScheduleColors(catalogProduct ?? { name: item.productName, scheduleColor: null });
      const key = item.productId || item.productName;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { name: item.productName, count: 1, color: colors.accent });
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [dayItems, products]);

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
      <DragScrollBox className="day-calendar-scroll">
        <Box
          className="day-calendar-tech-grid day-calendar-tech-grid--stacked"
          sx={{ gridTemplateColumns: `repeat(${technicians.length}, minmax(180px, 1fr))` }}
        >
          {technicians.map((tech) => (
            <TechnicianColumn
              key={tech.id}
              tech={tech}
              date={date}
              cases={cases}
              config={config}
              products={products}
              onSelect={setEditCaseId}
            />
          ))}
        </Box>
      </DragScrollBox>

      <Box className="day-calendar-footer">
        <Box className="day-calendar-summary">
          {productCounts.map((entry) => (
            <Box key={entry.name} className="day-calendar-summary-item">
              <Box className="day-calendar-summary-swatch" sx={{ bgcolor: entry.color }} />
              <Typography variant="caption" color="text.secondary">
                {entry.name}: {entry.count} {entry.count === 1 ? "job" : "jobs"}
              </Typography>
            </Box>
          ))}
        </Box>
        <Typography className="day-calendar-total" variant="body2">
          Total Jobs: {dayItems.length}
        </Typography>
      </Box>

      {legendProducts.length > 0 && (
        <Box className="tech-schedule-legend">
          {legendProducts.map((product) => {
            const hex = getProductScheduleColors(product).accent;
            return (
              <Box key={product.id} className="tech-schedule-legend-item">
                <Box className="tech-schedule-legend-swatch" sx={{ bgcolor: hex, borderColor: "divider" }} />
                <Typography variant="caption" color="text.secondary">
                  {product.name}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}

      <ScheduleCaseEditPanel
        caseId={editCaseId}
        cases={cases}
        open={!!editCaseId}
        onClose={() => setEditCaseId(null)}
      />
    </>
  );
}
