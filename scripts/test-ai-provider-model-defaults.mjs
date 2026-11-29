import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'ai-core.js'), 'utf8');

assert.match(source, /gemini:\s*\{[^}]*defaultModel:\s*"gemini-3\.8-flash"/s, 'Gemini defaults to the current stable Gemini 3.8 Flash API model');
assert.match(source, /claude:\s*\{[^}]*defaultModel:\s*"claude-haiku-5-5"/s, 'Claude defaults to the current Claude Haiku 5.5 API model');
assert.doesNotMatch(source, /gemini-2\.0-flash/, 'Retired Gemini 2.0 Flash is not used as a default');
assert.doesNotMatch(source, /claude-3-5-haiku-20241022/, 'Retired Claude 3.5 Haiku is not used as a default');

console.log('HalDo AI provider defaults passed: Gemini 3.8 Flash and Claude Haiku 5.5 are configured; retired defaults are absent.');
