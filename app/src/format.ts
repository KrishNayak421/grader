import type { ChipKind } from "./theme";
import type { Filter, Item, StudentRow } from "./types";

// Display-only rounding. The server returns unrounded values.
export const pct = (g: number | null) => (g === null ? "No grade yet" : `${Math.round(g * 10) / 10}%`);
const num = (n: number) => `${Math.round(n * 10) / 10}`;

export function summary(s: StudentRow): string {
  const parts: string[] = [];
  if (s.missingCount) parts.push(`${s.missingCount} missing`);
  if (s.pendingCount) parts.push(`${s.pendingCount} awaiting grading`);
  return parts.length ? parts.join(" · ") : "Nothing missing or pending";
}

/** Plain-language status; never relies on colour alone. */
export function itemStatus(i: Item): { kind: ChipKind; label: string; detail: string } {
  if (i.status === "missing") return { kind: "missing", label: "MISSING", detail: `Counts as 0 of ${i.possible}` };
  if (i.status === "pending") return { kind: "pending", label: "AWAITING GRADING", detail: "Not counted yet" };
  const late = i.daysLate ?? 0;
  const score = `${num(i.earned ?? 0)} / ${i.possible}`;
  if (late > 0) {
    return { kind: "late", label: `LATE · ${late} day${late === 1 ? "" : "s"}`, detail: `${score} submitted, ${num(i.adjusted ?? 0)} / ${i.possible} after late penalty` };
  }
  return { kind: "graded", label: "GRADED", detail: score };
}

export const TYPE_LABEL = { quiz: "Quizzes", assignment: "Assignments", midterm: "Midterm" } as const;

const ITEM_TITLE: Record<string, string> = {
  q1: "Quiz 1", q2: "Quiz 2", q3: "Quiz 3", q4: "Quiz 4", q5: "Quiz 5",
  a1: "Assignment 1", a2: "Assignment 2", a3: "Assignment 3", m1: "Midterm",
};

export function describeFilter(f: Filter): string[] {
  const out: string[] = [];
  if (f.q) out.push(`Name contains "${f.q}"`);
  if (f.below !== undefined) out.push(`Grade below ${f.below}%`);
  if (f.missing) out.push(`Missing ${ITEM_TITLE[f.missing] ?? f.missing}`);
  if (f.pending) out.push(`${ITEM_TITLE[f.pending] ?? f.pending} awaiting grading`);
  return out;
}
export const hasFilter = (f: Filter) => describeFilter(f).length > 0;
