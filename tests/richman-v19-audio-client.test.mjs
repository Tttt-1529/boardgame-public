import test from 'node:test';
import assert from 'node:assert/strict';
import {angelSoundMark,makeAngelSoundGate,angelAudioCues,createAngelTableAudio} from '../public/richman/next/angel-audio-client.mjs';
test('deterministic cue gates read dice only at landing and launch only on confirmed hit, no replay',()=>{
 const gate=makeAngelSoundGate(),dice={id:9,key:'dice',phase:.25},hit={id:10,key:'launch',phase:.68,variant:'hit'};
 assert.deepEqual(gate.emit([dice],1000),[]);
 assert.equal(gate.emit([{...dice,phase:.76}],1001)[0].kind,'dice');
 assert.equal(gate.emit([{...dice,phase:.87}],1002).length,0);
 assert.equal(angelSoundMark({...hit,variant:'blocked'},1000),null);
 assert.equal(gate.emit([hit],1003)[0].kind,'launch');
 assert.equal(gate.emit([{...hit,key:'block'}],1004)[0].kind,'block');
 const old={id:29,key:'purchase',phase:.14};
 gate.emit([old],1040,true);
 assert.equal(gate.emit([{...old,phase:.61}],1050).length,0,'join/enable seed consumed the historical sound');
});
test('bounded step confirmation does not emit before a real visit or edit the motion',()=>{
 const game={motion:{kind:'walk',actor:'a',serial:38,start:1000,end:2050,path:[1,2,3],cadence:300,stepsFX:[{step:2,key:'fortune',tile:2,spirit:'sun'}]}};
 const before=JSON.stringify(game),empty=[];
 assert.equal(angelAudioCues(game,1560,empty),empty);
 assert.ok(angelAudioCues(game,1720,empty)[0].phase>=.25);
 assert.equal(angelAudioCues(game,2220,empty),empty);
 assert.equal(JSON.stringify(game),before);
});
test('no context before opt-in, mute and reconnect suppress replay, output holds two part maximum',async()=>{
 let created=0,started=0,stopped=0,gain=0;
 class Fake{
  constructor(){created++;this.state='suspended';this.destination={};this.sampleRate=22050;}
  createGain(){return{gain:{set value(x){gain=x;}},connect(){},disconnect(){}};}
  async resume(){this.state='running';}
  createBuffer(cd,n,sr){assert.equal(cd,1);return{copyToChannel(buff){assert.equal(buff.length,n);assert.ok(sr>=16000);}};}
  createBufferSource(){return{connect(){},disconnect(){},start(){started++;},stop(){stopped++;}};}
  async close(){this.state='closed';}
 }
 const a=createAngelTableAudio({Context:Fake});
 const signals=['dice','fortune','purchase','block'].map((key,id)=>({id,key,phase:.82}));
 assert.equal(created,0);assert.equal(a.status(),'off');assert.equal(a.tick(signals.slice(0,1),3000),0);
 assert.equal(await a.enable(),true);assert.equal(created,1);assert.ok(gain<=.26);
 assert.equal(a.tick(signals,3010),3);assert.equal(started,3);assert.equal(stopped,1);
 a.disable();assert.equal(stopped,3);
 assert.equal(a.tick([{...signals[0],id:29}],4000),0);
 await a.enable();
 assert.equal(a.tick([{...signals[0],id:29}],4020),0);a.dispose();
});
