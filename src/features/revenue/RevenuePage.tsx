"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { DataLoader } from "@/components/ui/DataLoader";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import { DragScrollTableContainer } from "@/components/ui/DragScrollTableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ALL_FILTER_LABELS } from "@/config/filterLabels";
import { PageFilterBar, PageFilterDate, PageFilterSearch, PageFilterSelect } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { getSerialNumber, SNO_LABEL, snoCellSx, snoHeadCellSx, tableHeadCellSx } from "@/components/ui/tableStyles";
import { usePagination } from "@/hooks/usePagination";
import { getDefaultRoute } from "@/lib/auth/access";
import type { RevenueCaseRow } from "@/lib/revenue";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useUserAccount } from "@/providers/user-account-provider";
import { useGetRevenueQuery } from "@/store/api/revenueApi";

const rankColors = ["#fef3c7", "#f3f4f6", "#ffedd5"] as const;

function RankCell({ rank }: { rank: number }) {
  const bg = rank <= 3 ? rankColors[rank - 1] : undefined;
  return (
    <TableCell
      sx={{
        width: 44,
        fontWeight: 700,
        color: rank <= 3 ? "text.primary" : "text.secondary",
        bgcolor: bg,
      }}
    >
      {rank}
    </TableCell>
  );
}

function EmptyTableRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
        {message}
      </TableCell>
    </TableRow>
  );
}

const equalHeightCardSx = {
  width: "100%",
  height: "100%",
  border: 1,
  borderColor: "divider",
  boxShadow: "none",
} as const;

const equalHeightCardContentSx = {
  py: 2,
  px: 2,
  height: "100%",
  display: "flex",
  flexDirection: "column",
  "&:last-child": { pb: 2 },
} as const;

function RevenueStatItem({
  icon,
  label,
  amount,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  amount: number;
  tone: "success" | "warning";
}) {
  const colors =
    tone === "success"
      ? { bg: "#ecfdf5", icon: "#059669", text: "#065f46" }
      : { bg: "#fffbeb", icon: "#d97706", text: "#92400e" };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        p: 1.25,
        borderRadius: 1.25,
        bgcolor: colors.bg,
        minWidth: 0,
      }}
    >
      <Box sx={{ color: colors.icon, display: "flex", flexShrink: 0 }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.2 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 700, color: colors.text, lineHeight: 1.3 }}>
          {formatCurrency(amount)}
        </Typography>
      </Box>
    </Box>
  );
}

function CaseListHoverTrigger({
  cases,
  children,
  placement = "bottom-end",
}: {
  cases: RevenueCaseRow[];
  children: React.ReactNode;
  placement?: "bottom-start" | "bottom-end" | "top-start" | "top-end";
}) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const interactive = cases.length > 0;

  const showPopover = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (interactive) setOpen(true);
  };

  const hidePopover = () => {
    closeTimerRef.current = setTimeout(() => setOpen(false), 150);
  };

  useEffect(
    () => () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    },
    [],
  );

  return (
    <>
      <Box
        ref={anchorRef}
        onMouseEnter={showPopover}
        onMouseLeave={hidePopover}
        sx={{
          display: "inline-flex",
          flexShrink: 0,
          cursor: interactive ? "pointer" : "default",
        }}
      >
        {children}
      </Box>
      <Popper
        open={open}
        anchorEl={anchorRef.current}
        placement={placement}
        sx={{ zIndex: 1400 }}
        modifiers={[{ name: "offset", options: { offset: [0, 2] } }]}
      >
        <Paper
          elevation={4}
          onMouseEnter={showPopover}
          onMouseLeave={hidePopover}
          sx={{
            minWidth: 280,
            maxWidth: 360,
            maxHeight: 280,
            overflow: "auto",
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            py: 0.75,
            mt: "-2px",
            pt: "calc(0.75rem + 2px)",
          }}
        >
          <Typography
            variant="caption"
            sx={{ display: "block", px: 1.25, pb: 0.5, fontWeight: 700, color: "text.secondary" }}
          >
            Cases
          </Typography>
          {cases.map((row) => (
            <Box
              key={row.id}
              component={Link}
              href={`/cases/${row.id}`}
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 1,
                alignItems: "center",
                px: 1.25,
                py: 0.75,
                textDecoration: "none",
                color: "inherit",
                borderTop: 1,
                borderColor: "divider",
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: "primary.main", lineHeight: 1.2 }}>
                  {row.caseNumber}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.25 }}>
                  {row.dentistName} · {row.productName}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                {formatCurrency(row.amount)}
              </Typography>
            </Box>
          ))}
        </Paper>
      </Popper>
    </>
  );
}

