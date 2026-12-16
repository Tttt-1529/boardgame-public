// A room UI must not adopt snapshots from an ended session or an older revision.
// This module carries no session credentials, transport code, or game data.
export function createRoomSnapshotGate(versionField = 'revision') {
  if (versionField !== 'revision' && versionField !== 'rev') throw new TypeError('Unknown room version field');
  let current;
  let high;
  let roomCode;
  let seatNumber;
  return {
    enter(code, seat) {
      if (typeof code !== 'string' || !code || !Number.isSafeInteger(seat) || seat < 0) {
        throw new TypeError('Invalid room and seat');
      }
      current = Symbol();
      roomCode = code;
      seatNumber = seat;
      high = undefined;
    },
    leave() {
      current = roomCode = seatNumber = high = undefined;
    },
    capture() {
      return current;
    },
    isCurrent(ticket) {
      return current !== undefined && current === ticket;
    },
    accept(ticket, view) {
      if (current === undefined || ticket !== current || !view ||
          view.unchanged || view.code !== roomCode || view.seat !== seatNumber) return false;
      const version = view[versionField];
      if (!Number.isSafeInteger(version) || version < 0 || (high !== undefined && version <= high)) {
        return false;
      }
      high = version;
      return true;
    }
  };
}
