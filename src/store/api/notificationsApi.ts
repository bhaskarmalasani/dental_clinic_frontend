import { AUTH_STORAGE_KEY } from "@/store/authStorage";
import { baseApi } from "@/store/api/baseApi";
import type { AppNotification } from "@/types";

function currentUserId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return undefined;
    return (JSON.parse(raw) as { user?: { id: string } }).user?.id;
  } catch {
    return undefined;
  }
}

function notificationCacheKey(endpointName: string, queryArgs: unknown) {
  return `${endpointName}(${currentUserId() ?? "anon"})-${JSON.stringify(queryArgs ?? {})}`;
}

function notificationTags() {
  const userId = currentUserId() ?? "anon";
  return [
    { type: "Notifications" as const, id: `LIST-${userId}` },
    { type: "Notifications" as const, id: `COUNT-${userId}` },
  ];
}

export function notificationInvalidationTags() {
  return notificationTags();
}

export const notificationsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    listNotifications: build.query<
      { notifications: AppNotification[] },
      { unreadOnly?: boolean; readOnly?: boolean; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.unreadOnly) sp.set("unreadOnly", "true");
        if (params?.readOnly) sp.set("readOnly", "true");
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return `/api/notifications${qs ? `?${qs}` : ""}`;
      },
      serializeQueryArgs: ({ endpointName, queryArgs }) => notificationCacheKey(endpointName, queryArgs),
      providesTags: () => notificationTags(),
      transformResponse: (data: { notifications: AppNotification[] }) => data,
    }),
    getUnreadNotificationCount: build.query<{ count: number }, void>({
      query: () => "/api/notifications/unread-count",
      serializeQueryArgs: ({ endpointName, queryArgs }) => notificationCacheKey(endpointName, queryArgs),
      providesTags: () => notificationTags(),
      transformResponse: (data: { count: number }) => data,
    }),
    markNotificationRead: build.mutation<{ notification: AppNotification }, string>({
      query: (id) => ({
        url: `/api/notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: notificationTags,
      transformResponse: (data: { notification: AppNotification }) => data,
    }),
    markNotificationUnread: build.mutation<{ notification: AppNotification }, string>({
      query: (id) => ({
        url: `/api/notifications/${id}/unread`,
        method: "PATCH",
      }),
      invalidatesTags: notificationTags,
      transformResponse: (data: { notification: AppNotification }) => data,
    }),
    markAllNotificationsRead: build.mutation<{ ok: boolean }, void>({
      query: () => ({
        url: "/api/notifications/read-all",
        method: "PATCH",
      }),
      invalidatesTags: notificationTags,
      transformResponse: (data: { ok: boolean }) => data,
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkNotificationUnreadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
