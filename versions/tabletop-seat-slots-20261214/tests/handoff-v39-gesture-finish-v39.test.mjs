import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as C from '../public/exploding-kittens/engine.mjs';
import {renderTable} from '../public/exploding-kittens/ui.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
import {carryHandPose,foldHandPose,handAxis} from '../engine/holdem/hand-motion.mjs';
import {foldCardPose} from '../app/holdem/presentation.mjs';
const require=createRequire(import.meta.url),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const code=buildSync({entryPoints:[fileURLToPath(new URL('../app/holdem/dealer-art.tsx',import.meta.url))],bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic',logLevel:'silent'}).outputFiles[0].text,module={exports:{}};
new Function('require','module','exports',code)(require,module,module.exports);
const render=p=>renderToStaticMarkup(React.createElement(module.exports.TableHand,p));

test('拇指前层复用原轮廓与坐标渐变，没有独立闭合补丁跨过手背',()=>{
 const back=render({layer:'back'}),front=render({layer:'front'});
 const body=back.match(/class="reference-dorsum" d="([^"]+)"/)[1],thumb=front.match(/class="pinch-thumb"[^>]* d="([^"]+)"/)[1];
 const edge=back.match(/class="reference-outside-edge" d="([^"]+)"/)[1];
 assert.ok(body.startsWith(edge)&&edge!==body);
 assert.doesNotMatch(back,/<path class="reference-dorsum"[^>]*\sstroke=/);
 assert.doesNotMatch(front,/\sstroke=/);
 assert.equal(thumb,body);assert.match(front,/data-continuous-contour="true"/);assert.match(front,/clip-path="url\(#[^"]+thumb-contact\)"/);
 assert.doesNotMatch(front,/L377 985|264 1006/);assert.match(back,/gradientUnits="userSpaceOnUse"/);
});

test('飞牌两指上下夹持：中指只在背层，食指只在前层；左右都保留俯视手背',()=>{
 for(const side of['left','right']){const back=render({fold:true,side,layer:'back'}),front=render({fold:true,side,layer:'front'});
  assert.match(back,/data-gesture="parallel-card-clamp"/);assert.match(back,/data-finger="middle" data-card-layer="under"/);assert.doesNotMatch(back,/class="fold-index-over"/);
  assert.match(front,/data-finger="index" data-card-layer="over"/);assert.doesNotMatch(front,/class="fold-dorsum"|class="fold-middle-under"/);
  for(const h of[back,front])assert.match(h,/translate\(90 91.6\) rotate\(90\) translate\(-70 -80\)/);
 }
 for(const p of[{knock:true},{shuffle:true}]){const h=render(p);assert.match(h,/data-view-angle="80"/);assert.doesNotMatch(h,/palm-pad|paw-beans/);}
});

test('2–8人各席夹牌直到松手才飞走，原夹持/释放时刻不变',()=>{
 for(let n=2;n<=8;n++)for(let i=0;i<n;i++){const a=i*2*Math.PI/n,owner={x:400+300*Math.cos(a),y:350+230*Math.sin(a)},axis=handAxis(owner,{x:400,y:350}),from=owner,to={x:260,y:130};
  for(const f of[.24,.3,.38,.47]){const p=foldHandPose({owner,from,to,axis,f});assert.equal(p.held,true);assert.deepEqual(p.card,p.hand);}
  assert.equal(foldHandPose({owner,from,to,axis,f:.49}).held,false);
  assert.equal(carryHandPose({owner,from,to,axis,f:.24}).grip,1);
  assert.equal(carryHandPose({owner,from,to,axis,f:.95}).grip,0);
  const muck={...to,cardWidth:37,cardHeight:52};
  const poseAt=f=>foldHandPose({owner,from,to:muck,axis,f});
  const cards=[{...from,x:from.x-30,w:56,h:78},{...from,x:from.x+30,w:56,h:78}];
  cards.forEach((card,i)=>{
   const take=foldCardPose(card,from,muck,poseAt(.24),.24,i);
   const land=foldCardPose(card,from,muck,poseAt(.76),.76,i);
   assert.deepEqual(take,{...card,angle:0});
   assert.equal(poseAt(.76).grip,0);
   assert(Math.abs(land.x-muck.x)<=1.01&&Math.abs(land.y-muck.y)<=1.61);
   assert.deepEqual([land.w,land.h],[37,52]);
  });
 }
});

test('洗牌是整包中抽叠顶，最多12张纯牌背，没有单张倒手或未来牌泄露',()=>{
 for(const count of[0,1,2,3,5,12,30]){const v={deckCount:count,tableMotions:[{kind:'shuffle',actor:'p0',seq:1,startedAt:100,endsAt:1900,duration:1800}]},h=catMotionHTML(v,'p0',500);
  assert.equal((h.match(/data-shuffle-sheet=/g)||[]).length,Math.min(12,count));assert.match(h,/data-shuffle-style="middle-to-top"/);assert.doesNotMatch(h,/cat-packet-paw|cat-riffle-packet/);
  assert.doesNotMatch(catMotionHTML(v,'p0',99),/cat-overhand-cards/);assert.doesNotMatch(catMotionHTML(v,'p0',1901),/cat-overhand-cards/);
 }
 const css=read('public/exploding-kittens/presence.css');assert.match(css,/@keyframes cat-overhand-lift/);assert.match(css,/18%.*45%.*72%/s);assert.doesNotMatch(css,/prefers-reduced-motion/);
});

function finished(){
 let s=C.createGame({players:3,seed:17,cinematic:true,swap:true,seer:true,reverse:true,now:0}),steps=0;
 while(s.phase==='playing'&&steps++<2500){const id=C.actorId(s),v=C.viewFor(s,id);s=C.act(s,id,C.botAction(v,id),Math.max(s.motionUntil??0,s.reactionUntil??0)+1);}
 assert.equal(s.phase,'finished');C.assertState(s);return s;
}
test('真实完整终局：结果在桌内且只有一次，胜者专属框；动画结束前不抢先显示',()=>{
 const s=finished(),winner=s.winners[0];C.player(s,winner).name='<赢家>';
 const v=C.viewFor(s,winner),h=renderTable(v,{myId:winner,now:s.motionUntil+1});
 assert.match(h,/<section class="cat-table-result"/);assert.match(h,/&lt;赢家&gt;<\/b> 赢得本局/);assert.equal((h.match(/class="cat-table-result"/g)||[]).length,1);
 assert.ok(h.indexOf('cat-table-result')>h.indexOf('cat-felt-inside'));assert.ok(h.indexOf('cat-table-result')<h.indexOf('data-seat-id'));
 assert.equal((h.match(/is-game-winner/g)||[]).length,1);assert.doesNotMatch(h,/class="cat-result"|class="[^"]*is-targetable/);assert.match(h,/id="play-again"/);
 const during=renderTable(v,{myId:winner,now:s.motionUntil-1});assert.doesNotMatch(during,/cat-table-result|is-game-winner/);
 const online=renderTable(v,{myId:winner,now:s.motionUntil+1,online:true});assert.doesNotMatch(online,/id="play-again"/);assert.match(online,/cat-table-result/);
});

