// Retain the timing of existing saved games; new events use the quicker v23 sequence.
export const DRAW21=Object.freeze({duration:3400,takeAt:550,liftAt:950,flipAt:1000,faceAt:1400,fanAt:2400,landAt:3350});
export const DRAW22=Object.freeze({...DRAW21,bombDuration:1400});
export const INSERT22=Object.freeze({duration:1700,moveAt:260,slideAt:1000,landAt:1450});
export const DRAW23=Object.freeze({duration:2400,takeAt:360,liftAt:650,flipAt:700,faceAt:1000,fanAt:1550,landAt:2300,bombDuration:1000});
export const INSERT23=Object.freeze({duration:1200,moveAt:180,slideAt:680,landAt:1020});
export const isDetailedDraw=m=>m?.kind==='draw'&&[21,22,23].includes(m.drawVersion);
export const isDetailedInsert=m=>m?.kind==='insert'&&[22,23].includes(m.insertVersion);
export const drawTiming=m=>m?.drawVersion===23?DRAW23:DRAW22;
export const insertTiming=m=>m?.insertVersion===23?INSERT23:INSERT22;
export function drawArrival(m,id){
 if(m.actor!==id&&m.drawOutcome!=='bomb')return m.duration;
 if(m.drawVersion===21)return DRAW21.landAt;
 const timing=drawTiming(m);
 return m.drawOutcome==='bomb'?timing.faceAt:timing.landAt;
}
export function observedDrawTiming(m){
 const {takeAt,faceAt}=drawTiming(m);
 const stopAt=faceAt-220;
 return {takeAt,stopAt,faceAt,insertAt:stopAt+750};
}
export function drawBeat(m,now){
 const c=drawTiming(m),t=Math.max(0,Math.min(m.duration??c.duration,now-m.startedAt));
 return{t,taken:t>=c.takeAt,open:t>=c.fanAt&&m.drawOutcome!=='bomb',landed:t>=c.landAt,face:Math.max(0,Math.min(1,(t-c.flipAt)/(c.faceAt-c.flipAt))),stage:t<c.takeAt?'reach':t<c.liftAt?'lift':t<c.faceAt?'turn':m.drawOutcome==='bomb'?'blast':t<c.fanAt?'look':t<c.landAt?'insert':'land'};
}
export function drawMilestones(m){const d=drawTiming(m);return [...new Set([0,d.takeAt,d.liftAt,d.flipAt,d.faceAt,d.fanAt,d.landAt,m.duration])].filter(t=>t<=m.duration);}
export function insertMilestones(m){const c=insertTiming(m);return [0,c.moveAt,c.slideAt,c.landAt,c.duration];}

export const TRANSFER23=Object.freeze({duration:2200,takeAt:350,inspectAt:750,flipAt:800,faceAt:1100,fanAt:1470,landAt:2120});
export const transferEndpoints=m=>m.kind==='steal'?{from:m.target,to:m.actor}:{from:m.actor,to:m.target};
export function transferTiming(m){
 if(m.transferVersion===23)return TRANSFER23;
 const landAt=m.duration*(m.kind==='steal'?.82:.76),takeAt=m.duration*(m.kind==='steal'?.4:.24),left=landAt-takeAt;
 return{duration:m.duration,takeAt,inspectAt:takeAt+left*.22,flipAt:takeAt+left*.25,faceAt:takeAt+left*.50,fanAt:takeAt+left*.72,landAt};
}
export const transferMilestones=m=>{const c=transferTiming(m);return [0,c.takeAt,c.inspectAt,c.flipAt,c.faceAt,c.fanAt,c.landAt,m.duration];};
export function observedTransferTiming(m){
 const {takeAt}=transferTiming(m);
 const travelWindow=m.duration-takeAt;
 const hold=Math.min(750,Math.round(travelWindow*.43));
 const stopAt=takeAt+Math.round((travelWindow-hold)*.45);
 return {takeAt,stopAt,insertAt:stopAt+hold};
}
export function transferArrival(m,id){
 return transferEndpoints(m).to===id?transferTiming(m).landAt:m.duration;
}
export function transferCard(view,id,m){
 const {from,to}=transferEndpoints(m);
 if(id!==from&&id!==to)return null;
 const presence=view.presence;
 if(!presence?.before?.ownHand||m.seq<presence.firstSeq||m.seq>presence.lastSeq)return null;
 const before=presence.before.ownHand,after=view.players.find(p=>p.id===id)?.hand??[];
 const changed=id===from?before.filter(c=>!after.includes(c)):after.filter(c=>!before.includes(c));
 const ownEvent=view.privateEvent;
 if(id===to&&ownEvent?.kind===m.kind&&(m.resultSeq==null||ownEvent.seq===m.resultSeq)&&changed.includes(ownEvent.card))return ownEvent.card;
 return changed.length===1?changed[0]:null;
}
