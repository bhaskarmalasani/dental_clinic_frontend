"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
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
import { PageFilterBar, PageFilterSearch } from "@/components/layout/PageFilterBar";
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
import { CategoryThumbnail } from "@/features/products/CategoryOption";
import { ImageFileUpload } from "@/components/ui/ImageFileUpload";
import type { ProductCategoryItem } from "@/config/products";
import { usePagination } from "@/hooks/usePagination";
import { ApiError, useCategories } from "@/store";
import type { CategoryRecord } from "@/store/api/categoriesApi";

type FormState = {
  name: string;
  image: string;
};

const emptyForm: FormState = {
  name: "",
  image: "",
};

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

function CategoryViewPanel({ category }: { category: CategoryRecord }) {
  const productCount = category.productCount ?? 0;

  return (
    <Grid container spacing={1.5}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Image">
          <CategoryThumbnail category={category} size={72} />
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Name">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {category.name}
          </Typography>
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Products">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {productCount} product{productCount === 1 ? "" : "s"}
          </Typography>
        </DetailTile>
      </Grid>
    </Grid>
  );
}

export function CategoriesPage() {
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    categories,
    loading,
    isFetching,
    error,
    refreshCategories,
    createCategory,
    updateCategory,
    removeCategory,
  } = useCategories(searchDebounced || undefined);

  const { paginatedItems, page, rowsPerPage, total, setPage, setRowsPerPage, rowsPerPageOptions } =
    usePagination(categories, 10);

  const viewCategory = useMemo(
    () => (viewId ? categories.find((c) => c.id === viewId) ?? null : null),
    [categories, viewId],
  );

  const deleteCategory = useMemo(
    () => (deleteId ? categories.find((c) => c.id === deleteId) ?? null : null),
    [categories, deleteId],
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setDialogOpen(true);
  };

  const openView = (categoryId: string) => {
    setViewId(categoryId);
  };

  const openEdit = (category: ProductCategoryItem) => {
    setEditingId(category.id);
    setForm({ name: category.name, image: category.image ?? "" });
    setFormError(null);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;

    const payload = {
      name: form.name.trim(),
      image: form.image || undefined,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateCategory(editingId, payload);
      } else {
        await createCategory(payload);
      }
      closeDialog();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeCategory(deleteId);
      setDeleteId(null);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Failed to delete category");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        loading={isFetching && !loading}
        action={
          <Button variant="contained" onClick={openAdd}>
            + Add Category
          </Button>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => void refreshCategories()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <PageFilterBar onClear={() => setSearch("")} canClear={!!search.trim()}>
        <PageFilterSearch
          placeholder="Category name..."
          value={search}
          onChange={setSearch}
        />
      </PageFilterBar>

      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {loading && categories.length === 0 ? (
            <DataLoader centered size="lg" />
          ) : (
            <>
              <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      {[SNO_LABEL, "Image", "Name", "Products", "Actions"].map((h) => (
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
                    {paginatedItems.map((category, i) => (
                      <TableRow key={category.id} hover>
                        <TableCell sx={snoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                        <TableCell>
                          <CategoryThumbnail category={category} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{category.name}</TableCell>
                        <TableCell>{(category as CategoryRecord).productCount ?? 0}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="View">
                              <IconButton size="small" color="primary" onClick={() => openView(category.id)}>
                                <Eye size={16} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => openEdit(category)}>
                                <Pencil size={16} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" color="error" onClick={() => setDeleteId(category.id)}>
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
                onRowsPerPageChange={setRowsPerPage}
                rowsPerPageOptions={rowsPerPageOptions}
              />
            </>
          )}
        </CardContent>
      </Card>

      <SidePanel open={!!viewCategory} onClose={() => setViewId(null)} width="sm">
        <SidePanelTitle>Category Details</SidePanelTitle>
        <SidePanelContent sx={{ bgcolor: "grey.50" }}>
          {viewCategory && <CategoryViewPanel category={viewCategory as CategoryRecord} />}
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="close" onClick={() => setViewId(null)}>
            Close
          </SidePanelFooterButton>
          {viewCategory && (
            <SidePanelFooterButton
              variant="primary"
              onClick={() => {
                const category = viewCategory;
                setViewId(null);
                openEdit(category);
              }}
            >
              Edit
            </SidePanelFooterButton>
          )}
        </SidePanelActions>
      </SidePanel>

      <SidePanel open={dialogOpen} onClose={closeDialog} width="sm">
        <SidePanelTitle>{editingId ? "Edit Category" : "Add Category"}</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: "grey.50",
                border: 1,
                borderColor: "divider",
              }}
            >
              <ImageFileUpload
                name={form.name}
                image={form.image}
                label="Category image"
                uploadScope="categories"
                uploadId={editingId || undefined}
                onImageChange={(image) => setForm((f) => ({ ...f, image }))}
                onImageRemove={() => setForm((f) => ({ ...f, image: "" }))}
              />
            </Box>
            <TextField
              fullWidth
              size="small"
              required
              label="Category Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Stack>
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="cancel" onClick={closeDialog} disabled={saving}>
            Cancel
          </SidePanelFooterButton>
          <SidePanelFooterButton
            variant="primary"
            onClick={() => void handleSave()}
            disabled={!form.name.trim() || saving}
          >
            {saving ? (editingId ? "Updating…" : "Saving…") : editingId ? "Update" : "Add"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => {
          setDeleteId(null);
          setDeleteError(null);
        }}
        onConfirm={() => void handleDelete()}
        title="Delete Category?"
        message={
          deleteCategory
            ? `Are you sure you want to delete ${deleteCategory.name}?`
            : "Are you sure you want to delete this category?"
        }
        error={deleteError}
        loading={deleting}
        confirmingLabel="Deleting…"
      />
    </>
  );
}
