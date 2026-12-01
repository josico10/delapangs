import { spawn } from "node:child_process";

const backend = spawn(process.execPath, ["--watch", "server/server.mjs"], { stdio: "inherit" });
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js"], { stdio: "inherit" });

const stop = () => { backend.kill(); vite.kill(); process.exit(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
