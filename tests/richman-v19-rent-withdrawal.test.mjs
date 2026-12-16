import test from 'node:test';
import assert from 'node:assert/strict';
import {angelRentWithdrawal as select} from '../public/richman/next/angel-rent-withdrawal.mjs';
const p={id:'a',position:14,bankrupt:true},fx={target:'a',key:'debit',tile:14,amount:250,to:5};
const m={actor:'a',kind:'settle',start:45,end:895,serial:13,fx};
const g={mapId:'angel',motion:m};
test('withdrawal is planted then folds away inside the one real insolvency settlement',()=>{
 assert.equal(select(g,p,'char-courier',100).stage,'acknowledge');
 const bow=select(g,p,'char-courier',410);assert.equal(bow.stage,'bow');assert.equal(bow.tile,14);assert.equal(bow.scale,1);assert.ok(bow.head[0]>.3);
 const down=select(g,p,'char-courier',620);assert.equal(down.stage,'fold');assert.ok(down.scale<.7&&down.scale>.25);
 assert.equal(select(g,p,'char-courier',808),null);
});
test('no preview, nonfatal payment, old seat, other board, stale tick, low motion or mounted/boss clips a pawn',()=>{
 for(const model of [{...p,bankrupt:false},{...p,id:'b'},{...p,position:13},{...p,vehicle:2}])assert.equal(select(g,model,'fox',300),null);
 for(const invalid of [{...g,mapId:'ridge'},{...g,motion:null},{...g,motion:{...m,kind:'walk'}},{...g,motion:{...m,fx:{...fx,to:null}}},{...g,motion:{...m,fx:{...fx,amount:0}}}])assert.equal(select(invalid,p,'fox',300),null);
 for(const o of [{reduced:true},{quality:'speed'}])assert.equal(select(g,p,'fox',300,o),null);
 assert.equal(select(g,p,'fox',20),null);assert.equal(select(g,p,'fox',900),null);assert.equal(select(g,p,'unknown',300),null);
});
