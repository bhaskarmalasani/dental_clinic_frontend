"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, KeyRound, Pencil, Trash2, UserPlus } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import { DataLoader } from "@/components/ui/DataLoader";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import { DragScrollTableContainer } from "@/components/ui/DragScrollTableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { PageFilterBar, PageFilterSearch, PageFilterSelect } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PasswordField } from "@/components/ui/PasswordField";
import {
  SidePanel,
  SidePanelActions,
  SidePanelContent,
  SidePanelFooterButton,
  SidePanelTitle,
} from "@/components/ui/SidePanel";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import {
  getSerialNumber,
  SNO_LABEL,
  snoCellSx,
  snoHeadCellSx,
  tableHeadCellSx,
  tableSortLabelSx,
} from "@/components/ui/tableStyles";
import { ROLE_LABELS } from "@/config/constants";
import { ALL_FILTER_LABELS } from "@/config/filterLabels";
import { getEmailValidationError } from "@/lib/validation/contact";
import {
  LAB_LABELS,
  getPasswordValidationError,
  getPasswordStrengthError,
  TECH_TYPE_COLORS,
  TECH_TYPE_LABELS,
  USER_ROLE_COLORS,
} from "@/config/users";
import { ProfilePhotoUpload } from "@/features/users/ProfilePhotoUpload";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { TechnicianWorkScheduleFields } from "@/components/ui/TechnicianWorkScheduleFields";
import { DEFAULT_WORKING_DAYS } from "@/lib/schedule/technicianAvailability";
import { ApiError, useListUsersQuery, useUserMutations, type UserSortField, type SortOrder } from "@/store";
import type { User, UserRole, TechDepartment } from "@/types";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50];
const DEFAULT_ROWS_PER_PAGE = 10;

type SortableColumn = UserSortField;

function SortableHead({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: SortableColumn;
  activeKey: SortableColumn;
  direction: SortOrder;
  onSort: (key: SortableColumn) => void;
}) {
  return (
    <TableCell sx={tableHeadCellSx}>
      <TableSortLabel
        active={activeKey === sortKey}
        direction={activeKey === sortKey ? direction : "asc"}
        onClick={() => onSort(sortKey)}
        sx={tableSortLabelSx}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );
}

type FormState = {
  name: string;
  email: string;
  role: UserRole;
  department: TechDepartment;
  active: boolean;
  avatar: string;
  password: string;
  confirmPassword: string;
  hoursPerDay: string;
  workingDays: number[];
};

const emptyForm: FormState = {
  name: "",
  email: "",
  role: "technician",
  department: "digital",
  active: true,
  avatar: "",
  password: "",
  confirmPassword: "",
  hoursPerDay: "8",
  workingDays: [...DEFAULT_WORKING_DAYS],
};

function UserDetailTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ p: 1.75, height: "100%", borderRadius: 2, bgcolor: "#fff", border: "1px solid", borderColor: "divider" }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}>
        {label}
      </Typography>
      <Box sx={{ mt: 1 }}>{children}</Box>
    </Box>
  );
}

function UserViewPanel({ user }: { user: User }) {
  return (
    <Grid container spacing={1.5}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <UserDetailTile label="Profile">
          <UserAvatar name={user.name} photo={user.avatar} size={72} fontSize={24} />
        </UserDetailTile>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <UserDetailTile label="Name">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {user.name}
          </Typography>
        </UserDetailTile>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <UserDetailTile label="Email">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {user.email}
          </Typography>
        </UserDetailTile>
      </Grid>
      <Grid size={{ xs: 6 }}>
        <UserDetailTile label="Role">
          <Chip label={ROLE_LABELS[user.role]} size="small" sx={USER_ROLE_COLORS[user.role]} />
        </UserDetailTile>
      </Grid>
      <Grid size={{ xs: 6 }}>
        <UserDetailTile label="Technician Type">
          {user.role === "technician" && user.department ? (
            <Chip label={TECH_TYPE_LABELS[user.department]} size="small" sx={TECH_TYPE_COLORS[user.department]} />
          ) : (
            <Typography variant="body2" color="text.disabled">
              —
            </Typography>
          )}
        </UserDetailTile>
      </Grid>
      <Grid size={{ xs: 6 }}>
        <UserDetailTile label="Status">
          <Typography variant="body2" sx={{ fontWeight: 600, color: user.active ? "success.main" : "text.disabled" }}>
            {user.active ? "Active" : "Inactive"}
          </Typography>
        </UserDetailTile>
      </Grid>
      {user.role === "technician" && (
        <Grid size={{ xs: 6 }}>
          <UserDetailTile label="Daily hours">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {user.hoursPerDay ?? 8}h
            </Typography>
          </UserDetailTile>
        </Grid>
      )}
    </Grid>
  );
}

