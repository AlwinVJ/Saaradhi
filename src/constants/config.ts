export const API_BASE_URL: string =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "";
/** With no API URL configured, every service answers from the mock layer. */
export const USE_MOCK = API_BASE_URL === "";
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");
