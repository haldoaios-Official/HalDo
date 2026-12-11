import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require=createRequire(import.meta.url);
const draco3dgltf=require('draco3dgltf');
const dracoModule=await draco3dgltf.createDecoderModule({});

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const template=JSON.parse(fs.readFileSync(
  path.join(ROOT,'models/registration/skull-c1-landmark-annotations.template.json'),
  'utf8'
));

assert.equal(template.schemaVersion,1);
assert.equal(template.source.units,'m');
assert.equal(template.target.units,'m');
assert.equal(template.source.unitEvidence,template.target.unitEvidence);
assert.match(template.source.unitEvidence,/Khronos glTF 2\.0 Specification §3\.4/);
assert.match(template.source.unitEvidence,/all linear distances are meters/i);
assert.match(template.source.unitEvidence,/not anatomical size calibration/i);

function inspectGlb(role){
  const asset=template[role];
  const file=path.join(ROOT,asset.assetPath);
  const bytes=fs.readFileSync(file);
  assert.ok(bytes.length>=20,role+' GLB must contain a complete header and JSON chunk.');
  assert.equal(bytes.readUInt32LE(0),0x46546c67,role+' GLB magic must be glTF.');
  assert.equal(bytes.readUInt32LE(4),2,role+' GLB container version must be 2.');
  assert.equal(bytes.readUInt32LE(8),bytes.length,role+' GLB declared length must match actual bytes.');
  const chunkLength=bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16),0x4e4f534a,role+' first GLB chunk must be JSON.');
  assert.ok(chunkLength>0&&20+chunkLength<=bytes.length,role+' JSON chunk length must fit the file.');
  const gltf=JSON.parse(bytes.subarray(20,20+chunkLength).toString('utf8').replace(/\u0000+$/,'').trim());
  assert.equal(gltf.asset?.version,'2.0',role+' glTF asset.version must be 2.0.');
  const gitBlobSha=crypto.createHash('sha1')
    .update(Buffer.from('blob '+bytes.length+String.fromCharCode(0)))
    .update(bytes)
    .digest('hex');
  assert.equal(gitBlobSha,asset.gitBlobSha,role+' bytes must match the exact template-pinned Git blob SHA.');
  return {role,path:asset.assetPath,bytes:bytes.length,gitBlobSha,containerVersion:2,assetVersion:gltf.asset.version,generator:gltf.asset.generator||null};
}

const source=inspectGlb('source');
const target=inspectGlb('target');
assert.notEqual(source.gitBlobSha,target.gitBlobSha);
assert.equal(template.landmarks.length,3);
assert.ok(template.landmarks.every(item=>item.sourceCoordinate===null&&item.targetCoordinate===null));
assert.ok(template.landmarks.every(item=>item.sourceMeasurementType===null&&item.targetMeasurementType===null));
assert.ok(template.landmarks.every(item=>item.sourceSurfaceHitCoordinate===null&&item.targetSurfaceHitCoordinate===null));
assert.ok(template.landmarks.every(item=>item.sourceSurfaceHitType===null&&item.targetSurfaceHitType===null));
assert.ok(template.landmarks.every(item=>item.correspondenceStatus==='pending_expert_confirmation'));
assert.equal(template.annotation.status,'pending');
assert.equal(template.application.allowed,false);


const regionalPlanPath=path.join(ROOT,'models/registration/adult-male-regional-joint-landmark-plan.json');
const regionalPlan=JSON.parse(fs.readFileSync(regionalPlanPath,'utf8'));
const catalogPath=path.join(ROOT,'models/skeleton-catalog.json');
const catalogBytes=fs.readFileSync(catalogPath);
const catalogGitBlobSha=crypto.createHash('sha1')
  .update(Buffer.from('blob '+catalogBytes.length+'\0'))
  .update(catalogBytes)
  .digest('hex');

const catalog=JSON.parse(catalogBytes.toString('utf8'));
assert.equal(catalog.entries.length,179,'The shared body-frame unit audit must cover all 179 catalogued GLB assets.');
assert.ok(catalog.profile.unit.startsWith('m under Khronos glTF 2.0 §3.4 for all 179'));
assert.match(catalog.profile.unitEvidence,/All 179 .*GLB container version 2/);
assert.ok(catalog.profile.unitEvidenceUrl.includes('registry.khronos.org/glTF/specs/2.0'));

const verifiedCatalogGlbs=[];
const catalogGeometryById=new Map();
const catalogNodeAuditById=new Map();
const catalogWorldBoundsById=new Map();
let catalogVertexTotal=0;
let catalogTriangleTotal=0;
let catalogPrimitiveTotal=0;
let catalogNodeTotal=0;
let catalogMeshNodeTotal=0;
let catalogMatrixNodeTotal=0;
let catalogTrsNodeTotal=0;
let catalogNegativeDeterminantMeshNodeTotal=0;
let catalogSingularMeshNodeTotal=0;
const reflectedMeshAssets=[];
let bodyFrameAssetCount=0;
let bodyFrameVertexInstanceTotal=0;
const bodyFrameBounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
let isolatedSkullBounds=null;
for(const entry of catalog.entries){
  const assetPath=entry.path.startsWith('./')?entry.path.slice(2):entry.path;
  const bytes=fs.readFileSync(path.join(ROOT,assetPath));
  assert.equal(bytes.length,entry.bytes,entry.id+' byte length must match the source catalog.');
  assert.ok(bytes.length>=20,entry.id+' GLB must contain a complete header and JSON chunk.');
  assert.equal(bytes.readUInt32LE(0),0x46546c67,entry.id+' GLB magic must be glTF.');
  assert.equal(bytes.readUInt32LE(4),2,entry.id+' GLB container version must be 2.');
  assert.equal(bytes.readUInt32LE(8),bytes.length,entry.id+' GLB declared length must match actual bytes.');
  let offset=12;
  let jsonChunk=null;
  let chunkIndex=0;
  while(offset+8<=bytes.length){
    const chunkLength=bytes.readUInt32LE(offset);
    const chunkType=bytes.readUInt32LE(offset+4);
    const start=offset+8;
    const end=start+chunkLength;
    assert.ok(end<=bytes.length,entry.id+' GLB chunk '+chunkIndex+' must fit the file.');
    if(chunkIndex===0)assert.equal(chunkType,0x4e4f534a,entry.id+' first GLB chunk must be JSON.');
    if(chunkType===0x4e4f534a){
      assert.equal(jsonChunk,null,entry.id+' GLB must not contain duplicate JSON chunks.');
      jsonChunk=bytes.subarray(start,end);
    }
    offset=end;
    chunkIndex++;
  }
  assert.equal(offset,bytes.length,entry.id+' GLB chunks must consume the declared file length.');
  assert.ok(jsonChunk,entry.id+' GLB must contain a JSON chunk.');
  const gltf=JSON.parse(jsonChunk.toString('utf8').replaceAll(String.fromCharCode(0),'').trim());
  assert.equal(gltf.asset?.version,'2.0',entry.id+' glTF asset.version must be 2.0.');
  const gitBlobSha=crypto.createHash('sha1')
    .update(Buffer.from('blob '+bytes.length+String.fromCharCode(0)))
    .update(bytes)
    .digest('hex');
  assert.equal(gitBlobSha,entry.fileSha,entry.id+' exact GLB bytes must match its catalog-pinned Git blob SHA.');
  // Audit the full glTF node graph and each mesh instance's composed column-major world matrix.
  const nodeAudit=inspectNodeTransformHierarchy(gltf,entry.id);
  catalogNodeAuditById.set(entry.id,nodeAudit);
  catalogNodeTotal+=nodeAudit.nodeCount;
  catalogMeshNodeTotal+=nodeAudit.meshNodeCount;
  catalogMatrixNodeTotal+=nodeAudit.explicitMatrixNodeCount;
  catalogTrsNodeTotal+=nodeAudit.explicitTrsNodeCount;
  catalogNegativeDeterminantMeshNodeTotal+=nodeAudit.negativeDeterminantMeshNodeCount;
  catalogSingularMeshNodeTotal+=nodeAudit.singularMeshNodeCount;
  if(nodeAudit.negativeDeterminantMeshNodeCount>0)reflectedMeshAssets.push(entry.id);
  // Decode the actual mesh geometry for every catalogue entry, not only the 20 regional-plan assets.
  assert.equal(gltf.skins?.length??0,0,entry.id+' source bone GLB must not require skin deformation for static world-bound auditing.');
  assert.equal(gltf.animations?.length??0,0,entry.id+' source bone GLB must not require animation sampling for static world-bound auditing.');
  const geometry=inspectMeshGeometry(bytes,gltf,entry.id);
  assert.ok(geometry.primitiveCount>0,entry.id+' must contain decoded mesh primitives.');
  assert.ok(geometry.vertexCount>0&&geometry.triangleCount>0,entry.id+' must contain non-empty triangle geometry.');
  for(const value of [...geometry.bounds.min,...geometry.bounds.max])assert.ok(Number.isFinite(value),entry.id+' decoded local mesh-geometry bounds must be finite.');
  const worldBounds=computeMeshWorldBounds(nodeAudit,geometry,entry.id);
  for(const value of [...worldBounds.min,...worldBounds.max,...worldBounds.extent])assert.ok(Number.isFinite(value),entry.id+' node-transformed source-coordinate bounds must be finite.');
  catalogWorldBoundsById.set(entry.id,worldBounds);
  if(entry.coordinateFrame==='local-unregistered'){
    assert.equal(entry.id,'skull','Only the separately catalogued skull may use the local-unregistered source frame.');
    isolatedSkullBounds=worldBounds;
  }else{
    bodyFrameAssetCount++;
    bodyFrameVertexInstanceTotal+=worldBounds.vertexInstanceCount;
    worldBounds.min.forEach((value,axis)=>{bodyFrameBounds.min[axis]=Math.min(bodyFrameBounds.min[axis],value);});
    worldBounds.max.forEach((value,axis)=>{bodyFrameBounds.max[axis]=Math.max(bodyFrameBounds.max[axis],value);});
  }
  catalogGeometryById.set(entry.id,geometry);
  catalogVertexTotal+=geometry.vertexCount;
  catalogTriangleTotal+=geometry.triangleCount;
  catalogPrimitiveTotal+=geometry.primitiveCount;
  verifiedCatalogGlbs.push({id:entry.id,path:assetPath,bytes:bytes.length,gitBlobSha,containerVersion:2,assetVersion:gltf.asset.version,nodeAudit,geometry,worldBounds});

}
assert.equal(verifiedCatalogGlbs.length,179);
assert.equal(catalogGeometryById.size,179,'Every one of the 179 catalogued GLBs must have a decoded geometry report.');
assert.equal(catalogNodeAuditById.size,179,'Every one of the 179 catalogued GLBs must have a node-transform audit.');
assert.equal(catalogWorldBoundsById.size,179,'Every one of the 179 catalogued GLBs must have node-transformed decoded vertex bounds.');
assert.ok(catalogVertexTotal>0&&catalogTriangleTotal>0&&catalogPrimitiveTotal>0);
assert.ok(catalogNodeTotal>0&&catalogMeshNodeTotal>0);
assert.equal(catalogSingularMeshNodeTotal,0,'No catalogued mesh node may collapse its 3D geometry with a singular world transform.');
assert.equal(bodyFrameAssetCount,178,'Exactly 178 catalog assets must belong to the shared source-body frame.');
assert.ok(isolatedSkullBounds,'The skull must have separate local source-coordinate bounds.');
assert.ok(bodyFrameVertexInstanceTotal>0);
assert.ok([...bodyFrameBounds.min,...bodyFrameBounds.max].every(Number.isFinite));
assert.equal(regionalPlan.schemaVersion,1);
assert.equal(regionalPlan.status,'annotation_pending_no_coordinates_or_registration');
assert.equal(regionalPlan.sourceSnapshot.catalogGitBlobSha,catalogGitBlobSha);
assert.equal(regionalPlan.sourceSnapshot.profileId,catalog.profile.id);
assert.equal(regionalPlan.sourceSnapshot.coordinateFrame,catalog.profile.coordinateFrame);
assert.equal(regionalPlan.sourceSnapshot.unitStatement,catalog.profile.unit);
assert.equal(regionalPlan.sourceSnapshot.unitEvidenceUrl,catalog.profile.unitEvidenceUrl);
assert.match(regionalPlan.sourceSnapshot.unitStatement,/^m under Khronos glTF 2\.0 §3\.4 /);
assert.match(regionalPlan.sourceSnapshot.unitStatement,/format-unit evidence only/);
assert.match(regionalPlan.sourceSnapshot.unitEvidenceUrl,/registry\.khronos\.org\/glTF\/specs\/2\.0/);
assert.equal(regionalPlan.safeguards.applicationAllowed,false);
assert.equal(regionalPlan.assets.length,20);
const plannedAssetIds=new Set();
for(const asset of regionalPlan.assets){
  assert.ok(!plannedAssetIds.has(asset.id),'Regional plan asset IDs must be unique.');
  plannedAssetIds.add(asset.id);
  const catalogEntry=catalog.entries.find(entry=>entry.id===asset.id);
  assert.ok(catalogEntry,'Every regional asset must exist in the source skeleton catalog: '+asset.id);
  assert.equal(asset.path,catalogEntry.path.replace(/^\.\//,''));
  assert.equal(asset.bytes,catalogEntry.bytes);
  assert.equal(asset.gitBlobSha,catalogEntry.fileSha);
  assert.equal(asset.coordinateFrame,catalogEntry.coordinateFrame||catalog.profile.coordinateFrame);
  const bytes=fs.readFileSync(path.join(ROOT,asset.path));
  assert.equal(bytes.length,asset.bytes,asset.id+' byte length must match catalog.');
  assert.equal(bytes.readUInt32LE(0),0x46546c67,asset.id+' must have GLB magic.');
  assert.equal(bytes.readUInt32LE(4),2,asset.id+' must be GLB container v2.');
  assert.equal(bytes.readUInt32LE(8),bytes.length,asset.id+' declared GLB length must match bytes.');
  const chunkLength=bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16),0x4e4f534a,asset.id+' first GLB chunk must be JSON.');
  assert.ok(chunkLength>0&&20+chunkLength<=bytes.length,asset.id+' JSON chunk must fit.');
  const gltf=JSON.parse(bytes.subarray(20,20+chunkLength).toString('utf8').replace(/\u0000+$/,'').trim());
  assert.equal(gltf.asset?.version,'2.0',asset.id+' glTF asset.version must be 2.0.');
  const geometry=catalogGeometryById.get(asset.id);
  assert.ok(geometry&&geometry.vertexCount>0&&geometry.triangleCount>0,asset.id+' must have a previously decoded catalogue geometry report.');
  const blobSha=crypto.createHash('sha1')
    .update(Buffer.from('blob '+bytes.length+String.fromCharCode(0)))
    .update(bytes)
    .digest('hex');
  assert.equal(blobSha,asset.gitBlobSha,asset.id+' exact bytes must match catalog Git blob SHA.');
}

