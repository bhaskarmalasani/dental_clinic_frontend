export const tableHeadCellSx = {
  fontWeight: 600,
  color: "text.secondary",
  fontSize: "0.75rem",
  textTransform: "uppercase",
  letterSpacing: 0.4,
  whiteSpace: "nowrap",
  bgcolor: "grey.50",
  borderBottom: 1,
  borderColor: "divider",
  py: 1.5,
} as const;

/** Keeps active sort labels matching other table headers (MUI defaults to primary/dark). */
export const tableSortLabelSx = {
  fontWeight: "inherit",
  color: "text.secondary",
  "&:hover": { color: "text.secondary" },
  "&.Mui-active": {
    color: "text.secondary",
    fontWeight: "inherit",
  },
  "& .MuiTableSortLabel-icon": {
    color: "text.secondary",
  },
  "&.Mui-active .MuiTableSortLabel-icon": {
    opacity: 1,
    color: "text.secondary",
  },
} as const;

export const SNO_LABEL = "S.No";

export const snoHeadCellSx = {
  ...tableHeadCellSx,
  width: 56,
} as const;

export const snoCellSx = {
  color: "text.secondary",
  width: 56,
} as const;

export function getSerialNumber(page: number, rowsPerPage: number, index: number) {
  return page * rowsPerPage + index + 1;
}
