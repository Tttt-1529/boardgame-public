import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptedCardCue,playCardCue} from '../public/card-chaos/presentation-feedback.mjs';

const game=(phase,...log)=>({phase,log});
test('feedback is derived only from an advancing public event, not a loaded snapshot',()=>{
 const base=game('playing',{id:7,type:'log'});
 const next=game('playing',{id:7,type:'log'},{id:8,type:'draw',cards:[]});
 assert.equal(acceptedCardCue(null,next),null);
 assert.equal(acceptedCardCue(base,base),null);
 assert.equal(acceptedCardCue(game('finished',{id:99,type:'finish'}),next),null);
 assert.deepEqual(acceptedCardCue(base,next),{kind:'deck',id:8});
 assert.deepEqual(acceptedCardCue(base,game('playing',{id:8,type:'bad',cards:['public-penalty']})),{kind:'deck',id:8});
});
test('hidden or ordinary report events do not reveal cards; public discard conveys only kind',()=>{
 const base=game('playing',{id:8,type:'draw'});
 assert.equal(acceptedCardCue(base,game('playing',{id:9,type:'play',cards:[]})),null);
 assert.deepEqual(acceptedCardCue(base,game('playing',{id:9,type:'play',cards:['public-test-card']})),{kind:'discard',id:9});
 assert.deepEqual(acceptedCardCue(base,game('finished',{id:9,type:'finish'})),{kind:'finish',id:9});
});
test('reduced motion or missing target skips feedback; normal cue is one finite transform-only animation',()=>{
 const snapshots=[];
 const el={dataset:{},animate(keys,options){snapshots.push({keys,options});}};
 const scope={querySelector:sel=>sel==='.card-back'?el:null};
 assert.equal(playCardCue(scope,{kind:'deck',id:8},true),false);
 assert.deepEqual(snapshots,[]);
 assert.equal(playCardCue(scope,{kind:'discard',id:8},false),false);
 assert.equal(playCardCue(scope,{kind:'deck',id:8},false),true);
 assert.equal(snapshots.length,1);
 assert.equal(el.dataset.cardCue,'deck');
 assert.equal(snapshots[0].options.duration,260);
 assert(snapshots[0].keys.every(k=>Object.keys(k).every(f=>f==='transform'||f==='offset')));
});