function CaseCountChip({
  count,
  cases,
  scheduledLabel = false,
}: {
  count: number;
  cases: RevenueCaseRow[];
  scheduledLabel?: boolean;
}) {
  const label = scheduledLabel
    ? `${count} Scheduled`
    : `${count} Case${count === 1 ? "" : "s"}`;

  return (
    <CaseListHoverTrigger cases={cases}>
      <Chip
        label={label}
        size="small"
        variant="outlined"
        sx={{
          height: 22,
          fontSize: "0.68rem",
          fontWeight: 600,
        }}
      />
    </CaseListHoverTrigger>
  );
}

function HoverCaseValue({
  cases,
  children,
}: {
  cases: RevenueCaseRow[];
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
      <CaseListHoverTrigger cases={cases}>{children}</CaseListHoverTrigger>
    </Box>
  );
}

function RevenueOverviewCard({
  periodLabel,
  monthLabel,
  revenue,
  caseCount,
  caseList,
  receivedAmount,
  pendingAmount,
  scheduledLabel = false,
}: {
  periodLabel: string;
  monthLabel: string;
  revenue: number;
  caseCount: number;
  caseList: RevenueCaseRow[];
  receivedAmount: number;
  pendingAmount: number;
  scheduledLabel?: boolean;
}) {
  return (
    <Card sx={equalHeightCardSx}>
      <CardContent sx={equalHeightCardContentSx}>
        <Box sx={{ flexShrink: 0 }}>
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mb: 0.5 }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600, lineHeight: 1.3, minWidth: 0 }}>
              {periodLabel}
            </Typography>
            <CaseCountChip count={caseCount} cases={caseList} scheduledLabel={scheduledLabel} />
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary" }}>
            <CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />
            <Typography variant="caption" sx={{ fontWeight: 500 }}>
              {monthLabel}
            </Typography>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, display: "flex", alignItems: "center", py: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
            {formatCurrency(revenue)}
          </Typography>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 1,
            pt: 1.25,
            borderTop: 1,
            borderColor: "divider",
            flexShrink: 0,
          }}
        >
          <RevenueStatItem
            icon={<CheckCircleOutlinedIcon sx={{ fontSize: 18 }} />}
            label="Received"
            amount={receivedAmount}
            tone="success"
          />
          <RevenueStatItem
            icon={<ScheduleOutlinedIcon sx={{ fontSize: 18 }} />}
            label="Pending"
            amount={pendingAmount}
            tone="warning"
          />
        </Box>
      </CardContent>
    </Card>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      variant="overline"
      color="text.secondary"
      sx={{ display: "block", mb: 1.5, letterSpacing: 1, fontWeight: 700 }}
    >
      {children}
    </Typography>
  );
}

function PaymentStatusBadge({ status }: { status: "received" | "pending" }) {
  const isReceived = status === "received";
  return (
    <Chip
      label={isReceived ? "Received" : "Pending"}
      size="small"
      sx={{
        fontWeight: 600,
        fontSize: "0.7rem",
        bgcolor: isReceived ? "#d1fae5" : "#fef3c7",
        color: isReceived ? "#065f46" : "#92400e",
      }}
    />
  );
}

export function RevenuePage() {
  const { account } = useUserAccount();
  const router = useRouter();
  const isAdmin = account.role === "admin";

  useEffect(() => {
    if (!isAdmin) router.replace(getDefaultRoute(account.role));
  }, [isAdmin, account.role, router]);

  if (!isAdmin) {
    return <DataLoader centered size="md" />;
  }

  return <RevenuePageContent />;
}

