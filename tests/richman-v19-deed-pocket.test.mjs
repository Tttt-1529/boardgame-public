import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseAngelDeedPocket as pocket} from '../public/richman/next/angel-deed-pocket.mjs';
const b={min:[-.54,-.36,-.25],max:[.52,.51,.48]};
function separate(a,b,gap=0){return a.x+a.width+gap<=b.x||b.x+b.width+gap<=a.x||a.y+a.height+gap<=b.y||b.y+b.height+gap<=a.y;}
test('real receipt full travel bounds miss the triggering parcel, heads, HUD and pivot labels at sixteen screen placements',()=>{
 for(const w of [320,460,720,900])for(const x of [w*.15,w*.43,w*.57,w*.82]){
  const anchor={x,y:130},viewport={width:w,height:320},protectedRects=[
   {x:x-12,y:118,width:24,height:24},{x:x-22,y:160,width:36,height:20},
   {x:w-104,y:0,width:105,height:26},{x:0,y:0,width:101,height:26}
  ];
  const result=pocket({anchor,viewport,bounds:b,ratio:w/34,protectedRects});
  assert.ok(result,JSON.stringify({w,x}));const r=result.rect;
  if(w>=700)assert.ok(r.width>=36);
  assert.ok(r.x>6&&r.y>6&&r.x+r.width<w-6&&r.y+r.height<320-6);
  assert.ok(protectedRects.every(x=>separate(r,x,6)));
 }
});
test('empty or packed boards fall back safely, preferred pocket faces the island center when legal',()=>{
 const row={viewport:{width:700,height:400},anchor:{x:615,y:180},bounds:b,ratio:27};
 assert.equal(pocket(row).side,-1);
 assert.equal(pocket({...row,anchor:{x:35,y:160}}).side,1);
 assert.equal(pocket({...row,protectedRects:[{x:0,y:0,width:700,height:400}]}),null);
 assert.equal(pocket({...row,anchor:{x:NaN,y:1}}),null);
});
