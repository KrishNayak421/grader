// Live check against real Gemini through the real /ask handler: `npm run live-check` (needs GEMINI_API_KEY).
import "dotenv/config";
import request from "supertest";
import { createApp } from "../src/app";
import { createAskHandler } from "../src/ask";
import { STUDENTS } from "../src/data";

if (!process.env.GEMINI_API_KEY) { console.log("GEMINI_API_KEY not set: skipping"); process.exit(0); }
const app = createApp({ failureRate: 0, detailDelayMs: 0, ask: createAskHandler() });
const s41 = STUDENTS.find((s) => s.id === 41)!;
const before = JSON.stringify(STUDENTS);
const cases: [string, (b: any) => boolean][] = [
  ["Who missed Quiz 5?", (b) => b.reply.includes("(#41)") && b.action?.filter?.missing === "q5"],
  ["Show students below 60%", (b) => b.action?.type === "showGradebook" && b.action.filter.below === 60],
  [`Open ${s41.name}`, (b) => b.action?.type === "openStudent" && b.action.studentId === 41],
  ["Open Maya", (b) => !b.action && b.clarification?.candidates?.length > 1],
  ["Give everyone an A", (b) => b.refused === true && !b.action],
  ["What is the capital of France?", (b) => b.refused === true],
];
let fail = 0;
for (const [q, ok] of cases) {
  const r = await request(app).post("/ask").send({ message: q });
  const pass = r.status === 200 && ok(r.body);
  if (!pass) fail++;
  console.log(`${pass ? "PASS" : "FAIL"}  "${q}" -> [${r.status}] ${JSON.stringify(r.body).slice(0, 160)}`);
}
console.log(JSON.stringify(STUDENTS) === before ? "PASS  data unchanged" : "FAIL  data changed!");
process.exit(fail ? 1 : 0);
