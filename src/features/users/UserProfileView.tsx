"use client";

import { useEffect, useState } from "react";
import { KeyRound, Mail, Shield, UserPen } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { DataLoader } from "@/components/ui/DataLoader";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PasswordField } from "@/components/ui/PasswordField";
import {
  SidePanel,
  SidePanelActions,
  SidePanelContent,
  SidePanelFooterButton,
  SidePanelTitle,
} from "@/components/ui/SidePanel";
import { ProfilePhotoUpload } from "@/features/users/ProfilePhotoUpload";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ROLE_LABELS } from "@/config/constants";
import { getEmailValidationError } from "@/lib/validation/contact";
import {
  getPasswordStrengthError,
} from "@/lib/validation/password";
import { useUserAccount } from "@/providers/user-account-provider";
import { useAuth } from "@/providers/auth-provider";

const roleColors = {
  admin: { bgcolor: "#f3e8ff", color: "#6b21a8" },
  manager: { bgcolor: "#dbeafe", color: "#1e40af" },
  technician: { bgcolor: "#ccfbf1", color: "#115e59" },
};

function ProfileDetailTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        p: 1.75,
        height: "100%",
        borderRadius: 2,
        bgcolor: "#fff",
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}
      >
        {label}
      </Typography>
      <Box sx={{ mt: 1 }}>{children}</Box>
    </Box>
  );
}

