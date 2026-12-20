// All the lists live in one SQLite file, DATA_DIR/costura.sqlite (like wedding).
// One connection per folder, shared by every store in the process.
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const databaseFile = (dir: string) =>
  path.join(path.resolve(dir), 'costura.sqlite')

const open = new Map<string, DatabaseSync>()

export function openDatabase(dir: string): DatabaseSync {
  const file = databaseFile(dir)
  const cached = open.get(file)
  // The folder was deleted or replaced under us: start again on the new file.
  if (cached && existsSync(file)) return cached
  cached?.close()
  mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  // Rollback journal (the default) rather than WAL: it also works on network
  // and FUSE shares such as Unraid's /mnt/user.
  db.exec('PRAGMA busy_timeout = 5000')
  // Which old .json files were already imported (see collection.ts).
  db.exec(
    'CREATE TABLE IF NOT EXISTS _imports (file TEXT PRIMARY KEY, at TEXT NOT NULL)',
  )
  open.set(file, db)
  return db
}

// Table names come from our own code (telas, merceria…), never from a request.
export function createTable(db: DatabaseSync, table: string) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS "${table}" (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    )`,
  )
}

// The tables that hold lists, in name order (not _imports).
export function collectionTables(db: DatabaseSync): string[] {
  return (
    db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY name",
      )
      .all() as { name: string }[]
  ).map((row) => row.name)
}
