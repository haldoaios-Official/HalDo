/* HalDo Music Studio project portability service.
 * Loads the worker relative to the active Pages location, so the repository
 * project path (/HalDo/ on GitHub Pages) is preserved. No CDN is used.
 */
(function(global){
  'use strict';

  var APP_ID='HalDoMusicStudioPro';
  var FORMAT_VERSION=1;
  var MAX_ASSET_COUNT=200;
  var MAX_ASSET_BYTES=20*1024*1024;
  var MAX_TOTAL_MEDIA_BYTES=80*1024*1024;
  var MAX_ARCHIVE_BYTES=96*1024*1024;
  var requestSerial=0;
  var serviceScriptUrl=(function(){
    var script=global.document&&global.document.currentScript;
    return script&&script.src?script.src:global.location.href;
  })();

  function error(message){throw new Error(message);}
  function makeWorker(){
    if(typeof global.Worker!=='function')error('Web Worker wird in diesem Browser nicht unterstützt.');
    var url=new URL('./workers/music-studio-portability-worker.js',serviceScriptUrl);
    return new global.Worker(url.href,{type:'classic'});
  }
  function makeAbortError(){
    var e=new Error('ZIP-Verarbeitung wurde abgebrochen.');
    e.name='AbortError';
    return e;
  }
  function request(type,payload,onProgress){
    var worker;
    try{worker=makeWorker();}catch(e){var failed=Promise.reject(e);failed.cancel=function(){};return failed;}
    var requestId='haldo-zip-'+Date.now().toString(36)+'-'+(++requestSerial);
    var settled=false,cancelRequested=false,pendingError=null,timeout=null,hardTimeout=null;
    var resolveTask,rejectTask;
    function finish(err,value){
      if(settled)return;
      settled=true;
      global.clearTimeout(timeout);global.clearTimeout(hardTimeout);
      worker.onmessage=null;worker.onerror=null;
      try{worker.terminate();}catch(e){}
      if(err)rejectTask(err);else resolveTask(value);
    }
    function sendCancel(reason){
      if(settled)return;
      if(!cancelRequested){
        cancelRequested=true;pendingError=reason||makeAbortError();
        try{worker.postMessage({type:'cancel',requestId:requestId});}
        catch(e){finish(pendingError);return;}
      }
      global.clearTimeout(hardTimeout);
      hardTimeout=global.setTimeout(function(){finish(pendingError||makeAbortError());},15000);
    }
    var task=new Promise(function(resolve,reject){resolveTask=resolve;rejectTask=reject;});
    task.cancel=function(){sendCancel(makeAbortError());};
    timeout=global.setTimeout(function(){
      sendCancel(new Error('ZIP-Verarbeitung dauerte zu lange; der Worker-Abbruch wurde angefordert.'));
    },300000);
    worker.onmessage=function(event){
      var message=event.data||{};
      if(message.requestId!==requestId)return;
      if(message.progress){
        if(typeof onProgress==='function'){try{onProgress(message.progress);}catch(e){}}
        return;
      }
      if(!message.success){
        var e=new Error(message.error||'ZIP-Verarbeitung fehlgeschlagen.');
        e.name=message.errorName||'Error';
        finish(pendingError||e);
        return;
      }
      if(cancelRequested){finish(pendingError||makeAbortError());return;}
      finish(null,message.result);
    };
    worker.onerror=function(event){finish(pendingError||new Error(event.message||'ZIP-Worker ist fehlgeschlagen.'));};
    try{worker.postMessage(Object.assign({type:type,requestId:requestId},payload||{}));}
    catch(e){finish(e);}
    return task;
  }
  function asBlob(record,asset){
    if(!record||!record.data)error('Audio-Datei fehlt im lokalen Speicher: '+asset.name);
    var blob=record.data instanceof Blob
      ? record.data
      : new Blob([record.data],{type:record.type||asset.type||'application/octet-stream'});
    if(blob.size!==asset.size||blob.size>MAX_ASSET_BYTES) {
      error('Audio-Datei hat eine falsche oder zu große Größe: '+asset.name);
    }
    return blob;
  }

  function exportProject(payload,getRecord,onProgress){
    var workerTask=null,cancelled=false;
    var task=(async function(){
      if(!payload||payload.app!==APP_ID||payload.formatVersion!==FORMAT_VERSION||
         !payload.project||!Array.isArray(payload.project.audioAssets)){
        error('Das aktuelle Projekt hat ein nicht unterstütztes Format.');
      }
      if(typeof getRecord!=='function')error('Lokaler Audiozugriff wurde nicht bereitgestellt.');
      var assets=payload.project.audioAssets;
      if(assets.length>MAX_ASSET_COUNT)error('Maximal 200 Audio-Dateien pro Projekt.');
      var prepared=[],total=0,ids=new Set();
      for(var i=0;i<assets.length;i++){
        if(cancelled)throw makeAbortError();
        var asset=assets[i];
        if(!asset||typeof asset.id!=='string'||!asset.id||ids.has(asset.id))error('Projekt enthält ungültige oder doppelte Audio-IDs.');
        ids.add(asset.id);
        if(!Number.isInteger(Number(asset.size))||Number(asset.size)<44||Number(asset.size)>MAX_ASSET_BYTES) {
          error('Audio-Dateigröße überschreitet 20 MiB: '+String(asset.name||asset.id));
        }
        total+=Number(asset.size);
        if(total>MAX_TOTAL_MEDIA_BYTES)error('Audio-Gesamtgröße überschreitet 80 MiB.');
        var record=await getRecord(asset.id);
        if(cancelled)throw makeAbortError();
        var blob=asBlob(record,asset);
        if(record.name!==asset.name||Number(record.size)!==Number(asset.size)) {
          error('Lokale Audio-Metadaten stimmen nicht mit dem Projekt überein: '+asset.name);
        }
        prepared.push({id:asset.id,name:asset.name,type:asset.type||record.type||'application/octet-stream',size:Number(asset.size),duration:Number(asset.duration),channels:Number(asset.channels),sampleRate:Number(asset.sampleRate),blob:blob});
        record=null;
      }
      if(cancelled)throw makeAbortError();
      workerTask=request('export',{payload:payload,assets:prepared},onProgress);
      if(cancelled)workerTask.cancel();
      var result=await workerTask;
      if(!result||!(result.archive instanceof Blob)||result.archive.size>MAX_ARCHIVE_BYTES)error('ZIP-Export hat kein gültiges Archiv zurückgegeben.');
      return result;
    })();
    task.cancel=function(){cancelled=true;if(workerTask&&typeof workerTask.cancel==='function')workerTask.cancel();};
    return task;
  }
  function importProject(file,onProgress){
    if(!(file instanceof Blob)||file.size<22||file.size>MAX_ARCHIVE_BYTES) {
      error('ZIP-Datei fehlt, ist beschädigt oder überschreitet 96 MiB.');
    }
    return request('import',{file:file},onProgress);
  }

  var api={
    version:1,
    limits:Object.freeze({
      maxAssets:MAX_ASSET_COUNT,
      maxAssetBytes:MAX_ASSET_BYTES,
      maxTotalMediaBytes:MAX_TOTAL_MEDIA_BYTES,
      maxArchiveBytes:MAX_ARCHIVE_BYTES
    }),
    exportProject:exportProject,
    importProject:importProject
  };
  global.HalDoMusicProjectPortability=api;
  global.HalDo=global.HalDo||{};
  global.HalDo.MusicProjectPortability=api;
})(window);
