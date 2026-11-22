import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { backupBeforeMigrations } from "../db/backups.mjs";

/**
 * Shared SQLite connection for the public site and both portals.
 *
 * The database lives on disk at .data/srikeys.db and is intentionally kept
 * behind these helpers so a future managed database only replaces this file.
 * SQLite requires a Node server with a persistent disk; see the Task 06 report.
 */

export type SqlValue = string | number | null | bigint | Uint8Array;

const databasePath =
  process.env.SRIKEYS_DB_PATH ?? path.join(process.cwd(), ".data", "srikeys.db");

const globalRef = globalThis as typeof globalThis & {
  __srikeysDb?: DatabaseSync;
};

function openDatabase(): DatabaseSync {
  mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(
    "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;",
  );
  db.exec(readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  applyMigrations(db);
  return db;
}

/**
 * Applies every unapplied file in db/migrations, in filename order, once.
 * Foreign keys are disabled only for the duration of a migration so tables
 * whose constraints block a requirement can be rebuilt without losing rows.
 */
function applyMigrations(db: DatabaseSync): void {
  const directory =
    process.env.SRIKEYS_MIGRATIONS_DIR ?? path.join(process.cwd(), "db", "migrations");
  let files: string[];
  try {
    files = readdirSync(directory)
      .filter((name) => name.endsWith(".sql"))
      .sort();
  } catch {
    return;
  }

  const pending = files.filter(
    (file) =>
      !db.prepare("SELECT name FROM _migrations WHERE name = ?").get(file),
  );
  if (pending.length === 0) return;

  // No pending migration may run without a validated snapshot of the current
  // database. backupBeforeMigrations throws, so the process stops instead of
  // migrating unprotected.
  const backup = backupBeforeMigrations(databasePath);
  console.log(
    `[db] pre-migration backup: ${path.basename(backup.path)} ` +
      `(${backup.bytes} bytes, ${backup.pruned.kept} snapshot(s) retained)`,
  );

  for (const file of pending) {
    const sql = readFileSync(path.join(directory, file), "utf8");
    db.exec("PRAGMA foreign_keys = OFF");
    try {
      db.exec("BEGIN IMMEDIATE");
      db.exec(sql);
      db.prepare(
        "INSERT INTO _migrations (name, applied_at) VALUES (?, ?)",
      ).run(file, new Date().toISOString());
      db.exec("COMMIT");
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // The transaction may already be closed.
      }
      db.exec("PRAGMA foreign_keys = ON");
      throw error;
    }
    db.exec("PRAGMA foreign_keys = ON");

    const violations = db.prepare("PRAGMA foreign_key_check").all();
    if (violations.length > 0) {
      throw new Error(`Foreign key violations after applying ${file}`);
    }
  }
}

/** One connection per server process, created lazily on first query. */
export function getDb(): DatabaseSync {
  if (!globalRef.__srikeysDb) globalRef.__srikeysDb = openDatabase();
  return globalRef.__srikeysDb;
}

export function all<T>(sql: string, ...params: SqlValue[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

export function one<T>(sql: string, ...params: SqlValue[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

export function run(sql: string, ...params: SqlValue[]) {
  return getDb().prepare(sql).run(...params);
}

/** Keep multi-row writes atomic. */
export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
