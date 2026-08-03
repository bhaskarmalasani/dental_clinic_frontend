import Link from "next/link";
import CardActionArea from "@mui/material/CardActionArea";
import { Card, CardContent } from "@/components/ui/Card";
import Typography from "@mui/material/Typography";

const accentColors = {
  default: "primary.main",
  warning: "warning.main",
  danger: "error.main",
  success: "success.main",
} as const;

export function KpiCard({
  label,
  value,
  sub,
  accent,
  href,
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: keyof typeof accentColors;
  href?: string;
  onClick?: () => void;
}) {
  const content = (
    <CardContent
      sx={{
        py: 1.5,
        px: 1.75,
        flex: 1,
        display: "flex",
        flexDirection: "column",
        "&:last-child": { pb: 1.5 },
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: 0.4, lineHeight: 1.25 }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          mt: 0.35,
          fontWeight: 700,
          fontSize: "1.25rem",
          lineHeight: 1.2,
          color: accent ? accentColors[accent] : "text.primary",
        }}
      >
        {value}
      </Typography>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          mt: "auto",
          pt: 0.35,
          display: "block",
          minHeight: "2.2em",
          fontSize: "0.7rem",
          lineHeight: 1.25,
        }}
      >
        {sub ?? "\u00A0"}
      </Typography>
    </CardContent>
  );

  return (
    <Card sx={{ height: "100%", width: "100%", display: "flex", flexDirection: "column" }}>
      {href ? (
        <CardActionArea
          component={Link}
          href={href}
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            justifyContent: "flex-start",
          }}
        >
          {content}
        </CardActionArea>
      ) : onClick ? (
        <CardActionArea
          onClick={onClick}
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            justifyContent: "flex-start",
          }}
        >
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  );
}
