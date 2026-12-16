import {matchLook} from './ownership.mjs';
const positive=n=>Number.isFinite(n)&&n>0;
const person=(g,p)=>p?{...matchLook(g.players,p),id:p.id,name:p.name}:null;
const shorten=(name,max=13)=>{const chars=Array.from(String(name??''));return chars.length>max?chars.slice(0,max-1).join('')+'…':chars.join('');};
export function angelCashReceipt(g,cue,map){
 const m=g?.motion;
 if(g?.mapId!=='angel'||!m||cue?.id==null||!positive(cue.amount)||!Array.isArray(g.players))return null;
 const p=id=>g.players.find(x=>x.id===id);
 const same=cue.id===m.serial;
 if(cue.key==='debit'&&same&&cue.variant!=='blocked'){
  const tile=map?.tiles?.[cue.tile];
  const card=m.kind==='effect'&&m.card==='audit'&&!!cue.target;
  const rent=m.kind==='settle'&&tile&&cue.target&&g.properties?.[cue.tile]?.owner;
  if(!card&&!rent)return null;
  const payer=person(g,p(cue.target)),to=person(g,p(card?cue.actor:g.properties[cue.tile].owner));
  if(!payer||!to||payer.id===to.id)return null;
  return {id:cue.id,kind:card?'audit':'rent',title:card?'查账卡转账':'地产租金',from:payer,to,
   amount:cue.amount,detail:card?'按已结算的金额显示':tile.name};
 }
 if(cue.key==='reward'&&(same&&m.kind==='settle'||m.kind==='walk'&&String(cue.id).startsWith(m.serial+'-'))){
  const to=person(g,p(cue.actor));
  if(!to)return null;
  const passing=m.kind==='walk';
  return {id:cue.id,kind:'reward',title:passing?'经过起点补给':'获得奖励',from:null,to,amount:cue.amount,
   detail:passing?map?.tiles?.[cue.tile]?.name??'':'已到账'};
 }
 return null;
}
export function angelReceiptLabels(receipt,format){
 if(!receipt||typeof format!=='function')return null;
 const amount=format(receipt.amount),mark=p=>p?String(p.label)+(!/^\d+$/.test(p.label)?'':'号')+' '+shorten(p.name):'';
 const from=mark(receipt.from),to=mark(receipt.to);
 return {amount,from,to,text:receipt.title+' · '+amount+'。'+(from?from+' 支付给 ':'收款 ')+to+'。'};
}
