// Cross-platform `VITE_MOCK=1 vite`: Windows' cmd has no inline environment
// assignment, so the scripts call Vite through Node with the variable set.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const vite = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
const child = spawn(process.execPath, [vite, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, VITE_MOCK: "1" },
});
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