console.log('SOURCE-SPACE BOUNDS FOR THE 20 REGIONAL JOINT ASSETS (m; decoded vertices after exact stored GLB node transforms):');
for(const asset of regionalPlan.assets){
  const bounds=catalogWorldBoundsById.get(asset.id);
  assert.ok(bounds,asset.id+' must have decoded node-transformed source-space bounds.');
  assert.equal(asset.coordinateFrame,catalog.profile.coordinateFrame,
    asset.id+' must remain in the shared source-body coordinate frame.');
  assert.ok(bounds.vertexInstanceCount>0,asset.id+' must contain source vertex instances.');
  for(let axis=0;axis<3;axis++){
    assert.ok(bounds.min[axis]<bounds.max[axis],
      asset.id+' must have a positive non-collapsed source-space extent on axis '+axis+'.');
    assert.ok(bounds.min[axis]>=bodyFrameBounds.min[axis]-1e-12,
      asset.id+' minimum must remain inside the measured shared body-frame envelope.');
    assert.ok(bounds.max[axis]<=bodyFrameBounds.max[axis]+1e-12,
      asset.id+' maximum must remain inside the measured shared body-frame envelope.');
  }
  console.log('SOURCE-BOUND '+asset.id+
    ' | path='+asset.path+
    ' | gitBlobSha='+asset.gitBlobSha+
    ' | min(m)='+JSON.stringify(bounds.min)+
    ' | max(m)='+JSON.stringify(bounds.max)+
    ' | extent(m)='+JSON.stringify(bounds.extent)+
    ' | vertexInstances='+bounds.vertexInstanceCount);
}
console.log('SOURCE-SPACE BOUNDS LIMIT: measured vertex envelopes only; not anatomical landmarks, joint centres, articular patches or calibration. Stored GLB node transforms are preserved; no per-bone centering, scaling or reflection correction is applied.');

function decodeDracoPrimitive(binaryChunk,gltf,primitive,assetId){
  const extension=primitive.extensions?.KHR_draco_mesh_compression;
  assert.ok(extension,assetId+' Draco primitive must declare KHR_draco_mesh_compression.');
  const view=gltf.bufferViews?.[extension.bufferView];
  assert.ok(view,assetId+' Draco compressed bufferView must exist.');
  assert.equal(view.buffer??0,0,assetId+' Draco bufferView must use the embedded GLB buffer.');
  const start=view.byteOffset??0;
  const end=start+view.byteLength;
  assert.ok(start>=0&&end<=binaryChunk.length,assetId+' Draco compressed bytes must fit the BIN chunk.');
  const compressed=binaryChunk.subarray(start,end);
  const decoder=new dracoModule.Decoder();
  const decoderBuffer=new dracoModule.DecoderBuffer();
  const mesh=new dracoModule.Mesh();
  let positionData=null;
  let faceData=null;
  try{
    decoderBuffer.Init(new Int8Array(compressed.buffer,compressed.byteOffset,compressed.byteLength),compressed.byteLength);
    assert.equal(decoder.GetEncodedGeometryType(decoderBuffer),dracoModule.TRIANGULAR_MESH,assetId+' Draco payload must decode as a triangular mesh.');
    const status=decoder.DecodeBufferToMesh(decoderBuffer,mesh);
    assert.ok(status.ok(),assetId+' Draco decoder must successfully decode the mesh.');
    const vertexCount=mesh.num_points();
    const triangleCount=mesh.num_faces();
    assert.ok(vertexCount>0&&triangleCount>0,assetId+' Draco mesh must contain vertices and triangles.');
    const uniqueId=extension.attributes?.POSITION;
    assert.ok(Number.isInteger(uniqueId),assetId+' Draco extension must map POSITION to a unique attribute ID.');
    const attribute=decoder.GetAttributeByUniqueId(mesh,uniqueId);
    assert.ok(attribute,assetId+' Draco POSITION attribute must decode.');
    assert.equal(attribute.num_components(),3,assetId+' Draco POSITION must have three components.');
    positionData=new dracoModule.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(mesh,attribute,positionData);
    assert.equal(positionData.size(),vertexCount*3,assetId+' decoded Draco POSITION count must match vertices.');
    const positions=new Array(positionData.size());
    for(let i=0;i<positions.length;i++)positions[i]=positionData.GetValue(i);
    faceData=new dracoModule.DracoInt32Array();
    const indices=new Array(triangleCount*3);
    for(let face=0;face<triangleCount;face++){
      decoder.GetFaceFromMesh(mesh,face,faceData);
      for(let corner=0;corner<3;corner++)indices[face*3+corner]=faceData.GetValue(corner);
    }
    return {vertexCount,triangleCount,positions,indices};
  }finally{
    if(faceData)dracoModule.destroy(faceData);
    if(positionData)dracoModule.destroy(positionData);
    dracoModule.destroy(mesh);
    dracoModule.destroy(decoderBuffer);
    dracoModule.destroy(decoder);
  }
}

function inspectNodeTransformHierarchy(gltf,assetId){
  const nodes=gltf.nodes??[];
  const meshes=gltf.meshes??[];
  assert.ok(Array.isArray(nodes),assetId+' nodes must be an array.');
  assert.ok(Array.isArray(meshes),assetId+' meshes must be an array.');
  const parents=Array(nodes.length).fill(-1);
  let edgeCount=0;
  for(let parentIndex=0;parentIndex<nodes.length;parentIndex++){
    const children=nodes[parentIndex].children??[];
    assert.ok(Array.isArray(children),assetId+' node children must be an array.');
    const seenChildren=new Set();
    for(const childIndex of children){
      assert.ok(Number.isInteger(childIndex)&&childIndex>=0&&childIndex<nodes.length,assetId+' child node reference must be in range.');
      assert.notEqual(childIndex,parentIndex,assetId+' node cannot be its own child.');
      assert.ok(!seenChildren.has(childIndex),assetId+' node child references must be unique.');
      seenChildren.add(childIndex);
      assert.equal(parents[childIndex],-1,assetId+' glTF node may have only one parent.');
      parents[childIndex]=parentIndex;
      edgeCount++;
    }
  }

  const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  const multiply=(a,b)=>{
    const out=Array(16).fill(0);
    for(let column=0;column<4;column++){
      for(let row=0;row<4;row++){
        for(let k=0;k<4;k++)out[column*4+row]+=a[k*4+row]*b[column*4+k];
      }
    }
    return out;
  };
  const makeLocalMatrix=(node,nodeIndex)=>{
    if(node.matrix!==undefined){
      assert.equal(node.translation,undefined,assetId+' node '+nodeIndex+' cannot combine matrix with translation.');
      assert.equal(node.rotation,undefined,assetId+' node '+nodeIndex+' cannot combine matrix with rotation.');
      assert.equal(node.scale,undefined,assetId+' node '+nodeIndex+' cannot combine matrix with scale.');
      assert.ok(Array.isArray(node.matrix)&&node.matrix.length===16,assetId+' node matrix must contain 16 column-major values.');
      assert.ok(node.matrix.every(Number.isFinite),assetId+' node matrix values must be finite.');
      assert.ok(
        Math.abs(node.matrix[3])<=1e-8&&Math.abs(node.matrix[7])<=1e-8&&
        Math.abs(node.matrix[11])<=1e-8&&Math.abs(node.matrix[15]-1)<=1e-8,
        assetId+' node matrix must use an affine column-major transform.'
      );
      return [...node.matrix];
    }
    const translation=node.translation??[0,0,0];
    const rotation=node.rotation??[0,0,0,1];
    const scale=node.scale??[1,1,1];
    assert.ok(Array.isArray(translation)&&translation.length===3&&translation.every(Number.isFinite),assetId+' node translation must contain three finite values.');
    assert.ok(Array.isArray(rotation)&&rotation.length===4&&rotation.every(Number.isFinite),assetId+' node rotation must contain four finite quaternion values.');
    assert.ok(Array.isArray(scale)&&scale.length===3&&scale.every(Number.isFinite),assetId+' node scale must contain three finite values.');
    const [x,y,z,w]=rotation;
    const qLength=Math.hypot(x,y,z,w);
    assert.ok(qLength>0&&Math.abs(qLength-1)<=1e-4,assetId+' node rotation quaternion must be normalized.');
    const xx=x*x,yy=y*y,zz=z*z;
    const xy=x*y,xz=x*z,yz=y*z;
    const wx=w*x,wy=w*y,wz=w*z;
    const [sx,sy,sz]=scale;
    const [tx,ty,tz]=translation;
    return [
      (1-2*(yy+zz))*sx, 2*(xy+wz)*sx, 2*(xz-wy)*sx, 0,
      2*(xy-wz)*sy, (1-2*(xx+zz))*sy, 2*(yz+wx)*sy, 0,
      2*(xz+wy)*sz, 2*(yz-wx)*sz, (1-2*(xx+yy))*sz, 0,
      tx,ty,tz,1
    ];
  };
  const localMatrices=nodes.map((node,index)=>makeLocalMatrix(node,index));
  const worldMatrices=Array(nodes.length);
  const visiting=new Set();
  const resolveWorld=index=>{
    if(worldMatrices[index])return worldMatrices[index];
    assert.ok(!visiting.has(index),assetId+' node hierarchy must be acyclic.');
    visiting.add(index);
    const parent=parents[index];
    const world=parent===-1?localMatrices[index]:multiply(resolveWorld(parent),localMatrices[index]);
    assert.ok(world.every(Number.isFinite),assetId+' composed world matrix must be finite.');
    visiting.delete(index);
    worldMatrices[index]=world;
    return world;
  };
  for(let index=0;index<nodes.length;index++)resolveWorld(index);

  const scenes=gltf.scenes??[];
  const sceneIndex=gltf.scene??0;
  if(scenes.length)assert.ok(Number.isInteger(sceneIndex)&&sceneIndex>=0&&sceneIndex<scenes.length,assetId+' default scene index must be valid.');
  const roots=scenes.length?(scenes[sceneIndex].nodes??[]):nodes.map((_,index)=>index).filter(index=>parents[index]===-1);
  assert.ok(Array.isArray(roots),assetId+' default scene roots must be an array.');
  const activeNodes=new Set();
  const walk=index=>{
    assert.ok(Number.isInteger(index)&&index>=0&&index<nodes.length,assetId+' scene node must reference an existing node.');
    if(activeNodes.has(index))return;
    activeNodes.add(index);
    for(const child of nodes[index].children??[])walk(child);
  };
  for(const root of roots){
    assert.equal(parents[root],-1,assetId+' scene roots must not have a parent.');
    walk(root);
  }

  const meshNodeTransforms=[];
  for(let index=0;index<nodes.length;index++){
    const node=nodes[index];
    if(node.mesh===undefined)continue;
    assert.ok(Number.isInteger(node.mesh)&&node.mesh>=0&&node.mesh<meshes.length,assetId+' node mesh reference must be valid.');
    assert.ok(activeNodes.has(index),assetId+' mesh node must be reachable from the default scene.');
    const m=worldMatrices[index];
    const determinant=
      m[0]*(m[5]*m[10]-m[9]*m[6])-
      m[4]*(m[1]*m[10]-m[9]*m[2])+
      m[8]*(m[1]*m[6]-m[5]*m[2]);
    assert.ok(Number.isFinite(determinant),assetId+' mesh-node world determinant must be finite.');
    meshNodeTransforms.push({
      nodeIndex:index,
      nodeName:node.name??null,
      meshIndex:node.mesh,
      worldMatrix:m,
      determinant,
      negativeDeterminant:determinant< -1e-8,
      singular:Math.abs(determinant)<=1e-8
    });
  }
  assert.ok(meshNodeTransforms.length>0,assetId+' must expose at least one reachable mesh node.');
  return {
    nodeCount:nodes.length,
    meshCount:meshes.length,
    sceneCount:scenes.length,
    defaultSceneIndex:sceneIndex,
    activeSceneNodeCount:activeNodes.size,
    parentEdgeCount:edgeCount,
    explicitMatrixNodeCount:nodes.filter(node=>node.matrix!==undefined).length,
    explicitTrsNodeCount:nodes.filter(node=>node.translation!==undefined||node.rotation!==undefined||node.scale!==undefined).length,
    meshNodeCount:meshNodeTransforms.length,
    negativeDeterminantMeshNodeCount:meshNodeTransforms.filter(node=>node.negativeDeterminant).length,
    singularMeshNodeCount:meshNodeTransforms.filter(node=>node.singular).length,
    meshNodeTransforms
  };
}

const transformFixture=inspectNodeTransformHierarchy({
  nodes:[{children:[1],translation:[1,2,3]},{mesh:0,translation:[4,0,0],scale:[-1,1,1]}],
  meshes:[{}],
  scenes:[{nodes:[0]}],
  scene:0
},'synthetic-node-transform-fixture');
assert.equal(transformFixture.nodeCount,2);
assert.equal(transformFixture.meshNodeCount,1);
assert.equal(transformFixture.negativeDeterminantMeshNodeCount,1);
assert.equal(transformFixture.meshNodeTransforms[0].worldMatrix[12],5);
assert.equal(transformFixture.meshNodeTransforms[0].worldMatrix[13],2);
assert.equal(transformFixture.meshNodeTransforms[0].worldMatrix[14],3);

const halfRootTwo=Math.SQRT1_2;
const rotationFixture=inspectNodeTransformHierarchy({
  nodes:[
    {rotation:[0,0,halfRootTwo,halfRootTwo],children:[1]},
    {mesh:0,translation:[1,0,0]}
  ],
  meshes:[{}],
  scenes:[{nodes:[0]}],
  scene:0
},'synthetic-quaternion-rotation-fixture');
assert.ok(Math.abs(rotationFixture.meshNodeTransforms[0].worldMatrix[12])<=1e-10);
assert.ok(Math.abs(rotationFixture.meshNodeTransforms[0].worldMatrix[13]-1)<=1e-10);
assert.ok(Math.abs(rotationFixture.meshNodeTransforms[0].determinant-1)<=1e-10);

const matrixRotationFixture=inspectNodeTransformHierarchy({
  nodes:[
    {matrix:[0,1,0,0,-1,0,0,0,0,0,1,0,0,0,0,1],children:[1]},
    {mesh:0,translation:[1,0,0]}
  ],
  meshes:[{}],
  scenes:[{nodes:[0]}],
  scene:0
},'synthetic-explicit-matrix-fixture');
assert.ok(Math.abs(matrixRotationFixture.meshNodeTransforms[0].worldMatrix[12])<=1e-10);
assert.ok(Math.abs(matrixRotationFixture.meshNodeTransforms[0].worldMatrix[13]-1)<=1e-10);

