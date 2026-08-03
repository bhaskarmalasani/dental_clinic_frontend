"use client";

import { useEffect, useMemo, useState } from "react";
import { addMonths, format, getDay, parseISO, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DeleteIcon from "@mui/icons-material/Delete";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { pageFilterFieldSx } from "@/components/layout/PageFilterBar";
import { Card, CardContent } from "@/components/ui/Card";
import { ScheduleLegendBar } from "@/components/ui/ScheduleLegend";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataLoader } from "@/components/ui/DataLoader";
import {
  AVAILABILITY_STATUS_THEME,
  availabilityCalendarLegendItems,
  DEFAULT_WORKING_DAYS,
  findPersonalLeaveOnDate,
  getDayAvailabilityStatus,
  getDayStatusLabel,
  getExtraAvailabilitySubLabel,
  getTechnicianAvailableHours,
  isLabHolidayOnDate,
  isTechnicianWeekOffDay,
  labHolidayEvents,
  labHolidayRangesOverlap,
  MAX_AVAILABILITY_HOURS_PER_DAY,
  techDefaultHoursPerDay,
  WEEKDAY_OPTIONS,
  type DayAvailabilityStatus,
} from "@/lib/schedule/technicianAvailability";
import { bookedHoursForTechByAssignment } from "@/lib/schedule/capacity";
import type { LabConfig } from "@/config/lab";
import { getTodayIso } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useLabSettings } from "@/providers/lab-settings-provider";
import {
  ApiError,
  useCreateAvailabilityMutation,
  useDeleteAvailabilityMutation,
  useListAvailabilityQuery,
  useListCasesQuery,
  useUpdateAvailabilityMutation,
  useUsers,
} from "@/store";
import type { TechnicianAvailabilityEvent, User } from "@/types";

function statusCellTheme(status: DayAvailabilityStatus) {
  return AVAILABILITY_STATUS_THEME[status];
}

function formatWorkingDays(days: number[] | undefined): string {
  const normalized = days?.length ? [...new Set(days)].sort((a, b) => a - b) : DEFAULT_WORKING_DAYS;
  return normalized
    .map((day) => WEEKDAY_OPTIONS.find((option) => option.value === day)?.label ?? "")
    .filter(Boolean)
    .join(", ");
}

function CalendarLegend() {
  return <ScheduleLegendBar items={availabilityCalendarLegendItems()} />;
}

function monthRange(viewDate: Date) {
  const start = format(startOfMonth(viewDate), "yyyy-MM-dd");
  const end = format(endOfMonth(viewDate), "yyyy-MM-dd");
  return { from: start, to: end };
}

function DayCell({
  date,
  tech,
  config,
  events,
  committedBookedHours,
  onClick,
}: {
  date: string;
  tech: User;
  config: LabConfig;
  events: TechnicianAvailabilityEvent[];
  committedBookedHours: number;
  onClick: () => void;
}) {
  const status = getDayAvailabilityStatus(tech, date, config, events, committedBookedHours);
  const capacity = getTechnicianAvailableHours(tech, date, config, events, committedBookedHours);
  const isToday = date === getTodayIso();
  const dayNum = parseISO(date).getDate();
  const theme = statusCellTheme(status);

  return (
    <Box
      onClick={onClick}
      sx={{
        minHeight: 92,
        p: 1,
        borderRadius: 2,
        border: 1,
        borderColor: isToday ? "primary.main" : theme.border,
        bgcolor: theme.bg,
        cursor: "pointer",
        transition: "box-shadow 0.15s ease, border-color 0.15s ease",
        boxShadow: isToday ? "0 0 0 1px var(--mui-palette-primary-main)" : "none",
        "&:hover": { boxShadow: 2 },
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.25 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 700,
            color: isToday ? "primary.main" : "text.primary",
            fontSize: "0.8125rem",
          }}
        >
          {dayNum}
        </Typography>
        {isToday && (
          <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "primary.main" }} />
        )}
      </Box>
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 0.25,
        }}
      >
        {capacity > 0 ? (
          <>
            <Typography
              variant="caption"
              sx={{
                display: "block",
                fontWeight: 700,
                fontSize: "0.75rem",
                color: status === "extra" ? theme.text : status === "partial" ? theme.text : AVAILABILITY_STATUS_THEME.working.text,
              }}
            >
              {capacity}h
            </Typography>
            {status === "partial" && (
              <Typography variant="caption" sx={{ display: "block", fontSize: "0.625rem", color: theme.text, fontWeight: 600, opacity: 0.9 }}>
                Partial Working hours
              </Typography>
            )}
            {status === "extra" && (
              <Typography variant="caption" sx={{ display: "block", fontSize: "0.625rem", color: theme.text, fontWeight: 600, opacity: 0.9 }}>
                {getExtraAvailabilitySubLabel(tech, date, events)}
              </Typography>
            )}
          </>
        ) : getDayStatusLabel(status) ? (
          <Chip
            size="small"
            label={getDayStatusLabel(status)}
            sx={{
              height: 22,
              fontWeight: 700,
              fontSize: "0.6875rem",
              bgcolor: theme.bg,
              color: theme.text,
              border: 1,
              borderColor: theme.border,
            }}
          />
        ) : null}
      </Box>
    </Box>
  );
}

