"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import { DragScrollTableContainer } from "@/components/ui/DragScrollTableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CaseStatusBadge, PriorityBadge } from "@/features/cases/CaseStatus";
import {
  CASE_INTERNAL_DATE_FIELDS,
  CASE_INTERNAL_NOTES_FIELDS,
  CASE_PRODUCT_LIST_PREVIEW,
  caseDisplayQty,
  caseProductSortKey,
  formatCaseProductLines,
  type ImportantDateField,
  formatImportantDateValue,
} from "@/lib/cases";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  getSerialNumber,
  SNO_LABEL,
  snoCellSx,
  snoHeadCellSx,
  tableHeadCellSx,
  tableSortLabelSx,
} from "@/components/ui/tableStyles";
import { STATUS_LABELS, WORKFLOW_STAGES } from "@/config/constants";
import { usePagination } from "@/hooks/usePagination";
import { useAuth } from "@/providers/auth-provider";
import { isOverdue } from "@/lib/utils";
import { ApiError, useDeleteCaseMutation } from "@/store";
import type { CaseStatus, LabCase } from "@/types";

function ImportantDateFieldList({
  c,
  fields,
  labelWidth = 136,
  compact = true,
}: {
  c: LabCase;
  fields: ImportantDateField[];
  labelWidth?: number;
  compact?: boolean;
}) {
  const overdue = isOverdue(c.dueDate, c.status);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: compact ? 0.5 : 1 }}>
      {fields.map((field) => {
        const raw = field.getValue(c);
        const display = raw ? formatImportantDateValue(raw, field.kind) : "—";
        const isDue = field.key === "due";
        const isNotes = field.kind === "text";

        return (
          <Box key={field.key} sx={{ display: "grid", gridTemplateColumns: isNotes ? "1fr" : `${labelWidth}px minmax(0, 1fr)`, gap: compact ? 1 : 1.5, alignItems: "center", py: compact ? 0 : 0.25 }}>
            {isNotes ? (
              <Typography
                variant={compact ? "caption" : "body2"}
                sx={{
                  lineHeight: 1.4,
                  color: "text.primary",
                  whiteSpace: "pre-wrap",
                  ...(compact
                    ? {
                        display: "-webkit-box",
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }
                    : {}),
                }}
                title={raw || undefined}
              >
                {display}
              </Typography>
            ) : (
              <>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ minWidth: labelWidth, flexShrink: 0, lineHeight: 1.5, fontWeight: 600, fontSize: "0.6875rem", textTransform: "uppercase", letterSpacing: 0.3, whiteSpace: "nowrap" }}
                >
                  {field.label}
                </Typography>
                <Typography
                  variant={compact ? "caption" : "body2"}
                  sx={{
                    lineHeight: 1.5,
                    fontWeight: 500,
                    color: isDue && overdue ? "error.main" : "text.primary",
                    whiteSpace: compact ? "nowrap" : "normal",
                  }}
                >
                  {display}
                </Typography>
              </>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

function CaseInternalNotesHeaderCell() {
  return (
    <TableCell sx={{ ...tableHeadCellSx, minWidth: 160 }}>
      Internal notes
    </TableCell>
  );
}

function CaseInternalNotesCell({ c }: { c: LabCase }) {
  return (
    <TableCell sx={{ minWidth: 160, maxWidth: 240 }}>
      <ImportantDateFieldList c={c} fields={CASE_INTERNAL_NOTES_FIELDS} labelWidth={0} />
    </TableCell>
  );
}

function CaseImportantDatesHeaderCell({
  sortable = false,
  active = false,
  direction = "asc",
  onSort,
}: {
  sortable?: boolean;
  active?: boolean;
  direction?: "asc" | "desc";
  onSort?: () => void;
} = {}) {
  return (
    <TableCell sx={{ ...tableHeadCellSx, minWidth: 240 }}>
      {sortable && onSort ? (
        <TableSortLabel
          active={active}
          direction={active ? direction : "asc"}
          onClick={onSort}
          sx={tableSortLabelSx}
        >
          Important dates
        </TableSortLabel>
      ) : (
        "Important Dates"
      )}
    </TableCell>
  );
}

function CaseImportantDatesCell({ c }: { c: LabCase }) {
  return (
    <TableCell sx={{ minWidth: 240, maxWidth: 340 }}>
      <ImportantDateFieldList c={c} fields={CASE_INTERNAL_DATE_FIELDS} />
    </TableCell>
  );
}

const caseTableBodyCellSx = {
  verticalAlign: "middle",
  py: 1.75,
} as const;

const caseQtyHeadCellSx = {
  ...tableHeadCellSx,
  width: 52,
  minWidth: 52,
  textAlign: "center",
} as const;

const caseQtyCellSx = {
  ...caseTableBodyCellSx,
  width: 52,
  minWidth: 52,
  textAlign: "center",
} as const;

function CaseProductsCell({ c }: { c: LabCase }) {
  const [open, setOpen] = useState(false);
  const lines = formatCaseProductLines(c);
  const hasMore = lines.length > CASE_PRODUCT_LIST_PREVIEW;
  const visibleLines = hasMore ? lines.slice(0, CASE_PRODUCT_LIST_PREVIEW) : lines;
  const hiddenCount = lines.length - CASE_PRODUCT_LIST_PREVIEW;
  const multiProduct = lines.length > 1;
  const lineSpacing = multiProduct ? 1.25 : 0.35;

  return (
    <>
      <Stack spacing={lineSpacing}>
        {visibleLines.map((line, idx) => (
          <Typography
            key={`${idx}-${line}`}
            variant="body2"
            sx={{ lineHeight: 1.4, whiteSpace: "normal" }}
            title={line}
          >
            {line}
          </Typography>
        ))}
        {hasMore && (
          <Button
            size="small"
            variant="text"
            onClick={() => setOpen(true)}
            sx={{
              alignSelf: "flex-start",
              textTransform: "none",
              fontSize: "0.8125rem",
              fontWeight: 600,
              py: 0,
              px: 0.5,
              minHeight: 0,
              lineHeight: 1.35,
            }}
          >
            +{hiddenCount} more
          </Button>
        )}
      </Stack>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 2 } } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          Products — {c.caseNumber}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={multiProduct ? 1.25 : 0.5}>
            {lines.map((line, idx) => (
              <Typography key={`${idx}-${line}`} variant="body2" sx={{ lineHeight: 1.45 }}>
                {line}
              </Typography>
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
            Total qty: {caseDisplayQty(c)}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1.5, gap: 1 }}>
          <Button onClick={() => setOpen(false)} sx={{ textTransform: "none" }}>
            Close
          </Button>
          <Button
            component={Link}
            href={`/cases/${c.id}`}
            variant="contained"
            onClick={() => setOpen(false)}
            sx={{ textTransform: "none" }}
          >
            View case
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function getStatusSortKey(status: CaseStatus): string {
  const index = WORKFLOW_STAGES.indexOf(status);
  return `${String(index).padStart(2, "0")}-${STATUS_LABELS[status]}`;
}

type SortKey =
  | "caseNumber"
  | "patientName"
  | "dentistName"
  | "productName"
  | "status"
  | "dueDate";

type SortDir = "asc" | "desc";

function sortValue(c: LabCase, key: SortKey): string {
  switch (key) {
    case "status":
      return getStatusSortKey(c.status);
    case "dueDate":
      return c.dueDate;
    case "productName":
      return caseProductSortKey(c);
    default:
      return String(c[key] ?? "");
  }
}

function SortableHead({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: SortDir;
  onSort: (key: SortKey) => void;
}) {
  return (
    <TableCell align="left" sx={tableHeadCellSx}>
      <TableSortLabel
        active={activeKey === sortKey}
        direction={activeKey === sortKey ? direction : "asc"}
        onClick={() => onSort(sortKey)}
        sx={tableSortLabelSx}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );
}

export function CaseTable({
  cases,
  showActions = false,
  canEditCase,
}: {
  cases: LabCase[];
  showActions?: boolean;
  canEditCase?: (labCase: LabCase) => boolean;
}) {
  const { user } = useAuth();
  const canDeleteCase = user?.role === "admin" || user?.role === "manager";
  const [sortKey, setSortKey] = useState<SortKey>("dueDate");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [deleteTarget, setDeleteTarget] = useState<LabCase | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteCase, { isLoading: deleting }] = useDeleteCaseMutation();

  const sortedCases = useMemo(() => {
    const list = [...cases];
    list.sort((a, b) => {
      const av = sortValue(a, sortKey);
      const bv = sortValue(b, sortKey);
      const cmp = av.localeCompare(bv, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [cases, sortKey, sortDir]);

  const { paginatedItems, page, rowsPerPage, total, setPage, setRowsPerPage, rowsPerPageOptions } =
    usePagination(sortedCases);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteCase(deleteTarget.id).unwrap();
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Failed to delete case");
    }
  };

  if (cases.length === 0) {
    return (
      <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
        No cases match your filters.
      </Typography>
    );
  }

  return (
    <>
    <Paper elevation={0} sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
      <DragScrollTableContainer sx={{ overflow: "auto", "& .MuiTableCell-root": { px: 2 } }}>
        <Table stickyHeader size="small" sx={{ minWidth: showActions ? 1460 : 1380 }}>
          <TableHead>
            <TableRow>
              <TableCell align="center" sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
              <SortableHead label="Case #" sortKey="caseNumber" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <SortableHead label="Patient" sortKey="patientName" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <SortableHead label="Dentist" sortKey="dentistName" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <SortableHead label="Product" sortKey="productName" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <TableCell align="center" sx={caseQtyHeadCellSx}>Qty</TableCell>
              <CaseImportantDatesHeaderCell
                sortable
                active={sortKey === "dueDate"}
                direction={sortDir}
                onSort={() => handleSort("dueDate")}
              />
              <SortableHead label="Status" sortKey="status" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <CaseInternalNotesHeaderCell />
              {showActions && (
                <TableCell align="center" sx={tableHeadCellSx}>Actions</TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedItems.map((c, i) => (
              <TableRow
                key={c.id}
                hover
                sx={{
                  "&:last-child td": { borderBottom: 0 },
                  "&:hover td": { bgcolor: "grey.50" },
                  "& td": caseTableBodyCellSx,
                }}
              >
                <TableCell align="center" sx={snoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                <TableCell sx={{ minWidth: 120 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.dark", lineHeight: 1.4 }}>
                    {c.caseNumber}
                  </Typography>
                </TableCell>
                <TableCell sx={{ minWidth: 140, maxWidth: 200 }}>
                  <Typography variant="body2" noWrap title={c.patientName || undefined} sx={{ lineHeight: 1.4 }}>
                    {c.patientName || "—"}
                  </Typography>
                </TableCell>
                <TableCell sx={{ minWidth: 140 }}>
                  <Typography variant="body2" noWrap sx={{ lineHeight: 1.4 }}>{c.dentistName}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", lineHeight: 1.35 }}>
                    {c.practiceName}
                  </Typography>
                </TableCell>
                <TableCell sx={{ minWidth: 200, maxWidth: 300 }}>
                  <CaseProductsCell c={c} />
                </TableCell>
                <TableCell sx={caseQtyCellSx}>
                  <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.4 }}>
                    {caseDisplayQty(c)}
                  </Typography>
                </TableCell>
                <CaseImportantDatesCell c={c} />
                <TableCell sx={{ whiteSpace: "nowrap", minWidth: 160 }}>
                  <CaseStatusBadge status={c.status} />
                  <Box sx={{ mt: 0.5 }}><PriorityBadge priority={c.priority} /></Box>
                </TableCell>
                <CaseInternalNotesCell c={c} />
                {showActions && (
                  <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                    <Stack direction="row" spacing={0.25} sx={{ justifyContent: "center" }}>
                      <Tooltip title="View">
                        <Link href={`/cases/${c.id}`} style={{ display: "inline-flex", color: "inherit" }}>
                          <IconButton size="small" color="primary" aria-label={`View ${c.caseNumber}`}>
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Link>
                      </Tooltip>
                      {(!canEditCase || canEditCase(c)) && (
                        <Tooltip title="Edit">
                          <Link href={`/cases/${c.id}/edit`} style={{ display: "inline-flex", color: "inherit" }}>
                            <IconButton size="small" color="default" aria-label={`Edit ${c.caseNumber}`}>
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Link>
                        </Tooltip>
                      )}
                      {canDeleteCase && (
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Delete ${c.caseNumber}`}
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(c);
                            }}
                          >
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                )}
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
    </Paper>

    <ConfirmDialog
      open={!!deleteTarget}
      title="Delete case?"
      message={
        deleteTarget
          ? `Are you sure you want to delete case ${deleteTarget.caseNumber}?`
          : ""
      }
      error={deleteError}
      confirmLabel="Delete"
      loading={deleting}
      onConfirm={() => void handleConfirmDelete()}
      onClose={() => {
        if (deleting) return;
        setDeleteTarget(null);
        setDeleteError(null);
      }}
    />
    </>
  );
}
