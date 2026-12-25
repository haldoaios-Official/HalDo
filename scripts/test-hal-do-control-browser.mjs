import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { createReadStream } from "node:fs";
import { chromium } from "playwright";

const ROOT = process.cwd();
const MIME = {
  ".html":"text/html; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".json":"application/json",
  ".png":"image/png",
  ".jpg":"image/jpeg",
  ".jpeg":"image/jpeg",
  ".webp":"image/webp",
  ".glb":"model/gltf-binary"
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const file = path.resolve(ROOT, "." + pathname);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control":"no-store"
    });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const errors = [];
const checks = [];
function pass(message) {
  checks.push(message);
  console.log("PASS " + message);
}

try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  page.on("pageerror", error => errors.push(error.stack || error.message));
  await page.goto("http://127.0.0.1:" + port + "/index.html", { waitUntil:"domcontentloaded" });
  await page.waitForFunction(() => !!(
    window.HalDo && window.HalDo.Control &&
    typeof window.HalDo.Control.subscribe === "function" &&
    window.HalDo.VoiceHub && document.querySelector("#haldoVoiceHub")
  ), null, { timeout:30000 });

  // Let the delayed first-start welcome timer finish before checking for its overlay.
  await page.waitForTimeout(500);
  const firstWelcome = page.locator("#haldo-v161-welcome");
  if (await firstWelcome.count()) {
    await firstWelcome.locator(".h161-button").waitFor({state:"visible",timeout:10000});
    await firstWelcome.locator(".h161-button").first().click();
    await firstWelcome.waitFor({state:"detached",timeout:10000});
  }

  const initial = await page.evaluate(() => {
    const status = window.HalDo.Control.status();
    return {
      version:status.version,
      registryApps:status.registryApps,
      registeredApps:status.registeredApps,
      manualInput:status.manualInput,
      voiceHub:status.voiceHub,
      modes:status.modalities.map(mode => mode.id + ":" + mode.status),
      button:!!document.querySelector("#haldoVoiceHub [data-hc-open]"),
      publicConsentBypass:typeof window.HalDo.Control.grantConsent!=="function",
      cameraPermissionRequested:!!window.__controlCameraRequested
    };
  });
  assert.equal(initial.version, "1.0.0");
  assert.ok(initial.registryApps >= 1);
  assert.equal(initial.registeredApps, initial.registryApps);
  assert.deepEqual(initial.manualInput, {keyboard:true,mouse:true,touch:true});
  assert.equal(initial.voiceHub, true);
  assert.equal(initial.button, true, "Voice Hub must expose the common Control Center entry.");
  assert.equal(initial.publicConsentBypass, true, "Sensor consent must not be grantable through the public app API.");
  assert.deepEqual(initial.modes, [
    "gaze:not-integrated","blink:not-integrated","face:not-integrated",
    "head:not-integrated","hands:not-integrated"
  ]);
  assert.equal(initial.cameraPermissionRequested, false);
  pass("Alle Registry-Apps erhalten ein gemeinsames Control-Profil; Tastatur, Maus, Touch und Voice Hub bleiben verfügbar.");
  pass("Blick-, Blinzel-, Gesichts-, Kopf- und Handmodule werden ehrlich als noch nicht integriert angezeigt; beim Seitenstart wird keine Kamera aktiviert.");

  await page.evaluate(() => window.HalDo.VoiceHub.open());
  await page.locator("#haldoVoiceHub.hv-open .hv-panel").waitFor({state:"visible",timeout:5000});
  await page.locator("#haldoVoiceHub [data-hc-open]").click();
  await page.locator("#haldo-control-center").waitFor({ state:"visible", timeout:5000 });
  assert.ok((await page.locator("#haldo-control-center").innerText()).includes("Noch nicht integriert"));
  assert.equal(await page.locator("#haldo-control-center [data-control-enable]").count(), 0);
  await page.locator("#haldo-control-center [data-control-close]").click();
  await page.locator("#haldo-control-center").waitFor({ state:"detached", timeout:5000 });
  pass("Das zugängliche Steuerungszentrum ist über den Voice Hub erreichbar und bietet ohne Erkennungsadapter keine falschen Aktivieren-Schalter.");

  const nativeSetup = await page.evaluate(() => {
    const H = window.HalDo;
    H.Control.registerApp("jarvis", {name:"HalDo Jarvis AI Pro Max"});
    H.Control.activateApp("jarvis");
    window.__haldoControlEvents = [];
    window.__haldoControlUnsubscribe = H.Control.subscribe("jarvis", event => {
      window.__haldoControlEvents.push({
        type:event.type,
        source:event.source,
        payload:event.payload
      });
    });
    const win = document.createElement("section");
    win.className = "window";
    win.dataset.haldoAppId = "jarvis";
    win.style.cssText = "position:fixed;left:40px;top:40px;width:420px;height:300px;z-index:100000;background:#123";
    win.innerHTML = '<button type="button" id="control-test-action">Testaktion</button><input id="control-test-input" aria-label="Testeingabe">';
    document.body.appendChild(win);
    return {active:H.Control.status().activeAppId,required:H.Control.requiredEvents.length};
  });
  assert.equal(nativeSetup.active, "jarvis");
  assert.ok(nativeSetup.required >= 10);
  await page.locator("#control-test-input").focus();
  await page.mouse.move(120,120);
  await page.locator("#control-test-action").click();
  await page.keyboard.press("Escape");
  const nativeEvents = await page.evaluate(() => window.__haldoControlEvents);
  assert.ok(nativeEvents.some(event => event.type === "focus.enter" && event.source === "keyboard"));
  assert.ok(nativeEvents.some(event => event.type === "pointer.move" && event.source === "pointer"));
  assert.ok(nativeEvents.some(event => event.type === "action.select" && event.source === "pointer"));
  assert.ok(nativeEvents.some(event => event.type === "action.cancel" && event.source === "keyboard"));
  pass("Legacy-Fenster .window übertragen Fokus, Zeigerbewegung, Klickauswahl und Escape über den gemeinsamen Control-Vertrag.");

  // The actual current HalDo shell uses .win-pro. The older test covered only
  // .window, which allowed the shared control adapter to miss real app windows.
  await page.evaluate(() => {
    const proWin = document.createElement("section");
    proWin.className = "win-pro";
    proWin.dataset.haldoAppId = "jarvis";
    proWin.style.cssText = "position:fixed;left:480px;top:40px;width:420px;height:300px;z-index:100001;background:#234";
    proWin.innerHTML = '<button type="button" id="control-test-pro-action">Pro-Testaktion</button><input id="control-test-pro-input" aria-label="Pro-Testeingabe">';
    document.body.appendChild(proWin);
    window.__haldoControlProStart = window.__haldoControlEvents.length;
  });
  await page.locator("#control-test-pro-input").focus();
  await page.mouse.move(540,120);
  await page.locator("#control-test-pro-action").click();
  await page.keyboard.press("Escape");
  const proWindowEvents = await page.evaluate(start => window.__haldoControlEvents.slice(start), await page.evaluate(() => window.__haldoControlProStart));
  assert.ok(proWindowEvents.some(event => event.type === "focus.enter" && event.source === "keyboard"),
    "Current .win-pro windows must deliver focus events.");
  assert.ok(proWindowEvents.some(event => event.type === "pointer.move" && event.source === "pointer"),
    "Current .win-pro windows must deliver pointer events.");
  assert.ok(proWindowEvents.some(event => event.type === "action.select" && event.source === "pointer"),
    "Current .win-pro windows must deliver click events.");
  assert.ok(proWindowEvents.some(event => event.type === "action.cancel" && event.source === "keyboard"),
    "Current .win-pro windows must deliver Escape events.");
  pass("Aktuelle .win-pro- und Legacy-.window-Fenster übertragen Fokus, Zeiger, Auswahl und Abbruch über denselben Control-Vertrag.");

  const monotonicTimestamp = await page.evaluate(() => {
    const received = [];
    const unsubscribe = window.HalDo.Control.subscribe("jarvis", event => received.push(event));
    const originalNow = Date.now;
    Date.now = () => { throw new Error("Shared Control pointer/focus events must not call Date.now()."); };
    try {
      document.querySelector("#control-test-input").focus();
      document.querySelector("#control-test-input").blur();
      const bounds = document.querySelector(".window[data-haldo-app-id='jarvis']").getBoundingClientRect();
      document.elementFromPoint(bounds.left + 20, bounds.top + 20)?.dispatchEvent(new PointerEvent("pointermove", {
        bubbles:true, clientX:bounds.left + 20, clientY:bounds.top + 20, pointerType:"mouse"
      }));
    } finally {
      Date.now = originalNow;
      unsubscribe();
    }
    return received.some(event => event.type === "focus.leave" && Number.isFinite(event.timestamp));
  });
  assert.equal(monotonicTimestamp, true);
  pass("Control-Ereignisse und Pointer-Drosselung verwenden eine monotone Browser-Uhr und bleiben bei Fokus- und Zeigeraktionen unabhängig von einer manipulierten Date.now()-Testuhr.");

  await page.evaluate(() => {
    window.HalDo.VoiceHub.emit("transcript", {
      text:"Öffne Arztbuch",
      context:{appId:"jarvis",title:"HalDo Jarvis AI Pro Max"}
    });
  });
  const voiceEvent = await page.evaluate(() => window.__haldoControlEvents.find(event => event.type === "voice.command"));
  assert.equal(voiceEvent.payload.text, "Öffne Arztbuch");
  assert.equal(voiceEvent.source, "voice");
  pass("Sprachtranskripte des bestehenden HalDo Voice Hub erreichen denselben App-Control-Vertrag.");

  const adapterSetup = await page.evaluate(() => {
    const H = window.HalDo;
    let cameraCalls = 0;
    let stoppedTracks = 0;
    let handsStopped = false;
    let blinkStopped = false;
    const track = {stop:function(){stoppedTracks++;window.__controlTrackStops=stoppedTracks;}, kind:"video"};
    const stream = {getTracks:function(){return [track];}};
    Object.defineProperty(navigator, "mediaDevices", {
      configurable:true,
      value:{getUserMedia:async function(constraints){
        cameraCalls++;
        window.__controlCameraRequested = true;
        window.__controlCameraCalls = cameraCalls;
        window.__controlMediaConstraints = constraints;
        return stream;
      }}
    });
    const removeHands = H.Control.registerAdapter("hands", {
      start:async function(ctx){
        window.__handsStreamPassed = ctx.stream === stream;
        window.__handsEmit = ctx.emit;
        return true;
      },
      stop:async function(){handsStopped=true;}
    });
    const removeBlink = H.Control.registerAdapter("blink", {
      start:async function(ctx){
        window.__blinkStreamPassed = ctx.stream === stream;
        window.__blinkEmit = ctx.emit;
        return true;
      },
      stop:async function(){blinkStopped=true;}
    });
    return {
      cameraCalls:cameraCalls,
      profile:H.Control.status().modalities.filter(mode=>mode.available).map(mode=>mode.id),
      cleanupReady:typeof removeHands==="function"&&typeof removeBlink==="function",
      tracks:stoppedTracks,
      getStopped:function(){return {handsStopped,blinkStopped,stoppedTracks,cameraCalls};}
    };
  });
  assert.deepEqual(adapterSetup.profile, ["blink","hands"]);
  assert.equal(adapterSetup.cleanupReady, true);
  const blockedWithoutConsent = await page.evaluate(() => window.HalDo.Control.enable("hands"));
  assert.equal(blockedWithoutConsent.status, "consent-required");
  assert.equal(await page.evaluate(() => window.__controlCameraCalls || 0), 0);
  await page.locator("#haldoVoiceHub [data-hc-open]").click();
  await page.locator("#haldo-control-center [data-control-consent='hands']").waitFor({state:"visible"});
  await page.locator("#haldo-control-center [data-control-consent='hands']").click();
  await page.locator("#haldo-control-center [data-control-enable='hands']").waitFor({state:"visible"});
  const blockedWithoutGesture = await page.evaluate(async () => {
    // Set the browser capability to its inactive state deterministically. A wall-clock
    // delay is not a reliable way to expire transient activation in headless Chromium.
    const ownDescriptor = Object.getOwnPropertyDescriptor(navigator, "userActivation");
    Object.defineProperty(navigator, "userActivation", {
      configurable:true,
      value:{isActive:false}
    });
    try {
      return await window.HalDo.Control.enable("hands");
    } finally {
      if (ownDescriptor) Object.defineProperty(navigator, "userActivation", ownDescriptor);
      else delete navigator.userActivation;
    }
  });
  assert.equal(blockedWithoutGesture.status, "user-activation-required");
  assert.equal(await page.evaluate(() => window.__controlCameraCalls || 0), 0);
  await page.locator("#haldo-control-center [data-control-enable='hands']").click();
  await page.waitForFunction(() => window.HalDo.Control.status().modalities.some(mode=>mode.id==="hands"&&mode.enabled));
  const firstStream = await page.evaluate(() => ({
    cameraCalls:window.__controlCameraCalls || 0,
    constraints:window.__controlMediaConstraints,
    sameStream:window.__handsStreamPassed
  }));
  assert.equal(firstStream.cameraCalls, 1);
  assert.deepEqual(firstStream.constraints, {video:{facingMode:"user"},audio:false});
  assert.equal(firstStream.sameStream, true);
  pass("Ein expliziter Modusstart fordert ausschließlich Kameravideo ohne Audio an und reicht den Stream an den lokalen Adapter weiter.");

  await page.evaluate(() => window.__handsEmit("pointer.move", {x:0.25,y:0.75,confidence:0.95}));
  const acceptedCount = await page.evaluate(() => window.__haldoControlEvents.filter(event=>event.source==="hands").length);
  assert.equal(acceptedCount, 1);
  await page.evaluate(() => window.__handsEmit("pointer.move", {x:0.5,y:0.5,confidence:0.3}));
  const lowConfidenceCount = await page.evaluate(() => window.__haldoControlEvents.filter(event=>event.source==="hands").length);
  assert.equal(lowConfidenceCount, acceptedCount);
  pass("Sensorereignisse unter 0,75 Konfidenz werden verworfen; qualifizierte Ereignisse gelangen nur an die aktive App.");

  await page.locator("#haldo-control-center [data-control-consent='blink']").click();
  await page.locator("#haldo-control-center [data-control-enable='blink']").waitFor({state:"visible"});
  await page.locator("#haldo-control-center [data-control-enable='blink']").click();
  await page.waitForFunction(() => window.HalDo.Control.status().modalities.some(mode=>mode.id==="blink"&&mode.enabled));
  const cameraReuse = await page.evaluate(() => ({
    cameraCalls:window.__controlCameraCalls || 0,
    sameStream:window.__blinkStreamPassed
  }));
  assert.deepEqual(cameraReuse, {cameraCalls:1,sameStream:true});
  await page.evaluate(() => {
    window.__blinkEmit("action.select", {confidence:0.99,intentional:false,gesture:"ordinary-blink"});
  });
  const beforeIntentional = await page.evaluate(() => window.__haldoControlEvents.filter(event=>event.source==="blink"&&event.type==="action.select").length);
  assert.equal(beforeIntentional, 0);
  await page.evaluate(() => {
    window.__blinkEmit("action.select", {confidence:0.99,intentional:true,gesture:"intentional-double-blink"});
  });
  const intentional = await page.evaluate(() => window.__haldoControlEvents.filter(event=>event.source==="blink"&&event.type==="action.select").length);
  assert.equal(intentional, 1);
  pass("Normales Blinzeln löst keinen Klick aus; nur ein ausdrücklich als absichtliches Doppelblinzeln markiertes Ereignis darf auswählen.");

  // Switching to another app without explicit per-mode consent must stop all active sensor modes.
  await page.evaluate(() => {
    window.HalDo.Control.registerApp("arztbuch", {name:"HalDo Arztbuch Pro Max"});
    window.HalDo.Control.activateApp("arztbuch");
  });
  await page.waitForFunction(() => !window.HalDo.Control.status().modalities.some(mode=>mode.enabled));
  const blockedInSecondApp = await page.evaluate(() => window.HalDo.Control.enable("blink"));
  assert.equal(blockedInSecondApp.status, "consent-required");
  const privacyCleanup = await page.evaluate(() => ({
    activeApp:window.HalDo.Control.status().activeAppId,
    hands:window.HalDo.Control.status().modalities.find(mode=>mode.id==="hands").enabled,
    blink:window.HalDo.Control.status().modalities.find(mode=>mode.id==="blink").enabled,
    localStorageKeys:Object.keys(localStorage).filter(key=>/control|gaze|landmark|camera/i.test(key)),
    stopped:window.__controlTrackStops || 0,
    cameraCalls:window.__controlCameraCalls || 0
  }));
  assert.equal(privacyCleanup.activeApp, "arztbuch");
  assert.equal(privacyCleanup.hands, false);
  assert.equal(privacyCleanup.blink, false);
  assert.deepEqual(privacyCleanup.localStorageKeys, []);
  assert.equal(privacyCleanup.stopped, 1, "The shared camera track must stop once the new app lacks consent.");
  assert.equal(privacyCleanup.cameraCalls, 1, "The second app must not silently restart camera access.");
  pass("Beim App-Wechsel ohne separate Sensorfreigabe stoppen beide Modi, der gemeinsame Kamerastream wird einmal freigegeben und die zweite App startet keine Kamera ohne Einwilligung.");

  // A camera permission prompt must not transfer its stream after an app switch.
  await page.evaluate(() => {
    let resolveCamera;
    const track = {
      stop:function(){
        window.__pendingGazeTrackStops=(window.__pendingGazeTrackStops||0)+1;
      }
    };
    const stream = {getTracks:function(){return [track];}};
    Object.defineProperty(navigator,"mediaDevices",{
      configurable:true,
      value:{
        getUserMedia:function(){
          window.__pendingGazeCalls=(window.__pendingGazeCalls||0)+1;
          return new Promise(resolve=>{
            resolveCamera=resolve;
            window.__resolvePendingGazeCamera=function(){resolveCamera(stream);};
          });
        }
      }
    });
    window.__pendingGazeStartCalls=0;
    window.__removePendingGazeAdapter=window.HalDo.Control.registerAdapter("gaze",{
      start:async function(context){
        window.__pendingGazeStartCalls++;
        window.__pendingGazeAdapterApp=context.appId;
        return true;
      },
      stop:async function(){}
    });
  });
  await page.locator("#haldo-control-center [data-control-consent='gaze']").click();
  await page.locator("#haldo-control-center [data-control-enable='gaze']").click();
  await page.waitForFunction(()=>window.__pendingGazeCalls===1,null,{timeout:5000});
  await page.evaluate(()=>window.HalDo.Control.activateApp("gallery"));
  await page.evaluate(()=>window.__resolvePendingGazeCamera());
  await page.waitForFunction(()=>{
    const gaze=window.HalDo.Control.status().modalities.find(mode=>mode.id==="gaze");
    return window.__pendingGazeTrackStops===1&&gaze&&!gaze.starting;
  },null,{timeout:5000});
  const pendingConsentProbe=await page.evaluate(()=>{
    const gaze=window.HalDo.Control.status().modalities.find(mode=>mode.id==="gaze");
    return {
      activeApp:window.HalDo.Control.status().activeAppId,
      startCalls:window.__pendingGazeStartCalls,
      adapterApp:window.__pendingGazeAdapterApp||null,
      enabled:gaze.enabled,
      starting:gaze.starting,
      stopped:window.__pendingGazeTrackStops
    };
  });
  assert.equal(pendingConsentProbe.activeApp,"gallery");
  assert.equal(pendingConsentProbe.startCalls,0,"The adapter must never receive a stream after the consented app changes while permission is pending.");
  assert.equal(pendingConsentProbe.adapterApp,null);
  assert.equal(pendingConsentProbe.enabled,false);
  assert.equal(pendingConsentProbe.starting,false);
  assert.equal(pendingConsentProbe.stopped,1);
  pass("Ein laufender Browser-Kamerafreigabedialog wird beim App-Wechsel invalidiert; ein später aufgelöster Stream wird gestoppt und nie an den Adapter übergeben.");

  await page.evaluate(() => {
    window.__removePendingGazeAdapter?.();
    window.__haldoControlUnsubscribe?.();
    document.querySelector(".window[data-haldo-app-id='jarvis']")?.remove();
    window.HalDo.Control.resume();
    window.HalDo.Control.stop();
  });
  assert.deepEqual(errors, [], "Browser page errors: " + errors.join(" | "));
  pass("Control-Lifecycle und bestehende HalDo-Hauptseite laufen ohne ungefangene Browserfehler.");

  console.log("HalDo shared Control browser: " + checks.length + "/" + checks.length + " checks passed.");
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
