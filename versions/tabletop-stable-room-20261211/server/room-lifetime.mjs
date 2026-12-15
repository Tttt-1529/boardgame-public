export const MULTIPLAYER_OFFLINE_GRACE = 10 * 60 * 1000;

export function playingRoom(room) {
  return !!room.game && room.game.phase !== 'finished' && room.status !== 'finished';
}

export function roomPresence({now = Date.now, multiplayerGrace = MULTIPLAYER_OFFLINE_GRACE, seatGrace = 15000, disconnectGrace = 1500} = {}) {
  const startedAt = now();
  const contacts = new Map();
  const vacant = new Map();
  const contact = (number, seat) => contacts.get(number)?.get(seat.tokenHash);
  function offlineAt(number, seat) {
    const last = contact(number, seat);
    if (seat.away) return last?.departedAt ?? startedAt;
    return last?.departedAt ?? (last?.seenAt ?? startedAt) + seatGrace;
  }
  function record(number, seat, value) {
    if (!contacts.has(number)) contacts.set(number, new Map());
    contacts.get(number).set(seat.tokenHash, value);
  }
  function markDeparture(number, seat, at) {
    const last = contact(number, seat);
    record(number, seat, {...last, departedAt: at});
  };
  return {
    offline(number, seat) {
      return !!seat.tokenHash && !seat.away && now() >= offlineAt(number, seat);
    },
    touch(number, seat, page) {
      if (!seat?.tokenHash || seat.away) return;
      record(number, seat, {seenAt: now(), page});
      vacant.delete(number);
    },
    departed(number, seat) {
      if (seat?.tokenHash) markDeparture(number, seat, now());
    },
    disconnect(number, seat, page) {
      if (!seat?.tokenHash || seat.away || !page || contact(number, seat)?.page !== page) return false;
      markDeparture(number, seat, now() + disconnectGrace);
      return true;
    },
    expired(entry, room) {
      const humans = room.seats.filter(seat => seat.tokenHash);
      if (!humans.length || room.closed || room.status === 'closed') return true;
      if (!entry.temporary) return false;
      const allLeftAt = Math.max(...humans.map(seat => offlineAt(entry.number, seat)));
      if (now() < allLeftAt) {
        vacant.delete(entry.number);
        return false;
      }
      let closeAt = vacant.get(entry.number);
      if (closeAt === undefined) {
        closeAt = allLeftAt + (humans.length >= 2 && playingRoom(room) ? multiplayerGrace : 0);
        vacant.set(entry.number, closeAt);
      }
      return now() >= closeAt;
    },
    forget(number) {
      contacts.delete(number);
      vacant.delete(number);
    },
  };
}

const nativeAI=new Set(['food-chain','power-grid','holdem','splendor','exploding-kittens']);
export function updateOfflineSeats(room,game,disconnected) {
  let changed=false;
  const playing=playingRoom(room);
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
