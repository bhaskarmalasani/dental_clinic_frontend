"use client";

import { useCallback, useMemo } from "react";
import {
  useCreateProductMutation,
  useDeactivateProductMutation,
  useListProductsQuery,
  useUpdateProductMutation,
  type CreateProductInput,
  type ProductsListParams,
  type UpdateProductInput,
} from "@/store/api/productsApi";
import { ApiError, apiErrorFromUnknown } from "@/store/types";
import type { Product } from "@/config/products";

export function useProducts(params?: ProductsListParams) {
  const { data, isLoading: loading, error, refetch, isFetching } = useListProductsQuery(
    params ?? { page: 0, limit: 50 },
  );

  const [createProductMutation] = useCreateProductMutation();
  const [updateProductMutation] = useUpdateProductMutation();
  const [deactivateProductMutation] = useDeactivateProductMutation();

  const products = data?.products ?? [];
  const pagination = data?.pagination;

  const refreshProducts = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const createProduct = useCallback(
    async (input: CreateProductInput) => {
      try {
        return await createProductMutation(input).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [createProductMutation],
  );

  const updateProduct = useCallback(
    async (productId: string, input: UpdateProductInput) => {
      try {
        return await updateProductMutation({ productId, input }).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [updateProductMutation],
  );

  const removeProduct = useCallback(
    async (productId: string) => {
      try {
        await deactivateProductMutation(productId).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [deactivateProductMutation],
  );

  const errorMessage = useMemo(() => {
    if (!error) return null;
    if ("message" in error) return String(error.message);
    return "Failed to load products";
  }, [error]);

  return {
    products,
    pagination,
    loading,
    isFetching,
    error: errorMessage,
    refreshProducts,
    createProduct,
    updateProduct,
    removeProduct,
  };
}

export type { Product };
