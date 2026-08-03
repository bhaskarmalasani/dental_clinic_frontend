"use client";

import { useMemo } from "react";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import BarChartIcon from "@mui/icons-material/BarChart";
import DonutLargeIcon from "@mui/icons-material/DonutLarge";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import { DataLoader } from "@/components/ui/DataLoader";
import { CaseStatusBadge, PriorityBadge } from "@/features/cases/CaseStatus";
import { KpiCard } from "@/components/layout/KpiCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  buildCasesByProductCategoryChart,
  buildCasesByStageChart,
  buildDashboardMetrics,
  buildMonthlyReceivedChart,
  buildMonthlyRedoChart,
  buildUpcomingDeadlines,
  type DashboardMetrics,
} from "@/lib/dashboard";
import { type CaseListFilter, casesFilterHref } from "@/lib/cases";
import { formatCurrency, formatDate, getTodayIso, isOverdue } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useCases } from "@/providers/cases-provider";
import { useCategories } from "@/store/hooks/useCategories";
import { useGetRevenueQuery } from "@/store/api/revenueApi";

interface BarDatum {
  label: string;
  value: number;
}

interface StageSlice {
  label: string;
  value: number;
  color: string;
}

const BAR_WIDTH = 560;
const BAR_HEIGHT = 260;
const BAR_PADDING = { top: 20, right: 20, bottom: 48, left: 48 };

function computeYAxis(maxValue: number) {
  const ceilMax = Math.max(Math.ceil(maxValue), 1);
  let step = Math.max(1, Math.ceil(ceilMax / 4));
  if (ceilMax <= 4) step = 1;
  else if (ceilMax <= 10) step = 2;
  else if (ceilMax <= 20) step = 5;
  else step = Math.ceil(ceilMax / 4 / 5) * 5;

  const yMax = step * Math.ceil(ceilMax / step);
  const tickCount = yMax / step;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * step);
  return { yMax, ticks };
}

function SimpleBarChart({ data, color = "#0d9488" }: { data: BarDatum[]; color?: string }) {
  if (data.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
          No data.
      </Typography>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.value), 0);
  const { yMax, ticks } = computeYAxis(maxValue);
  const plotWidth = BAR_WIDTH - BAR_PADDING.left - BAR_PADDING.right;
  const plotHeight = BAR_HEIGHT - BAR_PADDING.top - BAR_PADDING.bottom;
  const bandWidth = plotWidth / data.length;
  const barWidth = Math.min(44, bandWidth * 0.6);

  return (
    <Box sx={{ py: 1, width: "100%" }}>
      <Box
        component="svg"
        viewBox={`0 0 ${BAR_WIDTH} ${BAR_HEIGHT}`}
        sx={{ display: "block", width: "100%", height: "auto", maxHeight: BAR_HEIGHT }}
        role="img"
        aria-label="Bar chart"
      >
        {ticks.map((tick) => {
          const y = BAR_PADDING.top + plotHeight - (tick / yMax) * plotHeight;
          return (
            <g key={tick}>
              <line x1={BAR_PADDING.left} y1={y} x2={BAR_WIDTH - BAR_PADDING.right} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <text x={BAR_PADDING.left - 10} y={y} textAnchor="end" dominantBaseline="middle" fill="#64748b" fontSize={11}>
                {Math.round(tick)}
              </text>
            </g>
          );
        })}
        <line x1={BAR_PADDING.left} y1={BAR_PADDING.top} x2={BAR_PADDING.left} y2={BAR_PADDING.top + plotHeight} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={BAR_PADDING.left} y1={BAR_PADDING.top + plotHeight} x2={BAR_WIDTH - BAR_PADDING.right} y2={BAR_PADDING.top + plotHeight} stroke="#94a3b8" strokeWidth={1.5} />
        {data.map((d, i) => {
          const barHeight = yMax > 0 ? (d.value / yMax) * plotHeight : 0;
          const x = BAR_PADDING.left + i * bandWidth + (bandWidth - barWidth) / 2;
          const y = BAR_PADDING.top + plotHeight - barHeight;
          const cx = x + barWidth / 2;
          return (
            <g key={d.label}>
              <rect x={x} y={y} width={barWidth} height={Math.max(barHeight, 0)} fill={color} rx={3} />
              <text x={cx} y={BAR_PADDING.top + plotHeight + 22} textAnchor="middle" fill="#64748b" fontSize={11}>
                {d.label}
              </text>
            </g>
          );
        })}
      </Box>
    </Box>
  );
}

