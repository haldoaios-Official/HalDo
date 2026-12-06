(function(global){
  'use strict';
  var H=global.HalDo=global.HalDo||{};
  if(H.HumanAtlasAdapter)return;

  var SOURCE_REPOSITORY='slorksmo/Human-Atlas';
  var SOURCE_REVISION='5bb5713aab18d7fe9380c3339eb09f173491ea06';
  var SOURCE_BASE='https://raw.githubusercontent.com/'+SOURCE_REPOSITORY+'/'+SOURCE_REVISION+'/public/models/';
  var ALLOWED_SYSTEMS=new Set([
    'skeletal','sensory','nervous','connective','muscular','arterial','cardiac',
    'endocrine','venous','digestive','respiratory','lymphatic','integumentary',
    'reproductive','urinary','brain','pregnancy','borrowed','donor-muscle'
  ]);
  var EDITIONS=Object.freeze({
    male:Object.freeze({
      sex:'male',manifest:'atlas.json',chunkPrefix:'body-',dataset:'BodyParts3D 4.0',
      manifestSource:'BodyParts3D',manifestVersion:'BodyParts3D 4.0',
      attribution:'BodyParts3D, © The Database Center for Life Science.',
      licence:'CC BY 4.0',
      licenceUrl:'https://creativecommons.org/licenses/by/4.0/',
      sourceCreditUrl:'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html',
      downloadUrl:'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
      publicationUrl:'https://academic.oup.com/nar/article/37/suppl_1/D782/1000752',
      scope:'Adult male reference anatomy · 2,234 source meshes and 3,432 concepts.',
      limits:'Whole-body reference from BodyParts3D 4.0. The edition is a source reference model; its declared physical unit is not supplied in the manifest.'
    }),
    female:Object.freeze({
      sex:'female',manifest:'atlas-female.json',chunkPrefix:'female-',dataset:'Human Reference Atlas female v1.10',
      manifestSource:'https://lod.humanatlas.io/ref-organ/united-female/v1.10',
      manifestVersion:'Human Reference Atlas female v1.10',
      attribution:'3D Reference Organ Set for Female v1.10 by Kristen Browne and Heidi Schlehlein, HuBMAP Human Reference Atlas, built on the Visible Human Dataset of the U.S. National Library of Medicine. Leg muscles are from the Visible Human Female lower-extremity set of Andreassen and colleagues.',
      licence:'CC BY 4.0',
      licenceUrl:'https://creativecommons.org/licenses/by/4.0/',
      sourceCreditUrl:'https://humanatlas.io/3d-reference-library',
      downloadUrl:'https://humanatlas.io/3d-reference-library',
      publicationUrl:'https://doi.org/10.1038/s41597-022-01905-2',
      scope:'Whole-body surface with selected organs. Skeletal and muscular coverage is partial.',
      limits:'The source assembly contains 1,220 meshes, including 180 male-derived borrowed bones and 76 donor lower-limb muscles. It is not a complete independent female skeleton or an independently sampled full muscular system. Source systems labelled borrowed, donor-muscle and pregnancy must remain identifiable.'
    })
  });

  function fail(message){throw new Error('HalDo Human Atlas: '+message);}
  function finiteNumber(value){return typeof value==='number'&&Number.isFinite(value);}
  function assertEdition(edition){
    if(typeof edition!=='string'||!Object.prototype.hasOwnProperty.call(EDITIONS,edition))
      throw new RangeError('Unbekannte Human-Atlas-Edition: '+String(edition));
    return EDITIONS[edition];
  }
  function safePartId(id){
    return typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(id);
  }
  function validateBounds(bounds){
    if(!Array.isArray(bounds)||bounds.length!==2||!bounds.every(function(v){
      return Array.isArray(v)&&v.length===3&&v.every(finiteNumber);
    }))return false;
    return bounds[0].every(function(v,i){return v<=bounds[1][i];});
  }
  function partRanges(part){
    return [
      {kind:'positions',start:part.positions,end:part.positions+part.vertexCount*3*4,alignment:4},
      {kind:'normals',start:part.normals,end:part.normals+part.vertexCount*3*2,alignment:2},
      {kind:'indices',start:part.indices,end:part.indices+part.indexCount*4,alignment:4}
    ];
  }
  function validateManifest(manifest,edition){
    var config=assertEdition(edition);
    if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))fail('Manifest fehlt oder ist ungültig.');
    if(manifest.sex!==config.sex)fail('Das Manifest gehört zu einer anderen Referenz-Edition.');
    if(manifest.version!==config.manifestVersion)fail('Unerwartete Human-Atlas-Version: '+String(manifest.version)+'.');
    if(manifest.source!==config.manifestSource)fail('Unerwartete Human-Atlas-Quelle: '+String(manifest.source)+'.');
    if(!Array.isArray(manifest.parts)||!manifest.parts.length)fail('Manifest enthält keine Mesh-Teile.');
    if(!Array.isArray(manifest.concepts)||!manifest.concepts.length)fail('Manifest enthält keine anatomischen Konzepte.');
    if(!Array.isArray(manifest.chunks)||manifest.chunks.length!==15)fail('Die gepinnte Edition muss exakt 15 Geometrie-Chunks referenzieren.');
    var chunkPrefix=config.chunkPrefix;
    manifest.chunks.forEach(function(chunk,index){
      var expected='/models/'+chunkPrefix+index+'.bin';
      var expectedGzip=expected+'.gz';
      if(!chunk||chunk.url!==expected)fail('Unerwarteter Chunk-Pfad an Position '+index+'.');
      if(!Number.isSafeInteger(chunk.bytes)||chunk.bytes<=0)fail('Ungültige Byte-Länge für '+expected+'.');
      if(chunk.gzip!==undefined&&chunk.gzip!==expectedGzip)fail('Unerwarteter Gzip-Pfad für '+expected+'.');
      if(chunk.gzipBytes!==undefined&&(!Number.isSafeInteger(chunk.gzipBytes)||chunk.gzipBytes<=0))fail('Ungültige Gzip-Byte-Länge für '+expected+'.');
    });
    var partIds=new Set(),partById=new Map(),ranges=manifest.chunks.map(function(){return [];});
    var triangleTotal=0;
    manifest.parts.forEach(function(part,index){
      if(!part||!safePartId(part.id))fail('Ungültige Struktur-ID an Part '+index+'.');
      if(partIds.has(part.id))fail('Doppelte Struktur-ID: '+part.id+'.');
      partIds.add(part.id);partById.set(part.id,part);
      if(typeof part.name!=='string'||!part.name.trim())fail('Strukturname fehlt: '+part.id+'.');
      if(typeof part.conceptId!=='string'||!part.conceptId.trim())fail('Concept-ID fehlt: '+part.id+'.');
      if(!ALLOWED_SYSTEMS.has(part.system))fail('Unbekanntes Organsystem '+String(part.system)+' bei '+part.id+'.');
      if(!Number.isSafeInteger(part.chunk)||part.chunk<0||part.chunk>=manifest.chunks.length)fail('Ungültiger Chunk-Index bei '+part.id+'.');
      if(!Number.isSafeInteger(part.vertexCount)||part.vertexCount<=0)fail('Ungültige Vertex-Anzahl bei '+part.id+'.');
      if(!Number.isSafeInteger(part.indexCount)||part.indexCount<=0||part.indexCount%3!==0)fail('Ungültige Triangle-Index-Anzahl bei '+part.id+'.');
      if(!validateBounds(part.bounds))fail('Ungültige Manifest-Bounds bei '+part.id+'.');
      var chunkBytes=manifest.chunks[part.chunk].bytes;
      partRanges(part).forEach(function(range){
        if(!Number.isSafeInteger(range.start)||range.start<0||range.start%range.alignment!==0)
          fail('Nicht ausgerichteter '+range.kind+'-Offset bei '+part.id+'.');
        if(!Number.isSafeInteger(range.end)||range.end>chunkBytes||range.end<=range.start)
          fail(range.kind+'-Bereich überschreitet Chunk-Grenzen bei '+part.id+'.');
        ranges[part.chunk].push({start:range.start,end:range.end,id:part.id,kind:range.kind});
      });
      triangleTotal+=part.indexCount/3;
    });
    ranges.forEach(function(list,chunkIndex){
      list.sort(function(a,b){return a.start-b.start||a.end-b.end;});
      for(var i=1;i<list.length;i++){
        if(list[i].start<list[i-1].end)
          fail('Überlappende Mesh-Attribute im Chunk '+chunkIndex+': '+list[i-1].id+' / '+list[i].id+'.');
      }
    });
    if(!Number.isSafeInteger(manifest.triangles)||triangleTotal!==manifest.triangles)
      fail('Die summierte Triangle-Zahl stimmt nicht mit dem Manifest überein.');
    var conceptIds=new Set();
    manifest.concepts.forEach(function(concept){
      if(!concept||typeof concept.id!=='string'||!concept.id||conceptIds.has(concept.id))
        fail('Fehlende oder doppelte Concept-ID.');
      conceptIds.add(concept.id);
      if(typeof concept.name!=='string'||!concept.name.trim()||!Array.isArray(concept.elements))
        fail('Ungültiger Konzept-Eintrag: '+concept.id+'.');
      concept.elements.forEach(function(id){
        if(!partById.has(id))fail('Konzept '+concept.id+' referenziert den unbekannten Part '+id+'.');
      });
    });
    manifest.parts.forEach(function(part){
      if(!conceptIds.has(part.conceptId))
        fail('Part '+part.id+' referenziert das unbekannte Konzept '+part.conceptId+'.');
    });
    return Object.freeze({
      edition:edition,partCount:manifest.parts.length,conceptCount:manifest.concepts.length,
      chunkCount:manifest.chunks.length,triangles:triangleTotal
    });
  }
  function computeBounds(positions){
    var lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(var i=0;i<positions.length;i+=3){
      for(var axis=0;axis<3;axis++){
        var value=positions[i+axis];
        if(!Number.isFinite(value))fail('Die Positionsdaten enthalten einen nicht-endlichen Wert.');
        if(value<lo[axis])lo[axis]=value;
        if(value>hi[axis])hi[axis]=value;
      }
    }
    return [lo,hi];
  }
  function compareBounds(actual,expected,tolerance){
    tolerance=tolerance||1e-5;
    for(var axis=0;axis<3;axis++){
      if(Math.abs(actual[0][axis]-expected[0][axis])>tolerance||
         Math.abs(actual[1][axis]-expected[1][axis])>tolerance)return false;
    }
    return true;
  }
  function decodePart(buffer,part,chunkBytes){
    if(!(buffer instanceof ArrayBuffer))fail('Chunk muss als ArrayBuffer vorliegen.');
    if(!part||!safePartId(part.id))fail('Ungültiger oder fehlender Part-Eintrag.');
    if(buffer.byteLength!==chunkBytes)fail('Chunk-Länge weicht von der Manifest-Länge ab.');
    partRanges(part).forEach(function(range){
      if(range.start%range.alignment!==0||range.end>buffer.byteLength)fail('Mesh-Attribut außerhalb des geprüften Chunks: '+part.id+'.');
    });
    var positions=new Float32Array(buffer,part.positions,part.vertexCount*3).slice();
    var normals=new Int16Array(buffer,part.normals,part.vertexCount*3).slice();
    var indices=new Uint32Array(buffer,part.indices,part.indexCount).slice();
    var bounds=computeBounds(positions);
    if(!compareBounds(bounds,part.bounds))fail('Die aus den Vertices berechneten Bounds weichen von den Manifest-Bounds ab: '+part.id+'.');
    for(var i=0;i<indices.length;i++)if(indices[i]>=part.vertexCount)fail('Index außerhalb der Vertex-Anzahl bei '+part.id+'.');
    return Object.freeze({
      positions:positions,normals:normals,indices:indices,bounds:bounds,
      vertexCount:part.vertexCount,indexCount:part.indexCount
    });
  }
  function createGeometry(THREE,decoded,part,edition){
    if(!THREE||typeof THREE.BufferGeometry!=='function'||typeof THREE.BufferAttribute!=='function')
      fail('Three.js BufferGeometry/BufferAttribute sind nicht verfügbar.');
    var geometry=new THREE.BufferGeometry();
    try{
      geometry.setAttribute('position',new THREE.BufferAttribute(decoded.positions,3));
      geometry.setAttribute('normal',new THREE.BufferAttribute(decoded.normals,3,true));
      geometry.setIndex(new THREE.BufferAttribute(decoded.indices,1));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      geometry.userData=geometry.userData||{};
      geometry.userData.humanAtlas={
        edition:edition,partId:part.id,name:part.name,conceptId:part.conceptId,
        system:part.system,sourceRepository:SOURCE_REPOSITORY,sourceRevision:SOURCE_REVISION,
        dataset:EDITIONS[edition].dataset,scope:EDITIONS[edition].scope,limits:EDITIONS[edition].limits,
        licence:EDITIONS[edition].licence,licenceUrl:EDITIONS[edition].licenceUrl,attribution:EDITIONS[edition].attribution,
        sourceCreditUrl:EDITIONS[edition].sourceCreditUrl,publicationUrl:EDITIONS[edition].publicationUrl,
        coordinateFrame:'original_source_manifest_coordinates',units:'not_declared',
        perPartTransformApplied:false,manifestBounds:part.bounds
      };
      return geometry;
    }catch(error){geometry.dispose();throw error;}
  }
  async function fetchManifest(edition,options){
    var config=assertEdition(edition),fetchImpl=options&&options.fetchImpl||global.fetch;
    if(typeof fetchImpl!=='function')fail('Fetch API ist nicht verfügbar.');
    var url=SOURCE_BASE+config.manifest;
    var response=await fetchImpl(url,{mode:'cors',credentials:'omit',cache:'force-cache',signal:options&&options.signal});
    if(!response||!response.ok)fail('Manifest konnte nicht geladen werden: '+url+'.');
    var manifest=await response.json();
    validateManifest(manifest,edition);
    return manifest;
  }
  function isGzip(buffer){
    return buffer.byteLength>2&&new Uint8Array(buffer,0,2)[0]===0x1f&&new Uint8Array(buffer,0,2)[1]===0x8b;
  }
  async function decodeChunkResponse(response,chunk,compressed){
    if(!response||!response.ok)fail('Ein Human-Atlas-Chunk konnte nicht geladen werden.');
    var payload=await response.arrayBuffer();
    if(payload.byteLength===chunk.bytes)return payload;
    if(compressed&&isGzip(payload)){
      if(typeof global.DecompressionStream!=='function')fail('Browser unterstützt kein Gzip-Decoding; verwende den Raw-Chunk.');
      var stream=new Blob([payload]).stream().pipeThrough(new global.DecompressionStream('gzip'));
      var result=await new Response(stream).arrayBuffer();
      if(result.byteLength===chunk.bytes)return result;
    }
    fail('Die dekodierte Chunk-Länge stimmt nicht mit dem Manifest überein.');
  }
  async function fetchChunk(edition,chunk,options){
    var config=assertEdition(edition),fetchImpl=options&&options.fetchImpl||global.fetch;
    var rawName=config.chunkPrefix+chunk.url.match(/(\d+)\.bin$/)[1]+'.bin';
    var rawUrl=SOURCE_BASE+rawName;
    if(chunk.gzip&&typeof global.DecompressionStream==='function'){
      var gzipUrl=SOURCE_BASE+rawName+'.gz';
      try{
        var compressed=await fetchImpl(gzipUrl,{mode:'cors',credentials:'omit',cache:'force-cache',signal:options&&options.signal});
        return await decodeChunkResponse(compressed,chunk,true);
      }catch(error){if(options&&options.signal&&options.signal.aborted)throw error;}
    }
    var raw=await fetchImpl(rawUrl,{mode:'cors',credentials:'omit',cache:'force-cache',signal:options&&options.signal});
    return decodeChunkResponse(raw,chunk,false);
  }
  async function loadPart(edition,partId,options){
    options=options||{};
    var config=assertEdition(edition);
    if(!safePartId(partId))throw new TypeError('Ungültige Human-Atlas-Struktur-ID.');
    var manifest=options.manifest||await fetchManifest(edition,options);
    validateManifest(manifest,edition);
    var part=manifest.parts.find(function(item){return item.id===partId;});
    if(!part)fail('Struktur '+partId+' existiert nicht in '+config.dataset+'.');
    var chunk=manifest.chunks[part.chunk];
    var buffer=options.chunkBuffer||await fetchChunk(edition,chunk,options);
    var decoded=decodePart(buffer,part,chunk.bytes);
    var geometry=options.THREE?createGeometry(options.THREE,decoded,part,edition):null;
    return {
      edition:edition,manifest:manifest,part:part,decoded:decoded,geometry:geometry,
      chunkBytes:chunk.bytes,chunkName:chunk.url.split('/').pop(),
      sourceRevision:SOURCE_REVISION,dataset:config.dataset,scope:config.scope,limits:config.limits,
      licence:config.licence,licenceUrl:config.licenceUrl,attribution:config.attribution,
      sourceCreditUrl:config.sourceCreditUrl,publicationUrl:config.publicationUrl
    };
  }
  H.HumanAtlasAdapter=Object.freeze({
    version:'1.0.0',sourceRepository:SOURCE_REPOSITORY,sourceRevision:SOURCE_REVISION,
    sourceBase:SOURCE_BASE,editions:EDITIONS,
    validateManifest:validateManifest,decodePart:decodePart,
    createGeometry:createGeometry,fetchManifest:fetchManifest,
    loadPart:loadPart
  });
})(typeof window!=='undefined'?window:globalThis);