export function UsersPage() {
  const { createUser, updateUserProfile, updateUserPassword, deactivateUser } = useUserMutations();

  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const [departmentFilter, setDepartmentFilter] = useState<TechDepartment | "">("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS_PER_PAGE);
  const [sortBy, setSortBy] = useState<SortableColumn>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewUserId, setViewUserId] = useState<string | null>(null);
  const [passwordUserId, setPasswordUserId] = useState<string | null>(null);
  const [pwdForm, setPwdForm] = useState({ password: "", confirmPassword: "" });
  const [pwdSubmitAttempted, setPwdSubmitAttempted] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [searchDebounced, roleFilter, statusFilter, departmentFilter, sortBy, sortOrder, rowsPerPage]);

  const listParams = useMemo(
    () => ({
      search: searchDebounced || undefined,
      role: roleFilter,
      status: statusFilter,
      department: departmentFilter,
      page,
      limit: rowsPerPage,
      sortBy,
      sortOrder,
    }),
    [searchDebounced, roleFilter, statusFilter, departmentFilter, page, rowsPerPage, sortBy, sortOrder],
  );

  const {
    data: listData,
    isLoading: loading,
    isFetching,
    error: listError,
    refetch,
  } = useListUsersQuery(listParams);

  const users = listData?.users ?? [];
  const total = listData?.pagination.total ?? 0;
  const deleteUser = useMemo(
    () => (deleteId ? users.find((u) => u.id === deleteId) ?? null : null),
    [deleteId, users],
  );

  const errorMessage = useMemo(() => {
    if (!listError) return null;
    if ("message" in listError) return String(listError.message);
    return "Failed to load users";
  }, [listError]);

  const viewUser = useMemo(
    () => (viewUserId ? users.find((u) => u.id === viewUserId) ?? null : null),
    [users, viewUserId],
  );

  const handleSort = (key: SortableColumn) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortOrder("asc");
    }
  };

  const handleRowsPerPageChange = (next: number) => {
    setRowsPerPage(next);
    setPage(0);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setSubmitAttempted(false);
    setDialogOpen(true);
  };

  const openView = (userId: string) => {
    setViewUserId(userId);
  };

  const openEdit = (user: User) => {
    setEditingId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department ?? "digital",
      active: user.active,
      avatar: user.avatar ?? "",
      password: "",
      confirmPassword: "",
      hoursPerDay: String(user.hoursPerDay ?? 8),
      workingDays: user.workingDays?.length ? [...user.workingDays] : [...DEFAULT_WORKING_DAYS],
    });
    setFormError(null);
    setSubmitAttempted(false);
    setDialogOpen(true);
  };

  const openPasswordDialog = (userId: string) => {
    setPasswordUserId(userId);
    setPwdForm({ password: "", confirmPassword: "" });
    setPwdError(null);
    setPwdSubmitAttempted(false);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setSubmitAttempted(false);
  };

  const closePasswordDialog = () => {
    setPasswordUserId(null);
    setPwdForm({ password: "", confirmPassword: "" });
    setPwdError(null);
    setPwdSubmitAttempted(false);
  };

  const handleSave = async () => {
    setSubmitAttempted(true);

    const nameError = !form.name.trim();
    const emailError = getEmailValidationError(form.email, true);
    const passwordError = !editingId && getPasswordValidationError(form.password, form.confirmPassword);

    if (nameError || emailError || passwordError) return;

    const department = form.role === "technician" ? form.department : undefined;
    const avatar = form.avatar || undefined;
    const hoursPerDay = form.role === "technician" ? Number(form.hoursPerDay) : undefined;

    if (form.role === "technician" && (!Number.isFinite(hoursPerDay) || (hoursPerDay ?? 0) <= 0)) {
      setFormError("Daily hours must be greater than 0");
      return;
    }
    if (form.role === "technician" && (hoursPerDay ?? 0) > 24) {
      setFormError("Daily hours cannot exceed 24");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateUserProfile(editingId, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          department,
          avatar,
          active: form.active,
          hoursPerDay,
          workingDays: form.role === "technician" ? form.workingDays : undefined,
        });
        setSuccessMessage("User updated successfully.");
      } else {
        await createUser({
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          department,
          avatar,
          active: form.active,
          password: form.password,
          confirmPassword: form.confirmPassword,
          hoursPerDay,
          workingDays: form.role === "technician" ? form.workingDays : undefined,
        });
        setSuccessMessage("User created successfully.");
      }
      closeDialog();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    if (!passwordUserId) return;
    setPwdSubmitAttempted(true);

    const validationError = getPasswordValidationError(pwdForm.password, pwdForm.confirmPassword);
    if (validationError) {
      setPwdError(validationError);
      return;
    }

    setPwdSaving(true);
    setPwdError(null);
    try {
      await updateUserPassword(passwordUserId, pwdForm);
      setSuccessMessage("Password updated successfully.");
      closePasswordDialog();
    } catch (err) {
      setPwdError(err instanceof ApiError ? err.message : "Failed to update password");
    } finally {
      setPwdSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deactivateUser(deleteId);
      setDeleteId(null);
    } catch {
      /* list refresh keeps user visible as inactive on failure */
    } finally {
      setDeleting(false);
    }
  };

  const formNameError = submitAttempted && !form.name.trim() ? "Name is required" : null;
  const formEmailError = submitAttempted ? getEmailValidationError(form.email, true) : null;
  const formPasswordError =
    submitAttempted && !editingId
      ? getPasswordValidationError(form.password, form.confirmPassword)
      : null;
  const pwdPasswordError = pwdSubmitAttempted ? getPasswordStrengthError(pwdForm.password) : null;
  const pwdConfirmError =
    pwdSubmitAttempted && !pwdForm.confirmPassword.trim()
      ? "Please confirm the password"
      : pwdSubmitAttempted && pwdForm.password !== pwdForm.confirmPassword
        ? "Passwords do not match"
        : null;

  const canClearFilters =
    !!search.trim() || !!roleFilter || !!statusFilter || !!departmentFilter;

  const handleClearFilters = () => {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setDepartmentFilter("");
  };

  return (
    <>
      <PageHeader
        title="User Management"
        description="Admins, managers, and technicians."
        loading={isFetching && !loading}
        action={
          <Button variant="contained" onClick={openAdd} startIcon={<UserPlus size={16} />}>
            Add User
          </Button>
        }
      />

      {errorMessage && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        >
          {errorMessage}
        </Alert>
      )}

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      <PageFilterBar onClear={handleClearFilters} canClear={canClearFilters}>
        <PageFilterSearch
          placeholder="Name or email..."
          value={search}
          onChange={setSearch}
        />
        <PageFilterSelect
          label="Role"
          labelId="users-role-filter"
          value={roleFilter}
          onChange={setRoleFilter}
        >
          <MenuItem value="">{ALL_FILTER_LABELS.roles}</MenuItem>
          {(Object.entries(ROLE_LABELS) as [UserRole, string][]).map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </PageFilterSelect>
        <PageFilterSelect
          label="Status"
          labelId="users-status-filter"
          value={statusFilter}
          onChange={setStatusFilter}
        >
          <MenuItem value="">{ALL_FILTER_LABELS.statuses}</MenuItem>
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </PageFilterSelect>
        <PageFilterSelect
          label="Technician Type"
          labelId="users-department-filter"
          value={departmentFilter}
          onChange={setDepartmentFilter}
        >
          <MenuItem value="">{ALL_FILTER_LABELS.types}</MenuItem>
          {(Object.entries(TECH_TYPE_LABELS) as [TechDepartment, string][]).map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </PageFilterSelect>
      </PageFilterBar>

      <Card>
        <CardContent sx={{ p: 0 }}>
          {loading && users.length === 0 ? (
            <DataLoader centered size="lg" />
          ) : (
            <>
              <DragScrollTableContainer sx={{ overflow: "auto" }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={snoHeadCellSx}>{SNO_LABEL}</TableCell>
                      <SortableHead
                        label="Name"
                        sortKey="name"
                        activeKey={sortBy}
                        direction={sortOrder}
                        onSort={handleSort}
                      />
                      <SortableHead
                        label="Email"
                        sortKey="email"
                        activeKey={sortBy}
                        direction={sortOrder}
                        onSort={handleSort}
                      />
                      <SortableHead
                        label="Role"
                        sortKey="role"
                        activeKey={sortBy}
                        direction={sortOrder}
                        onSort={handleSort}
                      />
                      <SortableHead
                        label="Technician Type"
                        sortKey="department"
                        activeKey={sortBy}
                        direction={sortOrder}
                        onSort={handleSort}
                      />
                      <SortableHead
                        label="Status"
                        sortKey="active"
                        activeKey={sortBy}
                        direction={sortOrder}
                        onSort={handleSort}
                      />
                      <TableCell sx={tableHeadCellSx}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
                          No users match your filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((u, i) => (
                        <TableRow key={u.id} hover>
                          <TableCell sx={snoCellSx}>{getSerialNumber(page, rowsPerPage, i)}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                              <UserAvatar name={u.name} photo={u.avatar} size={32} fontSize={12} />
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {u.name}
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{u.email}</TableCell>
                          <TableCell>
                            <Chip label={ROLE_LABELS[u.role]} size="small" sx={USER_ROLE_COLORS[u.role]} />
                          </TableCell>
                          <TableCell>
                            {u.role === "technician" && u.department ? (
                              <Chip label={TECH_TYPE_LABELS[u.department]} size="small" sx={TECH_TYPE_COLORS[u.department]} />
                            ) : (
                              <Typography variant="body2" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ color: u.active ? "success.main" : "text.disabled" }}>
                            {u.active ? "Active" : "Inactive"}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5}>
                              <Tooltip title="View">
                                <IconButton size="small" color="primary" onClick={() => openView(u.id)}>
                                  <Eye size={16} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Edit">
                                <IconButton size="small" onClick={() => openEdit(u)}>
                                  <Pencil size={16} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Update Password">
                                <IconButton size="small" onClick={() => openPasswordDialog(u.id)}>
                                  <KeyRound size={16} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Deactivate">
                                <IconButton size="small" color="error" onClick={() => setDeleteId(u.id)}>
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
                onRowsPerPageChange={handleRowsPerPageChange}
                rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
              />
            </>
          )}
        </CardContent>
      </Card>

      <SidePanel open={!!viewUser} onClose={() => setViewUserId(null)} width="sm">
        <SidePanelTitle>User Details</SidePanelTitle>
        <SidePanelContent sx={{ bgcolor: "grey.50" }}>
          {viewUser && <UserViewPanel user={viewUser} />}
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="close" onClick={() => setViewUserId(null)}>
            Close
          </SidePanelFooterButton>
          {viewUser && (
            <SidePanelFooterButton
              variant="primary"
              onClick={() => {
                const user = viewUser;
                setViewUserId(null);
                openEdit(user);
              }}
            >
              Edit
            </SidePanelFooterButton>
          )}
        </SidePanelActions>
      </SidePanel>

      <SidePanel open={dialogOpen} onClose={closeDialog} width="sm">
        <SidePanelTitle>{editingId ? "Edit User" : "Add User"}</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2}>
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
              <ProfilePhotoUpload
                name={form.name}
                photo={form.avatar}
                size={64}
                uploadId={editingId || undefined}
                onPhotoChange={(avatar) => setForm((f) => ({ ...f, avatar }))}
                onPhotoRemove={() => setForm((f) => ({ ...f, avatar: "" }))}
              />
            </Box>
            <TextField
              fullWidth
              size="small"
              required
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={!!formNameError}
              helperText={formNameError ?? undefined}
            />
            <TextField
              fullWidth
              size="small"
              required
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              error={!!formEmailError}
              helperText={formEmailError ?? undefined}
            />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Role
              </Typography>
              <Select
                fullWidth
                size="small"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                sx={{ mt: 0.5 }}
              >
                {Object.entries(ROLE_LABELS).map(([k, v]) => (
                  <MenuItem key={k} value={k}>
                    {v}
                  </MenuItem>
                ))}
              </Select>
            </Box>
            {form.role === "technician" && (
              <>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Technician Type
                  </Typography>
                  <Select
                    fullWidth
                    size="small"
                    value={form.department}
                    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value as TechDepartment }))}
                    sx={{ mt: 0.5 }}
                  >
                    {(Object.entries(TECH_TYPE_LABELS) as [TechDepartment, string][]).map(([k, v]) => (
                      <MenuItem key={k} value={k}>
                        {v}
                      </MenuItem>
                    ))}
                  </Select>
                </Box>
                <TechnicianWorkScheduleFields
                  hoursPerDay={form.hoursPerDay}
                  workingDays={form.workingDays}
                  onHoursPerDayChange={(hoursPerDay) => setForm((f) => ({ ...f, hoursPerDay }))}
                  onWorkingDaysChange={(workingDays) => setForm((f) => ({ ...f, workingDays }))}
                />
              </>
            )}
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Status
              </Typography>
              <Select
                fullWidth
                size="small"
                value={form.active ? "active" : "inactive"}
                onChange={(e) =>
                  setForm((f) => ({ ...f, active: e.target.value === "active" }))
                }
                sx={{ mt: 0.5 }}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </Box>
            {!editingId && (
              <>
                <Divider />
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Security
                </Typography>
                <PasswordField
                  fullWidth
                  size="small"
                  label="Password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                  autoComplete="new-password"
                  error={!!formPasswordError}
                  helperText={formPasswordError ?? undefined}
                />
                <PasswordField
                  fullWidth
                  size="small"
                  label="Confirm Password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  required
                  autoComplete="new-password"
                  error={!!formPasswordError}
                  helperText={
                    formPasswordError && form.password === form.confirmPassword
                      ? undefined
                      : submitAttempted && form.password !== form.confirmPassword
                        ? "Passwords do not match"
                        : undefined
                  }
                />
              </>
            )}
          </Stack>
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="cancel" onClick={closeDialog} disabled={saving}>
            Cancel
          </SidePanelFooterButton>
          <SidePanelFooterButton variant="primary" onClick={() => void handleSave()} disabled={saving}>
            {saving ? (editingId ? "Updating…" : "Saving…") : editingId ? "Update" : "Add"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>

      <SidePanel open={!!passwordUserId} onClose={closePasswordDialog} width="xs">
        <SidePanelTitle>Update Password</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2}>
            {pwdError && <Alert severity="error">{pwdError}</Alert>}
            <PasswordField
              fullWidth
              size="small"
              label="Password"
              value={pwdForm.password}
              onChange={(e) => setPwdForm((f) => ({ ...f, password: e.target.value }))}
              autoComplete="new-password"
              error={!!pwdPasswordError}
              helperText={pwdPasswordError ?? undefined}
            />
            <PasswordField
              fullWidth
              size="small"
              label="Confirm Password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              autoComplete="new-password"
              error={!!pwdConfirmError}
              helperText={pwdConfirmError ?? undefined}
            />
          </Stack>
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="cancel" onClick={closePasswordDialog} disabled={pwdSaving}>
            Cancel
          </SidePanelFooterButton>
          <SidePanelFooterButton
            variant="primary"
            onClick={() => void handlePasswordSave()}
            disabled={pwdSaving}
          >
            {pwdSaving ? "Updating…" : "Update"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void handleDeactivate()}
        title="Deactivate User?"
        message={
          deleteUser
            ? `Are you sure you want to deactivate ${deleteUser.name}?`
            : "Are you sure you want to deactivate this user?"
        }
        confirmLabel="Deactivate"
        confirmingLabel="Deactivating…"
        loading={deleting}
      />
    </>
  );
}
