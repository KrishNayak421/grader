import "dotenv/config";
import { createApp } from "./app";

const stress = process.argv.includes("--stress") || process.env.STRESS === "1";
const port = Number(process.env.PORT ?? 4000);
const app = createApp({ stress });
app.listen(port, "0.0.0.0", () => {
  console.log(`Scholera API on http://0.0.0.0:${port}${stress ? " (STRESS MODE: ~60% failures)" : " (~10% simulated failures)"}`);
});
