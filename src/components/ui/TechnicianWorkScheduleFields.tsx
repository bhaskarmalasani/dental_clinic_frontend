"use client";

import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { WEEKDAY_OPTIONS } from "@/lib/schedule/technicianAvailability";

interface TechnicianWorkScheduleFieldsProps {
  hoursPerDay: string;
  workingDays: number[];
  onHoursPerDayChange: (value: string) => void;
  onWorkingDaysChange: (days: number[]) => void;
  disabled?: boolean;
}

export function TechnicianWorkScheduleFields({
  hoursPerDay,
  workingDays,
  onHoursPerDayChange,
  onWorkingDaysChange,
  disabled,
}: TechnicianWorkScheduleFieldsProps) {
  const weeklyHours = (Number(hoursPerDay) || 0) * workingDays.length;

  const handleHoursChange = (value: string) => {
    if (value === "") {
      onHoursPerDayChange("");
      return;
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      onHoursPerDayChange(value);
      return;
    }
    if (parsed > 24) {
      onHoursPerDayChange("24");
      return;
    }
    onHoursPerDayChange(value);
  };

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: "grey.50",
        border: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.4 }}>
        Work schedule
      </Typography>

      <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "flex-end" }}>
        <TextField
          size="small"
          label="Daily working hours"
          type="number"
          value={hoursPerDay}
          onChange={(e) => handleHoursChange(e.target.value)}
          disabled={disabled}
          slotProps={{
            htmlInput: { min: 0.5, max: 24, step: 0.5 },
            input: {
              endAdornment: <InputAdornment position="end">h</InputAdornment>,
            },
          }}
          sx={{ width: { xs: "100%", sm: 160 } }}
        />
        {weeklyHours > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ pb: 1 }}>
            {weeklyHours}h / week ({workingDays.length} day{workingDays.length === 1 ? "" : "s"})
          </Typography>
        )}
      </Box>

      <Box sx={{ mt: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: "block", mb: 0.75 }}>
          Working days
        </Typography>
        <ToggleButtonGroup
          value={workingDays}
          onChange={(_, next) => {
            if (next.length > 0) onWorkingDaysChange([...next].sort((a, b) => a - b));
          }}
          disabled={disabled}
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 0,
            "& .MuiToggleButtonGroup-grouped": {
              border: 1,
              borderColor: "divider",
              borderRadius: "0 !important",
              mx: 0,
              flex: { xs: "1 1 14%", sm: "0 1 auto" },
              minWidth: { xs: 0, sm: 44 },
              px: { xs: 0.5, sm: 1.5 },
              py: 0.75,
              fontWeight: 600,
              fontSize: "0.8125rem",
              color: "text.secondary",
              bgcolor: "background.paper",
              "&:not(:first-of-type)": {
                borderLeft: 0,
                marginLeft: 0,
              },
              "&:first-of-type": {
                borderTopLeftRadius: "8px !important",
                borderBottomLeftRadius: "8px !important",
              },
              "&:last-of-type": {
                borderTopRightRadius: "8px !important",
                borderBottomRightRadius: "8px !important",
              },
              "&.Mui-selected": {
                bgcolor: "primary.main",
                color: "primary.contrastText",
                borderColor: "primary.main",
                "&:hover": { bgcolor: "primary.dark" },
              },
            },
          }}
        >
          {WEEKDAY_OPTIONS.map((day) => (
            <ToggleButton key={day.value} value={day.value} aria-label={day.label}>
              {day.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>
    </Box>
  );
}
