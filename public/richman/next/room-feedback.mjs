// Bounded room transport and deterministic UI strings. No game mutation or retry here.
export async function roomDeadline(run,time){
 const abort=new AbortController();
 let timer;
 try {
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{
   const e=Object.assign(Error('房间响应超时，正在重新同步'),{roomNetwork:true});reject(e);abort.abort();
  },time);});
  return await Promise.race([run(abort.signal),timeout]);
 }finally{clearTimeout(timer);}
}
export const connectionFailure=e=>e?.roomNetwork===true||e instanceof TypeError||e?.status===undefined||e?.status>=500||e?.status===429;
export const retryAfter=failures=>Math.min(4800,650*2**Math.max(0,failures-1));
const locationCardLabel={build:'升级',teleport:'传送至',takeover:'收购',rebuild:'改建'};
export function placeActionText(card,name){
 return (locationCardLabel[card]??'对该格使用')+' '+name;
}
export function doneText(pending,remaining){
 if(pending?.kind==='lotto'&&pending.passing&&remaining>0)return '不买彩票 · 继续走 '+remaining+' 步';
 if(pending?.kind==='takeover')return '不收购 · 支付租金';
 if(pending?.kind==='transport')return '不换乘 · 结束回合';
 return '跳过并结束回合';
}
