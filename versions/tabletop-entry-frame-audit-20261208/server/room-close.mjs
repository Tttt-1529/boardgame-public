export function needsImmediateClose(room) {
  const humans=room.seats.filter(seat=>seat.tokenHash);
  return humans.length<2&&humans.every(seat=>seat.away);
}

export function closeVacantRoom(room) {
  room.closed = true;
  room.closedReason = 'last-human-left';
  room.host = null;
  if (room.status) room.status = 'closed';
  room.game = null;
  room.aiPending = false;
  for (const key of ['replay', 'replayPending', 'replayOperation', 'finishedAt', 'aiTasks', 'aiSearch', 'aiThinking', 'gridHistory', 'auctionClock']) {
    delete room[key];
  }
}
