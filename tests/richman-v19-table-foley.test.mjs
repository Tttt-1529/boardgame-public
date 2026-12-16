import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ANGEL_TABLE_FOLEY as F,renderAngelFoley as render} from '../public/richman/next/angel-table-foley.mjs';

const kinds=['dice','purchase','fortune','block','launch','sprout','fog','remote','debit','reward','build'];
const stat=a=>{
 let peak=0,sum=0,ss=0,dp=0;
 for(let i=0;i<a.length;i++){
  const x=a[i];assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x;ss+=x*x;if(i)dp=Math.max(dp,Math.abs(x-a[i-1]));
 }
 return {peak,dc:sum/a.length,rms:Math.sqrt(ss/a.length),dp};
};
test('十一个桌面原创提示单声道、短包络、干净头尾和低峰值，多采样率可合成',()=>{
 assert.deepEqual(Object.keys(F),kinds);
 for(const sr of [8000,24000,44100,48000,96000])for(const k of kinds){
  const a=render(k,{sampleRate:sr}),s=stat(a);
  assert.ok(a instanceof Float32Array);assert.equal(a.length,Math.round(F[k].seconds*sr));
  assert.ok(a.length<sr*.5);assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)),0);
  assert.ok(s.peak>.08&&s.peak<.71,[sr,k,s.peak]);assert.ok(s.rms<.12&&Math.abs(s.dc)<.005);
  if(sr>=44100)assert.ok(s.dp<.23,[sr,k,s.dp]);
 }
});
test('噪声种子独立可复现；输入验证、别名及空输出不启动声音',()=>{
 const apart=new Set();
 for(const k of kinds){
  const raw=render(k);assert.deepEqual(raw,render(k));
  apart.add(createHash('sha256').update(Buffer.from(raw.buffer)).digest('hex'));
 }
 assert.equal(apart.size,kinds.length);
 assert.deepEqual(render('trap-hit'),render('launch'));
 assert.deepEqual(render('shield'),render('block'));
 for(const bad of ['__proto__','constructor',undefined,'missing'])assert.equal(render(bad).length,0);
 assert.throws(()=>render('dice',{sampleRate:0}),/sample rate/);
});
test('木质三次落骰、先纸后印、铃声尾部、闷击保持不同时间谱',()=>{
 const sr=44100;const rms=(a,lo,hi)=>Math.sqrt(a.slice(sr*lo,sr*hi).reduce((s,x)=>s+x*x,0)/Math.floor(sr*(hi-lo)));
 const dice=render('dice');for(const [at,hi] of [[.009,.028],[.069,.088],[.126,.145]])assert.ok(rms(dice,at,hi)>.04);
 const deal=render('purchase');assert.ok(rms(deal,.025,.070)>.015);assert.ok(rms(deal,.116,.139)>rms(deal,.025,.070));
 const bell=render('fortune'),impact=render('launch');
 assert.ok(rms(bell,.16,.24)>rms(impact,.16,.24)*2);
 assert.ok(rms(impact,.01,.05)>.09);
});
