// A readiness response sets an absolute boolean; it is never a blind toggle.
export function readyRetry(before,fresh,expected){
  if(typeof expected!=='boolean'||!before?.membership?.lobby||!fresh?.membership?.lobby||
    before.membership.away||fresh.membership.away||before.code!==fresh.code||
    before.myId!==fresh.myId||before.host!==fresh.host||fresh.myId===fresh.host||
    Boolean(before.game)!==Boolean(fresh.game)||!(fresh.version>before.version))return 'blocked';
  // For a replay, only repeat for a match with a known stable identity.
  if(before.game&&(before.game.phase!=='finished'||fresh.game?.phase!=='finished'||
    before.game.createdAt==null||before.game.createdAt!==fresh.game.createdAt))return 'blocked';
  const ids=room=>room.seats?.map(s=>s.id).sort().join(',')??'';
  if(ids(before)!==ids(fresh))return 'blocked';
  const seat=fresh.seats?.find(s=>s.id===fresh.myId);
  if(!seat||seat.away||!seat.human)return 'blocked';
  return Boolean(seat.ready)===expected?'already':'retry';
}
