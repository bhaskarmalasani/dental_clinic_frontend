import { baseApi } from "@/store/api/baseApi";
import type { TechDepartment, User, UserRole } from "@/types";

interface ApiAuthUser {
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

function mapAuthUser(apiUser: ApiAuthUser): User {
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

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: User;
}

export interface UpdateMyProfileInput {
  name: string;
  email: string;
  avatar?: string;
}

export interface UpdateMyPasswordInput {
  currentPassword: string;
  password: string;
  confirmPassword: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface VerifyOtpInput {
  email: string;
  otp: string;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
}

const profileTag = { type: "Profile" as const, id: "CURRENT" };

export const authApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    login: build.mutation<LoginResult, LoginInput>({
      query: (body) => ({
        url: "/api/auth/login",
        method: "POST",
        body,
      }),
      transformResponse: (data: { token: string; user: ApiAuthUser }) => ({
        token: data.token,
        user: mapAuthUser(data.user),
      }),
    }),
    getProfile: build.query<User, void>({
      query: () => "/api/auth/profile",
      transformResponse: (data: { user: ApiAuthUser }) => mapAuthUser(data.user),
      providesTags: [profileTag],
    }),
    updateProfile: build.mutation<User, UpdateMyProfileInput>({
      query: (body) => ({
        url: "/api/auth/profile",
        method: "PATCH",
        body: {
          name: body.name,
          email: body.email,
          profilePhotoUrl: body.avatar !== undefined ? body.avatar || null : null,
        },
      }),
      transformResponse: (data: { user: ApiAuthUser }) => mapAuthUser(data.user),
      invalidatesTags: [profileTag],
    }),
    updatePassword: build.mutation<void, UpdateMyPasswordInput>({
      query: (body) => ({
        url: "/api/auth/password",
        method: "PATCH",
        body,
      }),
    }),
    forgotPassword: build.mutation<void, ForgotPasswordInput>({
      query: (body) => ({
        url: "/api/auth/forgot-password",
        method: "POST",
        body: { email: body.email.trim() },
      }),
    }),
    verifyOtp: build.mutation<void, VerifyOtpInput>({
      query: (body) => ({
        url: "/api/auth/verify-otp",
        method: "POST",
        body: { email: body.email.trim(), otp: body.otp.trim() },
      }),
    }),
    resetPassword: build.mutation<void, ResetPasswordInput>({
      query: (body) => ({
        url: "/api/auth/reset-password",
        method: "POST",
        body: {
          email: body.email.trim(),
          otp: body.otp.trim(),
          password: body.password,
          confirmPassword: body.confirmPassword,
        },
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useUpdateProfileMutation,
  useUpdatePasswordMutation,
  useForgotPasswordMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
} = authApi;
