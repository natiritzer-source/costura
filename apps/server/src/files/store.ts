// Photos and other files in DATA_DIR/files. Ids are random UUIDs plus an
// extension, so a path can never be guessed or escape the folder.
import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { statSync } from 'node:fs'
import path from 'node:path'
import { DOCUMENT_ID } from '../shared/validate.ts'

export const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
export const FILE_TYPES: Record<string, string> = {
  ...IMAGE_TYPES,
  'application/pdf': 'pdf',
  'model/stl': 'stl',
  'model/3mf': '3mf',
}
export const typeOf = (id: string) =>
  Object.keys(FILE_TYPES).find((t) => id.endsWith('.' + FILE_TYPES[t])) ??
  'application/octet-stream'

export function createFileStore(dir: string) {
  return {
    async save(data: Buffer, type: string): Promise<string> {
      const ext = FILE_TYPES[type]
      if (!ext) throw new Error(`Unsupported type ${type}`)
      await mkdir(dir, { recursive: true })
      const id = `${randomUUID()}.${ext}`
      await writeFile(path.join(dir, id), data, { flag: 'wx' })
      return id
    },
    // The file's path, or null when the id is not valid or the file is gone.
    open(id: string): string | null {
      if (!DOCUMENT_ID.test(id)) return null
      const file = path.join(dir, id)
      return statSync(file, { throwIfNoEntry: false })?.isFile() ? file : null
    },
    async remove(id: string) {
      if (DOCUMENT_ID.test(id)) await rm(path.join(dir, id), { force: true })
    },
  }
}

export type FileStore = ReturnType<typeof createFileStore>
