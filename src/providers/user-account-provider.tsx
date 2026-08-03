"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import {
  useGetProfileQuery,
  useUpdatePasswordMutation,
  useUpdateProfileMutation,
} from "@/store/api/authApi";
import { getPasswordValidationError } from "@/lib/validation/password";
import { needsProfileQuery } from "@/lib/routes/pageData";
import { ApiError, apiErrorMessageFromUnknown } from "@/store/types";
import type { LabLocation, UserRole } from "@/types";

export interface UserAccount {
  name: string;
  email: string;
  role: UserRole;
  lab: LabLocation;
  avatar?: string;
}

interface UserAccountContextValue {
  account: UserAccount;
  loading: boolean;
  savingProfile: boolean;
  savingPassword: boolean;
  error: string | null;
  updateAccount: (partial: Partial<Pick<UserAccount, "name" | "email" | "avatar">>) => Promise<void>;
  changePassword: (current: string, next: string, confirm: string) => Promise<{ ok: boolean; message: string }>;
}

const UserAccountContext = createContext<UserAccountContextValue | null>(null);

export function UserAccountProvider({ children }: { children: ReactNode }) {
  const { user, updateUser } = useAuth();
  const pathname = usePathname();
  const fetchProfile = needsProfileQuery(pathname);
  const { data: profileUser, isLoading, isFetching, error } = useGetProfileQuery(undefined, {
    skip: !user || !fetchProfile,
  });
  const [updateProfileMutation, { isLoading: savingProfile }] = useUpdateProfileMutation();
  const [updatePasswordMutation, { isLoading: savingPassword }] = useUpdatePasswordMutation();

  const activeUser = profileUser ?? user;

  useEffect(() => {
    if (!profileUser) return;
    updateUser({
      name: profileUser.name,
      email: profileUser.email,
      avatar: profileUser.avatar,
    });
  }, [profileUser, updateUser]);

  const account: UserAccount = useMemo(
    () => ({
      name: activeUser?.name ?? "",
      email: activeUser?.email ?? "",
      role: activeUser?.role ?? "technician",
      lab: activeUser?.lab ?? 1,
      avatar: activeUser?.avatar,
    }),
    [activeUser],
  );

  const updateAccount = useCallback(
    async (partial: Partial<Pick<UserAccount, "name" | "email" | "avatar">>) => {
      if (!activeUser) return;

      try {
        const updated = await updateProfileMutation({
          name: (partial.name ?? activeUser.name).trim(),
          email: (partial.email ?? activeUser.email).trim(),
          avatar: partial.avatar !== undefined ? partial.avatar : activeUser.avatar,
        }).unwrap();

        updateUser({
          name: updated.name,
          email: updated.email,
          avatar: updated.avatar,
        });
      } catch (err) {
        throw new ApiError(apiErrorMessageFromUnknown(err));
      }
    },
    [activeUser, updateProfileMutation, updateUser],
  );

  const changePassword = useCallback(
    async (current: string, next: string, confirm: string) => {
      if (!current.trim()) {
        return { ok: false, message: "Current password is required." };
      }

      const validationError = getPasswordValidationError(next, confirm);
      if (validationError) {
        return { ok: false, message: validationError };
      }

      try {
        await updatePasswordMutation({
          currentPassword: current,
          password: next,
          confirmPassword: confirm,
        }).unwrap();
        return { ok: true, message: "Password updated successfully." };
      } catch (err) {
        return { ok: false, message: apiErrorMessageFromUnknown(err) };
      }
    },
    [updatePasswordMutation],
  );

  const errorMessage = useMemo(() => {
    if (!error) return null;
    if ("message" in error) return String(error.message);
    return "Failed to load profile";
  }, [error]);

  if (!user) {
    return null;
  }

  return (
    <UserAccountContext.Provider
      value={{
        account,
        loading: fetchProfile && (isLoading || isFetching),
        savingProfile,
        savingPassword,
        error: errorMessage,
        updateAccount,
        changePassword,
      }}
    >
      {children}
    </UserAccountContext.Provider>
  );
}

export function useUserAccount() {
  const ctx = useContext(UserAccountContext);
  if (!ctx) throw new Error("useUserAccount must be used within UserAccountProvider");
  return ctx;
}
