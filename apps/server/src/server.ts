// Costura server: the JSON API under /api and the built React app for every other path.
// Plain node:http, no framework, like job-search-engine.
import http from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { createApi } from './api.ts'
import { createAuth } from './auth.ts'
import {
  readPage as realReadPage,
  type PageReader,
} from './import/read-page.ts'
import type { Backups } from './backups/backups.ts'
import { createFabricStore } from './fabrics/store.ts'
import { createFileStore } from './files/store.ts'
import { createNotionStore } from './notions/store.ts'
import { createPeopleStore } from './people/store.ts'
import { createTemplateStore } from './templates/store.ts'
import { createCollectionsStore } from './collections/store.ts'
import { createLooseStore } from './loose/store.ts'
import { createProjectStore } from './projects/store.ts'
import { createYarnStore } from './yarns/store.ts'
import { createFilamentStore } from './filaments/store.ts'
import { moveWishFabrics } from './wishes/migrate.ts'
import { createWishStore } from './wishes/store.ts'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
}

export function createServer({
  webDir,
  dataDir,
  readPage = realReadPage,
  backups,
  password,
  wrongPasswordDelayMs,
}: {
  webDir: string
  dataDir: string
  // APP_PASSWORD: without it the app asks for nothing (CO-96).
  password?: string
  wrongPasswordDelayMs?: number
  // Tests pass a fake so they never use the network.
  readPage?: PageReader
  backups?: Backups
}) {
  const root = path.resolve(webDir)
  const auth = createAuth({ password, wrongPasswordDelayMs })
  const fabrics = createFabricStore(path.resolve(dataDir))
  const projects = createProjectStore(path.resolve(dataDir))
  const wishes = createWishStore(path.resolve(dataDir))
  // Before answering, fabrics marked as a wish move to the wishlist (CO-93).
  const ready = moveWishFabrics({ fabrics, projects, wishes }).catch(
    (error: unknown) => console.error('Moving wishes failed:', error),
  )
  const handleApi = createApi({
    fabrics,
    notions: createNotionStore(path.resolve(dataDir)),
    yarns: createYarnStore(path.resolve(dataDir)),
    filaments: createFilamentStore(path.resolve(dataDir)),
    projects,
    people: createPeopleStore(path.resolve(dataDir)),
    templates: createTemplateStore(path.resolve(dataDir)),
    collections: createCollectionsStore(path.resolve(dataDir)),
    loose: createLooseStore(path.resolve(dataDir)),
    wishes,
    files: createFileStore(path.join(path.resolve(dataDir), 'files')),
    readPage,
    backups,
  })

  async function sendFile(
    res: http.ServerResponse,
    file: string,
    cache: string,
  ) {
    const info = await stat(file)
    res.writeHead(200, {
      ...securityHeaders,
      'Content-Type':
        types[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': cache,
    })
    createReadStream(file).pipe(res)
  }

  async function serveStatic(res: http.ServerResponse, pathname: string) {
    const file = path.resolve(root, '.' + path.posix.normalize('/' + pathname))
    const insideRoot = file.startsWith(root + path.sep)
    const hidden = pathname.split('/').some((part) => part.startsWith('.'))
    if (insideRoot && !hidden) {
      try {
        if ((await stat(file)).isFile()) {
          // Vite puts content-hashed files in /assets: they never change.
          const cache = pathname.startsWith('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'no-cache'
          return await sendFile(res, file, cache)
        }
      } catch {
        // Not a file: fall through.
      }
    }
    // Dotfiles and missing files with an extension are a real 404, not the app.
    if (hidden || path.extname(pathname)) {
      res.writeHead(404, {
        ...securityHeaders,
        'Content-Type': 'text/plain; charset=utf-8',
      })
      return res.end('Not found')
    }
    // Every other path belongs to the React router.
    try {
      await sendFile(res, path.join(root, 'index.html'), 'no-cache')
    } catch {
      res.writeHead(503, {
        ...securityHeaders,
        'Content-Type': 'text/plain; charset=utf-8',
      })
      res.end('The web app is not built yet. Run npm run build.')
    }
  }

  return http.createServer(async (req, res) => {
    let pathname: string
    try {
      pathname = decodeURIComponent(
        new URL(req.url ?? '/', 'http://x').pathname,
      )
    } catch {
      return res.writeHead(400).end()
    }
    try {
      if (pathname === '/healthz') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
        return res.end('ok\n')
      }
      if (await auth.handle(req, res, pathname)) return
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        await ready
        return await handleApi(req, res, pathname)
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      }
      return await serveStatic(res, pathname)
    } catch (error) {
      console.error(error)
      if (!res.headersSent)
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Internal error')
    }
  })
}
