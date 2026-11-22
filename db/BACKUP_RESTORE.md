# Database backup and restore

SriKeys Academy keeps its data in a single SQLite file (`.data/srikeys.db`).
This procedure protects it before migrations and explains how to restore it.

Everything here is dependency-free and runs on the same Node 24 host as the
application. No paid service is involved.

## Where backups live

```
.data/backups/srikeys_<timestamp>_<reason>.db
```

- `.data/` is excluded from Git (`.gitignore`) and is never served by Next.js —
  only `public/` is public, so snapshots are not reachable by URL.
- Override the location with `SRIKEYS_BACKUP_DIR`, the database with
  `SRIKEYS_DB_PATH`, and the retention count with `SRIKEYS_BACKUP_KEEP`.
- Snapshots contain student data. Treat the folder as confidential and keep it
  out of shared drives and support tickets.

## Automatic protection before migrations

`lib/db.ts` and `db/seed.mjs` both check for unapplied files in
`db/migrations/`. If any are pending, they:

1. create a snapshot with `VACUUM INTO` and a unique timestamped name;
2. validate it (opens, `PRAGMA integrity_check`, `PRAGMA foreign_key_check`,
   required tables present);
3. apply retention (newest 10 valid snapshots);
4. only then run the migration.

If the snapshot or its validation fails, the process stops with an error and no
migration is applied. There is no "continue anyway" path.

## Manual backup

```bash
npm run db:backup
npm run db:backup -- --reason before-fee-import
```

The command prints the snapshot path, size, validity and how many snapshots
are retained. It never overwrites the active database or an existing snapshot
(names are unique, with a numeric suffix on collision).

## Restore procedure

> The active database must not be in use while it is replaced. Stop the
> application first.

1. **Stop the application.** Stop the dev server or production process. The
   restore command also refuses to touch the active database while anything
   answers on the application port (default `3000`, override with `PORT` or
   `--port`).
2. **Choose a snapshot.**
   ```bash
   npm run db:restore -- --list
   ```
   Each line shows the filename, size and whether it validates.
3. **Restore.**
   ```bash
   npm run db:restore -- .data/backups/srikeys_2026-11-22T11-30-00-000Z_pre-migration.db --yes-app-stopped
   ```
   The script:
   - re-validates the snapshot before touching anything;
   - preserves the current database as a fresh `pre-restore` snapshot (or as
     raw files under `raw-pre-restore_<timestamp>/` if it cannot be snapshotted);
   - removes stale `-wal`/`-shm` files;
   - replaces the database atomically (copy to a temporary file, fsync, rename);
   - runs `integrity_check` and `foreign_key_check` on the restored file.
4. **Confirm, then start the application.**

### If restoration fails

The command exits non-zero and says whether the previous database was put back.
Check, in order:

1. `.data/backups/` — the snapshot taken automatically at the start of the
   restore (`..._pre-restore.db`) is the exact state before the attempt.
2. If the restored file failed validation, the script already copied that
   `pre-restore` snapshot back over the active database and re-validated it.
3. If the database file is missing or unusable, manually copy the newest valid
   snapshot into place:
   ```bash
   npm run db:restore -- --list
   npm run db:restore -- .data/backups/<snapshot>.db --yes-app-stopped
   ```
4. If the command itself cannot run, copy a snapshot over `.data/srikeys.db`
   with the application stopped, and delete `.data/srikeys.db-wal` and
   `.data/srikeys.db-shm` first.
5. Start the application and check sign-in, the student dashboard and one fee
   record before resuming normal use.

### Restore drill (safe, does not touch the live database)

```bash
cp .data/srikeys.db .data/tests/restore-target.db   # or any copy
npm run db:restore -- .data/backups/<snapshot>.db --target .data/tests/restore-target.db
```

`--target` restores into a copy and skips the application-stopped requirement,
because the live database is untouched.

## What is validated

A snapshot is only accepted when:

- the file exists and is not empty;
- SQLite can open it;
- `PRAGMA integrity_check` returns `ok` for every row;
- `PRAGMA foreign_key_check` returns no violations;
- `_migrations`, `users` and `students` exist.

Invalid files are never deleted automatically (they are kept as evidence) and
are never counted toward the retention limit.

## Retention

- The newest **10 valid** snapshots are kept; older valid ones are deleted.
- The newest snapshot is never deleted, even if `SRIKEYS_BACKUP_KEEP` is set
  to a low value.
- Invalid snapshots are preserved for inspection.

## Limitations

- Snapshots are on the same machine and disk as the database. They protect
  against a bad migration or a mistaken restore, not against disk failure or
  host loss. Copy snapshots off-machine before using real student data.
- A snapshot is a full copy of the database, so storage grows with the number
  of retained files (10 by default).
- Restoring on a different host requires copying the snapshot there first.
- This procedure does not cover uploaded files in `.data/uploads/`. Those need
  the same treatment — or object storage — before real deployment.
