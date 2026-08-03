/**
 * Redux store — public entry point.
 * Import from `@/store` in app code; avoid deep paths unless extending the store.
 */
export { ApiError, type ApiQueryError, type ApiResponse, rtkQueryErrorMessage } from "@/store/types";
export { baseApi } from "@/store/api/baseApi";
export {
  usersApi,
  useGetUsersQuery,
  useListUsersQuery,
  useCreateUserMutation,
  useUpdateUserProfileMutation,
  useUpdateUserPasswordMutation,
  useDeactivateUserMutation,
  type CreateUserInput,
  type UpdateUserProfileInput,
  type UpdateUserPasswordInput,
  type UsersListParams,
  type UsersListResult,
  type UserSortField,
  type SortOrder,
} from "@/store/api/usersApi";
export { makeStore, type AppStore, type AppDispatch, type RootState } from "@/store/store";
export { useAppDispatch, useAppSelector } from "@/store/hooks";
export { StoreProvider } from "@/store/provider";
export { useUsers, useUserMutations } from "@/store/hooks/useUsers";
export { useCategories } from "@/store/hooks/useCategories";
export { useProducts } from "@/store/hooks/useProducts";
export { useDentists } from "@/store/hooks/useDentists";
export {
  categoriesApi,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeactivateCategoryMutation,
  type CreateCategoryInput,
  type UpdateCategoryInput,
  type CategoriesListParams,
  type CategoryRecord,
} from "@/store/api/categoriesApi";
export {
  productsApi,
  useListProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeactivateProductMutation,
  type CreateProductInput,
  type UpdateProductInput,
  type ProductsListParams,
  type ProductsListResult,
} from "@/store/api/productsApi";
export {
  dentistsApi,
  useListDentistsQuery,
  useCreateDentistMutation,
  useUpdateDentistMutation,
  useDeactivateDentistMutation,
  type CreateDentistInput,
  type UpdateDentistInput,
  type DentistsListParams,
  type DentistsListResult,
} from "@/store/api/dentistsApi";
export {
  settingsApi,
  useGetSettingsQuery,
  useSaveSettingsMutation,
  type LabSettingsPayload,
  type UpdateLabSettingsInput,
} from "@/store/api/settingsApi";
export {
  authApi,
  useLoginMutation,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useUpdateProfileMutation,
  useUpdatePasswordMutation,
  useForgotPasswordMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
  type LoginInput,
  type LoginResult,
  type UpdateMyProfileInput,
  type UpdateMyPasswordInput,
  type ForgotPasswordInput,
  type VerifyOtpInput,
  type ResetPasswordInput,
} from "@/store/api/authApi";
export {
  casesApi,
  useListCasesQuery,
  useGetCaseQuery,
  useCreateCaseMutation,
  useUpdateCaseMutation,
  useUploadCaseAttachmentsMutation,
  useDeleteCaseAttachmentMutation,
  useDeleteCaseMutation,
  formValuesToApiBody,
  caseAttachmentUrl,
  formatFileSize,
  type CasesListParams,
  type CasesListResult,
  type CasesPagination,
} from "@/store/api/casesApi";
export {
  revenueApi,
  useGetRevenueQuery,
} from "@/store/api/revenueApi";
export {
  uploadsApi,
  useUploadImageMutation,
  type ImageUploadScope,
  type UploadImageInput,
} from "@/store/api/uploadsApi";
export {
  availabilityApi,
  useListAvailabilityQuery,
  useCreateAvailabilityMutation,
  useUpdateAvailabilityMutation,
  useDeleteAvailabilityMutation,
  type AvailabilityListParams,
  type CreateAvailabilityInput,
  type UpdateAvailabilityInput,
} from "@/store/api/availabilityApi";
