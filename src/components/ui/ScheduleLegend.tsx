"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";

export interface ScheduleLegendTheme {
  bg: string;
  border: string;
  text?: string;
}

export interface ScheduleLegendItem {
  label: string;
  theme: ScheduleLegendTheme;
}

export function ScheduleLegendSwatch({ theme }: { theme: ScheduleLegendTheme }) {
  return (
    <Box
      sx={{
        width: 14,
        height: 14,
        borderRadius: 0.75,
        bgcolor: theme.bg,
        border: 1,
        borderColor: theme.border,
        flexShrink: 0,
      }}
    />
  );
}

/** Same colors as legend swatch — used in workload table cells. */
export function ScheduleLegendBadge({
  theme,
  label,
}: {
  theme: ScheduleLegendTheme & { text: string };
  label: string;
}) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        px: 0.75,
        py: 0.25,
        borderRadius: 1,
        bgcolor: theme.bg,
        border: 1,
        borderColor: theme.border,
        minWidth: 52,
      }}
    >
      <Typography
        component="span"
        variant="body2"
        sx={{ fontWeight: 600, color: theme.text, fontSize: "0.8125rem", lineHeight: 1.3 }}
      >
        {label}
      </Typography>
    </Box>
  );
}

export function ScheduleLegendBar({
  items,
  sx,
}: {
  items: ScheduleLegendItem[];
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        flexWrap: "wrap",
        px: 2.5,
        py: 1.25,
        bgcolor: "grey.50",
        borderBottom: 1,
        borderColor: "divider",
        ...sx,
      }}
    >
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, color: "text.secondary", mr: 0.25, textTransform: "uppercase", letterSpacing: 0.4 }}
      >
        Legend
      </Typography>
      {items.map(({ label, theme }) => (
        <Box
          key={label}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.75,
          }}
        >
          <ScheduleLegendSwatch theme={theme} />
          <Typography component="span" variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
            {label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
