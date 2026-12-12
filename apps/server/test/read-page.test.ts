import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ReadError,
  isPublicAddress,
  readPage,
  safeLookup,
  validateUrl,
} from '../src/import/read-page.ts'

test('private and reserved addresses are not public', () => {
  for (const ip of [
    '127.0.0.1',
    '10.1.2.3',
    '192.168.1.1',
    '172.16.0.9',
    '169.254.1.1',
    '0.0.0.0',
    '::1',
    '::ffff:127.0.0.1',
    'fd00::1',
    'fe80::1',
  ])
    assert.equal(isPublicAddress(ip), false, ip)
  for (const ip of ['8.8.8.8', '151.101.1.1', '2606:4700::1'])
    assert.equal(isPublicAddress(ip), true, ip)
  assert.equal(isPublicAddress('not-an-ip'), false)
})

test('only public http and https addresses on standard ports are accepted', () => {
  for (const raw of [
    'ftp://x.com/a',
    'http://u:p@x.com/',
    'http://x.com:8080/',
    'http://localhost/',
    'http://shop.localhost/',
    'http://a.local/',
    'http://127.0.0.1/',
    'http://[::1]/',
    'http://192.168.0.10/',
    'not a url',
    '',
    null,
  ])
    assert.throws(() => validateUrl(raw), ReadError, String(raw))
  assert.equal(
    validateUrl(' https://www.komolka.at/stoffe/70537#top ').href,
    'https://www.komolka.at/stoffe/70537',
  )
})

test('a name that resolves to this machine is refused when connecting', async () => {
  // The lookup the socket uses refuses private answers, so a public-looking name that
  // points home (or is changed to point home after the URL check) cannot be read.
  const code = await new Promise((resolve) =>
    safeLookup('localhost', { all: true }, (error) =>
      resolve(error && (error as NodeJS.ErrnoException).code),
    ),
  )
  assert.equal(code, 'EPRIVATE')
  await assert.rejects(
    readPage('http://localhost/', { accept: 'html', maxBytes: 1000 }),
    ReadError,
  )
})
