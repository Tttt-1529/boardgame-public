import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {focusPoint,sampleAngelFocus,setNativeFocus} from '../public/richman/next/angel-camera-focus.mjs';
import {BOARD_UNIT,framing,worldTile,projectTile} from '../public/richman/next/board-projection.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
const map=boardFor({mapId:'angel',mode:'free',edition:4});
const EPS=1e-8;
test('every route tile, at 44/53 degrees and panoramic/mobile sizes, stays aligned to native lens and scaled SVG',()=>{
 for(const pitch of [44,48.11,53])for(const [w,h] of [[855,575],[389,262],[1280,860]])for(const f of [{zoom:1,x:50,y:50},{zoom:1.29,x:17,y:82},{zoom:1.38,x:88,y:18}]){
  const D=BOARD_UNIT,{sin,cos,down}=framing(pitch);
  const c=new T.OrthographicCamera(-550*D,550*D,(370+down)*D,(-370+down)*D,.1,150);
  c.position.set(0,35*sin,35*cos);c.lookAt(0,0,0);c.updateMatrixWorld();
  assert.equal(setNativeFocus(c,f,w,h),f.zoom>1);
  for(const tile of map.tiles){
   const [x,z]=worldTile(tile),p=new T.Vector3(x,tile.elevation,z).project(c);
   const [u,v]=projectTile(tile,pitch),[a,b]=focusPoint(u/11,v/7.4,f);
   assert.ok(Math.abs(a-(p.x+1)*50)<EPS&&Math.abs(b-(1-p.y)*50)<EPS,'tile '+tile.id);
  }
  setNativeFocus(c,{zoom:1},w,h);assert.ok(!c.view?.enabled);
 }
});
test('focused ring moves by the same vector as a screen-opposite target; not fixed until route choice',()=>{
 const f={zoom:1.29,x:17,y:82};
 const far=focusPoint(77,25,f); assert.ok(Math.hypot(far[0]-77,far[1]-25)>20);
 assert.deepEqual(focusPoint(f.x,f.y,f).map(v=>Math.round(v)),[f.x,f.y]);
 const g={players:[{id:'p',position:31}],pending:{kind:'route'},actor:'p',mapId:'angel'};
 assert.deepEqual(sampleAngelFocus(g,map,100,53),{zoom:1,x:50,y:50,beat:'choose'});
 assert.deepEqual(sampleAngelFocus({...g,motion:{kind:'dice',actor:'p',start:0,end:1000}},map,500,44,true),{zoom:1,x:50,y:50,beat:'overview'});
});
