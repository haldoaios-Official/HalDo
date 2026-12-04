import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Thorax source-space audit for 12 paired ribs and the two-mesh sternum.
 * The left-side GLBs intentionally retain their original X mirror transform.
 * This verifies metadata, transforms, mirrored bounds and geometry counts.
 */
const ribs = [
  { number:1, left:'left_rib_1', right:'right_rib_1', vertices:392, triangles:624 },
  { number:2, left:'left_rib_2', right:'right_rib_2', vertices:380, triangles:578 },
  { number:3, left:'left_rib_3', right:'right_rib_3', vertices:373, triangles:568 },
  { number:4, left:'left_rib_4', right:'right_rib_4', vertices:355, triangles:542 },
  { number:5, left:'left_rib_5', right:'right_rib_5', vertices:296, triangles:470 },
  { number:6, left:'left_rib_6', right:'right_rib_6', vertices:304, triangles:484 },
  { number:7, left:'left_rib_7', right:'right_rib_7', vertices:320, triangles:504 },
  { number:8, left:'left_rib_8', right:'right_rib_8', vertices:338, triangles:536 },
  { number:9, left:'left_rib_9', right:'right_rib_9', vertices:345, triangles:536 },
  { number:10, left:'left_rib_10', right:'right_rib_10', vertices:312, triangles:448 },
  { number:11, left:'left_rib_11', right:'right_rib_11', vertices:281, triangles:444 },
  { number:12, left:'left_rib_12', right:'right_rib_12', vertices:262, triangles:410 }
];
const sternumExpected = [
  { node:'Body of sternum', vertices:1027, triangles:1494 },
  { node:'Manubrium of sternum', vertices:825, triangles:1348 }
];

function parseGlb(path,label){
  const bytes=readFileSync(new URL(path,import.meta.url));
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  assert.equal(bytes.toString('ascii',0,4),'glTF',label+': GLB signature required');
  assert.equal(view.getUint32(4,true),2,label+': glTF 2.0 required');
  assert.equal(view.getUint32(8,true),bytes.byteLength,label+': GLB declared byte length must match');
  let offset=12,json=null,binaryLength=0;
  while(offset<bytes.byteLength){
    assert.ok(offset+8<=bytes.byteLength,label+': chunk header must be within file');
    const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;
    assert.ok(offset+length<=bytes.byteLength,label+': chunk must be within file');
    if(type===0x4E4F534A){assert.equal(json,null,label+': one JSON chunk expected');json=JSON.parse(bytes.toString('utf8',offset,offset+length).trim());}
    if(type===0x004E4942)binaryLength+=length;
    offset+=length;
  }
  assert.ok(json,label+': JSON chunk required');
  assert.equal(json.asset?.version,'2.0',label+': asset must be glTF 2.0');
  assert.equal(json.asset?.generator,'Osteo3D Open3Dmodel extractor',label+': unexpected export generator');
  assert.ok(json.extensionsRequired?.includes('KHR_draco_mesh_compression'),label+': Draco extension required');
  assert.ok(binaryLength>=json.buffers?.[0]?.byteLength,label+': embedded buffer length mismatch');
  return json;
}
function triangles(json,primitive){
  const position=json.accessors[primitive.attributes.POSITION];
  const indices=Number.isInteger(primitive.indices)?json.accessors[primitive.indices]:null;
  const count=indices?.count??position.count,mode=primitive.mode??4;
  return mode===5||mode===6?Math.max(0,count-2):Math.floor(count/3);
}
function getSingleRib(json,id,side,number){
  const root=json.nodes.find(node=>node.extras?.bone_id===id);
  assert.ok(root,side+' rib '+number+': bone_id missing');
  assert.equal(root.extras.mirrored_from_right,side==='left',side+' rib '+number+': mirror provenance mismatch');
  const meshNodeIndex=(root.children||[]).find(index=>Number.isInteger(json.nodes[index]?.mesh));
  assert.ok(Number.isInteger(meshNodeIndex),side+' rib '+number+': child mesh node missing');
  const meshNode=json.nodes[meshNodeIndex];
  assert.equal(meshNode.mesh,0,side+' rib '+number+': unexpected mesh index');
  for(const key of ['matrix','translation','rotation']){
    assert.equal(meshNode[key],undefined,side+' rib '+number+': unexpected '+key+' transform');
  }
  if(side==='left')assert.deepEqual(meshNode.scale,[-1,1,1],'left rib '+number+': original X mirror scale must be retained');
  else assert.equal(meshNode.scale,undefined,'right rib '+number+': do not invent a local scale');
  const mesh=json.meshes[meshNode.mesh];
  assert.equal(mesh.primitives?.length,1,side+' rib '+number+': expected one primitive');
  const primitive=mesh.primitives[0],position=json.accessors[primitive.attributes.POSITION];
  assert.ok(position&&position.type==='VEC3'&&position.componentType===5126,side+' rib '+number+': float VEC3 positions required');
  return {root,meshNode,primitive,position,triangles:triangles(json,primitive)};
}
const audited=[];
for(const rib of ribs){
  const rightJson=parseGlb('../models/adult_male/'+rib.right+'.glb',rib.right);
  const leftJson=parseGlb('../models/adult_male/'+rib.left+'.glb',rib.left);
  const right=getSingleRib(rightJson,rib.right,'right',rib.number);
  const left=getSingleRib(leftJson,rib.left,'left',rib.number);
  for(const [field] of [['count'],['min'],['max']]){
    assert.deepEqual(left.position[field],right.position[field],
      'left/right rib '+rib.number+': source accessor '+field+' must match before the original mirror transform');
  }
  assert.equal(right.position.count,rib.vertices,'right rib '+rib.number+': vertex count changed');
  assert.equal(left.position.count,rib.vertices,'left rib '+rib.number+': vertex count changed');
  assert.equal(right.triangles,rib.triangles,'right rib '+rib.number+': triangle count changed');
  assert.equal(left.triangles,rib.triangles,'left rib '+rib.number+': triangle count changed');
  const min=right.position.min,max=right.position.max;
  const rightWorld={min:[...min],max:[...max]};
  const leftWorld={min:[-max[0],min[1],min[2]],max:[-min[0],max[1],max[2]]};
  assert.ok(rightWorld.max[0]<0,'right rib '+rib.number+': expected right-side X<0 in source frame');
  assert.ok(leftWorld.min[0]>0,'left rib '+rib.number+': original mirror must place it on X>0');
  for(let axis=1;axis<3;axis++){
    assert.ok(Math.abs(leftWorld.min[axis]-rightWorld.min[axis])<1e-8,'rib '+rib.number+': mirrored pair Y/Z minima must match');
    assert.ok(Math.abs(leftWorld.max[axis]-rightWorld.max[axis])<1e-8,'rib '+rib.number+': mirrored pair Y/Z maxima must match');
  }
  const centerY=(min[1]+max[1])/2;
  audited.push({number:rib.number,vertices:rib.vertices,triangles:rib.triangles,centerY,rightWorld,leftWorld});
}
for(let i=1;i<audited.length;i++){
  assert.ok(audited[i-1].centerY>audited[i].centerY,'rib levels must descend in order 1→12');
}