const PIE_SIZE = 200;
const PIE_CENTER = PIE_SIZE / 2;

const insightCardSx = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
} as const;

const insightCardHeaderSx = {
  py: 1.5,
  px: 2,
  flexShrink: 0,
} as const;

const insightCardContentSx = {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  px: 2,
  pb: 2,
  pt: 0,
  minHeight: 0,
} as const;

function StagePieChart({
  data,
  formatValue,
  totalLabel = "cases total",
  fill = false,
}: {
  data: StageSlice[];
  formatValue?: (value: number) => string;
  totalLabel?: string;
  fill?: boolean;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;

  const displayValue = (value: number) => (formatValue ? formatValue(value) : String(value));

  let angle = 0;
  const gradient = data
    .map((d) => {
      const slice = (d.value / total) * 360;
      const start = angle;
      angle += slice;
      return `${d.color} ${start}deg ${angle}deg`;
    })
    .join(", ");

  angle = 0;
  const labels = data.map((d) => {
    const slice = (d.value / total) * 360;
    const mid = angle + slice / 2;
    angle += slice;
    const rad = ((mid - 90) * Math.PI) / 180;
    const r = PIE_SIZE * 0.34;
    return {
      ...d,
      x: Math.round((PIE_CENTER + r * Math.cos(rad)) * 100) / 100,
      y: Math.round((PIE_CENTER + r * Math.sin(rad)) * 100) / 100,
      showOnSlice: d.value > 0,
      sliceLabel: formatValue ? `${Math.round((d.value / total) * 100)}%` : String(d.value),
    };
  });

  return (
    <Box sx={fill ? { height: "100%", display: "flex", flexDirection: "column" } : undefined}>
      <Box
        sx={
          fill
            ? { flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 0 }
            : undefined
        }
      >
        <Box sx={{ display: "flex", justifyContent: "center", mb: 1.25 }}>
          <Box sx={{ position: "relative", width: PIE_SIZE, height: PIE_SIZE }}>
            <Box
              sx={{
                width: PIE_SIZE,
                height: PIE_SIZE,
                borderRadius: "50%",
                background: `conic-gradient(${gradient})`,
                border: "4px solid",
                borderColor: "background.paper",
                boxShadow: 1,
              }}
            />
            {labels.map((d) =>
              d.showOnSlice ? (
                <span
                  key={d.label}
                  style={{
                    position: "absolute",
                    left: d.x,
                    top: d.y,
                    transform: "translate(-50%, -50%)",
                    fontWeight: 700,
                    fontSize: "0.9375rem",
                    color: "#fff",
                    textShadow: "0 1px 2px rgba(0,0,0,0.45)",
                    lineHeight: 1,
                    pointerEvents: "none",
                  }}
                >
                  {d.sliceLabel}
                </span>
              ) : null,
            )}
          </Box>
        </Box>
        <Stack spacing={0.5} sx={{ px: 0.5 }}>
          {data.map((d) => (
            <Box
              key={d.label}
              sx={{
                display: "grid",
                gridTemplateColumns: "12px 1fr auto",
                alignItems: "center",
                columnGap: 1.5,
                minHeight: 22,
              }}
            >
              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: d.color }} />
              <Typography variant="body2" noWrap title={d.label} sx={{ lineHeight: 1.25, fontSize: "0.8125rem" }}>
                {d.label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.25, fontSize: "0.8125rem", pl: 1.5 }}>
                {displayValue(d.value)}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: "block",
          textAlign: "center",
          mt: fill ? "auto" : 1,
          pt: fill ? 1 : 0,
          flexShrink: 0,
          lineHeight: 1.25,
        }}
      >
        {formatValue ? displayValue(total) : total} {totalLabel}
      </Typography>
    </Box>
  );
}

