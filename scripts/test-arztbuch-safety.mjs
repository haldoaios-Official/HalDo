import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { escapeHtml } from '../js/haldo-html-escape.mjs';

const source = await fs.readFile(new URL('../arztbuch.js', import.meta.url), 'utf8');

assert.equal(
  escapeHtml(`<script>alert("x")</script> & 'test'`),
  '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;test&#39;',
  'HTML escaping must encode markup and quoted-attribute delimiters'
);
assert.equal(escapeHtml(null), '', 'Null values must render as empty text');

assert.ok(source.includes("import { escapeHtml } from './js/haldo-html-escape.mjs';"));
assert.match(source, /const message = escapeHtml\(m\?\.text \?\? ''\);/);
assert.doesNotMatch(source, /\$\{m\.text\}/, 'Persisted chat messages must never be inserted into HTML unescaped');
assert.match(source, /escapeHtml\(state\.hotspot\.ssid \|\| 'Nicht konfiguriert'\)/);
assert.doesNotMatch(source, /state\.hotspot\.pass|hotspot-pass|12345678|A123456789/);

const dashboardStart = source.indexOf('function renderDashboard()');
const dashboardEnd = source.indexOf('function renderKITools()', dashboardStart);
assert.ok(dashboardStart >= 0 && dashboardEnd > dashboardStart, 'Dashboard renderer must exist');
const dashboard = source.slice(dashboardStart, dashboardEnd);
assert.match(dashboard, /state\.vitals\?\.bloodPressure/);
assert.match(dashboard, /state\.vitals\?\.bloodSugar/);
assert.match(dashboard, /state\.vitals\?\.weight/);
assert.match(dashboard, /state\.vitals\?\.water/);
assert.doesNotMatch(dashboard, /120\/80|95|75|1\.5/, 'The dashboard must not invent patient measurements');

assert.match(source, /\['cyan', 'purple', 'green', 'gold'\]/, 'The green theme key must match the theme registry');
assert.match(source, /keine Verbindung zu einem KI-Dienst/i);
assert.match(source, /Die folgenden Aktionen sind deshalb deaktiviert/);
assert.match(source, /Eine Überweisungserstellung oder PDF-Ausgabe ist noch nicht implementiert/);
assert.match(source, /Browser-App kann den WLAN-Hotspot des Betriebssystems nicht selbst ein- oder ausschalten/);
assert.match(source, /Beispielauswahl, keine vollständige A–Z-Datenbank/);
assert.match(source, /schematische 3D-Lernansicht/i);
assert.match(source, /haldo\.arztbuch\.ui\.v19/);
const persistenceStart = source.indexOf('function saveState()');
const persistenceEnd = source.indexOf('// ═══════════════════════════════════════════════════════\n  // 8. MOUNT', persistenceStart);
assert.ok(persistenceStart >= 0 && persistenceEnd > persistenceStart, 'UI preference persistence block must exist');
const persistence = source.slice(persistenceStart, persistenceEnd);
assert.match(persistence, /const preferences =/);
assert.doesNotMatch(persistence, /state\.(vitals|chatHistory|appointments|sickNotes|referrals|insurance|hotspot)/, 'Medical and network data must not be persisted');
assert.doesNotMatch(persistence, /saved\.(vitals|chatHistory|appointments|sickNotes|referrals|insurance|hotspot)/, 'Medical and network data must not be loaded from browser storage');
assert.doesNotMatch(persistence, /Object\.assign\(state/, 'Saved JSON must never be merged directly into the complete application state');
console.log('PASS HTML escaping helper encodes text and attribute metacharacters.');
console.log('PASS Only non-sensitive UI preferences are persisted in the versioned browser key.');
console.log('PASS Dashboard no longer displays invented health measurements.');
console.log('PASS Demo-only AI, hardware, IoT, medical catalog and anatomy claims are labelled honestly.');
console.log('PASS Theme palette keys are consistent and loaded state is type-checked.');
console.log('HalDo Arztbuch safety contract: 5/5 groups passed.');
