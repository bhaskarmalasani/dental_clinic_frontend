"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import { DragScrollTableContainer } from "@/components/ui/DragScrollTableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ALL_FILTER_LABELS } from "@/config/filterLabels";
import { PageFilterBar, PageFilterSearch, PageFilterSelect } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  SidePanel,
  SidePanelActions,
  SidePanelContent,
  SidePanelFooterButton,
  SidePanelTitle,
} from "@/components/ui/SidePanel";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { getSerialNumber, SNO_LABEL, snoCellSx, snoHeadCellSx, tableHeadCellSx } from "@/components/ui/tableStyles";
import { CategoryOption } from "@/features/products/CategoryOption";
import { PRODUCT_STEP_COLUMNS, PRODUCT_STEP_DAY_COLUMNS, type Product, type ProductCategoryItem, type ProductHours, type ProductStepDays } from "@/config/products";
import { DEFAULT_SCHEDULE_COLOR, getProductScheduleHex, normalizeScheduleColor } from "@/lib/products/scheduleColor";
import { formatCurrency, sanitizeDecimalInput } from "@/lib/utils";
import { ApiError, useCategories, useProducts } from "@/store";

type FormState = {
  name: string;
  category: string;
  price: string;
  scheduleColor: string;
} & Record<keyof ProductHours, string> & Record<keyof ProductStepDays, string>;

const emptyStepHours = (): Record<keyof ProductHours, string> => ({
  modelHours: "",
  designHours: "",
  manufacturingHours: "",
  ceramicHours: "",
  qualityCheckHours: "",
});

const emptyStepDays = (): Record<keyof ProductStepDays, string> => ({
  modelToDesignDays: "",
  designToManufacturingDays: "",
  manufacturingToCeramicDays: "",
  ceramicToQcDays: "",
  qcToDeliveryDays: "",
});

const emptyForm: FormState = {
  name: "",
  category: "",
  price: "",
  scheduleColor: DEFAULT_SCHEDULE_COLOR,
  ...emptyStepHours(),
  ...emptyStepDays(),
};

function productToForm(p: Product): FormState {
  return {
    name: p.name,
    category: p.category,
    price: String(p.price),
    scheduleColor: normalizeScheduleColor(p.scheduleColor ?? DEFAULT_SCHEDULE_COLOR),
    modelHours: String(p.modelHours),
    designHours: String(p.designHours),
    manufacturingHours: String(p.manufacturingHours),
    ceramicHours: String(p.ceramicHours),
    qualityCheckHours: String(p.qualityCheckHours),
    modelToDesignDays: String(p.modelToDesignDays),
    designToManufacturingDays: String(p.designToManufacturingDays),
    manufacturingToCeramicDays: String(p.manufacturingToCeramicDays),
    ceramicToQcDays: String(p.ceramicToQcDays),
    qcToDeliveryDays: String(p.qcToDeliveryDays),
  };
}

function getAddProductFieldErrors(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};

  if (!form.name.trim()) errors.name = "Product name is required";
  if (!form.category) errors.category = "Category is required";

  const validateNumber = (key: keyof FormState, label: string) => {
    const value = form[key].trim();
    if (!value) {
      errors[key] = `${label} is required`;
      return;
    }
    const parsed = Number(value);
    if (Number.isNaN(parsed) || parsed < 0) {
      errors[key] = "Enter a valid number";
    }
  };

  validateNumber("price", "Price");
  for (const { key, label } of PRODUCT_STEP_COLUMNS) {
    validateNumber(key, label);
  }
  for (const { key, label } of PRODUCT_STEP_DAY_COLUMNS) {
    const value = form[key].trim();
    if (!value) {
      errors[key] = `${label} is required`;
      continue;
    }
    const parsed = Number(value);
    if (Number.isNaN(parsed) || parsed < 1) {
      errors[key] = "Minimum 1 day required";
    }
  }

  return errors;
}

function isAddProductFormValid(form: FormState): boolean {
  return Object.keys(getAddProductFieldErrors(form)).length === 0;
}