const KPI_ITEMS: {
  label: string;
  sub: string;
  accent: "default" | "warning" | "danger" | "success";
  filter: CaseListFilter | "forDispatch";
  getValue: (metrics: DashboardMetrics) => string | number;
}[] = [
  {
    label: "New Cases (24h)",
    sub: "Booked In Since Yesterday",
    accent: "default",
    filter: "newCasesLast24h",
    getValue: (m) => m.newCasesLast24h,
  },
  {
    label: "Active Cases",
    sub: "In Production Now",
    accent: "default",
    filter: "activeCases",
    getValue: (m) => m.activeCases,
  },
  {
    label: "Due Today",
    sub: "Cases Due Today",
    accent: "warning",
    filter: "dueToday",
    getValue: (m) => m.dueToday,
  },
  {
    label: "Due Tomorrow",
    sub: "Cases Due Tomorrow",
    accent: "warning",
    filter: "dueTomorrow",
    getValue: (m) => m.dueTomorrow,
  },
  {
    label: "Redo Rate",
    sub: "Redo Cases of Delivered This Month",
    accent: "default",
    filter: "redoThisMonth",
    getValue: (m) => `${m.redoPercent}%`,
  },
  {
    label: "Overdue",
    sub: "Needs Immediate Attention",
    accent: "danger",
    filter: "overdue",
    getValue: (m) => m.overdue,
  },
  {
    label: "Ready for Dispatch",
    sub: "Ready for Pickup / Courier",
    accent: "success",
    filter: "forDispatch",
    getValue: (m) => m.forDispatch,
  },
];

