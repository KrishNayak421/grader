import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

// No randomness: failureRate 0, instant detail.
const mk = () => createApp({ failureRate: 0, detailDelayMs: 0 });

describe("GET /students", () => {
  it("pages 20/20/5 without duplicates, in stable order", async () => {
    const app = mk();
    const pages: any[] = [];
    let next: number | null = 1;
    while (next) {
      const r: any = await request(app).get(`/students?page=${next}`).expect(200);
      pages.push(r.body);
      next = r.body.nextPage;
    }
    expect(pages.map((p) => p.students.length)).toEqual([20, 20, 5]);
    const ids = pages.flatMap((p) => p.students.map((s: any) => s.id));
    expect(ids).toEqual(Array.from({ length: 45 }, (_, i) => i + 1));
    expect(pages[0].students[0].items).toHaveLength(9);
  });

  it("filters before paginating", async () => {
    const app = mk();
    const all = await request(app).get("/students?missing=q5&page=1").expect(200);
    expect(all.body.total).toBe(all.body.students.length); // all fit on page 1
    expect(all.body.students.map((s: any) => s.id)).toContain(41);
    const below = await request(app).get("/students?below=100&page=2").expect(200);
    expect(below.body.students.length).toBe(Math.min(20, below.body.total - 20));
    expect(below.body.students.length).toBeGreaterThan(0);
  });

  it("rejects bad params", async () => {
    await request(mk()).get("/students?page=0").expect(400);
    await request(mk()).get("/students?missing=zzz").expect(400);
  });

  it("page 2 fails exactly once via test hook, page 1 unaffected", async () => {
    const app = mk();
    await request(app).post("/__test/fail-next").send({ route: "students", page: 2 }).expect(200);
    await request(app).get("/students?page=1").expect(200);
    await request(app).get("/students?page=2").expect(503);
    const retry = await request(app).get("/students?page=2").expect(200);
    expect(retry.body.students).toHaveLength(20);
    expect(retry.body.students[0].id).toBe(21);
  });
});

describe("other endpoints", () => {
  it("overview", async () => {
    const r = await request(mk()).get("/course/overview").expect(200);
    expect(r.body.studentCount).toBe(45);
    expect(r.body.gradedStudentCount).toBe(44); // student 45 has no grade
    expect(r.body.classAverage).toBeGreaterThan(0);
  });
  it("student detail", async () => {
    const r = await request(mk()).get("/students/41").expect(200);
    expect(r.body.grade).toBeCloseTo(40);
    expect(r.body.missingItems.map((i: any) => i.id)).toEqual(["q5"]);
    expect(r.body.pendingItems.length).toBe(6);
    await request(mk()).get("/students/999").expect(404);
  });
  it("detail waits for the configured delay", async () => {
    const app = createApp({ failureRate: 0, detailDelayMs: 150 });
    const t = Date.now();
    await request(app).get("/students/1").expect(200);
    expect(Date.now() - t).toBeGreaterThanOrEqual(140);
  });
  it("random failures use injected randomness", async () => {
    const app = createApp({ failureRate: 0.1, detailDelayMs: 0, random: () => 0.05 });
    await request(app).get("/students").expect(503);
    const ok = createApp({ failureRate: 0.1, detailDelayMs: 0, random: () => 0.5 });
    await request(ok).get("/students").expect(200);
  });
  it("stress mode raises the failure rate", async () => {
    const app = createApp({ failureRate: 0.1, stressRate: 0.6, detailDelayMs: 0, random: () => 0.3 });
    await request(app).get("/students").expect(200);
    await request(app).post("/__test/stress").send({ enabled: true }).expect(200);
    await request(app).get("/students").expect(503);
  });
});

