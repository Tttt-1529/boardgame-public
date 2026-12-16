import {SPIRITS} from './catalog.mjs';

const count=n=>Number.isInteger(n)&&n>0&&n<=99?n:0;
const advanced=new Set(['wealth','poor','misfortune','luck','angelic','devil','earth','confused','warrior']);
const adverse=new Set(['poor','misfortune','devil','confused']);
const details={
 wealth:'经过起点所得奖金加倍。每次个人回合结束扣 1。',
 poor:'个人回合开始时支付 650 × 当前物价。每次个人回合结束扣 1。',
};
export function angelPublicSeatStatus(player){
 if(!player?.id||player.bankrupt)return [];
 const result=[],p=player,k=p.spirit;
 const push=(key,name,n,unit,desc,tone)=>result.push({key,name,remaining:n,unit,desc,tone});
 if(advanced.has(k)&&count(p.spiritTurns)){
  push(k,SPIRITS[k].name,p.spiritTurns,'回合',details[k]??'每次个人回合结束扣 1。',adverse.has(k)?'caution':'warm');
 }
 if(count(p.bless)){
  push('sun',k==='sun'?'晴铃':'好运祝福',p.bless,'回合','租金减半；每次个人回合结束扣 1。','warm');
 }
 if(count(p.fog)){
  push('fog','雾伞',p.fog,'次开销','在接下来的个人回合开始时支付迷路开销。','caution');
 }
 if(p.shield===true)push('shield','护盾',1,'次','挡住下一次生效的租金或攻击。','guard');
 return result;
}
const shapes={
 warm:'<path d="M8 1.9 9.7 6.1l4.4 1.9-4.4 1.7L8 14.1 6.2 9.7 1.9 8l4.3-1.9Z"/>',
 caution:'<path d="M3.1 9.6 7.3 3a.8.8 0 0 1 1.4 0l4.2 6.6a.8.8 0 0 1-.7 1.2H3.8a.8.8 0 0 1-.7-1.2Z"/><path d="M8 6.1v2.7M8 9.9v.2" />',
 guard:'<path d="M8 2.2c1.1.7 2.4 1.1 4.2 1.3v4.2c0 2.1-1.3 4.1-4.2 5.8-2.9-1.7-4.2-3.7-4.2-5.8V3.5C5.6 3.3 6.9 2.9 8 2.2Z"/><path d="m6.1 7.9 1.4 1.4 2.5-3"/>',
};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag=s=>'<svg class="angel-boon-mark" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">'+shapes[s.tone]+'</svg>';
const short=s=>s.name+' · 余 '+s.remaining+' '+s.unit;
export const angelSeatStatusChips=rows=>rows.length?'<span class="angel-boon-wallet">'+rows.map(s=>
 '<span class="angel-boon-chip" data-boon="'+escape(s.key)+'" data-boon-left="'+s.remaining+'" data-boon-tone="'+s.tone+'" title="'+escape(s.desc)+'">'+tag(s)+'<span>'+escape(short(s))+'</span></span>').join('')+'</span>':'';
export const angelMyStatusNotes=rows=>rows.length?'<aside class="angel-boon-notes" aria-label="你的生效状态" data-self-boons><span class="angel-boon-head">你的生效状态</span>'+rows.map(s=>
 '<div class="angel-boon-row" data-boon="'+escape(s.key)+'" data-boon-left="'+s.remaining+'" data-boon-tone="'+s.tone+'">'+tag(s)+'<div><b>'+escape(short(s))+'</b><small>'+escape(s.desc)+'</small></div></div>').join('')+'</aside>':'';