const rotatedBoundsFixture=computeMeshWorldBounds(rotationFixture,{
  primitivePositions:[{meshIndex:0,positions:[1,0,0,-1,0,0,0,1,0]}]
},'synthetic-transformed-vertex-bounds-fixture');
const assertVectorAlmostEqual=(actual,expected,label)=>{
  assert.equal(actual.length,expected.length,label+' vector dimension must match.');
  for(let axis=0;axis<expected.length;axis++){
    assert.ok(Math.abs(actual[axis]-expected[axis])<=1e-10,
      label+' axis '+axis+' must match within 1e-10; actual='+actual[axis]+' expected='+expected[axis]);
  }
};
assertVectorAlmostEqual(rotatedBoundsFixture.min,[-1,0,0],'Rotated bounds minimum');
assertVectorAlmostEqual(rotatedBoundsFixture.max,[0,2,0],'Rotated bounds maximum');
assert.equal(rotatedBoundsFixture.vertexInstanceCount,3);

const mirroredBoundsFixture=computeMeshWorldBounds(transformFixture,{
  primitivePositions:[{meshIndex:0,positions:[0,0,0,1,2,3]}]
},'synthetic-mirrored-vertex-bounds-fixture');
assert.deepEqual(mirroredBoundsFixture.min,[4,2,3]);
assert.deepEqual(mirroredBoundsFixture.max,[5,4,6]);

assert.throws(()=>inspectNodeTransformHierarchy({
  nodes:[{children:[1]},{children:[0]}],meshes:[],scenes:[]
},'synthetic-cycle-fixture'),/acyclic/);
assert.throws(()=>inspectNodeTransformHierarchy({
  nodes:[{matrix:identityFixtureMatrix(),translation:[0,0,0],mesh:0}],meshes:[{}],scenes:[{nodes:[0]}],scene:0
},'synthetic-matrix-trs-fixture'),/cannot combine matrix with translation/);

function identityFixtureMatrix(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}

function computeMeshWorldBounds(nodeAudit,geometry,assetId){
  const primitivesByMesh=new Map();
  for(const primitive of geometry.primitivePositions){
    const values=primitivesByMesh.get(primitive.meshIndex)??[];
    values.push(primitive.positions);
    primitivesByMesh.set(primitive.meshIndex,values);
  }
  const min=[Infinity,Infinity,Infinity];
  const max=[-Infinity,-Infinity,-Infinity];
  let vertexInstanceCount=0;
  for(const node of nodeAudit.meshNodeTransforms){
    const primitives=primitivesByMesh.get(node.meshIndex)??[];
    assert.ok(primitives.length>0,assetId+' transformed mesh node must reference decoded primitive positions.');
    const m=node.worldMatrix;
    for(const positions of primitives){
      assert.equal(positions.length%3,0,assetId+' decoded POSITION buffer must contain VEC3 values.');
      for(let offset=0;offset<positions.length;offset+=3){
        const x=positions[offset],y=positions[offset+1],z=positions[offset+2];
        const w=m[3]*x+m[7]*y+m[11]*z+m[15];
        assert.ok(Number.isFinite(w)&&Math.abs(w-1)<=1e-8,assetId+' affine mesh-node transform must preserve homogeneous w=1.');
        const transformed=[
          m[0]*x+m[4]*y+m[8]*z+m[12],
          m[1]*x+m[5]*y+m[9]*z+m[13],
          m[2]*x+m[6]*y+m[10]*z+m[14]
        ];
        assert.ok(transformed.every(Number.isFinite),assetId+' node-transformed vertex coordinates must be finite.');
        transformed.forEach((value,axis)=>{
          min[axis]=Math.min(min[axis],value);
          max[axis]=Math.max(max[axis],value);
        });
        vertexInstanceCount++;
      }
    }
  }
  assert.ok(vertexInstanceCount>0,assetId+' must expose at least one node-transformed vertex instance.');
  return {min,max,extent:max.map((value,axis)=>value-min[axis]),vertexInstanceCount};
}

function inspectMeshGeometry(bytes,gltf,assetId){
  let offset=12;
  let jsonChunk=null;
  let binaryChunk=null;
  while(offset+8<=bytes.length){
    const length=bytes.readUInt32LE(offset);
    const type=bytes.readUInt32LE(offset+4);
    const start=offset+8;
    const end=start+length;
    assert.ok(end<=bytes.length,assetId+' GLB chunk must fit the file.');
    if(type===0x4e4f534a) jsonChunk=bytes.subarray(start,end);
    if(type===0x004e4942) binaryChunk=bytes.subarray(start,end);
    offset=end;
  }
  assert.ok(jsonChunk,assetId+' must contain a JSON chunk.');
  assert.ok(binaryChunk,assetId+' must contain a BIN chunk for mesh geometry.');
  const buffer=gltf.buffers?.[0];
  assert.ok(buffer,assetId+' must declare its embedded binary buffer.');
  assert.ok(buffer.byteLength<=binaryChunk.length,assetId+' declared buffer length must fit the BIN chunk.');
  let vertexCount=0;
  let triangleCount=0;
  let primitiveCount=0;
  const primitivePositions=[];
  const observedMin=[Infinity,Infinity,Infinity];
  const observedMax=[-Infinity,-Infinity,-Infinity];
  const componentBytes={5121:1,5123:2,5125:4,5126:4};
  const readComponent=(buffer,componentType,offset)=>{
    if(componentType===5121)return buffer.readUInt8(offset);
    if(componentType===5123)return buffer.readUInt16LE(offset);
    if(componentType===5125)return buffer.readUInt32LE(offset);
    if(componentType===5126)return buffer.readFloatLE(offset);
    throw new Error(assetId+' unsupported glTF component type '+componentType);
  };
  const getView=(viewIndex,label)=>{
    const view=gltf.bufferViews?.[viewIndex];
    assert.ok(view,label+' bufferView must exist.');
    assert.equal(view.buffer??0,0,label+' must use the embedded GLB buffer.');
    const start=view.byteOffset??0;
    const end=start+view.byteLength;
    assert.ok(start>=0&&end<=binaryChunk.length,label+' bufferView must fit the embedded BIN chunk.');
    return {view,start,end};
  };
  const readAccessor=(accessorIndex,expectedType)=>{
    const accessor=gltf.accessors?.[accessorIndex];
    assert.ok(accessor,assetId+' primitive accessor must exist.');
    assert.equal(accessor.type,expectedType,assetId+' accessor type must be '+expectedType+'.');
    const size=componentBytes[accessor.componentType];
    assert.ok(size,assetId+' accessor component type must be supported.');
    const components=expectedType==='VEC3'?3:1;
    const values=new Array(accessor.count);
    if(Number.isInteger(accessor.bufferView)){
      const {view,start}=getView(accessor.bufferView,assetId+' base accessor');
      const stride=view.byteStride??size*components;
      assert.ok(stride>=size*components,assetId+' accessor byteStride must fit its components.');
      const first=start+(accessor.byteOffset??0);
      const last=accessor.count?first+(accessor.count-1)*stride+size*components:first;
      assert.ok(first>=start&&last<=start+view.byteLength,assetId+' accessor data must fit its bufferView.');
      for(let i=0;i<accessor.count;i++){
        const at=first+i*stride;
        values[i]=Array.from({length:components},(_,axis)=>readComponent(binaryChunk,accessor.componentType,at+axis*size));
      }
    }else{
      // glTF 2.0 permits an accessor with no bufferView and no sparse
      // override; its elements are implicitly initialized to zero.
      for(let i=0;i<accessor.count;i++)values[i]=Array(components).fill(0);
    }
    if(accessor.sparse){
      const sparse=accessor.sparse;
      assert.ok(Number.isInteger(sparse.count)&&sparse.count>0&&sparse.count<=accessor.count,assetId+' sparse accessor count must be valid.');
      const indexType=sparse.indices?.componentType;
      assert.ok([5121,5123,5125].includes(indexType),assetId+' sparse indices must use an unsigned integer component type.');
      const indexSize=componentBytes[indexType];
      const indexView=getView(sparse.indices.bufferView,assetId+' sparse index');
      const indexStart=indexView.start+(sparse.indices.byteOffset??0);
      assert.ok(indexStart+sparse.count*indexSize<=indexView.end,assetId+' sparse index data must fit its bufferView.');
      const valueView=getView(sparse.values.bufferView,assetId+' sparse value');
      const valueStart=valueView.start+(sparse.values.byteOffset??0);
      assert.ok(valueStart+sparse.count*components*size<=valueView.end,assetId+' sparse value data must fit its bufferView.');
      let previous=-1;
      for(let i=0;i<sparse.count;i++){
        const target=readComponent(binaryChunk,indexType,indexStart+i*indexSize);
        assert.ok(target<accessor.count,assetId+' sparse index must reference an existing accessor element.');
        assert.ok(target>previous,assetId+' sparse indices must be strictly increasing.');
        previous=target;
        const at=valueStart+i*components*size;
        values[target]=Array.from({length:components},(_,axis)=>readComponent(binaryChunk,accessor.componentType,at+axis*size));
      }
    }
    return {accessor,componentBytes:size,components,read:index=>values[index]};
  };
  for(let meshIndex=0;meshIndex<(gltf.meshes??[]).length;meshIndex++){
    const mesh=gltf.meshes[meshIndex];
    for(const primitive of mesh.primitives??[]){
      const positionIndex=primitive.attributes?.POSITION;
      assert.ok(Number.isInteger(positionIndex),assetId+' every mesh primitive must expose POSITION geometry.');
      const positionAccessor=gltf.accessors?.[positionIndex];
      assert.ok(positionAccessor,assetId+' POSITION accessor must exist.');
      let positionCount=0;
      let elementCount=0;
      let positions=null;
      let primitiveIndices=null;
      let primitiveMin=[Infinity,Infinity,Infinity];
      let primitiveMax=[-Infinity,-Infinity,-Infinity];
      const dracoExtension=primitive.extensions?.KHR_draco_mesh_compression;
      if(dracoExtension){
        const decoded=decodeDracoPrimitive(binaryChunk,gltf,primitive,assetId);
        assert.equal(positionAccessor.type,'VEC3',assetId+' Draco POSITION accessor must be VEC3.');
        assert.equal(positionAccessor.componentType,5126,assetId+' Draco POSITION accessor must declare float32.');
        assert.equal(positionAccessor.count,decoded.vertexCount,assetId+' Draco decoded vertex count must match POSITION accessor.');
        positionCount=decoded.vertexCount;
        positions=decoded.positions;
        primitiveIndices=decoded.indices;
        for(let i=0;i<decoded.positions.length;i+=3){
          const xyz=decoded.positions.slice(i,i+3);
          assert.ok(xyz.every(Number.isFinite),assetId+' decoded Draco vertex coordinates must be finite.');
          xyz.forEach((value,axis)=>{
            primitiveMin[axis]=Math.min(primitiveMin[axis],value);
            primitiveMax[axis]=Math.max(primitiveMax[axis],value);
          });
        }
        const indexAccessor=gltf.accessors?.[primitive.indices];
        assert.ok(indexAccessor,assetId+' Draco index accessor must exist.');
        assert.equal(indexAccessor.type,'SCALAR',assetId+' Draco index accessor must be SCALAR.');
        assert.equal(indexAccessor.count,decoded.indices.length,assetId+' decoded Draco index count must match index accessor.');
        elementCount=decoded.indices.length;
        for(const value of decoded.indices)assert.ok(Number.isInteger(value)&&value>=0&&value<positionCount,assetId+' decoded Draco index must reference an existing vertex.');
      }else{
        const pos=readAccessor(positionIndex,'VEC3');
        assert.equal(pos.accessor.componentType,5126,assetId+' POSITION values must be float32.');
        positionCount=pos.accessor.count;
        positions=new Array(positionCount*3);
        for(let i=0;i<pos.accessor.count;i++){
          const xyz=pos.read(i);
          assert.ok(xyz.every(Number.isFinite),assetId+' vertex coordinates must be finite.');
          xyz.forEach((value,axis)=>{
            positions[i*3+axis]=value;
            primitiveMin[axis]=Math.min(primitiveMin[axis],value);
            primitiveMax[axis]=Math.max(primitiveMax[axis],value);
          });
        }
        if(Number.isInteger(primitive.indices)){
          const idx=readAccessor(primitive.indices,'SCALAR');
          assert.ok([5121,5123,5125].includes(idx.accessor.componentType),assetId+' index component type must be unsigned integer.');
          elementCount=idx.accessor.count;
          primitiveIndices=new Array(elementCount);
          for(let i=0;i<idx.accessor.count;i++){
            const value=idx.read(i)[0];
            assert.ok(Number.isInteger(value)&&value>=0&&value<positionCount,assetId+' every index must reference an existing vertex.');
            primitiveIndices[i]=value;
          }
        }else{
          elementCount=positionCount;
          primitiveIndices=Array.from({length:positionCount},(_,index)=>index);
        }
      }
      assert.ok(Array.isArray(positions)&&positions.length===positionCount*3,assetId+' each decoded primitive must retain its actual POSITION vertex values.');
      assert.ok(Array.isArray(primitiveIndices)&&primitiveIndices.length===elementCount,assetId+' each decoded primitive must retain its exact index sequence.');
      primitivePositions.push({meshIndex,positions,indices:primitiveIndices,mode:primitive.mode??4});
      if(Array.isArray(positionAccessor.min)&&Array.isArray(positionAccessor.max)){
        const tolerance=dracoExtension?1e-3:1e-5;
        for(let axis=0;axis<3;axis++){
          assert.ok(Math.abs(primitiveMin[axis]-positionAccessor.min[axis])<=tolerance,assetId+' decoded POSITION minimum must match accessor metadata within '+tolerance+'.');
          assert.ok(Math.abs(primitiveMax[axis]-positionAccessor.max[axis])<=tolerance,assetId+' decoded POSITION maximum must match accessor metadata within '+tolerance+'.');
        }
      }
      primitiveMin.forEach((value,axis)=>{observedMin[axis]=Math.min(observedMin[axis],value);});
      primitiveMax.forEach((value,axis)=>{observedMax[axis]=Math.max(observedMax[axis],value);});
      const mode=primitive.mode??4;
      if(mode===4){
        assert.equal(elementCount%3,0,assetId+' triangle-list element count must be divisible by three.');
        triangleCount+=elementCount/3;
      }else if(mode===5||mode===6){
        assert.ok(elementCount>=3,assetId+' triangle strip/fan must contain at least three elements.');
        triangleCount+=elementCount-2;
      }else{
        assert.fail(assetId+' contains a non-triangle primitive; this landmark audit expects triangle surfaces.');
      }
      vertexCount+=positionCount;
      primitiveCount++;
    }
  }
  assert.ok(primitiveCount>0,assetId+' must contain at least one decoded mesh primitive.');
  return {primitiveCount,vertexCount,triangleCount,bounds:{min:observedMin,max:observedMax},primitivePositions};
}



