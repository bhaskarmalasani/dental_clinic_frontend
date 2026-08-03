"use client";

import Box, { type BoxProps } from "@mui/material/Box";
import { useDragScroll } from "@/hooks/useDragScroll";

export function DragScrollBox({ sx, onMouseDown, ...props }: BoxProps) {
  const { ref, onMouseDown: onDragMouseDown, dragScrollSx } = useDragScroll<HTMLDivElement>();

  return (
    <Box
      ref={ref}
      onMouseDown={(event) => {
        onDragMouseDown(event);
        onMouseDown?.(event);
      }}
      sx={[dragScrollSx, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
      {...props}
    />
  );
}
