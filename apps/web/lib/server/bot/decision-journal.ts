import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { DecisionJournalEntry } from "@/lib/server/bot/types";

type DecisionJournalStore = {
  version: number;
  createdAt: string;
  updatedAt: string;
  entries: DecisionJournalEntry[];
};

const MAX_JOURNAL_ENTRIES = 800;

function nowIso() {
  return new Date().toISOString();
}

function resolveWorkspaceRoot() {
  let cursor = process.cwd();

  for (let depth = 0; depth < 6; depth += 1) {
    if (fs.existsSync(path.join(cursor, "pnpm-workspace.yaml"))) {
      return cursor;
    }

    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }

  return path.resolve(process.cwd(), "..", "..");
}

function storageFile() {
  return path.join(resolveWorkspaceRoot(), ".runtime", "decision-journal.json");
}

function initialStore(): DecisionJournalStore {
  return {
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    entries: []
  };
}

function readStore(): DecisionJournalStore {
  const target = storageFile();
  if (!fs.existsSync(target)) return initialStore();

  try {
    const parsed = JSON.parse(fs.readFileSync(target, "utf8")) as DecisionJournalStore;
    return {
      ...initialStore(),
      ...parsed,
      entries: Array.isArray(parsed.entries) ? parsed.entries : []
    };
  } catch {
    return initialStore();
  }
}

function writeStore(store: DecisionJournalStore) {
  const target = storageFile();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(store, null, 2));
}

function isDuplicate(latest: DecisionJournalEntry | undefined, next: DecisionJournalEntry) {
  if (!latest) return false;

  return (
    latest.environment === next.environment &&
    latest.symbol === next.symbol &&
    latest.interval === next.interval &&
    latest.marketSource === next.marketSource &&
    latest.action === next.action &&
    latest.confidence === next.confidence &&
    latest.marketStatus === next.marketStatus &&
    latest.regime === next.regime &&
    latest.chartStatusLabel === next.chartStatusLabel &&
    latest.createdAt === next.createdAt
  );
}

export function appendDecisionJournal(entry: Omit<DecisionJournalEntry, "id">) {
  const store = readStore();
  const normalizedEntry: DecisionJournalEntry = {
    id: randomUUID(),
    ...entry
  };

  if (isDuplicate(store.entries[0], normalizedEntry)) {
    return false;
  }

  store.entries.unshift(normalizedEntry);
  store.entries = store.entries.slice(0, MAX_JOURNAL_ENTRIES);
  store.updatedAt = nowIso();
  writeStore(store);
  return true;
}

export function listDecisionJournal({
  environment,
  symbol,
  interval,
  limit = 6
}: {
  environment: DecisionJournalEntry["environment"];
  symbol: string;
  interval: string;
  limit?: number;
}) {
  const store = readStore();
  const filtered = store.entries.filter((entry) => entry.environment === environment && entry.symbol === symbol && entry.interval === interval);
  const uniqueByCandle = new Map<string, DecisionJournalEntry>();

  for (const entry of filtered) {
    if (!uniqueByCandle.has(entry.createdAt)) {
      uniqueByCandle.set(entry.createdAt, {
        ...entry,
        waitStreak: entry.waitStreak ?? 0,
        waitLimit: entry.waitLimit ?? 3,
        waitOverrideActive: entry.waitOverrideActive ?? false,
        waitOverrideReason: entry.waitOverrideReason ?? null
      });
    }
  }

  return [...uniqueByCandle.values()].slice(0, limit);
}

export function consecutiveWaitCount({
  environment,
  symbol,
  interval
}: {
  environment: DecisionJournalEntry["environment"];
  symbol: string;
  interval: string;
}) {
  const entries = listDecisionJournal({ environment, symbol, interval, limit: 12 });
  let count = 0;

  for (const entry of entries) {
    if (entry.action !== "HOLD") break;
    count += 1;
  }

  return count;
}
