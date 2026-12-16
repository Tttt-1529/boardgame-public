import test from 'node:test';
import assert from 'node:assert/strict';
import {angelLordReadout,angelLordStrike} from '../public/richman/next/angel-lord-receipt.mjs';
const motion=(variant='hit',amount=2400)=>({serial:31,start:1000,end:2250,kind:'effect',actor:'lord',target:'blue1',card:'launch',fx:{actor:'lord',key:'launch',tile:14,target:'blue1',variant,amount}});
const game=(boss,m)=>({mode:'challenge',mapId:'angel',motion:m,players:[{id:'lord',boss},{id:'blue1',name:'一号'}]});
test('names and amounts follow the recorded target; the label does not reveal a future hit',()=>{
 const m=motion(),g=game('doctor',m);
 assert.equal(angelLordReadout({game:g,now:1774}).kind,'aim');
 assert.deepEqual(angelLordReadout({game:g,now:1775}),{kind:'hit',title:'一号 · 命中，扣款 2,400',serial:31,target:'blue1'});
 const guard=game('kraken',motion('blocked',0));
 assert.equal(angelLordReadout({game:guard,now:1724}).kind,'aim');
 assert.match(angelLordReadout({game:guard,now:1725}).title,/护盾挡下，本次未扣款$/);
 assert.equal(angelLordReadout({game:guard,now:2250}),null);
});
test('it will not invent mirror retaliation, a blocked debit, or a target',()=>{
 const m=motion('blocked',0);
 for(const change of [
  {...m,actor:'sea2'},{...m,card:'steal'},
  {...m,fx:{...m.fx,target:'other'}},{...m,fx:{...m.fx,amount:1000}},
  {...m,fx:{...m.fx,variant:'unknown'}},{...m,end:m.start}
 ])assert.equal(angelLordStrike({boss:'doctor',actor:'lord',motion:change}),null);
 assert.equal(angelLordReadout({game:{...game('doctor',m),mapId:'harbor'},now:1900}),null);
 assert.equal(angelLordReadout({game:{...game('doctor',m),players:[{id:'lord',boss:'doctor'}]},now:1900}),null);
 assert.equal(angelLordReadout({game:game('bear',m),now:1900}),null);
});