// Non-acceptance joint screening: compare actual decoded, node-transformed
// triangle surfaces using the source GLB world matrices exactly as stored.
// The metric is a sampled vertex-to-triangle upper bound, not an exact
// triangle/triangle distance and not evidence that the sampled patch is
// the anatomically correct articular surface.
function expandTriangleIndices(indices,mode,assetId){
  const triangles=[];
  if(mode===4){
    assert.equal(indices.length%3,0,assetId+' triangle-list indices must be divisible by three.');
    for(let i=0;i<indices.length;i+=3)triangles.push([indices[i],indices[i+1],indices[i+2]]);
  }else if(mode===5){
    assert.ok(indices.length>=3,assetId+' triangle strip must contain at least three indices.');
    for(let i=0;i<indices.length-2;i++){
      triangles.push(i%2===0
        ?[indices[i],indices[i+1],indices[i+2]]
        :[indices[i+1],indices[i],indices[i+2]]);
    }
  }else if(mode===6){
    assert.ok(indices.length>=3,assetId+' triangle fan must contain at least three indices.');
    for(let i=1;i<indices.length-1;i++)triangles.push([indices[0],indices[i],indices[i+1]]);
  }else{
    assert.fail(assetId+' non-triangle primitive cannot enter the joint surface screen.');
  }
  return triangles;
}
function pointSegmentDistanceSq(p,a,b){
  const ab=b.map((value,i)=>value-a[i]);
  const ap=p.map((value,i)=>value-a[i]);
  const denominator=ab.reduce((sum,value)=>sum+value*value,0);
  const t=denominator>0
    ?Math.max(0,Math.min(1,ap.reduce((sum,value,i)=>sum+value*ab[i],0)/denominator))
    :0;
  let result=0;
  for(let i=0;i<3;i++){
    const delta=p[i]-(a[i]+t*ab[i]);
    result+=delta*delta;
  }
  return result;
}
function pointTriangleDistanceSq(p,a,b,c){
  const ab=b.map((value,i)=>value-a[i]);
  const ac=c.map((value,i)=>value-a[i]);
  const cross=[
    ab[1]*ac[2]-ab[2]*ac[1],
    ab[2]*ac[0]-ab[0]*ac[2],
    ab[0]*ac[1]-ab[1]*ac[0]
  ];
  const areaSq=cross.reduce((sum,value)=>sum+value*value,0);
  const abSq=ab.reduce((sum,value)=>sum+value*value,0);
  const acSq=ac.reduce((sum,value)=>sum+value*value,0);
  const bcSq=c.reduce((sum,value,index)=>sum+(value-b[index])**2,0);
  const areaScale=Math.max(abSq*acSq,acSq*bcSq,bcSq*abSq);
  if(areaScale===0||areaSq<=Number.EPSILON*64*areaScale){
    return Math.min(
      pointSegmentDistanceSq(p,a,b),
      pointSegmentDistanceSq(p,b,c),
      pointSegmentDistanceSq(p,c,a)
    );
  }
  const dot=(u,v)=>u.reduce((sum,value,i)=>sum+value*v[i],0);
  const sub=(u,v)=>u.map((value,i)=>value-v[i]);
  const ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return dot(ap,ap);
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return dot(bp,bp);
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0){
    const v=d1/(d1-d3),q=a.map((value,i)=>value+v*ab[i]);
    const delta=sub(p,q);return dot(delta,delta);
  }
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return dot(cp,cp);
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0){
    const w=d2/(d2-d6),q=a.map((value,i)=>value+w*ac[i]);
    const delta=sub(p,q);return dot(delta,delta);
  }
  const va=d3*d6-d5*d4;
  if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){
    const edge=c.map((value,i)=>value-b[i]);
    const w=(d4-d3)/((d4-d3)+(d5-d6));
    const q=b.map((value,i)=>value+w*edge[i]);
    const delta=sub(p,q);return dot(delta,delta);
  }
  const denominator=1/(va+vb+vc);
  const v=vb*denominator,w=vc*denominator;
  const point=a.map((value,i)=>value+v*ab[i]+w*ac[i]);
  const delta=sub(p,point);return dot(delta,delta);
}
assert.ok(Math.abs(pointTriangleDistanceSq([0.25,0.25,1],[0,0,0],[1,0,0],[0,1,0])-1)<1e-12,
  'Point-to-triangle interior distance must be exact for the planar unit fixture.');
assert.ok(Math.abs(pointTriangleDistanceSq([0.25e-6,0.25e-6,1e-6],[0,0,0],[1e-6,0,0],[0,1e-6,0])-1e-12)<1e-24,
  'Small but non-degenerate triangles must retain point-to-face distance instead of falling back to edge distances.');
assert.ok(Math.abs(pointTriangleDistanceSq([2,0,0],[0,0,0],[1,0,0],[0,1,0])-1)<1e-12,
  'Point-to-triangle edge distance must be exact for the planar unit fixture.');
assert.ok(Math.abs(pointTriangleDistanceSq([0,0,1],[0,0,0],[1,0,0],[2,0,0])-1)<1e-12,
  'Degenerate triangles must fall back to their finite edge distance.');
assert.deepEqual(expandTriangleIndices([0,1,2,3],5,'fixture'),[[0,1,2],[2,1,3]],
  'Triangle-strip expansion must preserve alternating winding.');
assert.deepEqual(expandTriangleIndices([0,1,2,3],6,'fixture'),[[0,1,2],[0,2,3]],
  'Triangle-fan expansion must preserve its source vertex order.');

function segmentSegmentDistanceSq(p0,p1,q0,q1){
  const u=p1.map((value,i)=>value-p0[i]);
  const v=q1.map((value,i)=>value-q0[i]);
  const w=p0.map((value,i)=>value-q0[i]);
  const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0);
  const a=dot(u,u),b=dot(u,v),c=dot(v,v),d=dot(u,w),e=dot(v,w);
  const clamp=value=>Math.max(0,Math.min(1,value));
  let sc=0,tc=0;
  if(a===0&&c===0){
    sc=0;tc=0;
  }else if(a===0){
    sc=0;tc=clamp(e/c);
  }else if(c===0){
    tc=0;sc=clamp(-d/a);
  }else{
    const denominator=a*c-b*b;
    const parallelThreshold=Number.EPSILON*64*a*c;
    if(denominator<=parallelThreshold){
      // For parallel/near-parallel finite segments, the minimum is attained
      // by at least one endpoint projected onto the opposite segment.
      return Math.min(
        pointSegmentDistanceSq(p0,q0,q1),
        pointSegmentDistanceSq(p1,q0,q1),
        pointSegmentDistanceSq(q0,p0,p1),
        pointSegmentDistanceSq(q1,p0,p1)
      );
    }
    sc=clamp((b*e-c*d)/denominator);
    tc=(b*sc+e)/c;
    if(tc<0){
      tc=0;sc=clamp(-d/a);
    }else if(tc>1){
      tc=1;sc=clamp((b-d)/a);
    }
  }
  let distanceSq=0;
  for(let axis=0;axis<3;axis++){
    const delta=(p0[axis]+sc*u[axis])-(q0[axis]+tc*v[axis]);
    distanceSq+=delta*delta;
  }
  return distanceSq;
}
function segmentIntersectsTriangle(p0,p1,triangle){
  const sub=(a,b)=>a.map((value,i)=>value-b[i]);
  const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0);
  const cross=(a,b)=>[
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
  ];
  const direction=sub(p1,p0),edge1=sub(triangle.b,triangle.a),edge2=sub(triangle.c,triangle.a);
  const pvec=cross(direction,edge2),determinant=dot(edge1,pvec);
  const determinantScale=Math.sqrt(dot(direction,direction)*dot(edge1,edge1)*dot(edge2,edge2));
  if(determinantScale===0||Math.abs(determinant)<=Number.EPSILON*32*determinantScale)return null;
  const inverse=1/determinant,tvec=sub(p0,triangle.a);
  const u=dot(tvec,pvec)*inverse;
  const epsilon=1e-12;
  if(u< -epsilon||u>1+epsilon)return null;
  const qvec=cross(tvec,edge1);
  const v=dot(direction,qvec)*inverse;
  if(v< -epsilon||u+v>1+epsilon)return null;
  const rawSegmentT=dot(edge2,qvec)*inverse;
  if(rawSegmentT< -epsilon||rawSegmentT>1+epsilon)return null;
  const segmentT=Math.max(0,Math.min(1,rawSegmentT));
  const point=direction.map((value,axis)=>p0[axis]+segmentT*value);
  return {
    point,
    segmentT,
    rawSegmentT,
    barycentric:[1-u-v,u,v]
  };
}
function triangleTriangleDistanceSq(a,b){
  const edgePairs=[
    [a.a,a.b],[a.b,a.c],[a.c,a.a]
  ];
  const targetEdges=[
    [b.a,b.b],[b.b,b.c],[b.c,b.a]
  ];
  for(let edgeIndex=0;edgeIndex<edgePairs.length;edgeIndex++){
    const [start,end]=edgePairs[edgeIndex];
    const hit=segmentIntersectsTriangle(start,end,b);
    if(hit)return {
      distanceSq:0,
      feature:'edge-triangle-intersection',
      zeroDistanceContact:true,
      intersectionWitness:{
        coordinate:hit.point,
        edgeAssetId:a.assetId??'A',
        edgeTriangleIndex:a.index??null,
        edgeIndex,
        faceAssetId:b.assetId??'B',
        faceTriangleIndex:b.index??null,
        faceBarycentric:hit.barycentric,
        segmentT:hit.segmentT,
        rawSegmentT:hit.rawSegmentT
      }
    };
  }
  for(let edgeIndex=0;edgeIndex<targetEdges.length;edgeIndex++){
    const [start,end]=targetEdges[edgeIndex];
    const hit=segmentIntersectsTriangle(start,end,a);
    if(hit)return {
      distanceSq:0,
      feature:'triangle-edge-intersection',
      zeroDistanceContact:true,
      intersectionWitness:{
        coordinate:hit.point,
        edgeAssetId:b.assetId??'B',
        edgeTriangleIndex:b.index??null,
        edgeIndex,
        faceAssetId:a.assetId??'A',
        faceTriangleIndex:a.index??null,
        faceBarycentric:hit.barycentric,
        segmentT:hit.segmentT,
        rawSegmentT:hit.rawSegmentT
      }
    };
  }
  let bestDistanceSq=Infinity,bestFeature=null;
  const consider=(distanceSq,feature)=>{
    if(distanceSq<bestDistanceSq){bestDistanceSq=distanceSq;bestFeature=feature;}
  };
  consider(pointTriangleDistanceSq(a.a,b.a,b.b,b.c),'A.vertex-a to B.face');
  consider(pointTriangleDistanceSq(a.b,b.a,b.b,b.c),'A.vertex-b to B.face');
  consider(pointTriangleDistanceSq(a.c,b.a,b.b,b.c),'A.vertex-c to B.face');
  consider(pointTriangleDistanceSq(b.a,a.a,a.b,a.c),'B.vertex-a to A.face');
  consider(pointTriangleDistanceSq(b.b,a.a,a.b,a.c),'B.vertex-b to A.face');
  consider(pointTriangleDistanceSq(b.c,a.a,a.b,a.c),'B.vertex-c to A.face');
  for(let edgeA=0;edgeA<edgePairs.length;edgeA++){
    for(let edgeB=0;edgeB<targetEdges.length;edgeB++){
      consider(
        segmentSegmentDistanceSq(
          edgePairs[edgeA][0],edgePairs[edgeA][1],
          targetEdges[edgeB][0],targetEdges[edgeB][1]
        ),
        'A.edge-'+edgeA+' to B.edge-'+edgeB
      );
    }
  }
  assert.ok(Number.isFinite(bestDistanceSq)&&bestDistanceSq>=0,'Triangle-to-triangle distance must be finite and non-negative.');
  return {distanceSq:bestDistanceSq,feature:bestFeature,zeroDistanceContact:bestDistanceSq<=1e-24};
}
function aabbAabbDistanceSq(minA,maxA,minB,maxB){
  let sum=0;
  for(let axis=0;axis<3;axis++){
    const gap=Math.max(0,minA[axis]-maxB[axis],minB[axis]-maxA[axis]);
    sum+=gap*gap;
  }
  return sum;
}

