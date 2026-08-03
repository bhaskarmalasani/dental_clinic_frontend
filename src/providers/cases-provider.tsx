"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import {
  formValuesToApiBody,
  useCreateCaseMutation,
  useDeleteCaseAttachmentMutation,
  useListCasesQuery,
  useUpdateCaseMutation,
  useUploadCaseAttachmentsMutation,
} from "@/store/api/casesApi";
import { useListProductsQuery } from "@/store/api/productsApi";
import type { CaseFormValues } from "@/lib/cases";
import { formValuesToCasePatch, resolveCaseWorkloadHours, mapWorkflowTechnicianIdsForForm } from "@/lib/cases";
import type { CaseFormCatalog } from "@/lib/cases";
import type { Product } from "@/config/products";
import { rtkQueryErrorMessage } from "@/store/types";
import { useAuth } from "@/providers/auth-provider";
import type { LabCase } from "@/types";

interface CasesContextValue {
  cases: LabCase[];
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
  /** True when this route loads products via CasesProvider (otherwise pages fetch their own). */
  productsFromProvider: boolean;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  updateCase: (id: string, partial: Partial<LabCase>) => Promise<LabCase | void>;
  addCase: (values: CaseFormValues, catalog: CaseFormCatalog, lab: LabCase["lab"]) => Promise<LabCase>;
  updateCaseFromForm: (
    original: LabCase,
    values: CaseFormValues,
    catalog?: CaseFormCatalog,
  ) => Promise<LabCase | void>;
  uploadCaseAttachments: (caseId: string, files: File[]) => Promise<void>;
  deleteCaseAttachment: (caseId: string, attachmentId: string) => Promise<void>;
}

const CasesContext = createContext<CasesContextValue | null>(null);

export function CasesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { data, isLoading, error, isFetching } = useListCasesQuery(
    { page: 0, limit: 500 },
    {
      skip: !user,
      pollingInterval: 60_000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    },
  );
  const { data: productsData, isLoading: productsLoading, error: productsQueryError } = useListProductsQuery(
    { page: 0, limit: 200 },
    { skip: !user },
  );
  const [createCase] = useCreateCaseMutation();
  const [updateCaseMutation] = useUpdateCaseMutation();
  const [uploadAttachmentsMutation] = useUploadCaseAttachmentsMutation();
  const [deleteAttachmentMutation] = useDeleteCaseAttachmentMutation();

  const products = useMemo(() => productsData?.products ?? [], [productsData?.products]);
  const productsError = useMemo(
    () =>
      productsQueryError ? rtkQueryErrorMessage(productsQueryError, "Failed to load products") : null,
    [productsQueryError],
  );

  const cases = useMemo(
    () => (data?.cases ?? []).map((c) => resolveCaseWorkloadHours(c, products)),
    [data?.cases, products],
  );

  const addCase = useCallback(
    async (values: CaseFormValues, catalog: CaseFormCatalog, lab: LabCase["lab"]) => {
      const body = formValuesToApiBody(values, lab);
      return createCase(body).unwrap();
    },
    [createCase],
  );

  const updateCase = useCallback(
    async (id: string, partial: Partial<LabCase>) => {
      if (Object.keys(partial).length === 0) return;
      return updateCaseMutation({ id, body: partial }).unwrap();
    },
    [updateCaseMutation],
  );

  const updateCaseFromForm = useCallback(
    async (original: LabCase, values: CaseFormValues, catalog?: CaseFormCatalog) => {
      const patch = formValuesToCasePatch(original, values, catalog);
      const originalTechnicianIds = mapWorkflowTechnicianIdsForForm(original);
      const body = formValuesToApiBody(values, original.lab, { ...original, ...patch }, originalTechnicianIds);
      return updateCaseMutation({ id: original.id, body }).unwrap();
    },
    [updateCaseMutation],
  );

  const uploadAttachments = useCallback(
    async (caseId: string, files: File[]) => {
      if (files.length === 0) return;
      await uploadAttachmentsMutation({ caseId, files }).unwrap();
    },
    [uploadAttachmentsMutation],
  );

  const removeAttachment = useCallback(
    async (caseId: string, attachmentId: string) => {
      await deleteAttachmentMutation({ caseId, attachmentId }).unwrap();
    },
    [deleteAttachmentMutation],
  );

  const value = useMemo(
    () => ({
      cases,
      products,
      productsLoading,
      productsError,
      productsFromProvider: true,
      loading: isLoading,
      refreshing: isFetching && !isLoading,
      error: error ? rtkQueryErrorMessage(error, "Failed to load cases") : null,
      updateCase,
      addCase,
      updateCaseFromForm,
      uploadCaseAttachments: uploadAttachments,
      deleteCaseAttachment: removeAttachment,
    }),
    [
      cases,
      products,
      productsLoading,
      productsError,
      isLoading,
      isFetching,
      error,
      updateCase,
      addCase,
      updateCaseFromForm,
      uploadAttachments,
      removeAttachment,
    ],
  );

  if (!user) return null;

  return <CasesContext.Provider value={value}>{children}</CasesContext.Provider>;
}

export function useCases() {
  const ctx = useContext(CasesContext);
  if (!ctx) throw new Error("useCases must be used within CasesProvider");
  return ctx;
}
