"use client";

import { useCallback, useMemo } from "react";
import {
  useCreateDentistMutation,
  useDeactivateDentistMutation,
  useListDentistsQuery,
  useUpdateDentistMutation,
  type CreateDentistInput,
  type DentistsListParams,
  type UpdateDentistInput,
} from "@/store/api/dentistsApi";
import { ApiError, apiErrorFromUnknown } from "@/store/types";
import type { Dentist } from "@/types";

export function useDentists(params?: DentistsListParams) {
  const { data, isLoading: loading, error, refetch, isFetching } = useListDentistsQuery(
    params ?? { page: 0, limit: 10 },
  );

  const [createDentistMutation] = useCreateDentistMutation();
  const [updateDentistMutation] = useUpdateDentistMutation();
  const [deactivateDentistMutation] = useDeactivateDentistMutation();

  const dentists = data?.dentists ?? [];
  const pagination = data?.pagination;

  const refreshDentists = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const createDentist = useCallback(
    async (input: CreateDentistInput) => {
      try {
        return await createDentistMutation(input).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [createDentistMutation],
  );

  const updateDentist = useCallback(
    async (dentistId: string, input: UpdateDentistInput) => {
      try {
        return await updateDentistMutation({ dentistId, input }).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [updateDentistMutation],
  );

  const removeDentist = useCallback(
    async (dentistId: string) => {
      try {
        await deactivateDentistMutation(dentistId).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [deactivateDentistMutation],
  );

  const errorMessage = useMemo(() => {
    if (!error) return null;
    if ("message" in error) return String(error.message);
    return "Failed to load dentists";
  }, [error]);

  return {
    dentists,
    pagination,
    loading,
    isFetching,
    error: errorMessage,
    refreshDentists,
    createDentist,
    updateDentist,
    removeDentist,
  };
}

export type { Dentist };