function aabbDistanceSq(point,min,max){
  let sum=0;
  for(let axis=0;axis<3;axis++){
    const delta=point[axis]<min[axis]?min[axis]-point[axis]
      :point[axis]>max[axis]?point[axis]-max[axis]:0;
    sum+=delta*delta;
  }
  return sum;
}
function buildTriangleBvh(triangles){
  function build(items){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const cmin=[Infinity,Infinity,Infinity],cmax=[-Infinity,-Infinity,-Infinity];
    for(const triangle of items){
      for(let axis=0;axis<3;axis++){
        min[axis]=Math.min(min[axis],triangle.min[axis]);
        max[axis]=Math.max(max[axis],triangle.max[axis]);
        cmin[axis]=Math.min(cmin[axis],triangle.centroid[axis]);
        cmax[axis]=Math.max(cmax[axis],triangle.centroid[axis]);
      }
    }
    if(items.length<=8)return {min,max,items,count:items.length};
    const axis=[0,1,2].sort((a,b)=>(cmax[b]-cmin[b])-(cmax[a]-cmin[a]))[0];
    items.sort((a,b)=>a.centroid[axis]-b.centroid[axis]);
    const middle=Math.floor(items.length/2);
    return {min,max,count:items.length,left:build(items.slice(0,middle)),right:build(items.slice(middle))};
  }
  assert.ok(triangles.length>0,'A source surface must contain at least one triangle.');
  return build([...triangles]);
}
function nearestTriangleToPoint(point,bvh){
  let bestDistanceSq=Infinity,bestTriangleIndex=-1;
  function visit(node){
    if(aabbDistanceSq(point,node.min,node.max)>bestDistanceSq)return;
    if(node.items){
      for(const triangle of node.items){
        const distanceSq=pointTriangleDistanceSq(point,triangle.a,triangle.b,triangle.c);
        if(distanceSq<bestDistanceSq){
          bestDistanceSq=distanceSq;
          bestTriangleIndex=triangle.index;
        }
      }
      return;
    }
    const leftDistance=aabbDistanceSq(point,node.left.min,node.left.max);
    const rightDistance=aabbDistanceSq(point,node.right.min,node.right.max);
    if(leftDistance<=rightDistance){visit(node.left);visit(node.right);}
    else{visit(node.right);visit(node.left);}
  }
  visit(bvh);
  assert.ok(Number.isFinite(bestDistanceSq)&&bestTriangleIndex>=0,'Nearest triangle query must return finite evidence.');
  return {distanceSq:bestDistanceSq,triangleIndex:bestTriangleIndex};
}
function closestTrianglePairDistance(bvhA,bvhB){
  let bestDistanceSq=Infinity,bestPair=null,testedTrianglePairs=0,prunedNodePairs=0;
  function visit(nodeA,nodeB){
    if(bestDistanceSq===0)return;
    const nodeLowerBound=aabbAabbDistanceSq(nodeA.min,nodeA.max,nodeB.min,nodeB.max);
    if(nodeLowerBound>bestDistanceSq){prunedNodePairs++;return;}
    if(nodeA.items&&nodeB.items){
      for(const triangleA of nodeA.items){
        for(const triangleB of nodeB.items){
          const triangleLowerBound=aabbAabbDistanceSq(
            triangleA.min,triangleA.max,triangleB.min,triangleB.max
          );
          if(triangleLowerBound>bestDistanceSq){prunedNodePairs++;continue;}
          testedTrianglePairs++;
          const candidate=triangleTriangleDistanceSq(triangleA,triangleB);
          if(candidate.distanceSq<bestDistanceSq){
            bestDistanceSq=candidate.distanceSq;
            bestPair={
              triangleA:triangleA.index,
              triangleB:triangleB.index,
              feature:candidate.feature,
              zeroDistanceContact:candidate.zeroDistanceContact,
              intersectionWitness:candidate.intersectionWitness??null
            };
          }
          if(bestDistanceSq===0)return;
        }
        if(bestDistanceSq===0)return;
      }
      return;
    }
    if(nodeA.items){
      visit(nodeA,nodeB.left);
      if(bestDistanceSq!==0)visit(nodeA,nodeB.right);
    }else if(nodeB.items){
      visit(nodeA.left,nodeB);
      if(bestDistanceSq!==0)visit(nodeA.right,nodeB);
    }else if(nodeA.count>=nodeB.count){
      visit(nodeA.left,nodeB);
      if(bestDistanceSq!==0)visit(nodeA.right,nodeB);
    }else{
      visit(nodeA,nodeB.left);
      if(bestDistanceSq!==0)visit(nodeA,nodeB.right);
    }
  }
  visit(bvhA,bvhB);
  assert.ok(Number.isFinite(bestDistanceSq)&&bestPair,
    'BVH triangle-pair search must return finite source-mesh evidence.');
  return {distanceSq:bestDistanceSq,distanceM:Math.sqrt(bestDistanceSq),
    ...bestPair,testedTrianglePairs,prunedNodePairs};
}

function buildWorldSurface(assetId){
  const geometry=catalogGeometryById.get(assetId);
  const nodeAudit=catalogNodeAuditById.get(assetId);
  assert.ok(geometry&&nodeAudit,'World surface inputs must exist for '+assetId+'.');
  const vertices=[],triangles=[];
  const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(const node of nodeAudit.meshNodeTransforms){
    const m=node.worldMatrix;
    const primitives=geometry.primitivePositions.filter(item=>item.meshIndex===node.meshIndex);
    assert.ok(primitives.length>0,assetId+' transformed mesh node must have decoded primitives.');
    for(let primitiveIndex=0;primitiveIndex<primitives.length;primitiveIndex++){
      const primitive=primitives[primitiveIndex];
      assert.ok(primitive.positions.length%3===0,assetId+' POSITION values must be VEC3.');
      const base=vertices.length;
      for(let offset=0;offset<primitive.positions.length;offset+=3){
        const x=primitive.positions[offset],y=primitive.positions[offset+1],z=primitive.positions[offset+2];
        const w=m[3]*x+m[7]*y+m[11]*z+m[15];
        assert.ok(Number.isFinite(w)&&Math.abs(w-1)<=1e-8,assetId+' source transform must preserve affine w=1.');
        const point=[
          m[0]*x+m[4]*y+m[8]*z+m[12],
          m[1]*x+m[5]*y+m[9]*z+m[13],
          m[2]*x+m[6]*y+m[10]*z+m[14]
        ];
        assert.ok(point.every(Number.isFinite),assetId+' world vertices must be finite.');
        point.forEach((value,axis)=>{
          bounds.min[axis]=Math.min(bounds.min[axis],value);
          bounds.max[axis]=Math.max(bounds.max[axis],value);
        });
        vertices.push(point);
      }
      const expanded=expandTriangleIndices(primitive.indices,primitive.mode,assetId);
      for(const indices of expanded){
        for(const index of indices)assert.ok(Number.isInteger(index)&&index>=0&&index<primitive.positions.length/3,
          assetId+' triangle index must address a decoded source vertex.');
        const [ia,ib,ic]=indices.map(index=>base+index);
        const a=vertices[ia],b=vertices[ib],c=vertices[ic];
        const triMin=[0,1,2].map(axis=>Math.min(a[axis],b[axis],c[axis]));
        const triMax=[0,1,2].map(axis=>Math.max(a[axis],b[axis],c[axis]));
        triangles.push({
          index:triangles.length,assetId,a,b,c,min:triMin,max:triMax,
          nodeIndex:node.nodeIndex,meshIndex:node.meshIndex,primitiveIndex,
          sourcePositionIndices:indices.slice(),worldDeterminant:node.determinant,
          centroid:[0,1,2].map(axis=>(a[axis]+b[axis]+c[axis])/3)
        });
      }
    }
  }
  assert.ok(vertices.length>0&&triangles.length>0,assetId+' transformed surface must be non-empty.');
  return {assetId,vertices,triangles,bounds,bvh:buildTriangleBvh(triangles)};
}

// Local source-triangle topology audit. Adjacency is derived only from shared
// decoded POSITION indices inside the same GLB node/mesh/primitive instance.
// It does not infer anatomical articular patches.
function vectorSub(a,b){return a.map((value,axis)=>value-b[axis]);}
function vectorDot(a,b){return a.reduce((sum,value,axis)=>sum+value*b[axis],0);}
function vectorCross(a,b){return [
  a[1]*b[2]-a[2]*b[1],
  a[2]*b[0]-a[0]*b[2],
  a[0]*b[1]-a[1]*b[0]
];}
function vectorLength(a){return Math.hypot(...a);}
function triangleFaceMetrics(triangle){
  const ab=vectorSub(triangle.b,triangle.a);
  const ac=vectorSub(triangle.c,triangle.a);
  const bc=vectorSub(triangle.c,triangle.b);
  const crossValue=vectorCross(ab,ac);
  const crossLength=vectorLength(crossValue);
  const area=crossLength/2;
  const edgeLengths=[vectorLength(ab),vectorLength(bc),vectorLength(vectorSub(triangle.a,triangle.c))];
  const edgeLengthSq=edgeLengths.map(value=>value*value);
  const maxEdge=Math.max(...edgeLengths);
  const minEdge=Math.min(...edgeLengths);
  const maxEdgeSq=Math.max(...edgeLengthSq);
  const areaScale=Math.max(...edgeLengthSq);
  const degenerate=!(crossLength>Number.EPSILON*64*areaScale);
  const normal=degenerate?null:crossValue.map(value=>value/crossLength);
  const quality=degenerate?0:(4*Math.sqrt(3)*area)/edgeLengthSq.reduce((sum,value)=>sum+value,0);
  return {
    areaM2:area,
    normal,
    degenerate,
    edgeLengthsM:edgeLengths,
    minEdgeM:minEdge,
    maxEdgeM:maxEdge,
    maxEdgeToMinAltitudeRatio:degenerate?null:maxEdgeSq/(2*area),
    normalizedQuality:quality
  };
}
function buildLocalTriangleTopology(surface){
  const edgeIncidence=new Map();
  const vertexIncidence=new Map();
  const triangleNeighbours=new Map();
  const groupOf=triangle=>[triangle.nodeIndex,triangle.meshIndex,triangle.primitiveIndex].join(':');
  const edgeKey=(triangle,left,right)=>{
    const low=Math.min(left,right),high=Math.max(left,right);
    return groupOf(triangle)+'|'+low+':'+high;
  };
  const vertexKey=(triangle,vertex)=>groupOf(triangle)+'|'+vertex;
  const edgesOf=triangle=>{
    const ids=triangle.sourcePositionIndices;
    assert.ok(Array.isArray(ids)&&ids.length===3&&ids.every(Number.isInteger),
      surface.assetId+' local topology requires exact decoded source POSITION indices.');
    return [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]];
  };
  for(const triangle of surface.triangles){
    triangleNeighbours.set(triangle.index,new Set());
    for(const vertex of triangle.sourcePositionIndices){
      const key=vertexKey(triangle,vertex);
      if(!vertexIncidence.has(key))vertexIncidence.set(key,new Set());
      vertexIncidence.get(key).add(triangle.index);
    }
    for(const [left,right] of edgesOf(triangle)){
      const key=edgeKey(triangle,left,right);
      if(!edgeIncidence.has(key))edgeIncidence.set(key,{left,right,group:groupOf(triangle),triangles:new Set()});
      edgeIncidence.get(key).triangles.add(triangle.index);
    }
  }
  for(const edge of edgeIncidence.values()){
    const incident=[...edge.triangles];
    for(const a of incident)for(const b of incident)if(a!==b)triangleNeighbours.get(a).add(b);
  }
  return {edgeIncidence,vertexIncidence,triangleNeighbours,edgeKey,vertexKey,edgesOf};
}
function inspectBoundaryEdgeComponent(surface,topology,target,focusEdgeIndex){
  const targetEdges=topology.edgesOf(target);
  assert.ok(Number.isInteger(focusEdgeIndex)&&focusEdgeIndex>=0&&focusEdgeIndex<3,
    surface.assetId+' boundary component focus edge must be a triangle edge index.');
  const [focusLeft,focusRight]=targetEdges[focusEdgeIndex];
  const focusKey=topology.edgeKey(target,focusLeft,focusRight);
  const focusRecord=topology.edgeIncidence.get(focusKey);
  assert.ok(focusRecord,'Boundary component focus edge must resolve in source topology.');
  if(focusRecord.triangles.size!==1){
    return {
      status:'not-boundary-edge',
      focusEdgeIndex,
      incidentTriangleCount:focusRecord.triangles.size,
      classification:focusRecord.triangles.size===2?'two-manifold':'non-manifold'
    };
  }
  const group=focusRecord.group;
  const boundaryEdges=new Map([...topology.edgeIncidence.entries()]
    .filter(([,record])=>record.group===group&&record.triangles.size===1));
  const vertexToEdges=new Map();
  for(const [key,record] of boundaryEdges){
    for(const vertex of [record.left,record.right]){
      if(!vertexToEdges.has(vertex))vertexToEdges.set(vertex,new Set());
      vertexToEdges.get(vertex).add(key);
    }
  }
  const visitedEdges=new Set(),visitedVertices=new Set();
  const queue=[focusKey];
  visitedEdges.add(focusKey);
  while(queue.length){
    const key=queue.shift();
    const record=boundaryEdges.get(key);
    assert.ok(record,'Boundary component traversal cannot leave the selected primitive group.');
    for(const vertex of [record.left,record.right]){
      visitedVertices.add(vertex);
      for(const neighbourKey of vertexToEdges.get(vertex)||[]){
        if(!visitedEdges.has(neighbourKey)){
          visitedEdges.add(neighbourKey);
          queue.push(neighbourKey);
        }
      }
    }
  }
  const degreeMap=new Map([...visitedVertices].map(vertex=>[vertex,0]));
  const componentTriangleIds=new Set();
  let totalLengthM=0;
  const coordinateByPositionIndex=new Map();
  for(const key of visitedEdges){
    const record=boundaryEdges.get(key);
    degreeMap.set(record.left,degreeMap.get(record.left)+1);
    degreeMap.set(record.right,degreeMap.get(record.right)+1);
    for(const triangleId of record.triangles){
      componentTriangleIds.add(triangleId);
      const triangle=surface.triangles[triangleId];
      const points=[triangle.a,triangle.b,triangle.c];
      for(let index=0;index<3;index++){
        const positionIndex=triangle.sourcePositionIndices[index];
        const point=points[index];
        const prior=coordinateByPositionIndex.get(positionIndex);
        if(prior){
          assert.ok(Math.hypot(...point.map((value,axis)=>value-prior[axis]))<=1e-9,
            surface.assetId+' shared decoded POSITION index must retain one transformed coordinate.');
        }else coordinateByPositionIndex.set(positionIndex,point);
      }
    }
    const a=coordinateByPositionIndex.get(record.left);
    const b=coordinateByPositionIndex.get(record.right);
    // Populate missing endpoint coordinates from the unique incident triangle.
    if(!a||!b){
      const triangle=surface.triangles[[...record.triangles][0]];
      for(let index=0;index<3;index++){
        const positionIndex=triangle.sourcePositionIndices[index];
        if(!coordinateByPositionIndex.has(positionIndex))
          coordinateByPositionIndex.set(positionIndex,[triangle.a,triangle.b,triangle.c][index]);
      }
    }
    const left=coordinateByPositionIndex.get(record.left);
    const right=coordinateByPositionIndex.get(record.right);
    assert.ok(left&&right,'Every boundary endpoint must resolve to transformed source coordinates.');
    totalLengthM+=vectorLength(vectorSub(left,right));
  }
  const endpoints=[...degreeMap.entries()].filter(([,degree])=>degree===1).map(([vertex])=>vertex).sort((a,b)=>a-b);
  const branches=[...degreeMap.entries()].filter(([,degree])=>degree>2).map(([vertex,degree])=>({vertex,degree})).sort((a,b)=>a.vertex-b.vertex);
  const isolated=[...degreeMap.entries()].filter(([,degree])=>degree===0).map(([vertex])=>vertex);
  const allDegreeTwo=[...degreeMap.values()].every(degree=>degree===2);
  const classification=branches.length?'branched'
    :endpoints.length===2?'open-chain'
    :endpoints.length===0&&allDegreeTwo?'closed-loop'
    :'complex';
  const boundsMin=[Infinity,Infinity,Infinity],boundsMax=[-Infinity,-Infinity,-Infinity];
  for(const vertex of visitedVertices){
    const point=coordinateByPositionIndex.get(vertex);
    point.forEach((value,axis)=>{
      boundsMin[axis]=Math.min(boundsMin[axis],value);
      boundsMax[axis]=Math.max(boundsMax[axis],value);
    });
  }
  const degreeHistogram={};
  for(const degree of degreeMap.values())degreeHistogram[degree]=(degreeHistogram[degree]||0)+1;
  const boundaryVertexCoordinates=[...visitedVertices].sort((a,b)=>a-b).map(positionIndex=>({
    sourcePositionIndex:positionIndex,
    sourceFrameCoordinate:coordinateByPositionIndex.get(positionIndex)
  }));
  const exportedBoundaryEdges=[...visitedEdges].map(key=>{
    const record=boundaryEdges.get(key);
    return {
      sourcePositionIndices:[record.left,record.right],
      sourceFrameEndpoints:[
        coordinateByPositionIndex.get(record.left),
        coordinateByPositionIndex.get(record.right)
      ],
      incidentTriangleIndices:[...record.triangles].sort((a,b)=>a-b)
    };
  }).sort((a,b)=>a.sourcePositionIndices[0]-b.sourcePositionIndices[0]||a.sourcePositionIndices[1]-b.sourcePositionIndices[1]);
  assert.equal(boundaryVertexCoordinates.length,visitedVertices.size,
    surface.assetId+' boundary vertex coordinate export must preserve every component vertex.');
  assert.equal(exportedBoundaryEdges.length,visitedEdges.size,
    surface.assetId+' boundary edge coordinate export must preserve every component edge.');
  assert.ok(exportedBoundaryEdges.every(edge=>edge.sourceFrameEndpoints.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite))),
    surface.assetId+' every exported boundary edge endpoint must have finite source-frame coordinates.');
  return {
    status:'boundary-component-resolved',
    classification,
    sourceNodeIndex:target.nodeIndex,
    sourceMeshIndex:target.meshIndex,
    sourcePrimitiveIndex:target.primitiveIndex,
    focusEdgeIndex,
    focusEdgeSourcePositionIndices:[focusLeft,focusRight],
    edgeCount:visitedEdges.size,
    vertexCount:visitedVertices.size,
    incidentTriangleCount:componentTriangleIds.size,
    boundaryTriangleIndices:[...componentTriangleIds].sort((a,b)=>a-b),
    boundaryVertexCoordinates,
    boundaryEdges:exportedBoundaryEdges,
    totalBoundaryLengthM:totalLengthM,
    endpointCount:endpoints.length,
    endpointPositionIndices:endpoints,
    branchCount:branches.length,
    branches,
    isolatedVertexCount:isolated.length,
    degreeHistogram,
    bounds:{min:boundsMin,max:boundsMax,extent:boundsMax.map((value,axis)=>value-boundsMin[axis])}
  };
}

