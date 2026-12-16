import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelCardCue,angelCardTitle} from '../public/richman/next/angel-card-cue.mjs';
import {angelRemoteSample,createAngelRemoteDial,ANGEL_REMOTE_CONTACT as contact} from '../public/richman/next/angel-remote-dial.mjs';
import {angelAudioCues,angelRemoteAudioAt,angelSoundMark,makeAngelSoundGate} from '../public/richman/next/angel-audio-client.mjs';
const m={kind:'effect',card:'remote',actor:'a',serial:4,start:900,end:1860,fx:{key:'remote',value:4}};
const g={phase:'playing',mapId:'angel',motion:m,players:[{id:'a',name:'岚舟',nextRoll:4}, {id:'b',name:'风箏'}]};
const u={key:'remote',phase:.51,actor:'a',id:4,value:4};
test('pips reflect only the selected authoritative face, and the detent settles to its indexed notch',()=>{
 const q=angelCardCue(g,u);assert.equal(q.type,'remote');assert.equal(q.point,4);assert.match(angelCardTitle(q),/定点骰 · 4 点/);
 for(const bad of [0,2,7,1.1,null,'4',undefined])assert.equal(angelCardCue(g,{...u,value:bad}),null);
 assert.equal(angelCardCue({...g,motion:{...m,card:'superdice'}},u),null);
 assert.equal(angelCardCue(g,{...u,actor:'b'}),null);
 for(let value=1;value<=6;value++){
  assert.equal(angelRemoteSample(value,.12).reveal,false);assert.equal(angelRemoteSample(value,.38).locked,false);
  const c=angelRemoteSample(value,.42),d=angelRemoteSample(value,.74);
  assert.ok(c.locked&&c.reveal);assert.equal(c.angle,d.angle);assert.equal(c.pips.length,value);
  assert.equal(new Set(c.pips.map(p=>p.join())).size,value);
 }
 const w=createAngelRemoteDial(T);
 assert.equal(w.pose(4,.44).pips.length,4);assert.equal(w.pose(1,.44).pips.length,1);
 assert.equal(w.pose(null,.44),null);assert.equal(w.root.visible,false);
 w.dispose();
});
test('authentic remote ticks at the same lock contact exactly once, absent when unavailable or for stronger unsupported cards',()=>{
 const at=angelRemoteAudioAt(m),gate=makeAngelSoundGate();
 assert.equal(at,m.start+(m.end-m.start)*contact);
 assert.equal(angelSoundMark({...u,phase:.41},at-12).ready,false);
 assert.equal(angelSoundMark(u,at+12).ready,true);
 assert.deepEqual(angelAudioCues({...g,motion:{...m,card:'superdice'}},at,[u]),[]);
 assert.deepEqual(angelAudioCues(g,at+5,[{...u,value:3}]).map(x=>x.value),[4]);
 assert.deepEqual(gate.emit(angelAudioCues(g,at-5,[]),at-5),[]);
 const hit=gate.emit(angelAudioCues(g,at+4,[]),at+4);
 assert.equal(hit.length,1);assert.equal(hit[0].kind,'remote');
 assert.deepEqual(gate.emit(angelAudioCues(g,at+31,[u]),at+31),[]);
 assert.deepEqual(gate.emit(angelAudioCues({...g,motion:null},m.end+120,[u]),m.end+120),[]);
});
