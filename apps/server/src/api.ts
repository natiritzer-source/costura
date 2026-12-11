// JSON API. Each route is one entry in `routes`; add new endpoints here.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { readFileSync } from 'node:fs'

const { version } = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
) as { version: string }

type Handler = (req: IncomingMessage) => Promise<unknown> | unknown

const routes: Record<string, Partial<Record<string, Handler>>> = {
  '/api/health': {
    GET: () => ({ status: 'ok', version, time: new Date().toISOString() }),
  },
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(body))
}

export async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
) {
  const route = routes[pathname]
  if (!route) return sendJson(res, 404, { error: 'Not found.' })
  const handler = route[req.method ?? 'GET']
  if (!handler) {
    res.setHeader('Allow', Object.keys(route).join(', '))
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }
  return sendJson(res, 200, await handler(req))
}
