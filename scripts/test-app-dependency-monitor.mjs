import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'HalDo/apps/shared/haldo-app-dependency-monitor.js'), 'utf8');
const calls = [];
const appRegistry = [
  { id: 'direct', n: 'Direct app' },
  { id: 'mapped', n: 'Mapped app' },
  { id: 'missing', n: 'Missing target' },
  { id: 'unrouted', n: 'Unrouted app' },
  { id: 'direct', n: 'Duplicate direct app' }
];
const modules = {
  direct: { open() {} },
  MappedModule: { open() {} }
};
const H = {
  Registry: { featured: appRegistry.slice() },
  Master: { getCategoryApps() { return []; } },
  Launch() { return 'unchanged'; },
  Win: { open() {} },
  SystemV157: {
    routes() { return ['mapped', 'missing']; },
    moduleFor(id) {
      return ({ mapped: 'MappedModule', missing: 'MissingModule' })[id] || null;
    }
  },
  ...modules
};
const scriptNodes = [
  { getAttribute(name) { return name === 'src' ? '/ok.js?token=do-not-expose' : null; } },
  { getAttribute(name) { return name === 'src' ? '/ok.js?cache=2' : null; } },
  { getAttribute(name) { return name === 'src' ? '/missing.js' : null; } },
  { getAttribute(name) { return name === 'src' ? 'https://cdn.example.test/vendor.js?api_key=never-send' : null; } }
];
const document = {
  baseURI: 'https://haldo.test/',
  getElementsByTagName(name) { return name === 'script' ? scriptNodes : []; }
};
const window = {
  HalDo: H,
  location: { origin: 'https://haldo.test', href: 'https://haldo.test/index.html' },
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  fetch: async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith('/missing.js')) return { ok: false, status: 404 };
    return { ok: true, status: 200 };
  }
};
runInNewContext(source, { window, document, URL, Blob, Date, Promise, console, Object, Array, String, Number });

const service = H.AppDependencyMonitor;
assert.ok(service, 'Shared dependency monitor service is exposed.');
assert.equal(service.version, '1.0.0');
assert.equal(typeof service.analyze, 'function');
assert.equal(typeof service.scan, 'function');
assert.equal(typeof service.open, 'function');
assert.equal(H.Registry.featured.length, appRegistry.length, 'The monitor must not add another Registry tile.');
assert.equal(H.Master.getCategoryApps().length, 0, 'The monitor must not patch A-Z category mappings.');
const originalRegistry = H.Registry.featured;
const originalMaster = H.Master;
const originalLaunch = H.Launch;

const analysis = service.analyze({
  scripts: [
    { src: '/main.js?token=secret', status: 'loaded' },
    { src: '/main.js?cache=3', status: 'loaded' },
    { src: 'https://cdn.example.test/library.js?access_token=secret', external: true, status: 'external' },
    { src: '/lost.js', status: 'missing' }
  ],
  apps: appRegistry,
  routes: ['mapped', 'missing'],
  moduleFor: id => ({ mapped: 'MappedModule', missing: 'MissingModule' })[id] || null,
  modules: H
});
assert.equal(analysis.summary.localScripts, 3);
assert.equal(analysis.summary.externalScripts, 1);
assert.equal(analysis.summary.duplicateLocalScripts, 1);
assert.equal(analysis.summary.loadedLocalScripts, 2);
assert.equal(analysis.summary.missingLocalScripts, 1);
assert.equal(analysis.summary.duplicateAppIds, 1);
assert.equal(analysis.summary.resolvedAppTargets, 3);
assert.equal(analysis.routeIssues.length, 2);
assert.equal(analysis.routeIssues[0].id, 'missing');
assert.equal(analysis.routeIssues[1].id, 'unrouted');
assert.equal(analysis.appDependencies.find(item => item.id === 'mapped').module, 'MappedModule');
assert.equal(JSON.stringify(analysis).includes('secret'), false, 'Query strings and credential-like values must not enter the report.');

const report = await service.scan({ checkLocalResources: true });
assert.equal(calls.length, 2, 'Repeated local script paths are probed only once; third-party scripts are never requested.');
assert.ok(calls.every(call => call.options.method === 'HEAD'));
assert.ok(calls.every(call => call.options.credentials === 'same-origin'));
assert.ok(calls.every(call => new URL(call.url).origin === window.location.origin));
assert.ok(calls.every(call => !new URL(call.url).search));
assert.equal(report.summary.localScripts, 3);
assert.equal(report.summary.externalScripts, 1);
assert.equal(report.summary.loadedLocalScripts, 2, 'The summary counts both loaded local references while HEAD requests stay deduplicated.');
assert.equal(report.summary.missingLocalScripts, 1);
assert.equal(report.summary.duplicateLocalScripts, 1);
assert.equal(report.summary.registryApps, 5);
assert.equal(report.summary.duplicateAppIds, 1);
assert.equal(report.summary.resolvedAppTargets, 3);
assert.deepEqual(calls.map(call => new URL(call.url).pathname).sort(), ['/missing.js', '/ok.js']);
assert.equal(H.Registry.featured, originalRegistry);
assert.equal(H.Master, originalMaster);
assert.equal(H.Launch, originalLaunch);
assert.ok(!JSON.stringify(report).includes('do-not-expose'));
assert.ok(!JSON.stringify(report).includes('api_key'));
const savedAbortController = window.AbortController;
const savedFetch = window.fetch;
const savedXMLHttpRequest = window.XMLHttpRequest;
const xhrCalls = [];
window.AbortController = undefined;
window.fetch = () => {
  throw new Error('Fetch must not be used without AbortController in the bounded fallback.');
};
window.XMLHttpRequest = class {
  open(method, url, async) {
    this.method = method;
    this.url = String(url);
    this.async = async;
  }
  send() {
    xhrCalls.push({method:this.method,url:this.url,async:this.async,timeout:this.timeout});
    // Native XMLHttpRequest timeout aborts the underlying request and fires this event.
    if (typeof this.ontimeout === 'function') this.ontimeout();
  }
};
const noAbortControllerReport = await service.scan({ checkLocalResources: true });
assert.equal(xhrCalls.length, 2, 'Repeated local script paths are probed once through the bounded XHR fallback.');
assert.ok(xhrCalls.every(call => call.method === 'HEAD' && call.async === true));
assert.ok(xhrCalls.every(call => call.timeout === 5000), 'Every legacy-browser XHR must have the five-second native timeout.');
assert.ok(xhrCalls.every(call => new URL(call.url).origin === window.location.origin));
assert.ok(xhrCalls.every(call => !new URL(call.url).search));
assert.equal(noAbortControllerReport.summary.unknownLocalScripts, 3,
  'Timed-out legacy-browser requests must be classified as unknown.');
window.AbortController = savedAbortController;
window.fetch = savedFetch;
window.XMLHttpRequest = savedXMLHttpRequest;

console.log('HalDo App Dependency Monitor contract: PASS – same-origin HEAD only, query stripping, duplicate detection, no global mutation, and bounded timeout with or without AbortController.');
