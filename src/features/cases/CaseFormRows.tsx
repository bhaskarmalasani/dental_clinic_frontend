"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { WeekdayDateField } from "@/components/ui/WeekdayDateField";
import { SHADE_OPTION_GROUPS } from "@/config/case-entry-options";
import type { Product } from "@/config/products";
import {
  createComponentRow,
  createJobRow,
  type CaseComponentRow,
  type CaseJobRow,
} from "@/lib/cases";

const MAIN_GRID = {
  display: "grid",
  gridTemplateColumns: {
    xs: "1fr",
    sm: "56px minmax(72px, 0.8fr) minmax(56px, 0.55fr) minmax(0, 2.2fr) minmax(104px, 1.15fr) minmax(76px, 0.9fr) 76px",
  },
  gap: { xs: 1.5, sm: 1.5 },
  alignItems: "center",
};

const compactFieldSx = {
  "& .MuiInputBase-root": { height: 40 },
  "& .MuiInputBase-input": { py: 1 },
};

function MobileFieldCaption({
  children,
  required = false,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{ fontWeight: 600, display: { sm: "none" }, mb: 0.5 }}
    >
      {children}
      {required && (
        <Typography component="span" color="error.main">
          {" *"}
        </Typography>
      )}
    </Typography>
  );
}

function EmptySelectValue({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="body2" color="text.secondary" noWrap>
      {children}
    </Typography>
  );
}

function ColHeader({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: "block", lineHeight: 1.2 }}>
      {children}
    </Typography>
  );
}

