import { Item } from "./grading";

export interface Student {
  id: number;
  name: string;
  items: Item[];
}

const FIRST = ["Maya", "Liam", "Noor", "Aiden", "Priya", "Mateo", "Zoe", "Omar", "Chloe", "Kenji",
  "Amara", "Lucas", "Sofia", "Ravi", "Hannah", "Diego", "Leila", "Ethan", "Mei", "Jonas",
  "Isla", "Tariq", "Nina", "Felix", "Anika", "Caleb", "Yara", "Oscar", "Selin", "Theo"];
const LAST = ["Alvarez", "Brooks", "Chen", "Dubois", "Eriksen", "Fofana", "Garcia", "Haddad", "Ivanova", "Jensen",
  "Kapoor", "Lindqvist", "Mbeki", "Nakamura", "Okafor", "Petrov", "Quinn", "Rossi", "Singh", "Tanaka",
  "Uddin", "Vargas", "Whitfield", "Xu", "Yilmaz", "Zielinski", "Abara", "Bianchi", "Costa"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEMPLATE: Omit<Item, "status" | "earned" | "daysLate">[] = [
  ...[1, 2, 3, 4, 5].map((n) => ({ id: `q${n}`, type: "quiz" as const, title: `Quiz ${n}`, possible: 10 })),
  ...[1, 2, 3].map((n) => ({ id: `a${n}`, type: "assignment" as const, title: `Assignment ${n}`, possible: 20 })),
  { id: "m1", type: "midterm" as const, title: "Midterm", possible: 100 },
];

function makeItems(rand: () => number): Item[] {
  return TEMPLATE.map((t) => {
    const r = rand();
    const score = () => Math.round(t.possible * (0.5 + rand() * 0.5));
    if (r < 0.1) return { ...t, status: "missing" as const };
    if (r < 0.2) return { ...t, status: "pending" as const };
    if (r < 0.32) return { ...t, status: "graded" as const, earned: score(), daysLate: 1 + Math.floor(rand() * 7) };
    return { ...t, status: "graded" as const, earned: score(), daysLate: 0 };
  });
}

function build(): Student[] {
  const students: Student[] = [];
  for (let id = 1; id <= 45; id++) {
    const i = id - 1;
    const name = `${FIRST[i % 30]} ${LAST[(i * 7 + Math.floor(i / 30)) % 29]}`;
    students.push({ id, name, items: makeItems(mulberry32(1000 + id)) });
  }
  const by = (id: number) => students[id - 1];
  // Student 41: spec case. Quiz 1 = 8/10, Quiz 5 missing, Assignment 1 = 18/20 six days late, rest pending. => 40%
  by(41).items = TEMPLATE.map((t): Item => {
    if (t.id === "q1") return { ...t, status: "graded", earned: 8, daysLate: 0 };
    if (t.id === "q5") return { ...t, status: "missing" };
    if (t.id === "a1") return { ...t, status: "graded", earned: 18, daysLate: 6 };
    return { ...t, status: "pending" };
  });
  // Student 45: everything awaiting grading -> "no grade yet" edge case.
  by(45).items = TEMPLATE.map((t): Item => ({ ...t, status: "pending" }));
  // Make sure Quiz 5 is missing for a few more students so "Who missed Quiz 5?" is a real list.
  for (const id of [3, 17, 29]) {
    const q5 = by(id).items.find((x) => x.id === "q5")!;
    Object.assign(q5, { status: "missing", earned: undefined, daysLate: undefined });
  }
  return students;
}

export const STUDENTS: readonly Student[] = build();
export const ITEM_IDS = TEMPLATE.map((t) => t.id);
export const ITEM_TITLES: Record<string, string> = Object.fromEntries(TEMPLATE.map((t) => [t.id, t.title]));
export const COURSE = { id: "cs101", name: "Intro to Data Wrangling (fictional)" };
