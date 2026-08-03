import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { DataLoader } from "@/components/ui/DataLoader";

export function PageHeader({
  title,
  description,
  action,
  loading = false,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <Box
      sx={{
        mb: 1.5,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: 1.25,
        alignItems: { sm: "center" },
        justifyContent: "space-between",
      }}
    >
      <Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
            {title}
          </Typography>
          {loading ? <DataLoader size="sm" /> : null}
        </Box>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Box>
  );
}
