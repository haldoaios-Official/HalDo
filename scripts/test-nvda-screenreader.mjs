import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

if(process.platform!=='win32')throw new Error('The NVDA speech-session test must run on Windows.');
const ROOT=process.cwd();
const reader=path.join(ROOT,'scripts','read-nvda-speech-viewer.ps1');
const readerSource=await fs.readFile(reader,'utf8');
const output=path.join(ROOT,'artifacts','nvda-screenreader-speech.log');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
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

let browser,serverStarted=false;
const errors=[];
const checks=[];
let speechAnnouncements=0;
function pass(message){checks.push(message);console.log('PASS '+message);}
assert.ok(readerSource.includes('SendMessageTimeoutW'),
  'Speech Viewer cross-process reads must use the bounded SendMessageTimeout API.');
assert.ok(readerSource.includes('SMTO_ABORTIFHUNG'),
  'Speech Viewer cross-process reads must fail fast when the window is hung.');
assert.match(readerSource,/WindowMessageTimeoutMs\s*=\s*1500/,
  'Every native Speech Viewer window message must have a 1.5-second upper bound.');
assert.ok(!/\bSendMessage\s*\(/.test(readerSource),
  'Unbounded synchronous SendMessage calls are forbidden in the Speech Viewer reader.');
pass('NVDA Speech Viewer native window messages are bounded to 1500 ms and abort if the target window is hung.');
function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function activateWithKeyboard(locator,description){
  await locator.focus({timeout:10000});
  const metadata=await locator.evaluate(element=>({
    tagName:element.tagName,
    type:String(element.getAttribute('type')||'').toLowerCase(),
    disabled:!!element.disabled
  }));
  if(metadata.disabled)throw new Error((description||'Control')+' is disabled and cannot be activated.');
  const key=metadata.tagName==='INPUT'&&['checkbox','radio'].includes(metadata.type)?'Space':'Enter';
  await locator.press(key,{timeout:10000});
}
let lastSpeechViewerReadError='';
let lastSpeechViewerSnapshot='';
function readSpeechViewer(){
  try{
    const snapshot=execFileSync('powershell.exe',['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',reader],{
      encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:4*1024*1024
    }).replace(/\r/g,'');
    lastSpeechViewerReadError='';
    return snapshot;
  }catch(error){
    const detail=(error.stderr||error.message||String(error)).toString();
    if(error.code==='ETIMEDOUT'){
      // UI Automation can occasionally stall while a hosted Windows desktop
      // provider is waking up. Treat one slow snapshot as transient and let
      // waitForSpeechViewer retry within its existing 30-second deadline.
      lastSpeechViewerReadError=detail.slice(0,1200);
      return '';
    }
    throw new Error('Cannot read Windows UI Automation data: '+detail);
  }
}
function normalize(value){return String(value||'').replace(/\s+/g,' ').trim().toLocaleLowerCase('de-DE');}
function speechViewerContent(snapshot){
  const text=String(snapshot||'');
  const marker='__SPEECH_TEXT__';
  const diagnosticsMarker='__READER_DIAGNOSTICS__';
  if(!text.includes('__WINDOW_FOUND__')||!text.includes(marker))return '';
  const start=text.indexOf(marker)+marker.length;
  const end=text.indexOf(diagnosticsMarker,start);
  return text.slice(start,end<0?undefined:end).trim();
}
function speechViewerDiagnostics(snapshot){
  const text=String(snapshot||'');
  const marker='__READER_DIAGNOSTICS__';
  const index=text.indexOf(marker);
  return index<0?'No reader diagnostics were returned.':text.slice(index+marker.length).trim();
}
async function expectSpeechViewerAnnouncement(expected,beforeViewer,description){
  const before=normalize(speechViewerContent(beforeViewer));
  const wanted=normalize(expected);
  // Hosted Windows desktops occasionally stall while PowerShell reads the NVDA
  // RichEdit transcript. Allow transient reader recovery without weakening the
  // requirement that the new announcement appears in the actual Speech Viewer.
  const deadline=Date.now()+60000;
  let latest='';
  let current='';
  let delta='';
  while(Date.now()<deadline){
    latest=readSpeechViewer();
    if(latest.includes('__WINDOW_FOUND__')){
      current=speechViewerContent(latest);
      const normalized=normalize(current);
      if(normalized.startsWith(before)){
        delta=normalized.slice(before.length);
      }else{
        const anchor=before.slice(-Math.min(300,before.length));
        const anchorIndex=anchor?normalized.lastIndexOf(anchor):-1;
        delta=anchorIndex>=0?normalized.slice(anchorIndex+anchor.length):normalized.slice(-2000);
      }
      if(delta.includes(wanted)){
        lastSpeechViewerSnapshot=latest;
        return current.split(/\r?\n/).slice(-6).join(' ').replace(/\s+/g,' ').trim().slice(-1200);
      }
    }
    await delay(500);
  }
  throw new Error('NVDA Speech Viewer did not show the newly emitted announcement "'+expected+'" for '+description+
    '. Latest Speech Viewer text: '+current.slice(-1200)+
    '. Reader diagnostics: '+speechViewerDiagnostics(latest).slice(-3000)+
    (lastSpeechViewerReadError?' Last transient PowerShell reader timeout: '+lastSpeechViewerReadError.slice(0,1200):''));
}
async function readNvdaLog(){
  if(!process.env.NVDA_LOG_PATH)throw new Error('NVDA_LOG_PATH is missing; the native screenreader log cannot be read.');
  return await fs.readFile(process.env.NVDA_LOG_PATH,'utf8');
}
function speechUtterances(logText){
  return String(logText||'').split(/(?=IO - speech\.speech\.speak)/g).filter(block=>block.includes('Speaking ['));
}
async function waitForSpeechViewer(){
  const deadline=Date.now()+30000;
  let latest='';
  let timedOutReads=0;
  while(Date.now()<deadline){
    latest=readSpeechViewer();
    if(latest.includes('__WINDOW_FOUND__')){
      if(timedOutReads)console.warn('NVDA UI Automation recovered after '+timedOutReads+' transient timeout(s).');
      return latest;
    }
    if(lastSpeechViewerReadError)timedOutReads++;
    await delay(500);
  }
  throw new Error('NVDA Speech Viewer window did not appear within 30 seconds. UI Automation diagnostics: '+
    latest+(lastSpeechViewerReadError?' Last transient UIA error: '+lastSpeechViewerReadError:''));
}
async function expectNvdaAnnouncement(locator,expected,description){
  const before=await readNvdaLog();
  const beforeViewer=lastSpeechViewerSnapshot;
  const tagName=await locator.evaluate(element=>element.tagName);
  const isFormControl=['INPUT','SELECT','TEXTAREA'].includes(tagName);
  // Keep interaction keyboard-only after NVDA starts. Its Speech Viewer is
  // always-on-top and pauses transcript updates when the mouse rests on RichEdit.
  if(isFormControl)await locator.focus({timeout:10000});
  else await activateWithKeyboard(locator,description);
  const deadline=Date.now()+12000;
  let latest='';
  let delta='';
  let utterances='';
  while(Date.now()<deadline){
    latest=await readNvdaLog();
    delta=latest.startsWith(before)?latest.slice(before.length):latest;
    utterances=speechUtterances(delta).join('\n');
    if(normalize(utterances).includes(normalize(expected))){
      const viewerEvidence=await expectSpeechViewerAnnouncement(expected,beforeViewer,description);
      const matching=utterances.split(/\r?\n/).filter(line=>normalize(line).includes(normalize(expected)));
      const evidence=matching.join(' ').slice(-1200);
      speechAnnouncements++;
      await fs.appendFile(output,[
        description,
        'Speech engine: '+evidence,
        'Speech Viewer text: '+viewerEvidence,
        ''
      ].join(String.fromCharCode(10))+String.fromCharCode(10),'utf8');
      pass('NVDA-Sprachmodul hat das Feld '+description+' mit dem zugänglichen Namen "'+expected+'" ausgegeben; die Ansage wurde im sichtbaren Speech Viewer bestätigt.');
      console.log('NVDA '+description+': '+evidence);
      if(process.env.HALDO_REAL_DEVICE_AUDIO==='1')await delay(2500);
      return;
    }
    await delay(300);
  }
  throw new Error('NVDA speech engine did not emit "'+expected+'" for '+description+'. New speech utterances: '+utterances);
}
async function expectNvdaLiveRegionAnnouncement(triggerLocator,regionLocator,expected,description){
  assert.equal(await regionLocator.getAttribute('role'),'status',
    description+': the dynamic message must be exposed as a status role.');
  assert.equal(await regionLocator.getAttribute('aria-live'),'polite',
    description+': the dynamic message must use a polite live region.');
  const previousStatus=String(await regionLocator.textContent()||'');
  const before=await readNvdaLog();
  const beforeViewer=lastSpeechViewerSnapshot;
  await activateWithKeyboard(triggerLocator,description);
  const statusDeadline=Date.now()+10000;
  let status='';
  while(Date.now()<statusDeadline){
    status=String(await regionLocator.textContent()||'');
    if(status!==previousStatus&&normalize(status).includes(normalize(expected)))break;
    await delay(100);
  }
  assert.ok(status!==previousStatus&&normalize(status).includes(normalize(expected)),
    description+': the status region did not update with the expected message. Current text: '+status);
  const speechDeadline=Date.now()+15000;
  let latest='';
  let delta='';
  let utterances='';
  while(Date.now()<speechDeadline){
    latest=await readNvdaLog();
    delta=latest.startsWith(before)?latest.slice(before.length):latest;
    utterances=speechUtterances(delta).join('\n');
    if(normalize(utterances).includes(normalize(expected))){
      const viewerEvidence=await expectSpeechViewerAnnouncement(expected,beforeViewer,description);
      const matching=utterances.split(/\r?\n/).filter(line=>normalize(line).includes(normalize(expected)));
      const evidence=matching.join(' ').slice(-1200);
      speechAnnouncements++;
      await fs.appendFile(output,[
        description,
        'Live region: '+status,
        'Speech engine: '+evidence,
        'Speech Viewer text: '+viewerEvidence,
        ''
      ].join(String.fromCharCode(10))+String.fromCharCode(10),'utf8');
      pass('NVDA-Sprachmodul hat die dynamische Statusmeldung "'+expected+'" aus der höflichen Live-Region ausgegeben; die Ansage wurde im sichtbaren Speech Viewer bestätigt.');
      console.log('NVDA live '+description+': '+evidence);
      if(process.env.HALDO_REAL_DEVICE_AUDIO==='1')await delay(2500);
      return;
    }
    await delay(300);
  }
  throw new Error('NVDA speech engine did not announce the dynamic live-region message "'+expected+'" for '+description+'. New speech utterances: '+utterances);
}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button').first();
    await primary.waitFor({state:'visible',timeout:10000});
    await activateWithKeyboard(primary,'Willkommensdialog schließen');
    await welcome.waitFor({state:'detached',timeout:10000});
    await page.waitForTimeout(500);
  }
}
async function playPhysicalDeviceTestTone(page){
  await page.evaluate(()=>{
    const button=document.createElement('button');
    button.id='haldo-real-device-audio-tone';
    button.type='button';
    button.textContent='HalDo Audio-Ausgabetest';
    button.setAttribute('aria-label','HalDo Audio-Ausgabetest starten');
    button.style.cssText='position:fixed;left:8px;top:8px;z-index:2147483647;padding:12px;background:#fff;color:#111;border:2px solid #111;';
    button.addEventListener('click',async()=>{
      try{
        const AudioContextCtor=window.AudioContext||window.webkitAudioContext;
        if(!AudioContextCtor)throw new Error('Web Audio API is not supported by this browser.');
        const context=new AudioContextCtor();
        try{
          await context.resume();
          if(context.state!=='running')throw new Error('Browser audio context did not enter the running state.');
          const oscillator=context.createOscillator();
          const gain=context.createGain();
          const start=context.currentTime;
          oscillator.type='sine';
          oscillator.frequency.setValueAtTime(880,start);
          gain.gain.setValueAtTime(0.0001,start);
          gain.gain.linearRampToValueAtTime(0.18,start+0.03);
          gain.gain.setValueAtTime(0.18,start+0.60);
          gain.gain.linearRampToValueAtTime(0.0001,start+0.70);
          oscillator.connect(gain);
          gain.connect(context.destination);
          const ended=new Promise(resolve=>oscillator.addEventListener('ended',resolve,{once:true}));
          oscillator.start(start);
          oscillator.stop(start+0.70);
          await ended;
          button.dataset.sampleRate=String(context.sampleRate);
        }finally{
          await context.close();
        }
        button.dataset.result='played';
      }catch(error){
        button.dataset.result='error';
        button.dataset.error=String(error&&error.message||error).slice(0,500);
      }
    });
    document.body.appendChild(button);
  });
  const button=page.locator('#haldo-real-device-audio-tone');
  await activateWithKeyboard(button,'Audio-Ausgabetestton starten');
  await page.waitForFunction(()=>{
    const node=document.getElementById('haldo-real-device-audio-tone');
    return node&&['played','error'].includes(node.dataset.result);
  },null,{timeout:10000});
  const result=await button.evaluate(node=>({result:node.dataset.result,error:node.dataset.error||'',sampleRate:node.dataset.sampleRate||''}));
  await button.evaluate(node=>node.remove());
  if(result.result!=='played')throw new Error('Physical browser audio tone failed: '+result.error);
  const evidence='Physical output test tone: Chromium Web Audio API, 880 Hz, 700 ms, AudioContext sample rate '+result.sampleRate+' Hz. Operator confirmation is still required.\n';
  await fs.appendFile(output,evidence,'utf8');
  console.log('HALDO_PHYSICAL_AUDIO_TEST_TONE_PLAYED frequencyHz=880 durationMs=700 sampleRate='+result.sampleRate);
}
async function launch(page,appId,selector,options={}){
  await page.evaluate(id=>{
    if(!window.HalDo||typeof window.HalDo.Launch!=='function')throw new Error('HalDo.Launch is not available');
    window.HalDo.Launch({id:id,n:'HalDo '+id});
  },appId);
  await dismissWelcome(page);
  if(appId==='chat-pro'&&!options.skipChatVault){
    const gate=page.locator('[data-chat-vault-gate]').first();
    await gate.waitFor({state:'visible',timeout:10000});
    const mode=await gate.getAttribute('data-chat-vault-mode');
    const passphrase='HalDo-NVDA-Test-2026!';
    if(mode==='setup'||mode==='migrate'){
      await gate.locator('[data-chat-vault-pass]').fill(passphrase);
      await gate.locator('[data-chat-vault-confirm]').fill(passphrase);
      await activateWithKeyboard(gate.locator('[data-action="'+(mode==='migrate'?'migrate-chat-vault':'create-chat-vault')+'"]'),'Chat-Tresor einrichten');
    }else if(mode==='unlock'){
      await gate.locator('[data-chat-vault-pass]').fill(passphrase);
      await activateWithKeyboard(gate.locator('[data-action="unlock-chat-vault"]'),'Chat-Tresor entsperren');
    }else{
      throw new Error('Chat Pro vault is in an invalid NVDA test state: '+mode);
    }
    await page.locator('[data-chat-area="navigation"]').waitFor({state:'visible',timeout:15000});
  }
  const target=page.locator(selector).first();
  await target.waitFor({state:'visible',timeout:15000});
  const windowId=await target.evaluate(el=>{
    const win=el.closest('.window,.win-pro');
    if(!win||!win.id)throw new Error('Control is not inside a real HalDo app window.');
    return win.id;
  });
  return page.locator('#'+windowId);
}
async function closeWindow(page,win){
  const id=await win.getAttribute('id');
  await page.evaluate(windowId=>window.HalDo.Win.close(windowId),id);
  await page.waitForTimeout(120);
}

