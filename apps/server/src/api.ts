// JSON API. Routes are matched by method and path pattern; add new endpoints to `routes`.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { readFileSync } from 'node:fs'
import type { FabricStore } from './fabrics/store.ts'
import { validateFabricInput } from './fabrics/validate.ts'

const { version } = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
) as { version: string }

const MAX_BODY = 64 * 1024

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Reply = { status: number; body?: unknown }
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

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Se esperaba JSON.')
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_BODY)
      throw new HttpError(413, 'Los datos son demasiado grandes.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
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

export function createApi({ fabrics }: { fabrics: FabricStore }) {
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
          const fabric = await fabrics.update(id, await validBody(req))
          return fabric ? { status: 200, body: fabric } : notFound()
        },
        DELETE: async (_req, { id }) =>
          (await fabrics.remove(id)) ? { status: 204 } : notFound(),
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
