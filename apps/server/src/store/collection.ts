// Keeps one collection (fabrics, notions…) in a JSON file in DATA_DIR. Writes go
// one at a time and replace the file atomically (temp file + rename), so a crash
// never leaves half a file. Records saved before a field existed get `defaults`.
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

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
  const file = path.join(dir, fileName)
  let queue: Promise<unknown> = Promise.resolve()

  async function read(): Promise<T[]> {
    let raw: string
    try {
      raw = await readFile(file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }
    if (!raw.trim()) return []
    const items = (JSON.parse(raw) as Record<string, T[]>)[key] ?? []
    return items.map((item) => upgrade({ ...defaults, ...item }))
  }

  async function write(items: T[]) {
    await mkdir(dir, { recursive: true })
    const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`
    await writeFile(
      tmp,
      JSON.stringify({ version: 1, [key]: items }, null, 2) + '\n',
    )
    await rename(tmp, file)
  }

  // Runs read-modify-write steps one after another.
  function exclusive<R>(change: (items: T[]) => Promise<R> | R): Promise<R> {
    const run = queue.then(async () => change(await read()))
    queue = run.catch(() => undefined)
    return run
  }

  const newest = (a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt)

  return {
    dir,
    async list() {
      await queue
      return (await read()).sort(newest)
    },
    async get(id: string) {
      await queue
      return (await read()).find((item) => item.id === id)
    },
    create(input: Input) {
      return exclusive(async (items) => {
        const now = new Date().toISOString()
        const item = {
          id: randomUUID(),
          ...input,
          createdAt: now,
          updatedAt: now,
        } as T
        await write([...items, item])
        return item
      })
    },
    update(id: string, input: Input) {
      return exclusive(async (items) => {
        const current = items.find((item) => item.id === id)
        if (!current) return undefined
        const item = {
          ...current,
          ...input,
          id,
          updatedAt: new Date().toISOString(),
        } as T
        await write(items.map((i) => (i.id === id ? item : i)))
        return item
      })
    },
    remove(id: string) {
      return exclusive(async (items) => {
        if (!items.some((item) => item.id === id)) return false
        await write(items.filter((item) => item.id !== id))
        return true
      })
    },
  }
}