function summarizeLocalRing(surface,topology,triangleIds){
  const uniqueEdges=new Set(),uniqueVertices=new Set(),faceKeys=new Map();
  const areas=[];
  let degenerateCount=0;
  for(const triangleId of triangleIds){
    const triangle=surface.triangles[triangleId];
    const metrics=triangleFaceMetrics(triangle);
    areas.push(metrics.areaM2);
    if(metrics.degenerate)degenerateCount++;
    for(const vertex of triangle.sourcePositionIndices)uniqueVertices.add(topology.vertexKey(triangle,vertex));
    for(const [left,right] of topology.edgesOf(triangle))uniqueEdges.add(topology.edgeKey(triangle,left,right));
    const canonical=triangle.sourcePositionIndices.slice().sort((a,b)=>a-b).join(':');
    const duplicateKey=[triangle.nodeIndex,triangle.meshIndex,triangle.primitiveIndex,canonical].join('|');
    faceKeys.set(duplicateKey,(faceKeys.get(duplicateKey)||0)+1);
  }
  const edgeValence={boundary:0,manifold:0,nonManifold:0};
  for(const key of uniqueEdges){
    const count=topology.edgeIncidence.get(key).triangles.size;
    if(count===1)edgeValence.boundary++;
    else if(count===2)edgeValence.manifold++;
    else edgeValence.nonManifold++;
  }
  const sortedAreas=areas.slice().sort((a,b)=>a-b);
  const medianAreaM2=sortedAreas.length%2
    ?sortedAreas[(sortedAreas.length-1)/2]
    :(sortedAreas[sortedAreas.length/2-1]+sortedAreas[sortedAreas.length/2])/2;
  return {
    triangleCount:triangleIds.size,
    uniquePositionVertexCount:uniqueVertices.size,
    uniqueEdgeCount:uniqueEdges.size,
    edgeValence,
    degenerateTriangleCount:degenerateCount,
    duplicateTriangleCount:[...faceKeys.values()].filter(count=>count>1).reduce((sum,count)=>sum+count-1,0),
    areaM2:{min:Math.min(...areas),median:medianAreaM2,max:Math.max(...areas),sum:areas.reduce((sum,value)=>sum+value,0)}
  };
}
function inspectTriangleNeighbourhood(surface,triangleIndex,focusEdgeIndex){
  const target=surface.triangles.find(triangle=>triangle.index===triangleIndex);
  assert.ok(target,'Local neighbourhood target triangle must resolve: '+surface.assetId+'/'+triangleIndex);
  const topology=buildLocalTriangleTopology(surface);
  const targetMetrics=triangleFaceMetrics(target);
  const direct=topology.triangleNeighbours.get(target.index);
  assert.ok(direct,'Local target triangle must have an adjacency entry.');
  const ring1=new Set([target.index,...direct]);
  const ring2=new Set(ring1);
  for(const triangleId of ring1){
    for(const neighbour of topology.triangleNeighbours.get(triangleId))ring2.add(neighbour);
  }
  const otherVertexTriangles=new Set();
  for(const vertex of target.sourcePositionIndices){
    for(const triangleId of topology.vertexIncidence.get(topology.vertexKey(target,vertex))||[]){
      if(triangleId!==target.index)otherVertexTriangles.add(triangleId);
    }
  }
  const edges=topology.edgesOf(target).map(([left,right],edgeIndex)=>{
    const key=topology.edgeKey(target,left,right);
    const incidence=topology.edgeIncidence.get(key);
    const count=incidence.triangles.size;
    return {
      edgeIndex,sourcePositionIndices:[left,right],incidentTriangleCount:count,
      classification:count===1?'boundary':count===2?'two-manifold':'non-manifold',
      incidentTriangleIndices:[...incidence.triangles].sort((a,b)=>a-b)
    };
  });
  const selectedEdge=focusEdgeIndex===null||focusEdgeIndex===undefined
    ?null:edges.find(edge=>edge.edgeIndex===focusEdgeIndex);
  if(focusEdgeIndex!==null&&focusEdgeIndex!==undefined){
    assert.ok(selectedEdge,'Selected witness edge must exist in the source triangle.');
  }
  const ring1Summary=summarizeLocalRing(surface,topology,ring1);
  const ring2Summary=summarizeLocalRing(surface,topology,ring2);
  const neighbourAngles=[];
  for(const triangleId of direct){
    const neighbour=surface.triangles[triangleId];
    const neighbourMetrics=triangleFaceMetrics(neighbour);
    if(targetMetrics.normal&&neighbourMetrics.normal){
      const cosine=Math.max(-1,Math.min(1,vectorDot(targetMetrics.normal,neighbourMetrics.normal)));
      neighbourAngles.push(Math.acos(cosine)*180/Math.PI);
    }
  }
  neighbourAngles.sort((a,b)=>a-b);
  const medianNeighbourNormalAngleDegrees=neighbourAngles.length%2
    ?neighbourAngles[(neighbourAngles.length-1)/2]
    :neighbourAngles.length
      ?(neighbourAngles[neighbourAngles.length/2-1]+neighbourAngles[neighbourAngles.length/2])/2
      :null;
  const trianglePoints=[target.a,target.b,target.c];
  const focusEdgeLengthM=selectedEdge
    ?vectorLength(vectorSub(trianglePoints[selectedEdge.edgeIndex],trianglePoints[(selectedEdge.edgeIndex+1)%3]))
    :null;
  const boundaryEdgeComponent=selectedEdge&&selectedEdge.classification==='boundary'
    ?inspectBoundaryEdgeComponent(surface,topology,target,selectedEdge.edgeIndex)
    :selectedEdge?{
      status:'not-boundary-edge',
      classification:selectedEdge.classification,
      incidentTriangleCount:selectedEdge.incidentTriangleCount
    }:null;
  // Also inspect boundary loops touching the complete one-ring, even when the
  // selected collision edge itself is manifold. This is diagnostic topology,
  // not a segmentation of an articular surface.
  const ring1BoundaryComponentsByKey=new Map();
  for(const ringTriangleId of ring1){
    const ringTriangle=surface.triangles.find(triangle=>triangle.index===ringTriangleId);
    assert.ok(ringTriangle,'Every one-ring triangle must resolve in its source surface.');
    topology.edgesOf(ringTriangle).forEach(([left,right],edgeIndex)=>{
      const incidence=topology.edgeIncidence.get(topology.edgeKey(ringTriangle,left,right));
      if(!incidence||incidence.triangles.size!==1)return;
      const component=inspectBoundaryEdgeComponent(surface,topology,ringTriangle,edgeIndex);
      const key=[component.sourceNodeIndex,component.sourceMeshIndex,component.sourcePrimitiveIndex,
        (component.boundaryTriangleIndices||[]).join(',')].join('|');
      if(!ring1BoundaryComponentsByKey.has(key)){
        ring1BoundaryComponentsByKey.set(key,{
          ...component,
          discoveredFromTriangleIndex:ringTriangle.index,
          discoveredFromEdgeIndex:edgeIndex
        });
      }
    });
  }
  const ring1BoundaryComponents=[...ring1BoundaryComponentsByKey.values()];
  return {
    assetId:surface.assetId,
    globalTriangleIndex:target.index,
    sourceNodeIndex:target.nodeIndex,
    sourceMeshIndex:target.meshIndex,
    sourcePrimitiveIndex:target.primitiveIndex,
    sourcePositionIndices:target.sourcePositionIndices.slice(),
    sourceNodeWorldDeterminant:target.worldDeterminant,
    targetTriangle:targetMetrics,
    edgeTopology:edges,
    focusEdge:selectedEdge,
    focusEdgeLengthM,
    boundaryEdgeComponent,
    ring1BoundaryComponents,
    edgeConnectedNeighbourCount:direct.size,
    vertexTouchingNeighbourCount:otherVertexTriangles.size,
    oneRing:ring1Summary,
    twoRing:ring2Summary,
    oneRingNeighbourNormalAngleDegrees:{
      count:neighbourAngles.length,
      min:neighbourAngles.length?neighbourAngles[0]:null,
      median:medianNeighbourNormalAngleDegrees,
      max:neighbourAngles.length?neighbourAngles[neighbourAngles.length-1]:null,
      normalAngleOver90Count:neighbourAngles.filter(angle=>angle>90).length
    }
  };
}
function angleBetweenNormalsDegrees(left,right){
  if(!left||!right)return null;
  const cosine=Math.max(-1,Math.min(1,vectorDot(left,right)));
  return Math.acos(cosine)*180/Math.PI;
}
function acuteNormalAngleDegrees(left,right){
  if(!left||!right)return null;
  const cosine=Math.max(-1,Math.min(1,Math.abs(vectorDot(left,right))));
  return Math.acos(cosine)*180/Math.PI;
}

// Deterministic local-topology fixtures: two triangles sharing one edge form
// a boundary mesh with one manifold interior edge; a third face on that same
// edge must be identified as non-manifold rather than silently accepted.
const localTopologyFixtureTriangles=[
  {index:0,assetId:'topology-fixture',nodeIndex:0,meshIndex:0,primitiveIndex:0,sourcePositionIndices:[0,1,2],
   a:[0,0,0],b:[1,0,0],c:[0,1,0],worldDeterminant:1},
  {index:1,assetId:'topology-fixture',nodeIndex:0,meshIndex:0,primitiveIndex:0,sourcePositionIndices:[1,3,2],
   a:[1,0,0],b:[1,1,0],c:[0,1,0],worldDeterminant:1}
];
const localTopologyFixture={assetId:'topology-fixture',triangles:localTopologyFixtureTriangles};
const localTopologyFixtureAudit=inspectTriangleNeighbourhood(localTopologyFixture,0,1);
assert.equal(localTopologyFixtureAudit.edgeConnectedNeighbourCount,1);
assert.equal(localTopologyFixtureAudit.oneRing.triangleCount,2);
assert.equal(localTopologyFixtureAudit.edgeTopology[1].classification,'two-manifold');
assert.equal(localTopologyFixtureAudit.oneRing.edgeValence.boundary,4);
assert.equal(localTopologyFixtureAudit.ring1BoundaryComponents.length,1,
  'A manifold selected edge must still expose the boundary component touching its one-ring.');
assert.equal(localTopologyFixtureAudit.ring1BoundaryComponents[0].classification,'closed-loop');
assert.equal(localTopologyFixtureAudit.ring1BoundaryComponents[0].edgeCount,4);
assert.equal(localTopologyFixtureAudit.ring1BoundaryComponents[0].vertexCount,4);
assert.ok(Math.abs(localTopologyFixtureAudit.oneRingNeighbourNormalAngleDegrees.max)<=1e-8);
const nonManifoldFixture={assetId:'non-manifold-topology-fixture',triangles:[
  ...localTopologyFixtureTriangles,
  {index:2,assetId:'non-manifold-topology-fixture',nodeIndex:0,meshIndex:0,primitiveIndex:0,sourcePositionIndices:[1,2,4],
   a:[1,0,0],b:[0,1,0],c:[0.5,0.5,1],worldDeterminant:1}
]};
const nonManifoldFixtureAudit=inspectTriangleNeighbourhood(nonManifoldFixture,0,1);
assert.equal(nonManifoldFixtureAudit.edgeTopology[1].classification,'non-manifold');
assert.equal(nonManifoldFixtureAudit.edgeTopology[1].incidentTriangleCount,3);
assert.equal(nonManifoldFixtureAudit.oneRing.edgeValence.nonManifold,1);
assert.equal(nonManifoldFixtureAudit.ring1BoundaryComponents.length,1);
assert.equal(nonManifoldFixtureAudit.ring1BoundaryComponents[0].classification,'branched');
assert.equal(nonManifoldFixtureAudit.ring1BoundaryComponents[0].branchCount,2);
assert.equal(nonManifoldFixtureAudit.ring1BoundaryComponents[0].edgeCount,6);
assert.equal(nonManifoldFixtureAudit.ring1BoundaryComponents[0].vertexCount,5);
console.log('PASS local topology fixtures: shared-edge adjacency, boundary/manifold classification, neighbour normals and non-manifold edge rejection.');
console.log('PASS one-ring boundary components: manifold focus edges retain adjacent closed-loop and branched boundary evidence.');

