import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'ai-core.js'), 'utf8');

assert.match(source, /gemini:\s*\{[^}]*defaultModel:\s*"gemini-3\.8-flash"/s, 'Gemini defaults to the current stable Gemini 3.8 Flash API model');
assert.match(source, /claude:\s*\{[^}]*defaultModel:\s*"claude-haiku-5-5"/s, 'Claude defaults to the current Claude Haiku 5.5 API model');
assert.match(source, /openai:\s*\{[^}]*defaultModel:\s*"gpt-6\.2-sol"/s, 'OpenAI defaults to GPT-6.2 Sol instead of the deprecated GPT-4o mini model');
assert.doesNotMatch(source, /gpt-4o-mini/, 'Deprecated GPT-4o mini is not used as a default');
assert.match(source, /["']x-goog-api-key["']:\s*key/, 'Gemini API key is sent as the x-goog-api-key header');
assert.doesNotMatch(source, /:generateContent\?key=/, 'Gemini API key is not placed in the request URL');
assert.doesNotMatch(source, /gemini-2\.0-flash/, 'Retired Gemini 2.0 Flash is not used as a default');
assert.doesNotMatch(source, /claude-3-5-haiku-20241022/, 'Retired Claude 3.5 Haiku is not used as a default');

console.log('HalDo AI provider defaults passed: Gemini 3.8 Flash, GPT-6.2 Sol and Claude Haiku 5.5 are configured; retired defaults and Gemini URL-key placement are absent.');
