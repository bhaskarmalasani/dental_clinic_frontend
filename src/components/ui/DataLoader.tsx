import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import type { SxProps, Theme } from "@mui/material/styles";

const SIZE_PX = {
  xs: 16,
  sm: 20,
  md: 28,
  lg: 32,
} as const;

export type DataLoaderSize = keyof typeof SIZE_PX;

export function DataLoader({
  size = "md",
  centered = false,
  sx,
}: {
  size?: DataLoaderSize;
  centered?: boolean;
  sx?: SxProps<Theme>;
}) {
  const spinner = <CircularProgress size={SIZE_PX[size]} sx={{ color: "primary.main", ...sx }} />;

  if (!centered) return spinner;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        py: size === "lg" ? 8 : size === "md" ? 6 : 2,
      }}
    >
      {spinner}
    </Box>
  );
}
