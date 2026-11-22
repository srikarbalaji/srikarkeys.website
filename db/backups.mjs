/**
 * Database backup, validation and restore.
 *
 * Dependency-free: uses Node's built-in SQLite and filesystem modules only.
 * Snapshots are created with VACUUM INTO, which writes a consistent copy of
 * the database (including any committed WAL content) into a new file. The
 * active database is never overwritten by a backup.
 *
 * Nothing in this module is served over HTTP. Backups live under .data/,
 * which is outside public/ and excluded from Git.
 */
import { DatabaseSync } from "node:sqlite";
import {
  closeSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import path from "node:path";

const DEFAULT_KEEP = 10;

export function resolveDbPath() {
  return (
    process.env.SRIKEYS_DB_PATH ?? path.join(process.cwd(), ".data", "srikeys.db")
  );
}

export function resolveBackupDirectory(dbPath = resolveDbPath()) {
  return (
    process.env.SRIKEYS_BACKUP_DIR ?? path.join(path.dirname(dbPath), "backups")
  );
}

export function retentionLimit() {
  const raw = Number(process.env.SRIKEYS_BACKUP_KEEP);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : DEFAULT_KEEP;
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function sanitiseReason(reason) {
  const cleaned = String(reason ?? "manual")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "manual";
}

/**
 * Validates a snapshot before it can be trusted: the file must exist, open,
 * pass SQLite's integrity check, have no foreign-key violations and contain
 * the core tables.
 */
export function validateBackup(backupPath) {
  const errors = [];
  /** @type {string[]} */
  let tables = [];

  if (!existsSync(backupPath)) {
    return { ok: false, errors: ["File does not exist."], tables };
  }

  const stats = statSync(backupPath);
  if (!stats.isFile() || stats.size === 0) {
    return { ok: false, errors: ["File is empty."], tables };
  }

  let db;
  try {
    db = new DatabaseSync(backupPath, { readOnly: true });
  } catch (error) {
    return {
      ok: false,
      errors: [`Cannot open the database: ${error.message}`],
      tables,
    };
  }

  try {
    const integrity = db.prepare("PRAGMA integrity_check").all();
    const problems = integrity.filter(
      (row) => String(Object.values(row)[0]).toLowerCase() !== "ok",
    );
    if (problems.length > 0) {
      errors.push(
        `Integrity check failed: ${problems
          .map((row) => String(Object.values(row)[0]))
          .slice(0, 3)
          .join("; ")}`,
      );
    }

    const violations = db.prepare("PRAGMA foreign_key_check").all();
    if (violations.length > 0) {
      errors.push(`Foreign-key violations: ${violations.length}`);
    }

    tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => String(row.name));

    for (const required of ["_migrations", "users", "students"]) {
      if (!tables.includes(required)) {
        errors.push(`Missing required table: ${required}`);
      }
    }
  } catch (error) {
    errors.push(`Cannot read the schema: ${error.message}`);
  } finally {
    db.close();
  }

  return { ok: errors.length === 0, errors, tables };
}

/**
 * Creates a snapshot with a unique, timestamped name, then validates it.
 * A snapshot that fails validation is renamed `.invalid` and an error is
 * thrown, so a caller can never continue believing it has a usable backup.
 */
export function createBackup({
  dbPath = resolveDbPath(),
  reason = "manual",
  directory,
} = {}) {
  if (!existsSync(dbPath)) {
    throw new Error(`No database at ${dbPath}; nothing to back up.`);
  }

  const stats = statSync(dbPath);
  if (!stats.isFile() || stats.size === 0) {
    throw new Error("The database file is empty; refusing to create a backup.");
  }

  const targetDirectory = directory ?? resolveBackupDirectory(dbPath);
  mkdirSync(targetDirectory, { recursive: true });

  const stamp = timestamp();
  const label = sanitiseReason(reason);
  let target = path.join(targetDirectory, `srikeys_${stamp}_${label}.db`);
  let counter = 2;
  while (existsSync(target)) {
    target = path.join(
      targetDirectory,
      `srikeys_${stamp}_${label}_${counter}.db`,
    );
    counter += 1;
  }

  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    try {
      db.prepare("VACUUM INTO ?").run(target);
    } catch {
      // Older SQLite builds may not accept a bound VACUUM INTO target.
      db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
    }
  } finally {
    db.close();
  }

  const result = validateBackup(target);
  if (!result.ok) {
    const invalid = `${target}.invalid`;
    try {
      renameSync(target, invalid);
    } catch {
      // Leave the file in place if it cannot be renamed.
    }
    throw new Error(
      `Backup validation failed for ${path.basename(target)}: ${result.errors.join("; ")}`,
    );
  }

  return { path: target, bytes: statSync(target).size, valid: true };
}

