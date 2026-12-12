import { API_BASE_URL } from "./config";
import type { Filter, Overview, StudentDetail, StudentsPage } from "./types";

export async function getJson<T>(path: string, timeoutMs = 20000): Promise<T> {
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

export function filterQuery(f: Filter): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.below !== undefined) p.set("below", String(f.below));
  if (f.missing) p.set("missing", f.missing);
  if (f.pending) p.set("pending", f.pending);
  return p.toString();
}

export const fetchStudents = (page: number, filter: Filter = {}) =>
  getJson<StudentsPage>(`/students?page=${page}${filterQuery(filter) ? "&" + filterQuery(filter) : ""}`);
export const fetchOverview = () => getJson<Overview>("/course/overview");
export const fetchStudent = (id: number) => getJson<StudentDetail>(`/students/${id}`, 30000);
