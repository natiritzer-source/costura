// JSON API. Routes are matched by method and path pattern; add new endpoints to `routes`.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createReadStream, readFileSync } from 'node:fs'
import { FILE_TYPES, typeOf, type FileStore } from './files/store.ts'
import type { Fabric } from './fabrics/model.ts'
import type { FabricStore } from './fabrics/store.ts'
import { validateFabricInput } from './fabrics/validate.ts'

const { version } = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
) as { version: string }

const MAX_JSON = 64 * 1024
const MAX_FILE = 5 * 1024 * 1024

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Reply = {
  status: number
  body?: unknown
  file?: { path: string; type: string }
}
type Handler = (
  req: IncomingMessage,
  params: Record<string, string>,
) => Promise<Reply> | Reply

export function sendJson(res: ServerResponse, status: number, body?: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(body === undefined ? undefined : JSON.stringify(body))
}

async function readBody(req: IncomingMessage, max: number): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > max) throw new HttpError(413, 'Los datos son demasiado grandes.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Se esperaba JSON.')
  }
  const body = await readBody(req, MAX_JSON)
  try {
    return JSON.parse(body.toString('utf8'))
  } catch {
    throw new HttpError(400, 'Los datos no son JSON válido.')
  }
}

async function validBody(req: IncomingMessage) {
  const result = validateFabricInput(await readJson(req))
  if (!result.ok) throw new HttpError(400, result.error)
  return result.value
}

const notFound = (): Reply => ({
  status: 404,
  body: { error: 'Esta tela no existe.' },
})

const fileIds = (f: Fabric) => f.photos.flatMap((p) => [p.full, p.thumb])

export function createApi({
  fabrics,
  files,
}: {
  fabrics: FabricStore
  files: FileStore
}) {
  // Deletes the files of `before` that no fabric uses any more.
  async function cleanUp(before: Fabric) {
    const used = new Set((await fabrics.list()).flatMap(fileIds))
    await Promise.all(
      fileIds(before)
        .filter((id) => !used.has(id))
        .map((id) => files.remove(id)),
    )
  }

  const routes: {
    pattern: string
    methods: Partial<Record<string, Handler>>
  }[] = [
    {
      pattern: '/api/health',
      methods: {
        GET: () => ({
          status: 200,
          body: { status: 'ok', version, time: new Date().toISOString() },
        }),
      },
    },
    {
      pattern: '/api/fabrics',
      methods: {
        GET: async () => ({ status: 200, body: await fabrics.list() }),
        POST: async (req) => ({
          status: 201,
          body: await fabrics.create(await validBody(req)),
        }),
      },
    },
    {
      pattern: '/api/fabrics/:id',
      methods: {
        GET: async (_req, { id }) => {
          const fabric = await fabrics.get(id)
          return fabric ? { status: 200, body: fabric } : notFound()
        },
        PUT: async (req, { id }) => {
          const input = await validBody(req)
          const before = await fabrics.get(id)
          const fabric = await fabrics.update(id, input)
          if (!fabric || !before) return notFound()
          await cleanUp(before)
          return { status: 200, body: fabric }
        },
        DELETE: async (_req, { id }) => {
          const before = await fabrics.get(id)
          if (!before || !(await fabrics.remove(id))) return notFound()
          await cleanUp(before)
          return { status: 204 }
        },
      },
    },
    {
      pattern: '/api/files',
      methods: {
        POST: async (req) => {
          const type = (req.headers['content-type'] ?? '')
            .split(';')[0]
            .trim()
            .toLowerCase()
          if (!FILE_TYPES[type])
            throw new HttpError(415, 'Solo fotos JPG, PNG o WebP.')
          const data = await readBody(req, MAX_FILE)
          if (!data.length) throw new HttpError(400, 'El archivo está vacío.')
          return { status: 201, body: { id: await files.save(data, type) } }
        },
      },
    },
    {
      pattern: '/api/files/:id',
      methods: {
        GET: (_req, { id }) => {
          const file = files.open(id)
          return file
            ? { status: 200, file: { path: file, type: typeOf(id) } }
            : { status: 404, body: { error: 'No encontrado.' } }
        },
      },
    },
  ]

  function match(
    pattern: string,
    pathname: string,
  ): Record<string, string> | null {
    const want = pattern.split('/')
    const got = pathname.split('/')
    if (want.length !== got.length) return null
    const params: Record<string, string> = {}
    for (let i = 0; i < want.length; i++) {
      if (want[i].startsWith(':')) {
        if (!got[i]) return null
        params[want[i].slice(1)] = got[i]
      } else if (want[i] !== got[i]) return null
    }
    return params
  }

  return async function handleApi(
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
  ) {
    for (const route of routes) {
      const params = match(route.pattern, pathname)
      if (!params) continue
      const handler = route.methods[req.method ?? 'GET']
      if (!handler) {
        res.setHeader('Allow', Object.keys(route.methods).join(', '))
        return sendJson(res, 405, { error: 'Método no permitido.' })
      }
      try {
        const reply = await handler(req, params)
        if (reply.file) {
          const stream = createReadStream(reply.file.path)
          // Deleted or unreadable since it was found: answer 404 or cut the reply, never crash.
          stream.on('error', () =>
            res.headersSent
              ? res.destroy()
              : sendJson(res, 404, { error: 'No encontrado.' }),
          )
          stream.once('open', () => {
            res.writeHead(200, {
              'Content-Type': reply.file!.type,
              'Cache-Control': 'public, max-age=31536000, immutable',
              'X-Content-Type-Options': 'nosniff',
            })
            stream.pipe(res)
          })
          return
        }
        return sendJson(res, reply.status, reply.body)
      } catch (error) {
        if (error instanceof HttpError)
          return sendJson(res, error.status, { error: error.message })
        throw error
      }
    }
    return sendJson(res, 404, { error: 'No encontrado.' })
  }
}
