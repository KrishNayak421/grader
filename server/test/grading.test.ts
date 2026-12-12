import { describe, expect, it } from "vitest";
import { STUDENTS } from "../src/data";
import { computeGrade, Item } from "../src/grading";

const q = (id: string, status: Item["status"], earned?: number, daysLate = 0): Item => ({
  id, type: "quiz", title: id, possible: 10, status, earned, daysLate,
});
const a = (id: string, status: Item["status"], earned?: number, daysLate = 0): Item => ({
  id, type: "assignment", title: id, possible: 20, status, earned, daysLate,
});

describe("computeGrade", () => {
  it("counts missing as 0 of possible but pending as nothing", () => {
    expect(computeGrade([q("q1", "graded", 8), q("q2", "missing")]).percent).toBeCloseTo(40);
    expect(computeGrade([q("q1", "graded", 8), q("q2", "pending")]).percent).toBeCloseTo(80);
  });

  it("caps the late penalty at 50% of possible points", () => {
    // 20 pts, 6 days late -> 50% cap = 10 off; 18 - 10 = 8 => 40%
    expect(computeGrade([a("a1", "graded", 18, 6)]).percent).toBeCloseTo(40);
    // 30 days late is identical to 5+ days late
    expect(computeGrade([a("a1", "graded", 18, 30)]).percent).toBeCloseTo(40);
    // 2 days late = 20% of 20 = 4 off
    expect(computeGrade([a("a1", "graded", 18, 2)]).percent).toBeCloseTo(70);
  });

  it("floors a late-penalised score at zero", () => {
    expect(computeGrade([a("a1", "graded", 5, 5)]).percent).toBe(0); // 5 - 10 -> 0
  });

  it("returns no grade when nothing counts", () => {
    expect(computeGrade([q("q1", "pending"), a("a1", "pending")]).percent).toBeNull();
    expect(computeGrade([]).percent).toBeNull();
  });

  it("does not drop any quiz", () => {
    const g = computeGrade([q("q1", "graded", 0), q("q2", "graded", 10)]);
    expect(g.percent).toBeCloseTo(50);
  });

  it("student 41 seed: 40%, and 57.14% if Quiz 5 is pending", () => {
    const s = STUDENTS.find((x) => x.id === 41)!;
    expect(computeGrade(s.items).percent).toBeCloseTo(40, 10);
    const alt = s.items.map((i) => (i.id === "q5" ? { ...i, status: "pending" as const } : i));
    expect(computeGrade(alt).percent!).toBeCloseTo(57.142857, 4);
  });
});

describe("seed", () => {
  it("has 45 students, 9 items each, stable ids", () => {
    expect(STUDENTS).toHaveLength(45);
    expect(STUDENTS.map((s) => s.id)).toEqual(Array.from({ length: 45 }, (_, i) => i + 1));
    for (const s of STUDENTS) {
      expect(s.items).toHaveLength(9);
      expect(s.items.filter((i) => i.type === "quiz")).toHaveLength(5);
      expect(s.items.filter((i) => i.type === "assignment")).toHaveLength(3);
      expect(s.items.filter((i) => i.type === "midterm")).toHaveLength(1);
    }
    expect(new Set(STUDENTS.map((s) => s.name)).size).toBe(45);
  });
  it("includes late, missing and pending work", () => {
    const all = STUDENTS.flatMap((s) => s.items);
    expect(all.some((i) => i.status === "missing")).toBe(true);
    expect(all.some((i) => i.status === "pending")).toBe(true);
    expect(all.some((i) => (i.daysLate ?? 0) > 0)).toBe(true);
  });
});
