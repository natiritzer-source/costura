// Copies of the data folder, one folder each (2026-12-14_15-30-05). A copy can
// be used as DATA_DIR as it is: costura.sqlite and the photos. Made only when something changed.
import { createHash } from 'node:crypto'
import { constants, existsSync } from 'node:fs'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import {
  collectionTables,
  databaseFile,
  openDatabase,
} from '../store/database.ts'

const NAME = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/
const MANIFEST = 'copia.json'
const TMP = '.a-medias-'
const KEEP_LATEST = 24
const KEEP_DAYS = 30
const HOUR = 60 * 60 * 1000

const two = (n: number) => String(n).padStart(2, '0')
const day = (d: Date) =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
const nameOf = (d: Date) =>
  `${day(d)}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`

// The copies to delete: all but the latest ones, the last of each day for a
// month, and the last of each month. Folders that are not copies are left alone.
export function toDelete(names: string[], now: Date): string[] {
  const copies = names
    .filter((n) => NAME.test(n))
    .sort((a, b) => b.localeCompare(a))
  const since = day(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - KEEP_DAYS),
  )
  const seen = new Set<string>()
  return copies.filter((name, i) => {
    const date = name.slice(0, 10)
    const month = name.slice(0, 7)
    const lastOfDay = !seen.has(date) && date >= since
    const lastOfMonth = !seen.has(month)
    seen.add(date).add(month)
    return i >= KEEP_LATEST && !lastOfDay && !lastOfMonth
  })
}

// The names in a folder; none when it does not exist.
async function names(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir)).sort()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

export type BackupStatus = {
  dir: string
  last: string | null
  count: number
  error: string | null // why the latest try failed
}

export function createBackups({
  dataDir,
  dir,
  now = () => new Date(),
}: {
  dataDir: string
  dir: string
  now?: () => Date
}) {
  let queue: Promise<unknown> = Promise.resolve()
  let error: string | null = null

  const copies = async () => (await names(dir)).filter((n) => NAME.test(n))

  async function manifest(name: string) {
    try {
      return JSON.parse(
        await readFile(path.join(dir, name, MANIFEST), 'utf8'),
      ) as { createdAt: string; fingerprint: string }
    } catch {
      return null
    }
  }

  async function copy() {
    const previous = await copies()
    if (!existsSync(databaseFile(dataDir))) {
      if (previous.length)
        throw new Error(`No encuentro tus datos en ${dataDir}.`)
      return // Nothing saved yet.
    }
    const db = openDatabase(dataDir)
    const check = db.prepare('PRAGMA quick_check').get() as
      Record<string, string> | undefined
    if (Object.values(check ?? {})[0] !== 'ok')
      throw new Error('La base costura.sqlite está dañada. No la copié.')
    const hash = createHash('sha256')
    let rows = 0
    for (const table of collectionTables(db)) {
      const records = db
        .prepare(`SELECT id, data FROM "${table}" ORDER BY id`)
        .all() as { id: string; data: string }[]
      rows += records.length
      hash.update(table).update('\0')
      for (const row of records)
        hash.update(row.id).update('\0').update(row.data).update('\0')
    }
    // A photo never changes once saved, so its name is enough.
    const photos = (await names(path.join(dataDir, 'files'))).filter(
      (n) => !n.startsWith('.'),
    )
    hash.update(photos.join('\0'))
    const fingerprint = hash.digest('hex')
    // The server creates an empty database on start: nothing saved yet.
    if (!rows && !photos.length && !previous.length) return
    const latest = previous.at(-1)
    if (latest && (await manifest(latest))?.fingerprint === fingerprint) return

    const at = now()
    await mkdir(dir, { recursive: true, mode: 0o700 })
    // Built aside and renamed at the end: a copy is whole or is not there.
    const tmp = await mkdtemp(path.join(dir, TMP))
    try {
      // A consistent copy of the database, even while it is being written.
      db.prepare('VACUUM INTO ?').run(path.join(tmp, 'costura.sqlite'))
      await mkdir(path.join(tmp, 'files'))
      for (const photo of photos) {
        try {
          // A clone where the disk can: it takes no extra space.
          await copyFile(
            path.join(dataDir, 'files', photo),
            path.join(tmp, 'files', photo),
            constants.COPYFILE_FICLONE,
          )
        } catch (e) {
          // Deleted in the app meanwhile.
          if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
        }
      }
      await writeFile(
        path.join(tmp, MANIFEST),
        JSON.stringify({ createdAt: at.toISOString(), fingerprint }) + '\n',
      )
      await rename(tmp, path.join(dir, nameOf(at)))
    } catch (e) {
      await rm(tmp, { recursive: true, force: true })
      throw e
    }
    for (const name of toDelete(await copies(), at))
      await rm(path.join(dir, name), { recursive: true, force: true })
  }

  // Copies if something changed. Never throws: the status tells what happened.
  function run(): Promise<void> {
    const next = queue.then(async () => {
      try {
        await copy()
        error = null
      } catch (e) {
        error = (e as Error).message
        console.error('Copia de seguridad:', error)
      }
    })
    queue = next
    return next
  }

  return {
    run,
    async status(): Promise<BackupStatus> {
      const all = await copies()
      const last = all.at(-1)
      return {
        dir,
        last: last ? ((await manifest(last))?.createdAt ?? null) : null,
        count: all.length,
        error,
      }
    },
    // One now and then every hour while the server runs.
    start() {
      void run()
      const timer = setInterval(() => void run(), HOUR)
      timer.unref()
    },
  }
}

export type Backups = ReturnType<typeof createBackups>
