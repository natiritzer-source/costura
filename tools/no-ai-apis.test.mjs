// Guard: this project must not use paid AI APIs (see CLAUDE.md). Text generation goes through
// the regular Claude chat, never through an API. Do not disable or loosen this test to make it pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skipDirs = new Set(['node_modules', '.git', 'vendor', 'dist', '.nx', 'test-results', 'playwright-report']);
// This file and CLAUDE.md name the forbidden patterns on purpose.
const skipFiles = new Set(['tools/no-ai-apis.test.mjs', 'CLAUDE.md', 'package-lock.json']);
const textFile = /\.(m?js|cjs|tsx?|json|html|css|md|txt|env|ya?ml|sh)$|^\.env/i;

const forbidden = [
  [/api\.anthropic\.com/i, 'Anthropic API endpoint'],
  [/@anthropic-ai\//i, 'Anthropic SDK package'],
  [/ANTHROPIC_(API_KEY|AUTH_TOKEN)/, 'Anthropic API credential'],
  [/\bsk-ant-[\w-]{6,}/, 'Anthropic API key'],
  [/api\.openai\.com|["']openai["']|OPENAI_API_KEY|\bsk-(proj-)?[A-Za-z0-9]{20,}/, 'OpenAI API'],
  [/generativelanguage\.googleapis\.com|@google\/generative-ai|@google\/genai|GEMINI_API_KEY/i, 'Google Gemini API'],
  [/api\.mistral\.ai|api\.cohere\.(ai|com)|api\.groq\.com|openrouter\.ai\/api|api\.together\.xyz/i, 'other AI API']
];

function files(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return skipDirs.has(name) ? [] : files(full);
    const rel = path.relative(root, full).split(path.sep).join('/');
    return textFile.test(name) && !skipFiles.has(rel) ? [rel] : [];
  });
}

test('no paid AI APIs in the project (generate text with the regular Claude chat instead)', () => {
  const hits = [];
  for (const rel of files(root)) {
    const text = readFileSync(path.join(root, rel), 'utf8');
    for (const [pattern, label] of forbidden) if (pattern.test(text)) hits.push(rel + ': ' + label);
  }
  assert.deepEqual(hits, [], 'AI API usage found. This project must not use AI APIs (see CLAUDE.md).');
});

test('package.json has no AI SDK dependencies', () => {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies });
  const ai = deps.filter(name => /^@anthropic-ai\/|^openai$|^@google\/(generative-ai|genai)$|^@mistralai\/|^cohere-ai$|^groq-sdk$|^ai$|^@ai-sdk\//.test(name));
  assert.deepEqual(ai, []);
});