try{
  await fs.mkdir(path.dirname(output),{recursive:true});
  await fs.writeFile(output,'HalDo actual NVDA screenreader session\n','utf8');
  const realDeviceAudioScript=await fs.readFile(path.join(ROOT,'scripts','run-nvda-real-device-audio-test.ps1'),'utf8');
  const manualAudioApps=[...realDeviceAudioScript.matchAll(/@\{App='([^']+)';Name='([^']+)'\}/g)].map(([,app])=>app);
  assert.deepEqual(manualAudioApps,['Arztbuch','E-Mail','Chat','Telefon','Einstellungen','Sprachstudio','Emoji Pro Max','Musikstudio'],
    'The physical-device audible confirmation must cover every app in the eight-app NVDA session.');
  assert.match(realDeviceAudioScript,/\$allAudible = \(\$answers\.Count -eq 8\)/,
    'The physical-device test must require eight positive audible confirmations.');
  assert.match(realDeviceAudioScript,/allEightAnnouncementsConfirmedAudible = \$allAudible/);
  assert.match(realDeviceAudioScript,/systemTestToneHeardByUser = \$toneConfirmed/);
  assert.match(realDeviceAudioScript,/HALDO_REAL_DEVICE_AUDIO = '1'/);
  assert.ok(realDeviceAudioScript.includes("$environmentNames = @('NVDA_PATH', 'NVDA_CONFIG_PATH', 'NVDA_LOG_PATH', 'HALDO_REAL_DEVICE_AUDIO')"),
    'The physical-device runner must snapshot every NVDA-related process environment variable before changing it.');
  assert.ok(realDeviceAudioScript.includes("$previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')"),
    'The physical-device runner must preserve pre-existing environment values.');
  assert.ok(realDeviceAudioScript.includes("[Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')"),
    'The physical-device runner must restore its caller environment after NVDA exits.');
  assert.doesNotMatch(realDeviceAudioScript,/Remove-Item Env:HALDO_REAL_DEVICE_AUDIO/,
    'The physical-device runner must restore a pre-existing audio-test flag instead of always deleting it.');
  // Git checkout on Windows may materialize CRLF even when GitHub stores LF.
  // Normalize line endings before asserting structural ordering across the script.
  const normalizedRealDeviceAudioScript = realDeviceAudioScript.replace(/\r\n?/g, '\n');
  const environmentSnapshotIndex = normalizedRealDeviceAudioScript.indexOf("$previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')");
  const outerTryIndex = normalizedRealDeviceAudioScript.indexOf("\ntry {", environmentSnapshotIndex);
  const nvdaEnvironmentSetIndex = normalizedRealDeviceAudioScript.indexOf("$env:NVDA_PATH = $nvda");
  const cleanupFinallyIndex = normalizedRealDeviceAudioScript.indexOf("\nfinally {\n  try {", nvdaEnvironmentSetIndex);
  const processStopIndex = normalizedRealDeviceAudioScript.indexOf("Stop-Process -Id $nvdaProcess.Id -Force", cleanupFinallyIndex);
  const restoreFinallyIndex = normalizedRealDeviceAudioScript.indexOf("  } finally {\n    # Restore the caller's process environment", cleanupFinallyIndex);
  const environmentRestoreIndex = normalizedRealDeviceAudioScript.indexOf("[Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')", restoreFinallyIndex);
  const evidenceWriteIndex = normalizedRealDeviceAudioScript.indexOf("if (Test-Path $speechLog)", cleanupFinallyIndex);
  assert.ok(environmentSnapshotIndex >= 0 && outerTryIndex > environmentSnapshotIndex,
    'Environment values must be captured before the local NVDA test enters its protected try/finally lifecycle.');
  assert.ok(nvdaEnvironmentSetIndex > outerTryIndex && cleanupFinallyIndex > nvdaEnvironmentSetIndex,
    'Temporary NVDA environment values must be applied only inside the protected test lifecycle.');
  assert.ok(processStopIndex > cleanupFinallyIndex && restoreFinallyIndex > processStopIndex &&
    environmentRestoreIndex > restoreFinallyIndex && evidenceWriteIndex > environmentRestoreIndex,
    'NVDA must be stopped before a nested finally restores all caller environment values, and evidence packaging must follow cleanup.');
  assert.match(realDeviceAudioScript,/HALDO_PHYSICAL_AUDIO_TEST_TONE_PLAYED/);
  assert.match(realDeviceAudioScript,/Hast du den browserbasierten 880-Hz-Testton/);
  assert.doesNotMatch(realDeviceAudioScript,/PlaySoundW|\[Console\]::Beep|system-test-tone\.wav/);
  const screenreaderSource=await fs.readFile(new URL(import.meta.url),'utf8');
  const speechViewerReaderSource=await fs.readFile(reader,'utf8');
  assert.match(screenreaderSource,/async function playPhysicalDeviceTestTone\(page\)/);
  assert.match(screenreaderSource,/new AudioContextCtor\(\)/);
  assert.match(screenreaderSource,/oscillator\.frequency\.setValueAtTime\(880,start\)/);
  assert.match(screenreaderSource,/async function expectSpeechViewerAnnouncement\(expected,beforeViewer,description\)/);
  assert.match(screenreaderSource,/element\.value='NVDA Testprofil'/);
  assert.match(screenreaderSource,/The NVDA test must use a synthetic display name/);
  assert.match(screenreaderSource,/const deadline=Date\.now\(\)\+30000/);
  assert.match(screenreaderSource,/Last transient PowerShell reader timeout/);
  assert.match(screenreaderSource,/async function activateWithKeyboard\(locator,description\)/);
  assert.match(screenreaderSource,/await locator\.press\(key,\{timeout:10000\}\)/);
  assert.doesNotMatch(screenreaderSource,/\.click\s*\(/,
    'The NVDA session must not move the OS pointer with Playwright mouse clicks.');
  assert.match(screenreaderSource,/const isFormControl=\['INPUT','SELECT','TEXTAREA'\]\.includes\(tagName\)/);
  assert.match(screenreaderSource,/if\(isFormControl\)await locator\.focus\(\{timeout:10000\}\)/);
  assert.match(screenreaderSource,/Speech Viewer text: '\+viewerEvidence/);
  assert.match(speechViewerReaderSource,/TreeScope\]::Descendants/);
  assert.match(speechViewerReaderSource,/if \(-not \$windowFound\) \{/,
    'UI Automation must be reserved for native window discovery failure, not every temporarily empty RichEdit transcript.');
  assert.doesNotMatch(speechViewerReaderSource,/if \(-not \$windowFound -or \$parts\.Count -eq 0\)/,
    'A temporarily empty native Speech Viewer transcript must not force a slow UI Automation desktop scan.');
  assert.ok(
    speechViewerReaderSource.indexOf('$nativeChildren = @([HalDoWin32TextReader]::ReadSpeechViewerWindows())') <
    speechViewerReaderSource.indexOf('$root = [System.Windows.Automation.AutomationElement]::RootElement'),
    'The native Speech Viewer transcript reader must run before the slower UI Automation fallback.'
  );
  assert.match(speechViewerReaderSource,/TextPattern/);
  assert.match(speechViewerReaderSource,/ValuePattern/);
  assert.match(speechViewerReaderSource,/LegacyIAccessiblePattern/);
  assert.match(speechViewerReaderSource,/__READER_DIAGNOSTICS__/);
  assert.match(speechViewerReaderSource,/HalDoWin32TextReader/);
  assert.match(speechViewerReaderSource,/ParkPointerOnSpeechViewerTitleBar/);
  assert.match(speechViewerReaderSource,/GetWindowRect/);
  assert.match(speechViewerReaderSource,/SetCursorPos/);
  assert.match(speechViewerReaderSource,/WM_GETTEXTLENGTH/);
  assert.match(speechViewerReaderSource,/WM_GETTEXT/);
  assert.match(speechViewerReaderSource,/EnumChildWindows/);
  assert.match(speechViewerReaderSource,/EnumWindows/);
  assert.match(speechViewerReaderSource,/ReadSpeechViewerWindows/);
  assert.match(speechViewerReaderSource,/EM_GETTEXTEX/);
  assert.match(speechViewerReaderSource,/EM_GETTEXTLENGTHEX/);
  assert.match(speechViewerReaderSource,/ReadRichEditText/);
  assert.match(speechViewerReaderSource,/VirtualAllocEx/);
  assert.match(speechViewerReaderSource,/WriteProcessMemory/);
  assert.match(speechViewerReaderSource,/ReadProcessMemory/);
  assert.match(speechViewerReaderSource,/__SPEECH_TEXT__/);
  assert.match(speechViewerReaderSource,/__READER_DIAGNOSTICS__/);
  assert.match(speechViewerReaderSource,/nativeClass=/);
  assert.match(speechViewerReaderSource,/RichEdit/);
  assert.match(realDeviceAudioScript,/PR #289 bleibt Draft/);
  assert.doesNotMatch(realDeviceAudioScript,/PR #116|allSixAnnouncementsConfirmedAudible|alle sechs NVDA-Ansagen/);
  console.log('Real-device NVDA audio checklist contract: a browser Web Audio tone is played first, then all eight announcements require explicit audible confirmation.');
  lastSpeechViewerSnapshot=await waitForSpeechViewer();

  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  serverStarted=true;
  const address=server.address();
  browser=await chromium.launch({headless:false,args:['--disable-gpu']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Launch&&window.HalDo.MasterSettings),null,{timeout:30000});
  await dismissWelcome(page);
  if(process.env.HALDO_REAL_DEVICE_AUDIO==='1')await playPhysicalDeviceTestTone(page);

  // Match each new NVDA speech-engine utterance against the visible Speech Viewer text as well.
  const arzt=await launch(page,'arztbuch','[data-ab-unlock-form] input[name="pass"]');
  await expectNvdaAnnouncement(arzt.locator('[data-ab-unlock-form] input[name="pass"]'),'Passphrase (mindestens 12 Zeichen)','Arztbuch · Tresor-Passphrase');
  await closeWindow(page,arzt);

  const email=await launch(page,'email','[data-tab="accounts"]');
  await activateWithKeyboard(email.locator('[data-tab="accounts"]'),'E-Mail-Konten öffnen');
  await email.locator('[data-acc-email]').waitFor({state:'visible',timeout:10000});
  await expectNvdaAnnouncement(email.locator('[data-acc-email]'),'E-Mail-Adresse','E-Mail · Kontoadresse');
  await closeWindow(page,email);

  await page.evaluate(()=>{
    window.__haldoPromptFixture=['NVDA Screenreader Testchat','privat'];
    window.prompt=()=>window.__haldoPromptFixture.shift()||'';
  });
  const chat=await launch(page,'chat-pro','[data-chat-vault-pass]',{skipChatVault:true});
  await expectNvdaAnnouncement(chat.locator('[data-chat-vault-pass]'),'Passphrase','Chat Pro · Tresor-Passphrase');
  await expectNvdaAnnouncement(chat.locator('[data-chat-vault-confirm]'),'Passphrase bestätigen','Chat Pro · Tresor-Passphrase bestätigen');
  await chat.locator('[data-chat-vault-pass]').fill('HalDo-NVDA-Test-2026!');
  await chat.locator('[data-chat-vault-confirm]').fill('HalDo-NVDA-Test-2026!');
  await activateWithKeyboard(chat.locator('[data-action="create-chat-vault"]'),'Chat-Tresor erstellen');
  await chat.locator('[data-action="new-chat"]').waitFor({state:'visible',timeout:15000});
  await page.evaluate(()=>{
    window.__haldoPromptFixture=['NVDA Screenreader Testchat','privat'];
    window.prompt=()=>window.__haldoPromptFixture.shift()||'';
  });
  await activateWithKeyboard(chat.locator('[data-action="new-chat"]'),'Neuen Chat starten');
  await chat.locator('[data-chat-input]').waitFor({state:'visible'});
  await expectNvdaAnnouncement(chat.locator('[data-chat-input]'),'Nachricht schreiben','Chat · Nachrichtenfeld');
  await expectNvdaAnnouncement(chat.locator('[data-chat-search]'),'Unterhaltungen suchen','Chat · Unterhaltungen durchsuchen');
  await expectNvdaAnnouncement(chat.locator('[data-ai-consent]'),'HalDo AI darf ausgewählte Chatnachrichten sehen','Chat · ausdrückliche KI-Datenschutzfreigabe');
  await closeWindow(page,chat);

  const phone=await launch(page,'phone','[data-phone-number]');
  await expectNvdaAnnouncement(phone.locator('[data-phone-number]'),'Telefonnummer oder SIP-Adresse','Telefon · Wählfeld');
  await closeWindow(page,phone);

  const settings=await launch(page,'settings','[data-setting="A.Anzeigename"]');
  const displayNameField=settings.locator('[data-setting="A.Anzeigename"]');
  // Keep the CI artifact free of the profile's real/default display name.
  // Change only this isolated browser context without focusing the field;
  // NVDA will announce the synthetic test value on the following focus check.
  await displayNameField.evaluate(element=>{
    element.value='NVDA Testprofil';
    element.dispatchEvent(new Event('change',{bubbles:true}));
  });
  assert.equal(await displayNameField.inputValue(),'NVDA Testprofil',
    'The NVDA test must use a synthetic display name instead of a personal profile value.');
  await expectNvdaAnnouncement(displayNameField,'Anzeigename','Einstellungen · Profilname');
  await closeWindow(page,settings);

  const voice=await launch(page,'language-voice','[data-hv-language]');
  await expectNvdaAnnouncement(voice.locator('[data-hv-language]'),'Sprache','Sprachstudio · Sprachauswahl');
  await closeWindow(page,voice);

  // Emoji Pro Max: verify the encrypted-vault gate and the live scene-description field
  // with actual NVDA speech, not only DOM label attributes.
  const emoji=await launch(page,'emoji-pro','[data-vault-pass]');
  await expectNvdaAnnouncement(emoji.locator('[data-vault-pass]'),'Tresor-Passphrase','Emoji Pro · Tresor-Passphrase');
  await expectNvdaAnnouncement(emoji.locator('[data-vault-confirm]'),'Passphrase bestätigen','Emoji Pro · Tresor-Passphrase bestätigen');
  const emojiPassphrase='HalDo-NVDA-Emoji-2026!';
  await emoji.locator('[data-vault-pass]').fill(emojiPassphrase);
  await emoji.locator('[data-vault-confirm]').fill(emojiPassphrase);
  await activateWithKeyboard(emoji.locator('[data-vault-submit]'),'Emoji-Tresor entsperren');
  await emoji.locator('[data-prompt]').waitFor({state:'visible',timeout:20000});
  await expectNvdaAnnouncement(emoji.locator('[data-prompt]'),'Beschreibe dein Emoji wie in einem Chat','Emoji Pro · Szenenbeschreibung');
  await expectNvdaAnnouncement(emoji.locator('[data-action-select]'),'Szene / Reihenfolge – mehrere Handlungen auswählen','Emoji Pro · Handlungsreihenfolge');
  await expectNvdaAnnouncement(emoji.locator('[data-person-a]'),'Person A','Emoji Pro · erste Figur');
  await expectNvdaAnnouncement(emoji.locator('[data-photo-a]'),'Persönliches Foto für Person A','Emoji Pro · Porträt der ersten Figur');
  await expectNvdaAnnouncement(emoji.locator('[data-person-b]'),'Person B','Emoji Pro · zweite Figur');
  await expectNvdaAnnouncement(emoji.locator('[data-photo-b]'),'Persönliches Foto für Person B','Emoji Pro · Porträt der zweiten Figur');
  await expectNvdaAnnouncement(emoji.locator('[data-thought]'),'Gedankenblase','Emoji Pro · Gedankenblasentext');
  const buildSceneButton=emoji.locator('[data-action="build"]');
  assert.equal((await buildSceneButton.textContent()).trim(),'Szene aus Text erstellen',
    'The local scene-composition control must not imply that an unavailable AI image provider is connected.');
  await emoji.evaluate(()=>{
    window.HalDoServices=window.HalDoServices||{};
    delete window.HalDoServices.emoji;
  });
  await emoji.locator('[data-prompt]').fill('Wir umarmen uns und trinken Kaffee.');
  await expectNvdaLiveRegionAnnouncement(
    buildSceneButton,
    emoji.locator('[data-status]'),
    'Szene lokal aus deinem Text zusammengestellt',
    'Emoji Pro · lokale Szenenstatusmeldung'
  );
  await closeWindow(page,emoji);

  // Music Studio: verify the text-to-song composer fields in its real desktop window.
  const music=await launch(page,'music-studio','[data-tab="song"]');
  await activateWithKeyboard(music.locator('[data-tab="song"]'),'Song Composer öffnen');
  await music.locator('[data-song-field="prompt"]').waitFor({state:'visible',timeout:10000});
  await expectNvdaAnnouncement(music.locator('[data-song-field="prompt"]'),'Beschreibe deinen Song','Musikstudio · Songidee');
  await expectNvdaAnnouncement(music.locator('[data-song-field="lyrics"]'),'Liedtext / Lyrics','Musikstudio · Liedtext');
  await expectNvdaAnnouncement(music.locator('[data-song-field="language"]'),'Sprache','Musikstudio · Song-Sprache');
  await expectNvdaAnnouncement(music.locator('[data-song-field="genre"]'),'Genre','Musikstudio · Song-Genre');
  await expectNvdaAnnouncement(music.locator('[data-song-field="mood"]'),'Stimmung','Musikstudio · Song-Stimmung');
  await expectNvdaAnnouncement(music.locator('[data-song-field="voice"]'),'Gesangsbesetzung','Musikstudio · Gesangsform');
  await expectNvdaAnnouncement(music.locator('[data-song-field="duration"]'),'Songdauer (Min:Sek)','Musikstudio · gewünschte Songdauer');
  await expectNvdaAnnouncement(music.locator('[data-song-field="bpm"]'),'Tempo (BPM)','Musikstudio · Songtempo');
  await expectNvdaAnnouncement(music.locator('[data-song-instrument="tembur"]'),'Tembûr','Musikstudio · Instrumentwunsch Tembûr');
  await closeWindow(page,music);

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Fehler während der echten NVDA-Sitzung.');
  assert.equal(speechAnnouncements,29,'The eight-app NVDA session must verify exactly 29 real speech announcements.');
  assert.equal(checks.length,31,'The NVDA job must pass 31 total checks: 29 speech announcements, the Speech Viewer reader-safety guard, and the JavaScript-error assertion.');
  console.log('HalDo NVDA Screenreader: '+speechAnnouncements+'/29 real speech announcements verified; '+checks.length+'/'+checks.length+' total checks passed.');
}finally{
  if(browser)await browser.close();
  if(serverStarted)await new Promise(resolve=>server.close(resolve));
}
