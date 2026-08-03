"use client";

import type { ComponentProps } from "react";
import TableContainer from "@mui/material/TableContainer";
import { useDragScroll } from "@/hooks/useDragScroll";

const TABLE_SCROLL_SX = {
  overflow: "auto",
  maxHeight: "calc(100vh - 260px)",
  position: "relative",
  overscrollBehavior: "contain",
  "& .MuiTableHead-root .MuiTableCell-root": {
    position: "sticky",
    top: 0,
    zIndex: 2,
    bgcolor: "grey.50",
  },
  "& .MuiTableCell-stickyHeader": {
    zIndex: 3,
    bgcolor: "grey.50",
  },
} as const;

export function DragScrollTableContainer({
  sx,
  onMouseDown,
  ...props
}: ComponentProps<typeof TableContainer>) {
  const { ref, onMouseDown: onDragMouseDown, dragScrollSx } = useDragScroll<HTMLDivElement>({
    containVertical: true,
  });

  return (
    <TableContainer
      ref={ref}
      onMouseDown={(event) => {
        onDragMouseDown(event);
        onMouseDown?.(event);
      }}
      sx={[TABLE_SCROLL_SX, dragScrollSx, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
      {...props}
    />
  );
}
