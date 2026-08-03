import { baseApi } from "@/store/api/baseApi";
import type { TechDepartment, User, UserRole } from "@/types";

interface ApiUser {
  id: string;
  lab: User["lab"];
  name: string;
  email: string;
  role: UserRole;
  department: TechDepartment | null;
  profilePhotoUrl: string | null;
  active: boolean;
  hoursPerDay?: number;
  workingDays?: number[];
  minWeeklyHours?: number | null;
}

function mapApiUser(apiUser: ApiUser): User {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    role: apiUser.role,
    lab: apiUser.lab,
    department: apiUser.department ?? undefined,
    avatar: apiUser.profilePhotoUrl ?? undefined,
    active: apiUser.active,
    hoursPerDay: apiUser.hoursPerDay,
    workingDays: apiUser.workingDays,
    minWeeklyHours: apiUser.minWeeklyHours,
  };
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  department?: TechDepartment;
  avatar?: string;
  active: boolean;
  hoursPerDay?: number;
  workingDays?: number[];
  minWeeklyHours?: number | null;
}

export interface UpdateUserProfileInput {
  name: string;
  email: string;
  role: UserRole;
  department?: TechDepartment;
  avatar?: string;
  active: boolean;
  hoursPerDay?: number;
  workingDays?: number[];
  minWeeklyHours?: number | null;
}

export interface UpdateUserPasswordInput {
  password: string;
  confirmPassword: string;
}

export type UserSortField = "name" | "email" | "role" | "department" | "active";
export type SortOrder = "asc" | "desc";

export interface UsersListParams {
  search?: string;
  role?: UserRole | "";
  status?: "" | "active" | "inactive";
  department?: TechDepartment | "";
  page?: number;
  limit?: number;
  sortBy?: UserSortField;
  sortOrder?: SortOrder;
}

export interface UsersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UsersListResult {
  users: User[];
  pagination: UsersPagination;
}

function buildUsersQueryString(params?: UsersListParams): string {
  if (!params) return "";
  const sp = new URLSearchParams();

  const search = params.search?.trim();
  if (search) sp.set("search", search);
  if (params.role) sp.set("role", params.role);
  if (params.status) sp.set("status", params.status);
  if (params.department) sp.set("department", params.department);

  const page = (params.page ?? 0) + 1;
  const limit = params.limit ?? 10;
  sp.set("page", String(page));
  sp.set("limit", String(limit));

  if (params.sortBy) sp.set("sortBy", params.sortBy);
  if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function toCreateBody(input: CreateUserInput) {
  return {
    name: input.name,
    email: input.email,
    password: input.password,
    confirmPassword: input.confirmPassword,
    role: input.role,
    ...(input.role === "technician" && input.department
      ? { technicianType: input.department }
      : {}),
    ...(input.role === "technician" && input.hoursPerDay !== undefined
      ? { hoursPerDay: input.hoursPerDay }
      : {}),
    ...(input.role === "technician" && input.workingDays
      ? { workingDays: input.workingDays }
      : {}),
    ...(input.role === "technician" && input.minWeeklyHours !== undefined
      ? { minWeeklyHours: input.minWeeklyHours }
      : {}),
    ...(input.avatar !== undefined ? { profilePhotoUrl: input.avatar || null } : {}),
    active: input.active,
  };
}

const usersListTag = { type: "Users" as const, id: "LIST" };

function usersMutationTags(userId?: string) {
  return userId ? [{ type: "Users" as const, id: userId }, usersListTag] : [usersListTag];
}

function toProfileBody(input: UpdateUserProfileInput) {
  return {
    name: input.name,
    email: input.email,
    role: input.role,
    ...(input.role === "technician" && input.department
      ? { technicianType: input.department }
      : {}),
    ...(input.role === "technician" && input.hoursPerDay !== undefined
      ? { hoursPerDay: input.hoursPerDay }
      : {}),
    ...(input.role === "technician" && input.workingDays
      ? { workingDays: input.workingDays }
      : {}),
    ...(input.role === "technician" && input.minWeeklyHours !== undefined
      ? { minWeeklyHours: input.minWeeklyHours }
      : {}),
    ...(input.avatar !== undefined ? { profilePhotoUrl: input.avatar || null } : {}),
    active: input.active,
  };
}

export const usersApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getUsers: build.query<User[], void>({
      query: () => "/api/users",
      transformResponse: (data: { users: ApiUser[] }) => data.users.map(mapApiUser),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Users" as const, id })),
              { type: "Users", id: "LIST" },
            ]
          : [{ type: "Users", id: "LIST" }],
    }),
    listUsers: build.query<UsersListResult, UsersListParams>({
      query: (params) => `/api/users${buildUsersQueryString(params)}`,
      transformResponse: (data: { users: ApiUser[]; pagination: UsersPagination }) => ({
        users: data.users.map(mapApiUser),
        pagination: data.pagination,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.users.map(({ id }) => ({ type: "Users" as const, id })),
              { type: "Users", id: "LIST" },
            ]
          : [{ type: "Users", id: "LIST" }],
    }),
    createUser: build.mutation<User, CreateUserInput>({
      query: (input) => ({
        url: "/api/users",
        method: "POST",
        body: toCreateBody(input),
      }),
      transformResponse: (data: { user: ApiUser }) => mapApiUser(data.user),
      invalidatesTags: (result) => usersMutationTags(result?.id),
    }),
    updateUserProfile: build.mutation<User, { userId: string; input: UpdateUserProfileInput }>({
      query: ({ userId, input }) => ({
        url: `/api/users/${userId}`,
        method: "PATCH",
        body: toProfileBody(input),
      }),
      transformResponse: (data: { user: ApiUser }) => mapApiUser(data.user),
      invalidatesTags: (_result, _error, { userId }) => usersMutationTags(userId),
    }),
    updateUserPassword: build.mutation<void, { userId: string; input: UpdateUserPasswordInput }>({
      query: ({ userId, input }) => ({
        url: `/api/users/${userId}`,
        method: "PATCH",
        body: input,
      }),
    }),
    deactivateUser: build.mutation<{ id: string }, string>({
      query: (userId) => ({
        url: `/api/users/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, userId) => usersMutationTags(userId),
    }),
  }),
});

export const {
  useGetUsersQuery,
  useListUsersQuery,
  useCreateUserMutation,
  useUpdateUserProfileMutation,
  useUpdateUserPasswordMutation,
  useDeactivateUserMutation,
} = usersApi;
