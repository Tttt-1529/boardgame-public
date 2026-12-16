import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {parcelStand} from '../public/richman/next/angel-beat-runtime.mjs';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
import {createAngelCrowdProjector,layoutAngelCrowds} from '../public/richman/next/angel-crowd-readability.mjs';
globalThis.self??=globalThis;
const viewport={width:390,height:250};
const mk=(id,slot,x,y,tile=4)=>({id,slot,tile,face:{x,y,width:25,height:24}});
const noIntersect=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y;
test('same settled tile AND visible screen collision only, fixed numeric order and seat swatches',()=>{
 const faces=[mk('p4',4,144,126),mk('p1',1,152,130),mk('p3',3,155,125),mk('p2',2,159,131)];
 const [g]=layoutAngelCrowds({viewport,pawns:faces});
 assert.deepEqual(g.ids,['p1','p2','p3','p4']);
 assert.deepEqual(g.seats,SEAT_LOOK.slice(0,4).map(({color,shape},i)=>({slot:i+1,color,shape})));
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.slice().reverse()}),[g]);
 assert.ok(faces.every(p=>noIntersect(g.rect,p.face)));
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.map((p,i)=>({...p,tile:i}))}),[]);
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.map((p,i)=>({...p,face:{...p.face,x:25+65*i}}))}),[]);
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.map((p,i)=>({...p,settled:i===0}))}),[]);
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces,routeChoice:true}),[]);
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.map(p=>({...p,visible:false}))}),[]);
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces.map(p=>({...p,face:{...p.face,x:-20}}))}),[]);
});
test('a real visible badge collision can trigger, protected regions move or suppress the strip',()=>{
 const faces=[mk('p1',1,132,129),mk('p4',4,172,129)];
 const badges=[{x:145,y:161,width:28,height:13},{x:158,y:162,width:28,height:13}];
 assert.deepEqual(layoutAngelCrowds({viewport,pawns:faces}),[]);
 const pawns=faces.map((p,i)=>({...p,badge:badges[i]}));
 const [standard]=layoutAngelCrowds({viewport,pawns});
 assert.ok(standard);
 const avoid={x:standard.rect.x-2,y:standard.rect.y-3,width:standard.rect.width+4,height:standard.rect.height+6};
 const [alternative]=layoutAngelCrowds({viewport,pawns,protectedRects:[avoid]});
 assert.ok(alternative);assert.ok(noIntersect(alternative.rect,avoid));
 assert.deepEqual(layoutAngelCrowds({viewport,pawns,protectedRects:[{x:0,y:0,width:390,height:250}]}),[]);
});
test('actual 44° Angel map projection and four authored GLB pivots on production parcelStand positions',async()=>{
 const roles=['courier','fox','pilot','garden'];
 const players=roles.map((id,i)=>({id,position:4,avatar:i}));
 const camera=new T.OrthographicCamera(-17.05,17.05,11.47,-11.47,.1,100);
 const p=44*Math.PI/180;
 camera.position.set(0,Math.sin(p)*34,Math.cos(p)*34);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const world=camera.matrixWorld.toArray(),projection=camera.projectionMatrix.toArray(),project=createAngelCrowdProjector(T);
 const paws=await Promise.all(players.map(async(p,i)=>{
  const b=await readFile(new URL('../public/richman/next/angel-cast/char-'+p.id+'.glb',import.meta.url));
  const model=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
  const d=parcelStand({level:3},players,p.position,p.id),k=d.crowdScale*1.03;
  model.position.set(d.x,d.rise,d.z);model.scale.setScalar(k);
  let face;model.traverse(n=>{if(!face&&/^pivot[_ ]head(?:[._]?\d{3})?$/.test(n.userData?.name??n.name))face=n;});
  assert.ok(face, p.id);
  return project(camera,viewport,{id:p.id,role:p.id,tile:p.position,slot:i+1,active:i===0,scale:k,
   head:face.getWorldPosition(new T.Vector3()),foot:[d.x,d.rise,d.z]});
 }));
 const [crowd]=layoutAngelCrowds({viewport,pawns:paws});
 assert.ok(crowd);assert.deepEqual(crowd.seats.map(s=>s.slot),[1,2,3,4]);
 assert.ok(crowd.rect.width<=100&&crowd.rect.height<=27);
 assert.ok(paws.every(o=>noIntersect(o.face,crowd.rect)));
 assert.deepEqual(camera.matrixWorld.toArray(),world);
 assert.deepEqual(camera.projectionMatrix.toArray(),projection);
});

test('optional fifth lord uses exact crown, keeps human slots and remains inside a 390px view',()=>{
 const humans=[mk('first',1,159,129),mk('second',2,164,131),mk('third',3,170,132),mk('fourth',4,171,129)];
 const [normal]=layoutAngelCrowds({viewport,pawns:humans});
 const [group]=layoutAngelCrowds({viewport,pawns:[...humans,mk('lord',5,169,128)]});
 assert.deepEqual(group.seats.slice(0,4),normal.seats);
 assert.deepEqual(group.seats[4],{slot:5,color:SEAT_LOOK[4].color,shape:'crown',label:'王'});
 assert.equal(group.rect.width,116);assert.equal(group.rect.height,26);
 assert.ok(group.rect.x>=0&&group.rect.x+group.rect.width<=viewport.width);
});
