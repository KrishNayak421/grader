import "dotenv/config";
import { createApp } from "./app";

const stress = process.argv.includes("--stress") || process.env.STRESS === "1";
const port = Number(process.env.PORT ?? 4000);
const app = createApp({ stress });
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Scholera API on http://0.0.0.0:${port}${stress ? " (STRESS MODE: ~60% failures)" : " (~10% simulated failures)"}`);
});
server.on("error", (e: NodeJS.ErrnoException) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${port} is already in use. Stop the other process or set PORT.` : e);
  process.exit(1);
});
server.on("close", () => console.error("Server closed."));
process.on("exit", (c) => console.error(`Process exiting with code ${c}`));
process.on("uncaughtException", (e) => console.error("Uncaught:", e));
process.on("unhandledRejection", (e) => console.error("Unhandled rejection:", e));
