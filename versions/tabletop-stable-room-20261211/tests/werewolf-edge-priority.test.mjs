import assert from 'node:assert/strict';
import {actWolf,tickWolf,createWolf,hunterNightStatus} from '../social/werewolf-v6.mjs';
const seats=Array.from({length:12},(_,i)=>({id:'p'+i,name:'玩家'+i}));
const settings={roles:null,drawOffset:0,sheriff:false,nightSeconds:20,speechSeconds:120,voteSeconds:10};
const now=1700000000000;
function fixture(roles){
 const g=createWolf(seats,'standard12',settings,now);
 for(const p of seats)actWolf(g,p.id,{type:'ack'},now);
 g.players.forEach((p,i)=>{p.role=roles[i]??'villager';p.alive=i<roles.length;});
 return g;
}
const live=(g,id)=>g.players.find(p=>p.id===id).alive;
function dawn(g){
 while(g.phase.startsWith('night-')){assert(g.deadline);assert(tickWolf(g,g.deadline));}
}
for(const [roles,knife,poison] of [
 [['hunter','villager','wolf'],0,null],
 [['hunter','villager','wolf'],0,2],
 [['hunter','villager','wolf'],1,2],
]){
 const g=fixture(roles);
 g.night.wolves.p2=seats[knife].id;
 if(poison!==null)g.night.poison=seats[poison].id;
 while(g.phase!=='night-hunter')tickWolf(g,g.deadline);
 assert.equal(hunterNightStatus(g,'p0'),false);
 dawn(g);
 assert.equal(g.phase,'finished');assert.equal(g.winner,'evil');assert.deepEqual(g.shotQueue,[]);
 if(poison!==null)assert(!live(g,'p2'));
 assert.throws(()=>actWolf(g,'p0',{type:'target',target:'p2'},now),/已结束/);
}
for(const linked of ['villager','seer']){
 const g=fixture(['wolfbeauty',linked,linked==='villager'?'seer':'villager']);
 g.advanced.charmed='p1';g.phase='day-vote';g.deadline=now+10000;g.votes={p0:null,p1:'p0',p2:'p0'};
 tickWolf(g,g.deadline);
 assert.equal(g.phase,'finished');assert.equal(g.winner,'evil');assert(!live(g,'p0'));assert(!live(g,'p1'));
 assert.equal(g.players[1].cause,'beauty');
}
{
 const g=fixture(['hunter','seer','villager','wolf']);
 g.night.wolves.p3='p0';
 while(g.phase!=='night-hunter')tickWolf(g,g.deadline);
 assert.equal(hunterNightStatus(g,'p0'),true);
 dawn(g);assert.equal(g.phase,'hunter');
 actWolf(g,'p0',{type:'target',target:'p3'},g.deadline-1);
 assert.equal(g.winner,'good');
}
{
 const g=fixture(['hunter','wolfbeauty','villager','seer']);
 g.advanced.charmed='p3';g.players[0].alive=false;g.phase='hunter';g.hunter='p0';
 actWolf(g,'p0',{type:'target',target:'p1'},now);
 assert.equal(g.winner,'evil');assert(!live(g,'p1'));assert.equal(g.players[3].cause,'beauty');
}
console.log(JSON.stringify({passed:true,lastHunter:true,mutualEdge:true,charmLastVillagerAndDeity:true,ordinaryHunterShot:true}));
