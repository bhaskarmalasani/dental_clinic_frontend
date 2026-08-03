import { baseApi } from "@/store/api/baseApi";
import type { Product, ProductStepDays } from "@/config/products";
import { DEFAULT_SCHEDULE_COLOR, normalizeScheduleColor } from "@/lib/products/scheduleColor";

interface ApiProduct {
  id: string;
  name: string;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    imageUrl?: string | null;
  };
  price: number;
  ceramicPerUnit: boolean;
  modelHours: number;
  designHours: number;
  manufacturingHours: number;
  ceramicHours: number;
  qualityCheckHours: number;
  modelToDesignDays: number;
  designToManufacturingDays: number;
  manufacturingToCeramicDays: number;
  ceramicToQcDays: number;
  qcToDeliveryDays: number;
  active: boolean;
  scheduleColor?: string | null;
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toDay(value: unknown, fallback = 1): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function mapApiProduct(api: ApiProduct): Product {
  return {
    id: api.id,
    name: api.name,
    category: api.categoryId ?? api.category?.id ?? "",
    categoryName: api.category?.name,
    price: toNumber(api.price),
    ceramicPerUnit: api.ceramicPerUnit,
    modelHours: toNumber(api.modelHours),
    designHours: toNumber(api.designHours),
    manufacturingHours: toNumber(api.manufacturingHours),
    ceramicHours: toNumber(api.ceramicHours),
    qualityCheckHours: toNumber(api.qualityCheckHours),
    modelToDesignDays: toDay(api.modelToDesignDays),
    designToManufacturingDays: toDay(api.designToManufacturingDays),
    manufacturingToCeramicDays: toDay(api.manufacturingToCeramicDays),
    ceramicToQcDays: toDay(api.ceramicToQcDays),
    qcToDeliveryDays: toDay(api.qcToDeliveryDays),
    scheduleColor: api.scheduleColor ?? null,
  };
}

export interface CreateProductInput {
  name: string;
  category: string;
  price: number;
  ceramicPerUnit?: boolean;
  modelHours: number;
  designHours: number;
  manufacturingHours: number;
  ceramicHours: number;
  qualityCheckHours: number;
  modelToDesignDays: number;
  designToManufacturingDays: number;
  manufacturingToCeramicDays: number;
  ceramicToQcDays: number;
  qcToDeliveryDays: number;
  scheduleColor?: string | null;
}

export interface UpdateProductInput extends CreateProductInput {}

export interface ProductsListParams {
  search?: string;
  categoryId?: string;
  page?: number;
  limit?: number;
  sortBy?: "name" | "price" | "categoryId" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface ProductsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductsListResult {
  products: Product[];
  pagination: ProductsPagination;
}

function buildProductsQueryString(params?: ProductsListParams): string {
  if (!params) return "";
  const sp = new URLSearchParams();

  const search = params.search?.trim();
  if (search) sp.set("search", search);
  if (params.categoryId) sp.set("categoryId", params.categoryId);

  const page = (params.page ?? 0) + 1;
  const limit = params.limit ?? 10;
  sp.set("page", String(page));
  sp.set("limit", String(limit));

  if (params.sortBy) sp.set("sortBy", params.sortBy);
  if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

const productsListTag = { type: "Products" as const, id: "LIST" };

function productsMutationTags(productId?: string) {
  return productId
    ? [{ type: "Products" as const, id: productId }, productsListTag]
    : [productsListTag];
}

function toProductBody(input: CreateProductInput | UpdateProductInput) {
  return {
    name: input.name,
    categoryId: input.category,
    price: input.price,
    ceramicPerUnit: input.ceramicPerUnit ?? false,
    modelHours: input.modelHours,
    designHours: input.designHours,
    manufacturingHours: input.manufacturingHours,
    ceramicHours: input.ceramicHours,
    qualityCheckHours: input.qualityCheckHours,
    modelToDesignDays: input.modelToDesignDays,
    designToManufacturingDays: input.designToManufacturingDays,
    manufacturingToCeramicDays: input.manufacturingToCeramicDays,
    ceramicToQcDays: input.ceramicToQcDays,
    qcToDeliveryDays: input.qcToDeliveryDays,
    scheduleColor: input.scheduleColor ?? normalizeScheduleColor(DEFAULT_SCHEDULE_COLOR),
  };
}

export const productsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({
      query: () => "/api/products",
      transformResponse: (data: { products: ApiProduct[] }) => data.products.map(mapApiProduct),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Products" as const, id })),
              productsListTag,
            ]
          : [productsListTag],
    }),
    listProducts: build.query<ProductsListResult, ProductsListParams>({
      query: (params) => `/api/products${buildProductsQueryString(params)}`,
      transformResponse: (data: { products: ApiProduct[]; pagination: ProductsPagination }) => ({
        products: data.products.map(mapApiProduct),
        pagination: data.pagination,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.products.map(({ id }) => ({ type: "Products" as const, id })),
              productsListTag,
            ]
          : [productsListTag],
    }),
    createProduct: build.mutation<Product, CreateProductInput>({
      query: (input) => ({
        url: "/api/products",
        method: "POST",
        body: toProductBody(input),
      }),
      transformResponse: (data: { product: ApiProduct }) => mapApiProduct(data.product),
      invalidatesTags: (result) => productsMutationTags(result?.id),
    }),
    updateProduct: build.mutation<Product, { productId: string; input: UpdateProductInput }>({
      query: ({ productId, input }) => ({
        url: `/api/products/${productId}`,
        method: "PATCH",
        body: toProductBody(input),
      }),
      transformResponse: (data: { product: ApiProduct }) => mapApiProduct(data.product),
      invalidatesTags: (_result, _error, { productId }) => productsMutationTags(productId),
    }),
    deactivateProduct: build.mutation<{ id: string }, string>({
      query: (productId) => ({
        url: `/api/products/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, productId) => productsMutationTags(productId),
    }),
  }),
});

export const {
  useGetProductsQuery,
  useListProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeactivateProductMutation,
} = productsApi;
