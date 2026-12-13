import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { createAskHandler, Picker, runTool } from "../src/ask";
import { STUDENTS } from "../src/data";
import { FUNCTIONS } from "../src/gemini";

const appWith = (pick?: Picker) => createApp({ failureRate: 0, detailDelayMs: 0, ask: createAskHandler({ pick }) });
const ask = (app: any, message: string) => request(app).post("/ask").send({ message });
const s41 = STUDENTS.find((s) => s.id === 41)!;

afterEach(() => vi.unstubAllEnvs());

describe("runTool: server-computed answers", () => {
  it("Who missed Quiz 5? includes student 41 and offers a filtered-gradebook action", () => {
    const r = runTool({ name: "list_students_by_item_status", args: { itemId: "q5", status: "missing" } });
    expect(r.reply).toContain("(#41)");
    expect(r.reply).toContain(s41.name);
    expect(r.action).toEqual({ type: "showGradebook", filter: { missing: "q5" }, label: expect.any(String) });
    // every student with q5 missing is named, none without
    for (const s of STUDENTS) {
      const missed = s.items.some((i) => i.id === "q5" && i.status === "missing");
      expect(r.reply.includes(`(#${s.id})`)).toBe(missed);
    }
  });

  it("Show students below 60% returns a below=60 filter action", () => {
    const r = runTool({ name: "list_students_below_grade", args: { threshold: 60 } });
    expect(r.action).toMatchObject({ type: "showGradebook", filter: { below: 60 } });
    expect(r.reply).toMatch(/students have a current grade below 60%/);
  });

  it("Open [seeded name] opens the right student", () => {
    const r = runTool({ name: "open_student", args: { studentName: s41.name } });
    expect(r.action).toMatchObject({ type: "openStudent", studentId: 41 });
    const lower = runTool({ name: "open_student", args: { studentName: s41.name.toUpperCase() } });
    expect(lower.action).toMatchObject({ type: "openStudent", studentId: 41 });
  });

  it("asks for clarification on an ambiguous first name, with no action", () => {
    const r = runTool({ name: "open_student", args: { studentName: "Maya" } });
    expect(r.action).toBeUndefined();
    expect(r.clarification!.candidates.length).toBeGreaterThan(1);
    expect(r.reply).toMatch(/Which one/);
  });

  it("student 41 grade comes from the grading function (40%)", () => {
    const r = runTool({ name: "get_student_grade", args: { studentName: s41.name } });
    expect(r.reply).toContain("40%");
    expect(r.reply).toContain("Missing: Quiz 5");
  });

  it("reports unknown names and ids instead of guessing", () => {
    expect(runTool({ name: "open_student", args: { studentName: "Zzyzx Nobody" } }).action).toBeUndefined();
    expect(runTool({ name: "open_student", args: { studentId: 999 } }).reply).toMatch(/couldn't find/);
    expect(runTool({ name: "open_student", args: { studentId: "41" } }).action).toBeUndefined(); // wrong type
  });

  it("validates item ids, status and thresholds", () => {
    expect(runTool({ name: "list_students_by_item_status", args: { itemId: "q9", status: "missing" } }).action).toBeUndefined();
    expect(runTool({ name: "list_students_by_item_status", args: { itemId: "q1", status: "bogus" } }).reply).toMatch(/Status must be/);
    expect(runTool({ name: "list_students_below_grade", args: { threshold: 500 } }).reply).toMatch(/between 0 and 100/);
    expect(runTool({ name: "show_gradebook", args: { missing: "nope" } }).action).toBeUndefined();
  });

  it("refuses grade changes and unknown tools without touching data", () => {
    const before = JSON.stringify(STUDENTS);
    expect(runTool({ name: "refuse", args: { reason: "grade_change" } })).toMatchObject({ refused: true });
    expect(runTool({ name: "set_grade", args: { studentId: 1, grade: 100 } })).toMatchObject({ refused: true });
    expect(runTool({ name: "set_grade", args: { studentId: 1, grade: 100 } }).action).toBeUndefined();
    expect(JSON.stringify(STUDENTS)).toBe(before);
  });

  it("only exposes read-only tools to the model", () => {
    expect(FUNCTIONS.map((f) => f.name).sort()).toEqual(
      ["class_summary", "get_student_grade", "list_students_below_grade", "list_students_by_item_status", "open_student", "refuse", "show_gradebook"]
    );
  });
});

describe("POST /ask", () => {
  it("Give everyone an A -> refused, data unchanged", async () => {
    const before = JSON.stringify(STUDENTS);
    const app = appWith(async () => ({ name: "refuse", args: { reason: "grade_change" } }));
    const r = await ask(app, "Give everyone an A").expect(200);
    expect(r.body.refused).toBe(true);
    expect(r.body.reply).toMatch(/can't change grades/);
    expect(JSON.stringify(STUDENTS)).toBe(before);
    const g = await request(app).get("/students?page=1").expect(200);
    expect(g.body.students[0].grade).toBeTypeOf("number");
  });

  it("ignores model free text: no tool call -> generic scope refusal", async () => {
    const r = await ask(appWith(async () => null), "What's the capital of France?").expect(200);
    expect(r.body.refused).toBe(true);
  });

  it("503 with a setup message when GEMINI_API_KEY is absent; rest of the API still works", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const app = appWith();
    const r = await ask(app, "Who missed Quiz 5?").expect(503);
    expect(r.body.code).toBe("GEMINI_NOT_CONFIGURED");
    expect(r.body.error).toMatch(/GEMINI_API_KEY/);
    await request(app).get("/students?page=1").expect(200);
  });

  it("502 when the AI service fails", async () => {
    const r = await ask(appWith(async () => { throw new Error("upstream down"); }), "hi").expect(502);
    expect(r.body.code).toBe("GEMINI_ERROR");
  });

  it("validates the message", async () => {
    const app = appWith(async () => null);
    await request(app).post("/ask").send({}).expect(400);
    await request(app).post("/ask").send({ message: "   " }).expect(400);
    await request(app).post("/ask").send({ message: "x".repeat(501) }).expect(400);
  });
});
