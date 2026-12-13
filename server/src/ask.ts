// "Ask the Class": the model only PICKS one of a few read-only tools + arguments.
// The server validates the arguments, runs the query over all 45 records, and writes
// the reply itself, so every name, number and ID shown comes from server data, never from model text.
import type { RequestHandler } from "express";
import { STUDENTS, Student } from "./data";
import { formatPercent } from "./grading";
import { Filter, gradeOf, isItemId, ITEM_TITLES, overview, resolveStudentName, applyFilter, findStudentById } from "./queries";

export interface ToolCall { name: string; args: Record<string, unknown> }
export type Picker = (message: string) => Promise<ToolCall | null>;

export type Action =
  | { type: "showGradebook"; filter: Filter; label: string }
  | { type: "openStudent"; studentId: number; name: string; label: string };

export interface AskResult {
  reply: string;
  action?: Action;
  clarification?: { candidates: { id: number; name: string }[] };
  refused?: boolean;
}

export const TOOL_NAMES = [
  "list_students_by_item_status",
  "list_students_below_grade",
  "get_student_grade",
  "open_student",
  "show_gradebook",
  "class_summary",
  "refuse",
] as const;

const tag = (s: Student) => `${s.name} (#${s.id})`;
const list = (ss: Student[]) => ss.map(tag).join(", ");
const REFUSAL_GENERIC = "I can only answer read-only questions about this course's gradebook (grades, missing work, work awaiting grading, late work).";

class BadArgs extends Error {}

function itemArg(v: unknown): string {
  if (!isItemId(v)) throw new BadArgs("That isn't one of the course's items (Quiz 1-5, Assignment 1-3, Midterm).");
  return v;
}

function numArg(v: unknown, name: string): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100) throw new BadArgs(`${name} must be a number between 0 and 100.`);
  return v;
}

/** Resolve a student from a validated id or a typed name. Returns a student or a ready-made AskResult. */
function resolveStudent(args: Record<string, unknown>): Student | AskResult {
  if (args.studentId !== undefined && args.studentId !== null) {
    const s = typeof args.studentId === "number" ? findStudentById(args.studentId) : undefined;
    if (!s) throw new BadArgs("I couldn't find a student with that ID.");
    return s;
  }
  if (typeof args.studentName !== "string" || !args.studentName.trim()) throw new BadArgs("Which student do you mean?");
  const r = resolveStudentName(args.studentName.slice(0, 80));
  if (r.kind === "found") return r.student;
  if (r.kind === "none") return { reply: `I couldn't find a student matching "${args.studentName.slice(0, 40)}".` };
  return {
    reply: `More than one student matches "${args.studentName.slice(0, 40)}": ${list(r.candidates)}. Which one do you mean? (Type the full name.)`,
    clarification: { candidates: r.candidates.map((c) => ({ id: c.id, name: c.name })) },
  };
}
const isResult = (x: Student | AskResult): x is AskResult => "reply" in x;

