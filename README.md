# Scholera course dashboard (phone-first)

An instructor gradebook for one fictional course (45 students, 5 quizzes, 3 assignments, 1 midterm) in React Native (Expo + TypeScript), backed by a small Express API. The gradebook is the main feature; "Ask the Class" uses Gemini.

```
server/  Express + TypeScript API, grading function, Gemini routing, tests
app/     Expo (React Native) app, pager state machine + tests
docs/    DEMO_CHECKLIST.md, AI_MISTAKES.md
```

## Setup

Requires Node 20+.

**Server** (port 4000)
```
cd server
npm install
copy .env.example .env     # then add GEMINI_API_KEY (optional, only for Ask the Class)
npm run dev
```
**App**
```
cd app
npm install
npx expo start             # scan the QR code with Expo Go. Don't press "a" unless the Android SDK is installed.
```

### Emulator vs. physical phone
The app finds the API automatically, in this order:
1. `EXPO_PUBLIC_API_URL`, if set (always wins). Example: `$env:EXPO_PUBLIC_API_URL="http://192.168.1.33:4000"`.
2. The host Metro served the JS bundle from. On a physical phone this is your PC's LAN IP.
3. Android emulator fallback `http://10.0.2.2:4000` (the emulator's alias for your PC). iOS simulator uses `localhost`.

Physical phone checklist: same Wi-Fi as the PC; allow inbound TCP 4000 in Windows Firewall; test `http://<PC-IP>:4000/health` in the phone's browser. If your PC has several adapters (VirtualBox, VPN), set `EXPO_PUBLIC_API_URL` explicitly. The error screen shows which `API:` URL was tried.

## Environment variables (`server/.env`, gitignored)
| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side only. Without it `/ask` returns a setup error and the rest of the app works. |
| `GEMINI_MODEL` | Default `gemini-3.5-flash-lite`. Google retires models; if `/ask` returns "AI service didn't respond", check the server log for a 404 and change this. |
| `PORT` | Default 4000. |
| `STRESS=1` | Stress mode (see below). |

## API
- `GET /students?page=1[&q=&below=&missing=&pending=]` returns 20 per page in stable id order, plus `total` and `nextPage`. Filters apply **before** pagination. Each row includes all nine items so expanding is instant.
- `GET /course/overview`, `GET /students/:id` (waits ~5 s), `POST /ask {message}`, `GET /health`.

## Grading assumptions (`server/src/grading.ts`, the only grading function; the API and chat both use it)
- Weights: quizzes 30%, assignments 40%, midterm 30%. No quiz is dropped.
- **Missing** counts as 0 out of the item's possible points. **Awaiting grading** (pending) contributes neither earned nor possible points.
- **Late penalty:** 10% per day late, capped at 50%. It is a percentage of the item's *possible* points, subtracted from earned points (50% of 20 = 10 points off), floored at 0. Example: 18/20, six days late → 8/20.
- Points are **pooled per category** (sum earned / sum possible), not averaged per item.
- Weights are **renormalized** over categories that have counted work. If no category has counted work there is **no grade** (`null`, shown as "No grade yet").
- Rounding is display-only (app, one decimal). The API returns unrounded values; the chat shows up to two decimals.
- Student 41: Quiz 1 8/10, Quiz 5 missing, Assignment 1 18/20 six days late, the rest pending → **40%**. If Quiz 5 is pending instead → **57.14%** (both in tests).
- Class average is the mean of students who have a grade; "below 60%" excludes students with no grade.

## Simulated failures and the stress switch
Normally ~10% of `/students`, `/students/:id` and `/course/overview` requests return 503.
- **Stress mode:** `npm run stress` (or `STRESS=1`) raises that to ~60%. Toggle at runtime: `curl -X POST localhost:4000/__test/stress -H "content-type: application/json" -d '{"enabled":true}'`.
- **Reproduce exactly one failure** (page 2 once): `curl -X POST localhost:4000/__test/fail-next -H "content-type: application/json" -d '{"route":"students","page":2}'`. The next matching request fails once, then succeeds. Routes: `students` (optional `page`), `student` (optional `id`), `overview`. Hooks are disabled when `NODE_ENV=production`.
- Tests inject `failureRate: 0` / a fixed `random`, so they never depend on random failures.

## Ask the Class: how it stays safe
Gemini is forced to call exactly one of seven read-only tools (`server/src/gemini.ts`). The server validates the arguments and item/student IDs, runs the query over all 45 records, and writes the reply itself, so every name, number and ID is server-computed and model free-text is never shown. Grade-change and out-of-scope requests go to a `refuse` tool; there is no write tool. Ambiguous names ("Maya") return a clarification. Answers can carry a typed action (show filtered gradebook / open student) that the app renders as a button. The system prompt and tool list are identical on every call, so Gemini's implicit prompt caching can reuse that prefix.

## Tests
```
cd server && npm test && npm run typecheck     # 31 tests: grading, seed, API, paging, failure hooks, /ask
cd app    && npm test && npm run typecheck     # 5 tests: paging/recovery state machine
cd server && npm run live-check                # real Gemini, needs GEMINI_API_KEY
```

## What I cut
Auth, a database, grade editing, charts, offline cache, per-category filters, multi-turn chat memory (each question is independent), pagination of chat results (lists show all matching names), and automated UI/device tests (UI behavior was checked by hand; see `docs/DEMO_CHECKLIST.md`).
