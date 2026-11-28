import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/haldo-v184-insurance-sexual-education.js', import.meta.url), 'utf8');
const registeredConfigs = [];
const categoryApps = [];
const opened = [];
const featured = [];
const root = {
  isConnected: true,
  querySelector() { return { addEventListener() {} }; }
};
const H = {
  __v184InsuranceSexualEducation: false,
  Win: { open(title, html, options) { opened.push({title,html,options}); return 'window-test'; } },
  Registry: {
    featured,
    registerCategoryApp(letter, id) { categoryApps.push({letter,id}); return true; }
  },
  Master: { getCategoryApps(letter) { return []; } },
  MedicalVault: {
    registerConfig(config) { registeredConfigs.push(config); return {open(){}}; }
  }
};
const window = {
  HalDo: H,
  setTimeout(callback) { callback(); }
};
const document = { getElementById() { return root; } };
vm.runInNewContext(source, { window, document, console, String, Array, Object, RegExp });

assert.equal(registeredConfigs.length, 1, 'Krankenkasse must use the existing encrypted MedicalVault API');
const insurance = registeredConfigs[0];
assert.equal(insurance.id, 'krankenkasse-pro');
assert.equal(insurance.title, 'HalDo Krankenkasse Pro');
assert.equal(insurance.category, 'K');
assert.equal(insurance.key, 'haldo_krankenkasse_v184_vault');
assert.deepEqual(Array.from(insurance.requiredFields), ['name']);
assert.ok(insurance.fields.some(field => field[0] === 'deadline'), 'deadline field must exist');
assert.ok(insurance.fields.some(field => field[0] === 'memberNumber'), 'optional insurance number field must exist');
assert.ok(!source.includes('fetch('), 'module must not silently transmit user data');
assert.ok(!source.includes('localStorage'), 'insurance records must use the encrypted MedicalVault abstraction');

assert.ok(featured.some(app => app.id === 'sexualbildung-pro'), 'Sexualbildung must be visible in Featured registry');
assert.ok(categoryApps.some(item => item.letter === 'S' && item.id === 'sexualbildung-pro'), 'Sexualbildung must be registered in A-Z category S');
assert.equal(H['sexualbildung-pro'], H.SexualbildungPro);
H.SexualbildungPro.open();
assert.equal(opened.length, 1);
assert.match(opened[0].title, /HalDo Sexualbildung Pro/);
assert.match(opened[0].html, /Einvernehmlichkeit/);
assert.match(opened[0].html, /Verhütung/);
assert.match(opened[0].html, /STI/);
assert.match(opened[0].html, /gesund\.bund\.de/);
assert.equal(opened[0].options.w, 820);

console.log('HalDo v184 contract: insurance vault registration, A-Z registration, source-backed education and no-network boundary passed.');
