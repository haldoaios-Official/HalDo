import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Cross-asset registration contract for the male thoracic spine and rib cage.
 * This is a source-space compatibility audit, not a proof of joint contact.
 */
function parseGlb(path,label){
  const bytes=readFileSync(new URL(path,import.meta.url));
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  assert.equal(bytes.toString('ascii',0,4),'glTF',label+': GLB signature required');
  assert.equal(view.getUint32(4,true),2,label+': glTF 2.0 required');
  assert.equal(view.getUint32(8,true),bytes.byteLength,label+': declared length must match');
  let offset=12,json=null;
  while(offset<bytes.byteLength){
    assert.ok(offset+8<=bytes.byteLength,label+': chunk header must be in bounds');
    const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;
    assert.ok(offset+length<=bytes.byteLength,label+': chunk must be in bounds');
    if(type===0x4E4F534A){assert.equal(json,null,label+': exactly one JSON chunk expected');json=JSON.parse(bytes.toString('utf8',offset,offset+length).trim());}
    offset+=length;
  }
  assert.ok(json,label+': JSON chunk required');
  assert.equal(json.asset?.version,'2.0',label+': glTF 2.0 required');
  assert.equal(json.asset?.generator,'Osteo3D Open3Dmodel extractor',label+': source exporter mismatch');
  assert.ok(json.extensionsRequired?.includes('KHR_draco_mesh_compression'),label+': Draco source geometry required');
  return json;
}
function singleMesh(json,id,label){
  const root=json.nodes.find(node=>node.extras?.bone_id===id);
  assert.ok(root,label+': matching source bone_id missing');
  const childNodes=(root.children||[]).map(index=>json.nodes[index]).filter(node=>Number.isInteger(node?.mesh));
  assert.equal(childNodes.length,1,label+': expected exactly one mesh node');
  const node=childNodes[0];
  const mesh=json.meshes[node.mesh];
  assert.ok(mesh&&mesh.primitives?.length===1,label+': expected one mesh primitive');
  const accessor=json.accessors[mesh.primitives[0].attributes?.POSITION];
  assert.ok(accessor&&accessor.type==='VEC3'&&accessor.componentType===5126,label+': float VEC3 positions required');
  assert.ok(accessor.min?.length===3&&accessor.max?.length===3,label+': POSITION bounds required');
  for(const [axis,key] of ['x','y','z'].entries()){
    assert.ok(Number.isFinite(accessor.min[axis])&&Number.isFinite(accessor.max[axis])&&accessor.max[axis]>accessor.min[axis],label+': non-degenerate '+key+' bounds required');
  }
  return {root,node,accessor};
}
function assertIdentityNode(node,label,{allowMirror=false}={}){
  for(const field of ['matrix','translation','rotation'])assert.equal(node[field],undefined,label+': unexpected '+field+' transform');
  if(allowMirror)assert.deepEqual(node.scale,[-1,1,1],label+': the original left-rib X mirror must be retained');
  else assert.equal(node.scale,undefined,label+': no local scale may be invented');
}

