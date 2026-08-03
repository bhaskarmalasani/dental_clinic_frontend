"use client";

import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Chip from "@mui/material/Chip";
import type { SxProps, Theme } from "@mui/material/styles";
import { ALL_FILTER_LABELS } from "@/config/filterLabels";
import { getCaseStatusLabel, PRIORITY_COLORS, PRIORITY_LABELS, STATUS_COLORS, STATUS_LABELS, WORKFLOW_STAGES } from "@/config/constants";
import { pageFilterFieldSx } from "@/components/layout/PageFilterBar";

function Badge({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  return <Chip label={children} size="small" sx={{ fontWeight: 500, fontSize: "0.75rem", ...sx }} />;
}
import type { CaseStatus, Priority } from "@/types";

type CaseStatusValue = CaseStatus | "" | "all";

const ALL_LABELS: Record<"all" | "", string> = {
  all: "All",
  "": ALL_FILTER_LABELS.statuses,
};

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  return <Badge sx={STATUS_COLORS[status]}>{getCaseStatusLabel(status)}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge sx={PRIORITY_COLORS[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function CaseStatusSelect({
  label = "Status",
  labelId = "case-status-select",
  value,
  onChange,
  includeAll,
  size = "small",
  minWidth = 176,
  labelPlacement = "outlined",
  sx,
  disabled,
}: {
  label?: string;
  labelId?: string;
  value: CaseStatusValue;
  onChange: (value: CaseStatusValue) => void;
  includeAll?: "all" | "statuses";
  size?: "small" | "medium";
  minWidth?: number;
  labelPlacement?: "outlined" | "above";
  sx?: SxProps<Theme>;
  disabled?: boolean;
}) {
  const renderLabel = (selected: CaseStatusValue) => {
    if (selected === "all") return ALL_LABELS.all;
    if (selected === "") return ALL_LABELS[""];
    return getCaseStatusLabel(selected);
  };

  const select = (
    <Select
      labelId={labelId}
      id={labelId}
      label={labelPlacement === "outlined" ? label : undefined}
      value={value}
      displayEmpty
      onChange={(e: SelectChangeEvent) => onChange(e.target.value as CaseStatusValue)}
      renderValue={(selected) => renderLabel(selected as CaseStatusValue)}
    >
      {includeAll === "all" && <MenuItem value="all">{ALL_LABELS.all}</MenuItem>}
      {includeAll === "statuses" && <MenuItem value="">{ALL_LABELS[""]}</MenuItem>}
      {WORKFLOW_STAGES.map((status) => (
        <MenuItem key={status} value={status}>
          {STATUS_LABELS[status]}
        </MenuItem>
      ))}
    </Select>
  );

  if (labelPlacement === "above") {
    return (
      <FormControl size={size} sx={{ width: "100%", minWidth: 0, ...pageFilterFieldSx, ...sx }} disabled={disabled}>
        <Select
          labelId={labelId}
          id={labelId}
          value={value}
          displayEmpty
          onChange={(e: SelectChangeEvent) => onChange(e.target.value as CaseStatusValue)}
          renderValue={(selected) => renderLabel(selected as CaseStatusValue)}
          inputProps={{ "aria-label": label }}
        >
          {includeAll === "all" && <MenuItem value="all">{ALL_LABELS.all}</MenuItem>}
          {includeAll === "statuses" && <MenuItem value="">{ALL_LABELS[""]}</MenuItem>}
          {WORKFLOW_STAGES.map((status) => (
            <MenuItem key={status} value={status}>
              {STATUS_LABELS[status]}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  }

  return (
    <FormControl size={size} sx={{ width: "100%", minWidth, ...sx }} disabled={disabled}>
      <InputLabel id={labelId} shrink>
        {label}
      </InputLabel>
      {select}
    </FormControl>
  );
}
