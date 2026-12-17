export function renderMistbanksWaiting(state,escape,{places=['南岸','北岸'],heading='渡口等候室',legacy='MB'}={}){
 const seatCards=[0,1].map(i=>{
  const player=state.players[i],my=state.seat===i,host=i===0;
  const status=player?(player.ready?'已准备':'未准备'):'空位 · 等候加入';
  return '<li class="mb-seat mb-seat-'+i+'" data-seat="'+i+'" data-ready="'+String(!!player?.ready)+'">'+
   '<div class="mb-seat-top"><span>座位 '+(i+1)+' · ' +escape(places[i])+'</span><span class="mb-seat-shape" aria-hidden="true">'+(host?'●':'◆')+'</span></div>'+
   '<strong>'+escape(player?.name??'待加入')+(my?' <span>（你）</span>':'')+'</strong>'+
   '<span class="mb-seat-status">'+status+(player&&host?' · 房主':'')+'</span></li>';
 }).join('');
 return '<section class="card mb-waiting" id="waiting" data-rev="'+state.rev+'" aria-labelledby="waiting-heading">'+
  '<div class="mb-wait-head"><div><p class="eyebrow">'+escape(heading)+'</p><h2 id="waiting-heading">房间 <span class="code">'+state.roomHub.number+'</span></h2></div>'+
  '<button type="button" data-copy-invite>复制邀请房号</button></div>'+
  '<ol class="mb-seats" aria-label="房间席位">'+seatCards+'</ol><p class="muted">此数字房号可直接在总大厅或本作加入。旧 '+escape(legacy)+'- 邀请仍有效。</p>'+
  '<div class="mb-wait-actions">'+(state.host
   ?'<button type="button" class="prime" data-room="start" '+(state.players.length===2&&state.players.every(row=>row.ready)?'':'disabled')+'>开始本局</button>'
   :'<button type="button" class="prime" data-room="ready">'+(state.players[state.seat].ready?'取消准备':'准备开始')+'</button>')+
  '<span class="muted">两席都准备后，由房主开局。</span></div></section>';
}
