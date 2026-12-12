import { Item, StudentRow } from "./types";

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
export function itemStatus(i: Item): { label: string; detail: string } {
  if (i.status === "missing") return { label: "MISSING", detail: `Counts as 0 of ${i.possible}` };
  if (i.status === "pending") return { label: "AWAITING GRADING", detail: "Not counted yet" };
  const late = i.daysLate ?? 0;
  const score = `${num(i.earned ?? 0)} / ${i.possible}`;
  if (late > 0) {
    return { label: `LATE · ${late} day${late === 1 ? "" : "s"}`, detail: `${score} submitted, ${num(i.adjusted ?? 0)} / ${i.possible} after late penalty` };
  }
  return { label: "GRADED", detail: score };
}

export const TYPE_LABEL = { quiz: "Quizzes", assignment: "Assignments", midterm: "Midterm" } as const;