function ScheduleColorField({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const pickerColor = normalizeScheduleColor(value);

  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
      <Box
        component="input"
        type="color"
        value={pickerColor}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Schedule color"
        sx={{
          width: 44,
          height: 40,
          p: 0.5,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          cursor: "pointer",
        }}
      />
      <TextField
        fullWidth
        size="small"
        label="Schedule color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => onChange(normalizeScheduleColor(value))}
        helperText="Used on the technician schedule for this product"
      />
    </Stack>
  );
}

function DetailTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ p: 1.75, height: "100%", borderRadius: 2, bgcolor: "#fff", border: "1px solid", borderColor: "divider" }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}>
        {label}
      </Typography>
      <Box sx={{ mt: 1 }}>{children}</Box>
    </Box>
  );
}

function ProductViewPanel({
  product,
  getCategoryById,
  getCategoryName,
}: {
  product: Product;
  getCategoryById: (id: string) => ProductCategoryItem | undefined;
  getCategoryName: (id: string) => string;
}) {
  const category = getCategoryById(product.category);

  return (
    <Grid container spacing={1.5}>
      <Grid size={{ xs: 12 }}>
        <DetailTile label="Product">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {product.name}
          </Typography>
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Category">
          {category ? (
            <CategoryOption category={category} />
          ) : (
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {getCategoryName(product.category)}
            </Typography>
          )}
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Price">
          <Typography variant="body2" sx={{ fontWeight: 700, color: "primary.main" }}>
            {formatCurrency(product.price)}
          </Typography>
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Schedule color">
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: 0.75,
                bgcolor: getProductScheduleHex(product),
                border: "1px solid",
                borderColor: "divider",
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {normalizeScheduleColor(product.scheduleColor ?? DEFAULT_SCHEDULE_COLOR)}
            </Typography>
          </Stack>
        </DetailTile>
      </Grid>
      {PRODUCT_STEP_COLUMNS.map(({ key, label }) => (
        <Grid key={key} size={{ xs: 6, sm: 4 }}>
          <DetailTile label={label}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {product[key]}h
            </Typography>
          </DetailTile>
        </Grid>
      ))}
      {PRODUCT_STEP_DAY_COLUMNS.map(({ key, label }) => (
        <Grid key={key} size={{ xs: 12, sm: 6 }}>
          <DetailTile label={label}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {product[key]}d
            </Typography>
          </DetailTile>
        </Grid>
      ))}
    </Grid>
  );
}

