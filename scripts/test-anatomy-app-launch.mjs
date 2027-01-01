import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const skeletonRuntime = read('HalDo/apps/anatomy/skeleton-atlas.js');
const anatomyRuntime = read('HalDo/apps/anatomy/haldo-anatomy.js');
const anatomyBrowserRegression = read('scripts/test-anatomy-app-browser.mjs');
assert.ok(!anatomyBrowserRegression.includes("document.querySelector('.hdx-root [data-atlas-profile-status]')"),
  'Human-Atlas build waits must never observe the first global app root when multiple Anatomy windows exist.');
assert.equal(anatomyBrowserRegression.split("rootElement?.querySelector('[data-atlas-profile-status]')").length - 1, 5,
  'Every Human-Atlas profile wait must be scoped to the exact active Anatomy window root.');
const anatomyWorkflow = read('.github/workflows/test-anatomy-app-browser.yml');
assert.match(anatomyWorkflow,/^    timeout-minutes:\s*45\s*$/m,
  'The full Anatomy Chromium regression must have a finite 45-minute GitHub Actions job timeout.');
assert.ok(html.includes('<meta name="mobile-web-app-capable" content="yes">'), 'Modern mobile web app capability meta must be present');

const runtimeScript = '<script id="haldo-v151-stabilization-runtime" src="./HalDo/apps/anatomy/haldo-anatomy.js"></script>';
assert.equal(html.split(runtimeScript).length - 1, 1, 'The main shell must load the canonical anatomy runtime exactly once');
assert.ok(!html.includes('H.Anatomy3D=(function(){'), 'The main shell must not retain an inline second Anatomy3D implementation');
assert.equal((anatomyRuntime.match(/H\.Anatomy3D\s*=/g) || []).length, 1, 'Only one canonical Anatomy3D implementation may be assigned');
assert.equal((anatomyRuntime.match(/H\.Anatomy3D\s*=\s*\(function\s*\(/g) || []).length, 1, 'The extracted Anatomy3D module must remain unique');
const legacyOpen = "H.ArztbuchLegacyOpen = H.Arztbuch && typeof H.Arztbuch.open === 'function'";
assert.ok(html.includes(legacyOpen), 'The legacy Arztbuch handoff remains in the preceding main-shell runtime');
assert.ok(html.indexOf(legacyOpen) < html.indexOf(runtimeScript), 'The legacy Arztbuch handoff must be established before the external anatomy runtime loads');
assert.ok(anatomyRuntime.includes("if(b.hasAttribute('data-legacy-arztbuch')&&H.ArztbuchLegacyOpen)"), 'The anatomy runtime must preserve the existing legacy Arztbuch action hook');
assert.ok(!html.includes('type="module" src="./HalDo/apps/anatomy/haldo-anatomy.js"'), 'The shared runtime must remain a parser-ordered classic script');
const moduleStart = anatomyRuntime.indexOf('H.Anatomy3D=(function(){');
assert.ok(moduleStart >= 0, 'Stabilized Anatomy3D module must exist in its canonical app file');
const moduleEnd = anatomyRuntime.indexOf('})();', moduleStart);
assert.ok(moduleEnd > moduleStart, 'Anatomy3D module must close');
const anatomy = anatomyRuntime.slice(moduleStart, moduleEnd);

assert.match(anatomy,/function open\(initialTab='overview'(?:,existingRoot=null)?\)/, 'Existing Arztbuch open() must keep its overview default while allowing an existing Anatomy window to be reused');
assert.ok(anatomy.includes("function open3D(){open('anatomy');}"), 'Dedicated app entry must open the 3D tab directly');
assert.ok(anatomy.includes("const appTitle=tab==='anatomy'?'Farbige Anatomie Pro Max Professionell':'HalDo Arztbuch Pro Max Professionell';"), 'Viewer banner must use the dedicated anatomy product identity when launched as the app');
assert.ok(anatomy.includes('Quellviewer · Einzelmodelle &amp; Human-Atlas'), 'The app must identify its local single-model and source-backed Human-Atlas viewer routes.');
for (const [profile, label] of [['neonate','Neugeborene'],['infant','Baby / Säugling'],['toddler','Kleinkinder'],['child','Kinder']]) {
  assert.ok(anatomyRuntime.includes(`data-human-atlas-profile-preview=\"${profile}\"`), `The ${label} learning access control must be present.`);
}
assert.ok(anatomyRuntime.includes('Erwachsenenmodelle werden nicht als Kinderkörper ausgegeben.'), 'The open pediatric learning mode must explicitly reject adult meshes as child anatomy.');
assert.ok(anatomyRuntime.includes('Ein altersgerechtes 3D-Referenzmodell ist noch nicht freigegeben'), 'The learning mode must disclose that age-appropriate 3D models are not yet approved.');
assert.ok(anatomy.includes('Schwangerschafts-Quellgruppe laden · 8 Meshes'), 'The existing optional pregnancy source group must remain individually accessible.');
assert.ok(anatomy.includes('kein vollständiges schwangeres Körper- oder Fetusmodell'), 'The limited pregnancy dataset must not be presented as a complete pregnant body or fetus.');
assert.ok(anatomy.includes('Die Ganzkörper- und Weichteilanatomie ist noch nicht vollständig integriert'), 'The current coverage boundary must remain visible.');
assert.ok(anatomy.includes('Die Karten bleiben Lerntexte und keine einzelnen 3D-Organmodelle.'), 'Organ cards must remain clearly distinguished from their separate source-concept mesh views');
assert.ok(anatomy.includes('data-atlas-open-concept'), 'Mapped organ concepts must have an explicit source-backed 3D focus action');
assert.ok(anatomy.includes('loadAtlasConceptFocus'), 'The single Anatomy viewer must load organ concept meshes through the existing Three.js runtime');
assert.ok(anatomy.includes('data-atlas-open-system'), 'Learning cards must navigate to an explicitly mapped source taxonomy group');
assert.ok(anatomy.includes("let tab=initialTab==='anatomy'?'anatomy':'overview',viewer=null,pendingAtlasSelection=null,pendingAtlasConceptFocus=null"), 'Initial tab, pending system selection and pending organ concept focus must be applied before first render');
assert.ok(anatomy.includes('atlasCoverageRequest=null'), 'The optional Human-Atlas coverage manifest request must have its own cancellable request state.');
assert.ok(anatomy.includes('async function loadHumanAtlasCoverage()'), 'The anatomy workspace must expose the live source-coverage matrix loader.');
assert.ok(anatomy.includes('data-human-atlas-coverage'), 'The live source-coverage matrix must be reachable through the visible workspace UI.');
assert.ok(anatomy.includes('return {open,open3D,modelPaths,ensureThreeRuntime:ensureThreeRuntime151};'), 'Arztbuch, dedicated app and shared Three.js runtime entry points must be exported');
assert.ok(anatomyRuntime.includes('H.Arztbuch.open=H.Anatomy3D.open;'), 'Existing Arztbuch compatibility entry point must remain intact in the extracted runtime');
assert.ok(html.includes('<strong>Farbige Anatomie Pro Max Professionell</strong>'), 'Pinned app tile must use the current canonical product name');
assert.ok(html.includes("{id:'anatomy', n:'Farbige Anatomie Pro Max Professionell', i:'🧬'}"), 'Dedicated 3D Anatomy must be registered as a live app');
assert.ok(html.includes('Dein gemeinsamer HalDo 3D-Anatomie-Arbeitsplatz mit zwei quellengetrennten 3D-Modi'), 'The single Anatomy welcome must describe the combined product workspace and its source-separated 3D modes.');
assert.ok(html.includes('15 männlichen Quellsystemen und 17 weiblichen Basisgruppen'), 'The Anatomy welcome must mention the verified Human-Atlas profile scopes.');
assert.ok(html.includes('pädiatrische und Schwangerschaftsprofile bleiben externe Lern-/Forschungsreferenzen'), 'The Anatomy welcome must retain the pediatric and pregnancy integration boundary.');
assert.ok(skeletonRuntime.includes('data-hsa-single title="Human-Atlas-Profile mit männlichen 15 Quellsystemen und weiblichen 17 Basisgruppen öffnen">Human-Atlas-Profile öffnen</button>'), 'The 179-part skeleton workspace must expose a clearly named Human-Atlas profile switch instead of a misleading single-model label.');
assert.ok(html.includes("'anatomy': () => (HalDo.Anatomy3D && typeof HalDo.Anatomy3D.open3D === 'function' ? HalDo.Anatomy3D.open3D() : HalDo.Anatomy.open()),"), 'App launcher must prefer the dedicated 3D viewer and retain legacy fallback');
assert.ok(html.includes("'anatomy': () => HalDo.Anatomy3D.open3D()"), 'The v135 dispatcher must prefer the real 3D viewer over the generic factory fallback');
assert.ok(html.includes('haldo-anatomy-final-launch-route'), 'Final app dispatcher must protect the Anatomy route from later generic launch wrappers');
const skeletonScript = '<script src="./HalDo/apps/anatomy/skeleton-atlas.js"></script>';
assert.equal(html.split(skeletonScript).length - 1, 1, 'The main shell must load the assembled skeleton viewer exactly once');

assert.ok(skeletonRuntime.includes("H.Anatomy3D.open3D=function(){return H.AnatomySkeleton.open();}"), 'The visible Anatomy app must open the assembled source-space skeleton viewer');
assert.ok(skeletonRuntime.includes("H.Anatomy3D.openSingleModel=H.Anatomy3D.open;"), 'The individual GLB inspector must remain reachable as a separate detail tool');
assert.ok(skeletonRuntime.includes('await H.Anatomy3D.ensureThreeRuntime();'), 'The assembled skeleton must wait for the shared Three.js r128 loader before creating its renderer');
assert.ok(skeletonRuntime.includes("state.regionGroups[entry.region].add(gltf.scene)"), 'The assembled skeleton must retain each GLB scene transform');
assert.ok(!/gltf\.scene\.(?:scale|position)\.set/.test(skeletonRuntime), 'Individual source bones must not be re-centered or independently scaled');
assert.ok(read('models/skeleton-catalog.json').includes('"glbFiles": 179'), 'The locally stored catalog must describe the 179-part source skeleton');


const modelPaths = [...anatomy.matchAll(/'(models\/[^']+\.glb)'/g)].map((match) => match[1]);
assert.ok(modelPaths.length >= 8, 'Anatomy model catalog must not silently disappear');
for (const path of modelPaths) {
  assert.ok(existsSync(new URL(path, root)), 'Missing local anatomy model: ' + path);
}
assert.ok(existsSync(new URL('female-base-mesh-base_female.glb', root)),
  'Missing root-level female body/skin rig reference: female-base-mesh-base_female.glb');
assert.ok(anatomy.includes("const femaleBodyRigPath='female-base-mesh-base_female.glb';"),
  'The canonical viewer must expose the exact root-level female body/skin rig source path.');
assert.ok(anatomy.includes('weiblich benanntes Einzelknochen-GLB · visuell aus adult_male adaptiert · nicht unabhängig validiert'),
  'The single-model selector must disclose that female-named local bones are visual adaptations of adult-male geometry.');
assert.ok(anatomy.includes("'models/adult_male/c1_atlas.glb'"),
  'The single-model selector must retain a male-reference default before the female-named adapted bones.');
assert.ok(anatomy.includes('Weiblicher Körper · Haut & Rig (separate Referenz; nicht mit den Einzelknochen registriert)'),
  'The female rig preview must remain labelled as a separate reference, not a fully registered anatomy edition.');

const legacyAnatomy = read('anatomie.html');
assert.ok(legacyAnatomy.includes('<title>HalDo 3D Anatomie Pro Max – Hauptarbeitsplatz</title>'), 'The legacy anatomy URL must remain a working compatibility entry.');
assert.ok(legacyAnatomy.includes("target.searchParams.set('haldoLaunch','anatomy')"), 'The legacy anatomy entry must hand off to the canonical main-shell route.');
assert.ok(legacyAnatomy.includes('window.location.replace(target.href)'), 'The legacy anatomy entry must navigate to the one canonical viewer.');
assert.ok(!legacyAnatomy.includes('MODEL_URL') && !legacyAnatomy.includes('GLTFLoader'), 'The legacy page must not keep a second external GLB/Three.js viewer.');
assert.ok(html.includes('id="haldo-legacy-anatomy-route"'), 'The main shell must consume the legacy anatomy launch route.');
assert.ok(html.includes("params.get('haldoLaunch')!=='anatomy'"), 'The main shell route must ignore unrelated URLs.');
const legacyRouteStart = html.indexOf('<script id="haldo-legacy-anatomy-route">');
const legacyRouteEnd = html.indexOf('</script>', legacyRouteStart);
assert.ok(legacyRouteStart >= 0 && legacyRouteEnd > legacyRouteStart, 'The legacy deep-link route must exist as a complete script.');
const legacyRoute = html.slice(legacyRouteStart, legacyRouteEnd);
assert.ok(legacyRoute.includes("typeof api.open3D!=='function'"), 'The legacy route must fail closed when the canonical 3D viewer API is unavailable.');
assert.ok(legacyRoute.includes('api.open3D()'), 'The legacy route must call the one canonical Anatomy3D.open3D entry point directly.');
assert.ok(!legacyRoute.includes('H.Launch(app)'), 'The deep link must not stack a second generic app-welcome dialog over the global welcome.');

console.log('HalDo dedicated 3D Anatomy launcher contract: PASS (' + modelPaths.length + ' local GLB paths)');
