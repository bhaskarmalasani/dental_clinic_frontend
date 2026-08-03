/** Backend base URL — matches Postman collection `baseUrl` variable. */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

/** Browsers block HTTP API calls from an HTTPS page (mixed content). */
if (
  typeof window !== "undefined" &&
  window.location.protocol === "https:" &&
  API_BASE_URL.startsWith("http:")
) {
  console.error(
    `[API] Mixed content: page is HTTPS but NEXT_PUBLIC_API_BASE_URL is "${API_BASE_URL}". Use https:// (same domain via nginx), then rebuild.`,
  );
}
