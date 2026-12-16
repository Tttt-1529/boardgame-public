import { roomServer } from '../server.mjs';
import { createGame, TILES } from '../public/engine.mjs';

let seed = Number(process.env.NUMBER_RUNS_TEST_SEED || 23);
const chooseInt = max => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor(seed / 0x100000000 * max);
};
function arranged(cap, rand, first) {
  const s = createGame(cap, rand, first);
  const table = [[4, 6, 104, 10, 12, 14]], hand = [8, 44, 48, 26];
  const available = TILES.map(t => t.id).filter(id => !table.flat().includes(id) && !hand.includes(id));
  s.board = table;
  s.racks = s.racks.map((_, i) => i === first ? hand : available.splice(0, 14));
  s.pool = available;
  s.opened[first] = true;
  return s;
}
const server = roomServer({ stateDir: process.env.NUMBER_RUNS_STATE_DIR,
  chooseInt: process.env.NUMBER_RUNS_REARRANGE === '1' ? (n => n === 2 ? 0 : chooseInt(n)) : chooseInt,
  deal: process.env.NUMBER_RUNS_REARRANGE === '1' ? arranged : undefined });
server.listen(Number(process.argv[2] || 0), '127.0.0.1',
  () => console.log('http://127.0.0.1:' + server.address().port));
