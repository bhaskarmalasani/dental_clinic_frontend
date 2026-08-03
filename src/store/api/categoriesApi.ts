import { baseApi } from "@/store/api/baseApi";
import type { ProductCategoryItem } from "@/config/products";

interface ApiCategory {
  id: string;
  name: string;
  imageUrl: string | null;
  active: boolean;
  productCount?: number;
}

export interface CategoryRecord extends ProductCategoryItem {
  productCount?: number;
  active?: boolean;
}

function mapApiCategory(api: ApiCategory): CategoryRecord {
  return {
    id: api.id,
    name: api.name,
    image: api.imageUrl ?? undefined,
    productCount: api.productCount,
    active: api.active,
  };
}

export interface CreateCategoryInput {
  name: string;
  image?: string;
}

export interface UpdateCategoryInput {
  name: string;
  image?: string;
}

export interface CategoriesListParams {
  search?: string;
}

function buildCategoriesQueryString(params?: CategoriesListParams): string {
  if (!params?.search?.trim()) return "";
  return `?search=${encodeURIComponent(params.search.trim())}`;
}

const categoriesListTag = { type: "Categories" as const, id: "LIST" };

function categoriesMutationTags(categoryId?: string) {
  return categoryId
    ? [{ type: "Categories" as const, id: categoryId }, categoriesListTag]
    : [categoriesListTag];
}

export const categoriesApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getCategories: build.query<CategoryRecord[], CategoriesListParams | void>({
      query: (params) => `/api/categories${buildCategoriesQueryString(params ?? undefined)}`,
      transformResponse: (data: { categories: ApiCategory[] }) =>
        data.categories.map(mapApiCategory),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Categories" as const, id })),
              categoriesListTag,
            ]
          : [categoriesListTag],
    }),
    createCategory: build.mutation<CategoryRecord, CreateCategoryInput>({
      query: (input) => ({
        url: "/api/categories",
        method: "POST",
        body: {
          name: input.name,
          ...(input.image ? { imageUrl: input.image } : {}),
        },
      }),
      transformResponse: (data: { category: ApiCategory }) => mapApiCategory(data.category),
      invalidatesTags: (result) => categoriesMutationTags(result?.id),
    }),
    updateCategory: build.mutation<CategoryRecord, { categoryId: string; input: UpdateCategoryInput }>({
      query: ({ categoryId, input }) => ({
        url: `/api/categories/${categoryId}`,
        method: "PATCH",
        body: {
          name: input.name,
          ...(input.image !== undefined ? { imageUrl: input.image || null } : {}),
        },
      }),
      transformResponse: (data: { category: ApiCategory }) => mapApiCategory(data.category),
      invalidatesTags: (_result, _error, { categoryId }) => categoriesMutationTags(categoryId),
    }),
    deactivateCategory: build.mutation<{ id: string }, string>({
      query: (categoryId) => ({
        url: `/api/categories/${categoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, categoryId) => categoriesMutationTags(categoryId),
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeactivateCategoryMutation,
} = categoriesApi;
