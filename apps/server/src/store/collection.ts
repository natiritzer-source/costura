// Keeps one list (fabrics, notions…) in a table of DATA_DIR/costura.sqlite,
// each record whole as JSON. The table is named after the list's old .json
// file, which is imported once, all or nothing, and then left untouched.
// Records saved before a field existed get `defaults`.
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createTable, openDatabase } from './database.ts'

type Stored = { id: string; createdAt: string; updatedAt: string }

export function createCollectionStore<T extends Stored>(
  dir: string,
  fileName: string,
  key: string,
  defaults: Partial<T>,
  // Fixes records saved before a nested field existed.
  upgrade: (item: T) => T = (item) => item,
) {
  type Input = Omit<T, 'id' | 'createdAt' | 'updatedAt'>
  const table = fileName.replace(/\.json$/, '')
  const db = () => openDatabase(dir)
  createTable(db(), table)
  importJson(dir, fileName, key, table)

  const parse = (row: { data: string }) =>
    upgrade({ ...defaults, ...(JSON.parse(row.data) as T) })

  function save(item: T) {
    db()
      .prepare(
        `INSERT INTO "${table}" (id, created_at, updated_at, data) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data`,
      )
      // Very old records may lack createdAt.
      .run(
        item.id,
        item.createdAt ?? item.updatedAt,
        item.updatedAt,
        JSON.stringify(item),
      )
  }

  function find(id: string): T | undefined {
    const row = db()
      .prepare(`SELECT data FROM "${table}" WHERE id = ?`)
      .get(id) as { data: string } | undefined
    return row && parse(row)
  }

  return {
    dir,
    async list(): Promise<T[]> {
      const rows = db().prepare(`SELECT data FROM "${table}"`).all() as {
        data: string
      }[]
      return rows
        .map(parse)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    async get(id: string) {
      return find(id)
    },
    async create(input: Input) {
      const now = new Date().toISOString()
      const item = {
        id: randomUUID(),
        ...input,
        createdAt: now,
        updatedAt: now,
      } as T
      save(item)
      return item
    },
    async update(id: string, input: Input) {
      const current = find(id)
      if (!current) return undefined
      const item = {
        ...current,
        ...input,
        id,
        updatedAt: new Date().toISOString(),
      } as T
      save(item)
      return item
    },
    async remove(id: string) {
      return (
        Number(
          db().prepare(`DELETE FROM "${table}" WHERE id = ?`).run(id).changes,
        ) > 0
      )
    },
  }
}

// The first time, the list's old .json goes into its empty table, all or
// nothing. A damaged file stops the start: better than an empty list.
function importJson(dir: string, fileName: string, key: string, table: string) {
  const file = path.join(dir, fileName)
  const db = openDatabase(dir)
  // Once a list is in the database, its .json is never read again, even if
  // the list is later emptied.
  if (db.prepare('SELECT 1 FROM _imports WHERE file = ?').get(fileName)) return
  if (db.prepare(`SELECT 1 FROM "${table}" LIMIT 1`).get()) return
  if (!existsSync(file)) return
  const raw = readFileSync(file, 'utf8')
  db.exec('BEGIN')
  try {
    const items = raw.trim()
      ? ((JSON.parse(raw) as Record<string, Stored[]>)[key] ?? [])
      : []
    const insert = db.prepare(
      `INSERT INTO "${table}" (id, created_at, updated_at, data) VALUES (?, ?, ?, ?)`,
    )
    // Very old records may lack their dates.
    for (const item of items)
      insert.run(
        item.id,
        item.createdAt ?? item.updatedAt ?? '',
        item.updatedAt ?? item.createdAt ?? '',
        JSON.stringify(item),
      )
    db.prepare('INSERT INTO _imports (file, at) VALUES (?, ?)').run(
      fileName,
      new Date().toISOString(),
    )
    db.exec('COMMIT')
    console.log(`Imported ${items.length} from ${fileName} into costura.sqlite`)
  } catch (error) {
    db.exec('ROLLBACK')
    throw new Error(`Could not import ${file}: ${String(error)}`, {
      cause: error,
    })
  }
}
