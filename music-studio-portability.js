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

  function error(message){throw new Error(message);}
  function makeWorker(){
    if(typeof global.Worker!=='function')error('Web Worker wird in diesem Browser nicht unterstützt.');
    var url=new URL('scripts/music-studio-portability-worker.js',global.location.href);
    return new global.Worker(url.href,{type:'classic'});
  }
  function request(type,payload){
    return new Promise(function(resolve,reject){
      var worker;
      try{worker=makeWorker();}catch(e){reject(e);return;}
      var requestId='haldo-zip-'+Date.now().toString(36)+'-'+(++requestSerial);
      var settled=false;
      var timeout=global.setTimeout(function(){
        finish(new Error('ZIP-Verarbeitung dauert zu lange; es wurde keine Projektänderung übernommen.'));
      },300000);
      function finish(err,value){
        if(settled)return;
        settled=true;
        global.clearTimeout(timeout);
        worker.onmessage=null;worker.onerror=null;
        try{worker.terminate();}catch(e){}
        if(err)reject(err);else resolve(value);
      }
      worker.onmessage=function(event){
        var message=event.data||{};
        if(message.requestId!==requestId)return;
        if(!message.success){
          var e=new Error(message.error||'ZIP-Verarbeitung fehlgeschlagen.');
          e.name=message.errorName||'Error';
          finish(e);
          return;
        }
        finish(null,message.result);
      };
      worker.onerror=function(event){
        finish(new Error(event.message||'ZIP-Worker ist fehlgeschlagen.'));
      };
      try{
        var data=Object.assign({type:type,requestId:requestId},payload||{});
        worker.postMessage(data);
      }catch(e){finish(e);}
    });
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

  async function exportProject(payload,getRecord){
    if(!payload||payload.app!==APP_ID||payload.formatVersion!==FORMAT_VERSION||
       !payload.project||!Array.isArray(payload.project.audioAssets)){
      error('Das aktuelle Projekt hat ein nicht unterstütztes Format.');
    }
    if(typeof getRecord!=='function')error('Lokaler Audiozugriff wurde nicht bereitgestellt.');
    var assets=payload.project.audioAssets;
    if(assets.length>MAX_ASSET_COUNT)error('Maximal 200 Audio-Dateien pro Projekt.');
    var prepared=[],total=0,ids=new Set();
    for(var i=0;i<assets.length;i++){
      var asset=assets[i];
      if(!asset||typeof asset.id!=='string'||!asset.id||ids.has(asset.id))error('Projekt enthält ungültige oder doppelte Audio-IDs.');
      ids.add(asset.id);
      if(!Number.isInteger(Number(asset.size))||Number(asset.size)<44||Number(asset.size)>MAX_ASSET_BYTES) {
        error('Audio-Dateigröße überschreitet 20 MiB: '+String(asset.name||asset.id));
      }
      total+=Number(asset.size);
      if(total>MAX_TOTAL_MEDIA_BYTES)error('Audio-Gesamtgröße überschreitet 80 MiB.');
      var record=await getRecord(asset.id);
      var blob=asBlob(record,asset);
      if(record.name!==asset.name||Number(record.size)!==Number(asset.size)) {
        error('Lokale Audio-Metadaten stimmen nicht mit dem Projekt überein: '+asset.name);
      }
      prepared.push({
        id:asset.id,
        name:asset.name,
        type:asset.type||record.type||'application/octet-stream',
        size:Number(asset.size),
        duration:Number(asset.duration),
        channels:Number(asset.channels),
        sampleRate:Number(asset.sampleRate),
        blob:blob
      });
      // Drop the IndexedDB record (which may hold an ArrayBuffer copy) before
      // retrieving the next asset. The ZIP worker receives Blob references.
      record=null;
    }
    var result=await request('export',{payload:payload,assets:prepared});
    if(!result||!(result.archive instanceof Blob)||result.archive.size>MAX_ARCHIVE_BYTES) {
      error('ZIP-Export hat kein gültiges Archiv zurückgegeben.');
    }
    return result;
  }

  async function importProject(file){
    if(!(file instanceof Blob)||file.size<22||file.size>MAX_ARCHIVE_BYTES) {
      error('ZIP-Datei fehlt, ist beschädigt oder überschreitet 96 MiB.');
    }
    return request('import',{file:file});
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
