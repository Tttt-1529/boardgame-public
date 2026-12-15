import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldem,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {estimateEquity,chooseHoldemAction} from '../engine/holdem/ai.mjs';
import {MemoryRoomStore} from '../server/storage.mjs';
import {handleHoldemRequest} from '../server/holdem-rooms.mjs';
const req=(path,body,token)=>new Request('http://localhost/api/holdem'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(path===''?{...body,settings:{cinematic:false,...body.settings}}:body)}:{})});
test('professional experimental policy uses only its own hole cards and legal actions',()=>{
 let g=createHoldem([{id:'a',name:'电脑',ai:'professional'},{id:'b',name:'对手'}]);const view=holdemView(g,'a');assert.equal(view.deck,undefined);assert.equal(view.players[1].hole.length,0);
 const action=chooseHoldemAction(view,'a');assert.ok(['fold','call','check','raise'].includes(action.type));g=applyHoldem(g,'a',action);assert.ok(g.phase);
 g.phase='river';g.board=['A♠','K♠','Q♠','J♠','2♦'];g.players[0].hole=['T♠','3♣'];g.turn=0;g.currentBet=0;g.players[0].streetBet=0;g.players[0].stack=900;g.raiseLocked=[];
 assert.equal(estimateEquity(holdemView(g,'a'),'a',20),1);
 assert.equal(chooseHoldemAction(holdemView(g,'a'),'a').type,'raise');
});
test('room adds AI and advances exactly one private computer action per tick',async()=>{
 const store=new MemoryRoomStore(),a=await (await handleHoldemRequest(req('',{name:'甲'}),store)).json();
 let room=await (await handleHoldemRequest(req('/'+a.code+'/configure',{version:a.version,requestId:'add-professional',addAI:'professional'},a.token),store)).json();
 assert.equal(room.seats[1].ai,'professional');room=await (await handleHoldemRequest(req('/'+a.code+'/start',{version:room.version,requestId:'start-ai'},a.token),store)).json();
 assert.equal(room.game.players[1].hole.length,0);const g=await store.read(a.code);assert.equal(g.game.players[1].hole.length,2);
 const p=room.game.players[room.game.turn];if(p.id===a.myId){room=await (await handleHoldemRequest(req('/'+a.code+'/action',{version:room.version,requestId:'human-calls',action:{type:'call'}},a.token),store)).json();}
 const before=room.version;if(room.game.players[room.game.turn]?.ai){room=await (await handleHoldemRequest(req('/'+a.code+'/tick',{version:room.version,requestId:'ai-thinks'},a.token),store)).json();assert.equal(room.version,before+1);assert.equal(room.game.players[1].hole.length,0);}
});
