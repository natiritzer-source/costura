// Reads a public web page or image for the import from a store link.
// The server fetches addresses the user types, so it guards against SSRF: only
// http/https on ports 80/443, no credentials, and every DNS answer (also after each
// redirect) must be a public address. The check runs inside the socket's own DNS
// lookup, so the address that is checked is the one connected to.
// Adapted from job-search-engine/server/read-website.mjs.
import http from 'node:http'
import https from 'node:https'
import dns from 'node:dns'
import net from 'node:net'
import zlib from 'node:zlib'
import type { IncomingMessage } from 'node:http'

export const LIMITS = { redirects: 5, timeoutMs: 10_000 }

// The site refuses automated reading (401 or 403).
export const REFUSED = 'La tienda no deja leer esa página.'

export class ReadError extends Error {
  status: number
  constructor(message: string, status = 422) {
    super(message)
    this.status = status
  }
}

const PRIVATE =
  'Ese link apunta a tu computadora o a tu red, y no se puede leer.'

const blocked = new net.BlockList()
for (const [addr, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  blocked.addSubnet(addr, prefix, 'ipv4')
for (const [addr, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96],
  ['100::', 64],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const)
  blocked.addSubnet(addr, prefix, 'ipv6')

export function isPublicAddress(address: string): boolean {
  const family = net.isIP(address)
  if (!family) return false
  if (family === 6) {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
    if (mapped) return isPublicAddress(mapped[1])
    if (/^::ffff:/i.test(address)) return false
    return !blocked.check(address, 'ipv6')
  }
  return !blocked.check(address, 'ipv4')
}

export function validateUrl(raw: unknown): URL {
  let url: URL
  try {
    url = new URL(String(raw ?? '').trim())
  } catch {
    throw new ReadError(
      'Ese link no es válido. Cópialo entero desde la tienda.',
      400,
    )
  }
  if (!['http:', 'https:'].includes(url.protocol))
    throw new ReadError(
      'Solo se pueden leer links que empiezan con http o https.',
      400,
    )
  if (url.username || url.password)
    throw new ReadError('El link no puede llevar usuario ni contraseña.', 400)
  if (url.port && !['80', '443'].includes(url.port))
    throw new ReadError('Ese link usa un puerto que no se puede leer.', 400)
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host) && !isPublicAddress(host))
    throw new ReadError(PRIVATE, 400)
  if (/^localhost$|\.localhost$|\.local$|\.internal$/i.test(host))
    throw new ReadError(PRIVATE, 400)
  url.hash = ''
  return url
}

type LookupCallback = (
  error: NodeJS.ErrnoException | null,
  address?: string | dns.LookupAddress[],
  family?: number,
) => void

// DNS lookup that refuses private answers; the socket uses it to connect.
export function safeLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: LookupCallback,
) {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error)
    if (
      !addresses.length ||
      addresses.some((a) => !isPublicAddress(a.address))
    ) {
      const err: NodeJS.ErrnoException = new Error('private address')
      err.code = 'EPRIVATE'
      return callback(err)
    }
    if (options.all) return callback(null, addresses)
    callback(null, addresses[0].address, addresses[0].family)
  })
}

function get(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    const req = client.get(
      url,
      {
        lookup: safeLookup as unknown as typeof dns.lookup,
        signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Costura; lee la página de una tela)',
          Accept: 'text/html,application/xhtml+xml,image/*;q=0.8,*/*;q=0.1',
          'Accept-Encoding': 'gzip, deflate, br',
          'Accept-Language': 'es, de;q=0.9, en;q=0.8',
        },
      },
      resolve,
    )
    req.on('error', reject)
  })
}

function readBody(res: IncomingMessage, maxBytes: number): Promise<Buffer> {
  const encoding = String(res.headers['content-encoding'] ?? '').toLowerCase()
  const stream =
    encoding === 'gzip'
      ? res.pipe(zlib.createGunzip())
      : encoding === 'deflate'
        ? res.pipe(zlib.createInflate())
        : encoding === 'br'
          ? res.pipe(zlib.createBrotliDecompress())
          : res
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    stream.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > maxBytes) {
        res.destroy()
        reject(new ReadError('La página o la foto es demasiado grande.'))
        return
      }
      chunks.push(chunk)
    })
    stream.on('end', () => resolve(Buffer.concat(chunks)))
    stream.on('error', reject)
  })
}

export type Page = { url: string; type: string; body: Buffer }

export async function readPage(
  raw: string,
  { accept, maxBytes }: { accept: 'html' | 'image'; maxBytes: number },
): Promise<Page> {
  let url = validateUrl(raw)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LIMITS.timeoutMs)
  try {
    for (let hop = 0; ; hop++) {
      let res: IncomingMessage
      try {
        res = await get(url, controller.signal)
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        if (code === 'EPRIVATE') throw new ReadError(PRIVATE, 400)
        if (controller.signal.aborted)
          throw new ReadError('La tienda tardó demasiado en responder.', 504)
        if (code === 'ENOTFOUND')
          throw new ReadError('No se encontró la tienda. Revisa el link.')
        throw new ReadError('No se pudo leer la página.', 502)
      }
      const status = res.statusCode ?? 0
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        res.resume()
        if (hop >= LIMITS.redirects)
          throw new ReadError('La página redirige demasiadas veces.')
        url = validateUrl(new URL(res.headers.location, url).href)
        continue
      }
      if (status === 401 || status === 403) {
        res.resume()
        throw new ReadError(REFUSED)
      }
      if (status === 404) {
        res.resume()
        throw new ReadError('Esa página no existe en la tienda (error 404).')
      }
      if (status < 200 || status >= 300) {
        res.resume()
        throw new ReadError(
          `La tienda respondió con un error (${status}).`,
          502,
        )
      }
      const type = String(res.headers['content-type'] ?? '')
        .split(';')[0]
        .trim()
        .toLowerCase()
      const ok =
        accept === 'html'
          ? /^(text\/html|application\/xhtml\+xml)$/.test(type) || type === ''
          : /^image\//.test(type)
      if (!ok) {
        res.resume()
        throw new ReadError(
          accept === 'html'
            ? 'Ese link no es una página web.'
            : 'Ese link no es una foto.',
          415,
        )
      }
      return { url: url.href, type, body: await readBody(res, maxBytes) }
    }
  } catch (error) {
    if (!(error instanceof ReadError) && controller.signal.aborted)
      throw new ReadError('La tienda tardó demasiado en responder.', 504)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

export type PageReader = typeof readPage

// Text of a page, honoring its declared charset.
export function decodeHtml(page: Page): string {
  const declared =
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(
      page.body.subarray(0, 2048).toString('latin1'),
    )?.[1] ?? 'utf-8'
  try {
    return new TextDecoder(declared.toLowerCase()).decode(page.body)
  } catch {
    return new TextDecoder('utf-8').decode(page.body)
  }
}
