export const isRoleDeal = game => game.phase==='deal-roles'&&!!game.roleDeal;
export const ROLE_TRAVEL_MS=570;
export const ROLE_DEAL_SPACING=340;
export const ROLE_DECK_HOLD_MS=1800;
export const ROLE_LIFT_MS=440;
export const ROLE_FLIP_MS=470;
export const ROLE_READ_MS=2000;
export const ROLE_RETURN_MS=520;
export const ROLE_MEDIA_GRACE_MS=850;
export const roleArrival=(deal,index)=>deal.at+ROLE_DECK_HOLD_MS+index*ROLE_DEAL_SPACING+ROLE_TRAVEL_MS;

export function queueRoleDeal(game,now) {
  const ids=game.players.map(p=>p.id);
  const order=ids;
  const liftAt=roleArrival({at:now},order.length-1)+210;
  const flipAt=liftAt+ROLE_LIFT_MS;
  const until=flipAt+ROLE_MEDIA_GRACE_MS+ROLE_FLIP_MS+ROLE_READ_MS+ROLE_RETURN_MS;
  game.roleDeal={order,at:now,liftAt,flipAt,until};
  game.log=game.log.filter(entry=>entry.text!=='身份已秘密发放，请各自确认。');
  game.phase='deal-roles';
  game.phaseStartedAt=now;
  game.phaseDurationMs=until-now;
  game.deadline=until;
}

export function dealView(game,id,now,roleNames) {
  const player=game.players.find(p=>p.id===id);
  if(!player)throw Error('席位不存在');
  const own=game.tricksterIds?.includes(id)?'trickster':player.role;
  return {kind:game.kind,phase:game.phase,createdAt:game.createdAt,rulesVersion:game.rulesVersion,
    wordsVersion:game.wordsVersion,cheeseFlowVersion:game.cheeseFlowVersion,
    phaseStartedAt:game.phaseStartedAt,deadline:game.deadline,serverNow:now,phaseDurationMs:game.phaseDurationMs,
    actionEpoch:game.createdAt+':deal',roleDeal:game.roleDeal,players:game.players.map(({id,name,alive})=>({id,name,alive})),
    ...(now>=game.roleDeal.flipAt&&{myRole:own,myRoleName:roleNames[own]}),
    log:[],knowledge:[],activeIds:[],canSpeak:false};
}
