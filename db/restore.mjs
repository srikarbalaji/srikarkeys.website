#!/usr/bin/env node
/**
 * Restores a validated snapshot.
 *
 *   npm run db:restore -- --list
 *   npm run db:restore -- .data/backups/srikeys_..._pre-restore.db --yes-app-stopped
 *
 * For a restore drill into a copy (never the active database):
 *   npm run db:restore -- <snapshot> --target .data/tests/restore-target.db
 *
 * The active database is only replaced when the application is stopped: the
 * script refuses if the app still answers on its port, and requires the
 * explicit --yes-app-stopped acknowledgement.
 */
import net from "node:net";
import path from "node:path";
import {
  listBackups,
  resolveBackupDirectory,
  resolveDbPath,
  restoreBackup,
  validateBackup,
} from "./backups.mjs";

const args = process.argv.slice(2);

function flagValue(name) {
  const index = args.indexOf(name);
  return index !== -1 && args[index + 1] ? args[index + 1] : undefined;
}

const activeDb = resolveDbPath();
const target = path.resolve(flagValue("--target") ?? activeDb);
const targetIsActive = target === path.resolve(activeDb);
const requestedPort = Number(flagValue("--port") ?? process.env.PORT ?? 3000);
const port =
  Number.isInteger(requestedPort) && requestedPort > 0 ? requestedPort : 3000;

if (args.includes("--help") || args.includes("-h")) {
  console.log(`Usage: npm run db:restore -- <snapshot.db> [options]

Options:
  --target <path>     Restore into a copy instead of the active database (drills).
  --yes-app-stopped   Confirm the application is stopped (required for the active DB).
  --port <number>     Port checked for a running application (default 3000 or PORT).
  --list              List available snapshots and exit.`);
  process.exit(0);
}

const directory = resolveBackupDirectory(activeDb);

if (args.includes("--list")) {
  const backups = listBackups(directory);
  if (backups.length === 0) {
    console.log(`No backups in ${directory}`);
    process.exit(0);
  }
  console.log(`Backups in ${directory} (newest first):`);
  for (const entry of backups) {
    const check = validateBackup(entry.path);
    console.log(
      `  ${entry.name}  ${entry.size} bytes  ${check.ok ? "valid" : "INVALID"}`,
    );
  }
  process.exit(0);
}

/** First positional argument that is not the value of a flag. */
const valueFlags = new Set(["--target", "--port"]);
const positionals = [];
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (valueFlags.has(arg)) {
    index += 1;
    continue;
  }
  if (!arg.startsWith("--")) positionals.push(arg);
}
const snapshot = positionals[0];

if (!snapshot) {
  console.error("Provide a snapshot path. Run with --help for usage.");
  process.exit(1);
}

function portIsOpen(portNumber) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port: portNumber });
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(800, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

const resolvedSnapshot = path.resolve(snapshot);

try {
  const check = validateBackup(resolvedSnapshot);
  if (!check.ok) {
    console.error(`Snapshot is not usable: ${check.errors.join("; ")}`);
    process.exit(1);
  }

  if (targetIsActive) {
    if (!args.includes("--yes-app-stopped")) {
      console.error(
        "Refusing to replace the active database. Stop the application, then run again with --yes-app-stopped.",
      );
      process.exit(1);
    }
    if (await portIsOpen(port)) {
      console.error(
        `Something is still listening on port ${port}. Stop the application before restoring.`,
      );
      process.exit(1);
    }
  }

  const result = restoreBackup({ backupPath: resolvedSnapshot, targetPath: target });

  console.log(`Restored:  ${result.targetPath}`);
  console.log(`Snapshot:  ${result.restoredFrom}`);
  console.log(`Preserved: ${result.preserved ?? "no previous database"}`);
  console.log(`Tables:    ${result.tables}`);
  console.log("Integrity: ok (integrity_check and foreign_key_check passed)");
  if (targetIsActive) {
    console.log("Start the application only after confirming the restored data.");
  } else {
    console.log("This was a drill into a copy; the active database was not touched.");
  }
} catch (error) {
  console.error(`Restore failed: ${error.message}`);
  console.error(
    "The previous database is preserved in .data/backups/. See db/BACKUP_RESTORE.md for recovery steps.",
  );
  process.exit(1);
}
