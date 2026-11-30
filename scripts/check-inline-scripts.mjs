#!/usr/bin/env node
/**
 * Syntax-check every executable inline JavaScript block in an HTML entry point.
 * External scripts and non-JavaScript script types (for example import maps or JSON)
 * are intentionally skipped; external files are checked by their own workflow steps.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const file = process.argv[2] || 'index.html';
const html = fs.readFileSync(file, 'utf8');
const rootDir = path.dirname(path.resolve(file));
const creativeScriptTags = Array.from(html.matchAll(/<script\\b[^>]*\\bsrc\\s*=\\s*["'][^"']*creative-image-studio\\.js(?:\\?[^"']*)?["'][^>]*>/gi));
if (creativeScriptTags.length !== 1) {
  console.error(`Expected exactly one Creative Image Studio script tag in ${file}; found ${creativeScriptTags.length}.`);
  process.exit(1);
}
const creativeModulePath = path.join(rootDir, 'creative-image-studio.js');
if (!fs.existsSync(creativeModulePath)) {
  console.error(`Creative Image Studio module is missing: ${creativeModulePath}`);
  process.exit(1);
}
const creativeModule = fs.readFileSync(creativeModulePath, 'utf8');
if (!creativeModule.includes("H['creative-image-studio'] = H.CreativeImageStudio;")) {
  console.error('Creative Image Studio does not expose its stable app-ID open() handler.');
  process.exit(1);
}
const scriptTag = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const executableTypes = new Set([
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript',
  'module'
]);

let checked = 0;
let match;

while ((match = scriptTag.exec(html)) !== null) {
  const attributes = match[1] || '';
  const source = match[2] || '';
  if (/\bsrc\s*=/i.test(attributes) || !source.trim()) continue;

  const typeMatch = attributes.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const type = typeMatch ? (typeMatch[1] || typeMatch[2] || typeMatch[3] || '').toLowerCase() : 'text/javascript';
  if (!executableTypes.has(type)) continue;

  checked += 1;
  const result = spawnSync(process.execPath, ['--check'], {
    input: source,
    encoding: 'utf8'
  });

  if (result.status !== 0) {
    const line = html.slice(0, match.index).split('\n').length;
    process.stderr.write(
      `\nSyntax error in inline script #${checked} (starts near ${file}:${line})\n` +
      (result.stderr || result.stdout || 'Node.js syntax check failed.')
    );
    process.exit(result.status || 1);
  }
}

if (checked === 0) {
  console.error(`No executable inline JavaScript blocks found in ${file}.`);
  process.exit(1);
}

console.log(`Syntax OK: ${checked} inline JavaScript blocks checked in ${file}.`);
