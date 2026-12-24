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
  ".json":"application/json; charset=utf-8",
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
    await page.waitForFunction(() => !!(
      window.HalDo &&
      window.HalDo.EzidiProMax &&
      window.HalDo.EzidiProMax.version === "1.2.0" &&
      typeof window.HalDo.Launch === "function"
    ), null, { timeout:30000 });
    await dismissWelcome(page);

    const registration = await page.evaluate(() => {
      const H = window.HalDo;
      const matches = H.Registry.featured.filter(item => item && item.id === "ezidi");
      return {
        registryCount:matches.length,
        name:matches[0] && matches[0].n,
        icon:matches[0] && matches[0].i,
        launcher:typeof H.Launch,
        moduleOpen:typeof H.EzidiProMax.open,
        legacyAlias:typeof H.ezidi.open,
        legacyDirectOpenIsProMax:H.Ezidi.open === H.EzidiProMax.open,
        legacyOpenFallback:typeof H.Ezidi.openLegacy,
        directKnowledgeAnswer:H.EzidiProMax.answer("Was bedeutet Xwedê?"),
        unaccentedKnowledgeAnswer:H.EzidiProMax.answer("Was bedeutet Xwede?"),
        summary:H.EzidiProMax.getSummary()
      };
    });
    assert.equal(registration.registryCount, 1, "The existing ezidi app must be registered exactly once.");
    assert.equal(registration.name, "HalDo Êzîdî Pro Max Professional");
    assert.equal(registration.icon, "🦚");
    assert.equal(registration.launcher, "function");
    assert.equal(registration.moduleOpen, "function");
    assert.equal(registration.legacyAlias, "function");
    assert.equal(registration.legacyDirectOpenIsProMax,true,"Old direct calls must open the expanded app.");
    assert.equal(registration.legacyOpenFallback,"function","The old renderer remains available as a diagnostic fallback.");
    assert.ok(registration.directKnowledgeAnswer && registration.directKnowledgeAnswer.includes("Xwedê") &&
      registration.directKnowledgeAnswer.includes("Schöpfer und Ursprung des Universums"),
      "The shared local knowledge search must answer a direct question from the A-Z corpus.");
    assert.ok(registration.unaccentedKnowledgeAnswer &&
      registration.unaccentedKnowledgeAnswer.includes("Schöpfer und Ursprung des Universums"),
      "The shared local knowledge search must also handle an unaccented spelling.");
    assert.deepEqual(registration.summary, {
      version:"1.2.0",
      regularYezidiLetters:42,
      historicLetters:2,
      combiningMarks:2,
      sources:11,
      historyItems:12,
      azArticleCount:26,
      domainArticleCounts:{faith:21,history:12,regions:6,festivals:5,books:7,language:10},
      legacyWordCount:86,
      assistantCore:true,
      voiceHub:true,
      voiceAdapter:true
    });
    assert.ok(registration.summary.azArticleCount === 26);
    assert.ok(registration.summary.legacyWordCount >= 80, "The original Êzîdî word bank must remain available.");
    assert.equal(registration.summary.assistantCore,true);
    assert.equal(registration.summary.voiceHub,true);
    console.log("PASS Bestehende App-ID ezidi ist einmalig registriert; A–Z-Korpus, Altwortschatz und gemeinsame Sprachdienste sind eingebunden.");

    await page.evaluate(() => {
      const app = window.HalDo.Registry.featured.find(item => item && item.id === "ezidi");
      window.HalDo.Launch(app);
    });
    const appWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||"legacy-app-welcome");
    if(appWelcomePolicy!=="os-startup-only"){
      await page.waitForFunction(()=>{
        const node=document.getElementById("haldo-v161-welcome");
        return !!node&&node.dataset.haldoAppWelcome==="true"&&node.dataset.haldoWelcomeAppId==="ezidi";
      },null,{timeout:10000});
      await page.locator("#haldo-v161-welcome .h161-button").click();
      await page.locator("#haldo-v161-welcome").waitFor({state:"detached",timeout:10000});
    }
    const root = page.locator(".hepm-root");
    await root.waitFor({ state:"visible", timeout:10000 });
    if(appWelcomePolicy==="os-startup-only"){
      assert.equal(await page.locator("#haldo-v161-welcome[data-haldo-app-welcome='true']").count(),0,
        "Êzîdî app launch after OS startup must not create another full-screen welcome.");
    }
    console.log("NOTE HalDo Êzîdî App-Fenster erscheint; Inhalt wird auf volle Funktionsansicht geprüft.");

    // Symbol page: all assets must be local, decoded SVGs with descriptive alternatives.
    for (const tab of ["faith","history","language","regions","festivals","books","az","assistant"]) {
      assert.equal(await root.locator('[data-tab="' + tab + '"]').count(),1,"Missing knowledge section " + tab);
      assert.equal(await root.locator('[data-view="' + tab + '"]').count(),1,"Missing knowledge view " + tab);
    }
    await root.locator('[data-tab="faith"]').click();
    const faithView = root.locator('[data-view="faith"]');
    const faithText = await faithView.innerText();
    for (const phrase of ["Glaube und religiöse Praxis","Xwedê","Melek Tawûs","Haft Sirr","Kirâs guhertin","Reinheit"]) assert.ok(faithText.includes(phrase),"Faith domain missing "+phrase);
    assert.ok(await faithView.locator(".hepm-az-card").count() >= 10);
    await faithView.locator('[data-open-article="xwede"]').click();
    assert.ok((await faithView.innerText()).includes("Schöpfer und Ursprung des Universums"));
    assert.equal(await faithView.locator('[data-back-domain="faith"]').count(),1,
      "A topic opened from the faith domain must return to the faith domain, not the global encyclopedia.");
    await faithView.locator('[data-back-domain="faith"]').click();
    assert.ok(await faithView.locator(".hepm-az-card").count() >= 10,
      "Returning from an article must restore the originating domain list.");
    await root.locator('[data-tab="history"]').click();
    const expandedHistory = await root.locator('[data-view="history"]').innerText();
    for (const phrase of ["Geschichte und historische Entwicklung","Şêx Adî","Rawanduz 1832","Bedir Khan Beg","Diaspora","Ferman 74"]) assert.ok(expandedHistory.includes(phrase),"History domain missing "+phrase);
    await root.locator('[data-tab="language"]').click();
    const languageView = root.locator('[data-view="language"]');
    assert.ok((await languageView.innerText()).includes("Wörter und Phrasen übernommen"));
    assert.ok(await languageView.locator("[data-speak-word]").count() >= 80);
    await root.locator('[data-tab="regions"]').click();
    const regionsText = await root.locator('[data-view="regions"]').innerText();
    for (const phrase of ["Şêxan","Şengal","Baʿšiqa","Bahzanê","Armenien","Deutschland"]) assert.ok(regionsText.includes(phrase),"Regions domain missing "+phrase);
    await root.locator('[data-tab="festivals"]').click();
    const festivalsText = await root.locator('[data-view="festivals"]').innerText();
    for (const phrase of ["Çarşema Sor","Jamaʿiyya","Çileyê Havînê","Belinda","Xidir Nebî","Kiloç","Tiwaf"]) assert.ok(festivalsText.includes(phrase),"Festivals domain missing "+phrase);
    await root.locator('[data-tab="books"]').click();
    const booksText = await root.locator('[data-view="books"]').innerText();
    for (const phrase of ["Qewls","Beyts","Mişûrs","Keshkûls","Maṣḥefā Reş","Kitêba Cilwe","Mishabet"]) assert.ok(booksText.includes(phrase),"Books domain missing "+phrase);
    await root.locator('[data-tab="az"]').click();
    assert.ok(await root.locator('[data-view="az"] .hepm-az-card').count() === 26);
    await root.locator('[data-view="az"] [data-letter-filter="X"]').click();
    assert.ok((await root.locator('[data-view="az"]').innerText()).includes("Xwedê"));
    await root.locator('[data-view="az"] [data-open-article="xwede"]').click();
    assert.equal(await root.locator('[data-view="az"] [data-back-az]').count(),1);
    await root.locator('[data-view="az"] [data-back-az]').click();
    assert.equal(await root.locator('[data-view="az"] [data-letter-filter="X"]').count(),1);
    await root.locator('[data-tab="assistant"]').click();
    await root.locator('[data-view="assistant"] [data-ezidi-question]').fill("Was bedeutet Xwedê?");
    await root.locator('[data-view="assistant"] [data-assistant-send]').click();
    await page.waitForTimeout(250);
    const localReplyText = await root.locator('[data-view="assistant"] [data-assistant-response]').innerText();
    assert.ok(localReplyText.includes("Xwedê"),
      "The in-app question action must render the same local A-Z answer. Actual reply: " + localReplyText);

    // Simulate the shared VoiceCore transcript contract. This verifies app-level
    // transcript consumption without claiming a physical microphone test.
    await page.evaluate(() => {
      const H=window.HalDo;
      H.__ezidiOriginalListen=H.VoiceCore.listen;
      H.VoiceCore.listen=async()=>({text:"Was bedeutet Xwedê?"});
    });
    await root.locator('[data-view="assistant"] [data-assistant-listen]').click();
    await page.waitForFunction(() => {
      const q=document.querySelector('[data-view="assistant"] [data-ezidi-question]');
      const a=document.querySelector('[data-view="assistant"] [data-assistant-response]');
      return q && q.value.includes("Xwedê") && a && a.textContent.includes("Xwedê");
    });
    await page.evaluate(() => {
      const H=window.HalDo;
      if(H.__ezidiOriginalListen) H.VoiceCore.listen=H.__ezidiOriginalListen;
      delete H.__ezidiOriginalListen;
    });
    console.log("PASS Getippte Fragen und simulierte gemeinsame VoiceCore-Transkripte landen in derselben Wissensantwort.");

    console.log("PASS Sechs Fachbereiche, alphabetisches Gesamtlexikon, vorhandener Wortschatz und lokale Wissensfragen sind aktiv.");

    await root.locator('[data-tab="symbols"]').click();
    const flags = root.locator('[data-view="symbols"] img');
    await flags.first().waitFor({ state:"visible" });
    await page.waitForFunction(() => {
      const images = Array.from(document.querySelectorAll('[data-view="symbols"] img'));
      return images.length === 4 && images.every(img => img.complete && img.naturalWidth > 100 && img.naturalHeight > 60);
    }, null, { timeout:10000 });
    assert.equal(await flags.count(), 4, "One emblem and three flag studies are expected.");
    const imageStates = await flags.evaluateAll(items => items.map(img => ({
      src:img.getAttribute("src"),
      alt:img.getAttribute("alt"),
      loaded:img.complete && img.naturalWidth > 100 && img.naturalHeight > 60
    })));
    assert.ok(imageStates.every(item => item.loaded && item.alt && item.src.startsWith("./HalDo/apps/ezidi/assets/")),
      "All HalDo logo/flag concept SVGs must load locally and have alt text: " + JSON.stringify(imageStates));
    const symbolText = await root.locator('[data-view="symbols"]').innerText();
    assert.ok(symbolText.includes("HALDO-ENTWURF"));
    assert.ok(symbolText.includes("nicht"));
    console.log("PASS HalDo-Emblem und drei Flaggen-Designentwürfe laden lokal und sind als eigene Entwürfe gekennzeichnet.");

    // Unicode chart: exact groups are kept separate.
    await root.locator('[data-tab="script"]').click();
    const scriptView = root.locator('[data-view="script"]');
    await scriptView.waitFor({ state:"visible" });
    const regular = scriptView.locator(".hepm-panel").first().locator(".hepm-letter");
    assert.equal(await regular.count(), 42, "There must be 42 regular Yezidi Unicode letters.");
    assert.equal(await scriptView.locator('[data-copy-char="𐺰"]').count(), 1);
    assert.equal(await scriptView.locator('[data-copy-char="𐺱"]').count(), 1);
    assert.equal(await scriptView.locator('[data-copy-char="𐺫"]').count(), 1);
    assert.equal(await scriptView.locator('[data-copy-char="𐺬"]').count(), 1);
    assert.equal(await scriptView.locator('[data-copy-char="𐺭"]').count(), 1);
    await regular.first().click();
    assert.ok((await scriptView.locator('[data-script-output]').inputValue()).includes("𐺀"),
      "Selecting a regular letter must insert it in the RTL test field.");
    await scriptView.locator('[data-copy-char="𐺰"]').click();
    assert.ok((await scriptView.locator('[data-script-output]').inputValue()).includes("𐺰"),
      "The historical letter must insert into the writing field.");
    const scriptText = await scriptView.innerText();
    assert.ok(scriptText.toLocaleUpperCase().includes("UNICODE 18.0"));
    assert.ok(scriptText.includes("Combining Hamza"));
    console.log("PASS 42 reguläre Zeichen, zwei historische Buchstaben, zwei kombinierende Zeichen und Interpunktion sind getrennt und einfügbar.");

    // Ancient and regional script history is a teaching section, not a keyboard tab.
    await root.locator('[data-tab="timeline"]').click();
    const timeline = root.locator('[data-view="timeline"]');
    const timelineText = await timeline.innerText();
    for (const phrase of ["Uruk","Sumerisch","Akkadisch","Elam","Meder","Phönizische","Altpersische","Şêx Adî","Lalish","1830er","2014","Unicode"]) {
      assert.ok(timelineText.includes(phrase), "Historical timeline is missing " + phrase);
    }
    assert.ok(timelineText.includes("nicht als Vorläufer des Kurdischen"));
    assert.ok(timelineText.includes("kein Beleg"));
    console.log("PASS Historische Zeitleiste umfasst frühe Mesopotamien-Schriften bis Gegenwart und trennt belegte Geschichte von Abstammungsdeutungen.");

    // 72 Milet is clearly labelled as a religious oral tradition and its variants.
    await root.locator('[data-tab="milet"]').click();
    const miletText = await root.locator('[data-view="milet"]').innerText();
    for (const phrase of ["72 Milet","Miletê Tawsî Melekî","Miletê Surê","Miletê Xwedê","religiöse Kosmologie","alle Kurden"]) {
      assert.ok(miletText.includes(phrase), "The Milet section is missing " + phrase);
    }
    assert.ok(miletText.includes("kein archivalischer Beweis"));
    assert.ok(await root.locator('[data-view="milet"] a[href*="doi.org"]').count() === 1);
    console.log("PASS 72-Milet-Erzählung, die drei Milet-Bezeichnungen und die wissenschaftliche Einordnung sind sichtbar.");

    // 72 Ferman, forcible conversions and the 2014 Ferman 74 are not conflated.
    await root.locator('[data-tab="ferman"]').click();
    const fermanText = await root.locator('[data-view="ferman"]').innerText();
    for (const phrase of ["72 Ferman","symbolisch","Zwangskonversionen","Ferman 74","2014","politische"]) {
      assert.ok(fermanText.includes(phrase), "The Ferman section is missing " + phrase);
    }
    assert.ok(await root.locator('[data-view="ferman"] a[href*="niod.nl"]').count() === 1);
    assert.ok(await root.locator('[data-view="ferman"] a[href*="uni-potsdam.de"]').count() === 1);
    console.log("PASS 72 Ferman als kollektive Erinnerung, historisch dokumentierte Verfolgung und Ferman 74 sind getrennt beschrieben.");

    // Source list and cultural area.
    await root.locator('[data-tab="traditions"]').click();
    const traditionText = await root.locator('[data-view="traditions"]').innerText();
    for (const phrase of ["Qewls","Beyts","Tawûsî Melek","Lalish","Mushafā Reş","Nutzungsrechte"]) {
      assert.ok(traditionText.includes(phrase), "Cultural area is missing " + phrase);
    }
    await root.locator('[data-tab="sources"]').click();
    assert.equal(await root.locator('[data-view="sources"] .hepm-source').count(), 11);
    console.log("PASS Qewls/Beyts, Lalish, religiöse Begriffe und elf ausgewiesene Quellen sind vorhanden.");

    // Responsive geometry: the whole app remains readable on narrow phone widths.
    for (const width of [390,360,320]) {
      await page.setViewportSize({ width, height:844 });
      await page.waitForTimeout(100);
      const metrics = await root.evaluate(node => {
        const rect = node.getBoundingClientRect();
        return {
          viewport:document.documentElement.clientWidth,
          appWidth:node.clientWidth,
          scrollWidth:node.scrollWidth,
          outerWidth:Math.round(rect.width),
          documentOverflow:document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      });
      assert.ok(metrics.appWidth > 0, "The app must remain measurable at " + width + "px.");
      assert.ok(metrics.scrollWidth <= metrics.appWidth + 2,
        "Ezidi app must not horizontally clip content at " + width + "px: " + JSON.stringify(metrics));
      assert.equal(metrics.documentOverflow,false,
        "The document must not gain horizontal overflow at " + width + "px: " + JSON.stringify(metrics));
    }
    console.log("PASS 390, 360 und 320 px: Symbol-, Schrift- und Geschichtsbereiche bleiben ohne horizontalen Überlauf.");

    assert.deepEqual(errors, [], "HalDo shell / Ezidi app browser errors: " + errors.join(" | "));
    console.log("PASS Keine uncaught Browser- oder Console-Fehler.");
    console.log("ALL EZIDI PRO MAX CHECKS PASSED");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
