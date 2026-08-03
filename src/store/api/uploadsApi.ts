import { baseApi } from "@/store/api/baseApi";

export type ImageUploadScope = "labs" | "users" | "dentists" | "categories" | "temp";

export interface UploadImageInput {
  file: File;
  scope: ImageUploadScope;
  entityId?: string;
}

export const uploadsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    uploadImage: build.mutation<string, UploadImageInput>({
      query: ({ file, scope, entityId }) => {
        const params = new URLSearchParams({ scope });
        if (entityId) params.set("id", entityId);

        const formData = new FormData();
        formData.append("file", file);

        return {
          url: `/api/uploads/image?${params.toString()}`,
          method: "POST",
          body: formData,
        };
      },
      transformResponse: (data: { url: string }) => data.url,
    }),
  }),
});

export const { useUploadImageMutation } = uploadsApi;
