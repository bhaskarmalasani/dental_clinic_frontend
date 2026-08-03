import { baseApi } from "@/store/api/baseApi";
import type { RevenuePageData } from "@/lib/revenue";

const revenueTag = { type: "Revenue" as const, id: "SUMMARY" };

export const revenueApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getRevenue: build.query<RevenuePageData, void>({
      query: () => "/api/revenue",
      transformResponse: (data: { revenue: RevenuePageData }) => data.revenue,
      providesTags: [revenueTag],
    }),
  }),
});

export const { useGetRevenueQuery } = revenueApi;
