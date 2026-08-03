import { API_BASE_URL } from "@/config/api";

export type { ImageUploadScope } from "@/store/api/uploadsApi";

/** Resolve a stored path or absolute URL for use in img src. */
export function mediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http") || url.startsWith("data:")) return url;
  return `${API_BASE_URL}${url}`;
}