export function DashboardPage() {
  const { user } = useAuth();
  const { cases, loading, refreshing, error: casesError, products } = useCases();
  const { getCategoryName } = useCategories();
  const isAdmin = user?.role === "admin";
  const { data: revenue, isFetching: revenueFetching } = useGetRevenueQuery(undefined, { skip: !isAdmin });
  const today = getTodayIso();

  const visibleCases = cases;

  const metrics = useMemo(() => buildDashboardMetrics(visibleCases, today), [visibleCases, today]);
  const stageChart = useMemo(() => buildCasesByStageChart(visibleCases), [visibleCases]);
  const productChart = useMemo(
    () => buildCasesByProductCategoryChart(visibleCases, products, getCategoryName),
    [visibleCases, products, getCategoryName],
  );
  const receivedChart = useMemo(() => buildMonthlyReceivedChart(visibleCases, 7, today), [visibleCases, today]);
  const redoChart = useMemo(() => buildMonthlyRedoChart(visibleCases, 7, today), [visibleCases, today]);
  const upcoming = useMemo(() => buildUpcomingDeadlines(visibleCases, 4, today), [visibleCases, today]);

  const dashboardDescription = "Live lab overview";

  if (loading && cases.length === 0) {
    return (
      <DataLoader centered size="lg" />
    );
  }

  if (casesError && cases.length === 0) {
    return (
      <Stack spacing={2} sx={{ py: 4 }}>
        <PageHeader title="Dashboard" />
        <Alert severity="error">Failed to load cases: {casesError}</Alert>
      </Stack>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={dashboardDescription}
        loading={refreshing || revenueFetching}
        action={
          <Button component={Link} href="/cases/new" variant="contained">
            + Add Case
          </Button>
        }
      />

      {isAdmin && revenue && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 4 }} sx={{ display: "flex" }}>
            <KpiCard
              label="Revenue This Month"
              value={formatCurrency(revenue.revenueThisMonth)}
              sub={`${revenue.casesThisMonth} cases · ${revenue.thisMonthLabel}`}
              href="/revenue"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }} sx={{ display: "flex" }}>
            <KpiCard
              label="Received"
              value={formatCurrency(revenue.receivedThisMonth)}
              sub="Completed cases this month"
              accent="success"
              href="/revenue"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }} sx={{ display: "flex" }}>
            <KpiCard
              label="Pending"
              value={formatCurrency(revenue.pendingThisMonth)}
              sub="Awaiting completion"
              accent={revenue.pendingThisMonth > 0 ? "warning" : "default"}
              href="/revenue"
            />
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {KPI_ITEMS.map((k) => {
          const value = k.getValue(metrics);
          const accent =
            k.filter === "dueToday"
              ? metrics.dueToday
                ? k.accent
                : "default"
              : k.filter === "dueTomorrow"
                ? metrics.dueTomorrow
                  ? k.accent
                  : "default"
                : k.filter === "overdue"
                  ? metrics.overdue
                    ? k.accent
                    : "success"
                  : k.filter === "redoThisMonth"
                    ? metrics.redoPercent > 10
                      ? "danger"
                      : "default"
                    : k.accent;
          const sub =
            k.filter === "overdue"
              ? metrics.overdue
                ? k.sub
                : "All On Track"
              : k.sub;

          return (
            <Grid key={k.label} size={{ xs: 12, sm: 6, lg: 3, xl: 2 }} sx={{ display: "flex" }}>
              <KpiCard
                label={k.label}
                value={value}
                sub={sub}
                accent={accent}
                href={casesFilterHref(k.filter)}
              />
            </Grid>
          );
        })}
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3, alignItems: "stretch" }}>
        <Grid size={{ xs: 12, lg: 4 }} sx={{ display: "flex" }}>
          <Card sx={insightCardSx}>
            <CardHeader sx={insightCardHeaderSx}>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "1rem" }}>
                <DonutLargeIcon fontSize="small" />
                Cases by Stage
              </CardTitle>
            </CardHeader>
            <CardContent sx={insightCardContentSx}>
              {stageChart.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No cases in the lab.
                </Typography>
              ) : (
                <StagePieChart data={stageChart} fill />
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} sx={{ display: "flex" }}>
          <Card sx={insightCardSx}>
            <CardHeader sx={insightCardHeaderSx}>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "1rem" }}>
                <DonutLargeIcon fontSize="small" />
                Product Categories
              </CardTitle>
            </CardHeader>
            <CardContent sx={insightCardContentSx}>
              {productChart.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No product data.
                </Typography>
              ) : (
                <StagePieChart data={productChart} fill />
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} sx={{ display: "flex" }}>
          <Card sx={insightCardSx}>
            <CardHeader
              sx={{
                ...insightCardHeaderSx,
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "1rem" }}>
                <ScheduleIcon fontSize="small" />
                Upcoming Deadlines
              </CardTitle>
              <Link href="/cases" style={{ textDecoration: "none" }}>
                <Button size="small" endIcon={<ArrowForwardIcon fontSize="small" />} sx={{ color: "primary.main" }}>
                  All Cases
                </Button>
              </Link>
            </CardHeader>
            <CardContent sx={insightCardContentSx}>
              {upcoming.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No upcoming deadlines.
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0} sx={{ flex: 1, justifyContent: "space-evenly" }}>
                  {upcoming.map((c) => {
                    const overdue = isOverdue(c.dueDate, c.status);
                    const dueToday = c.dueDate === today;
                    return (
                      <Box key={c.id} sx={{ py: 0.5 }}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ flexWrap: "nowrap", gap: 0.5, alignItems: "center", mb: 0.35, minWidth: 0 }}
                        >
                          <Link
                            href={`/cases/${c.id}`}
                            style={{
                              color: "#0f766e",
                              fontWeight: 600,
                              textDecoration: "none",
                              fontSize: "0.75rem",
                              lineHeight: 1.3,
                              flexShrink: 1,
                              minWidth: 0,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {c.caseNumber}
                          </Link>
                          {overdue && (
                            <Chip label="Overdue" size="small" color="error" sx={{ height: 20, fontSize: "0.65rem", flexShrink: 0 }} />
                          )}
                          {dueToday && !overdue && (
                            <Chip label="Due Today" size="small" color="warning" sx={{ height: 20, fontSize: "0.65rem", flexShrink: 0 }} />
                          )}
                          <Typography
                            variant="caption"
                            sx={{
                              ml: "auto",
                              fontWeight: 600,
                              fontSize: "0.7rem",
                              lineHeight: 1.3,
                              flexShrink: 0,
                              whiteSpace: "nowrap",
                              color: overdue ? "error.main" : dueToday ? "warning.dark" : "text.primary",
                            }}
                          >
                            {formatDate(c.dueDate)}
                          </Typography>
                        </Stack>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          noWrap
                          sx={{ display: "block", fontSize: "0.7rem", lineHeight: 1.3 }}
                        >
                          {c.patientName} · {c.productName}
                        </Typography>
                        <Stack direction="row" spacing={0.75} sx={{ mt: 0.35, "& .MuiChip-root": { height: 20, fontSize: "0.65rem" } }}>
                          <PriorityBadge priority={c.priority} />
                          <CaseStatusBadge status={c.status} />
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <BarChartIcon fontSize="small" />
                Cases Received — Last 7 Months
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleBarChart data={receivedChart} color="#0d9488" />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <BarChartIcon fontSize="small" />
                Redo Cases — Last 7 Months
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleBarChart data={redoChart} color="#f59e0b" />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
