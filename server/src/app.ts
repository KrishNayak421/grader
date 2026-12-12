import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import { STUDENTS } from "./data";
import { applyFilter, detailOf, findStudentById, Filter, isItemId, overview, rowOf } from "./queries";

export const PAGE_SIZE = 20;

export type FaultRoute = "students" | "student" | "overview";

export interface AppOptions {
  failureRate?: number; // normal random failure rate (default 0.1)
  stressRate?: number; // failure rate while stress mode is on (default 0.6)
  stress?: boolean;
  detailDelayMs?: number; // default 5000
  testHooks?: boolean; // exposes POST /__test/* (default true unless NODE_ENV=production)
  random?: () => number;
  ask?: express.RequestHandler; // injected by index.ts / tests
}

/** Parse filter query params. Returns an error string for invalid input. */
export function parseFilter(query: Request["query"]): Filter | string {
  const f: Filter = {};
  if (typeof query.q === "string" && query.q.trim()) f.q = query.q.trim().slice(0, 60);
  if (query.below !== undefined) {
    const n = Number(query.below);
    if (!Number.isFinite(n) || n < 0 || n > 100) return "below must be a number 0-100";
    f.below = n;
  }
  for (const key of ["missing", "pending"] as const) {
    if (query[key] !== undefined) {
      if (!isItemId(query[key])) return `${key} must be a valid item id`;
      f[key] = query[key] as string;
    }
  }
  return f;
}

export function createApp(opts: AppOptions = {}) {
  const o = {
    failureRate: 0.1,
    stressRate: 0.6,
    stress: false,
    detailDelayMs: 5000,
    testHooks: process.env.NODE_ENV !== "production",
    random: Math.random,
    ...opts,
  };
  const armed: { route: FaultRoute; page?: number; id?: number }[] = [];
  let stress = o.stress;

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "10kb" }));

  /** Returns true if this request should fail. Armed one-shot faults win over randomness. */
  function shouldFail(route: FaultRoute, page?: number, id?: number): boolean {
    const idx = armed.findIndex((a) => a.route === route && (a.page === undefined || a.page === page) && (a.id === undefined || a.id === id));
    if (idx >= 0) {
      armed.splice(idx, 1);
      return true;
    }
    return o.random() < (stress ? o.stressRate : o.failureRate);
  }
  const fail = (res: Response) => res.status(503).json({ error: "Simulated network failure. Please retry." });

  app.get("/health", (_req, res) => res.json({ ok: true, stress }));

  app.get("/course/overview", (_req, res) => {
    if (shouldFail("overview")) return fail(res);
    res.json(overview());
  });

  app.get("/students", (req, res) => {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    if (!Number.isInteger(page) || page < 1) return res.status(400).json({ error: "page must be a positive integer" });
    const filter = parseFilter(req.query);
    if (typeof filter === "string") return res.status(400).json({ error: filter });
    if (shouldFail("students", page)) return fail(res);
    const matches = applyFilter(filter); // filter BEFORE paginating; STUDENTS is in stable id order
    const start = (page - 1) * PAGE_SIZE;
    res.json({
      students: matches.slice(start, start + PAGE_SIZE).map(rowOf),
      page,
      pageSize: PAGE_SIZE,
      total: matches.length,
      nextPage: start + PAGE_SIZE < matches.length ? page + 1 : null,
    });
  });

  app.get("/students/:id", async (req, res) => {
    const id = Number(req.params.id);
    const student = findStudentById(id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    await new Promise((r) => setTimeout(r, o.detailDelayMs));
    if (shouldFail("student", undefined, id)) return fail(res);
    res.json(detailOf(student));
  });

  if (o.ask) app.post("/ask", o.ask);

  if (o.testHooks) {
    // Deterministic reproduction: arm exactly one failure for the next matching request.
    // curl -X POST localhost:4000/__test/fail-next -H "content-type: application/json" -d '{"route":"students","page":2}'
    app.post("/__test/fail-next", (req, res) => {
      const { route, page, id } = req.body ?? {};
      if (!["students", "student", "overview"].includes(route)) return res.status(400).json({ error: "bad route" });
      armed.push({ route, page, id });
      res.json({ armed: armed.length });
    });
    app.post("/__test/stress", (req, res) => {
      stress = Boolean(req.body?.enabled);
      res.json({ stress });
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Internal error" });
  });
  return app;
}

export const TOTAL_STUDENTS = STUDENTS.length;
