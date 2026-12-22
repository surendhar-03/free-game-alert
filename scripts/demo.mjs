import { spawn } from "node:child_process";
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1"],
  { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_DEMO: "true" } },
);
child.on("exit", (code) => (process.exitCode = code ?? 1));
