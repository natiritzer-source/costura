// Keeps the fabrics in DATA_DIR/telas.json. Writes go one at a time and replace
// the file atomically (temp file + rename), so a crash never leaves half a file.
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { FABRIC_DEFAULTS, type Fabric, type FabricInput } from './model.ts'

type FileShape = { version: 1; fabrics: Fabric[] }

export function createFabricStore(dir: string) {
  const file = path.join(dir, 'telas.json')
  let queue: Promise<unknown> = Promise.resolve()

  async function read(): Promise<Fabric[]> {
    let raw: string
    try {
      raw = await readFile(file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }
    if (!raw.trim()) return []
    return (JSON.parse(raw) as FileShape).fabrics.map((f) => ({
      ...FABRIC_DEFAULTS,
      ...f,
    }))
  }

  async function write(fabrics: Fabric[]) {
    await mkdir(dir, { recursive: true })
    const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`
    const data: FileShape = { version: 1, fabrics }
    await writeFile(tmp, JSON.stringify(data, null, 2) + '\n')
    await rename(tmp, file)
  }

  // Runs read-modify-write steps one after another.
  function exclusive<T>(
    change: (fabrics: Fabric[]) => Promise<T> | T,
  ): Promise<T> {
    const run = queue.then(async () => change(await read()))
    queue = run.catch(() => undefined)
    return run
  }

  const newest = (a: Fabric, b: Fabric) =>
    b.updatedAt.localeCompare(a.updatedAt)

  return {
    dir,
    async list() {
      await queue
      return (await read()).sort(newest)
    },
    async get(id: string) {
      await queue
      return (await read()).find((f) => f.id === id)
    },
    create(input: FabricInput) {
      return exclusive(async (fabrics) => {
        const now = new Date().toISOString()
        const fabric: Fabric = {
          id: randomUUID(),
          ...input,
          createdAt: now,
          updatedAt: now,
        }
        await write([...fabrics, fabric])
        return fabric
      })
    },
    update(id: string, input: FabricInput) {
      return exclusive(async (fabrics) => {
        const current = fabrics.find((f) => f.id === id)
        if (!current) return undefined
        const fabric: Fabric = {
          ...current,
          ...input,
          id,
          updatedAt: new Date().toISOString(),
        }
        await write(fabrics.map((f) => (f.id === id ? fabric : f)))
        return fabric
      })
    },
    remove(id: string) {
      return exclusive(async (fabrics) => {
        if (!fabrics.some((f) => f.id === id)) return false
        await write(fabrics.filter((f) => f.id !== id))
        return true
      })
    },
  }
}

export type FabricStore = ReturnType<typeof createFabricStore>