// Boundary-component fixtures: the two-triangle square has one closed boundary
// loop. Three triangles sharing the same interior edge leave a branched boundary
// graph; the audit must report the actual graph rather than force a loop shape.
const closedBoundaryFixtureAudit=inspectTriangleNeighbourhood(localTopologyFixture,0,2);
assert.equal(closedBoundaryFixtureAudit.boundaryEdgeComponent.classification,'closed-loop');
assert.equal(closedBoundaryFixtureAudit.boundaryEdgeComponent.edgeCount,4);
assert.equal(closedBoundaryFixtureAudit.boundaryEdgeComponent.vertexCount,4);
assert.equal(closedBoundaryFixtureAudit.boundaryEdgeComponent.endpointCount,0);
const branchedBoundaryFixtureAudit=inspectTriangleNeighbourhood(nonManifoldFixture,0,0);
assert.equal(branchedBoundaryFixtureAudit.boundaryEdgeComponent.classification,'branched');
assert.equal(branchedBoundaryFixtureAudit.boundaryEdgeComponent.branchCount,2);
assert.equal(branchedBoundaryFixtureAudit.boundaryEdgeComponent.edgeCount,6);
assert.equal(branchedBoundaryFixtureAudit.boundaryEdgeComponent.vertexCount,5);
console.log('PASS boundary-component fixtures: closed loop and branched boundary graph classification.');


// Deterministic BVH regression: force an internal split, then verify both
// a near and a distant query find the exact expected source triangle.
const bvhFixtureTriangles=Array.from({length:10},(_,index)=>{
  const x=index*10;
  const a=[x,0,0],b=[x+1,0,0],c=[x,1,0];
  return {index,a,b,c,min:[x,0,0],max:[x+1,1,0],centroid:[x+1/3,1/3,0]};
});
const bvhFixture=buildTriangleBvh(bvhFixtureTriangles);
const bvhFixtureAbove=buildTriangleBvh(bvhFixtureTriangles.map(triangle=>({
  ...triangle,
  index:triangle.index+100,
  a:triangle.a.map((value,axis)=>value+(axis===2?3:0)),
  b:triangle.b.map((value,axis)=>value+(axis===2?3:0)),
  c:triangle.c.map((value,axis)=>value+(axis===2?3:0)),
  min:triangle.min.map((value,axis)=>value+(axis===2?3:0)),
  max:triangle.max.map((value,axis)=>value+(axis===2?3:0)),
  centroid:triangle.centroid.map((value,axis)=>value+(axis===2?3:0))
})));
const parallelPair=triangleTriangleDistanceSq(
  {a:[0,0,0],b:[1,0,0],c:[0,1,0]},
  {a:[0,0,2],b:[1,0,2],c:[0,1,2]}
);
assert.ok(Math.abs(parallelPair.distanceSq-4)<1e-12,
  'Parallel triangle faces must return their exact two-unit separation.');
assert.equal(parallelPair.zeroDistanceContact,false);
const crossingPair=triangleTriangleDistanceSq(
  {a:[0,0,0],b:[1,0,0],c:[0,1,0]},
  {a:[0.25,-1,-1],b:[0.25,2,-1],c:[0.25,0,1]}
);
assert.equal(crossingPair.distanceSq,0,'Crossing triangle surfaces must report zero separation.');
assert.equal(crossingPair.zeroDistanceContact,true);
assert.ok(crossingPair.intersectionWitness,'Crossing triangles must expose a real geometric intersection witness.');
assert.ok(crossingPair.intersectionWitness.coordinate.every(Number.isFinite),
  'Intersection witness coordinate must contain finite coordinates.');
assert.ok(Math.abs(crossingPair.intersectionWitness.coordinate[0]-0.25)<1e-12);
assert.ok(Math.abs(crossingPair.intersectionWitness.coordinate[1])<1e-12);
assert.ok(Math.abs(crossingPair.intersectionWitness.coordinate[2])<1e-12);
assert.ok(Math.abs(crossingPair.intersectionWitness.faceBarycentric.reduce((a,b)=>a+b,0)-1)<1e-12,
  'Intersection witness barycentric coordinates must sum to one.');
assert.equal(crossingPair.intersectionWitness.edgeTriangleIndex,null,
  'Synthetic fixture witnesses must not masquerade as real source triangles.');
const tinyCrossingPair=triangleTriangleDistanceSq(
  {a:[0,0,0],b:[1e-6,0,0],c:[0,1e-6,0]},
  {a:[0.25e-6,-1e-6,-1e-6],b:[0.25e-6,2e-6,-1e-6],c:[0.25e-6,0,1e-6]}
);
assert.equal(tinyCrossingPair.distanceSq,0,
  'Triangle intersections at micrometre-scale geometry must not be hidden by an absolute determinant threshold.');
assert.equal(tinyCrossingPair.zeroDistanceContact,true);
assert.ok(tinyCrossingPair.intersectionWitness?.coordinate.every(Number.isFinite),
  'Tiny-scale intersection fixtures must preserve their actual geometric witness coordinates.');
assert.ok(Math.abs(tinyCrossingPair.intersectionWitness.coordinate[0]-0.25e-6)<1e-18);
assert.ok(Math.abs(segmentSegmentDistanceSq([0,0,0],[1,0,0],[0.5,-1,0],[0.5,1,0]))<1e-12,
  'Intersecting edges must have zero segment-to-segment distance.');
assert.ok(Math.abs(segmentSegmentDistanceSq([0,0,0],[10,0,0],[2,1,0],[12,1,0])-1)<1e-12,
  'Parallel overlapping segments must use the perpendicular separation, not the distance between their first endpoints.');
assert.ok(Math.abs(segmentSegmentDistanceSq([0,0,0],[1,0,0],[2,1,0],[3,1,0])-2)<1e-12,
  'Parallel disjoint segments must return the nearest endpoint-to-endpoint distance.');
const exactBvhFixture=closestTrianglePairDistance(bvhFixture,bvhFixtureAbove);
assert.ok(Math.abs(exactBvhFixture.distanceM-3)<1e-12,
  'BVH triangle-pair search must find the exact separation across both tree partitions.');

const nearFixtureHit=nearestTriangleToPoint([0.25,0.25,1],bvhFixture);
assert.equal(nearFixtureHit.triangleIndex,0,'BVH nearest search must find the closest triangle in the first partition.');
assert.ok(Math.abs(nearFixtureHit.distanceSq-1)<1e-12,'BVH nearest search must retain the exact squared point-to-triangle distance.');
const farFixtureHit=nearestTriangleToPoint([90.25,0.25,2],bvhFixture);
assert.equal(farFixtureHit.triangleIndex,9,'BVH nearest search must find the closest triangle in the far partition.');
assert.ok(Math.abs(farFixtureHit.distanceSq-4)<1e-12,'BVH nearest search must calculate the far-partition distance exactly.');
assert.equal(aabbDistanceSq([2,0,0],[0,0,0],[1,1,1]),1,
  'AABB distance must be a valid squared lower-bound fixture.');
assert.equal(aabbDistanceSq([0.5,0.5,0.5],[0,0,0],[1,1,1]),0,
  'AABB distance must be zero for points inside the bounds.');

function sampledVertexTriangleDistance(source,target){
  let best={distanceSq:Infinity,sourceVertexIndex:-1,targetTriangleIndex:-1,direction:null};
  for(let index=0;index<source.vertices.length;index++){
    const hit=nearestTriangleToPoint(source.vertices[index],target.bvh);
    if(hit.distanceSq<best.distanceSq){
      best={...hit,sourceVertexIndex:index,direction:source.assetId+' vertex to '+target.assetId+' triangle'};
    }
  }
  return best;
}
function sampledSurfaceProximity(a,b){
  const aToB=sampledVertexTriangleDistance(a,b);
  const bToA=sampledVertexTriangleDistance(b,a);
  const best=aToB.distanceSq<=bToA.distanceSq?aToB:bToA;
  return {distanceM:Math.sqrt(best.distanceSq),direction:best.direction,
    sourceVertexIndex:best.sourceVertexIndex,targetTriangleIndex:best.triangleIndex};
}
function exactSurfaceProximity(a,b){
  const result=closestTrianglePairDistance(a.bvh,b.bvh);
  const witness=result.intersectionWitness??null;
  if(witness){
    const edgeSurface=a.assetId===witness.edgeAssetId?a
      :b.assetId===witness.edgeAssetId?b:null;
    const faceSurface=a.assetId===witness.faceAssetId?a
      :b.assetId===witness.faceAssetId?b:null;
    assert.ok(edgeSurface&&faceSurface,
      'Intersection witness must resolve to the two actual source surfaces.');
    const edgeTriangle=edgeSurface.triangles.find(item=>item.index===witness.edgeTriangleIndex);
    const faceTriangle=faceSurface.triangles.find(item=>item.index===witness.faceTriangleIndex);
    assert.ok(edgeTriangle&&faceTriangle,
      'Intersection witness triangle IDs must resolve to decoded source triangles.');
    const edgeVertices=[
      [edgeTriangle.a,edgeTriangle.b],
      [edgeTriangle.b,edgeTriangle.c],
      [edgeTriangle.c,edgeTriangle.a]
    ][witness.edgeIndex];
    assert.ok(edgeVertices,'Intersection witness edge index must select a source triangle edge.');
    assert.ok(Number.isFinite(witness.segmentT)&&witness.segmentT>=0&&witness.segmentT<=1,
      'Intersection witness segment parameter must lie on the finite source edge.');
    // Preserve the actual, transformed source triangle geometry so a later
    // viewer overlay can draw the exact witness edge and opposing face.
    witness.edgeTriangleVerticesSourceFrame=[edgeTriangle.a,edgeTriangle.b,edgeTriangle.c]
      .map(point=>point.slice());
    witness.edgeSegmentVerticesSourceFrame=edgeVertices.map(point=>point.slice());
    witness.faceTriangleVerticesSourceFrame=[faceTriangle.a,faceTriangle.b,faceTriangle.c]
      .map(point=>point.slice());
    assert.ok(witness.faceBarycentric.length===3&&
      witness.faceBarycentric.every(Number.isFinite)&&
      witness.faceBarycentric.every(value=>value>=-1e-10&&value<=1+1e-10),
      'Intersection witness face coordinates must be finite barycentric weights.');
    const barycentricSum=witness.faceBarycentric.reduce((sum,value)=>sum+value,0);
    assert.ok(Math.abs(barycentricSum-1)<=1e-10,
      'Intersection witness barycentric weights must sum to one.');
    const edgePoint=edgeVertices[0].map((value,axis)=>
      value+witness.segmentT*(edgeVertices[1][axis]-value));
    const facePoint=[faceTriangle.a,faceTriangle.b,faceTriangle.c][0].map((_,axis)=>
      witness.faceBarycentric[0]*faceTriangle.a[axis]+
      witness.faceBarycentric[1]*faceTriangle.b[axis]+
      witness.faceBarycentric[2]*faceTriangle.c[axis]);
    const toleranceM=1e-9;
    const distance=(left,right)=>Math.hypot(...left.map((value,axis)=>value-right[axis]));
    assert.ok(distance(edgePoint,witness.coordinate)<=toleranceM,
      'Intersection witness coordinate must reconstruct from its actual source edge parameter.');
    assert.ok(distance(facePoint,witness.coordinate)<=toleranceM,
      'Intersection witness coordinate must reconstruct from the opposing source face barycentric weights.');
    witness.edgePointReconstructedSourceFrame=edgePoint.slice();
    witness.facePointReconstructedSourceFrame=facePoint.slice();
    const sourcePoint=point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);
    assert.equal(witness.edgeTriangleVerticesSourceFrame.length,3);
    assert.ok(witness.edgeTriangleVerticesSourceFrame.every(sourcePoint),
      'All three edge-triangle vertices must be emitted in the shared source-body frame.');
    assert.equal(witness.edgeSegmentVerticesSourceFrame.length,2);
    assert.ok(witness.edgeSegmentVerticesSourceFrame.every(sourcePoint),
      'The exact intersecting source edge endpoints must be emitted.');
    assert.equal(witness.faceTriangleVerticesSourceFrame.length,3);
    assert.ok(witness.faceTriangleVerticesSourceFrame.every(sourcePoint),
      'All three opposing face vertices must be emitted in the shared source-body frame.');
  }
  return {
    distanceM:result.distanceM,
    triangleA:result.triangleA,
    triangleB:result.triangleB,
    feature:result.feature,
    zeroDistanceContact:result.zeroDistanceContact,
    intersectionWitness:witness,
    testedTrianglePairs:result.testedTrianglePairs,
    prunedNodePairs:result.prunedNodePairs
  };
}

function boundsGap(a,b){
  let distanceSq=0;
  for(let axis=0;axis<3;axis++){
    const gap=Math.max(0,a.bounds.min[axis]-b.bounds.max[axis],b.bounds.min[axis]-a.bounds.max[axis]);
    distanceSq+=gap*gap;
  }
  return Math.sqrt(distanceSq);
}
const jointSurfacePairs=[
  ['left-sacroiliac-candidate','left_coxal','sacrum'],
  ['right-sacroiliac-candidate','right_coxal','sacrum'],
  ['left-hip-candidate','left_coxal','left_femur'],
  ['right-hip-candidate','right_coxal','right_femur'],
  ['left-sternoclavicular-candidate','left_clavicle','sternum'],
  ['right-sternoclavicular-candidate','right_clavicle','sternum'],
  ['left-acromioclavicular-candidate','left_clavicle','left_scapula'],
  ['right-acromioclavicular-candidate','right_clavicle','right_scapula'],
  ['left-glenohumeral-candidate','left_scapula','left_humerus'],
  ['right-glenohumeral-candidate','right_scapula','right_humerus'],
  ['left-knee-candidate','left_femur','left_tibia'],
  ['right-knee-candidate','right_femur','right_tibia'],
  ['left-proximal-tibiofibular-candidate','left_tibia','left_fibula'],
  ['right-proximal-tibiofibular-candidate','right_tibia','right_fibula'],
  ['left-ankle-candidate','left_tibia','left_talus'],
  ['right-ankle-candidate','right_tibia','right_talus'],
  ['left-subtalar-candidate','left_talus','left_calcaneus'],
  ['right-subtalar-candidate','right_talus','right_calcaneus']
];
const worldSurfaces=new Map();
for(const assetId of plannedAssetIds){
  const catalogEntry=catalog.entries.find(entry=>entry.id===assetId);
  assert.ok(catalogEntry, 'Joint screen asset must exist in the exact source catalog: '+assetId);
  assert.notEqual(catalogEntry.coordinateFrame,'local-unregistered',
    'Joint screen cannot compare a separate local source frame: '+assetId);
  worldSurfaces.set(assetId,buildWorldSurface(assetId));
}
const intersectionWitnessRecords=[];
const boundaryEvidenceRecomputed=[];
console.log('Candidate joint-surface proximity screen (metres; full meshes, not annotated articular patches):');
for(const [label,aId,bId] of jointSurfacePairs){
  const a=worldSurfaces.get(aId),b=worldSurfaces.get(bId);
  assert.ok(a&&b,'Every candidate joint pair must resolve to two actual source meshes.');
  const result=sampledSurfaceProximity(a,b);
  const boxGap=boundsGap(a,b);
  const exact=exactSurfaceProximity(a,b);
  if(exact.intersectionWitness)intersectionWitnessRecords.push({label,aId,bId,witness:exact.intersectionWitness});
  assert.ok(Number.isFinite(result.distanceM)&&result.distanceM>=0&&Number.isFinite(boxGap)&&Number.isFinite(exact.distanceM),
    'Candidate geometric proximity results must be finite.');
  assert.ok(boxGap<=exact.distanceM+1e-8,
    'The AABB lower bound must not exceed the full-mesh triangle-pair minimum for '+label+'.');
  assert.ok(exact.distanceM<=result.distanceM+1e-8,
    'The full-mesh triangle-pair minimum must not exceed the sampled vertex-to-triangle upper bound for '+label+'.');
  if(exact.feature==='edge-triangle-intersection'||exact.feature==='triangle-edge-intersection'){
    assert.ok(exact.zeroDistanceContact&&exact.intersectionWitness,
      'Every edge-triangle mesh intersection must retain a geometric witness for '+label+'.');
    assert.ok(exact.intersectionWitness.coordinate.every(Number.isFinite),
      'Every geometric intersection witness coordinate must be finite for '+label+'.');
    assert.equal(exact.intersectionWitness.coordinate.length,3);
    assert.ok(Math.abs(exact.intersectionWitness.faceBarycentric.reduce((sum,value)=>sum+value,0)-1)<1e-8,
      'Intersection witness barycentric coordinates must sum to one for '+label+'.');
  }
  console.log('SCREEN '+label+' '+aId+' <-> '+bId+
    ' | AABB lower bound='+boxGap.toFixed(6)+' m'+
    ' | full-mesh triangle-to-triangle minimum='+exact.distanceM.toFixed(6)+' m'+
    ' | sampled vertex-to-triangle upper bound='+result.distanceM.toFixed(6)+' m'+
    ' | exact witness triangles='+exact.triangleA+'/'+exact.triangleB+
    ' | closest feature='+exact.feature+
    ' | zero-distance contact='+exact.zeroDistanceContact+
    ' | intersection witness (m, not a landmark)='+(exact.intersectionWitness
      ?JSON.stringify(exact.intersectionWitness)
      :'none / edge-edge or positive-distance case')+
    ' | BVH tested pairs='+exact.testedTrianglePairs+
    ' | sampled witness='+result.direction+
    ' | sourceVertex='+result.sourceVertexIndex+
    ' | targetTriangle='+result.targetTriangleIndex);
}

