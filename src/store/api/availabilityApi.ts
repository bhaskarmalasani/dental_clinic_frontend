import { baseApi } from "@/store/api/baseApi";
import type { AvailabilityType, TechnicianAvailabilityEvent } from "@/types";

export interface AvailabilityListParams {
  from: string;
  to: string;
  userId?: string;
  type?: AvailabilityType;
}

export interface CreateAvailabilityInput {
  type: AvailabilityType;
  userId?: string | null;
  startDate: string;
  endDate?: string;
  hours?: number;
  reason?: string;
}

export interface UpdateAvailabilityInput {
  type?: AvailabilityType;
  startDate?: string;
  endDate?: string;
  hours?: number | null;
  reason?: string;
}

const availabilityListTag = { type: "Availability" as const, id: "LIST" };

export const availabilityApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    listAvailability: build.query<TechnicianAvailabilityEvent[], AvailabilityListParams>({
      query: (params) => {
        const sp = new URLSearchParams();
        sp.set("from", params.from);
        sp.set("to", params.to);
        if (params.userId) sp.set("userId", params.userId);
        if (params.type) sp.set("type", params.type);
        return `/api/availability?${sp.toString()}`;
      },
      transformResponse: (data: { events: TechnicianAvailabilityEvent[] }) => data.events,
      providesTags: (result) =>
        result
          ? [
              ...result.map((e) => ({ type: "Availability" as const, id: String(e.id) })),
              availabilityListTag,
            ]
          : [availabilityListTag],
    }),
    createAvailability: build.mutation<TechnicianAvailabilityEvent, CreateAvailabilityInput>({
      query: (body) => ({
        url: "/api/availability",
        method: "POST",
        body,
      }),
      transformResponse: (data: { event: TechnicianAvailabilityEvent }) => data.event,
      invalidatesTags: [availabilityListTag],
    }),
    updateAvailability: build.mutation<
      TechnicianAvailabilityEvent,
      { id: number; input: UpdateAvailabilityInput }
    >({
      query: ({ id, input }) => ({
        url: `/api/availability/${id}`,
        method: "PATCH",
        body: input,
      }),
      transformResponse: (data: { event: TechnicianAvailabilityEvent }) => data.event,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Availability", id: String(id) },
        availabilityListTag,
      ],
    }),
    deleteAvailability: build.mutation<{ id: number }, number>({
      query: (id) => ({
        url: `/api/availability/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, id) => [{ type: "Availability", id: String(id) }, availabilityListTag],
    }),
  }),
});

export const {
  useListAvailabilityQuery,
  useCreateAvailabilityMutation,
  useUpdateAvailabilityMutation,
  useDeleteAvailabilityMutation,
} = availabilityApi;
