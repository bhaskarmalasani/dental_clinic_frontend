"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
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
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  SidePanel,
  SidePanelActions,
  SidePanelContent,
  SidePanelFooterButton,
  SidePanelTitle,
} from "@/components/ui/SidePanel";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { getSerialNumber, SNO_LABEL, snoCellSx, snoHeadCellSx, tableHeadCellSx } from "@/components/ui/tableStyles";
import { LAB_LABELS } from "@/config/users";
import { ProfilePhotoUpload } from "@/features/users/ProfilePhotoUpload";
import { getEmailValidationError, getPhoneValidationError, sanitizePhoneInput } from "@/lib/validation/contact";
import { useUserAccount } from "@/providers/user-account-provider";
import { ApiError, useDentists } from "@/store";
import type { Dentist } from "@/types";

type FormState = {
  name: string;
  practiceName: string;
  phone: string;
  email: string;
  avatar: string;
};

const emptyForm: FormState = {
  name: "",
  practiceName: "",
  phone: "",
  email: "",
  avatar: "",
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

function DentistViewPanel({ dentist }: { dentist: Dentist }) {
  return (
    <Grid container spacing={1.5}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Profile">
          <UserAvatar name={dentist.name} photo={dentist.avatar} size={72} fontSize={24} />
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Name">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {dentist.name}
          </Typography>
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Practice">
          <Chip label={dentist.practiceName} size="small" variant="outlined" />
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <DetailTile label="Phone">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {dentist.phone || "—"}
          </Typography>
        </DetailTile>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <DetailTile label="Email">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {dentist.email || "—"}
          </Typography>
        </DetailTile>
      </Grid>
    </Grid>
  );
}

export function DentistsPage() {
  const { account } = useUserAccount();
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [searchDebounced, rowsPerPage]);

  const listParams = useMemo(
    () => ({
      search: searchDebounced || undefined,
      page,
      limit: rowsPerPage,
      sortBy: "name" as const,
      sortOrder: "asc" as const,
    }),
    [searchDebounced, page, rowsPerPage],
  );

  const {
    dentists,
    pagination,
    loading,
    isFetching,
    error,
    refreshDentists,
    createDentist,
    updateDentist,
    removeDentist,
  } = useDentists(listParams);

  const labLabel = LAB_LABELS[account.lab];

  const viewDentist = useMemo(
    () => (viewId ? dentists.find((d) => d.id === viewId) ?? null : null),
    [dentists, viewId],
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setDialogOpen(true);
  };

  const openView = (dentistId: string) => {
    setViewId(dentistId);
  };

  const openEdit = (dentist: Dentist) => {
    setEditingId(dentist.id);
    setForm({
      name: dentist.name,
      practiceName: dentist.practiceName,
      phone: sanitizePhoneInput(dentist.phone),
      email: dentist.email,
      avatar: dentist.avatar ?? "",
    });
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
    if (!form.name.trim() || !form.practiceName.trim()) return;

    const emailError = getEmailValidationError(form.email);
    const phoneError = getPhoneValidationError(form.phone);
    if (emailError || phoneError) {
      setFormError(emailError ?? phoneError);
      return;
    }

    const payload = {
      name: form.name.trim(),
      practiceName: form.practiceName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      avatar: form.avatar,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateDentist(editingId, payload);
      } else {
        await createDentist(payload);
      }
      closeDialog();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save dentist");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await removeDentist(deleteId);
      setDeleteId(null);
    } catch {
      /* list refresh keeps dentist visible on failure */
    } finally {
      setDeleting(false);
    }
  };

  const total = pagination?.total ?? dentists.length;
  const deleteDentist = useMemo(
    () => (deleteId ? dentists.find((d) => d.id === deleteId) ?? null : null),
    [deleteId, dentists],
  );
  const emailError = getEmailValidationError(form.email);
  const phoneError = getPhoneValidationError(form.phone);
  const canSaveForm =
    !!form.name.trim() &&
    !!form.practiceName.trim() &&
    !emailError &&
    !phoneError;

  return (
    <>
      <PageHeader
        title="Dentists"
        loading={isFetching && !loading}
        action={
          <Button variant="contained" onClick={openAdd}>
            + Add Dentist
          </Button>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => void refreshDentists()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <PageFilterBar onClear={() => setSearch("")} canClear={!!search.trim()}>
        <PageFilterSearch
          placeholder="Dentist, practice, email, phone..."
          value={search}
          onChange={setSearch}
          sx={{ maxWidth: { md: 420 } }}
        />
      </PageFilterBar>

      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {loading && dentists.length === 0 ? (
            <DataLoader centered size="lg" />
          ) : (
            <>
              <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      {[SNO_LABEL, "Profile", "Name", "Practice", "Phone", "Email", "Actions"].map((h) => (
                        <TableCell
                          key={h}
                          sx={
                            h === SNO_LABEL
                              ? snoHeadCellSx
                              : h === "Profile"
                                ? { ...tableHeadCellSx, width: 72, textAlign: "center" }
                                : tableHeadCellSx
                          }
                        >
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dentists.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
                          No dentists match your filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      dentists.map((d, i) => (
                        <TableRow key={d.id} hover>
                          <TableCell sx={snoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                          <TableCell sx={{ textAlign: "center", width: 72 }}>
                            <UserAvatar name={d.name} photo={d.avatar} size={32} fontSize={12} />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{d.name}</TableCell>
                          <TableCell>
                            <Chip label={d.practiceName} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{d.phone || "—"}</TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{d.email || "—"}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5}>
                              <Tooltip title="View">
                                <IconButton size="small" color="primary" onClick={() => openView(d.id)}>
                                  <Eye size={16} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Edit">
                                <IconButton size="small" onClick={() => openEdit(d)}>
                                  <Pencil size={16} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete">
                                <IconButton size="small" color="error" onClick={() => setDeleteId(d.id)}>
                                  <Trash2 size={16} />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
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

      <SidePanel open={!!viewDentist} onClose={() => setViewId(null)} width="sm">
        <SidePanelTitle>Dentist Details</SidePanelTitle>
        <SidePanelContent sx={{ bgcolor: "grey.50" }}>
          {viewDentist && <DentistViewPanel dentist={viewDentist} />}
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="close" onClick={() => setViewId(null)}>
            Close
          </SidePanelFooterButton>
          {viewDentist && (
            <SidePanelFooterButton
              variant="primary"
              onClick={() => {
                const dentist = viewDentist;
                setViewId(null);
                openEdit(dentist);
              }}
            >
              Edit
            </SidePanelFooterButton>
          )}
        </SidePanelActions>
      </SidePanel>

      <SidePanel open={dialogOpen} onClose={closeDialog} width="sm">
        <SidePanelTitle>{editingId ? "Edit Dentist" : "Add Dentist"}</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: "grey.50",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <ProfilePhotoUpload
                name={form.name}
                photo={form.avatar}
                size={64}
                uploadScope="dentists"
                uploadId={editingId || undefined}
                onPhotoChange={(avatar) => setForm((f) => ({ ...f, avatar }))}
                onPhotoRemove={() => setForm((f) => ({ ...f, avatar: "" }))}
              />
            </Box>
            <TextField
              fullWidth
              size="small"
              required
              label="Dentist Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <TextField
              fullWidth
              size="small"
              required
              label="Practice Name"
              value={form.practiceName}
              onChange={(e) => setForm((f) => ({ ...f, practiceName: e.target.value }))}
            />
            <TextField
              fullWidth
              size="small"
              label="Phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: sanitizePhoneInput(e.target.value) }))}
              error={!!phoneError}
              helperText={phoneError ?? undefined}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
            />
            <TextField
              fullWidth
              size="small"
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              error={!!emailError}
              helperText={emailError ?? undefined}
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
            disabled={!canSaveForm || saving}
          >
            {saving ? (editingId ? "Updating…" : "Saving…") : editingId ? "Update" : "Add"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Dentist?"
        message={
          deleteDentist
            ? `Are you sure you want to delete ${deleteDentist.name}?`
            : "Are you sure you want to delete this dentist?"
        }
        loading={deleting}
        confirmingLabel="Deleting…"
      />
    </>
  );
}
