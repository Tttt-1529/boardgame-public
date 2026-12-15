export const ROOM_OFFLINE_GRACE = 90000;
export const MULTIPLAYER_OFFLINE_GRACE = 10 * 60 * 1000;

export function roomPresence({now = Date.now, grace = ROOM_OFFLINE_GRACE, multiplayerGrace = MULTIPLAYER_OFFLINE_GRACE, seatGrace = 15000} = {}) {
  const startedAt = now();
  const contacts = new Map();
  const departures = new Map();
  const elapsed = (number, humans) => {
    const last = contacts.get(number);
    return now() - Math.max(startedAt, departures.get(number) ?? 0,
      ...humans.map(seat => last?.get(seat.tokenHash) ?? startedAt));
  };
  return {
    offline(number, seat) {
      return !!seat.tokenHash&&!seat.away&&now()-(contacts.get(number)?.get(seat.tokenHash)??startedAt)>=seatGrace;
    },
    due(number) {
      return now() - Math.max(startedAt, departures.get(number) ?? 0,
        ...(contacts.get(number)?.values() ?? [])) >= Math.min(grace, multiplayerGrace);
    },
    touch(number, seat) {
      if (!seat?.tokenHash || seat.away) return;
      if (!contacts.has(number)) contacts.set(number, new Map());
      contacts.get(number).set(seat.tokenHash, now());
    },
    departed(number) {
      departures.set(number, now());
    },
    expired(entry, room) {
      const humans = room.seats.filter(seat => seat.tokenHash);
      if (!humans.length || room.closed || room.status === 'closed') return true;
      if (humans.length === 1 && humans[0].away) return true;
      if (!entry.temporary) return false;
      return elapsed(entry.number, humans) >= (humans.length >= 2 ? multiplayerGrace : grace);
    },
    forget(number) {
      contacts.delete(number);
      departures.delete(number);
    },
  };
}

const nativeAI=new Set(['food-chain','power-grid','holdem','splendor','exploding-kittens']);
export function updateOfflineSeats(room,game,disconnected) {
  let changed=false;
  const playing=!!room.game&&room.game.phase!=='finished'&&room.status!=='finished';
  for(const seat of room.seats){
    if(!seat.tokenHash||seat.away)continue;
    const offline=disconnected(seat),takeover=offline&&playing&&nativeAI.has(game);
    const player=room.game?.players?.find(p=>p.id===seat.id);
    if(takeover&&!seat.offlineAI){
      seat.offlineAI={seat:seat.ai,player:player?.ai};
      const bot=game==='splendor'||game==='exploding-kittens'?true:'professional';
      seat.ai=bot;if(player)player.ai=bot;
      changed=true;
    }else if(!takeover&&seat.offlineAI){
      seat.ai=seat.offlineAI.seat;if(player)player.ai=seat.offlineAI.player;
      delete seat.offlineAI;
      changed=true;
    }
    if(offline===Boolean(seat.offline)&&!(offline&&!playing&&seat.ready))continue;
    if(offline){seat.offline=true;seat.ready=false;}
    else delete seat.offline;
    changed=true;
  }
  return changed;
}

export async function removeSQLiteRoom(db, code, version) {
  const guard = 'SELECT 1 FROM rooms WHERE code=? AND version=?';
  const results = await db.batch([
    db.prepare('DELETE FROM room_replay_events WHERE code=? AND EXISTS ('+guard+')').bind(code,code,version),
    db.prepare('DELETE FROM rooms WHERE code=? AND version=?').bind(code,version),
  ]);
  return results[1].meta.changes === 1;
}