/** Newest first. Invalid files are listed too; callers decide what to do. */
export function listBackups(directory = resolveBackupDirectory()) {
  if (!existsSync(directory)) return [];

  return readdirSync(directory)
    .filter((name) => /^srikeys_.*\.db$/.test(name))
    .map((name) => {
      const filePath = path.join(directory, name);
      const stats = statSync(filePath);
      return {
        name,
        path: filePath,
        size: stats.size,
        mtimeMs: stats.mtimeMs,
      };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs || b.name.localeCompare(a.name));
}

/**
 * Keeps the newest `keep` valid backups and deletes older valid ones.
 * Invalid snapshots are never deleted automatically (they are evidence), and
 * the newest backup is always kept.
 */
export function pruneBackups(directory = resolveBackupDirectory(), keep = retentionLimit()) {
  const limit = Math.max(1, Math.floor(keep));
  const valid = [];
  const invalid = [];

  for (const entry of listBackups(directory)) {
    if (validateBackup(entry.path).ok) valid.push(entry);
    else invalid.push(entry);
  }

  const deleted = [];
  for (const entry of valid.slice(limit)) {
    try {
      rmSync(entry.path);
      deleted.push(entry.path);
    } catch {
      // A file that cannot be removed stays; retention is best effort.
    }
  }

  return {
    kept: valid.length - deleted.length,
    deleted,
    invalid: invalid.map((entry) => entry.path),
  };
}

/**
 * Called before applying pending migrations. Throws if no valid backup can be
 * created, so a migration never runs without one.
 */
export function backupBeforeMigrations(dbPath = resolveDbPath()) {
  const backup = createBackup({ dbPath, reason: "pre-migration" });
  const pruned = pruneBackups(resolveBackupDirectory(dbPath));
  return { ...backup, pruned };
}

function copyRawDatabase(targetPath, destination) {
  mkdirSync(destination, { recursive: true });
  const base = path.basename(targetPath);
  copyFileSync(targetPath, path.join(destination, base));
  for (const suffix of ["-wal", "-shm"]) {
    if (existsSync(`${targetPath}${suffix}`)) {
      copyFileSync(`${targetPath}${suffix}`, path.join(destination, `${base}${suffix}`));
    }
  }
  return destination;
}

/**
 * Replaces `targetPath` with a validated snapshot.
 *
 * The current database is always preserved first (as a validated snapshot, or
 * raw files if it is too damaged to snapshot). If the restored copy fails
 * validation, the preserved database is put back automatically.
 */
export function restoreBackup({
  backupPath,
  targetPath = resolveDbPath(),
  directory,
} = {}) {
  const source = validateBackup(backupPath);
  if (!source.ok) {
    throw new Error(
      `Refusing to restore: ${source.errors.join("; ")}`,
    );
  }

  const backupDirectory = directory ?? resolveBackupDirectory(targetPath);
  mkdirSync(backupDirectory, { recursive: true });

  /** @type {string|null} */
  let preserved = null;
  if (existsSync(targetPath)) {
    try {
      preserved = createBackup({
        dbPath: targetPath,
        reason: "pre-restore",
        directory: backupDirectory,
      }).path;
    } catch {
      preserved = copyRawDatabase(
        targetPath,
        path.join(backupDirectory, `raw-pre-restore_${timestamp()}`),
      );
    }
  }

  const temporary = `${targetPath}.restore-${timestamp()}.tmp`;
  copyFileSync(backupPath, temporary);
  const handle = openSync(temporary, "r+");
  fsyncSync(handle);
  closeSync(handle);

  // Stale WAL/SHM files belong to the old database and must not be reused.
  for (const suffix of ["-wal", "-shm"]) {
    try {
      rmSync(`${targetPath}${suffix}`);
    } catch {
      // Absent files are fine.
    }
  }

  try {
    renameSync(temporary, targetPath);
  } catch {
    rmSync(targetPath, { force: true });
    renameSync(temporary, targetPath);
  }

  const verified = validateBackup(targetPath);
  if (!verified.ok) {
    if (preserved && preserved.endsWith(".db") && existsSync(preserved)) {
      copyFileSync(preserved, targetPath);
    } else if (preserved && existsSync(path.join(preserved, path.basename(targetPath)))) {
      copyRawDatabase(
        path.join(preserved, path.basename(targetPath)),
        backupDirectory,
      );
      copyFileSync(path.join(preserved, path.basename(targetPath)), targetPath);
      for (const suffix of ["-wal", "-shm"]) {
        const saved = path.join(preserved, `${path.basename(targetPath)}${suffix}`);
        if (existsSync(saved)) copyFileSync(saved, `${targetPath}${suffix}`);
      }
    }
    throw new Error(
      `Restored database failed validation (${verified.errors.join("; ")}). ` +
        (preserved
          ? `The previous database was put back from ${preserved}.`
          : "No previous database existed to restore."),
    );
  }

  return {
    targetPath,
    restoredFrom: backupPath,
    preserved,
    tables: verified.tables.length,
  };
}
