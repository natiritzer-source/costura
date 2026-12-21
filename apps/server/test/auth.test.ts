import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from '../src/server.ts'
import { loadConfig } from '../src/config.ts'

const webDir = mkdtempSync(path.join(tmpdir(), 'costura-web-'))
writeFileSync(path.join(webDir, 'index.html'), '<!doctype html><title>app</title>')

function start(password: string) {
  const server = createServer({
    webDir,
    dataDir: mkdtempSync(path.join(tmpdir(), 'costura-data-')),
    password,
    wrongPasswordDelayMs: 0,
  })
  let base = ''
  before(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })
  after(() => server.close())
  return () => base
}

const base = start('clave de prueba')

function login(password: string, next = '/telas') {
  return fetch(base() + '/entrar', {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ password, next }).toString(),
  })
}

function sessionFrom(res: Response) {
  return (res.headers.get('set-cookie') ?? '').split(';')[0]
}

test('without a session the app sends you to log in and the API answers 401', async () => {
  const page = await fetch(base() + '/telas?x=1', { redirect: 'manual' })
  assert.equal(page.status, 303)
  assert.equal(page.headers.get('location'), '/entrar?next=%2Ftelas%3Fx%3D1')
  const api = await fetch(base() + '/api/health')
  assert.equal(api.status, 401)
  const form = await fetch(base() + '/entrar?next=%2Ftelas')
  assert.equal(form.status, 200)
  assert.match(await form.text(), /type="password"[\s\S]*value="\/telas"/)
})

test('healthz stays open for Docker', async () => {
  assert.equal((await fetch(base() + '/healthz')).status, 200)
})

test('a wrong password says so and sets no cookie', async () => {
  const res = await login('otra')
  assert.equal(res.status, 401)
  assert.equal(res.headers.get('set-cookie'), null)
  assert.match(await res.text(), /Contraseña incorrecta/)
})

test('the right password opens the app and the API for a year', async () => {
  const res = await login('clave de prueba')
  assert.equal(res.status, 303)
  assert.equal(res.headers.get('location'), '/telas')
  const setCookie = res.headers.get('set-cookie') ?? ''
  assert.match(setCookie, /HttpOnly/)
  assert.match(setCookie, /SameSite=Lax/)
  assert.match(setCookie, /Max-Age=31536000/)
  const cookie = sessionFrom(res)
  const page = await fetch(base() + '/telas', { headers: { cookie } })
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>app<\/title>/)
  const api = await fetch(base() + '/api/health', { headers: { cookie } })
  assert.equal(api.status, 200)
})

test('next only goes to paths inside the site', async () => {
  const res = await login('clave de prueba', '//evil.example/x')
  assert.equal(res.headers.get('location'), '/')
})

test('a made-up cookie does not get in', async () => {
  const api = await fetch(base() + '/api/health', {
    headers: { cookie: 'costura_sesion=abc' },
  })
  assert.equal(api.status, 401)
})

test('logging out clears the cookie', async () => {
  const res = await fetch(base() + '/salir', { redirect: 'manual' })
  assert.equal(res.headers.get('location'), '/entrar')
  assert.match(res.headers.get('set-cookie') ?? '', /Max-Age=0/)
})

test('changing the password closes old sessions', async () => {
  const other = createServer({
    webDir,
    dataDir: mkdtempSync(path.join(tmpdir(), 'costura-data-')),
    password: 'nueva',
  })
  await new Promise<void>((resolve) => other.listen(0, '127.0.0.1', resolve))
  try {
    const cookie = sessionFrom(await login('clave de prueba'))
    const port = (other.address() as AddressInfo).port
    const api = await fetch(`http://127.0.0.1:${port}/api/health`, {
      headers: { cookie },
    })
    assert.equal(api.status, 401)
  } finally {
    other.close()
  }
})

test('APP_PASSWORD comes from the environment, empty means no login', () => {
  assert.equal(loadConfig({ APP_PASSWORD: 'x' }).password, 'x')
  assert.equal(loadConfig({ APP_PASSWORD: '' }).password, undefined)
  assert.equal(loadConfig({}).password, undefined)
})
