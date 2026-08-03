"use client";

import { useCallback, useMemo } from "react";
import {
  useCreateUserMutation,
  useDeactivateUserMutation,
  useGetUsersQuery,
  useUpdateUserPasswordMutation,
  useUpdateUserProfileMutation,
  type CreateUserInput,
  type UpdateUserPasswordInput,
  type UpdateUserProfileInput,
} from "@/store/api/usersApi";
import { apiErrorFromUnknown, rtkQueryErrorMessage } from "@/store/types";
import type { User } from "@/types";

function filterTechnicians(users: User[], lab: User["lab"]) {
  return users.filter((u) => u.lab === lab && u.role === "technician" && u.active);
}

function useUserMutationActions() {
  const [createUserMutation] = useCreateUserMutation();
  const [updateUserProfileMutation] = useUpdateUserProfileMutation();
  const [updateUserPasswordMutation] = useUpdateUserPasswordMutation();
  const [deactivateUserMutation] = useDeactivateUserMutation();

  const createUser = useCallback(
    async (input: CreateUserInput) => {
      try {
        return await createUserMutation(input).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [createUserMutation],
  );

  const updateUserProfile = useCallback(
    async (userId: string, input: UpdateUserProfileInput) => {
      try {
        return await updateUserProfileMutation({ userId, input }).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [updateUserProfileMutation],
  );

  const updateUserPassword = useCallback(
    async (userId: string, input: UpdateUserPasswordInput) => {
      try {
        await updateUserPasswordMutation({ userId, input }).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [updateUserPasswordMutation],
  );

  const deactivateUser = useCallback(
    async (userId: string) => {
      try {
        await deactivateUserMutation(userId).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [deactivateUserMutation],
  );

  return { createUser, updateUserProfile, updateUserPassword, deactivateUser };
}

export function useUserMutations() {
  return useUserMutationActions();
}

export function useUsers() {
  const { data: users = [], isLoading: loading, error, refetch } = useGetUsersQuery();
  const { createUser, updateUserProfile, updateUserPassword, deactivateUser } = useUserMutationActions();

  const getTechnicians = useCallback(
    (lab: User["lab"]) => filterTechnicians(users, lab),
    [users],
  );

  const getDigitalTechnicians = useCallback(
    (lab: User["lab"]) => getTechnicians(lab).filter((u) => u.department === "digital"),
    [getTechnicians],
  );

  const getCeramicTechnicians = useCallback(
    (lab: User["lab"]) => getTechnicians(lab).filter((u) => u.department === "ceramic"),
    [getTechnicians],
  );

  const errorMessage = useMemo(
    () => (error ? rtkQueryErrorMessage(error, "Failed to load users") : null),
    [error],
  );

  const refreshUsers = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    users,
    loading,
    error: errorMessage,
    refreshUsers,
    createUser,
    updateUserProfile,
    updateUserPassword,
    deactivateUser,
    getTechnicians,
    getDigitalTechnicians,
    getCeramicTechnicians,
  };
}
