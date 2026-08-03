"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Mail } from "lucide-react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ImageFileUpload } from "@/components/ui/ImageFileUpload";
import { PasswordField } from "@/components/ui/PasswordField";
import type { LabProfile, SmtpConfig } from "@/config/lab";
import { getEmailValidationError, getPhoneValidationError, sanitizePhoneInput } from "@/lib/validation/contact";
import { useLabSettings } from "@/providers/lab-settings-provider";
import { useAuth } from "@/providers/auth-provider";

type SettingsDraft = {
  profile: LabProfile;
  smtp: SmtpConfig;
};

function draftsMatch(a: SettingsDraft, profile: LabProfile, smtp: SmtpConfig) {
  return JSON.stringify(a.profile) === JSON.stringify(profile) && JSON.stringify(a.smtp) === JSON.stringify(smtp);
}

export function SettingsPage() {
  const { user } = useAuth();
  const { profile, smtp, loaded, loading, saving, error, saveSettings, refreshSettings } = useLabSettings();
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isDirty = useMemo(() => {
    if (!draft) return false;
    return !draftsMatch(draft, profile, smtp);
  }, [draft, profile, smtp]);

  useEffect(() => {
    if (!loaded) return;
    if (isDirty) return;
    setDraft({ profile, smtp });
  }, [profile, smtp, isDirty, loaded]);

  useEffect(() => {
    if (!saveMessage) return;
    const timer = setTimeout(() => setSaveMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [saveMessage]);

  const contactNumberError = draft ? getPhoneValidationError(draft.profile.contactNumber) : null;
  const labEmailError = draft ? getEmailValidationError(draft.profile.email) : null;
  const fromEmailError = draft ? getEmailValidationError(draft.smtp.fromEmail) : null;

  const canSave =
    !!draft &&
    !!draft.profile.labName.trim() &&
    !contactNumberError &&
    !labEmailError &&
    !fromEmailError &&
    isDirty &&
    !saving;

  const updateDraftProfile = (partial: Partial<LabProfile>) => {
    setDraft((current) => (current ? { ...current, profile: { ...current.profile, ...partial } } : current));
  };

  const updateDraftSmtp = (partial: Partial<SmtpConfig>) => {
    setDraft((current) => (current ? { ...current, smtp: { ...current.smtp, ...partial } } : current));
  };

  const handleSave = async () => {
    if (!canSave || !draft) return;
    setSaveError(null);
    setSaveMessage(null);

    try {
      const saved = await saveSettings({
        profile: {
          labName: draft.profile.labName.trim(),
          logo: draft.profile.logo,
          contactNumber: draft.profile.contactNumber.trim(),
          email: draft.profile.email.trim(),
          address: draft.profile.address.trim(),
        },
        smtp: {
          host: draft.smtp.host.trim(),
          port: draft.smtp.port,
          username: draft.smtp.username.trim(),
          password: draft.smtp.password,
          fromEmail: draft.smtp.fromEmail.trim(),
          fromName: draft.smtp.fromName.trim(),
          encryption: draft.smtp.encryption,
        },
      });
      // Keep local draft aligned with normalized API values (all fields).
      setDraft({
        profile: saved.profile,
        smtp: {
          ...saved.smtp,
          // API may omit password on response — keep what the user just saved.
          password: saved.smtp.password || draft.smtp.password,
        },
      });
      setSaveMessage("Settings saved.");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  const handleDiscard = () => {
    setDraft({ profile, smtp });
    setSaveError(null);
    setSaveMessage(null);
  };

  if (error && !loaded) {
    return (
      <>
        <PageHeader title="Settings" />
        <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={refreshSettings}>Retry</Button>}>
          {error}
        </Alert>
      </>
    );
  }

  if (loading || !draft) {
    return (
      <>
        <PageHeader title="Settings" />
        <DataLoader centered size="lg" />
      </>
    );
  }

  if (!loaded) {
    return (
      <>
        <PageHeader title="Settings" />
        <Alert severity="warning">Lab settings could not be loaded.</Alert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Settings"
        action={
          <Stack direction="row" spacing={1}>
            {isDirty && (
              <Button variant="outlined" onClick={handleDiscard} disabled={saving}>
                Discard
              </Button>
            )}
            <Button variant="contained" onClick={handleSave} disabled={!canSave}>
              {saving ? "Updating…" : "Update"}
            </Button>
          </Stack>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {saveError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
          {saveError}
        </Alert>
      )}

      {saveMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSaveMessage(null)}>
          {saveMessage}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardHeader>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Building2 size={18} />
                Lab Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Stack spacing={2.5}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "grey.50",
                  }}
                >
                  <ImageFileUpload
                    name={draft.profile.labName}
                    image={draft.profile.logo}
                    size={72}
                    label="Lab logo"
                    hint="PNG or JPG, square works best"
                    uploadScope="labs"
                    uploadId={user?.lab != null ? String(user.lab) : undefined}
                    objectFit="contain"
                    onImageChange={(logo) => updateDraftProfile({ logo })}
                    onImageRemove={() => updateDraftProfile({ logo: "" })}
                  />
                </Box>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Lab Name"
                      value={draft.profile.labName}
                      onChange={(e) => updateDraftProfile({ labName: e.target.value })}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Contact Number"
                      type="tel"
                      value={draft.profile.contactNumber}
                      onChange={(e) => updateDraftProfile({ contactNumber: sanitizePhoneInput(e.target.value) })}
                      error={!!contactNumberError}
                      helperText={contactNumberError ?? undefined}
                      slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Lab Email"
                      type="email"
                      value={draft.profile.email}
                      onChange={(e) => updateDraftProfile({ email: e.target.value })}
                      error={!!labEmailError}
                      helperText={labEmailError ?? undefined}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      size="small"
                      label="Address"
                      value={draft.profile.address}
                      onChange={(e) => updateDraftProfile({ address: e.target.value })}
                    />
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardHeader>
              <CardTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Mail size={18} />
                SMTP / Email
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Stack spacing={2}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 8 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="SMTP Host"
                      value={draft.smtp.host}
                      onChange={(e) => updateDraftSmtp({ host: e.target.value })}
                      placeholder="smtp.gmail.com"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Port"
                      value={draft.smtp.port}
                      onChange={(e) => updateDraftSmtp({ port: Number(e.target.value) })}
                    />
                  </Grid>
                </Grid>
                <TextField
                  fullWidth
                  size="small"
                  select
                  label="Encryption"
                  value={draft.smtp.encryption}
                  onChange={(e) => updateDraftSmtp({ encryption: e.target.value as SmtpConfig["encryption"] })}
                >
                  <MenuItem value="tls">TLS</MenuItem>
                  <MenuItem value="ssl">SSL</MenuItem>
                  <MenuItem value="none">None</MenuItem>
                </TextField>
                <Divider />
                <TextField
                  fullWidth
                  size="small"
                  label="SMTP Username"
                  value={draft.smtp.username}
                  onChange={(e) => updateDraftSmtp({ username: e.target.value })}
                />
                <PasswordField
                  fullWidth
                  size="small"
                  label="SMTP Password"
                  value={draft.smtp.password}
                  onChange={(e) => updateDraftSmtp({ password: e.target.value })}
                  autoComplete="new-password"
                />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="From Email"
                      type="email"
                      value={draft.smtp.fromEmail}
                      onChange={(e) => updateDraftSmtp({ fromEmail: e.target.value })}
                      error={!!fromEmailError}
                      helperText={fromEmailError ?? undefined}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="From Name"
                      value={draft.smtp.fromName}
                      onChange={(e) => updateDraftSmtp({ fromName: e.target.value })}
                    />
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
