import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const stat=await fs.stat(file);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser;
const errors=[];
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button');
    if(await primary.count()){
      await primary.click({timeout:10000});
      await welcome.waitFor({state:'detached',timeout:10000});
    }
  }
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Anatomy3D&&window.HalDo.HumanAtlasAdapter),null,{timeout:30000});
  pass('Kanonischer Anatomie-Viewer und gepinnter Human-Atlas-Adapter sind in der Haupt-Shell geladen.');
  await dismissWelcome(page);

  await page.evaluate(()=>window.HalDo.Anatomy3D.open('anatomy'));
  const root=page.locator('.hdx-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  const loadButton=root.locator('[data-human-atlas-load]');
  await loadButton.waitFor({state:'visible',timeout:10000});
  assert.equal(await root.locator('[data-human-atlas-part]').inputValue(),'FJ3259');
  await loadButton.click();
  await page.waitForFunction(()=>{
    const root=document.querySelectorAll('.hdx-root');
    const panel=root[root.length-1];
    return panel?.querySelector('[data-human-atlas-status]')?.textContent.includes('Geladen: Left femur (FJ3259)');
  },null,{timeout:120000});
  const loaded=await page.evaluate(()=>window.HalDo.Anatomy3D.getLoadedHumanAtlasPart());
  const {sourceBounds,...loadedContract}=loaded;
  assert.deepEqual(loadedContract,{
    id:'FJ3259',name:'Left femur',system:'skeletal',vertexCount:459,indexCount:2652,
    chunk:12,edition:'male',dataset:'BodyParts3D 4.0',units:'not_declared',
    coordinateFrame:'original_source_manifest_coordinates',transformApplied:false,
    positionAttributeCount:459,normalAttributeCount:459,indexAttributeCount:2652,
    visibleInScene:true
  });
  assert.deepEqual(sourceBounds.map(axis=>axis.map(value=>Number(value.toFixed(5)))),[
    [0.03197,0.44617,-0.05052],[0.15024,0.91235,0.01228]
  ]);
  pass('Ein echter BodyParts3D-GLB-Datensatz lädt das linke Femur als sichtbares Three.js-Mesh.');

  await root.locator('[data-model-reset]').click();
  const afterReset=await page.evaluate(()=>window.HalDo.Anatomy3D.getLoadedHumanAtlasPart());
  assert.equal(afterReset.transformApplied,false,'Camera reset must not recenter or scale the source mesh.');
  pass('Kamera-Reset bewegt nur Kamera/Controls und verändert keine Mesh-Koordinaten oder Mesh-Transforms.');

  await root.locator('[data-human-atlas-part]').selectOption('INVALID');
  await loadButton.click();
  await root.getByText(/Human-Atlas-Struktur konnte nicht geladen werden:.*existiert nicht/).waitFor({timeout:30000});
  pass('Eine unbekannte Struktur-ID wird sichtbar als Fehler gemeldet und nicht als erfolgreiche Geometrie ausgegeben.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Human-Atlas-Viewer.');
  console.log('HalDo Human Atlas single-structure browser test: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
