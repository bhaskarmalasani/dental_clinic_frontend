"use client";

import { useCallback, useMemo } from "react";
import {
  useCreateCategoryMutation,
  useDeactivateCategoryMutation,
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from "@/store/api/categoriesApi";
import { PRODUCT_CATEGORY_LABELS, type ProductCategory, type ProductCategoryItem } from "@/config/products";
import { ApiError, apiErrorFromUnknown } from "@/store/types";

export function useCategories(search?: string) {
  const { data: categories = [], isLoading: loading, error, refetch, isFetching } =
    useGetCategoriesQuery(search ? { search } : undefined);

  const [createCategoryMutation] = useCreateCategoryMutation();
  const [updateCategoryMutation] = useUpdateCategoryMutation();
  const [deactivateCategoryMutation] = useDeactivateCategoryMutation();

  const refreshCategories = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const createCategory = useCallback(
    async (input: CreateCategoryInput) => {
      try {
        return await createCategoryMutation(input).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [createCategoryMutation],
  );

  const updateCategory = useCallback(
    async (categoryId: string, input: UpdateCategoryInput) => {
      try {
        return await updateCategoryMutation({ categoryId, input }).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [updateCategoryMutation],
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      try {
        await deactivateCategoryMutation(categoryId).unwrap();
      } catch (err) {
        throw apiErrorFromUnknown(err);
      }
    },
    [deactivateCategoryMutation],
  );

  const getCategoryById = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories],
  );

  const getCategoryName = useCallback(
    (id: string) => {
      const match = categories.find((c) => c.id === id);
      if (match) return match.name;
      if (id in PRODUCT_CATEGORY_LABELS) {
        return PRODUCT_CATEGORY_LABELS[id as ProductCategory];
      }
      return id;
    },
    [categories],
  );

  const errorMessage = useMemo(() => {
    if (!error) return null;
    if ("message" in error) return String(error.message);
    return "Failed to load categories";
  }, [error]);

  return {
    categories: categories as ProductCategoryItem[],
    loading,
    isFetching,
    error: errorMessage,
    refreshCategories,
    createCategory,
    updateCategory,
    removeCategory,
    getCategoryById,
    getCategoryName,
  };
}
