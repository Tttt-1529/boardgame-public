export const numberRoom = /^\d{6,9}$/;
const legacyRoom = /^(?:[A-F0-9]{8}|(?:PG|TH|SP|EK|IS|SO|GW|VR|CC|MJ)[A-F0-9]{6}|(?:RM|DS|MA)[A-F0-9]{8})$/;
export const normalizeRoomCode = value => String(value ?? '').trim().toUpperCase();
export function validRoomCode(value) {
  const code = normalizeRoomCode(value);
  return numberRoom.test(code) || legacyRoom.test(code);
}
export async function lookupRoom(value, fetcher = fetch) {
  const code = normalizeRoomCode(value);
  if (!validRoomCode(code)) throw Error('请输入六位数字房号');
  const response = await fetcher('/api/room-hub/resolve?code=' + encodeURIComponent(code));
  const room = await response.json();
  if (!response.ok) throw Object.assign(Error(room.error ?? '房间不存在或已解散'),{status:response.status});
  return room;
}
export async function gameRoomCode(value, game, fetcher) {
  const code = normalizeRoomCode(value);
  if (!validRoomCode(code)) throw Error('请输入六位数字房号');
  if (!numberRoom.test(code)) return code;
  const room = await lookupRoom(code, fetcher);
  if (room.game !== game) throw Error('此房间正在玩「' + room.name + '」，请从大厅加入');
  return room.code;
}
