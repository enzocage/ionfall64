import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
const {mapFile,makeTree,patchMesh,mapSpatial}=new Function(
  ['bsp','routes'].map(f=>file('web/'+f+'.js')).join('\n')+
  ';return {mapFile,makeTree,patchMesh,mapSpatial}')();
assert.throws(()=>mapFile(new Uint8Array(144)));
const bad=new Uint8Array(144);
bad.set([73,66,83,80,46]);
assert.throws(()=>mapFile(bad));
const points=[],tri=[];
patchMesh({w:3,h:3,n:9},i=>[i%3,i===4?4:0,i/3|0,0,0,0,0],
  p=>points.push(p)-1,(a,b,c)=>tri.push([a,b,c]));
assert.equal(tri.length,18);
assert.equal(points.length,16);
assert.ok(points[5][1]>.75);
assert.equal(points[0][1],0);
const {tree,ordered}=makeTree(points.map((p,i)=>({lo:p.slice(0,3),hi:p.slice(0,3),record:i})),3);
assert.equal(tree[0][6],tree.length);
assert.equal(tree.reduce((s,n)=>s+n[8],0),ordered.length);
for(const [i,n] of tree.entries())assert.ok(n[6]>i&&n[6]<=tree.length);
const floor=[-6,-1,-6,6,0,6,0,6,1,0];
const deck=[-2,3,-4,2,4,4,0,6,1,0];
const spatial=mapSpatial({hulls:[floor,deck]});
assert.equal(spatial.ground([0,5,0]),4);
assert.equal(spatial.ground([0,2,0]),0);
assert.equal(spatial.ground([8,2,0]),-Infinity);
console.log('IBSP · invalid headers, patch tessellation, branch extents and stacked floor probes OK');
