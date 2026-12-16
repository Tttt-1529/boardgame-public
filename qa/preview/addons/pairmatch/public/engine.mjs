// A finite projective plane over a prime field. Each affine point is y*q+x.
// One infinity point per slope, one for vertical lines. No asset/order table.
export function deck(q) {
  if (q !== 3 && q !== 5) throw new Error('Unsupported field size');
  const cards = [];
  for (let slope = 0; slope < q; slope++) for (let b = 0; b < q; b++) {
    cards.push(Array.from({ length: q }, (_, x) => ((x * slope + b) % q) * q + x).concat(q * q + slope));
  }
  for (let x = 0; x < q; x++) {
    cards.push(Array.from({ length: q }, (_, y) => y * q + x).concat(q * q + q));
  }
  cards.push(Array.from({ length: q + 1 }, (_, n) => q * q + n));
  return cards;
}
export function shared(a, b) {
  if (a.length !== b.length || a === b) return null;
  const common = a.filter(x => b.includes(x));
  return common.length === 1 ? common[0] : null;
}
export const PREP_MS = 950;
export const MODES = Object.freeze({
  casual: Object.freeze({ q: 3, target: 5, seconds: 22, limit: 24 }),
  quick: Object.freeze({ q: 5, target: 7, seconds: 18, limit: 32 })
});
export function shuffle(list, pick) {
  for (let n = list.length; n > 1; n--) {
    const i = pick(n);
    if (!Number.isInteger(i) || i < 0 || i >= n) throw new RangeError('Invalid random index');
    [list[n - 1], list[i]] = [list[i], list[n - 1]];
  }
  return list;
}

function pairsFor(q, pick) {
  const n = q * q + q + 1;
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const flip = pick(2);
    pairs.push(flip ? [j, i] : [i, j]);
  }
  return shuffle(pairs, pick);
}
function board(g, now) {
  const config = MODES[g.mode], cards = deck(config.q);
  const [l, r] = g.pairs[g.round - 1];
  // Position orders are separate from the challenge identity.
  const order = (row, id, side) => [...row].sort((a, b) => ((a + id * 3 + g.round * 7) *
    (side ? 31 : 17) % 41) - ((b + id * 3 + g.round * 7) * (side ? 31 : 17) % 41));
  g.cards = [order(cards[l], l, false), order(cards[r], r, true)];
  g.opensAt = now + PREP_MS;
  g.open = false;
  g.deadline = g.opensAt + config.seconds * 1000;
  g.missed = Array(g.points.length).fill(false);
  return g;
}
export function newGame({ capacity, mode, now, pick }) {
  if (![2, 3, 4, 5, 6].includes(capacity) || !Object.hasOwn(MODES, mode) ||
      !Number.isSafeInteger(now)) throw new RangeError('Invalid setup');
  const { q, limit } = MODES[mode];
  return board({ mode, round: 1, points: Array(capacity).fill(0), phase: 'playing',
    last: null, final: null, pairs: pairsFor(q, pick).slice(0, limit) }, now);
}
function finish(g, reason) {
  g.phase = 'finished';
  g.deadline = null;
  const best = Math.max(...g.points);
  g.final = { reason, best, winners: g.points.flatMap((v, i) => v === best ? [i] : []) };
  return g;
}
function next(g, event, now) {
  g.last = event;
  const config = MODES[g.mode];
  if (g.points.some(p => p >= config.target)) return finish(g, 'target');
  if (g.round === config.limit) return finish(g, 'rounds');
  g.round++;
  return board(g, now);
}
export function reveal(g, now) {
  if (!g || g.phase !== 'playing' || g.open || now < g.opensAt || now >= g.deadline) return null;
  const shown = structuredClone(g);
  shown.open = true;
  return shown;
}
export function expire(g, now) {
  if (!g || g.phase !== 'playing' || now < g.deadline) return null;
  const draft = structuredClone(g);
  return next(draft, { kind: 'timeout', round: draft.round, symbol: shared(...draft.cards) }, now);
}
export function guess(g, seat, symbol, now) {
  if (!g || g.phase !== 'playing') return { ok: false, reason: 'finished' };
  if (now >= g.deadline) return { ok: false, reason: 'late' };
  if (now < g.opensAt || !g.open) return { ok: false, reason: 'opening' };
  if (!Number.isInteger(seat) || seat < 0 || seat >= g.points.length || g.missed[seat]) {
    return { ok: false, reason: 'locked' };
  }
  if (!Number.isInteger(symbol) || !g.cards.some(c => c.includes(symbol))) {
    return { ok: false, reason: 'symbol' };
  }
  const draft = structuredClone(g);
  const target = shared(...g.cards);
  if (symbol === target) {
    draft.points[seat]++;
    return { ok: true, state: next(draft, { kind: 'hit', seat, symbol, round: g.round }, now) };
  }
  draft.missed[seat] = true;
  if (draft.missed.every(Boolean)) return {
    ok: true, state: next(draft, { kind: 'all-missed', symbol: target, round: g.round }, now)
  };
  return { ok: true, state: draft };
}
export function gameView(g) {
  if (!g) return null;
  const { pairs, ...display } = g;
  return { ...display, cards: g.open ? g.cards : null };
}