// Audit the actual topological neighbourhood around both witness triangles,
// including exact node/mesh/primitive identity and decoded POSITION indices.
assert.equal(intersectionWitnessRecords.length,4,
  'Exactly four source-mesh intersections must remain available for local neighbourhood review.');
for(const record of intersectionWitnessRecords){
  const witness=record.witness;
  const edgeSurface=worldSurfaces.get(witness.edgeAssetId);
  const faceSurface=worldSurfaces.get(witness.faceAssetId);
  assert.ok(edgeSurface&&faceSurface,'Both pinned source surfaces must exist for local topology review.');
  const edgeLocal=inspectTriangleNeighbourhood(edgeSurface,witness.edgeTriangleIndex,witness.edgeIndex);
  const faceLocal=inspectTriangleNeighbourhood(faceSurface,witness.faceTriangleIndex,null);
  const boundaryComponent=edgeLocal.boundaryEdgeComponent?.status==='boundary-component-resolved'
    ?edgeLocal.boundaryEdgeComponent
    :edgeLocal.ring1BoundaryComponents.find(component=>component.status==='boundary-component-resolved');
  if(boundaryComponent)boundaryEvidenceRecomputed.push({
    assetId:edgeLocal.assetId,
    component:boundaryComponent
  });
  const normalAngle=angleBetweenNormalsDegrees(edgeLocal.targetTriangle.normal,faceLocal.targetTriangle.normal);
  const acuteAngle=acuteNormalAngleDegrees(edgeLocal.targetTriangle.normal,faceLocal.targetTriangle.normal);
  const report={
    candidate:record.label,
    intersectionCoordinateM:witness.coordinate,
    edgeTriangle:edgeLocal,
    opposingFaceTriangle:faceLocal,
    crossSurfaceNormals:{
      orientedAngleDegrees:normalAngle,
      acuteUnorientedAngleDegrees:acuteAngle,
      orientedDot:edgeLocal.targetTriangle.normal&&faceLocal.targetTriangle.normal
        ?vectorDot(edgeLocal.targetTriangle.normal,faceLocal.targetTriangle.normal):null
    },
    limits:'Neighbourhood adjacency is source-index topology, not a medical segmentation. Face normals follow decoded source vertex order after the stored node transform. Negative-determinant transforms are retained, not corrected. Mesh neighbourhoods do not identify anatomical articular patches.'
  };
  assert.ok(edgeLocal.targetTriangle.areaM2>0&&faceLocal.targetTriangle.areaM2>0,
    'Every geometric intersection witness triangle must have non-zero transformed area.');
  assert.ok(edgeLocal.edgeConnectedNeighbourCount>=0&&faceLocal.edgeConnectedNeighbourCount>=0);
  assert.ok(edgeLocal.oneRing.triangleCount>=1&&edgeLocal.twoRing.triangleCount>=edgeLocal.oneRing.triangleCount);
  assert.ok(faceLocal.oneRing.triangleCount>=1&&faceLocal.twoRing.triangleCount>=faceLocal.oneRing.triangleCount);
  assert.ok(edgeLocal.oneRing.edgeValence.boundary>=0&&edgeLocal.oneRing.edgeValence.nonManifold>=0);
  assert.ok(faceLocal.oneRing.edgeValence.boundary>=0&&faceLocal.oneRing.edgeValence.nonManifold>=0);
  console.log('LOCAL TRIANGLE NEIGHBOURHOOD '+JSON.stringify(report));
  if(edgeLocal.boundaryEdgeComponent)console.log('LOCAL BOUNDARY COMPONENT '+JSON.stringify({candidate:record.label,assetId:edgeLocal.assetId,...edgeLocal.boundaryEdgeComponent}));
  if(edgeLocal.ring1BoundaryComponents.length)console.log('EDGE ONE-RING BOUNDARY COMPONENTS '+JSON.stringify({candidate:record.label,assetId:edgeLocal.assetId,components:edgeLocal.ring1BoundaryComponents}));
  if(faceLocal.ring1BoundaryComponents.length)console.log('FACE ONE-RING BOUNDARY COMPONENTS '+JSON.stringify({candidate:record.label,assetId:faceLocal.assetId,components:faceLocal.ring1BoundaryComponents}));
}
const boundaryEvidencePath=path.join(ROOT,'HalDo/apps/anatomy/models/registration/boundary-component-coordinate-evidence.json');
const boundaryEvidence=JSON.parse(fs.readFileSync(boundaryEvidencePath,'utf8'));
assert.equal(boundaryEvidence.schemaVersion,1);
assert.equal(boundaryEvidence.units,'meters');
assert.equal(boundaryEvidence.records.length,4,
  'The source-pinned boundary coordinate evidence manifest must contain exactly four audited components.');
const boundaryCandidateIds={
  left_tibia:'left-distal-tibia-fibula-region-candidate',
  right_tibia:'right-distal-tibia-fibula-region-candidate',
  left_talus:'left-ankle-candidate',
  right_talus:'right-ankle-candidate'
};
for(const evidence of boundaryEvidence.records){
  const entry=catalog.entries.find(candidate=>candidate.id===evidence.sourceAssetId);
  assert.ok(entry,'Every boundary evidence record must resolve to a catalog asset.');
  assert.equal(entry.fileSha,evidence.sourceAssetGitBlobSha,
    evidence.sourceAssetId+' boundary evidence must pin the exact catalog GLB Git blob SHA.');
  assert.equal(evidence.candidateId,boundaryCandidateIds[evidence.sourceAssetId],
    evidence.sourceAssetId+' boundary evidence must map to its reviewed geometric candidate.');
  const actual=boundaryEvidenceRecomputed.find(candidate=>candidate.assetId===evidence.sourceAssetId);
  assert.ok(actual,evidence.sourceAssetId+' boundary evidence must be recomputed from decoded source geometry.');
  const component=actual.component;
  assert.equal(component.classification,evidence.classification);
  assert.equal(component.edgeCount,evidence.edgeCount);
  assert.equal(component.vertexCount,evidence.vertexCount);
  assert.equal(component.incidentTriangleCount,evidence.incidentTriangleCount);
  assert.equal(component.totalBoundaryLengthM,evidence.boundaryLengthM);
  assert.deepEqual(component.bounds,evidence.boundsSourceFrameM);
  assert.deepEqual(component.boundaryTriangleIndices,evidence.incidentTriangleIndices);
  assert.deepEqual(component.boundaryVertexCoordinates,evidence.boundaryVertexCoordinates);
  assert.deepEqual(component.boundaryEdges,evidence.boundaryEdges);
}
assert.equal(boundaryEvidenceRecomputed.length,4,
  'All four candidate boundary components must be recomputed from source geometry.');
console.log('PASS source-pinned boundary coordinate manifest: 4/4 components, exact GLB blob SHAs, vertices, edges, triangles and source-frame coordinates match decoded geometry.');

console.log('LOCAL TOPOLOGY LIMIT: shared POSITION-index edges establish mesh adjacency only. Boundary/non-manifold counts, triangle areas, aspect ratios and normal angles describe local source-mesh geometry; none identifies the anatomically correct articular surface, cartilage, ligament, joint capsule or a landmark. No source geometry, solver coordinate or transform is changed.');

console.log('SCREEN LIMIT: intersection witness coordinates are computed points on actual decoded source triangles under stored node transforms; they are geometric collision witnesses only, not anatomical landmark coordinates or centres. The full-mesh triangle-to-triangle minimum does not identify the anatomical articular patches or prove clinical articulation. The vertex-to-triangle value remains a sampled upper bound. No solver coordinates, corrections or transforms are generated or applied.');

const regionIds=new Set();
const landmarkIds=new Set();
let candidateCount=0;
for(const region of regionalPlan.regions){
  assert.ok(!regionIds.has(region.id),'Regional plan IDs must be unique.');
  regionIds.add(region.id);
  assert.equal(region.status,'awaiting_manual_mesh_annotation');
  assert.equal(region.candidateOnly,true,'Regional groups must remain explicitly candidate-only.');
  for(const landmark of region.landmarks){
    candidateCount++;
    assert.equal(typeof landmark.id,'string','Every regional landmark needs a stable ID.');
    assert.ok(landmark.id.trim().length>0,'Regional landmark IDs must not be blank.');
    assert.ok(!landmarkIds.has(landmark.id),'Regional landmark IDs must be globally unique: '+landmark.id);
    landmarkIds.add(landmark.id);
    assert.equal(typeof landmark.definition,'string','Every candidate needs an explicit definition boundary.');
    assert.ok(landmark.definition.trim().length>0,'Candidate definitions must not be blank: '+landmark.id);
    assert.ok(plannedAssetIds.has(landmark.assetId),'Landmark asset must be source-pinned: '+landmark.id);
    assert.equal(landmark.coordinate,null,'No unmeasured coordinate may be fabricated: '+landmark.id);
    assert.equal(landmark.measurementMethod,null);
    assert.equal(landmark.meshEvidence,null);
    assert.equal(landmark.reviewer,null);
    assert.equal(landmark.reviewStatus,'pending_expert_confirmation');
  }
}
assert.deepEqual([...regionIds].sort(),['lower-extremity-joints','pelvis-and-hip','shoulder-girdle']);
assert.equal(candidateCount,36);
assert.equal(landmarkIds.size,36,'All 36 regional candidate IDs must be unique.');
assert.equal(regionalPlan.safeguards.allCoordinatesMustRemainNullUntilMeasured,true);
assert.equal(regionalPlan.safeguards.noTransformMayBeSolvedOrAppliedFromThisPlan,true);
assert.equal(regionalPlan.safeguards.expertReviewRequired,true);

console.log('PASS skull.glb and c1_atlas.glb are GLB 2.0 containers with glTF asset.version 2.0 and exact template-pinned Git blob SHAs.');
console.log('PASS Khronos glTF 2.0 §3.4 establishes meters for linear coordinates in both exact assets.');
console.log('PASS Format units do not certify anatomical size calibration, landmark meaning, registration or clinical validity.');
console.log('PASS All real landmark coordinates and anatomical correspondences remain empty; transformation application stays disabled.');
console.log('Verified assets:',JSON.stringify([source,target]));

console.log('PASS all 179 catalog-pinned GLB files are GLB 2.0 containers with glTF asset.version 2.0 and exact Git blob SHAs.');
console.log('PASS all 179 catalog-pinned GLBs decoded: '+catalogPrimitiveTotal+' triangle primitives, '+catalogVertexTotal+' vertices and '+catalogTriangleTotal+' triangles.');
console.log('PASS decoded geometry has finite vertex coordinates, valid indices and source accessor bounds within the existing format-specific tolerances.');
console.log('PASS all 179 GLB node graphs validated: '+catalogNodeTotal+' nodes and '+catalogMeshNodeTotal+' visible mesh instances; '+catalogMatrixNodeTotal+' explicit matrix nodes, '+catalogTrsNodeTotal+' explicit TRS nodes.');
console.log('PASS composed mesh-node world matrices are finite and non-singular; negative-determinant mesh instances: '+catalogNegativeDeterminantMeshNodeTotal+' in '+reflectedMeshAssets.length+' assets ('+reflectedMeshAssets.join(', ')+').');
console.log('PASS all 179 actual decoded vertex sets were transformed through their composed GLB node matrices; no source files were modified.');
console.log('178 body-frame GLBs actual node-transformed vertex envelope (m): min='+JSON.stringify(bodyFrameBounds.min)+' max='+JSON.stringify(bodyFrameBounds.max)+' extent='+JSON.stringify(bodyFrameBounds.max.map((value,axis)=>value-bodyFrameBounds.min[axis]))+'; vertex instances='+bodyFrameVertexInstanceTotal+'.');
console.log('Separate skull local-unregistered frame envelope (m): min='+JSON.stringify(isolatedSkullBounds.min)+' max='+JSON.stringify(isolatedSkullBounds.max)+' extent='+JSON.stringify(isolatedSkullBounds.extent)+'.');


console.log('PASS regional pelvis, shoulder and lower-extremity plan pins 20 exact catalog GLBs and validates their Git blob SHAs.');
console.log('PASS Khronos glTF 2.0 §3.4 meter units apply to all 179 exact catalog assets; this is format-unit evidence, not anatomical size calibration.');
console.log('PASS all 36 candidate landmarks remain coordinate-empty and expert-review-blocked; no registration can be applied.');
