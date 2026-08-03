"use client";

import { useMemo, type ChangeEvent } from "react";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import type { SxProps, Theme } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

function parseIsoDate(value?: string | null): Date | null {
  if (!value?.trim()) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoDateString(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type WeekdayDateFieldProps = {
  value?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  label?: string;
  helperText?: TextFieldProps["helperText"];
  error?: boolean;
  required?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: TextFieldProps["size"];
  slotProps?: TextFieldProps["slotProps"];
  id?: string;
  name?: string;
  sx?: SxProps<Theme>;
  /** Hide the floating label (use with a separate caption or column header). */
  hiddenLabel?: boolean;
};

/** Date picker for production schedule dates (any day — technician availability is checked separately). */
export function WeekdayDateField({
  value,
  onChange,
  label,
  helperText,
  error,
  required,
  disabled,
  fullWidth,
  size = "small",
  slotProps,
  id,
  name,
  sx,
  hiddenLabel,
}: WeekdayDateFieldProps) {
  const minDate = useMemo(() => {
    const min = slotProps?.htmlInput && "min" in slotProps.htmlInput ? slotProps.htmlInput.min : undefined;
    return typeof min === "string" ? parseIsoDate(min) : null;
  }, [slotProps?.htmlInput]);

  const maxDate = useMemo(() => {
    const max = slotProps?.htmlInput && "max" in slotProps.htmlInput ? slotProps.htmlInput.max : undefined;
    return typeof max === "string" ? parseIsoDate(max) : null;
  }, [slotProps?.htmlInput]);

  const pickerValue = parseIsoDate(value);

  return (
    <DatePicker
      label={hiddenLabel ? undefined : label}
      value={pickerValue}
      disabled={disabled}
      minDate={minDate ?? undefined}
      maxDate={maxDate ?? undefined}
      onChange={(next) => {
        const iso = toIsoDateString(next);
        onChange?.({
          target: { value: iso },
        } as ChangeEvent<HTMLInputElement>);
      }}
      slotProps={{
        textField: {
          id,
          name,
          fullWidth,
          size,
          required,
          error,
          helperText,
          sx,
          hiddenLabel,
          "aria-label": hiddenLabel ? label : undefined,
          slotProps: { inputLabel: { shrink: true } },
        },
      }}
    />
  );
}

/** Compact date field for filter bars (no floating label). */
export function WeekdayFilterDateField({
  label,
  value,
  onChange,
  sx,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  sx?: TextFieldProps["sx"];
}) {
  const inputId = `${label.replace(/\s+/g, "-").toLowerCase()}-date`;

  return (
    <DatePicker
      value={parseIsoDate(value)}
      onChange={(next) => onChange(toIsoDateString(next))}
      slotProps={{
        textField: {
          id: inputId,
          size: "small",
          hiddenLabel: true,
          fullWidth: true,
          sx,
          slotProps: {
            input: { "aria-label": label },
          },
        },
      }}
    />
  );
}
