export const ROUNDS=4, CASH=14;
export const KINDS=['香料','彩织','陶釉'];
export const CRATES=Object.freeze([
 ['青蔻小匣',0],['细纹布匹',1],['青陶薄瓶',2],['胡椒绳篮',0],
 ['靛染长巾',1],['卷沿陶壶',2],['赭红香柜',0],['绮锦织毯',1],
 ['深釉储罐',2],['暖橘香囊',0],['金边布帛',1],['霜釉双瓶',2]
].map(([name,tag],i)=>Object.freeze({id:'c'+(i+1),name,tag,quality:i+1})));
const byId=new Map(CRATES.map(x=>[x.id,x]));
export const crate=id=>byId.get(id)??null;
export const PORTS=Object.freeze([
 ['薄雾集',7,3,0],['云脊铺',8,3,1],['赤砾丘',9,4,2],['晨松渠',9,6,0],
 ['斜晖巷',8,2,1],['黄沙廊',11,4,2],['风帆窗',7,4,0],['琥珀关',10,5,1]
].map(([name,high,low,tag],index)=>Object.freeze({index,name,high,low,tag})));
export const stage=g=>g.phase==='auction'?'B'+g.round:g.phase==='dispatch'?'D'+g.round:null;
const rand=seed=>{
 let a=Number.isInteger(seed)?seed>>>0:crypto.getRandomValues(new Uint32Array(1))[0];
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),a|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
};
const shuffle=(arr,r)=>{
 const a=arr.slice();for(let i=a.length-1;i>0;i--){const p=Math.floor(r()*(i+1));[a[i],a[p]]=[a[p],a[i]];}return a;
};
export function initial({first=0,seed=undefined,names=['石青驼队','绛金驼队']}={}){
 const r=rand(seed), ids=shuffle(CRATES.map(c=>c.id),r), ports=shuffle(PORTS.map(p=>p.index),r).slice(0,ROUNDS);
 const auctions=Array.from({length:ROUNDS},(_,i)=>ids.slice(i*2,i*2+2).sort((a,b)=>crate(a).quality-crate(b).quality));
 return {v:1,first,phase:'auction',round:0,active:first,seq:0,auctions,ports,bids:[0,0],highSeat:null,high:0,pending:[null,null],
  players:names.map(name=>({name,cash:CASH,income:0,stock:[]})),notes:[],sales:[],deliveries:[],finish:null};
}
export function legal(g,seat){
 const type=stage(g);
 if(g.phase==='auction'&&g.active===seat){
  const money=g.players[seat].cash,min=g.high+1;
  return [{kind:'drop',stage:type},...Array.from({length:Math.max(0,money-min+1)},(_,i)=>({kind:'bid',coins:min+i,stage:type}))];
 }
 if(g.phase==='dispatch'&&g.pending[seat]===null)return g.players[seat].stock.map(id=>({kind:'send',id,stage:type}));
 return [];
}
export const strength=(id,port)=>{const c=crate(id);return c?c.quality+(c.tag===port.tag?2:0):null;};
export function dispatchPay(ids,port){
 const strengths=ids.map(c=>strength(c,port));
 if(strengths[0]===strengths[1]){
  const split=Math.floor((port.high+port.low)/2);return {strengths,pay:[split,split],winner:null};
 }
 const win=strengths[0]>strengths[1]?0:1;
 return {strengths,pay:win===0?[port.high,port.low]:[port.low,port.high],winner:win};
}
export function move(g,seat,a){
 if(g.phase==='dispatch'&&a?.kind==='send'&&a.stage===stage(g)&&crate(a.id)&&g.pending[seat]===a.id)return g;
 const allowed=legal(g,seat).find(x=>a?.kind===x.kind&&a.stage===x.stage&&(x.kind==='bid'?x.coins===a.coins:x.kind==='send'?x.id===a.id:true));
 if(!allowed)throw Error('本席不能提交这一步，请按当前货案操作。');
 const s=structuredClone(g);s.seq++;
 if(a.kind==='bid'){
  s.bids[seat]=a.coins;s.high=a.coins;s.highSeat=seat;s.active=1-seat;
  s.notes.push({kind:'bid',round:s.round,seat,coins:a.coins});
 }else if(a.kind==='drop'){
  const low=seat,high=1-seat,[poor,rich]=s.auctions[s.round],fee=Math.floor(s.bids[low]/2);
  s.players[low].cash-=fee;s.players[high].cash-=s.high;
  s.players[low].stock.push(poor);s.players[high].stock.push(rich);
  const sale={round:s.round,low,high,poor,rich,fee,price:s.high};
  s.sales.push(sale);s.notes.push({kind:'sale',...sale});
  s.round++;s.high=0;s.highSeat=null;s.bids=[0,0];
  if(s.round===ROUNDS){s.phase='dispatch';s.round=0;s.active=null;}
  else s.active=(s.first+s.round)%2;
 }else{
  s.pending[seat]=a.id;
  if(s.pending.every(x=>x!==null)){
   const port=PORTS[s.ports[s.round]], ids=s.pending;
   const outcome=dispatchPay(ids,port), note={kind:'reveal',round:s.round,port:port.index,ids:[...ids],...outcome};
   s.deliveries.push(note);s.notes.push(note);
   for(const i of [0,1]){s.players[i].stock=s.players[i].stock.filter(x=>x!==ids[i]);s.players[i].income+=outcome.pay[i];}
   s.pending=[null,null];s.round++;
   if(s.round===ROUNDS){
    s.phase='finished';
    const totals=s.players.map(p=>p.cash+p.income);
    s.finish={totals,cash:s.players.map(p=>p.cash),income:s.players.map(p=>p.income),winner:totals[0]===totals[1]?null:totals[0]>totals[1]?0:1};
   }
  }
 }
 if(s.notes.length>15)s.notes.shift();
 return s;
}
export function visible(g,seat){
 // Do not ship future lot/order seeds or another seat's private pending choice.
 const stock=Array.from(g.players[seat].stock);
 return {phase:g.phase,stage:stage(g),round:g.round,first:g.first,active:g.active,seq:g.seq,
  market:g.phase==='auction'?[...g.auctions[g.round]]:null,
  port:g.phase==='dispatch'?PORTS[g.ports[g.round]]:null,high:g.high,highSeat:g.highSeat,bids:[...g.bids],
  ready:g.pending.map(x=>x!==null),ownPending:g.pending[seat],ownStock:stock,
  players:g.players.map(p=>({name:p.name,cash:p.cash,income:p.income,count:p.stock.length})),
  notes:structuredClone(g.notes),sales:structuredClone(g.sales),deliveries:structuredClone(g.deliveries),finish:structuredClone(g.finish),
  legal:legal(g,seat)};
}
