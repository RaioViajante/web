import createClient from "openapi-fetch";
import type { components, paths } from "./api.generated";

export type Account = components["schemas"]["Me"];

const api = createClient<paths>({
  credentials: "same-origin",
  cache: "no-store",
});

export async function readAccount(
  signal: AbortSignal,
): Promise<Account | null> {
  const { data, response } = await api.GET("/api/me", { signal });
  if (response.status === 401) return null;
  if (response.status === 200 && typeof data?.login === "string" && data.login)
    return data;
  throw new Error("The server did not return an account.");
}

export async function endSession(cookie: string): Promise<void> {
  const csrf = cookie
    .split("; ")
    .find((entry) => entry.startsWith("__Host-listen-csrf="));
  if (!csrf) throw new Error("The sign-out token is unavailable.");
  const { response } = await api.POST("/api/auth/logout", {
    headers: { "X-CSRF-Token": csrf.slice("__Host-listen-csrf=".length) },
  });
  if (response.status !== 204 && response.status !== 401)
    throw new Error("The session could not be ended.");
}