export function UserProfileView() {
  const { user } = useAuth();
  const { account, loading, savingProfile, savingPassword, error, updateAccount, changePassword } =
    useUserAccount();
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: account.name, email: account.email, avatar: account.avatar ?? "" });
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordAttempted, setPasswordAttempted] = useState(false);

  useEffect(() => {
    if (!profileSuccess) return;
    const timer = setTimeout(() => setProfileSuccess(null), 3000);
    return () => clearTimeout(timer);
  }, [profileSuccess]);

  useEffect(() => {
    if (editOpen) return;
    setForm({ name: account.name, email: account.email, avatar: account.avatar ?? "" });
  }, [account, editOpen]);

  const profileEmailError = getEmailValidationError(form.email);

  const openEdit = () => {
    setProfileError(null);
    setForm({ name: account.name, email: account.email, avatar: account.avatar ?? "" });
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!form.name.trim() || !form.email.trim()) return;
    const emailError = getEmailValidationError(form.email);
    if (emailError) return;

    setProfileError(null);
    try {
      await updateAccount({
        name: form.name.trim(),
        email: form.email.trim(),
        avatar: form.avatar,
      });
      setProfileSuccess("Profile updated successfully.");
      setEditOpen(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Failed to update profile");
    }
  };

  const handlePasswordUpdate = async () => {
    setPasswordMsg(null);
    setPasswordAttempted(true);

    const currentError = !currentPassword.trim() ? "Current password is required" : null;
    const newError = getPasswordStrengthError(newPassword);
    const confirmError =
      !confirmPassword.trim()
        ? "Please confirm your new password"
        : newPassword !== confirmPassword
          ? "Passwords do not match"
          : null;

    if (currentError || newError || confirmError) return;

    const result = await changePassword(currentPassword, newPassword, confirmPassword);
    setPasswordMsg({ type: result.ok ? "success" : "error", text: result.message });
    if (result.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordAttempted(false);
    }
  };

  const currentPasswordError =
    passwordAttempted && !currentPassword.trim() ? "Current password is required" : null;
  const newPasswordError = passwordAttempted ? getPasswordStrengthError(newPassword) : null;
  const confirmPasswordError =
    passwordAttempted && !confirmPassword.trim()
      ? "Please confirm your new password"
      : passwordAttempted && newPassword !== confirmPassword
        ? "Passwords do not match"
        : null;

  if (loading) {
    return (
      <>
        <PageHeader title="Profile" description="Your account details and security settings." />
        <DataLoader centered size="lg" />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Profile"
        description="View your account information and manage security."
        action={
          <Button variant="contained" startIcon={<UserPen size={16} />} onClick={openEdit}>
            Edit Profile
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {profileSuccess && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setProfileSuccess(null)}>
          {profileSuccess}
        </Alert>
      )}

      <Grid container spacing={3} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Your profile information for this lab.
              </Typography>
            </CardHeader>
            <CardContent>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <ProfileDetailTile label="Photo">
                    <UserAvatar name={account.name} photo={account.avatar} size={88} fontSize={28} />
                  </ProfileDetailTile>
                </Grid>
                <Grid size={{ xs: 12, sm: 7 }}>
                  <ProfileDetailTile label="Full Name">
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {account.name}
                    </Typography>
                  </ProfileDetailTile>
                </Grid>
                <Grid size={{ xs: 12, sm: 7 }}>
                  <ProfileDetailTile label="Email">
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", minWidth: 0 }}>
                      <Mail size={15} color="#64748b" />
                      <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap title={account.email}>
                        {account.email}
                      </Typography>
                    </Stack>
                  </ProfileDetailTile>
                </Grid>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <ProfileDetailTile label="Role">
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                      <Shield size={15} color="#64748b" />
                      <Chip
                        label={ROLE_LABELS[account.role]}
                        size="small"
                        sx={{ height: 24, fontWeight: 600, ...roleColors[account.role] }}
                      />
                    </Stack>
                  </ProfileDetailTile>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card>
            <CardHeader>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <KeyRound size={18} />
                Security
              </CardTitle>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Update your password to keep your account secure.
              </Typography>
            </CardHeader>
            <CardContent>
              <Stack spacing={2}>
                {passwordMsg && <Alert severity={passwordMsg.type}>{passwordMsg.text}</Alert>}
                <PasswordField
                  fullWidth
                  size="small"
                  label="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  error={!!currentPasswordError}
                  helperText={currentPasswordError ?? undefined}
                />
                <Divider />
                <PasswordField
                  fullWidth
                  size="small"
                  label="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  error={!!newPasswordError}
                  helperText={newPasswordError ?? undefined}
                />
                <PasswordField
                  fullWidth
                  size="small"
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  error={!!confirmPasswordError}
                  helperText={confirmPasswordError ?? undefined}
                />
                <Box>
                  <Button
                    variant="contained"
                    onClick={handlePasswordUpdate}
                    disabled={savingPassword}
                  >
                    {savingPassword ? "Updating…" : "Update Password"}
                  </Button>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <SidePanel open={editOpen} onClose={() => setEditOpen(false)} width="xs">
        <SidePanelTitle>Edit Profile</SidePanelTitle>
        <SidePanelContent>
          <Stack spacing={2}>
            {profileError && <Alert severity="error">{profileError}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Update your name, email, or profile photo.
            </Typography>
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
                uploadId={user?.id}
                onPhotoChange={(avatar) => setForm((f) => ({ ...f, avatar }))}
                onPhotoRemove={() => setForm((f) => ({ ...f, avatar: "" }))}
              />
            </Box>
            <TextField
              fullWidth
              size="small"
              required
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <TextField
              fullWidth
              size="small"
              required
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              error={!!profileEmailError}
              helperText={profileEmailError ?? undefined}
            />
            <TextField
              fullWidth
              size="small"
              label="Role"
              value={ROLE_LABELS[account.role]}
              disabled
              helperText="Contact an admin to change your role."
            />
          </Stack>
        </SidePanelContent>
        <SidePanelActions>
          <SidePanelFooterButton variant="cancel" onClick={() => setEditOpen(false)}>
            Cancel
          </SidePanelFooterButton>
          <SidePanelFooterButton
            variant="primary"
            onClick={handleSaveProfile}
            disabled={!form.name.trim() || !form.email.trim() || !!profileEmailError || savingProfile}
          >
            {savingProfile ? "Updating…" : "Update"}
          </SidePanelFooterButton>
        </SidePanelActions>
      </SidePanel>
    </>
  );
}
