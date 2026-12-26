import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const server=http.createServer((_request,response)=>{
  response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  response.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
});
let browser;
const checks=[];
const errors=[];
function pass(label){checks.push(label);console.log('PASS '+label);}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(12000);
  await page.goto('http://127.0.0.1:'+address.port+'/',{waitUntil:'domcontentloaded'});

  await page.evaluate(()=>{
    const store=new Map();
    window.__haldoAIStore=store;
    window.__haldoVideoWindows=[];
    window.__haldoMenuItems=[];
    window.HalDo={
      Store:{
        get(key,fallback){return store.has(key)?structuredClone(store.get(key)):fallback;},
        set(key,value){store.set(key,structuredClone(value));return true;},
        setOrThrow(key,value){store.set(key,structuredClone(value));return true;}
      },
      Win:{
        open(title,html){
          const host=document.createElement('section');
          host.className='window';
          host.setAttribute('aria-label',title);
          host.innerHTML=html;
          document.body.appendChild(host);
          window.__haldoVideoWindows.push(host);
          return host;
        }
      },
      AppMenu:{register(_appId,items){window.__haldoMenuItems=items;}},
      LiveProductionWorld:{publish(studio,phase,options){window.__haldoVideoStates=window.__haldoVideoStates||[];window.__haldoVideoStates.push({studio,phase,detail:options&&options.detail||'',taskId:options&&options.taskId||null,providerId:options&&options.providerId||null,taskType:options&&options.taskType||null,progress:options&&typeof options.progress==='number'?options.progress:null});return true;}},
      PersonalPhotoLibrary:{sync(){}},
      Toast:{show(){}}
    };
  });
  await page.addScriptTag({path:path.join(ROOT,'HalDo/apps/video-studio-pro/video-studio-pro.js')});
  await page.evaluate(()=>window.HalDo.VideoStudio.open());
  const root=page.locator('.hdvs-root').last();
  await root.waitFor({state:'visible'});
  await page.waitForFunction(root => root && root.getAttribute('data-hdvs-ready') === 'true', await root.elementHandle());
  await root.locator('#hdvs-ai-generate').waitFor({state:'attached'});

  const aiButton=root.locator('#hdvs-ai-generate');
  const aiStatus=root.locator('#hdvs-ai-status');
  assert.equal(await aiButton.isDisabled(),true,
    'KI-Video muss ohne HalDoServices.video deaktiviert bleiben.');
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'not-configured',
    'The shared stage must explicitly report a missing provider instead of appearing ready.');
  assert.match(await aiStatus.innerText(),/nicht verbunden/i);
  await page.waitForFunction(()=>Array.isArray(window.__haldoMenuItems)&&window.__haldoMenuItems.length>0,null,{timeout:5000});
  const menuAction=await page.evaluate(()=>window.__haldoMenuItems);
  assert.ok(menuAction.length>0);
  assert.ok(menuAction.some(item=>item.id==='video-ai-generate'&&item.category==='KI-Produktion'),
    'Die KI-Video-Aktion muss im gemeinsamen A-Z-App-Menü registriert sein.');
  pass('Video Studio zeigt KI-Produktion und A-Z-Aktion, behauptet ohne Provider aber keine Generierung.');

  const fixtureDir=await fs.mkdtemp(path.join(os.tmpdir(),'haldo-ai-video-'));
  const fixturePath=path.join(fixtureDir,'generated-fixture.webm');
  execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-y',
    '-f','lavfi','-i','testsrc2=size=320x180:rate=12',
    '-f','lavfi','-i','sine=frequency=660:sample_rate=48000:duration=1.1',
    '-map','0:v:0','-map','1:a:0','-t','1.1',
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8',
    '-b:v','500k','-pix_fmt','yuv420p','-g','12',
    '-c:a','libopus','-b:a','64k','-f','webm',fixturePath
  ],{stdio:'pipe'});
  const videoBytes=await fs.readFile(fixturePath);
  const videoBase64=videoBytes.toString('base64');

  await page.evaluate(base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoVideoAIRequests=[];
    window.HalDoServices={video:{
      async generateVideo(request){
        window.__haldoVideoAIRequests.push({
          mode:request.mode,prompt:request.prompt,durationSeconds:request.durationSeconds,
          aspectRatio:request.aspectRatio,resolution:request.resolution,
          synchronizedAudio:request.synchronizedAudio,
          referenceImageName:request.referenceImage&&request.referenceImage.name||null,
          referenceAudioName:request.referenceAudio&&request.referenceAudio.name||null,
          hasAbortSignal:!!(request.signal&&typeof request.signal.aborted==='boolean')
        });
        return {videoBlob:new Blob([bytes],{type:'video/webm'}),fileName:'HalDo-AI-Video.webm',mimeType:'video/webm'};
      }
    }};
    window.dispatchEvent(new CustomEvent('haldo:services:changed'));
  },videoBase64);
  await root.locator('#hdvs-ai-prompt').fill('Eine goldene Sonne über einer futuristischen Stadt, sanfte Kamerafahrt.');
  await root.locator('#hdvs-ai-duration').selectOption('5');
  await root.locator('#hdvs-ai-ratio').selectOption('9:16');
  await root.locator('#hdvs-ai-resolution').selectOption('720p');
  assert.equal(await aiButton.isDisabled(),false,'Ein vollständig konfigurierter Provider muss Text-zu-Video freigeben.');
  await aiButton.click();
  await aiStatus.filter({hasText:'KI-Video erstellt und als Clip in die Timeline eingefügt'}).waitFor();
  await root.locator('.hdvs-clipname').filter({hasText:'HalDo-AI-Video.webm'}).waitFor();
  const textRequest=await page.evaluate(()=>window.__haldoVideoAIRequests[0]);
  assert.deepEqual(textRequest,{
    mode:'text-to-video',
    prompt:'Eine goldene Sonne über einer futuristischen Stadt, sanfte Kamerafahrt.',
    durationSeconds:5,aspectRatio:'9:16',resolution:'720p',synchronizedAudio:true,
    referenceImageName:null,referenceAudioName:null,hasAbortSignal:true
  });
  assert.equal(await root.locator('.hdvs-clip').count(),1,
    'Das echte Videoergebnis muss als Clip in der vorhandenen Timeline landen.');
  pass('Text-zu-Video: Providerparameter werden übertragen; fertige WebM-Bytes werden decodiert und als Timeline-Clip importiert.');

  await root.locator('#hdvs-ai-mode').selectOption('image-to-video');
  assert.equal(await root.locator('#hdvs-ai-image-wrap').isVisible(),true);
  assert.equal(await root.locator('#hdvs-ai-audio-wrap').isVisible(),false);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ND8AAAAASUVORK5CYII=','base64');
  await root.locator('#hdvs-ai-image').setInputFiles({name:'haldo-reference.png',mimeType:'image/png',buffer:png});
  await aiButton.click();
  await aiStatus.filter({hasText:'KI-Video erstellt und als Clip in die Timeline eingefügt'}).waitFor();
  const imageRequest=await page.evaluate(()=>window.__haldoVideoAIRequests[1]);
  assert.equal(imageRequest.mode,'image-to-video');
  assert.equal(imageRequest.referenceImageName,'haldo-reference.png');
  assert.equal(imageRequest.referenceAudioName,null);
  assert.equal(await root.locator('.hdvs-clip').count(),2);
  pass('Bild-zu-Video: das ausdrücklich gewählte Referenzbild wird dem Dienst übergeben; das fertige Ergebnis wird importiert.');

  await root.locator('#hdvs-ai-mode').selectOption('audio-to-video');
  assert.equal(await root.locator('#hdvs-ai-image-wrap').isVisible(),false);
  assert.equal(await root.locator('#hdvs-ai-audio-wrap').isVisible(),true);
  const wav=Buffer.alloc(44+2205*2);
  wav.write('RIFF',0,'ascii');wav.writeUInt32LE(36+2205*2,4);wav.write('WAVE',8,'ascii');
  wav.write('fmt ',12,'ascii');wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(44100,24);wav.writeUInt32LE(88200,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36,'ascii');wav.writeUInt32LE(2205*2,40);
  await root.locator('#hdvs-ai-audio').setInputFiles({name:'haldo-reference.wav',mimeType:'audio/wav',buffer:wav});
  await aiButton.click();
  await aiStatus.filter({hasText:'KI-Video erstellt und als Clip in die Timeline eingefügt'}).waitFor();
  const audioRequest=await page.evaluate(()=>window.__haldoVideoAIRequests[2]);
  assert.equal(audioRequest.mode,'audio-to-video');
  assert.equal(audioRequest.referenceAudioName,'haldo-reference.wav');
  assert.equal(audioRequest.referenceImageName,null);
  assert.equal(await root.locator('.hdvs-clip').count(),3);
  pass('Audio-zu-Video: die ausgewählte Audio-Referenz wird erst nach Klick übertragen und der fertige Clip zur Timeline hinzugefügt.');


  // A connected provider call must be visible while its result is still pending.
  await page.evaluate(()=>{
    window.__haldoDeferredVideoSignal=null;
    window.HalDoServices.video.generateVideo=request=>{
      window.__haldoDeferredVideoSignal=request.signal;
      return new Promise(resolve=>{window.__haldoResolveDeferredVideo=resolve;});
    };
  });
  await root.locator('#hdvs-ai-mode').selectOption('text-to-video');
  await root.locator('#hdvs-ai-image').setInputFiles([]);
  await root.locator('#hdvs-ai-audio').setInputFiles([]);
  await aiButton.click();
  await page.waitForFunction(()=>window.__haldoDeferredVideoSignal&&window.__haldoDeferredVideoSignal.aborted===false);
  const inFlightVideoState=await page.evaluate(()=>window.__haldoVideoStates?.at(-1)||null);
  assert.equal(inFlightVideoState?.studio,'video');
  assert.equal(inFlightVideoState?.phase,'generating',
    'The shared stage must report generating while the connected video provider request is pending.');
  assert.match(inFlightVideoState?.detail||'',/text-to-video/);
  await page.evaluate(base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoResolveDeferredVideo({videoBlob:new Blob([bytes],{type:'video/webm'}),fileName:'deferred-generated-video.webm',mimeType:'video/webm'});
  },videoBase64);
  await aiStatus.filter({hasText:'KI-Video erstellt und als Clip in die Timeline eingefügt'}).waitFor();
  await root.locator('.hdvs-clipname').filter({hasText:'deferred-generated-video.webm'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'completed',
    'After browser decode and timeline import, the production task must complete.');
  const completedVideoTask=await page.evaluate(()=>window.__haldoVideoStates?.at(-1)||null);
  assert.match(completedVideoTask?.taskId||'',/^video-/);
  assert.ok(completedVideoTask?.providerId);
  assert.equal(completedVideoTask?.progress,null,'Unknown provider progress must remain unknown, not be fabricated.');
  pass('Video Live Stage: a delayed provider request publishes generating while pending, then imported after a valid decoded result.');

  const clipCountBeforeCancel=await root.locator('.hdvs-clip').count();
  await page.evaluate(()=>{
    window.__haldoCancelVideoSignal=null;
    window.__haldoResolveCancelVideo=null;
    window.HalDoServices.video.generateVideo=request=>{
      window.__haldoCancelVideoSignal=request.signal;
      return new Promise(resolve=>{window.__haldoResolveCancelVideo=resolve;});
    };
  });
  await root.locator('#hdvs-ai-mode').selectOption('text-to-video');
  await root.locator('#hdvs-ai-image').setInputFiles([]);
  await root.locator('#hdvs-ai-audio').setInputFiles([]);
  await aiButton.click();
  await page.waitForFunction(()=>window.__haldoCancelVideoSignal&&window.__haldoCancelVideoSignal.aborted===false);
  const cancelButton=root.locator('#hdvs-ai-cancel');
  await cancelButton.waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'generating');
  await cancelButton.click();
  await page.waitForFunction(()=>window.__haldoCancelVideoSignal&&window.__haldoCancelVideoSignal.aborted===true);
  await page.waitForFunction(()=>window.__haldoVideoStates?.at(-1)?.phase==='cancelled');
  assert.equal(await root.locator('.hdvs-clip').count(),clipCountBeforeCancel,
    'Cancellation must not add an empty or premature clip.');
  await page.evaluate(base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoResolveCancelVideo({videoBlob:new Blob([bytes],{type:'video/webm'}),fileName:'late-cancelled-video.webm',mimeType:'video/webm'});
  },videoBase64);
  await page.waitForTimeout(100);
  assert.equal(await root.locator('.hdvs-clip').count(),clipCountBeforeCancel,
    'A provider result resolving after cancellation must never be imported.');
  pass('Video Live Stage: the user can abort a pending provider request; a late result is discarded and no clip is created.');

  // Cancellation after a provider returned bytes but before browser metadata decoding completes.
  // Intercept the detached probe's src setter as well as avoiding a real load(): assigning
  // src can start resource selection before load(), which otherwise makes this race flaky.
  const clipCountBeforeDecodeCancel=await root.locator('.hdvs-clip').count();
  await page.evaluate(base64=>{
    const nativeSrc=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');
    if(!nativeSrc||!nativeSrc.configurable||typeof nativeSrc.get!=='function'||typeof nativeSrc.set!=='function'){
      throw new Error('Chromium does not expose a patchable HTMLMediaElement src descriptor for the deterministic decode fixture.');
    }
    window.__haldoNativeMediaSrcDescriptor=nativeSrc;
    window.__haldoDecodeProbes=[];
    window.__haldoBlockVideoProbeLoads=true;
    window.__haldoCapturedProbeSrc=null;
    Object.defineProperty(HTMLMediaElement.prototype,'src',{
      configurable:true,
      enumerable:nativeSrc.enumerable,
      get(){return nativeSrc.get.call(this);},
      set(value){
        if(this.tagName==='VIDEO'&&!this.isConnected&&this.preload==='metadata'&&window.__haldoBlockVideoProbeLoads){
          window.__haldoDecodeProbes.push(this);
          window.__haldoCapturedProbeSrc=String(value);
          return;
        }
        nativeSrc.set.call(this,value);
      }
    });
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoDecodeCancelSignal=null;
    window.HalDoServices.video.generateVideo=request=>{
      window.__haldoDecodeCancelSignal=request.signal;
      return Promise.resolve({videoBlob:new Blob([bytes],{type:'video/webm'}),fileName:'decode-cancelled-video.webm',mimeType:'video/webm'});
    };
  },videoBase64);
  await aiButton.click();
  await page.waitForFunction(()=>window.__haldoDecodeProbes?.length===1&&!!window.__haldoCapturedProbeSrc);
  await cancelButton.waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'generating',
    'The task must remain generating while its detached browser decoder is deliberately held pending.');
  await cancelButton.click();
  await page.waitForFunction(()=>window.__haldoDecodeCancelSignal&&window.__haldoDecodeCancelSignal.aborted===true);
  await page.waitForFunction(()=>window.__haldoVideoStates?.at(-1)?.phase==='cancelled');
  await page.evaluate(()=>{
    const probe=window.__haldoDecodeProbes[0],handler=probe&&probe.onloadedmetadata;
    window.__haldoBlockVideoProbeLoads=false;
    Object.defineProperty(HTMLMediaElement.prototype,'src',window.__haldoNativeMediaSrcDescriptor);
    if(probe&&typeof handler==='function'){
      Object.defineProperty(probe,'duration',{configurable:true,value:4});
      handler.call(probe);
    }
  });
  await page.waitForTimeout(100);
  assert.equal(await root.locator('.hdvs-clip').count(),clipCountBeforeDecodeCancel,
    'Cancelling while browser metadata is decoding must discard the decoded file before it enters the timeline.');
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'cancelled',
    'A late decoder callback must not overwrite the cancelled terminal state.');
  pass('Video Live Stage: cancellation during browser decode discards the pending clip before timeline insertion.');

  const clipCountBeforeQueued=await root.locator('.hdvs-clip').count();
  await page.evaluate(()=>{
    window.__haldoVideoOriginalGenerate=window.HalDoServices.video.generateVideo;
    window.HalDoServices.video.generateVideo=async()=>({status:'queued',jobId:'queued-not-final'});
  });
  await root.locator('#hdvs-ai-mode').selectOption('text-to-video');
  await root.locator('#hdvs-ai-image').setInputFiles([]);
  await root.locator('#hdvs-ai-audio').setInputFiles([]);
  await aiButton.click();
  await aiStatus.filter({hasText:'noch kein Job-Polling angebunden'}).waitFor();
  assert.ok(await page.evaluate(()=>window.__haldoVideoStates.some(item=>item.phase==='queued')),
    'A real queued provider response must be visible as queued before the unsupported polling path is rejected.');
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates.at(-1)?.phase),'failed');
  assert.equal(await root.locator('.hdvs-clip').count(),clipCountBeforeQueued,
    'Ein queued-Jobstatus darf keinen leeren Clip oder Erfolgsmeldung erzeugen.');
  pass('Provider-Schutz: ein Warteschlangen-Job ohne fertige Video-Bytes wird als Fehler behandelt, nicht als generierter Clip.');

  await page.evaluate(()=>{
    window.HalDoServices.video.generateVideo=async()=>({videoUrl:'https://attacker.example/not-hal-do.webm',mimeType:'video/webm'});
  });
  await aiButton.click();
  await aiStatus.filter({hasText:'nur über eine HalDo-URL erlaubt'}).waitFor();
  assert.equal(await root.locator('.hdvs-clip').count(),clipCountBeforeQueued);
  pass('Download-Schutz: fremde Provider-Origins werden vor dem Abruf abgewiesen.');

  await page.evaluate(()=>{
    window.HalDoServices.video.generateVideo=request=>{
      window.__haldoPendingVideoSignal=request.signal;
      return new Promise(resolve=>{window.__haldoResolveLateVideo=resolve;});
    };
  });
  await aiButton.click();
  await page.waitForFunction(()=>window.__haldoPendingVideoSignal&&window.__haldoPendingVideoSignal.aborted===false);
  assert.equal(await page.evaluate(()=>window.__haldoVideoStates?.at(-1)?.phase),'generating',
    'A live video provider request must publish generating before the studio is closed.');
  const owner=root.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," window ")][1]');
  await owner.evaluate(element=>element.remove());
  await page.waitForFunction(()=>window.__haldoPendingVideoSignal&&window.__haldoPendingVideoSignal.aborted===true);
  await page.waitForFunction(()=>window.__haldoVideoStates?.at(-1)?.phase==='interrupted',null,{timeout:5000});
  const interruptedVideoTask=await page.evaluate(()=>window.__haldoVideoStates.at(-1));
  assert.equal(interruptedVideoTask.taskType,'video-generation',
    'Window cleanup must keep the actual in-flight video task type on the terminal interrupted state.');
  assert.ok(interruptedVideoTask.taskId,
    'Window cleanup must keep the original provider task identity on the terminal interrupted state.');
  await page.evaluate(base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoResolveLateVideo({videoBlob:new Blob([bytes],{type:'video/webm'}),fileName:'late-video.webm',mimeType:'video/webm'});
  },videoBase64);
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.hdvs-root').count(),0);
  pass('Lebenszyklus-Schutz: Beim Schließen des Videofensters wird ein laufender Providerauftrag abgebrochen; verspätete Ergebnisse werden verworfen.');

  assert.deepEqual(errors,[],'KI-Video-Workflows dürfen keine ungefangenen Browserfehler erzeugen.');
  console.log('RESULT '+checks.length+'/'+checks.length+' AI Video Browser checks passed.');
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
