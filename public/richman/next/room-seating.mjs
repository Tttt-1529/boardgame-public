// Shared start/rematch readiness arithmetic; this is not an authorization
// check. The server still owns membership, changed versions and submission.
export function richmanSeatStatus(room,{version,next=false}={}){
 const seats=Array.isArray(room?.seats)?room.seats:[];
 const solo=room?.engine===version&&room?.mode==='challenge'&&!!room.settings?.lord&&room.settings.lord!=='harbor';
 const minimum=solo?1:2;
 const active=next?seats.filter(p=>!p.away):seats;
 const waiting=active.filter(p=>!p.ai&&p.id!==room?.host&&!p.ready);
 const reason=active.length<minimum?'minimum':waiting.length?'waiting':'ready';
 return {minimum,active,waiting,reason,canLaunch:reason==='ready'};
}
export function richmanRematchPanel(room,{version}={}){
 const next=richmanSeatStatus(room,{version,next:true});
 const rows=(room?.seats??[]).map(p=>({id:p.id,name:p.name,ai:p.ai,
  state:p.away?'away':p.id===room.host?'host':p.ai?'ai':p.ready?'ready':'waiting'}));
 const current=rows.find(p=>p.id===room.myId);
 const done=room?.game?.phase==='finished';
 return {...next,rows,current,done,mayRestart:done&&current?.state==='host'&&next.canLaunch,
  mayReady:done&&!!current&&['ready','waiting'].includes(current.state)};
}
