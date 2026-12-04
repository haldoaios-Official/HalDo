import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const modulePath = path.join(ROOT, 'HalDo/apps/fitness-pro/fitness-pro.js');
const source = await fs.readFile(modulePath, 'utf8');

class FakeButton {
  constructor(id) {
    this.dataset = { fit: id };
    this.handlers = Object.create(null);
  }
  addEventListener(type, handler) {
    this.handlers[type] = handler;
  }
  click() {
    this.handlers.click?.();
  }
}

class FakeRoot {
  constructor(id) {
    this.id = id;
    this.isConnected = true;
    this._html = '';
    this.buttons = [];
  }
  set innerHTML(value) {
    this._html = value;
    this.buttons = ['pushups', 'squats', 'situps'].map(id => new FakeButton(id));
  }
  get innerHTML() {
    return this._html;
  }
  querySelectorAll(selector) {
    return selector === '[data-fit]' ? this.buttons : [];
  }
  total(id) {
    const match = this._html.match(new RegExp('data-fit-total="' + id + '"[^>]*>(\\d+)</div>'));
    return match ? Number(match[1]) : null;
  }
  historyCount() {
    return (this._html.match(/<div style="padding:8px;background:rgba\\(0,255,136/g) || []).length;
  }
}

const roots = new Map();
const storage = new Map();
const toastMessages = [];
let windowNumber = 0;
let failNextWrite = false;

const document = {
  getElementById(id) {
    return roots.get(id) || null;
  }
};

const window = {
  setTimeout,
  HalDo: {
    Store: {
      get(key, fallback) {
        return storage.has(key)
          ? JSON.parse(JSON.stringify(storage.get(key)))
          : fallback;
      },
      setOrThrow(key, value) {
        if (failNextWrite) {
          failNextWrite = false;
          const error = new Error('Injected QuotaExceededError');
          error.name = 'QuotaExceededError';
          throw error;
        }
        storage.set(key, JSON.parse(JSON.stringify(value)));
        return true;
      }
    },
    Win: {
      open(title, markup) {
        const match = markup.match(/id="([^"]+)"/);
        assert.ok(match, 'Fitness window must provide a root element ID');
        const root = new FakeRoot(match[1]);
        roots.set(root.id, root);
        windowNumber += 1;
        return 'fitness-window-' + windowNumber;
      }
    },
    Toast: {
      show(message) {
        toastMessages.push(String(message));
      }
    },
    Sound: {
      play() {}
    }
  }
};

vm.runInNewContext(source, {
  window,
  document,
  console,
  Date,
  Math,
  Number,
  String,
  Array,
  setTimeout
}, { filename: modulePath });

const checks = [];
function pass(label) {
  checks.push(label);
  console.log('PASS ' + label);
}
function check(condition, label) {
  assert.ok(condition, label);
  pass(label);
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

check(
  window.HalDo.Fitness && window.HalDo.Fitness.__canonicalFitnessPro,
  'Canonical HalDo.Fitness service registers once'
);

window.HalDo.Fitness.open();
await wait(100);

let root = [...roots.values()][0];
check(!!root && root.buttons.length === 3, 'Fitness opens with three exercise controls');

root.buttons[0].click();
let records = window.HalDo.Fitness.all();
check(
  records.length === 1 && records[0].t === 'pushups' && records[0].n === 10,
  'A normal session is saved using the existing haldo_fitness_v1 key'
);
check(root.total('pushups') === 10, 'A successful save updates the visible total');

failNextWrite = true;
root.buttons[0].click();
records = window.HalDo.Fitness.all();
check(
  records.length === 1 && root.total('pushups') === 10,
  'A failed storage write does not change saved data or the visible total'
);
check(
  toastMessages.some(message => message.includes('Training konnte nicht gespeichert werden')),
  'A failed storage write is reported visibly'
);

root.buttons[0].click();
records = window.HalDo.Fitness.all();
check(
  records.length === 2 && root.total('pushups') === 20,
  'Retry after a storage failure persists the new session'
);

window.HalDo.Fitness.open();
await wait(100);
const reopened = [...roots.values()][1];
check(
  reopened.total('pushups') === 20 && reopened.historyCount() === 2,
  'Reopening Fitness restores both persisted sessions'
);

console.log('HalDo Fitness module unit test: ' + checks.length + '/' + checks.length + ' checks passed.');
