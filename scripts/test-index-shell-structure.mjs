import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = await readFile(resolve(root, 'index.html'), 'utf8');

// Mask comments and complete script blocks without changing string length.
// Keeping offsets intact lets the test compare real script positions with
// the document's closing tags while ignoring HTML-looking text inside JS.
const mask = (text) => ' '.repeat(text.length);
const withoutComments = source.replace(/<!--[\s\S]*?-->/g, mask);
const scriptPattern = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
const scriptBlocks = [...withoutComments.matchAll(scriptPattern)];
const markup = withoutComments.replace(scriptPattern, mask);

assert.doesNotMatch(markup, /<\/?script\b/i,
  'The document contains an unmatched script opening/closing tag outside a complete script block.');

const count = (pattern) => (markup.match(pattern) || []).length;
assert.match(markup, /^\s*<!doctype\s+html\s*>/i,
  'index.html must begin with one HTML5 doctype.');
assert.equal(count(/<!doctype\s+html\s*>/gi), 1,
  'The document must contain exactly one HTML5 doctype.');
assert.equal(count(/<html\b/gi), 1, 'The document must have exactly one html root.');
assert.equal(count(/<\/html\s*>/gi), 1, 'The document must close its html root exactly once.');
assert.equal(count(/<head\b/gi), 1, 'The document must have exactly one head element.');
assert.equal(count(/<\/head\s*>/gi), 1, 'The document must close its head element exactly once.');
assert.equal(count(/<body\b/gi), 1, 'The document must have exactly one body element.');
assert.equal(count(/<\/body\s*>/gi), 1, 'The document must close its body element exactly once.');

const bodyOpen = markup.search(/<body\b[^>]*>/i);
const bodyCloseMatch = /<\/body\s*>/i.exec(markup);
const htmlCloseMatch = /<\/html\s*>/i.exec(markup);
assert.ok(bodyOpen >= 0 && bodyCloseMatch && htmlCloseMatch,
  'The body and html boundaries must be present.');
assert.ok(bodyOpen < bodyCloseMatch.index && bodyCloseMatch.index < htmlCloseMatch.index,
  'The document element order must be html → body → html close.');
assert.equal(markup.slice(bodyCloseMatch.index + bodyCloseMatch[0].length, htmlCloseMatch.index).trim(), '',
  'No markup may appear between </body> and </html>.');
assert.equal(markup.slice(htmlCloseMatch.index + htmlCloseMatch[0].length).trim(), '',
  'No markup may appear after </html>.');

const lateScripts = scriptBlocks.filter(block => block.index > bodyCloseMatch.index);
assert.equal(lateScripts.length, 0,
  'Executable scripts must be loaded before </body>; found ' + lateScripts.length + ' script(s) after it.');

const ids = new Map();
for (const match of markup.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)) {
  const id = match[2].trim();
  assert.ok(id, 'Static id attributes must not be empty.');
  ids.set(id, (ids.get(id) || 0) + 1);
}
const duplicates = [...ids].filter(([, occurrences]) => occurrences > 1);
assert.deepEqual(duplicates, [],
  'Static document markup must not contain duplicate IDs: ' + JSON.stringify(duplicates));

console.log('PASS index.html document contract: one HTML5 doctype, one html/head/body, balanced script tags, no markup after document closure.');
console.log('PASS index.html script placement: ' + scriptBlocks.length + ' executable script elements all occur before </body>.');
console.log('PASS index.html static IDs: ' + ids.size + ' unique IDs and no duplicates.');
