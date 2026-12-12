// Single grading function, used by the REST API and by the chat (/ask) queries.
// See README "Grading assumptions" for the rules implemented here.

export type ItemType = "quiz" | "assignment" | "midterm";
export type Status = "graded" | "missing" | "pending";

export interface Item {
  id: string; // q1..q5, a1..a3, m1
  type: ItemType;
  title: string;
  possible: number;
  status: Status;
  earned?: number; // only when status === "graded"
  daysLate?: number; // only when status === "graded"; 0/undefined = on time
}

export const WEIGHTS: Record<ItemType, number> = { quiz: 0.3, assignment: 0.4, midterm: 0.3 };
export const LATE_PENALTY_PER_DAY = 0.1;
export const LATE_PENALTY_CAP = 0.5;

export interface CategoryResult {
  type: ItemType;
  earned: number;
  possible: number;
  percent: number | null; // null when nothing counted
}

export interface GradeResult {
  percent: number | null; // unrounded 0-100, null = no grade
  categories: CategoryResult[];
}

/** Fraction (0..0.5) of possible points removed for lateness. */
export function latePenaltyFraction(daysLate: number | undefined): number {
  const d = Math.max(0, daysLate ?? 0);
  return Math.min(LATE_PENALTY_CAP, d * LATE_PENALTY_PER_DAY);
}

/** Points an item contributes, or null if it does not count (pending). */
export function countedPoints(item: Item): { earned: number; possible: number } | null {
  if (item.status === "pending") return null;
  if (item.status === "missing") return { earned: 0, possible: item.possible };
  const raw = item.earned ?? 0;
  const penalty = latePenaltyFraction(item.daysLate) * item.possible;
  return { earned: Math.max(0, raw - penalty), possible: item.possible };
}

export function computeGrade(items: Item[]): GradeResult {
  const types: ItemType[] = ["quiz", "assignment", "midterm"];
  const categories: CategoryResult[] = types.map((type) => {
    let earned = 0;
    let possible = 0;
    for (const it of items) {
      if (it.type !== type) continue;
      const c = countedPoints(it);
      if (!c) continue;
      earned += c.earned;
      possible += c.possible;
    }
    return { type, earned, possible, percent: possible > 0 ? (earned / possible) * 100 : null };
  });
  const counted = categories.filter((c) => c.percent !== null);
  if (counted.length === 0) return { percent: null, categories };
  const weightSum = counted.reduce((s, c) => s + WEIGHTS[c.type], 0);
  const percent = counted.reduce((s, c) => s + (WEIGHTS[c.type] * (c.percent as number)) / weightSum, 0);
  return { percent, categories };
}

/** Display-only rounding (2 dp), never used in calculations. */
export function formatPercent(p: number | null): string {
  return p === null ? "No grade yet" : `${p.toFixed(2).replace(/\.?0+$/, "")}%`;
}
