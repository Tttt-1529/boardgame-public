import{purchaseSlots}from'./presence-v12.mjs';
import {PAYMENT,RESOURCES} from '../../engine/power-grid/data.mjs';
import {buildCost} from '../../engine/power-grid/game.mjs';
import {mapData} from '../../engine/power-grid/maps.mjs';
export const CUE_MS={bid:420,plant:1180,fuel:1080,build:1260,power:1220};
// Consume confirmed public transitions only. Refreshes and undo do not replay.
export function publicGridCues(before,after){
 if(!before?.game||!after?.game||before.code!==after.code||after.version<=before.version)return[];
 const a=before.game,b=after.game,tail=a.log.at(-1),index=tail?b.log.findLastIndex(l=>l.round===tail.round&&l.text===tail.text):-1;
 if(tail&&index<0)return[];const fresh=b.log.slice(index+1);if(!fresh.length)return[];
 const events=[];for(let i=0;i<b.players.length;i++){
  const p=b.players[i],old=a.players.find(x=>x.id===p.id);if(!old)continue;
  const common={actor:p.id,name:p.name,company:i};
  for(const plant of p.plants.filter(id=>!old.plants.includes(id)))events.push({...common,kind:'plant',plant,amount:a.auction?.plant===plant?a.auction.bid:null});
  for(const resource of RESOURCES){const quantity=p.fuel[resource]-old.fuel[resource];if(quantity>0&&p.cash<old.cash)events.push({...common,kind:'fuel',resource,quantity,sourceSlots:purchaseSlots(a,b,p.id,resource,quantity)});}
  const built=p.cities.filter(id=>!old.cities.includes(id));
  for(const city of built){
   const cityName=mapData(b.map).cities.find(c=>c.id===city)?.name;
   const quote=built.length===1&&buildCost(a,old,city);
   const confirmed=quote&&fresh.some(l=>l.text===`${p.name} 接入${cityName}，支付 ${quote.total}（连接 ${quote.connection}＋建房 ${quote.house}）。`);
   const slot=b.citySlots?.[city]?.indexOf(p.id)??-1;
   events.push({...common,kind:'build',city,cityName,slot:slot>=0?slot:confirmed?(quote.house-10)/5:null,path:confirmed?quote.path:[],amount:confirmed?quote.total:null});
  }
  const income=PAYMENT[Math.min(20,p.powered??0)];
  if(fresh.some(l=>l.text===`${p.name} 为 ${p.powered} 座城市供电，收入 ${income}。`)){
   events.push({...common,kind:'power',cities:p.powered,connected:p.cities.length,lit:p.powered===p.cities.length?p.cities:[],amount:income});
  }
 }
 if(b.auction&&(!a.auction||b.auction.plant!==a.auction.plant||b.auction.bid!==a.auction.bid||b.auction.high!==a.auction.high)){const p=b.players.find(p=>p.id===b.auction.high);if(p)events.unshift({kind:'bid',actor:p.id,name:p.name,company:b.players.indexOf(p),plant:b.auction.plant,amount:b.auction.bid});}
 return events.map((e,i)=>({...e,id:after.code+':'+after.version+':'+i,duration:CUE_MS[e.kind]}));
}
