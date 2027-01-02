import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/','http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser,tempDir;
const errors=[],checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DeveloperWorkbench&&window.HalDo.DeveloperWorkbench.version==='1.1.0'&&window.HalDo.Registry&&window.HalDo.Master),null,{timeout:30000});
  pass('Developer Workbench Modul lädt in der echten HalDo-Haupt-Shell.');

  const registry=await page.evaluate(()=>{
    const ids=(window.HalDo.Registry.featured||[]).map(entry=>entry&&entry.id).filter(Boolean);
    const z=window.HalDo.Master.getCategoryApps('Z')||[];
    return {
      devtoolsCount:ids.filter(id=>id==='devtools').length,
      getterDevtoolsCount:(window.HalDo.Registry.getFeatured()||[]).filter(entry=>entry&&entry.id==='devtools').length,
      apiTesterCount:ids.filter(id=>id==='api-tester').length,
      duplicateIds:ids.length-new Set(ids).size,
      zIds:z.filter(entry=>entry&&entry.id).map(entry=>entry.id),
      legacyAlias:window.HalDo.DevTools===window.HalDo.DeveloperWorkbench
    };
  });
  assert.equal(registry.devtoolsCount,1);
  assert.equal(registry.getterDevtoolsCount,1,'Registry.getFeatured() must include dynamically registered developer apps.');
  assert.equal(registry.apiTesterCount,0);
  assert.equal(registry.duplicateIds,0);
  assert.deepEqual(registry.zIds,['devtools']);
  assert.equal(registry.legacyAlias,true);
  pass('Eine sichtbare App-ID devtools; kein separater API-Tester und keine doppelte Registry- oder Z-Kategorie-Zuordnung.');

  const categoryRouting=await page.evaluate(()=>({
    s:(window.HalDo.Master.getCategoryApps('S')||[]).map(entry=>entry.id),
    z:(window.HalDo.Master.getCategoryApps('Z')||[]).map(entry=>entry.id)
  }));
  assert.ok(!categoryRouting.s.includes('terminal'),'The live S category must not list Terminal as a standalone app.');
  assert.deepEqual(categoryRouting.z,['devtools'],'The live Z category must resolve to one canonical Developer Workbench ID.');
  pass('Live Master category routing maps Z to devtools and has no separate Terminal entry under S.');

  const welcomeButton=page.locator('#haldo-v161-welcome .h161-button');
  await welcomeButton.waitFor({state:'visible',timeout:10000});
  await welcomeButton.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:6000});

  await page.evaluate(()=>{
    const app=window.HalDo.Registry.getFeatured().find(entry=>entry&&entry.id==='devtools');
    if(!app)throw new Error('Canonical devtools Registry entry is missing.');
    window.HalDo.Launch(app);
  });
  const root=page.locator('.haldo-developer-workbench-root');
  await root.waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
    'Launching an app after OS startup must open its workspace directly, without stacking another full-screen welcome.');
  await page.getByText('Katalog strukturell geprüft',{exact:true}).waitFor({timeout:15000});
  assert.equal(await root.locator('[data-wb-tab]').count(),7);

  const activityHead='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  let failActivityPulls=false,activityApiCalls=0,activityAuthorizationSeen=false;
  await page.route('https://api.github.com/repos/haldoaios-Official/HalDo/**',async route=>{
    const request=route.request();
    if(request.method()!=='GET')return route.fulfill({status:405,contentType:'application/json',body:'{}'});
    activityApiCalls++;
    if(request.headers().authorization)activityAuthorizationSeen=true;
    const url=new URL(request.url());
    if(url.pathname.endsWith('/pulls')){
      if(failActivityPulls)return route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({message:'API rate limit fixture'})});
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([
        {number:433,title:'cleanup: unify app shell and canonical A-Z app identities',html_url:'https://github.com/haldoaios-Official/HalDo/pull/433',state:'open',draft:true,updated_at:'2027-01-02T00:00:00Z',head:{ref:'fix/consolidate-stats-workout-aliases-20270101',sha:activityHead},base:{ref:'main'}},
        {number:432,title:'<img src=x onerror=alert(1)> unsafe title fixture',html_url:'https://github.com/haldoaios-Official/HalDo/pull/432',state:'open',draft:false,updated_at:'2027-01-01T22:00:00Z',head:{ref:'fixture/unsafe-title',sha:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'},base:{ref:'main'}}
      ])});
    }
    if(url.pathname.endsWith('/actions/runs'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({workflow_runs:[
      {id:100,name:'Stable PR Gate',event:'pull_request',head_sha:activityHead,status:'completed',conclusion:'success',html_url:'https://github.com/haldoaios-Official/HalDo/actions/runs/100'},
      {id:101,name:'App Inventory Audit',event:'pull_request',head_sha:activityHead,status:'in_progress',conclusion:null,html_url:'https://github.com/haldoaios-Official/HalDo/actions/runs/101'}
    ]})});
    if(url.pathname.endsWith('/commits'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([
      {sha:'cccccccccccccccccccccccccccccccccccccccc',html_url:'https://github.com/haldoaios-Official/HalDo/commit/cccccccccccccccccccccccccccccccccccccccc',commit:{message:'ci: latest main snapshot fixture\n\nDetails',author:{date:'2027-01-02T00:00:00Z'}}}
    ])});
    return route.fulfill({status:404,contentType:'application/json',body:'{}'});
  });
  await root.locator('[data-wb-tab="activity"]').click();
  await root.locator('[data-wb-activity-prs]').getByText(/cleanup: unify app shell/).waitFor({timeout:10000});
  await root.locator('[data-wb-activity-commits]').getByText(/latest main snapshot fixture/).waitFor({timeout:10000});
  const activityText=await root.locator('[data-wb-activity-prs]').innerText();
  assert.ok(activityText.includes('Draft'));
  assert.ok(activityText.includes('CI-Ausschnitt: 1 erfolgreich · 1 offen · 0 fehlgeschlagen'));
  assert.ok(activityText.includes('Stable PR Gate · Erfolgreich'));
  assert.ok(activityText.includes('App Inventory Audit · Läuft'));
  assert.equal(await root.locator('[data-wb-activity-prs] a[href*="/actions/runs/100"]').count(),1);
  assert.equal(await root.locator('[data-wb-activity-prs] a[href*="/actions/runs/101"]').count(),1);
  assert.ok(activityText.includes('<img src=x onerror=alert(1)> unsafe title fixture'));
  assert.equal(await root.locator('[data-wb-activity-prs] img').count(),0,'Untrusted GitHub text must never become HTML.');
  assert.equal(activityApiCalls,3,'The activity panel must make exactly three read-only repository requests.');
  assert.equal(activityAuthorizationSeen,false,'The browser activity panel must not send an authorization token.');
  pass('Arbeitsprotokoll zeigt offene PRs, branchbezogene Actions-Läufe und aktuelle Main-Commits read-only.');
  pass('GitHub-Titel werden als Text gerendert; der Aktivitätsabruf verwendet kein Token und keine Schreibmethode.');
  failActivityPulls=true;
  await root.locator('[data-wb-action="refresh-activity"]').click();
  await page.waitForFunction(()=>{
    const status=document.querySelector('[data-wb-activity-status]');
    const button=document.querySelector('[data-wb-action="refresh-activity"]');
    return !!status&&status.textContent.includes('HTTP 429')&&!!button&&!button.disabled;
  },null,{timeout:10000});
  assert.ok((await root.locator('[data-wb-activity-prs]').innerText()).includes('cleanup: unify app shell'),
    'A failed refresh must keep the last valid repository snapshot visible.');
  pass('API-Fehler werden sichtbar gemacht und überschreiben keinen zuvor gültigen Aktivitätsstand.');
  failActivityPulls=false;
  await root.locator('[data-wb-action="refresh-activity"]').click();
  await page.waitForFunction(()=>{
    const status=document.querySelector('[data-wb-activity-status]');
    const button=document.querySelector('[data-wb-action="refresh-activity"]');
    return !!status&&!status.textContent.includes('HTTP 429')&&!!button&&!button.disabled;
  },null,{timeout:10000});
  pass('Arbeitsprotokoll kann nach einem API-Fehler erneut erfolgreich aktualisiert werden.');
  pass('Workbench öffnet über den Haupt-Launcher und liest den Projektkatalog.');

  const filesTabState=await page.evaluate(()=>{
    const root=document.querySelector('.haldo-developer-workbench-root');
    const tabs=root?Array.from(root.querySelectorAll('[data-wb-tab]')):[];
    const tab=tabs.find(button=>button.getAttribute('data-wb-tab')==='files');
    if(!root||!tab) return {rootFound:!!root,tabs:tabs.map(button=>button.getAttribute('data-wb-tab')),clicked:false};
    tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
    return {
      rootFound:true,
      tabs:tabs.map(button=>button.getAttribute('data-wb-tab')),
      selected:tab.getAttribute('aria-selected'),
      clicked:true
    };
  });
  assert.equal(filesTabState.rootFound,true,'Workbench root must remain mounted after the project catalog has loaded.');
  assert.equal(filesTabState.clicked,true,'Project Files tab must exist and receive the delegated click event.');
  await page.locator('.haldo-developer-workbench-root [data-wb-file-query]').waitFor({state:'visible',timeout:10000});
  await page.locator('.haldo-developer-workbench-root [data-wb-file-query]').fill('HalDo/apps/developer-workbench/haldo-developer-workbench.js');
  assert.equal(await root.locator('[data-wb-file-list] .hdw-file').count(),1);
  assert.ok((await root.locator('[data-wb-file-list]').innerText()).includes('HalDo/apps/developer-workbench/haldo-developer-workbench.js'));
  pass('Projektdatei-Inventur unterstützt Suche und zeigt katalogisierte Pfade.');

  await root.locator('[data-wb-tab="tools"]').click();
  for(const id of ['code','terminal','api','debugger','system','dependencies','update','recovery']){
    assert.equal(await root.locator('[data-wb-tool="'+id+'"]').count(),1);
  }
  pass('Vorhandene Code-, Terminal-, API-, Debug-, System-, Abhängigkeits-, Update- und Recovery-Werkzeuge sind einmalig eingebunden.');

  const registryCountBeforeDependencyTool=await page.evaluate(()=>window.HalDo.Registry.featured.length);
  await root.locator('[data-wb-tool="dependencies"]').click();
  const dependencyRoot=page.locator('.haldo-dependency-monitor-root').last();
  await dependencyRoot.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>{
    const node=document.querySelector('.haldo-dependency-monitor-root [data-hdm-status]');
    return !!node&&node.textContent.includes('Prüfung abgeschlossen:');
  },null,{timeout:30000});
  const dependencySummary=await dependencyRoot.locator('[data-hdm-stats]').innerText();
  assert.ok(dependencySummary.includes('Lokale Skripte'));
  assert.ok(dependencySummary.includes('Registry-Apps'));
  assert.ok(dependencySummary.includes('Externe Skripte (nicht abgefragt)'));
  const dispatcherDiagnostics=await page.evaluate(async()=>{
    const H=window.HalDo;
    const report=await H.AppDependencyMonitor.scan({checkLocalResources:false});
    const byId=id=>report.appDependencies.find(item=>item.id===id)||null;
    return {
      videoCallModule:H.SystemV157.moduleFor('videocall'),
      videoCallCanLaunch:H.SystemV157.canLaunch('videocall'),
      videoCallStatus:byId('videocall')?.status||null,
      anatomyCanLaunch:H.SystemV157.canLaunch('anatomy'),
      anatomyStatus:byId('anatomy')?.status||null,
      launchableButUnresolved:report.appDependencies.filter(item=>H.SystemV157.canLaunch(item.id)&&item.status!=='resolved').map(item=>item.id)
    };
  });
  assert.deepEqual(dispatcherDiagnostics,{
    videoCallModule:'VideoCalls',
    videoCallCanLaunch:true,
    videoCallStatus:'resolved',
    anatomyCanLaunch:true,
    anatomyStatus:'resolved',
    launchableButUnresolved:[]
  },'Dependency diagnostics must use the live dispatcher, including Video Calls and special Anatomy handlers.');
  const registryCountAfterDependencyTool=await page.evaluate(()=>window.HalDo.Registry.featured.length);
  assert.equal(registryCountAfterDependencyTool,registryCountBeforeDependencyTool,
    'The dependency monitor must remain a Workbench subtool and must not add a second AppStore tile.');
  const dependencyWindowId=await dependencyRoot.evaluate(node=>node.closest('.win-pro,.window')?.id||'');
  assert.ok(dependencyWindowId,'Dependency monitor must run inside the shared HalDo window manager.');
  await page.evaluate(id=>window.HalDo.Win.close(id),dependencyWindowId);
  pass('Abhängigkeitsprüfung läuft als schreibgeschütztes Workbench-Unterwerkzeug, prüft Registry/Skriptpfade und erzeugt keine zusätzliche App-ID.');

  await root.locator('[data-wb-tab="masterplan"]').click();
  await page.waitForFunction(()=>{
    const doc=document.querySelector('[data-wb-masterplan-doc]');
    const status=document.querySelector('[data-wb-masterplan-status]');
    return !!doc && doc.textContent.includes('100 eindeutige Apps') &&
      !!status && status.textContent.includes('Live-Registry und A–Z-Katalog stimmen überein');
  },null,{timeout:20000});
  const liveMasterplanStats=await root.locator('[data-wb-masterplan-stats]').evaluate(node=>{
    const value=name=>node.querySelector('[data-wb-masterplan-stat="'+name+'"]')?.textContent.trim()||null;
    return {
      registry:value('registry'),mapped:value('mapped'),unresolved:value('unresolved'),
      unnamed:value('unnamed'),capacity:value('capacity')
    };
  });
  assert.deepEqual(liveMasterplanStats,{
    registry:'100',mapped:'134',unresolved:'34',unnamed:'241',capacity:'375'
  },'Masterplan cards must be derived from the current runtime registry and canonical A-Z catalog, not stale hard-coded counts.');
  const auditMasterplan=await root.locator('[data-wb-masterplan-doc]').innerText();
  assert.ok(auditMasterplan.includes('Welcome wird zu häufig und zu groß angezeigt'));
  assert.ok(auditMasterplan.includes('Persönliche Bilder sind vorhanden'));
  assert.ok(auditMasterplan.includes('HalDo Entwickler Pro Max'));
  pass('Gesamtprüfung und Masterplan werden innerhalb der kanonischen Entwickler-App aus dem versionierten Repository-Dokument geladen.');

  await root.locator('[data-wb-tab="backup"]').click();
  const notes='Workbench test note – safe local backup';
  await root.locator('#hdw-notes').fill(notes);
  await root.locator('[data-wb-action="save"]').click();
  assert.ok((await root.locator('[data-wb-backup-status]').innerText()).includes('lokal gespeichert'));
  const [download]=await Promise.all([
    page.waitForEvent('download'),
    root.locator('[data-wb-action="export"]').click()
  ]);
  assert.equal(download.suggestedFilename(),'haldo-developer-workbench-backup.json');
  const backupPath=await download.path();
  const backup=JSON.parse(await fs.readFile(backupPath,'utf8'));
  assert.equal(backup.schemaVersion,1);
  assert.equal(backup.product,'HalDo Developer Workbench');
  assert.equal(backup.notes,notes);
  pass('Lokale Notizen können gespeichert und als versionierte JSON-Sicherung exportiert werden.');

  await root.locator('#hdw-notes').fill('changed after export');
  await root.locator('[data-wb-import]').setInputFiles(backupPath);
  await page.waitForFunction(()=>{
    const status=document.querySelector('[data-wb-backup-status]');
    return status&&status.textContent.includes('wiederhergestellt');
  });
  assert.equal(await root.locator('#hdw-notes').inputValue(),notes);
  pass('Gültige JSON-Sicherung wird schema-geprüft importiert und stellt ausschließlich Notizen wieder her.');

  tempDir=await fs.mkdtemp(path.join(os.tmpdir(),'haldo-workbench-test-'));
  const invalidPath=path.join(tempDir,'invalid.json');
  await fs.writeFile(invalidPath,JSON.stringify({
    schemaVersion:999,product:'HalDo Developer Workbench',
    createdAt:new Date().toISOString(),notes:'must not replace notes'
  }));
  await root.locator('[data-wb-import]').setInputFiles(invalidPath);
  await page.waitForFunction(()=>{
    const status=document.querySelector('[data-wb-backup-status]');
    return status&&status.textContent.includes('Import abgelehnt');
  });
  assert.equal(await root.locator('#hdw-notes').inputValue(),notes);
  pass('Ungültige Sicherungen werden abgelehnt und überschreiben keine gültigen Notizen.');

  await root.locator('[data-wb-tab="security"]').click();
  const security=await root.locator('[data-wb-content]').innerText();
  assert.ok(security.includes('Kein direktes GitHub-Schreiben'));
  assert.ok(security.includes('Keine automatische Löschung'));
  pass('Sicherheitsseite dokumentiert fehlende GitHub-Schreibrechte und verhindert automatische Quellcode-Löschung.');

  await page.setViewportSize({width:390,height:844});
  await root.locator('[data-wb-tab="overview"]').click();
  const responsive=await root.evaluate(element=>({width:element.clientWidth,scrollWidth:element.scrollWidth}));
  assert.ok(responsive.scrollWidth<=responsive.width+2,'Horizontaler Überlauf bei 390px: '+JSON.stringify(responsive));
  await root.locator('[data-wb-tab="activity"]').click();
  const activityResponsive=await root.evaluate(element=>({width:element.clientWidth,scrollWidth:element.scrollWidth}));
  assert.ok(activityResponsive.scrollWidth<=activityResponsive.width+2,'Arbeitsprotokoll läuft bei 390px horizontal über: '+JSON.stringify(activityResponsive));
  await root.locator('[data-wb-tab="overview"]').click();
  pass('Workbench bleibt bei 390px responsiv ohne horizontales Überlaufen.');

  await root.locator('[data-wb-tab="tools"]').click();
  const framesBefore=await page.locator('iframe').count();
  await root.locator('[data-wb-tool="code"]').click();
  await page.locator('#ce-code').waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>{
    const run=document.querySelector('#ce-run');
    return !!run && run.disabled===false;
  },null,{timeout:10000});
  await page.locator('#ce-run').click();
  await page.waitForFunction(count=>document.querySelectorAll('iframe').length>count,framesBefore,{timeout:10000});
  await page.waitForFunction(()=>{
    const output=document.querySelector('#ce-out')?.textContent||'';
    return output.includes('Hallo HalDo!') && output.includes('2+3 = 5');
  },null,{timeout:10000});
  pass('Workbench öffnet den Code-Editor; der Beispielcode läuft im isolierten Sandbox-Frame.');

  const invalidCatalogPage=await context.newPage();
  invalidCatalogPage.on('pageerror',error=>errors.push(error.message));
  await invalidCatalogPage.route('**/haldo-az-product-catalog.json',async route=>{
    const catalog=JSON.parse(await fs.readFile(path.join(ROOT,'haldo-az-product-catalog.json'),'utf8'));
    const categoryA=catalog.categories.find(item=>item.code==='A');
    const categoryD=catalog.categories.find(item=>item.code==='D');
    const registeredId=categoryA.registeredApps[0].id;
    categoryD.unresolvedPlannedApps[0]=Object.assign({},categoryD.unresolvedPlannedApps[0],{id:registeredId});
    categoryD.unresolvedPlannedApps[1]=Object.assign({},categoryD.unresolvedPlannedApps[1],{id:'workbench-unmapped-plan-fixture'});
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(catalog)});
  });
  await invalidCatalogPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await invalidCatalogPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DeveloperWorkbench),null,{timeout:30000});
  const invalidWelcome=invalidCatalogPage.locator('#haldo-v161-welcome');
  if(await invalidWelcome.count()){
    await invalidWelcome.locator('.h161-button').waitFor({state:'visible',timeout:10000});
    await invalidWelcome.locator('.h161-button').click();
    await invalidWelcome.waitFor({state:'detached',timeout:10000});
  }
  await invalidCatalogPage.evaluate(()=>window.HalDo.DeveloperWorkbench.open());
  const invalidRoot=invalidCatalogPage.locator('.haldo-developer-workbench-root').last();
  await invalidRoot.waitFor({state:'visible',timeout:10000});
  await invalidRoot.locator('[data-wb-tab="masterplan"]').click();
  await invalidCatalogPage.waitForFunction(()=>{
    const status=document.querySelector('.haldo-developer-workbench-root [data-wb-masterplan-status]');
    const mapped=document.querySelector('.haldo-developer-workbench-root [data-wb-masterplan-stat="mapped"]');
    return !!status&&status.textContent.includes('A–Z-Katalogprüfung meldet Befunde')&&
      !!mapped&&mapped.textContent.trim()==='—';
  },null,{timeout:15000});
  assert.equal(await invalidRoot.locator('[data-wb-masterplan-status]').innerText(),
    'A–Z-Katalogprüfung meldet Befunde. Die Zähler werden nicht als freigegeben angezeigt.',
    'An overlapping registered/planned ID and an unmapped plan ID must fail closed even when aggregate counts still match.');
  await invalidCatalogPage.close();
  pass('Masterplan-Audit erkennt überlappende Registry-/Plan-IDs und nicht zugeordnete Plan-IDs und zeigt dafür keine freigegebenen A–Z-Zähler.');

  assert.deepEqual(errors,[],'Uncaught browser errors: '+errors.join('; '));
  pass('Keine ungefangenen Browserfehler.');
  console.log('HalDo Developer Workbench browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  if(tempDir)await fs.rm(tempDir,{recursive:true,force:true});
  await new Promise(resolve=>server.close(resolve));
}
