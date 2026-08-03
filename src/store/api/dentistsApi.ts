import { baseApi } from "@/store/api/baseApi";
import type { Dentist } from "@/types";

interface ApiDentist {
  id: string;
  labId: number;
  location: number;
  name: string;
  practiceName: string;
  contactPerson: string;
  phone: string;
  email: string;
  profilePhotoUrl: string | null;
  active: boolean;
}

function mapApiDentist(api: ApiDentist): Dentist {
  return {
    id: api.id,
    name: api.name,
    practiceName: api.practiceName,
    contactPerson: api.contactPerson,
    phone: api.phone,
    email: api.email,
    avatar: api.profilePhotoUrl ?? undefined,
    location: api.labId === 2 ? 2 : 1,
  };
}

export interface CreateDentistInput {
  name: string;
  practiceName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  avatar?: string;
}

export interface UpdateDentistInput extends CreateDentistInput {}

export interface DentistsListParams {
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: "name" | "practiceName" | "email" | "phone" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface DentistsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DentistsListResult {
  dentists: Dentist[];
  pagination: DentistsPagination;
}

function toCreateBody(input: CreateDentistInput) {
  return {
    name: input.name,
    practiceName: input.practiceName,
    ...(input.contactPerson !== undefined ? { contactPerson: input.contactPerson } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
    ...(input.avatar ? { profilePhotoUrl: input.avatar } : {}),
  };
}

function toUpdateBody(input: UpdateDentistInput) {
  return {
    name: input.name,
    practiceName: input.practiceName,
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
    ...(input.avatar !== undefined ? { profilePhotoUrl: input.avatar || null } : {}),
  };
}

function buildDentistsQueryString(params?: DentistsListParams): string {
  if (!params) return "";
  const sp = new URLSearchParams();

  const search = params.search?.trim();
  if (search) sp.set("search", search);

  const page = (params.page ?? 0) + 1;
  const limit = params.limit ?? 10;
  sp.set("page", String(page));
  sp.set("limit", String(limit));

  if (params.sortBy) sp.set("sortBy", params.sortBy);
  if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

const dentistsListTag = { type: "Dentists" as const, id: "LIST" };

function dentistsMutationTags(dentistId?: string) {
  return dentistId
    ? [{ type: "Dentists" as const, id: dentistId }, dentistsListTag]
    : [dentistsListTag];
}

export const dentistsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getDentists: build.query<Dentist[], void>({
      query: () => "/api/dentists",
      transformResponse: (data: { dentists: ApiDentist[] }) => data.dentists.map(mapApiDentist),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Dentists" as const, id })),
              dentistsListTag,
            ]
          : [dentistsListTag],
    }),
    listDentists: build.query<DentistsListResult, DentistsListParams>({
      query: (params) => `/api/dentists${buildDentistsQueryString(params)}`,
      transformResponse: (data: { dentists: ApiDentist[]; pagination: DentistsPagination }) => ({
        dentists: data.dentists.map(mapApiDentist),
        pagination: data.pagination,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.dentists.map(({ id }) => ({ type: "Dentists" as const, id })),
              dentistsListTag,
            ]
          : [dentistsListTag],
    }),
    createDentist: build.mutation<Dentist, CreateDentistInput>({
      query: (input) => ({
        url: "/api/dentists",
        method: "POST",
        body: toCreateBody(input),
      }),
      transformResponse: (data: { dentist: ApiDentist }) => mapApiDentist(data.dentist),
      invalidatesTags: (result) => dentistsMutationTags(result?.id),
    }),
    updateDentist: build.mutation<Dentist, { dentistId: string; input: UpdateDentistInput }>({
      query: ({ dentistId, input }) => ({
        url: `/api/dentists/${dentistId}`,
        method: "PATCH",
        body: toUpdateBody(input),
      }),
      transformResponse: (data: { dentist: ApiDentist }) => mapApiDentist(data.dentist),
      invalidatesTags: (_result, _error, { dentistId }) => dentistsMutationTags(dentistId),
    }),
    deactivateDentist: build.mutation<{ id: string }, string>({
      query: (dentistId) => ({
        url: `/api/dentists/${dentistId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, dentistId) => dentistsMutationTags(dentistId),
    }),
  }),
});

export const {
  useGetDentistsQuery,
  useListDentistsQuery,
  useCreateDentistMutation,
  useUpdateDentistMutation,
  useDeactivateDentistMutation,
} = dentistsApi;
