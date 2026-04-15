import fs from "node:fs";
import path from "node:path";

let loaded = false;

function shouldOverrideWorkspaceValue(key: string) {
  return (
    key.startsWith("BINANCE_") ||
    key.startsWith("DEFAULT_") ||
    key.startsWith("NEXT_PUBLIC_") ||
    key === "ENABLE_REAL_TRADING" ||
    key === "API_HOST" ||
    key === "API_PORT" ||
    key === "API_ENV" ||
    key === "API_CORS_ORIGINS"
  );
}

function parseEnvFile(filePath: string) {
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;

    const [, key, value] = match;
    let normalized = value.trim();

    if ((normalized.startsWith('"') && normalized.endsWith('"')) || (normalized.startsWith("'") && normalized.endsWith("'"))) {
      normalized = normalized.slice(1, -1);
    }

    if (!process.env[key] || shouldOverrideWorkspaceValue(key)) {
      process.env[key] = normalized;
    }
  }
}

export function ensureWorkspaceEnvLoaded() {
  if (loaded) return;

  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", ".env.local"),
    path.resolve(process.cwd(), "..", ".env"),
    path.resolve(process.cwd(), "..", "..", ".env.local"),
    path.resolve(process.cwd(), "..", "..", ".env")
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      parseEnvFile(candidate);
    }
  }

  loaded = true;
}
