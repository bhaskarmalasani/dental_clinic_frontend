"use client";

import { Children, Fragment, isValidElement, useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import SearchIcon from "@mui/icons-material/Search";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import { Card, CardContent } from "@/components/ui/Card";
import { WeekdayFilterDateField } from "@/components/ui/WeekdayDateField";

export const pageFilterFieldSx = {
  bgcolor: "background.paper",
  "& .MuiOutlinedInput-root": { height: 36 },
  "& .MuiSelect-select": { py: 0.75, fontSize: "0.875rem" },
  "& .MuiInputBase-input": { fontSize: "0.875rem", py: 0.75 },
} as const;

const fieldGap = 1;
const compactFieldGap = 0.75;

const fieldSx = pageFilterFieldSx;

export const pageFilterCompactFieldSx = {
  ...pageFilterFieldSx,
  "& .MuiOutlinedInput-root": { height: 36 },
  "& .MuiSelect-select": { py: 0.75, fontSize: "0.8125rem" },
  "& .MuiInputBase-input": { fontSize: "0.8125rem", py: 0.75 },
} as const;

const searchWidthSx = {
  width: { xs: "100%", sm: 240 },
  flexShrink: 0,
} as const;

const filterWidthSx = {
  width: { xs: "100%", sm: 160 },
  flexShrink: 0,
} as const;

function collectChildren(children: ReactNode): ReactNode[] {
  const items: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (child == null || child === false) return;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      items.push(...collectChildren(child.props.children));
      return;
    }
    items.push(child);
  });
  return items;
}

