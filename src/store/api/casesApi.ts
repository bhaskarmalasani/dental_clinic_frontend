import { API_BASE_URL } from "@/config/api";
import type { CaseFormValues } from "@/lib/cases";
import { normalizeWorkflowTechnicianIdsForSubmit } from "@/lib/cases";
import { baseApi } from "@/store/api/baseApi";
import { notificationInvalidationTags } from "@/store/api/notificationsApi";
import type { CaseAttachment, CaseNote, LabCase, LabLocation } from "@/types";

function serializeCaseNotes(notes?: CaseNote[]) {
  if (!Array.isArray(notes)) return [];
  return notes
    .map((note) => ({
      id: note.id,
      author: note.author ?? "",
      message: note.message.trim(),
      createdAt: note.createdAt || new Date().toISOString(),
    }))
    .filter((note) => note.message);
}

export interface CasesListParams {
  search?: string;
  status?: string;
  priority?: string;
  productId?: string;
  page?: number;
  limit?: number;
  sortBy?: "caseNumber" | "dueDate" | "dateReceived" | "patientName" | "status" | "priority" | "createdAt";
  sortOrder?: "asc" | "desc";
  /** Day calendar — cases with any workflow stage on this date (YYYY-MM-DD). */
  scheduleDate?: string;
}

export interface CasesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CasesListResult {
  cases: LabCase[];
  pagination: CasesPagination;
}

function buildCasesQueryString(params?: CasesListParams): string {
  if (!params) return "?page=1&limit=500";
  const sp = new URLSearchParams();
  const scheduleDate = params.scheduleDate?.trim();
  if (scheduleDate) {
    sp.set("scheduleDate", scheduleDate);
    return `?${sp.toString()}`;
  }
  sp.set("page", String((params.page ?? 0) + 1));
  sp.set("limit", String(params.limit ?? 500));
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.status) sp.set("status", params.status);
  if (params.priority) sp.set("priority", params.priority);
  if (params.productId) sp.set("productId", params.productId);
  if (params.sortBy) sp.set("sortBy", params.sortBy);
  if (params.sortOrder) sp.set("sortOrder", params.sortOrder);
  return `?${sp.toString()}`;
}

export function formValuesToApiBody(
  values: CaseFormValues,
  lab: LabLocation,
  partial?: Partial<LabCase>,
  originalTechnicianIds?: import("@/config/workflow").WorkflowStepTechnicianIds,
) {
  const workflowTechnicianIds =
    originalTechnicianIds != null
      ? normalizeWorkflowTechnicianIdsForSubmit(values.workflowTechnicianIds, originalTechnicianIds)
      : values.workflowTechnicianIds;

  return {
    lab,
    caseNumber: values.caseNumber,
    dentistId: values.dentistId,
    patientName: values.patientName,
    patientPhone: values.patientPhone || undefined,
    patientEmail: values.patientEmail || undefined,
    orderDate: values.orderDate,
    dueDate: values.dueDate,
    fitDate: values.fitDate || undefined,
    priority: values.priority,
    impressionType: values.impressionType || undefined,
    deliveryMethod: values.deliveryMethod,
    trackingNumber:
      values.deliveryMethod === "courier" ? values.trackingNumber.trim() || undefined : undefined,
    redoType: values.redoType,
    patientShadeTaking: values.patientShadeTaking,
    patientShadeDate: values.patientShadeDate || undefined,
    componentsRequired: values.componentsRequired,
    componentsOrdered: values.componentsOrdered,
    workflowTechnicianIds,
    workflowDates: values.workflowDates,
    jobRows: values.jobRows,
    componentRows: values.componentRows,
    dentistNotes: serializeCaseNotes(values.dentistNotes),
    internalNotes: serializeCaseNotes(values.internalNotes),
    status: partial?.status ?? values.status,
  };
}

