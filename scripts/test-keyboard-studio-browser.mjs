import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { createReadStream } from "node:fs";
import { chromium } from "playwright";

const ROOT = process.cwd();
const errors = [];
const MIME = {
  ".html":"text/html; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".json":"application/json",
  ".png":"image/png",
  ".jpg":"image/jpeg",
  ".webp":"image/webp",
  ".svg":"image/svg+xml"
};
const server = http.createServer(async function (req, res) {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const routePath = pathname.startsWith("/apps/") ? "/HalDo" + pathname : pathname;
    const file = path.resolve(ROOT, "." + routePath);
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    const stat = await fs.stat(file);
    if (!stat.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control":"no-store"
    });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  } catch (error) {
    res.writeHead(404).end();
  }
});

async function dismissWelcome(page) {
  const welcome = page.locator("#haldo-v161-welcome");
  if (await welcome.count()) {
    const button = welcome.locator(".h161-button").first();
    if (await button.count() && await button.isVisible().catch(() => false)) {
      await button.click({ timeout:10000 });
      await welcome.waitFor({ state:"detached", timeout:10000 });
    }
  }
}

async function main() {
  let browser;
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    browser = await chromium.launch({ headless:true });
    const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto("http://127.0.0.1:" + address.port + "/index.html", { waitUntil:"domcontentloaded" });
    await page.waitForFunction(() => !!(window.HalDo && window.HalDo.KeyboardStudio && window.HalDo.KeyboardStudio.version === "2.3.0"), null, { timeout:30000 });
    await dismissWelcome(page);

    const api = await page.evaluate(() => ({
      version:window.HalDo.KeyboardStudio.version,
      layouts:window.HalDo.KeyboardStudio.layouts,
      emojiCount:window.HalDo.KeyboardStudio.emojiCount,
      yezidiLetterCount:window.HalDo.KeyboardStudio.yezidiLetterCount,
      yezidiHistoricalLetterCount:window.HalDo.KeyboardStudio.yezidiHistoricalLetterCount,
      yezidiCombiningMarkCount:window.HalDo.KeyboardStudio.yezidiCombiningMarkCount,
      appOpen:typeof window.HalDo["keyboard-pro"].open
    }));
    assert.equal(api.version, "2.3.0");
    assert.equal(api.layouts.length, 13);
    assert.ok(api.layouts.includes("ez") && api.layouts.includes("he") && api.layouts.includes("so"));
    assert.ok(api.layouts.includes("sux") && api.layouts.includes("ph") && api.layouts.includes("op"));
    assert.equal(api.emojiCount, 81);
    assert.equal(api.yezidiLetterCount, 42);
    assert.equal(api.yezidiHistoricalLetterCount, 2);
    assert.equal(api.yezidiCombiningMarkCount, 2);
    assert.equal(api.appOpen, "function");
    console.log("PASS Keyboard Studio v2.3, 13 Eingabelayouts, 81 Emojis und Unicode-Êzîdî-Gruppen sind registriert.");

    await page.evaluate(() => window.HalDo["keyboard-pro"].open());
    const root = page.locator(".hkb-root");
    await root.waitFor({ state:"visible", timeout:10000 });
    const textarea = root.locator("textarea.hkb-text");
    await textarea.waitFor({ state:"visible" });

    const languageSelect = root.locator("select[id$='-layout']");
    const layoutCases = [
      { id:"de", dir:"ltr", probe:"ä" },
      { id:"en", dir:"ltr", probe:"q" },
      { id:"tr", dir:"ltr", probe:"ı" },
      { id:"ku", dir:"ltr", probe:"ê" },
      { id:"so", dir:"rtl", probe:"ە" },
      { id:"he", dir:"rtl", probe:"ך" },
      { id:"ar", dir:"rtl", probe:"أ" },
      { id:"fa", dir:"rtl", probe:"گ" },
      { id:"ph", dir:"rtl", probe:"𐤀" },
      { id:"ira", dir:"rtl", probe:"𐡀" },
      { id:"op", dir:"ltr", probe:"𐎠" },
      { id:"sux", dir:"ltr", probe:"𒀀" },
      { id:"ez", dir:"rtl", probe:"𐺀" }
    ];
    for (const test of layoutCases) {
      await languageSelect.selectOption(test.id);
      assert.equal(await textarea.getAttribute("dir"), test.dir, "Wrong writing direction for " + test.id);
      const keys = root.locator('[data-view="keyboard"] button[data-key]');
      const keyTexts = await keys.allTextContents();
      assert.ok(keyTexts.join("").includes(test.probe),
        "Expected character " + test.probe + " in the full " + test.id + " layout (main rows + extra keys).");
    }
    console.log("PASS Alle 13 Layouts wechseln die Schreibrichtung korrekt und zeigen erwartete Unicode-Zeichen.");

    await languageSelect.selectOption("ez");
    const yezidiKeys = await root.locator('[data-view="keyboard"] .hkb-keyrow button[data-key]').allTextContents();
    assert.equal(yezidiKeys.length, 42, "The main Yezidi keyboard must contain exactly 42 regular letters.");
    const yezidiSpecials = await root.locator('[data-view="keyboard"] .hkb-specials button[data-key]').allTextContents();
    for (const marker of ["𐺰","𐺱","𐺫","𐺬","𐺭"]) assert.ok(yezidiSpecials.includes(marker), "Missing historic/combining/punctuation key " + marker);
    await root.locator('[data-view="keyboard"] button[data-key="𐺰"]').click();
    assert.ok((await textarea.inputValue()).includes("𐺰"), "Historical Yezidi lam variant must insert into the text box.");
    await textarea.fill("");
    await root.locator('[data-view="keyboard"] button[data-key="𐺫"]').click();
    assert.ok((await textarea.inputValue()).includes("𐺫"), "Yezidi combining hamza mark must insert into the text box.");
    console.log("PASS Êzîdî-Tastatur trennt 42 reguläre Buchstaben, historische Formen, Kombinationszeichen und Interpunktion.");

    assert.equal(await root.locator('[data-tab="history"]').count(),0,
      "Historical education must live in the dedicated HalDo Êzîdî Pro Max app, not be duplicated in the keyboard.");
    assert.equal(await root.locator('[data-view="history"]').count(),0);
    console.log("PASS Keyboard bleibt Eingabewerkzeug; das historische Êzîdî-Wissensarchiv ist in die eigene Fach-App getrennt.");

    await root.locator('[data-tab="emoji"]').click();
    const emojiSearch = root.locator("input[id$='-emoji-search']");
    await emojiSearch.fill("ich vermisse dich");
    assert.ok(await root.locator("[data-emoji]").count() > 0, "Phrase search must return a relevant emoji.");
    const firstEmoji = root.locator("[data-emoji]").first();
    await firstEmoji.click();
    assert.ok((await textarea.inputValue()).length > 1, "Selecting an emoji must insert it.");
    await emojiSearch.fill("Tawûsî Melek");
    assert.ok(await root.locator("[data-emoji]").count() > 0, "Ezidi cultural emoji search must return a result.");
    console.log("PASS Emoji-Suche findet Satzbedeutungen und Êzîdî-Begriffe und fügt Auswahl am Textcursor ein.");

    const touchContext = await browser.newContext({
      viewport:{ width:390, height:844 },
      deviceScaleFactor:2,
      isMobile:true,
      hasTouch:true
    });
    const touchPage = await touchContext.newPage();
    const touchErrors = [];
    touchPage.on("pageerror", error => touchErrors.push(error.message));
    await touchPage.goto("http://127.0.0.1:" + address.port + "/index.html", { waitUntil:"domcontentloaded" });
    await touchPage.waitForFunction(() => !!(window.HalDo && window.HalDo.KeyboardStudio && window.HalDo.KeyboardStudio.version === "2.3.0"), null, { timeout:30000 });
    await dismissWelcome(touchPage);
    await touchPage.evaluate(() => window.HalDo["keyboard-pro"].open());
    const touchRoot = touchPage.locator(".hkb-root");
    await touchRoot.waitFor({ state:"visible", timeout:10000 });
    await touchRoot.locator('[data-tab="keyboard"]').click();
    const touchMetrics = await touchRoot.evaluate(node => ({
      clientWidth:node.clientWidth,
      scrollWidth:node.scrollWidth,
      visible:!!node.querySelector('[data-view="keyboard"]') && !!node.querySelector('[data-view="emoji"]')
    }));
    assert.equal(touchMetrics.visible,true);
    assert.ok(touchMetrics.scrollWidth <= touchMetrics.clientWidth + 2,
      "The keyboard studio must not introduce horizontal overflow at 390 px: " + JSON.stringify(touchMetrics));
    assert.deepEqual(touchErrors,[]);
    await touchContext.close();
    console.log("PASS Touch-fähiger Chromium bei 390 px ohne horizontalen Überlauf oder JavaScript-Fehler.");

    assert.deepEqual(errors, [], "The main HalDo shell or Keyboard Studio logged browser errors.");
    console.log("PASS Keine Browserfehler in HalDo Keyboard Studio.");
    console.log("ALL KEYBOARD STUDIO CHECKS PASSED");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