export function runTool(call: ToolCall): AskResult {
  try {
    const a = call.args ?? {};
    switch (call.name) {
      case "list_students_by_item_status": {
        const itemId = itemArg(a.itemId);
        const title = ITEM_TITLES[itemId];
        if (a.status === "missing" || a.status === "pending") {
          const hits = applyFilter({ [a.status]: itemId });
          const what = a.status === "missing" ? `missed ${title}` : `are awaiting grading on ${title}`;
          return {
            reply: hits.length ? `${hits.length} of ${STUDENTS.length} students ${what}: ${list(hits)}.` : `No students ${what}.`,
            action: hits.length ? { type: "showGradebook", filter: { [a.status]: itemId }, label: `Show these ${hits.length} students` } : undefined,
          };
        }
        if (a.status === "late") {
          const hits = STUDENTS.filter((s) => s.items.some((i) => i.id === itemId && i.status === "graded" && (i.daysLate ?? 0) > 0));
          return { reply: hits.length ? `${hits.length} students turned in ${title} late: ${list(hits)}.` : `No one turned in ${title} late.` };
        }
        throw new BadArgs("Status must be missing, pending or late.");
      }
      case "list_students_below_grade": {
        const t = numArg(a.threshold, "threshold");
        const hits = applyFilter({ below: t });
        return {
          reply: hits.length
            ? `${hits.length} students have a current grade below ${t}%: ${hits.map((s) => `${tag(s)} ${formatPercent(gradeOf(s))}`).join(", ")}. Students with no grade yet are not counted.`
            : `No students are below ${t}%.`,
          action: hits.length ? { type: "showGradebook", filter: { below: t }, label: `Show students below ${t}%` } : undefined,
        };
      }
      case "get_student_grade": {
        const s = resolveStudent(a);
        if (isResult(s)) return s;
        const missing = s.items.filter((i) => i.status === "missing").map((i) => i.title);
        const pending = s.items.filter((i) => i.status === "pending").map((i) => i.title);
        return {
          reply: `${tag(s)}: current grade ${formatPercent(gradeOf(s))}. Missing: ${missing.join(", ") || "none"}. Awaiting grading: ${pending.join(", ") || "none"}.`,
          action: { type: "openStudent", studentId: s.id, name: s.name, label: `Open ${s.name}` },
        };
      }
      case "open_student": {
        const s = resolveStudent(a);
        if (isResult(s)) return s;
        return { reply: `Found ${tag(s)}.`, action: { type: "openStudent", studentId: s.id, name: s.name, label: `Open ${s.name}` } };
      }
      case "show_gradebook": {
        const f: Filter = {};
        if (a.below !== undefined && a.below !== null) f.below = numArg(a.below, "below");
        if (a.missing) f.missing = itemArg(a.missing);
        if (a.pending) f.pending = itemArg(a.pending);
        if (typeof a.nameContains === "string" && a.nameContains.trim()) f.q = a.nameContains.trim().slice(0, 60);
        const n = applyFilter(f).length;
        return { reply: `${n} of ${STUDENTS.length} students match.`, action: { type: "showGradebook", filter: f, label: `Show ${n} matching students` } };
      }
      case "class_summary": {
        const o = overview();
        return {
          reply: `Class average ${formatPercent(o.classAverage)} (over ${o.gradedStudentCount} of ${o.studentCount} students with a grade). ${o.belowSixtyCount} below 60%. ${o.missingItemCount} missing items across ${o.missingStudentCount} students; ${o.pendingItemCount} items awaiting grading across ${o.pendingStudentCount} students.`,
        };
      }
      case "refuse": {
        const reply = a.reason === "grade_change"
          ? "I can't change grades or any other data. I can only read the gradebook."
          : REFUSAL_GENERIC;
        return { reply, refused: true };
      }
      default:
        return { reply: REFUSAL_GENERIC, refused: true };
    }
  } catch (e) {
    if (e instanceof BadArgs) return { reply: e.message };
    throw e;
  }
}

export function createAskHandler(opts: { pick?: Picker } = {}): RequestHandler {
  return async (req, res) => {
    const message = req.body?.message;
    if (typeof message !== "string" || !message.trim() || message.length > 500) {
      return res.status(400).json({ error: "message must be a non-empty string of at most 500 characters" });
    }
    let pick = opts.pick;
    if (!pick) {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          code: "GEMINI_NOT_CONFIGURED",
          error: "Ask the Class isn't set up: add GEMINI_API_KEY to server/.env (see .env.example) and restart the server.",
        });
      }
      const { geminiPicker } = await import("./gemini");
      pick = geminiPicker(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);
    }
    let call: ToolCall | null;
    try {
      call = await pick(message.trim());
    } catch (e) {
      console.error("Gemini error:", (e as Error).message);
      return res.status(502).json({ code: "GEMINI_ERROR", error: "The AI service didn't respond. Your question is still in the box, so try again." });
    }
    res.json(call ? runTool(call) : { reply: REFUSAL_GENERIC, refused: true });
  };
}
