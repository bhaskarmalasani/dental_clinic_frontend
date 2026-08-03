import { baseApi } from "@/store/api/baseApi";
import type { LabConfig, LabProfile, SmtpConfig } from "@/config/lab";

export interface LabSettingsPayload {
  config: LabConfig;
  profile: LabProfile;
  smtp: SmtpConfig;
}

export interface UpdateLabSettingsInput {
  labId: number;
  profile?: LabProfile;
  smtp?: SmtpConfig;
  config?: LabConfig;
}

export const settingsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getSettings: build.query<LabSettingsPayload, number>({
      query: () => "/api/settings",
      providesTags: (_result, _error, labId) => [{ type: "Settings", id: labId }],
    }),
    saveSettings: build.mutation<LabSettingsPayload, UpdateLabSettingsInput>({
      query: ({ labId: _labId, ...body }) => ({
        url: "/api/settings",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { labId }) => [{ type: "Settings", id: labId }],
      async onQueryStarted({ labId }, { dispatch, queryFulfilled }) {
        try {
          const { data: updated } = await queryFulfilled;
          dispatch(
            settingsApi.util.updateQueryData("getSettings", labId, (draft) => {
              draft.config = updated.config ?? draft.config;
              draft.profile = {
                labName: updated.profile?.labName ?? draft.profile.labName,
                logo: updated.profile?.logo ?? draft.profile.logo,
                contactNumber: updated.profile?.contactNumber ?? draft.profile.contactNumber,
                email: updated.profile?.email ?? draft.profile.email,
                address: updated.profile?.address ?? draft.profile.address,
              };
              draft.smtp = {
                host: updated.smtp?.host ?? draft.smtp.host,
                port: updated.smtp?.port ?? draft.smtp.port,
                username: updated.smtp?.username ?? draft.smtp.username,
                password: updated.smtp?.password || draft.smtp.password,
                fromEmail: updated.smtp?.fromEmail ?? draft.smtp.fromEmail,
                fromName: updated.smtp?.fromName ?? draft.smtp.fromName,
                encryption: updated.smtp?.encryption ?? draft.smtp.encryption,
              };
            }),
          );
        } catch {
          /* ignore */
        }
      },
    }),
  }),
});

export const { useGetSettingsQuery, useSaveSettingsMutation } = settingsApi;
