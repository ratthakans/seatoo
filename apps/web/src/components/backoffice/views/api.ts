/** Result of a Backoffice call to /api/v1 (cookie session). `error` is the API code, or "offline". */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function callApi<T>(url: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: init?.method ?? "GET",
      cache: "no-store",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: d.error ?? "server_error" };
    return { ok: true, data: d as T };
  } catch {
    return { ok: false, error: "offline" };
  }
}
