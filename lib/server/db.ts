import fs from "node:fs/promises";
import path from "node:path";
import { createSeedDatabase, type DatabaseSchema } from "./seed";

interface GlobalDbState {
  cache: DatabaseSchema | null;
  cachePath: string | null;
  writeChain: Promise<void>;
}

const globalForDb = globalThis as typeof globalThis & {
  __onceNepalDb?: GlobalDbState;
};

function getGlobalState(): GlobalDbState {
  if (!globalForDb.__onceNepalDb) {
    globalForDb.__onceNepalDb = {
      cache: null,
      cachePath: null,
      writeChain: Promise.resolve(),
    };
  }
  return globalForDb.__onceNepalDb;
}

export function getDbFilePath(): string {
  const custom = process.env.FAKE_DB_PATH?.trim();
  if (custom) {
    return path.isAbsolute(custom)
      ? custom
      : path.join(/*turbopackIgnore: true*/ process.cwd(), custom);
  }
  return path.join(process.cwd(), ".data", "db.json");
}

async function writeJsonAtomic(filePath: string, data: DatabaseSchema): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const serialized = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;

  await fs.writeFile(tmpPath, serialized, "utf8");
  try {
    await fs.rename(tmpPath, filePath);
  } catch {
    // Windows fallback if destination is briefly locked
    await fs.writeFile(filePath, serialized, "utf8");
    await fs.unlink(tmpPath).catch(() => undefined);
  }
}

async function loadOrSeedDb(filePath: string): Promise<DatabaseSchema> {
  const state = getGlobalState();
  if (state.cache && state.cachePath === filePath) {
    return state.cache;
  }

  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.cities &&
      Array.isArray(parsed.hotels) &&
      Array.isArray(parsed.users)
    ) {
      const normalized: DatabaseSchema = {
        ...createSeedDatabase(),
        ...parsed,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        vendorListings: Array.isArray(parsed.vendorListings)
          ? parsed.vendorListings
          : [],
        tripsByUser:
          parsed.tripsByUser && typeof parsed.tripsByUser === "object"
            ? parsed.tripsByUser
            : {},
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        seatHolds: Array.isArray(parsed.seatHolds) ? parsed.seatHolds : [],
      };
      state.cache = normalized;
      state.cachePath = filePath;
      return normalized;
    }
  } catch {
    // File missing or invalid — seed below
  }

  const seeded = createSeedDatabase();
  await writeJsonAtomic(filePath, seeded);
  state.cache = seeded;
  state.cachePath = filePath;
  return seeded;
}

export async function readDb(): Promise<DatabaseSchema> {
  const filePath = getDbFilePath();
  return loadOrSeedDb(filePath);
}

export async function mutateDb<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const state = getGlobalState();
  const filePath = getDbFilePath();

  const task = state.writeChain.then(async () => {
    const db = await loadOrSeedDb(filePath);
    const workingCopy = structuredClone(db);
    const result = await mutator(workingCopy);
    await writeJsonAtomic(filePath, workingCopy);
    state.cache = workingCopy;
    state.cachePath = filePath;
    return result;
  });

  state.writeChain = task.then(
    () => undefined,
    () => undefined
  );

  return task;
}

export async function resetDb(): Promise<DatabaseSchema> {
  const state = getGlobalState();
  const filePath = getDbFilePath();

  const task = state.writeChain.then(async () => {
    const seeded = createSeedDatabase();
    await writeJsonAtomic(filePath, seeded);
    state.cache = seeded;
    state.cachePath = filePath;
    return seeded;
  });

  state.writeChain = task.then(
    () => undefined,
    () => undefined
  );

  return task;
}

export function clearDbCacheForTests(): void {
  const state = getGlobalState();
  state.cache = null;
  state.cachePath = null;
}
