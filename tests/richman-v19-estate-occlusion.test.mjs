import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
import {angelEstateVolumes,angelViewObstructions,easeAngelCutaways} from '../public/richman/next/angel-estate-occlusion.mjs';
const direction={x:0,y:Math.sin(44*Math.PI/180),z:Math.cos(44*Math.PI/180)};
const generic={tile:91,x:.55,z:1.33,y:0,scale:1,level:4,building:'house'};
const n=(x,y,z)=>({x,y,z});
test('a ray uses a real physical gable; houses behind, empty plots and parks are not cut',()=>{
 const v=angelEstateVolumes([generic,{...generic,tile:92,z:-1.6},{...generic,tile:93,building:'park'},{...generic,tile:94,level:0}]);
 const need={kind:'pawn',minRays:2,rays:[n(.52,.57,.3),n(.58,.65,.3),n(.69,.81,.3)]};
 const got=angelViewObstructions(v,[need],direction);
 assert.deepEqual(got.map(r=>r.tile),[91]);
 assert.equal(angelViewObstructions(v,[{...need,rays:[n(.43,2.13,.5),n(.54,2.2,.5)]}],direction).length,0);
 assert.equal(angelViewObstructions(v,[{...need,rays:[n(.55,.56,3),n(.58,.6,3)]}],direction).length,0);
});
test('actual Angel 13→14 travelling torso and foot disappear behind the occupied high 14, not a neighbour',()=>{
 const g=createGame({seats:[{id:'a',name:'a'},{id:'b',name:'b'}],seed:248,mapId:'angel',mode:'free'});
 const m=boardFor(g),t=m.tiles[14],u=m.tiles[13],[x,z]=worldTile(t),[a,b]=worldTile(u);
 const volume=angelEstateVolumes([{...generic,tile:14,x,z,y:t.elevation??0,scale:.89},
  {...generic,tile:51,x:x+3,z,y:t.elevation??0,scale:.89}]);
 const q=.74,floor=(u.elevation??0)*(1-q)+(t.elevation??0)*q,px=a+(x-a)*q+.045,pz=b+(z-b)*q+.36;
 const seen=angelViewObstructions(volume,[{kind:'pawn',minRays:2,rays:[
  n(px-.13,floor+.79,pz),n(px+.13,floor+.79,pz),n(px,floor+1.3,pz),n(px,floor+.57,pz)]}],direction);
 assert.deepEqual(seen.map(x=>x.tile),[14]);
 assert.equal(angelViewObstructions(volume,[{kind:'pawn',rays:[n(x+.045,(t.elevation??0)+.96,z+.36)]}],direction).length,0);
});
test('blur state eases opening and restoring only in local visual time and low motion has no transition or lingering region',()=>{
 const row={...generic,tile:1,floor:0,cutY:.35,peak:2.1,first:1,scale:.9}, cache=new Map();
 assert.equal(easeAngelCutaways(cache,[row],1000).length,0);
 const mid=easeAngelCutaways(cache,[row],1058)[0];
 assert.ok(mid.strength>.3&&mid.strength<.7&&mid.cutY>.35);
 assert.equal(easeAngelCutaways(cache,[row],1110)[0].cutY,.35);
 assert.equal(easeAngelCutaways(cache,[],1140)[0].strength,1);
 assert.ok(easeAngelCutaways(cache,[],1270)[0].strength<1);
 assert.deepEqual(easeAngelCutaways(cache,[],1500),[]);
 assert.equal(easeAngelCutaways(cache,[row],1600,{reduced:true})[0].strength,1);
 assert.deepEqual(easeAngelCutaways(cache,[],1630,{reduced:true}),[]);
});
