import { API_BASE_URL } from "./config";
import { StudentsPage } from "./types";

export async function getJson<T>(path: string, timeoutMs = 15000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { signal: ctrl.signal });
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try { msg = (await res.json()).error ?? msg; } catch {}
      throw new Error(msg);
    }
    return (await res.json()) as T;
  } catch (e: any) {
    if (e?.name === "AbortError") throw new Error("Request timed out");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

export const fetchStudents = (page: number) => getJson<StudentsPage>(`/students?page=${page}`);