export function ProductsPage() {
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [searchDebounced, categoryFilter, rowsPerPage]);

  const listParams = useMemo(
    () => ({
      search: searchDebounced || undefined,
      categoryId: categoryFilter || undefined,
      page,
      limit: rowsPerPage,
      sortBy: "name" as const,
      sortOrder: "asc" as const,
    }),
    [searchDebounced, categoryFilter, page, rowsPerPage],
  );

  const {
    products,
    pagination,
    loading,
    isFetching,
    error,
    refreshProducts,
    createProduct,
    updateProduct,
    removeProduct,
  } = useProducts(listParams);

  const { categories, getCategoryName, getCategoryById } = useCategories();
  const defaultCategoryId = categories[0]?.id ?? "";

  const viewProduct = useMemo(
    () => (viewId ? products.find((p) => p.id === viewId) ?? null : null),
    [products, viewId],
  );

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, category: defaultCategoryId });
    setFormError(null);
    setSubmitAttempted(false);
    setDialogOpen(true);
  };

  const openView = (productId: string) => {
    setViewId(productId);
  };

  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm(productToForm(product));
    setFormError(null);
    setSubmitAttempted(false);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setSubmitAttempted(false);
  };

  const handleSave = async () => {
    if (!editingId) {
      setSubmitAttempted(true);
      if (!isAddProductFormValid(form)) return;
    } else if (!form.name.trim() || !form.category) {
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: Math.max(0, Number(form.price) || 0),
      modelHours: Math.max(1, Number(form.modelHours) || 1),
      designHours: Math.max(1, Number(form.designHours) || 1),
      manufacturingHours: Math.max(1, Number(form.manufacturingHours) || 1),
      ceramicHours: Math.max(1, Number(form.ceramicHours) || 1),
      qualityCheckHours: Math.max(0, Number(form.qualityCheckHours) || 0),
      modelToDesignDays: Math.max(1, Number(form.modelToDesignDays) || 1),
      designToManufacturingDays: Math.max(1, Number(form.designToManufacturingDays) || 1),
      manufacturingToCeramicDays: Math.max(1, Number(form.manufacturingToCeramicDays) || 1),
      ceramicToQcDays: Math.max(1, Number(form.ceramicToQcDays) || 1),
      qcToDeliveryDays: Math.max(1, Number(form.qcToDeliveryDays) || 1),
      scheduleColor: normalizeScheduleColor(form.scheduleColor),
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateProduct(editingId, payload);
      } else {
        await createProduct(payload);
      }
      closeDialog();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await removeProduct(deleteId);
      setDeleteId(null);
    } catch {
      /* list refresh keeps product visible on failure */
    } finally {
      setDeleting(false);
    }
  };

  const canClearFilters = !!search.trim() || !!categoryFilter;
  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("");
  };
  const total = pagination?.total ?? products.length;
  const deleteProduct = useMemo(
    () => (deleteId ? products.find((p) => p.id === deleteId) ?? null : null),
    [deleteId, products],
  );
  const tableHeaders = [SNO_LABEL, "Product", "Color", "Category", "Price", ...PRODUCT_STEP_COLUMNS.map((c) => c.label), "Actions"];
  const addFieldErrors = !editingId ? getAddProductFieldErrors(form) : {};
  const showAddFieldErrors = !editingId && submitAttempted;

  return (
    <>
      <PageHeader
        title="Products"
        loading={isFetching && !loading}
        action={
          <Button variant="contained" onClick={openAdd} disabled={categories.length === 0}>
            + Add Product
          </Button>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => void refreshProducts()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <PageFilterBar onClear={clearFilters} canClear={canClearFilters}>
        <PageFilterSearch
          placeholder="Product name..."
          value={search}
          onChange={setSearch}
        />
        <PageFilterSelect
          label="Category"
          labelId="products-category-filter"
          value={categoryFilter}
          onChange={setCategoryFilter}
          minWidth={200}
        >
          <MenuItem value="">{ALL_FILTER_LABELS.categories}</MenuItem>
          {categories.map((category) => (
            <MenuItem key={category.id} value={category.id}>
              <CategoryOption category={category} />
            </MenuItem>
          ))}
        </PageFilterSelect>
      </PageFilterBar>

      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {loading && products.length === 0 ? (
            <DataLoader centered size="lg" />
          ) : (
            <>
              <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      {tableHeaders.map((h) => (
                        <TableCell
                          key={h}
                          sx={h === SNO_LABEL ? snoHeadCellSx : tableHeadCellSx}
                        >
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {products.map((p, i) => (
                      <TableRow key={p.id} hover>
                        <TableCell sx={snoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{p.name}</TableCell>
                        <TableCell>
                          <Box
                            sx={{
                              width: 18,
                              height: 18,
                              borderRadius: 0.75,
                              bgcolor: getProductScheduleHex(p),
                              border: "1px solid",
                              borderColor: "divider",
                            }}
                            title={getProductScheduleHex(p)}
                          />
                        </TableCell>
                        <TableCell>{getCategoryName(p.category)}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{formatCurrency(p.price)}</TableCell>
                        {PRODUCT_STEP_COLUMNS.map(({ key }) => (
                          <TableCell key={key}>{p[key]}</TableCell>
                        ))}
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="View">
                              <IconButton size="small" color="primary" onClick={() => openView(p.id)}>
                                <Eye size={16} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => openEdit(p)}>
                                <Pencil size={16} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" color="error" onClick={() => setDeleteId(p.id)}>
                                <Trash2 size={16} />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DragScrollTableContainer>
              <TablePaginationBar
                count={total}
                page={page}
                rowsPerPage={rowsPerPage}
                onPageChange={setPage}
                onRowsPerPageChange={(next) => {
                  setRowsPerPage(next);
                  setPage(0);
                }}
                rowsPerPageOptions={[5, 10, 25, 50]}
              />
            </>
          )}
        </CardContent>
      </Card>

      <SidePanel open={!!viewProduct} onClose={() => setViewId(null)} width="sm">
        <SidePanelTitle>Product Details</SidePanelTitle>
        <SidePanelContent sx={{ bgcolor: "grey.50" }}>
          {viewProduct && (
            <ProductViewPanel
              product={viewProduct}
              getCategoryById={getCategoryById}
              getCategoryName={getCategoryName}
            />
          )}
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="close" onClick={() => setViewId(null)}>
            Close
          </SidePanelFooterButton>
          {viewProduct && (
            <SidePanelFooterButton
              variant="primary"
              onClick={() => {
                const product = viewProduct;
                setViewId(null);
                openEdit(product);
              }}
            >
              Edit
            </SidePanelFooterButton>
          )}
        </SidePanelActions>
      </SidePanel>

      <SidePanel open={dialogOpen} onClose={closeDialog} width="sm">
        <SidePanelTitle>{editingId ? "Edit Product" : "Add Product"}</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              fullWidth
              size="small"
              required={!editingId}
              label="Product Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={showAddFieldErrors && !!addFieldErrors.name}
              helperText={showAddFieldErrors ? addFieldErrors.name : undefined}
            />
            <TextField
              fullWidth
              size="small"
              select
              required={!editingId}
              label="Category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              error={showAddFieldErrors && !!addFieldErrors.category}
              helperText={showAddFieldErrors ? addFieldErrors.category : undefined}
              slotProps={{
                select: {
                  renderValue: (selected) => {
                    const category = getCategoryById(selected as string);
                    return category ? <CategoryOption category={category} /> : (selected as string);
                  },
                },
              }}
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  <CategoryOption category={category} />
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              required={!editingId}
              label="Price"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: sanitizeDecimalInput(e.target.value) }))}
              error={showAddFieldErrors && !!addFieldErrors.price}
              helperText={showAddFieldErrors ? addFieldErrors.price : undefined}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />
            <ScheduleColorField
              value={form.scheduleColor}
              onChange={(scheduleColor) => setForm((f) => ({ ...f, scheduleColor }))}
            />
            <Typography variant="subtitle2" color="text.secondary">
              Workflow Hours
            </Typography>
            {PRODUCT_STEP_COLUMNS.map(({ key, label }) => (
              <TextField
                key={key}
                fullWidth
                size="small"
                required={!editingId}
                label={label}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: sanitizeDecimalInput(e.target.value) }))}
                error={showAddFieldErrors && !!addFieldErrors[key]}
                helperText={showAddFieldErrors ? addFieldErrors[key] : undefined}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />
            ))}
            <Typography variant="subtitle2" color="text.secondary" sx={{ pt: 1 }}>
              Schedule gaps (working days between steps, minimum 1 day)
            </Typography>
            {PRODUCT_STEP_DAY_COLUMNS.map(({ key, label }) => (
              <TextField
                key={key}
                fullWidth
                size="small"
                required={!editingId}
                label={label}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: sanitizeDecimalInput(e.target.value) }))}
                error={showAddFieldErrors && !!addFieldErrors[key]}
                helperText={showAddFieldErrors ? addFieldErrors[key] : undefined}
                slotProps={{ htmlInput: { inputMode: "numeric", min: 1, step: 1 } }}
              />
            ))}
          </Stack>
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="cancel" onClick={closeDialog} disabled={saving}>
            Cancel
          </SidePanelFooterButton>
          <SidePanelFooterButton
            variant="primary"
            onClick={() => void handleSave()}
            disabled={(editingId ? !form.name.trim() || !form.category : false) || saving}
          >
            {saving ? (editingId ? "Updating…" : "Saving…") : editingId ? "Update" : "Add"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Product?"
        message={
          deleteProduct
            ? `Are you sure you want to delete ${deleteProduct.name}?`
            : "Are you sure you want to delete this product?"
        }
        loading={deleting}
        confirmingLabel="Deleting…"
      />
    </>
  );
}
