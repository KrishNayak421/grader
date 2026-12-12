// Read-only queries over all 45 records. Shared by REST endpoints and /ask.
import { ITEM_IDS, ITEM_TITLES, STUDENTS, Student } from "./data";
import { computeGrade, countedPoints, Item } from "./grading";

export interface Filter {
  q?: string; // name substring
  below?: number; // grade strictly below this percent (students with no grade excluded)
  missing?: string; // item id that is missing
  pending?: string; // item id awaiting grading
}

export function isItemId(v: unknown): v is string {
  return typeof v === "string" && ITEM_IDS.includes(v);
}

export function gradeOf(s: Student): number | null {
  return computeGrade(s.items).percent;
}

export function applyFilter(f: Filter, list: readonly Student[] = STUDENTS): Student[] {
  const q = f.q?.trim().toLowerCase();
  return list.filter((s) => {
    if (q && !s.name.toLowerCase().includes(q)) return false;
    if (f.below !== undefined) {
      const g = gradeOf(s);
      if (g === null || !(g < f.below)) return false;
    }
    if (f.missing && !s.items.some((i) => i.id === f.missing && i.status === "missing")) return false;
    if (f.pending && !s.items.some((i) => i.id === f.pending && i.status === "pending")) return false;
    return true;
  });
}

export function rowOf(s: Student) {
  return {
    id: s.id,
    name: s.name,
    grade: gradeOf(s),
    missingCount: s.items.filter((i) => i.status === "missing").length,
    pendingCount: s.items.filter((i) => i.status === "pending").length,
    // adjusted = earned points after late penalty (null while awaiting grading), so clients never re-implement grading
    items: s.items.map((i) => ({ ...i, adjusted: countedPoints(i)?.earned ?? null })),
  };
}

export function detailOf(s: Student) {
  const g = computeGrade(s.items);
  const pick = (st: Item["status"]) => s.items.filter((i) => i.status === st);
  return {
    ...rowOf(s),
    categories: g.categories,
    missingItems: pick("missing"),
    pendingItems: pick("pending"),
    lateItems: s.items.filter((i) => i.status === "graded" && (i.daysLate ?? 0) > 0),
  };
}

export function overview() {
  const grades = STUDENTS.map(gradeOf);
  const graded = grades.filter((g): g is number => g !== null);
  const all = STUDENTS.flatMap((s) => s.items);
  const count = (st: Item["status"]) => all.filter((i) => i.status === st).length;
  const studentsWith = (st: Item["status"]) => STUDENTS.filter((s) => s.items.some((i) => i.status === st)).length;
  return {
    studentCount: STUDENTS.length,
    gradedStudentCount: graded.length,
    classAverage: graded.length ? graded.reduce((a, b) => a + b, 0) / graded.length : null,
    belowSixtyCount: graded.filter((g) => g < 60).length,
    missingItemCount: count("missing"),
    missingStudentCount: studentsWith("missing"),
    pendingItemCount: count("pending"),
    pendingStudentCount: studentsWith("pending"),
  };
}

export function findStudentById(id: number): Student | undefined {
  return Number.isInteger(id) ? STUDENTS.find((s) => s.id === id) : undefined;
}

export type Resolution =
  | { kind: "found"; student: Student }
  | { kind: "ambiguous"; candidates: Student[] }
  | { kind: "none" };

/** Resolve a typed name: exact full name wins; otherwise every query word must prefix a name word. */
export function resolveStudentName(query: string): Resolution {
  const q = query.trim().toLowerCase();
  if (!q) return { kind: "none" };
  const exact = STUDENTS.filter((s) => s.name.toLowerCase() === q);
  if (exact.length === 1) return { kind: "found", student: exact[0] };
  const words = q.split(/\s+/);
  const hits = STUDENTS.filter((s) => {
    const nw = s.name.toLowerCase().split(/\s+/);
    return words.every((w) => nw.some((n) => n.startsWith(w)));
  });
  if (hits.length === 1) return { kind: "found", student: hits[0] };
  if (hits.length > 1) return { kind: "ambiguous", candidates: hits };
  return { kind: "none" };
}

export { ITEM_TITLES, ITEM_IDS };