export function CaseJobRows({
  rows,
  onChange,
  showChart = true,
  products = [],
  productsLoading = false,
  requireTeethQty = false,
  showErrors = false,
}: {
  rows: CaseJobRow[];
  onChange: (rows: CaseJobRow[]) => void;
  showChart?: boolean;
  products?: Product[];
  productsLoading?: boolean;
  /** When true, teeth and qty are required for rows with a product (create case). */
  requireTeethQty?: boolean;
  showErrors?: boolean;
}) {
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const updateRow = (id: string, patch: Partial<CaseJobRow>) => {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => onChange([...rows, createJobRow()]);

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    onChange(rows.filter((row) => row.id !== id));
  };

  const pendingJobRow = useMemo(
    () => (pendingRemoveId ? rows.find((r) => r.id === pendingRemoveId) ?? null : null),
    [pendingRemoveId, rows],
  );

  const jobRemoveMessage = useMemo(() => {
    if (!pendingJobRow) return "Are you sure you want to remove this job?";
    const product = products.find((p) => p.id === pendingJobRow.productId);
    const teeth = pendingJobRow.teeth.trim();
    if (teeth && product?.name) {
      return `Are you sure you want to remove ${product.name} for tooth ${teeth}?`;
    }
    if (product?.name) return `Are you sure you want to remove ${product.name}?`;
    if (teeth) return `Are you sure you want to remove the job for tooth ${teeth}?`;
    return "Are you sure you want to remove this job?";
  }, [pendingJobRow, products]);

  return (
    <>
    <Box
      sx={{
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
        bgcolor: "#fff",
        overflow: "hidden",
      }}
    >
      {showChart && (
        <Box sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: "#f8fafc", borderBottom: 1, borderColor: "divider" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/dentalimage.jpg"
            alt="Dental tooth numbering chart"
            style={{
              width: "100%",
              maxWidth: 520,
              height: "auto",
              display: "block",
              margin: "0 auto",
              objectFit: "contain",
              maxHeight: 200,
            }}
          />
        </Box>
      )}

      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Box
          sx={{
            ...MAIN_GRID,
            display: { xs: "none", sm: "grid" },
            pb: 1,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <ColHeader>S.No</ColHeader>
          <ColHeader>
            Teeth
            {requireTeethQty && (
              <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
                *
              </Typography>
            )}
          </ColHeader>
          <ColHeader>
            Qty
            {requireTeethQty && (
              <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
                *
              </Typography>
            )}
          </ColHeader>
          <ColHeader>
            Job type
            <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
              *
            </Typography>
          </ColHeader>
          <ColHeader>Shade</ColHeader>
          <ColHeader>Stump</ColHeader>
          <Box />
        </Box>

        <Stack divider={<Box sx={{ borderBottom: 1, borderColor: "divider", my: { xs: 0, sm: 1.5 } }} />}>
          {rows.map((row, index) => {
            const rowActive = !!row.productId;
            const teethError = showErrors && rowActive && !row.teeth.trim();
            const qtyError = showErrors && rowActive && (row.units ?? 0) < 1;

            return (
            <Box
              key={row.id}
              sx={{
                py: { xs: 1.5, sm: 1.5 },
                px: { xs: 1.5, sm: 0 },
                borderRadius: { xs: 1.5, sm: 0 },
                border: { xs: 1, sm: 0 },
                borderColor: { xs: "divider", sm: "transparent" },
                bgcolor: { xs: "grey.50", sm: "transparent" },
                "&:hover": { bgcolor: "grey.50" },
              }}
            >
              <Box sx={MAIN_GRID}>
                <Box
                  sx={{
                    width: { sm: 40 },
                    height: { sm: 40 },
                    mx: { sm: "auto" },
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 1.5,
                    bgcolor: "grey.100",
                    border: 1,
                    borderColor: "divider",
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "text.primary", lineHeight: 1 }}>
                    {index + 1}
                  </Typography>
                </Box>

                <Box>
                  <MobileFieldCaption required={requireTeethQty && rowActive}>Teeth</MobileFieldCaption>
                  <TextField
                    fullWidth
                    size="small"
                    hiddenLabel
                    required={requireTeethQty && rowActive}
                    placeholder="14"
                    value={row.teeth}
                    onChange={(e) => updateRow(row.id, { teeth: e.target.value })}
                    error={teethError}
                    helperText={teethError ? "Required" : undefined}
                    sx={compactFieldSx}
                    slotProps={{
                      htmlInput: { "aria-label": "Teeth", sx: { textAlign: { sm: "center" } } },
                    }}
                  />
                </Box>

                <Box>
                  <MobileFieldCaption required={requireTeethQty && rowActive}>Qty</MobileFieldCaption>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    hiddenLabel
                    required={requireTeethQty && rowActive}
                    placeholder="1"
                    value={row.units > 0 ? row.units : ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (!raw.trim()) {
                        updateRow(row.id, { units: 0 });
                        return;
                      }
                      const parsed = parseInt(raw, 10);
                      updateRow(row.id, { units: Number.isNaN(parsed) || parsed < 1 ? 0 : parsed });
                    }}
                    error={qtyError}
                    helperText={qtyError ? "Minimum 1" : undefined}
                    sx={compactFieldSx}
                    slotProps={{
                      htmlInput: { "aria-label": "Qty", min: 1, step: 1, sx: { textAlign: { sm: "center" } } },
                    }}
                  />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <MobileFieldCaption required>Job type</MobileFieldCaption>
                  <TextField
                    size="small"
                    select
                    required
                    hiddenLabel
                    fullWidth
                    value={row.productId}
                    onChange={(e) => updateRow(row.id, { productId: e.target.value })}
                    disabled={productsLoading || products.length === 0}
                    sx={{ ...compactFieldSx, minWidth: 0, "& .MuiSelect-select": { overflow: "hidden", textOverflow: "ellipsis" } }}
                    slotProps={{
                      input: { "aria-label": "Job type" },
                      select: {
                        displayEmpty: true,
                        renderValue: (selected) => {
                          const value = selected as string;
                          if (productsLoading) {
                            return <EmptySelectValue>Loading products...</EmptySelectValue>;
                          }
                          if (!value) return <EmptySelectValue>Select Job Type</EmptySelectValue>;
                          return products.find((p) => p.id === value)?.name ?? value;
                        },
                      },
                    }}
                  >
                    <MenuItem value="" disabled sx={{ display: "none" }} />
                    {products.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>

                <TextField
                  fullWidth
                  size="small"
                  select
                  value={row.shade}
                  onChange={(e) => updateRow(row.id, { shade: e.target.value })}
                  sx={{
                    ...compactFieldSx,
                    minWidth: 0,
                    "& .MuiSelect-select": {
                      textAlign: { sm: "center" },
                      pr: { sm: "28px !important" },
                      pl: { sm: 1 },
                    },
                  }}
                  slotProps={{
                    select: {
                      displayEmpty: true,
                      renderValue: (selected) => {
                        const value = selected as string;
                        if (!value) return <EmptySelectValue>Shade</EmptySelectValue>;
                        return value;
                      },
                    },
                  }}
                >
                  <MenuItem value="" disabled sx={{ display: "none" }} />
                  {SHADE_OPTION_GROUPS.map((group, groupIndex) =>
                    group.map((shade, shadeIndex) => (
                      <MenuItem
                        key={shade}
                        value={shade}
                        sx={groupIndex > 0 && shadeIndex === 0 ? { mt: 1 } : undefined}
                      >
                        {shade}
                      </MenuItem>
                    )),
                  )}
                </TextField>

                <TextField
                  fullWidth
                  size="small"
                  placeholder="ND2"
                  value={row.stumpShade}
                  onChange={(e) => updateRow(row.id, { stumpShade: e.target.value })}
                  sx={compactFieldSx}
                  slotProps={{ htmlInput: { sx: { textAlign: { sm: "center" } } } }}
                />

                <Stack direction="row" spacing={0.25} sx={{ justifyContent: { xs: "flex-end", sm: "center" } }}>
                  <Tooltip title="Remove Row">
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={rows.length === 1}
                        onClick={() => setPendingRemoveId(row.id)}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </span>
                  </Tooltip>
                  {index === rows.length - 1 && (
                    <Tooltip title="Add Row">
                      <IconButton size="small" color="primary" onClick={addRow}>
                        <Plus size={18} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Box>

              <TextField
                fullWidth
                multiline
                minRows={2}
                maxRows={3}
                size="small"
                label="Note"
                placeholder="Optional Notes"
                value={row.notes}
                onChange={(e) => updateRow(row.id, { notes: e.target.value })}
                sx={{ mt: 1.5 }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>
            );
          })}
        </Stack>
      </Box>
    </Box>
    <ConfirmDialog
      open={!!pendingRemoveId}
      onClose={() => setPendingRemoveId(null)}
      onConfirm={() => {
        if (pendingRemoveId) removeRow(pendingRemoveId);
        setPendingRemoveId(null);
      }}
      title="Remove Job?"
      message={jobRemoveMessage}
      confirmLabel="Remove"
      confirmingLabel="Removing…"
    />
    </>
  );
}

const COMPONENT_GRID = {
  display: "grid",
  gridTemplateColumns: {
    xs: "1fr",
    sm: "48px minmax(0, 2fr) minmax(140px, 1fr) 72px",
  },
  gap: { xs: 1.25, sm: 1.5 },
  alignItems: "center",
};

export function CaseComponentRows({
  rows,
  onChange,
}: {
  rows: CaseComponentRow[];
  onChange: (rows: CaseComponentRow[]) => void;
}) {
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const updateRow = (id: string, patch: Partial<CaseComponentRow>) => {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => onChange([...rows, createComponentRow()]);

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    onChange(rows.filter((row) => row.id !== id));
  };

  const pendingComponentRow = useMemo(
    () => (pendingRemoveId ? rows.find((r) => r.id === pendingRemoveId) ?? null : null),
    [pendingRemoveId, rows],
  );

  const componentRemoveMessage = useMemo(() => {
    if (!pendingComponentRow) return "Are you sure you want to remove this item?";
    const name = pendingComponentRow.name.trim();
    if (name) return `Are you sure you want to remove ${name}?`;
    return "Are you sure you want to remove this item?";
  }, [pendingComponentRow]);

  return (
    <>
    <Box
      sx={{
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
        bgcolor: "#f8fafc",
        overflow: "hidden",
      }}
    >
      <Box sx={{ px: { xs: 1.5, sm: 2 }, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: "#fff" }}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
          Component items
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Add each component and its order ETA.
        </Typography>
      </Box>

      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Box
          sx={{
            ...COMPONENT_GRID,
            display: { xs: "none", sm: "grid" },
            pb: 1,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <ColHeader>S.No</ColHeader>
          <ColHeader>
            Component item
            <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
              *
            </Typography>
          </ColHeader>
          <ColHeader>
            Components ETA
            <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
              *
            </Typography>
          </ColHeader>
          <Box />
        </Box>

        <Stack divider={<Box sx={{ borderBottom: 1, borderColor: "divider", my: { xs: 0, sm: 1.25 } }} />}>
          {rows.map((row, index) => (
            <Box
              key={row.id}
              sx={{
                py: { xs: 1.25, sm: 1.25 },
                px: { xs: 1.25, sm: 0 },
                borderRadius: { xs: 1.5, sm: 0 },
                border: { xs: 1, sm: 0 },
                borderColor: { xs: "divider", sm: "transparent" },
                bgcolor: { xs: "#fff", sm: "transparent" },
              }}
            >
              <Box sx={COMPONENT_GRID}>
                <Box
                  sx={{
                    width: { sm: 36 },
                    height: { sm: 36 },
                    mx: { sm: "auto" },
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 1,
                    bgcolor: "grey.100",
                    border: 1,
                    borderColor: "divider",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1 }}>
                    {index + 1}
                  </Typography>
                </Box>

                <Box>
                  <MobileFieldCaption required>Component item</MobileFieldCaption>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    hiddenLabel
                    placeholder="e.g. Ti-base abutment"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    sx={compactFieldSx}
                    slotProps={{ htmlInput: { "aria-label": "Component item" } }}
                  />
                </Box>

                <Box>
                  <MobileFieldCaption required>Order ETA</MobileFieldCaption>
                  <WeekdayDateField
                    fullWidth
                    size="small"
                    required
                    hiddenLabel
                    label="Order ETA"
                    value={row.orderEta}
                    onChange={(e) => updateRow(row.id, { orderEta: e.target.value })}
                    sx={compactFieldSx}
                  />
                </Box>

                <Stack direction="row" spacing={0.25} sx={{ justifyContent: { xs: "flex-end", sm: "center" } }}>
                  <Tooltip title="Remove Component">
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={rows.length === 1}
                        onClick={() => setPendingRemoveId(row.id)}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </span>
                  </Tooltip>
                  {index === rows.length - 1 && (
                    <Tooltip title="Add Component">
                      <IconButton size="small" color="primary" onClick={addRow}>
                        <Plus size={18} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Box>
            </Box>
          ))}
        </Stack>
      </Box>
    </Box>
    <ConfirmDialog
      open={!!pendingRemoveId}
      onClose={() => setPendingRemoveId(null)}
      onConfirm={() => {
        if (pendingRemoveId) removeRow(pendingRemoveId);
        setPendingRemoveId(null);
      }}
      title="Remove Item?"
      message={componentRemoveMessage}
      confirmLabel="Remove"
      confirmingLabel="Removing…"
    />
    </>
  );
}