function RevenuePageContent() {
  const { data, isLoading, isFetching } = useGetRevenueQuery();
  const loading = isLoading && !data;

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"" | "received" | "pending">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filteredCaseRows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const from = dateFrom && dateTo && dateFrom > dateTo ? dateTo : dateFrom;
    const to = dateFrom && dateTo && dateFrom > dateTo ? dateFrom : dateTo;

    return data.caseRows.filter((row) => {
      if (paymentFilter && row.paymentStatus !== paymentFilter) return false;
      if (from && row.deliveryDate < from) return false;
      if (to && row.deliveryDate > to) return false;
      if (!q) return true;
      return (
        row.caseNumber.toLowerCase().includes(q) ||
        row.dentistName.toLowerCase().includes(q) ||
        row.practiceName.toLowerCase().includes(q) ||
        row.productName.toLowerCase().includes(q)
      );
    });
  }, [data, search, paymentFilter, dateFrom, dateTo]);

  const canClearFilters =
    !!search.trim() || !!paymentFilter || !!dateFrom || !!dateTo;

  const handleClearFilters = () => {
    setSearch("");
    setPaymentFilter("");
    setDateFrom("");
    setDateTo("");
  };

  const casePagination = usePagination(filteredCaseRows);

  if (loading || !data) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 10, gap: 2 }}>
        <DataLoader centered size="md" />
        <Typography variant="body2" color="text.secondary">
          Loading revenue data…
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <PageHeader title="Revenue" loading={isFetching && !isLoading} />

      <Grid container spacing={2} sx={{ mb: 3, alignItems: "stretch" }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }} sx={{ display: "flex" }}>
          <RevenueOverviewCard
            periodLabel="This Month"
            monthLabel={data.thisMonthLabel}
            revenue={data.revenueThisMonth}
            caseCount={data.casesThisMonth}
            caseList={data.thisMonthCaseList}
            receivedAmount={data.receivedThisMonth}
            pendingAmount={data.pendingThisMonth}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }} sx={{ display: "flex" }}>
          <RevenueOverviewCard
            periodLabel="Next Month"
            monthLabel={data.nextMonthLabel}
            revenue={data.revenueNextMonth}
            caseCount={data.casesNextMonth}
            caseList={data.nextMonthCaseList}
            receivedAmount={data.receivedNextMonth}
            pendingAmount={data.pendingNextMonth}
            scheduledLabel
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }} sx={{ display: "flex" }}>
          <Card sx={equalHeightCardSx}>
            <CardContent sx={equalHeightCardContentSx}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, lineHeight: 1.3, mb: 1.25, flexShrink: 0 }}>
                Last 3 Months Revenue
              </Typography>
              <Paper
                elevation={0}
                sx={{
                  flex: 1,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  width: "100%",
                  minHeight: 0,
                }}
              >
                <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table
                  stickyHeader
                  size="small"
                  sx={{
                    height: "100%",
                    width: "100%",
                    tableLayout: "fixed",
                    "& .MuiTableCell-root": { px: 1.5 },
                    "& .MuiTableBody-root .MuiTableCell-root": { py: 0 },
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                      <TableCell sx={tableHeadCellSx}>Month</TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">
                        Received
                      </TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">
                        Pending
                      </TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">
                        Total
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.last3Months.length === 0 ? (
                      <EmptyTableRow colSpan={5} message="No revenue in the last 3 months." />
                    ) : (
                      data.last3Months.map((row, i) => (
                        <TableRow
                          key={row.monthKey}
                          hover
                          sx={{
                            height: `${100 / data.last3Months.length}%`,
                            "&:last-child td": { borderBottom: 0 },
                            "& .MuiTableCell-root": {
                              py: 0,
                              borderBottom: i === data.last3Months.length - 1 ? 0 : undefined,
                              verticalAlign: "middle",
                            },
                          }}
                        >
                          <TableCell sx={snoCellSx}>{i + 1}</TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{row.label}</TableCell>
                          <TableCell align="right" sx={{ color: "success.main", fontWeight: 600, whiteSpace: "nowrap" }}>
                            {formatCurrency(row.received)}
                          </TableCell>
                          <TableCell align="right" sx={{ color: "warning.dark", fontWeight: 600, whiteSpace: "nowrap" }}>
                            {formatCurrency(row.pending)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main", whiteSpace: "nowrap" }}>
                            {formatCurrency(row.revenue)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </DragScrollTableContainer>
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ border: 1, borderColor: "divider", boxShadow: "none", height: "100%" }}>
            <CardContent sx={{ pb: 0, "&:last-child": { pb: 0 } }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                Top Revenue by Practice This Month
              </Typography>
              <Paper elevation={0} sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
                <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                      <TableCell sx={tableHeadCellSx}>Practice</TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">Cases</TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">Revenue</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.topPractices.length === 0 ? (
                      <EmptyTableRow colSpan={4} message="No revenue this month." />
                    ) : (
                      data.topPractices.map((row, i) => {
                        const practiceCases = data.thisMonthCaseList.filter(
                          (c) => c.practiceName === row.name,
                        );
                        return (
                        <TableRow key={row.name} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                          <RankCell rank={i + 1} />
                          <TableCell sx={{ fontWeight: 500 }}>{row.name}</TableCell>
                          <TableCell align="right">
                            <HoverCaseValue cases={practiceCases}>
                              <Typography
                                component="span"
                                sx={{ fontWeight: 600 }}
                              >
                                {row.caseCount}
                              </Typography>
                            </HoverCaseValue>
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>
                            <HoverCaseValue cases={practiceCases}>
                              <Typography
                                component="span"
                                sx={{
                                  fontWeight: 700,
                                  color: "primary.main",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {formatCurrency(row.revenue)}
                              </Typography>
                            </HoverCaseValue>
                          </TableCell>
                        </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
                </DragScrollTableContainer>
              </Paper>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ border: 1, borderColor: "divider", boxShadow: "none", height: "100%" }}>
            <CardContent sx={{ pb: 0, "&:last-child": { pb: 0 } }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                Top Revenue by Dentist This Month
              </Typography>
              <Paper elevation={0} sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
                <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                      <TableCell sx={tableHeadCellSx}>Dentist</TableCell>
                      <TableCell sx={tableHeadCellSx}>Practice</TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">Cases</TableCell>
                      <TableCell sx={tableHeadCellSx} align="right">Revenue</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.topDentistsThisMonth.length === 0 ? (
                      <EmptyTableRow colSpan={5} message="No revenue this month." />
                    ) : (
                      data.topDentistsThisMonth.map((row, i) => {
                        const dentistCases = data.thisMonthCaseList.filter(
                          (c) => c.dentistName === row.name && c.practiceName === row.practice,
                        );
                        return (
                        <TableRow key={`${row.name}-${row.practice}`} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                          <RankCell rank={i + 1} />
                          <TableCell sx={{ fontWeight: 500 }}>{row.name}</TableCell>
                          <TableCell color="text.secondary">{row.practice}</TableCell>
                          <TableCell align="right">
                            <HoverCaseValue cases={dentistCases}>
                              <Typography
                                component="span"
                                sx={{ fontWeight: 600 }}
                              >
                                {row.caseCount}
                              </Typography>
                            </HoverCaseValue>
                          </TableCell>
                          <TableCell align="right">
                            <HoverCaseValue cases={dentistCases}>
                              <Typography
                                component="span"
                                sx={{
                                  fontWeight: 700,
                                  color: "primary.main",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {formatCurrency(row.revenue)}
                              </Typography>
                            </HoverCaseValue>
                          </TableCell>
                        </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
                </DragScrollTableContainer>
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <SectionLabel>Dentist Inactive</SectionLabel>
      <Card sx={{ mb: 3, border: 1, borderColor: "divider", boxShadow: "none" }}>
        <CardContent sx={{ py: 1.5, "&:last-child": { pb: data.inactiveCustomers.length === 0 ? 1.5 : 0 } }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: data.inactiveCustomers.length === 0 ? 0 : 1.5 }}>
            <Typography variant="body2" color="text.secondary">
              No cases received in {data.thisMonthLabel} — compared to {data.prevMonthLabel}
            </Typography>
            <Chip
              label={`${data.inactiveCount} Inactive`}
              size="small"
              sx={{
                fontWeight: 600,
                bgcolor: data.inactiveCount > 0 ? "#fee2e2" : "#d1fae5",
                color: data.inactiveCount > 0 ? "#b91c1c" : "#065f46",
              }}
            />
          </Stack>
          {data.inactiveCustomers.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
              All dentists sent at least one case in {data.thisMonthLabel}.
            </Typography>
          ) : (
            <Paper elevation={0} sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
              <DragScrollTableContainer sx={{ overflow: "auto" }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                    <TableCell sx={tableHeadCellSx}>Dentist</TableCell>
                    <TableCell sx={tableHeadCellSx}>Practice</TableCell>
                    <TableCell sx={tableHeadCellSx} align="center">This Month</TableCell>
                    <TableCell sx={tableHeadCellSx} align="center">{data.prevMonthLabel}</TableCell>
                    <TableCell sx={tableHeadCellSx}>Last Case Sent</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.inactiveCustomers.map((row, i) => (
                    <TableRow key={row.dentist} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell sx={snoCellSx}>{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.dentist}</TableCell>
                      <TableCell color="text.secondary">{row.practice}</TableCell>
                      <TableCell align="center">{row.casesThisMonth}</TableCell>
                      <TableCell align="center">{row.casesLastMonth}</TableCell>
                      <TableCell>
                        {row.lastCaseDate ? formatDate(row.lastCaseDate) : "Never"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DragScrollTableContainer>
            </Paper>
          )}
        </CardContent>
      </Card>

      <SectionLabel>Case Revenue</SectionLabel>
      <Card sx={{ mb: 2, border: 1, borderColor: "divider", boxShadow: "none" }}>
        <CardContent sx={{ pt: 2, pb: 0, "&:last-child": { pb: 0 } }}>
          <PageFilterBar embedded onClear={handleClearFilters} canClear={canClearFilters}>
            <PageFilterSearch
              placeholder="Case #, dentist, practice, product..."
              value={search}
              onChange={setSearch}
            />
            <PageFilterSelect
              label="Payment Status"
              labelId="revenue-payment-filter"
              value={paymentFilter}
              onChange={setPaymentFilter}
            >
              <MenuItem value="">{ALL_FILTER_LABELS.statuses}</MenuItem>
              <MenuItem value="received">Received</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
            </PageFilterSelect>
            <PageFilterDate label="From Date" value={dateFrom} onChange={setDateFrom} />
            <PageFilterDate label="To Date" value={dateTo} onChange={setDateTo} />
          </PageFilterBar>
          <Paper elevation={0} sx={{ border: 1, borderColor: "divider", borderRadius: 1, mb: 2 }}>
            <DragScrollTableContainer sx={{ overflow: "auto" }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                  <TableCell sx={tableHeadCellSx}>Case</TableCell>
                  <TableCell sx={tableHeadCellSx}>Dentist</TableCell>
                  <TableCell sx={tableHeadCellSx}>Practice</TableCell>
                  <TableCell sx={tableHeadCellSx}>Product</TableCell>
                  <TableCell sx={tableHeadCellSx}>Delivery</TableCell>
                  <TableCell sx={tableHeadCellSx} align="right">Amount</TableCell>
                  <TableCell sx={tableHeadCellSx} align="center">Payment Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredCaseRows.length === 0 ? (
                  <EmptyTableRow colSpan={8} message="No cases match your filters." />
                ) : (
                  casePagination.paginatedItems.map((row, i) => (
                    <TableRow key={row.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell sx={snoCellSx}>
                        {getSerialNumber(casePagination.page, casePagination.rowsPerPage, i)}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/cases/${row.id}`}
                          style={{ color: "#0f766e", fontWeight: 600, textDecoration: "none" }}
                        >
                          {row.caseNumber}
                        </Link>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>{row.dentistName}</TableCell>
                      <TableCell color="text.secondary">{row.practiceName}</TableCell>
                      <TableCell>{row.productName}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(row.deliveryDate)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main", whiteSpace: "nowrap" }}>
                        {formatCurrency(row.amount)}
                      </TableCell>
                      <TableCell align="center">
                        <PaymentStatusBadge status={row.paymentStatus} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <TablePaginationBar
              count={casePagination.total}
              page={casePagination.page}
              rowsPerPage={casePagination.rowsPerPage}
              onPageChange={casePagination.setPage}
              onRowsPerPageChange={casePagination.setRowsPerPage}
              rowsPerPageOptions={casePagination.rowsPerPageOptions}
            />
          </DragScrollTableContainer>
          </Paper>
        </CardContent>
      </Card>
    </>
  );
}
