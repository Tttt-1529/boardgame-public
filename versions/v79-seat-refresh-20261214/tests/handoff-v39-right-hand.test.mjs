import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {handAxis,knockSpot,carryHandPose,knockHandPose} from '../engine/holdem/hand-motion.mjs';
import {pokerDealTiming,pokerStreetTiming,MOTION_PROFILE,POKER_DEAL,POKER_STREET} from '../public/tabletop-presence-timing.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('右手只旋转不镜像：2–8人每席的指尖向桌心，手腕从自己的桌边进入/退出',()=>{
 for(let n=2;n<=8;n++)for(let i=0;i<n;i++){
  const a=Math.PI/2+i*2*Math.PI/n,owner={x:500+350*Math.cos(a),y:350+230*Math.sin(a)},center={x:500,y:350},axis=handAxis(owner,center),theta=axis.angle*Math.PI/180;
  near(Math.sin(theta),axis.x);near(-Math.cos(theta),axis.y);
  const from=owner,to=center,first=carryHandPose({owner,from,to,axis,f:0}),last=carryHandPose({owner,from,to,axis,f:1});
  near(first.hand.x,last.hand.x);near(first.hand.y,last.hand.y);assert.ok((first.hand.x-owner.x)*axis.x+(first.hand.y-owner.y)*axis.y<0);
  for(let f=0;f<=1;f+=.01){const pose=carryHandPose({owner,from,to,axis,f});assert.equal(pose.angle,axis.angle);assert.equal(pose.carrying,f>=.24&&f<.76);if(pose.carrying){near(pose.hand.x,pose.position.x);near(pose.hand.y,pose.position.y);}}
 }
});
test('敲桌使用同一座位朝向，正常进入/敲击/退出；各席不会固定向下或变成左手',()=>{
 const center={x:0,y:0},angles=[];
 for(const owner of [{x:0,y:200},{x:-300,y:0},{x:0,y:-200},{x:300,y:0}]){
  const axis=handAxis(owner,center),target={x:owner.x+axis.x*45,y:owner.y+axis.y*45},mid=knockHandPose({owner,target,axis,f:.5}),first=knockHandPose({owner,target,axis,f:0}),last=knockHandPose({owner,target,axis,f:1});
  angles.push(mid.angle);near(first.x,last.x);near(first.y,last.y);near(mid.x,target.x);near(mid.y,target.y);assert.equal(mid.opacity,1);
 }
 assert.equal(new Set(angles).size,4);
 const art=readFileSync(new URL('../app/holdem/dealer-art.tsx',import.meta.url),'utf8')+readFileSync(new URL('../app/holdem/reference-gestures.tsx',import.meta.url),'utf8'),table=readFileSync(new URL('../app/holdem/presence-table.tsx',import.meta.url),'utf8');
 assert.match(art,/side=\x27right\x27/);assert.match(art,/data-handedness=\{side\}/);assert.match(art,/natural-right-hand/);assert.match(table,/knockHandPose/);assert.match(table,/data-hand-angle/);assert.doesNotMatch(table,/fist:true,angle:0/);
});
test('新发牌略加速；v3.3、v3.2、v3.1在途底牌与公共牌仍保留原时间',()=>{
 const v33=pokerDealTiming({motionProfile:'polished-20261029'}),v32=pokerDealTiming({motionProfile:'balanced-20261029'}),old=pokerDealTiming({});
 assert.equal(v33.step,480);assert.equal(v33.lead+4*v33.step+v33.rest+v33.flip+v33.tail,5740);assert.equal(v32.step,560);assert.equal(old.step,760);assert.equal(pokerDealTiming({motionProfile:MOTION_PROFILE}),POKER_DEAL);
 assert.equal(pokerStreetTiming({motionProfile:'polished-20261029'}).flight,620);assert.equal(pokerStreetTiming({motionProfile:'balanced-20261029'}).step,700);assert.equal(pokerStreetTiming({}).flight,750);assert.equal(pokerStreetTiming({motionProfile:MOTION_PROFILE}),POKER_STREET);
 assert.ok(Math.abs(POKER_DEAL.flight-430/1.3)<1);assert.ok(Math.abs(POKER_STREET.flight-560/1.3)<1);assert.equal(pokerDealTiming({motionProfile:'right-hand-20261029'}).flight,430);
 assert.ok(POKER_DEAL.blindDuration+POKER_DEAL.blindStep<=POKER_DEAL.shuffleStart);assert.ok(POKER_DEAL.shuffleEnd<POKER_DEAL.lead);
});
test('敲桌落点在玩家右前方桌面，超出本人手牌和面板边界',()=>{
 for(let i=0;i<8;i++){
  const a=Math.PI/2+i*Math.PI/4,seat={x:400+300*Math.cos(a),y:350+250*Math.sin(a),w:146,h:247},axis=handAxis(seat,{x:400,y:350}),spot=knockSpot(seat,axis),right={x:-axis.y,y:axis.x};
  const projected=(spot.x-seat.x)*right.x+(spot.y-seat.y)*right.y,side=Math.abs(right.x)*seat.w/2+Math.abs(right.y)*seat.h/2;
  near(projected,side+52);assert.ok((spot.x-seat.x)*axis.x+(spot.y-seat.y)*axis.y>0);
  assert.ok(spot.x<seat.x-seat.w/2||spot.x>seat.x+seat.w/2||spot.y<seat.y-seat.h/2||spot.y>seat.y+seat.h/2);
 }
});
