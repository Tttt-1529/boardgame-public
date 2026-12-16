import test from 'node:test';
import assert from 'node:assert/strict';
import {slipAndStarReceipt,starScoreRevealOffset,LANDING_NOTE_HOLD_MS} from '../public/magical-athlete/presentation-v49/landing-receipt.mjs';
const slip=(name='blimp',at=13,ability='banana')=>({kind:'skill',start:100,end:200,event:{kind:'slip',id:name,at,slipAt:12,ability}});
const star=(name='blimp',at=13,start=400)=>({kind:'skill',start,end:start+1330,event:{kind:'star',id:name,owner:0,at}});
test('landing summary waits for the original score-reveal point and exact matching public landing',()=>{
 assert.deepEqual(slipAndStarReceipt([slip(),star()]),{id:'blimp',at:13,owner:0,slippedAt:12,revealAt:400+starScoreRevealOffset});
 assert.equal(LANDING_NOTE_HOLD_MS,3300);
});
test('never combine different runners, tile, other slip reasons or out-of-order animation',()=>{
 for(const b of [[star()],[slip(),star('banana')],[slip(),star('blimp',14)],[slip('blimp',13,'board'),star()],[slip(),star('blimp',13,120)],[star(),slip()]]){
  assert.equal(slipAndStarReceipt(b),null);
 }
});
