"use client";

import Box from "@mui/material/Box";
import { DEFAULT_LAB_LOGO, DEFAULT_LAB_LOGO_MARK } from "@/config/lab";
import { hasLabLogo } from "@/lib/utils";
import { mediaUrl } from "@/lib/media";

/** Intrinsic size of `public/images/logo.png` (transparent background). */
const DEFAULT_LOGO_ASPECT = 180 / 95;

type LabLogoProps = {
  labName: string;
  logo?: string;
  /** Display height in px. */
  size?: number;
  /**
   * `full` — full brand asset (icon + wordmark).
   * `mark` — icon only (for use beside lab name text).
   */
  variant?: "full" | "mark";
};

export function LabLogo({ labName, logo, size = 48, variant = "full" }: LabLogoProps) {
  const custom = hasLabLogo(logo);
  const useMark = !custom && variant === "mark";
  const src = custom ? mediaUrl(logo) : useMark ? DEFAULT_LAB_LOGO_MARK : DEFAULT_LAB_LOGO;
  const width = custom || useMark ? size : Math.round(size * DEFAULT_LOGO_ASPECT);

  return (
    <Box
      component="img"
      data-lab-logo=""
      suppressHydrationWarning
      src={src}
      alt={labName || "Lab logo"}
      width={width}
      height={size}
      sx={{
        height: size,
        width,
        flexShrink: 0,
        borderRadius: 0,
        objectFit: "contain",
        objectPosition: "center",
        display: "block",
        bgcolor: "transparent",
      }}
    />
  );
}
