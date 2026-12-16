import test from 'node:test';
import assert from 'node:assert/strict';
import {describeAngelEstate,angelEstateTier,createAngelEstateSystem,ANGEL_ESTATE_MATERIALS} from '../public/richman/next/angel-houses.mjs';
import {angelElevationSubject,describeFrontElevation,angelElevationMarkup} from '../public/richman/next/angel-front-elevation.mjs';
import * as T from '../public/sports/vendor/three.module.min.js';
const tiles=[{id:0,name:'风塔',x:9,y:1,type:'large'},{id:1,name:'<港湾&西>',x:1,y:8,type:'estate'}];
const game={mapId:'angel',players:[{id:'a',name:'<岚舟>'},{id:'b',name:'阿墨'}],properties:{0:{owner:'a',level:3,building:'energy'},1:{owner:'b',level:2,building:'house'}}};
test('inspection is local, chooses valid current or explicitly selected data and follows the same level without guessing ownership',()=>{
 assert.equal(angelElevationSubject(game,tiles,null),null);
 assert.equal(angelElevationSubject({...game,mapId:'ridge'},tiles,0),null);
 assert.equal(angelElevationSubject({...game,properties:{}},tiles,0),null);
 const g={...game,pending:{kind:'estate',tile:1}},row=angelElevationSubject(g,tiles,null);
 assert.equal(row.level,2);assert.equal(row.color,'#FF7769');assert.equal(row.pinned,false);
 assert.equal(angelElevationSubject(g,tiles,0).pinned,true);
 const after={...g,motion:{kind:'build',fx:{key:'build',tile:0}}};
 assert.equal(angelElevationSubject(after,tiles,null).level,3);
 assert.equal(angelElevationSubject(after,tiles,1).id,1);
 const markup=angelElevationMarkup(row);
 assert.ok(markup.includes('产权 2号 · 阿墨')&&markup.includes('2 级')&&markup.includes('&lt;港湾&amp;西&gt;')&&markup.includes('fill="#FF7769"'));
 assert.equal(angelElevationMarkup({...row,id:'evil"'}),'');
 assert.ok(!angelElevationMarkup(angelElevationSubject(game,tiles,0)).includes('<岚舟>'));
});
test('same physical front-shape bounds as the production batches, complete storey windows, no rearranged colors for park/empty',()=>{
 const houses=createAngelEstateSystem(T),spec=angelElevationSubject(game,tiles,0);
 const count=[];
 for(let level=0;level<=4;level++){
  for(const building of ['house','energy','park']){
   const data={...spec,level,building,region:0},model=houses.build([{...data,tileType:spec.type}]),front=describeFrontElevation(data);
   const tier=angelEstateTier(level);model.updateMatrixWorld(true);
   let peak=-Infinity,base=Infinity;
   const mat=new T.Matrix4(),vertex=new T.Vector3();
   model.children.forEach(o=>{
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,mat);const a=o.geometry.attributes.position;
     for(let j=0;j<a.count;j++){vertex.fromBufferAttribute(a,j).applyMatrix4(mat);
      peak=Math.max(peak,vertex.y);base=Math.min(base,vertex.y);
     }
    }
   });
   assert.ok(Math.abs(peak-front.peak)<1e-6,level+'/'+building);assert.ok(Math.abs(base-front.floor)<1e-6);
   assert.equal(front.parts.filter(x=>x.kind==='window').length,level&&building!=='park'?tier.stories*2:0);
   assert.ok(front.parts.every(x=>/^#[\da-f]{6}$/i.test(x.fill)));
   if(level&&building!=='park')assert.ok(front.parts.some(x=>x.shape==='gable'&&x.fill===spec.color));
   else assert.ok(front.parts.every(x=>x.shape!=='gable'));
   count.push([level,building,front.parts.length]);model.userData.dispose();
  }
 }
 console.log('shared elevation profile counts',JSON.stringify(count));
 assert.equal(ANGEL_ESTATE_MATERIALS.plaster,'#fff2d5');houses.dispose();
});
