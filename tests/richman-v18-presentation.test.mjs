import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {createRake,CAMERA_RAKE_MS,createSequenceClock,showRollInUI,onceClipTime,parcelStand,neutralFoot,ANGEL_PLOT_SCALE} from '../public/richman/next/angel-beat-runtime.mjs';
import {framing,worldTile,projectTile,BOARD_UNIT} from '../public/richman/next/board-projection.mjs';
import {diceBeat} from '../public/richman/next/angel-dice-stage.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
const eps=1e-5;
test('frame rake: stable world-to-SVG projection at every point and no tilt jump when interrupting a transition',()=>{
 const rake=createRake(),to=53;
 assert.equal(rake.sample(44,0),44);
 assert.equal(rake.sample(to,30),44);
 const tile=boardFor({mapId:'angel',mode:'free',edition:4}).tiles[31];
 let prior=44,worst=0;
 for(let dt=0;dt<=CAMERA_RAKE_MS;dt+=1000/60){
  const p=rake.sample(to,30+dt);worst=Math.max(worst,p-prior);prior=p;
  const d=BOARD_UNIT,f=framing(p),c=new T.OrthographicCamera(-550*d,550*d,(370+f.down)*d,(-370+f.down)*d,.1,150);
  c.position.set(0,35*f.sin,35*f.cos);c.lookAt(0,0,0);c.updateMatrixWorld();
  const [a,b]=worldTile(tile),q=new T.Vector3(a,tile.elevation,b).project(c),[x,y]=projectTile(tile,p);
  assert.ok(Math.abs((q.x+1)*550-x)<eps);assert.ok(Math.abs((1-q.y)*370-y)<eps);
 }
 assert.ok(worst<1.04,worst);
 assert.equal(rake.sample(to,31+CAMERA_RAKE_MS),53);
 assert.equal(rake.sample(44,500),53);
 const current=rake.sample(44,572);
 assert.equal(rake.sample(53,572),current);
 assert.equal(rake.sample(53,580,true),53);
 console.log('camera 44→53 authored max degrees per ideal 60-Hz frame:',worst.toFixed(4));
});
test('cue time cannot rewind within one motion; score is shown only on the settled dice in full 3D',()=>{
 const c=createSequenceClock();assert.equal(c.sample(1000,{serial:1}),1000);assert.equal(c.sample(987,{serial:1}),1000);
 assert.equal(c.sample(800,{serial:2}),800);assert.equal(c.sample(700,null),700);assert.equal(c.sample(679,{serial:3}),679);
 const g={mapId:'angel',motion:{kind:'dice',start:200,end:1230}};
 assert.equal(showRollInUI(g,940,false,true,diceBeat),false);
 assert.equal(showRollInUI(g,942,false,true,diceBeat),true);
 assert.equal(showRollInUI(g,200,true,true,diceBeat),true);
 assert.equal(showRollInUI(g,200,false,false,diceBeat),true);
 assert.equal(onceClipTime(1.07,1),1.07*.99999);assert.equal(onceClipTime(1.07,3),onceClipTime(1.07,1));
});
test('arrival anchor is within the plot, ahead of the occupied facade and on the plinth after upgrading and resale',()=>{
 const facadeZ=(-.33+.89/2+.07)*ANGEL_PLOT_SCALE,edge=.60*ANGEL_PLOT_SCALE;
 const estate={level:3,owner:'p0'},p=[{id:'p0',position:31}];
 assert.ok(.71>edge);
 const s=parcelStand(estate,p,31,'p0');
 assert.ok(s.z>facadeZ+.15&&s.z<edge-.10);
 assert.ok(s.rise>.13*ANGEL_PLOT_SCALE&&s.rise-(.13*ANGEL_PLOT_SCALE)<.013);
 assert.deepEqual(s,parcelStand({...estate,owner:'p1'},p,31,'p0'));
 console.log('level-3 plot front anchor',s.z,'inside front edge',edge.toFixed(3),'previous offset .71');
});
test('original four cast: Idle floor calibrations, axes, joints and sampled silhouettes remain finite across 5 actions',async()=>{
 const roles=['courier','fox','pilot','garden'];
 for(const [i,name] of roles.entries()){
  const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-'+name+'.glb',import.meta.url));
  const g=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const mix=new T.AnimationMixer(g.scene),box=new T.Box3(),size=new T.Vector3();
  for(const clip of g.animations){
   mix.stopAllAction();
   const a=mix.clipAction(clip).reset().setLoop(T.LoopOnce,1).play();a.clampWhenFinished=true;
   for(const f of [0,.2,.4,.6,.8,1]){
    mix.setTime(onceClipTime(clip.duration,f));box.setFromObject(g.scene,true);
    box.getSize(size);assert.ok(size.toArray().every(Number.isFinite));
    assert.ok(size.x>.40&&size.y>1.2&&size.y<5&&size.z>.30,name+' '+clip.name+' '+size.toArray());
    if(clip.name==='Idle')assert.ok(Math.abs(neutralFoot(i)-box.min.y)<.0016,name+' feet calibration');
   }
  }
  assert.ok(g.scene.getObjectByName('socket_ground'));
  assert.equal(g.animations.length,5);
 }
});
