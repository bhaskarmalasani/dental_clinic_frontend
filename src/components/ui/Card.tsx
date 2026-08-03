import Box from "@mui/material/Box";
import MuiCard from "@mui/material/Card";
import MuiCardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";

export function Card({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  return <MuiCard sx={sx}>{children}</MuiCard>;
}

export function CardHeader({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2.5, py: 2, ...sx }}>
      {children}
    </Box>
  );
}

export function CardTitle({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Typography variant="h6" component="h3" sx={{ fontWeight: 600, ...sx }}>
      {children}
    </Typography>
  );
}

export function CardContent({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  return <MuiCardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 }, ...sx }}>{children}</MuiCardContent>;
}