export function PageFilterSearch({
  label = "Search",
  placeholder,
  value,
  onChange,
  sx,
}: {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  sx?: SxProps<Theme>;
}) {
  const inputId = "page-filter-search";
  return (
    <TextField
      id={inputId}
      size="small"
      hiddenLabel
      placeholder={placeholder ?? label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth
      sx={{ ...fieldSx, width: "100%", ...sx }}
      slotProps={{
        input: {
          "aria-label": label,
          endAdornment: (
            <InputAdornment position="end">
              <SearchIcon sx={{ fontSize: 18, color: "text.disabled" }} />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function PageFilterSelect<T extends string>({
  label,
  labelId,
  value,
  onChange,
  children,
  sx,
}: {
  label: string;
  labelId: string;
  value: T | "";
  onChange: (value: T | "") => void;
  children: ReactNode;
  minWidth?: number;
  sx?: SxProps<Theme>;
}) {
  return (
    <FormControl size="small" sx={{ width: "100%", minWidth: 0, ...fieldSx, ...sx }}>
      <Select
        id={labelId}
        labelId={labelId}
        value={value}
        displayEmpty
        onChange={(e: SelectChangeEvent) => onChange(e.target.value as T | "")}
        inputProps={{ "aria-label": label }}
      >
        {children}
      </Select>
    </FormControl>
  );
}

export function PageFilterDate({
  label,
  value,
  onChange,
  sx,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  sx?: SxProps<Theme>;
}) {
  return (
    <WeekdayFilterDateField
      label={label}
      value={value}
      onChange={onChange}
      sx={{ width: "100%", minWidth: 0, ...fieldSx, ...sx }}
    />
  );
}

function isPageFilterSearch(child: ReactNode): child is ReactElement {
  return isValidElement(child) && child.type === PageFilterSearch;
}

function partitionChildren(children: ReactNode) {
  const search: ReactNode[] = [];
  const primary: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (isPageFilterSearch(child)) search.push(child);
    else primary.push(child);
  });

  return { search, primary };
}

function FilterRow({
  leading,
  search,
  primary,
  trailing,
  compact = false,
}: {
  leading?: ReactNode;
  search: ReactNode[];
  primary: ReactNode[];
  trailing?: ReactNode;
  compact?: boolean;
}) {
  const gap = compact ? compactFieldGap : fieldGap;
  const controlHeight = compact ? 34 : 36;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        flexWrap: "wrap",
        alignItems: { xs: "stretch", sm: "center" },
        gap,
        width: "100%",
      }}
    >
      {leading ? (
        <Box
          sx={{
            flexShrink: 0,
            display: { xs: "none", sm: "flex" },
            alignItems: "center",
            gap: 0.75,
            height: controlHeight,
          }}
        >
          {leading}
        </Box>
      ) : null}
      {search.map((child, index) => (
        <Box key={`search-${index}`} sx={searchWidthSx}>
          {child}
        </Box>
      ))}
      {primary.map((child, index) => (
        <Box key={`filter-${index}`} sx={filterWidthSx}>
          {child}
        </Box>
      ))}
      {trailing ? (
        <Box
          sx={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            width: { xs: "100%", sm: "auto" },
          }}
        >
          {trailing}
        </Box>
      ) : null}
    </Box>
  );
}

export function PageFilterBar({
  children,
  advanced,
  advancedActive = false,
  advancedActiveCount = 0,
  onClear,
  canClear,
  embedded = false,
  compact = false,
}: {
  children: ReactNode;
  advanced?: ReactNode;
  advancedActive?: boolean;
  advancedActiveCount?: number;
  onClear?: () => void;
  canClear?: boolean;
  embedded?: boolean;
  compact?: boolean;
}) {
  const [advancedOpen, setAdvancedOpen] = useState(advancedActive);
  const { search, primary } = useMemo(() => partitionChildren(children), [children]);
  const advancedItems = useMemo(() => (advanced ? collectChildren(advanced) : []), [advanced]);

  useEffect(() => {
    if (advancedActive) setAdvancedOpen(true);
  }, [advancedActive]);

  const handleClear = () => {
    setAdvancedOpen(false);
    onClear?.();
  };

  const gap = compact ? compactFieldGap : fieldGap;
  const controlHeight = compact ? 34 : 36;
  const contentPadding = compact ? { xs: 1, sm: 1.25 } : { xs: 1.25, sm: 1.5 };

  const clearButton = onClear && canClear ? (
    <Button
      variant="contained"
      size="small"
      onClick={handleClear}
      disableElevation
      sx={{
        flexShrink: 0,
        minWidth: "auto",
        height: controlHeight,
        px: compact ? 1.25 : 1.5,
        whiteSpace: "nowrap",
        fontSize: compact ? "0.75rem" : "0.8125rem",
        fontWeight: 600,
        textTransform: "none",
        bgcolor: "#dc2626",
        color: "#fff",
        boxShadow: "none",
        "&:hover": { bgcolor: "#b91c1c", boxShadow: "none" },
      }}
    >
      Clear Filters
    </Button>
  ) : null;

  const advancedToggle = advanced ? (
    <Badge
      badgeContent={advancedActiveCount > 0 ? advancedActiveCount : undefined}
      color="primary"
      sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", height: 18, minWidth: 18 } }}
    >
      <Button
        variant="contained"
        size="small"
        onClick={() => setAdvancedOpen((open) => !open)}
        endIcon={advancedOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        disableElevation
        sx={{
          height: controlHeight,
          px: compact ? 1.25 : 1.5,
          whiteSpace: "nowrap",
          fontSize: compact ? "0.75rem" : "0.8125rem",
          fontWeight: advancedActive || advancedOpen ? 600 : 500,
          textTransform: "none",
          boxShadow: "none",
          bgcolor: advancedActive || advancedOpen ? "primary.main" : "rgba(13, 148, 136, 0.12)",
          color: advancedActive || advancedOpen ? "#fff" : "primary.main",
          "&:hover": {
            bgcolor: advancedActive || advancedOpen ? "primary.dark" : "rgba(13, 148, 136, 0.2)",
            boxShadow: "none",
          },
          "& .MuiButton-endIcon": { ml: 0.5 },
        }}
      >
        Advanced Filters
      </Button>
    </Badge>
  ) : null;

  const rowActions =
    clearButton || advancedToggle ? (
      <>
        {clearButton}
        {advancedToggle}
      </>
    ) : null;

  const filtersLeading = (
    <>
      <FilterListOutlinedIcon sx={{ fontSize: 18, color: "primary.main" }} />
      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary", whiteSpace: "nowrap" }}>
        Filters
      </Typography>
    </>
  );

  const inner = (
    <Stack spacing={compact ? 0.75 : 1.25}>
      <Box sx={{ display: { xs: "flex", sm: "none" }, alignItems: "center", gap: 0.75 }}>
        {filtersLeading}
      </Box>
      <FilterRow
        leading={filtersLeading}
        search={search}
        primary={primary}
        trailing={rowActions}
        compact={compact}
      />
      {advancedOpen && advancedItems.length > 0 ? (
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            flexWrap: "nowrap",
            alignItems: "center",
            gap,
            p: compact ? 1 : 1.25,
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.paper",
            overflowX: "auto",
            scrollbarWidth: "thin",
          }}
        >
          {advancedItems.map((child, index) => (
            <Box
              key={`advanced-${index}`}
              sx={{ width: { xs: 140, sm: 160 }, flexShrink: 0, minWidth: 140 }}
            >
              {child}
            </Box>
          ))}
        </Box>
      ) : null}
    </Stack>
  );

  if (embedded) {
    return (
      <Box
        sx={{
          px: contentPadding,
          py: contentPadding,
          mb: 1.5,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {inner}
      </Box>
    );
  }

  return (
    <Card
      sx={{
        mb: compact ? 1.5 : 2,
        border: 1,
        borderColor: "divider",
        boxShadow: "none",
        bgcolor: "grey.50",
      }}
    >
      <CardContent
        sx={{
          p: contentPadding,
          "&:last-child": { pb: contentPadding },
        }}
      >
        {inner}
      </CardContent>
    </Card>
  );
}
