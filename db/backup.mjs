#!/usr/bin/env node
/**
 * Creates a validated snapshot of the active database and applies retention.
 *
 *   npm run db:backup
 *   npm run db:backup -- --reason before-fee-import
 *
 * Backup location: .data/backups/ (override with SRIKEYS_BACKUP_DIR).
 */
import path from "node:path";
import {
  createBackup,
  listBackups,
  pruneBackups,
  resolveBackupDirectory,
  resolveDbPath,
  retentionLimit,
  validateBackup,
} from "./backups.mjs";

const args = process.argv.slice(2);
const reasonIndex = args.indexOf("--reason");
const reason =
  reasonIndex !== -1 && args[reasonIndex + 1] ? args[reasonIndex + 1] : "manual";

const dbPath = resolveDbPath();
const directory = resolveBackupDirectory(dbPath);

try {
  const backup = createBackup({ dbPath, reason });
  const retention = pruneBackups(directory, retentionLimit());
  const check = validateBackup(backup.path);

  console.log(`Database: ${dbPath}`);
  console.log(`Backup:   ${backup.path}`);
  console.log(`Size:     ${backup.bytes} bytes`);
  console.log(`Valid:    ${check.ok ? "yes" : "no"}`);
  console.log(
    `Retained: ${retention.kept} valid backup(s) in ${directory} (limit ${retentionLimit()})`,
  );
  if (retention.deleted.length > 0) {
    console.log(`Removed:  ${retention.deleted.length} older snapshot(s)`);
  }
  if (retention.invalid.length > 0) {
    console.log(
      `Warning:  ${retention.invalid.length} invalid snapshot(s) kept for inspection: ${retention.invalid
        .map((file) => path.basename(file))
        .join(", ")}`,
    );
  }

  const all = listBackups(directory);
  if (all.length > 0) {
    console.log("Snapshots (newest first):");
    for (const entry of all.slice(0, retentionLimit())) {
      console.log(`  ${entry.name}  ${entry.size} bytes`);
    }
  }
} catch (error) {
  console.error(`Backup failed: ${error.message}`);
  process.exit(1);
}
