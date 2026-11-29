import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const cloudDemoFiles = [
  'cyborg.html',
  'robot.html',
  'human.html',
  'holo.html',
  'avatar-test.html',
  'haldo-clone.html',
  'ai.html',
  'bild-studio.html'
];

for (const file of cloudDemoFiles) {
  const html = readFileSync(resolve(root, file), 'utf8');

  assert.doesNotMatch(
    html,
    /\$2a\$10\$[A-Za-z0-9./]{20,}/,
    file + ': no embedded JSONBin master secret'
  );
  assert.doesNotMatch(
    html,
    /(?:gsk_[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,})/,
    file + ': no embedded provider API secret'
  );
  assert.doesNotMatch(
    html,
    /settings\s*:\s*\{\s*groqKey\s*:/,
    file + ': provider API keys are never included in cloud payloads'
  );
  assert.doesNotMatch(
    html,
    /rec\.settings\s*&&\s*rec\.settings\.groqKey/,
    file + ': provider API keys are never restored from cloud records'
  );

  if (file === 'bild-studio.html') {
    assert.match(html, /Lokal · Cloud-Sync deaktiviert/, 'Bild Studio clearly reports local-only storage');
    assert.doesNotMatch(html, /X-Master-Key|CLOUD_KEY/, 'Bild Studio has no unused cloud credential plumbing');
  } else {
    assert.match(html, /var CLOUD_KEY = ""/, file + ': no client-side cloud secret is configured');
    assert.match(html, /if \(!CLOUD_KEY\)/, file + ': cloud initialization exits before a network request');
    assert.match(html, /Cloud(?:-Sync)? deaktiviert · lokal gespeichert/, file + ': UI explains that cloud sync is disabled');
  }
}

const avatarTest = readFileSync(resolve(root, 'avatar-test.html'), 'utf8');
assert.match(
  avatarTest,
  /k !== "groqKey"/,
  'Avatar Test never restores a provider key through its generic settings importer'
);

console.log('HalDo frontend secret-safety passed: ' + cloudDemoFiles.length + ' public HTML demos contain no embedded provider/master secrets and no cloud API-key transfer.');