type AvailabilityFormMode = "leave" | "custom" | "extra" | "work" | "off";

function resolveLeaveFormDefaults(
  event: TechnicianAvailabilityEvent | null | undefined,
  date: string,
  tech: User | null,
  config: LabConfig,
  events: TechnicianAvailabilityEvent[],
): { reason: string; mode: AvailabilityFormMode; dayHours: string } {
  const defaultHours = tech ? techDefaultHoursPerDay(tech, config) : config.hoursPerDay;
  const isNormallyOff =
    (tech ? isTechnicianWeekOffDay(tech, date) : false) || isLabHolidayOnDate(events, date);

  if (event) {
    if (event.type === "half_day") {
      const eventWeekOff = tech ? isTechnicianWeekOffDay(tech, event.startDate) : false;
      const eventHoliday = isLabHolidayOnDate(events, event.startDate);
      const eventHours = event.hours ?? defaultHours;
      if (eventWeekOff || eventHoliday) {
        return {
          reason: event.reason ?? "",
          mode: "work",
          dayHours: String(eventHours),
        };
      }
      if (eventHours > defaultHours) {
        return {
          reason: event.reason ?? "",
          mode: "extra",
          dayHours: String(eventHours),
        };
      }
      return {
        reason: event.reason ?? "",
        mode: "custom",
        dayHours: String(eventHours),
      };
    }
    return { reason: event.reason ?? "", mode: "leave", dayHours: String(defaultHours) };
  }

  if (isNormallyOff) {
    return { reason: "", mode: "work", dayHours: String(defaultHours) };
  }

  return {
    reason: "",
    mode: "leave",
    dayHours: String(Math.max(1, Math.round(defaultHours / 2))),
  };
}