const generatorSet=new Set();
const vertebrae=[];
const ribs=[];
for(let level=1;level<=12;level++){
  const vertebraId='t'+level;
  const vertebraJson=parseGlb('../models/adult_male/'+vertebraId+'.glb',vertebraId);
  generatorSet.add(vertebraJson.asset.generator);
  const vertebra=singleMesh(vertebraJson,vertebraId,'Thoracic vertebra '+level);
  assertIdentityNode(vertebra.node,'Thoracic vertebra '+level);
  assert.ok(Math.abs((vertebra.accessor.min[0]+vertebra.accessor.max[0])/2)<0.0001,
    'Thoracic vertebra '+level+': source bounds must remain centered on the sagittal mid-plane');
  vertebrae.push(vertebra);
  const rightId='right_rib_'+level,leftId='left_rib_'+level;
  const rightJson=parseGlb('../models/adult_male/'+rightId+'.glb',rightId);
  const leftJson=parseGlb('../models/adult_male/'+leftId+'.glb',leftId);
  generatorSet.add(rightJson.asset.generator);generatorSet.add(leftJson.asset.generator);
  const right=singleMesh(rightJson,rightId,'Right rib '+level);
  const left=singleMesh(leftJson,leftId,'Left rib '+level);
  assertIdentityNode(right.node,'Right rib '+level);
  assertIdentityNode(left.node,'Left rib '+level,{allowMirror:true});
  assert.equal(right.accessor.count,left.accessor.count,'Rib '+level+': left/right vertex counts must match');
  assert.deepEqual(right.accessor.min,left.accessor.min,'Rib '+level+': left/right source minimum must match before native mirror');
  assert.deepEqual(right.accessor.max,left.accessor.max,'Rib '+level+': left/right source maximum must match before native mirror');
  assert.ok(right.accessor.max[0]<0,'Right rib '+level+': source X bounds must remain on the right-side half-space');
  const leftAfterMirror={min:-left.accessor.max[0],max:-left.accessor.min[0]};
  assert.ok(leftAfterMirror.min>0,'Left rib '+level+': native X mirror must place its bounds on the opposite half-space');
  const overlapY=Math.min(vertebra.accessor.max[1],right.accessor.max[1])-
    Math.max(vertebra.accessor.min[1],right.accessor.min[1]);
  assert.ok(overlapY>0,'Rib '+level+' must share a non-empty source-Y interval with matching T'+level);
  ribs.push({level,overlapY,vertebraY:[vertebra.accessor.min[1],vertebra.accessor.max[1]],ribY:[right.accessor.min[1],right.accessor.max[1]]});
}
const sternumJson=parseGlb('../models/adult_male/sternum.glb','sternum');
generatorSet.add(sternumJson.asset.generator);
const sternumRoot=sternumJson.nodes.find(node=>node.extras?.bone_id==='sternum');
assert.ok(sternumRoot,'Sternum source bone_id missing');
const sternumNodes=(sternumRoot.children||[]).map(index=>sternumJson.nodes[index]).filter(node=>Number.isInteger(node?.mesh));
assert.equal(sternumNodes.length,2,'Sternum must contain two separate mesh parts');
const sternumBounds=[];
for(const [index,node] of sternumNodes.entries()){
  assertIdentityNode(node,'Sternum mesh '+index);
  const mesh=sternumJson.meshes[node.mesh];
  assert.ok(mesh?.primitives?.length===1,'Sternum mesh '+index+': exactly one primitive expected');
  const accessor=sternumJson.accessors[mesh.primitives[0].attributes?.POSITION];
  assert.ok(accessor?.min?.length===3&&accessor?.max?.length===3,'Sternum mesh '+index+': POSITION bounds required');
  sternumBounds.push({name:node.name,min:accessor.min,max:accessor.max});
}
assert.equal(generatorSet.size,1,'All T1-T12, 24 ribs and sternum files must come from the same GLB export generator');
const sternumMinX=Math.min(...sternumBounds.map(item=>item.min[0]));
const sternumMaxX=Math.max(...sternumBounds.map(item=>item.max[0]));
const sternumMinZ=Math.min(...sternumBounds.map(item=>item.min[2]));
const thoracicMaxZ=Math.max(...vertebrae.map(item=>item.accessor.max[2]));
assert.ok(Math.abs((sternumMinX+sternumMaxX)/2)<0.0001,'Sternum bounds must remain centered on the sagittal mid-plane');
assert.ok(sternumMinZ>thoracicMaxZ,'Sternum source-Z bounds must remain anterior to all T1-T12 vertebral-body source bounds');

console.log('HalDo spine-thorax cross-source registration audit: PASS');
console.log('12/12 corresponding rib levels share a non-empty source-Y interval with T1-T12.');
console.log('All 37 source files use the same Osteo3D GLB exporter and preserve original node transforms.');
console.log('All 12 left-rib X mirrors remain native; right ribs and thoracic vertebrae remain unscaled.');
console.log('The two sternum meshes remain distinct, centered on X and anterior to the T1-T12 vertebral-body Z bounds.');
for(const item of ribs)console.log('T'+item.level+' / rib '+item.level+': source-Y overlap '+item.overlapY.toFixed(6));
console.log('LIMIT: coordinate overlap and source-transform compatibility do not prove vertebral facet/rib-head fit, joint contact, costal-cartilage attachment or clinical validity.');
