import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const nextRoot = path.join(appRoot, ".next");
const standaloneRoot = path.join(nextRoot, "standalone", "apps", "web");
const standaloneServer = path.join(standaloneRoot, "server.js");
const staticSource = path.join(nextRoot, "static");
const staticTarget = path.join(standaloneRoot, ".next", "static");
const publicSource = path.join(appRoot, "public");
const publicTarget = path.join(standaloneRoot, "public");

function ensureExists(targetPath, message) {
  if (!fs.existsSync(targetPath)) {
    throw new Error(message);
  }
}

function syncDir(source, target) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(source, target, {
    recursive: true,
    force: true
  });
}

function prepareStandaloneAssets() {
  ensureExists(standaloneServer, "Bundle standalone nao encontrado. Rode `npm run build` em apps/web primeiro.");
  ensureExists(staticSource, "Assets estaticos nao encontrados em `.next/static`. Rode `npm run build` em apps/web primeiro.");

  syncDir(staticSource, staticTarget);

  if (fs.existsSync(publicSource)) {
    syncDir(publicSource, publicTarget);
  }
}

function startStandaloneServer() {
  const child = spawn(process.execPath, [standaloneServer], {
    cwd: appRoot,
    stdio: "inherit",
    env: process.env
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    process.exit(code ?? 0);
  });
}

prepareStandaloneAssets();
startStandaloneServer();
