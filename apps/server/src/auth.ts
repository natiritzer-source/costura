// One shared password for the whole app (CO-96). It comes from APP_PASSWORD,
// never from the code: the repository is public. Without it nothing is asked.
import type http from 'node:http'
import { createHmac, timingSafeEqual } from 'node:crypto'

const cookieName = 'costura_sesion'
const oneYear = 60 * 60 * 24 * 365
export const loginPath = '/entrar'
export const logoutPath = '/salir'

// The cookie is derived from the password, so changing it closes every session.
function sessionToken(password: string) {
  return createHmac('sha256', password).update('costura-session-v1').digest('hex')
}

function same(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function readCookie(req: http.IncomingMessage, name: string) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return undefined
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

function loginPage(error: string, next: string) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Costura · Entrar</title>
<style>
  /* The app's colors (apps/web/src/index.css). Its fonts need a session. */
  :root { color-scheme: light dark; --bg: oklch(1 0 0); --card: oklch(1 0 0); --ink: oklch(0.25 0.05 300); --line: oklch(0.91 0.018 300); --field: oklch(0.87 0.03 300); --brand: oklch(0.52 0.21 295); --brand-ink: oklch(1 0 0); --error: #b00020; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: oklch(0.18 0.022 300); --card: oklch(0.23 0.028 300); --ink: oklch(0.95 0.01 300); --line: oklch(0.34 0.035 300); --field: oklch(0.38 0.035 300); --brand: oklch(0.76 0.13 298); --brand-ink: oklch(0.2 0.06 300); --error: #ffb4ab; }
  }
  body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--ink); display: grid; place-items: center; min-height: 100vh; margin: 0; }
  form { box-sizing: border-box; background: var(--card); padding: 2rem; border: 1px solid var(--line); border-radius: 1.5rem; width: min(22rem, 90vw); display: grid; gap: .75rem; }
  h1 { margin: 0 0 .5rem; font-size: 1.6rem; }
  input, button { font: inherit; font-size: 1rem; padding: .6rem 1rem; border-radius: 99px; box-sizing: border-box; width: 100%; }
  input { border: 1px solid var(--field); background: transparent; color: inherit; }
  button { border: 0; background: var(--brand); color: var(--brand-ink); font-weight: 500; cursor: pointer; }
  :focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
  p { margin: 0; color: var(--error); }
</style>
</head>
<body>
<form method="post" action="${loginPath}">
  <h1>Costura</h1>
  <label for="password">Contraseña</label>
  <input id="password" name="password" type="password" autocomplete="current-password" autofocus required>
  <input type="hidden" name="next" value="${escapeHtml(next)}">
  ${error ? `<p role="alert">${escapeHtml(error)}</p>` : ''}
  <button type="submit">Entrar</button>
</form>
</body>
</html>`
}

// Only paths inside this site, so the form cannot send you elsewhere.
function safeNext(next: string | null | undefined) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

async function readBody(req: http.IncomingMessage, limit = 10_000) {
  let body = ''
  for await (const chunk of req) {
    body += String(chunk)
    if (body.length > limit) throw new Error('Body too large')
  }
  return body
}

export function createAuth({
  password,
  wrongPasswordDelayMs = 1000,
}: {
  password: string | undefined
  wrongPasswordDelayMs?: number
}) {
  const token = password ? sessionToken(password) : ''

  function isAllowed(req: http.IncomingMessage) {
    if (!password) return true
    const cookie = readCookie(req, cookieName)
    return cookie !== undefined && same(cookie, token)
  }

  function cookie(req: http.IncomingMessage, value: string, maxAge: number) {
    // Behind an HTTPS proxy the cookie only travels over HTTPS.
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
    return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  }

  function sendPage(res: http.ServerResponse, status: number, html: string) {
    res.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
    res.end(html)
  }

  // Answers the request when it is about logging in or is not allowed yet.
  // Returns true when it answered, false when the app should go on.
  async function handle(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    pathname: string,
  ): Promise<boolean> {
    if (!password) return false
    const url = new URL(req.url ?? '/', 'http://x')

    if (pathname === loginPath) {
      if (req.method === 'POST') {
        const form = new URLSearchParams(await readBody(req))
        const next = safeNext(form.get('next'))
        if (same(form.get('password') ?? '', password)) {
          res.writeHead(303, {
            Location: next,
            'Set-Cookie': cookie(req, token, oneYear),
          })
          res.end()
          return true
        }
        await new Promise((resolve) => setTimeout(resolve, wrongPasswordDelayMs))
        sendPage(res, 401, loginPage('Contraseña incorrecta.', next))
        return true
      }
      if (isAllowed(req)) {
        res.writeHead(303, { Location: safeNext(url.searchParams.get('next')) })
        res.end()
        return true
      }
      sendPage(res, 200, loginPage('', safeNext(url.searchParams.get('next'))))
      return true
    }

    if (pathname === logoutPath) {
      res.writeHead(303, { Location: loginPath, 'Set-Cookie': cookie(req, '', 0) })
      res.end()
      return true
    }

    if (isAllowed(req)) return false

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      res.writeHead(401, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Hace falta la contraseña.' }))
      return true
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      const next = encodeURIComponent(url.pathname + url.search)
      res.writeHead(303, { Location: `${loginPath}?next=${next}` })
      res.end()
      return true
    }
    res.writeHead(401).end()
    return true
  }

  return { handle }
}