export const casesApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    listCases: build.query<CasesListResult, CasesListParams | void>({
      query: (params) => `/api/cases${buildCasesQueryString(params ?? undefined)}`,
      providesTags: (result) =>
        result?.cases
          ? [
              ...result.cases.map((c) => ({ type: "Cases" as const, id: c.id })),
              { type: "Cases", id: "LIST" },
            ]
          : [{ type: "Cases", id: "LIST" }],
      transformResponse: (data: { cases: LabCase[]; pagination: CasesPagination }) => data,
    }),
    getCase: build.query<LabCase, string>({
      query: (id) => `/api/cases/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Cases", id }],
      transformResponse: (data: { case: LabCase }) => data.case,
    }),
    createCase: build.mutation<LabCase, ReturnType<typeof formValuesToApiBody>>({
      query: (body) => ({
        url: "/api/cases",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Cases", id: "LIST" },
        { type: "Revenue", id: "SUMMARY" },
        ...notificationInvalidationTags(),
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: created } = await queryFulfilled;
          dispatch(
            casesApi.util.updateQueryData("listCases", { page: 0, limit: 500 }, (draft) => {
              if (!draft) return;
              const index = draft.cases.findIndex((item) => item.id === created.id);
              if (index >= 0) draft.cases[index] = created;
              else draft.cases.unshift(created);
            }),
          );
        } catch {
          /* ignore */
        }
      },
      transformResponse: (data: { case: LabCase }) => data.case,
    }),
    updateCase: build.mutation<LabCase, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => {
        const payload: Record<string, unknown> = { ...body };
        if (Array.isArray(body.dentistNotes)) {
          payload.dentistNotes = serializeCaseNotes(body.dentistNotes as CaseNote[]);
        }
        if (Array.isArray(body.internalNotes)) {
          payload.internalNotes = serializeCaseNotes(body.internalNotes as CaseNote[]);
        }
        return {
          url: `/api/cases/${id}`,
          method: "PATCH",
          body: payload,
        };
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Cases", id },
        { type: "Cases", id: "LIST" },
        { type: "Revenue", id: "SUMMARY" },
        ...notificationInvalidationTags(),
      ],
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data: updated } = await queryFulfilled;
          dispatch(
            casesApi.util.updateQueryData("listCases", { page: 0, limit: 500 }, (draft) => {
              if (!draft) return;
              const index = draft.cases.findIndex((item) => item.id === id);
              if (index >= 0) draft.cases[index] = updated;
            }),
          );
          dispatch(casesApi.util.updateQueryData("getCase", updated.id, () => updated));
          if (updated.caseNumber && updated.caseNumber !== updated.id) {
            dispatch(casesApi.util.updateQueryData("getCase", updated.caseNumber, () => updated));
          }
          if (id !== updated.id) {
            dispatch(casesApi.util.updateQueryData("getCase", id, () => updated));
          }
        } catch {
          /* ignore */
        }
      },
      transformResponse: (data: { case: LabCase }) => data.case,
    }),
    uploadCaseAttachments: build.mutation<CaseAttachment[], { caseId: string; files: File[] }>({
      query: ({ caseId, files }) => {
        const formData = new FormData();
        for (const file of files) {
          formData.append("files", file);
        }
        return {
          url: `/api/cases/${caseId}/attachments`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: (_result, _error, { caseId }) => [
        { type: "Cases", id: caseId },
        { type: "Cases", id: "LIST" },
      ],
      transformResponse: (data: { attachments: CaseAttachment[] }) => data.attachments,
    }),
    deleteCaseAttachment: build.mutation<void, { caseId: string; attachmentId: string }>({
      query: ({ caseId, attachmentId }) => ({
        url: `/api/cases/${caseId}/attachments/${attachmentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { caseId }) => [
        { type: "Cases", id: caseId },
        { type: "Cases", id: "LIST" },
      ],
    }),
    deleteCase: build.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/api/cases/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Cases", id },
        { type: "Cases", id: "LIST" },
        { type: "Revenue", id: "SUMMARY" },
        ...notificationInvalidationTags(),
      ],
    }),
  }),
});

export const {
  useListCasesQuery,
  useGetCaseQuery,
  useCreateCaseMutation,
  useUpdateCaseMutation,
  useUploadCaseAttachmentsMutation,
  useDeleteCaseAttachmentMutation,
  useDeleteCaseMutation,
} = casesApi;

export function caseAttachmentUrl(fileUrl: string): string {
  if (fileUrl.startsWith("http")) return fileUrl;
  return `${API_BASE_URL}${fileUrl}`;
}

export function formatFileSize(bytes?: number): string {
  if (bytes == null || bytes === 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