const sternumJson=parseGlb('../models/adult_male/sternum.glb','sternum');
const sternumRoot=sternumJson.nodes.find(node=>node.extras?.bone_id==='sternum');
assert.ok(sternumRoot,'sternum: bone_id metadata missing');
assert.equal(sternumRoot.extras.mirrored_from_right,false,'sternum: should not be mirrored');
const sternumMeshes=(sternumRoot.children||[]).map(index=>sternumJson.nodes[index]).filter(node=>Number.isInteger(node?.mesh));
assert.equal(sternumMeshes.length,2,'sternum must keep body and manubrium as two separate meshes');
const sternumStats=[];
for(const expected of sternumExpected){
  const meshNode=sternumMeshes.find(node=>node.name===expected.node);
  assert.ok(meshNode,'sternum: '+expected.node+' missing');
  for(const key of ['matrix','translation','rotation','scale'])assert.equal(meshNode[key],undefined,'sternum: unexpected '+key+' transform on '+expected.node);
  const mesh=sternumJson.meshes[meshNode.mesh];
  assert.equal(mesh.primitives?.length,1,'sternum: expected one primitive for '+expected.node);
  const primitive=mesh.primitives[0],position=sternumJson.accessors[primitive.attributes.POSITION];
  const triangleCount=triangles(sternumJson,primitive);
  assert.equal(position.count,expected.vertices,'sternum: vertex count mismatch for '+expected.node);
  assert.equal(triangleCount,expected.triangles,'sternum: triangle count mismatch for '+expected.node);
  sternumStats.push({node:expected.node,vertices:position.count,triangles:triangleCount,min:position.min,max:position.max});
}
const sternumMin=sternumStats.reduce((a,x)=>a.map((v,i)=>Math.min(v,x.min[i])),[Infinity,Infinity,Infinity]);
const sternumMax=sternumStats.reduce((a,x)=>a.map((v,i)=>Math.max(v,x.max[i])),[-Infinity,-Infinity,-Infinity]);
const sternumCenter=sternumMin.map((v,i)=>(v+sternumMax[i])/2);
assert.ok(Math.abs(sternumCenter[0])<0.0001,'sternum: center must align with the common sagittal mid-plane');
assert.ok(sternumCenter[2]>0,'sternum: must sit anterior to the vertebral origin in the source coordinate frame');

const ribVertices=ribs.reduce((sum,r)=>sum+2*r.vertices,0);
const ribTriangles=ribs.reduce((sum,r)=>sum+2*r.triangles,0);
const sternumVertices=sternumStats.reduce((sum,x)=>sum+x.vertices,0);
const sternumTriangles=sternumStats.reduce((sum,x)=>sum+x.triangles,0);
assert.equal(ribVertices,7916);
assert.equal(ribTriangles,12288);
assert.equal(sternumVertices,1852);
assert.equal(sternumTriangles,2842);
console.log('HalDo rib-cage source transform audit: PASS');
console.log('24 original ribs + 2 sternum meshes · 25 GLB files · matching left/right source geometry.');
console.log('Left ribs retain their original X mirror transform; right ribs remain untransformed.');
console.log('Rib levels 1–12 are ordered, side bounds mirror across X, and the two sternum meshes are centered.');
console.log('Total: 26 meshes · 9,768 vertices · 15,130 triangles.');
console.log('LIMIT: transform compatibility and mirrored geometry are not proof of rib-to-vertebra joint fit or cartilage attachment.');
