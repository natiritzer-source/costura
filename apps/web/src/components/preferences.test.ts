import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextTheme, resolveTheme } from './preferences.ts'

test('theme cycles light → dark → system → light', () => {
  assert.equal(nextTheme('light'), 'dark')
  assert.equal(nextTheme('dark'), 'system')
  assert.equal(nextTheme('system'), 'light')
})

test('system follows the device', () => {
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(resolveTheme('dark', false), 'dark')
})
