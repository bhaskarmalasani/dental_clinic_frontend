"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { hasLabLogo } from "@/lib/utils";
import {
  DEFAULT_LAB_CONFIG,
  DEFAULT_LAB_PROFILE,
  DEFAULT_SMTP_CONFIG,
  getLabName,
  resolveLabProfileName,
  type LabConfig,
  type LabProfile,
  type SmtpConfig,
} from "@/config/lab";
import { useAuth } from "@/providers/auth-provider";
import { useLabBranding } from "@/providers/lab-branding-provider";
import { useGetSettingsQuery, useSaveSettingsMutation } from "@/store/api/settingsApi";
import type { LabSettingsPayload } from "@/store/api/settingsApi";

interface LabSettingsContextValue {
  config: LabConfig;
  profile: LabProfile;
  smtp: SmtpConfig;
  loaded: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveSettings: (input: {
    profile?: LabProfile;
    smtp?: SmtpConfig;
    config?: LabConfig;
  }) => Promise<LabSettingsPayload>;
  refreshSettings: () => void;
}

const LabSettingsContext = createContext<LabSettingsContextValue | null>(null);

/** Map API profile fields; keep Settings values dynamic (env only as name fallback). */
function normalizeProfile(profile: LabProfile, labId: number): LabProfile {
  return {
    labName: resolveLabProfileName(profile.labName, labId),
    logo: hasLabLogo(profile.logo) ? profile.logo : "",
    contactNumber: profile.contactNumber ?? "",
    email: profile.email ?? "",
    address: profile.address ?? "",
  };
}

function normalizeSmtp(smtp: SmtpConfig | undefined): SmtpConfig {
  return {
    host: smtp?.host ?? "",
    port: typeof smtp?.port === "number" && smtp.port > 0 ? smtp.port : DEFAULT_SMTP_CONFIG.port,
    username: smtp?.username ?? "",
    password: smtp?.password ?? "",
    fromEmail: smtp?.fromEmail ?? "",
    fromName: smtp?.fromName ?? "",
    encryption: smtp?.encryption === "ssl" || smtp?.encryption === "none" ? smtp.encryption : "tls",
  };
}

function normalizePayload(payload: LabSettingsPayload, labId: number): LabSettingsPayload {
  return {
    config: payload.config ?? DEFAULT_LAB_CONFIG,
    profile: normalizeProfile(payload.profile ?? DEFAULT_LAB_PROFILE, labId),
    smtp: normalizeSmtp(payload.smtp),
  };
}

export function LabSettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setBrandingFromProfile } = useLabBranding();
  const labId = user?.lab ?? 0;
  const { data, isLoading, isFetching, isError, error, refetch } = useGetSettingsQuery(labId, {
    skip: !labId,
    refetchOnFocus: false,
    refetchOnReconnect: true,
  });
  const [saveSettingsMutation, { isLoading: saving }] = useSaveSettingsMutation();

  const loaded = !!data;
  const normalized = loaded && data ? normalizePayload(data, labId) : null;
  const config = normalized?.config ?? DEFAULT_LAB_CONFIG;
  const profile =
    normalized?.profile ??
    ({ ...DEFAULT_LAB_PROFILE, labName: getLabName(labId === 1 || labId === 2 ? labId : null) } satisfies LabProfile);
  const smtp = normalized?.smtp ?? DEFAULT_SMTP_CONFIG;

  useEffect(() => {
    if (!loaded || !labId) return;
    setBrandingFromProfile(profile, labId);
    // Branding only needs name + logo; avoid looping on new profile object refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional field deps
  }, [loaded, labId, profile.labName, profile.logo, setBrandingFromProfile]);

  const saveSettings = useCallback(
    async (input: { profile?: LabProfile; smtp?: SmtpConfig; config?: LabConfig }) => {
      if (!labId) throw new Error("No lab selected");
      const saved = await saveSettingsMutation({ labId, ...input }).unwrap();
      const normalizedSaved = normalizePayload(saved, labId);
      setBrandingFromProfile(normalizedSaved.profile, labId);
      return normalizedSaved;
    },
    [labId, saveSettingsMutation, setBrandingFromProfile],
  );

  const refreshSettings = useCallback(() => {
    void refetch();
  }, [refetch]);

  const errorMessage = useMemo(() => {
    if (!isError || !error) return null;
    if ("message" in error) return String(error.message);
    return "Failed to load settings";
  }, [isError, error]);

  const value = useMemo(
    () => ({
      config,
      profile,
      smtp,
      loaded,
      loading: !labId || isLoading || (isFetching && !loaded),
      saving,
      error: errorMessage,
      saveSettings,
      refreshSettings,
    }),
    [config, profile, smtp, loaded, labId, isLoading, isFetching, saving, errorMessage, saveSettings, refreshSettings],
  );

  return <LabSettingsContext.Provider value={value}>{children}</LabSettingsContext.Provider>;
}

export function useLabSettings() {
  const ctx = useContext(LabSettingsContext);
  if (!ctx) throw new Error("useLabSettings must be used within LabSettingsProvider");
  return ctx;
}