function LeaveFormDialog({
  open,
  onClose,
  tech,
  date,
  event,
  config,
  events,
  committedBookedHours,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  tech: User | null;
  date: string;
  event?: TechnicianAvailabilityEvent | null;
  config: LabConfig;
  events: TechnicianAvailabilityEvent[];
  committedBookedHours: number;
  onSaved: () => void;
}) {
  const isEdit = !!event;
  const defaultHours = tech ? techDefaultHoursPerDay(tech, config) : config.hoursPerDay;
  const weekOff = tech ? isTechnicianWeekOffDay(tech, date) : false;
  const labHoliday = isLabHolidayOnDate(events, date);
  const isNormallyOff = weekOff || labHoliday;
  const hasCaseWork = committedBookedHours > 0;
  const defaults = resolveLeaveFormDefaults(event, date, tech, config, events);
  const [reason, setReason] = useState(defaults.reason);
  const [mode, setMode] = useState<AvailabilityFormMode>(defaults.mode);
  const [dayHours, setDayHours] = useState(defaults.dayHours);
  const [error, setError] = useState<string | null>(null);
  const [createEvent, { isLoading: creating }] = useCreateAvailabilityMutation();
  const [updateEvent, { isLoading: updating }] = useUpdateAvailabilityMutation();
  const [deleteEvent, { isLoading: deleting }] = useDeleteAvailabilityMutation();
  const isLoading = creating || updating || deleting;

  useEffect(() => {
    if (!open) return;
    const next = resolveLeaveFormDefaults(event, date, tech, config, events);
    setReason(next.reason);
    setMode(next.mode);
    setDayHours(next.dayHours);
    setError(null);
  }, [open, event, date, tech, config, events]);

  useEffect(() => {
    if (!open || !hasCaseWork) return;
    setMode((current) => {
      if (current === "leave") return isNormallyOff ? "work" : "custom";
      if (isNormallyOff && current === "off") return "work";
      return current;
    });
  }, [open, hasCaseWork, isNormallyOff]);

  const handleModeChange = (next: AvailabilityFormMode) => {
    setMode(next);
    if (next === "custom") {
      setDayHours(String(Math.max(1, Math.round(defaultHours / 2))));
    } else if (next === "extra") {
      setDayHours(String(Math.min(defaultHours + 2, MAX_AVAILABILITY_HOURS_PER_DAY)));
    } else if (next === "work") {
      setDayHours(String(defaultHours));
    }
  };

  const maxPartialHours = Math.max(0.5, Math.round((defaultHours - 0.5) * 10) / 10);

  const handleRemove = async () => {
    if (!event) return;
    setError(null);
    try {
      await deleteEvent(event.id).unwrap();
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove");
    }
  };

  const handleSave = async () => {
    if (!isEdit && !tech && mode !== "off") {
      setError("Select a technician first");
      return;
    }

    if (mode === "off") {
      if (hasCaseWork) {
        setError("Case work scheduled — full leave not allowed");
        return;
      }
      if (!event) {
        onClose();
        return;
      }
      setError(null);
      try {
        await deleteEvent(event.id).unwrap();
        onSaved();
        onClose();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to remove");
      }
      return;
    }

    let resolvedHours: number | null = null;
    if (mode === "custom" || mode === "work" || mode === "extra") {
      const parsed = Number(dayHours);
      if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_AVAILABILITY_HOURS_PER_DAY) {
        setError(`Enter valid hours between 1 and ${MAX_AVAILABILITY_HOURS_PER_DAY}`);
        return;
      }
      if (mode === "custom" && parsed >= defaultHours) {
        setError(`Partial hours must be less than usual ${defaultHours}h — for a full day, remove this entry instead`);
        return;
      }
      if (mode === "extra" && parsed <= defaultHours) {
        setError(`Extra hours must be more than usual ${defaultHours}h`);
        return;
      }
      resolvedHours = parsed;
    }

    if (hasCaseWork && mode === "leave") {
      setError("Case work scheduled — full leave not allowed");
      return;
    }

    setError(null);
    try {
      const availabilityType = mode === "leave" ? "leave" : "half_day";
      if (event) {
        await updateEvent({
          id: event.id,
          input: {
            type: availabilityType,
            startDate: date,
            endDate: date,
            reason,
            hours: resolvedHours,
          },
        }).unwrap();
      } else {
        await createEvent({
          type: availabilityType,
          userId: tech!.id,
          startDate: date,
          endDate: date,
          reason,
          hours: resolvedHours ?? undefined,
        }).unwrap();
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save");
    }
  };

  const offLabel = weekOff && labHoliday
    ? "Not working (week off & lab holiday)"
    : weekOff
      ? "Not working (week off)"
      : "Not working (lab holiday)";

  const title = isEdit
    ? mode === "work"
      ? `Edit extra work day — ${format(parseISO(date), "EEE d MMM yyyy")}`
      : mode === "extra"
        ? `Edit extra working hours — ${format(parseISO(date), "EEE d MMM yyyy")}`
      : mode === "custom"
        ? `Edit partial working hours — ${format(parseISO(date), "EEE d MMM yyyy")}`
        : mode === "off"
          ? "Remove availability"
          : `Edit leave — ${format(parseISO(date), "EEE d MMM yyyy")}`
    : `Set availability — ${date ? format(parseISO(date), "EEE d MMM yyyy") : ""}`;
  const removeLabel = "Remove";

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {hasCaseWork && (
            <Alert severity="warning" sx={{ py: 0.75 }}>
              Case work scheduled — full leave not allowed.
            </Alert>
          )}
          <Alert severity="info" icon={false} sx={{ py: 1 }}>
            <Typography variant="body2">
              {isNormallyOff ? (
                weekOff && labHoliday ? (
                  <>
                    <strong>{format(parseISO(date), "EEEE")}</strong> is a <strong>week off</strong> and a{" "}
                    <strong>lab holiday</strong>. Choose whether {tech?.name ?? "the technician"} works this day.
                  </>
                ) : weekOff ? (
                  <>
                    <strong>{format(parseISO(date), "EEEE")}</strong> is a <strong>week off</strong> in the schedule.
                    Choose <strong>Work this day</strong> if they will come in.
                  </>
                ) : (
                  <>
                    This is a <strong>lab holiday</strong>. Choose <strong>Work this day</strong> if{" "}
                    {tech?.name ?? "the technician"} will still work.
                  </>
                )
              ) : (
                <>
                  Regular <strong>{format(parseISO(date), "EEEE")}</strong> — usual{" "}
                  <strong>{defaultHours}h</strong> available. Mark leave, set partial hours (less than usual),
                  or extra hours (more than usual, up to {MAX_AVAILABILITY_HOURS_PER_DAY}h).
                </>
              )}
            </Typography>
          </Alert>
          <FormControl>
            <FormLabel sx={{ fontSize: "0.875rem", fontWeight: 600, mb: 0.5 }}>What happens this day?</FormLabel>
            <RadioGroup
              value={mode}
              onChange={(e) => handleModeChange(e.target.value as AvailabilityFormMode)}
            >
              {isNormallyOff ? (
                <>
                  <FormControlLabel
                    value="off"
                    control={<Radio size="small" />}
                    label={offLabel}
                    disabled={hasCaseWork}
                  />
                  <FormControlLabel value="work" control={<Radio size="small" />} label="Work this day" />
                </>
              ) : (
                <>
                  <FormControlLabel
                    value="leave"
                    control={<Radio size="small" />}
                    label="Full leave (off all day)"
                    disabled={hasCaseWork}
                  />
                  <FormControlLabel
                    value="custom"
                    control={<Radio size="small" />}
                    label={`Partial working hours (less than usual ${defaultHours}h)`}
                  />
                  <FormControlLabel
                    value="extra"
                    control={<Radio size="small" />}
                    label={`Extra working hours (more than usual ${defaultHours}h, up to ${MAX_AVAILABILITY_HOURS_PER_DAY}h)`}
                  />
                </>
              )}
            </RadioGroup>
          </FormControl>
          {(mode === "custom" || mode === "work" || mode === "extra") && (
            <TextField
              size="small"
              label="Available hours"
              type="number"
              value={dayHours}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "") {
                  setDayHours("");
                  return;
                }
                const parsed = Number(value);
                if (!Number.isFinite(parsed)) {
                  setDayHours(value);
                  return;
                }
                const cap =
                  mode === "custom"
                    ? maxPartialHours
                    : MAX_AVAILABILITY_HOURS_PER_DAY;
                if (parsed > cap) {
                  setDayHours(String(cap));
                  return;
                }
                setDayHours(value);
              }}
              slotProps={{
                input: {
                  inputProps: {
                    min: 0.5,
                    max: mode === "custom" ? maxPartialHours : MAX_AVAILABILITY_HOURS_PER_DAY,
                    step: 0.5,
                  },
                  endAdornment: <InputAdornment position="end">h</InputAdornment>,
                },
              }}
              helperText={
                mode === "work"
                  ? `Hours available on this extra work day (up to ${MAX_AVAILABILITY_HOURS_PER_DAY}h).`
                  : mode === "extra"
                    ? `More than usual ${defaultHours}h — maximum ${MAX_AVAILABILITY_HOURS_PER_DAY}h.`
                    : `Short day only — less than usual ${defaultHours}h (max ${maxPartialHours}h).`
              }
              fullWidth
            />
          )}
          {isEdit && mode === "custom" && Number(dayHours) >= defaultHours && (
            <Alert severity="warning" sx={{ py: 0.75 }}>
              {defaultHours}h is a full working day — remove this entry to use the regular schedule.
            </Alert>
          )}
          {mode !== "off" && (
            <TextField
              size="small"
              label="Note (optional)"
              placeholder={
                mode === "work"
                  ? "e.g. Working Sunday, holiday cover"
                  : mode === "extra"
                    ? "e.g. Overtime, staying late"
                  : mode === "custom"
                    ? "e.g. Leaving early, short day"
                    : "e.g. Annual leave, sick day"
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              fullWidth
              multiline
              minRows={2}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {isEdit ? (
          <Button
            variant="contained"
            color="error"
            onClick={() => void handleRemove()}
            disabled={isLoading}
            sx={{ mr: "auto" }}
          >
            {removeLabel}
          </Button>
        ) : null}
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={mode === "off" ? "error" : "primary"}
          onClick={() => void handleSave()}
          disabled={isLoading}
        >
          {mode === "off" ? "Remove" : isEdit ? "Save changes" : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function HolidayFormDialog({
  open,
  onClose,
  date,
  existingHolidays,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  existingHolidays: TechnicianAvailabilityEvent[];
  onSaved: () => void;
}) {
  const [startDate, setStartDate] = useState(date);
  const [endDate, setEndDate] = useState(date);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createEvent, { isLoading }] = useCreateAvailabilityMutation();

  const handleSave = async () => {
    const resolvedEnd = endDate || startDate;
    if (resolvedEnd < startDate) {
      setError("End date cannot be before the start date");
      return;
    }
    if (!reason.trim()) {
      setError("Holiday name is required (e.g. Christmas)");
      return;
    }
    if (labHolidayRangesOverlap(startDate, resolvedEnd, existingHolidays)) {
      setError("A lab holiday already exists on one or more dates in this range");
      return;
    }
    setError(null);
    try {
      await createEvent({
        type: "holiday",
        userId: null,
        startDate,
        endDate: resolvedEnd,
        reason: reason.trim(),
      }).unwrap();
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Add lab holiday</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Typography variant="body2" color="text.secondary">
            Applies to <strong>all technicians</strong>. Calendar will show <strong>Holiday</strong> on these days.
          </Typography>
          <TextField
            size="small"
            label="Holiday name"
            placeholder="e.g. Christmas, New Year"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
            required
          />
          <TextField
            size="small"
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
          <TextField
            size="small"
            label="End date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void handleSave()} disabled={isLoading}>
          Save holiday
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AvailabilityPage() {
  const { user } = useAuth();
  const { config } = useLabSettings();
  const { users } = useUsers();
  const { data: casesData } = useListCasesQuery({ page: 0, limit: 500 }, { skip: !user });
  const cases = casesData?.cases ?? [];
  const [viewDate, setViewDate] = useState(() => new Date(`${getTodayIso()}T12:00:00`));
  const [selectedTechId, setSelectedTechId] = useState("");
  const [tab, setTab] = useState(0);
  const [leaveDialog, setLeaveDialog] = useState<{
    date: string;
    event?: TechnicianAvailabilityEvent;
  } | null>(null);
  const [holidayDialogDate, setHolidayDialogDate] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const technicians = useMemo(
    () =>
      user?.lab
        ? users
            .filter((u) => u.lab === user.lab && u.role === "technician")
            .sort((a, b) => a.name.localeCompare(b.name))
        : [],
    [users, user],
  );

  const canManageAll = user?.role === "admin" || user?.role === "manager";
  const activeTechId = useMemo(() => {
    if (user?.role === "technician") return user.id;
    if (selectedTechId) return selectedTechId;
    return technicians[0]?.id ?? "";
  }, [user, selectedTechId, technicians]);

  const activeTech = technicians.find((t) => t.id === activeTechId) ?? null;
  const range = monthRange(viewDate);
  const labCases = useMemo(
    () => (user?.lab ? cases.filter((c) => c.lab === user.lab) : []),
    [cases, user?.lab],
  );

  const { data: events = [], isLoading, refetch } = useListAvailabilityQuery(range);
  const [deleteEvent, { isLoading: deleting }] = useDeleteAvailabilityMutation();

  const monthDays = useMemo(() => {
    const start = startOfMonth(viewDate);
    const end = endOfMonth(viewDate);
    return eachDayOfInterval({ start, end }).map((d) => format(d, "yyyy-MM-dd"));
  }, [viewDate]);

  const paddingBefore = getDay(startOfMonth(viewDate));
  const mondayOffset = paddingBefore === 0 ? 6 : paddingBefore - 1;

  const holidays = useMemo(() => labHolidayEvents(events), [events]);

  const deleteTarget = useMemo(
    () => (deleteId != null ? events.find((e) => e.id === deleteId) : undefined),
    [deleteId, events],
  );

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteEvent(deleteId).unwrap();
      setDeleteId(null);
    } catch {
      /* ignore */
    }
  };

  const leaveDialogBookedHours = useMemo(() => {
    if (!leaveDialog?.date || !activeTech) return 0;
    return bookedHoursForTechByAssignment(labCases, activeTech, leaveDialog.date, config);
  }, [leaveDialog?.date, activeTech, labCases, config]);

  const monthTitle = format(viewDate, "MMMM yyyy");
  const isCurrentMonth = monthTitle === format(new Date(), "MMMM yyyy");

  if (!user?.lab) return null;

  return (
    <>
      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}>
        <Tab label="Calendar" />
        {canManageAll && <Tab label="Lab Holidays" />}
      </Tabs>

      {tab === 0 && (
        <Card sx={{ overflow: "hidden" }}>
          <Box sx={{ px: 2.5, pt: 2 }}>
            <Box className="schedule-timeline-toolbar">
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ flexWrap: "wrap", gap: 1, minWidth: 0, alignItems: "center" }}
              >
                <Stack direction="row" spacing={0.5} className="schedule-timeline-nav">
                  <IconButton
                    size="small"
                    onClick={() => setViewDate((d) => addMonths(d, -1))}
                    aria-label="Previous month"
                    className="schedule-timeline-nav-btn"
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setViewDate(new Date(`${getTodayIso()}T12:00:00`))}
                    disabled={isCurrentMonth}
                    className="schedule-timeline-today-btn"
                  >
                    This Month
                  </Button>
                  <IconButton
                    size="small"
                    onClick={() => setViewDate((d) => addMonths(d, 1))}
                    aria-label="Next month"
                    className="schedule-timeline-nav-btn"
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>

                <Typography variant="subtitle1" className="schedule-timeline-title">
                  {monthTitle}
                </Typography>
              </Stack>

              <Box sx={{ flexShrink: 0, minWidth: { xs: "100%", sm: 200 } }}>
                {canManageAll ? (
                  <TextField
                    select
                    size="small"
                    label="Technician"
                    value={activeTechId}
                    onChange={(e) => setSelectedTechId(e.target.value)}
                    sx={{ ...pageFilterFieldSx, width: "100%" }}
                  >
                    {technicians.map((t) => (
                      <MenuItem key={t.id} value={t.id} sx={!t.active ? { color: "text.disabled" } : undefined}>
                        {t.name}
                        {!t.active ? " (Inactive)" : ""}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : (
                  activeTech && (
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                      {activeTech.name}
                    </Typography>
                  )
                )}
              </Box>
            </Box>

            {activeTech && (
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ mt: 1, mb: 0.5, flexWrap: "wrap", alignItems: "center" }}
              >
                <Typography variant="body2" color="text.secondary">
                  <Box component="span" sx={{ fontWeight: 700, color: "text.primary" }}>
                    {activeTech.hoursPerDay ?? config.hoursPerDay}h
                  </Box>{" "}
                  per day
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
                  ·
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <Box component="span" sx={{ fontWeight: 700, color: "text.primary" }}>
                    {formatWorkingDays(activeTech.workingDays)}
                  </Box>
                </Typography>
                {!activeTech.active && (
                  <Box
                    sx={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 0.5,
                      px: 1,
                      py: 0.35,
                      borderRadius: 1,
                      bgcolor: "warning.50",
                      border: 1,
                      borderColor: "warning.200",
                    }}
                  >
                    <InfoOutlinedIcon sx={{ fontSize: 14, color: "warning.dark" }} />
                    <Typography variant="caption" sx={{ color: "warning.dark", fontWeight: 600 }}>
                      Inactive — not included in workload
                    </Typography>
                  </Box>
                )}
              </Stack>
            )}
          </Box>

          <CalendarLegend />

          <CardContent sx={{ pt: 2 }}>
            {isLoading ? (
              <DataLoader centered />
            ) : !activeTech ? (
              <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                No technicians found.
              </Typography>
            ) : (
              <>
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, mb: 1 }}>
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                    <Typography
                      key={d}
                      variant="caption"
                      align="center"
                      sx={{ fontWeight: 700, color: "text.secondary", textTransform: "uppercase", letterSpacing: 0.4 }}
                    >
                      {d}
                    </Typography>
                  ))}
                </Box>
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.75 }}>
                  {Array.from({ length: mondayOffset }).map((_, i) => (
                    <Box key={`pad-${i}`} />
                  ))}
                  {monthDays.map((date) => {
                    const committedBooked = activeTech
                      ? bookedHoursForTechByAssignment(labCases, activeTech, date, config)
                      : 0;
                    return (
                    <DayCell
                      key={date}
                      date={date}
                      tech={activeTech}
                      config={config}
                      events={events}
                      committedBookedHours={committedBooked}
                      onClick={() => {
                        const status = getDayAvailabilityStatus(
                          activeTech,
                          date,
                          config,
                          events,
                          committedBooked,
                        );
                        const existing = findPersonalLeaveOnDate(events, activeTechId, date);
                        if (existing) {
                          setLeaveDialog({ date, event: existing });
                          return;
                        }
                        if (status === "holiday") {
                          setLeaveDialog({ date });
                          return;
                        }
                        if (status === "leave" || status === "partial" || status === "extra" || status === "working" || status === "off") {
                          setLeaveDialog({ date });
                        }
                      }}
                    />
                    );
                  })}
                </Box>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 1 && canManageAll && (
        <Card sx={{ overflow: "hidden" }}>
          <Box
            sx={{
              px: 2.5,
              py: 2,
              borderBottom: 1,
              borderColor: "divider",
              bgcolor: "grey.50",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Lab-wide holidays
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Applies to all technicians on the calendar.
              </Typography>
            </Box>
            <Button variant="contained" size="small" onClick={() => setHolidayDialogDate(getTodayIso())}>
              Add holiday
            </Button>
          </Box>
          <CardContent>
            {holidays.length === 0 ? (
              <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                No lab holidays configured.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {holidays.map((event) => (
                  <Box
                    key={event.id}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      p: 1.5,
                      borderRadius: 2,
                      border: 1,
                      borderColor: "divider",
                      bgcolor: "background.paper",
                      borderLeft: 4,
                      borderLeftColor: "#a5b4fc",
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>
                        {event.reason || "Holiday"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {event.startDate === event.endDate
                          ? format(parseISO(event.startDate), "EEE d MMM yyyy")
                          : `${format(parseISO(event.startDate), "d MMM")} → ${format(parseISO(event.endDate), "d MMM yyyy")}`}
                      </Typography>
                    </Box>
                    <IconButton size="small" color="error" onClick={() => setDeleteId(event.id)} aria-label="Delete holiday">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      )}

      <LeaveFormDialog
        key={leaveDialog ? `leave-${leaveDialog.date}-${leaveDialog.event?.id ?? "new"}` : "leave-dialog"}
        open={!!leaveDialog}
        onClose={() => setLeaveDialog(null)}
        tech={activeTech}
        date={leaveDialog?.date ?? getTodayIso()}
        event={leaveDialog?.event}
        config={config}
        events={events}
        committedBookedHours={leaveDialogBookedHours}
        onSaved={() => {
          void refetch();
          setSuccessMessage("Availability updated successfully.");
        }}
      />

      <HolidayFormDialog
        key={holidayDialogDate ? `holiday-${holidayDialogDate}` : "holiday-dialog"}
        open={!!holidayDialogDate}
        onClose={() => setHolidayDialogDate(null)}
        date={holidayDialogDate ?? getTodayIso()}
        existingHolidays={holidays}
        onSaved={() => {
          void refetch();
          setSuccessMessage("Availability updated successfully.");
        }}
      />

      <ConfirmDialog
        open={deleteId != null}
        title={deleteTarget?.type === "holiday" ? "Remove holiday?" : "Remove entry?"}
        message={
          deleteTarget?.type === "holiday"
            ? "Remove this lab holiday from the calendar?"
            : deleteTarget?.type === "half_day"
              ? "Remove this partial or extra hours entry from the calendar?"
              : "Remove this leave entry from the calendar?"
        }
        confirmLabel="Remove"
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteId(null)}
        loading={deleting}
      />
    </>
  );
}
