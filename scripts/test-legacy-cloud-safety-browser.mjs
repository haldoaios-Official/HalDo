import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { createReadStream } from "node:fs";
import { chromium } from "playwright";

const ROOT = process.cwd();
const PAGES = ["ai.html","holo.html","human.html","robot.html","cyborg.html","avatar-test.html","bild-studio.html"];
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname);
    if (!PAGES.includes(pathname.slice(1))) return res.writeHead(404).end();
    const file = path.resolve(ROOT, "." + pathname);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

const photo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/YQAAAABJRU5ErkJggg==";
let browser;
try {
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const port = server.address().port;
  browser = await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader"]});

  for (const filename of PAGES) {
    const page = await browser.newPage({viewport:{width:1280,height:900}});
    const pageErrors = [];
    const cloudRequests = [];
    page.on("pageerror",error => pageErrors.push(error.message));
    page.on("request",request => {
      if (/jsonbin\.io/i.test(request.url())) cloudRequests.push(request.url());
    });
    await page.addInitScript(({photo,filename}) => {
      if (filename === "avatar-test.html") {
    }
    if (filename === "bild-studio.html") {
        localStorage.setItem("haldo_v9_bin","obsolete-v9-pointer");
      } else if (filename === "avatar-test.html") {
        localStorage.setItem("haldo_bin_id","obsolete-avatar-pointer");
        localStorage.setItem("haldo_photo_v6",JSON.stringify({
          avatarMode:"human",
          groqKey:"LEGACY_GROQ_SECRET_TEST",
          chatHistory:[{role:"user",text:"Lokaler Legacy-Chat bleibt erhalten"}],
          photoData:photo,
          breathOn:true
        }));
      } else {
        localStorage.setItem("haldo_v9_bin","obsolete-v9-pointer");
        localStorage.setItem("haldo_v9_state",JSON.stringify({
          groqKey:"LEGACY_GROQ_SECRET_TEST",
          chatHistory:[{role:"user",text:"Lokaler Legacy-Chat bleibt erhalten"}],
          photoData:photo,
          breathOn:true,
          talkingOn:true
        }));
        localStorage.setItem("haldo_photo_v6",JSON.stringify({photoData:photo}));
      }
    },{photo,filename});

    await page.goto("http://127.0.0.1:"+port+"/"+filename,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => {
      const label=document.querySelector("#cloudText");
      return label && label.textContent.includes("Lokal · Sync aus");
    },null,{timeout:10000});

    if (filename === "avatar-test.html") {
      const syncButton=page.locator("#cloudSyncBtn");
      assert.equal(await syncButton.isDisabled(),true,"Avatar Test must not offer a working cloud-sync action.");
      assert.equal((await syncButton.innerText()).trim(),"Cloud-Sync deaktiviert",
        "Avatar Test must disclose that cloud synchronization is disabled.");
    }

    if (filename === "bild-studio.html") {
      assert.equal(await page.evaluate(()=>localStorage.getItem("haldo_v9_bin")),null,
        "Bild Studio must remove the stale remote-bin pointer.");
      const dbReady=await page.evaluate(()=>new Promise((resolve,reject)=>{
        const request=indexedDB.open("haldo_gallery",1);
        request.onsuccess=()=>{
          const db=request.result;
          const ok=db.objectStoreNames.contains("images");
          db.close();
          resolve(ok);
        };
        request.onerror=()=>reject(request.error);
      }));
      assert.equal(dbReady,true,"Bild Studio's local IndexedDB image store must remain available.");
      const fixture={id:812345,name:"Local gallery fixture",data:photo,ts:1700000000000};
      await page.evaluate(async item=>{
        const db=await new Promise((resolve,reject)=>{
          const request=indexedDB.open("haldo_gallery",1);
          request.onsuccess=()=>resolve(request.result);
          request.onerror=()=>reject(request.error);
        });
        await new Promise((resolve,reject)=>{
          const tx=db.transaction("images","readwrite");
          tx.objectStore("images").put(item);
          tx.oncomplete=resolve;
          tx.onerror=()=>reject(tx.error);
          tx.onabort=()=>reject(tx.error||new Error("IndexedDB write aborted"));
        });
        db.close();
      },fixture);
      await page.reload({waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>document.querySelector("#cloudText")?.textContent.includes("Lokal · Sync aus"),null,{timeout:10000});
      const galleryRecord=await page.evaluate(()=>new Promise((resolve,reject)=>{
        const request=indexedDB.open("haldo_gallery",1);
        request.onsuccess=()=>{
          const db=request.result;
          const tx=db.transaction("images","readonly");
          const get=tx.objectStore("images").get(812345);
          get.onsuccess=()=>{resolve(get.result||null);db.close();};
          get.onerror=()=>{reject(get.error);db.close();};
        };
        request.onerror=()=>reject(request.error);
      }));
      assert.equal(galleryRecord?.data,photo,"Local gallery photo records must survive the cloud-security change.");
    } else if (filename === "avatar-test.html") {
      assert.equal(await page.evaluate(()=>localStorage.getItem("haldo_bin_id")),null,
        "Avatar Test must remove the stale remote-bin pointer.");
      const state=await page.evaluate(()=>JSON.parse(localStorage.getItem("haldo_photo_v6")||"{}"));
      assert.equal(state.chatHistory?.[0]?.text,"Lokaler Legacy-Chat bleibt erhalten",
        "Avatar Test must preserve its local chat history.");
      assert.equal(state.photoData,photo,"Avatar Test must preserve the local photo/avatar image.");
      assert.equal(Object.prototype.hasOwnProperty.call(state,"groqKey"),false,
        "Avatar Test must remove legacy Groq credentials from persisted state.");
    } else {
      assert.equal(await page.evaluate(()=>localStorage.getItem("haldo_v9_bin")),null,
        filename+": the stale JSONBin pointer must be removed.");
      const state=await page.evaluate(()=>JSON.parse(localStorage.getItem("haldo_v9_state")||"{}"));
      assert.equal(state.chatHistory?.[0]?.text,"Lokaler Legacy-Chat bleibt erhalten",
        filename+": local chat history must survive.");
      // The v9 page schema does not store photos in haldo_v9_state.
      // Its independent haldo_photo_v6 record is checked below and must remain untouched.
      assert.equal(Object.prototype.hasOwnProperty.call(state,"groqKey"),false,
        filename+": the legacy Groq key must be removed from persisted state.");
      assert.equal(state.talkingOn,true,
        filename+": existing avatar preferences must survive.");
      const legacyPhoto=await page.evaluate(()=>JSON.parse(localStorage.getItem("haldo_photo_v6")||"{}"));
      assert.equal(legacyPhoto.photoData,photo,
        filename+": legacy local photo storage must remain untouched.");
    }
    assert.deepEqual(cloudRequests,[],filename+": no JSONBin network request may be issued.");
    assert.deepEqual(pageErrors,[],filename+": uncaught browser errors: "+pageErrors.join(" | "));
    console.log("PASS "+filename+": local-only startup, data retention, no remote sync, no uncaught errors.");
    await page.close();
  }
  console.log("HalDo legacy avatar/AI cloud safety Chromium: 7/7 pages passed.");
} finally {
  if (browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
