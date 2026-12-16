import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const spec = read('docs/HALDO-CAR-KITT-UNIVERSAL-VEHICLE-PLATFORM-SPEC.md');
const runtime = read('HalDo/apps/car-kitt/haldo-car-kitt.js');

assert.match(spec, /Voice-controlled comfort features — window and cabin commands/);
for (const phrase of ['front-left','front-right','rear-left','rear-right','Fenster stoppen','halb','25%','75%']) {
  assert.ok(spec.includes(phrase), 'K.I.T.T. window specification must cover ' + phrase);
}
assert.match(spec, /Never imitate a position by holding a switch or relay for a guessed number of milliseconds/);
assert.match(spec, /anti-entrapment protection may not operate during convenience closing from the SmartKey/);
assert.match(spec, /A status signal is not an actuator command/);
assert.match(spec, /No cabin camera or AI image analysis may be used as a substitute for pinch protection/);
assert.match(spec, /not configured \/ not verified/);
assert.match(spec, /Steering, throttle, braking, gear selection/);
assert.match(spec, /Door & Window Status/);
assert.match(spec, /Mercedes-Benz Fleet API product/);
assert.match(runtime, /Keine OBD-, CAN-, Hersteller- oder Fahrzeugverbindung wurde hergestellt/);
assert.match(runtime, /Live-Fahrzeugwerte werden erst nach ausdrücklicher Kopplung eines kompatiblen, authentifizierten Adapters angezeigt/);
assert.match(runtime, /keine Steuerbefehle an Bremsen, Lenkung oder Antrieb/i);
assert.match(runtime, /capabilities: \['vehicle-profile', 'maintenance-log', 'jarvis-read-summary'\]/);
assert.doesNotMatch(runtime, /WindowControlAdapter|window-control|applyWindowCommand|sendWindowCommand/i,
  'The current K.I.T.T. runtime must not claim or expose an unverified window actuator.');

console.log('K.I.T.T. window-control safety and capability contract: PASS');
