# AI-tool mistakes log (real, in the order they happened)

Claude Code wrote most of this repo. These are the actual errors, and what caught each one.

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 1 | **Android default API URL assumed an emulator** (`10.0.2.2`). On a physical phone in Expo Go, the request hung and showed "Fetch request has been cancelled". | Manual phone test | Detect the PC host from Expo, then (after the first attempt still fell back to `10.0.2.2`) from the JS bundle URL; `EXPO_PUBLIC_API_URL` overrides. |
| 2 | **Hard-coded Gemini model `gemini-2.5-flash` from memory.** Google had retired it for new users. | The first real call returned a 404 "no longer available"; unit tests with a fake model could not have caught this. | Default is now `gemini-3.5-flash-lite`, configurable via `GEMINI_MODEL`; `npm run live-check` exercises the real service. |
| 3 | A PowerShell regex edit wrote literal `\r\n` text into `queries.ts`. | `tsc --noEmit` syntax errors | Redone with a proper edit. |
| 4 | A filter test used `below=101`; the API correctly rejected it (400). | Failing test | Test changed to `below=100`. The mistake was in the test, not the API. |
| 5 | Tried to kill every `node.exe` while debugging "backend is stopping". | The tool's permission guard blocked it | Stopped only the one verified PID of my own test server. A leftover test server of mine had been holding port 4000. |

## Best one for the recording
**#2**, because the 31 unit tests all passed while the live feature was broken. The check that caught it was a real call to the real API, which is why `live-check` exists and why the README warns that model names expire.

(#1 is a close second: it passed typecheck, bundling and the server tests, and was only caught by a physical phone.)
