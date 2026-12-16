// Physical tiles are generated, not loaded from a catalogue. 0..103 are two copies
// of each (color, number) pair, and the two final identities are wilds.
export const TILES = Object.freeze(Array.from({ length: 106 }, (_, id) => Object.freeze(
  id < 104 ? { id, color: Math.floor(id / 26), value: Math.floor(id / 2) % 13 + 1 }
    : { id, color: null, value: null }
)));
export const OPEN = 30;
export const tile = id => Number.isInteger(id) && id >= 0 && id < TILES.length ? TILES[id] : null;
export const handPoints = hand => hand.reduce((sum, id) => sum + (tile(id)?.value ?? 30), 0);
const mark = list => [...list].sort((a, b) => a - b).join(',');
const bad = (code, out = {}) => ({ ok: false, code, ...out });

export function meld(ids) {
  if (!Array.isArray(ids) || ids.length < 3 || ids.length > 13 || new Set(ids).size !== ids.length ||
      ids.some(id => !tile(id))) return null;
  const normal = ids.map(tile).filter(t => t.color !== null);
  if (!normal.length) return null;
  const choices = [];
  const { color, value } = normal[0];
  if (ids.length <= 4 && normal.every(t => t.value === value) &&
      new Set(normal.map(t => t.color)).size === normal.length) {
    const spare = [0, 1, 2, 3].filter(c => !normal.some(t => t.color === c));
    const wilds = ids.filter(id => tile(id).color === null)
      .map(id => ({ id, color: spare.shift(), value }));
    choices.push({ kind: 'group', points: value * ids.length, wilds });
  }
  if (normal.every(t => t.color === color)) {
    const offset = ids.findIndex(id => tile(id).color !== null), start = value - offset;
    if (start >= 1 && start + ids.length - 1 <= 13 && ids.every((id, index) =>
      tile(id).color === null || tile(id).value === start + index)) {
      const wilds = ids.flatMap((id, index) => tile(id).color === null
        ? [{ id, color, value: start + index }] : []);
      choices.push({ kind: 'run', points: ids.length * (start + (ids.length - 1) / 2), wilds });
    }
  }
  return choices.sort((a, b) => b.points - a.points || Number(b.kind === 'run') - Number(a.kind === 'run'))[0] ?? null;
}

export function preview(board, rack, opened, proposal) {
  if (!Array.isArray(proposal) || proposal.length === 0 || proposal.length > 35 ||
      proposal.some(g => !Array.isArray(g) || g.length < 3 || g.length > 13)) return bad('shape');
  const original = board.flat(), offered = proposal.flat();
  const access = new Set([...original, ...rack]);
  if (offered.some(id => !access.has(id))) return bad('ownership');
  const used = new Set(offered);
  if (used.size !== offered.length) return bad('duplicate');
  if (original.some(id => !used.has(id))) return bad('loss');
  const played = rack.filter(id => used.has(id));
  if (!played.length) return bad('empty');
  // Match physical order: [wild, 5, 6] and [5, 6, wild] are not the same public run.
  const ordered = row => row.join(',');
  const old = new Set(board.map(ordered));
  if (!opened && board.some(row => !proposal.some(g => ordered(g) === ordered(row)))) return bad('opening-board');
  let points = 0;
  const groups = [];
  for (let i = 0; i < proposal.length; i++) {
    const row = proposal[i], info = meld(row);
    if (!info) return bad('meld', { row: i });
    if (!old.has(ordered(row))) points += info.points;
    groups.push(info);
  }
  if (!opened && points < OPEN) return bad('opening-points', { points });
  return { ok: true, points, played, groups };
}

export function createGame(capacity, randInt, first = 0) {
  if (![2, 3, 4].includes(capacity) || !Number.isInteger(first) || first < 0 || first >= capacity) {
    throw new RangeError('Unsupported seats');
  }
  const pool = TILES.map(t => t.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    if (!Number.isInteger(j) || j < 0 || j > i) throw new RangeError('Shuffle input');
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const racks = Array.from({ length: capacity }, () => pool.splice(0, 14));
  return { board: [], racks, pool, opened: racks.map(() => false), turn: first, pass: 0,
    phase: 'playing', result: null, last: null, turns: 0 };
}

function end(s, seat, reason) {
  const points = s.racks.map(handPoints);
  const tied = reason === 'blocked' ? points.flatMap((x, i) => x === Math.min(...points) ? [i] : []) : [seat];
  const winner = tied.length === 1 ? tied[0] : null;
  const baseline = winner === null ? 0 : points[winner];
  const delta = points.map(x => winner === null ? 0 : baseline - x);
  if (winner !== null) delta[winner] = -delta.reduce((a, b) => a + b, 0) || 0;
  s.phase = 'finished';
  s.result = { winner, tied, points, delta, reason };
}

export function takeTurn(state, seat, action) {
  if (!state || state.phase !== 'playing' || seat !== state.turn) return bad('turn');
  if (action?.kind === 'play') {
    const attempt = preview(state.board, state.racks[seat], state.opened[seat], action.rows);
    if (!attempt.ok) return attempt;
    const next = structuredClone(state);
    const used = new Set(attempt.played);
    next.racks[seat] = next.racks[seat].filter(id => !used.has(id));
    next.board = action.rows.map(row => [...row]);
    next.opened[seat] = true;
    next.last = { kind: 'play', seat, count: used.size };
    next.turns++;
    next.pass = 0;
    if (!next.racks[seat].length) end(next, seat, 'empty');
    else next.turn = (seat + 1) % next.racks.length;
    return { ok: true, state: next };
  }
  if (action?.kind === 'draw') {
    const next = structuredClone(state);
    const id = next.pool.pop();
    if (id !== undefined) next.racks[seat].push(id);
    next.pass = id === undefined ? next.pass + 1 : 0;
    next.last = { kind: id === undefined ? 'pass' : 'draw', seat, count: 1 };
    next.turns++;
    if (next.pass >= next.racks.length) end(next, seat, 'blocked');
    else next.turn = (seat + 1) % next.racks.length;
    return { ok: true, state: next };
  }
  return bad('action');
}

// Suggestions do not inspect the draw pile or another rack; full manual rearrangement is always available.
export function suggest(board, rack, opened) {
  let budget = 3500;
  const candidates = new Map();
  const wilds = rack.filter(id => tile(id).color === null);
  const get = (c, v) => rack.find(id => tile(id).color === c && tile(id).value === v);
  const save = ids => {
    if (ids.length < 3) return;
    const info = meld(ids);
    if (info) candidates.set(mark(ids), { ids, points: info.points });
  };
  for (let v = 1; v <= 13; v++) {
    const bases = [0, 1, 2, 3].map(c => get(c, v)).filter(id => id !== undefined);
    for (let mask = 1; mask < 2 ** bases.length; mask++) {
      const row = bases.filter((_, j) => mask & (1 << j));
      for (let n = 0; n <= wilds.length && n + row.length <= 4; n++) save([...row, ...wilds.slice(0, n)]);
    }
  }
  for (let c = 0; c < 4; c++) {
    for (let a = 1; a <= 11; a++) {
      const row = [];
      let w = 0;
      for (let v = a; v <= 13; v++) {
        const id = get(c, v) ?? wilds[w++];
        if (id === undefined) break;
        row.push(id);
        save([...row]);
      }
    }
  }
  const list = [...candidates.values()].sort((a, b) => b.ids.length - a.ids.length || b.points - a.points);
  const bestOpening = (start, left, sum, out) => {
    if (--budget < 0) return null;
    if (sum >= OPEN) return out;
    for (let i = start; i < list.length; i++) {
      const { ids, points } = list[i];
      if (!ids.every(id => left.has(id))) continue;
      const next = new Set(left);
      for (const id of ids) next.delete(id);
      const ok = bestOpening(i + 1, next, sum + points, [...out, ids]);
      if (ok || budget < 0) return ok;
    }
    return null;
  };
  if (!opened) {
    const add = bestOpening(0, new Set(rack), 0, []);
    return add ? [...board.map(g => [...g]), ...add] : null;
  }
  let layout = board.map(g => [...g]), remaining = [...rack], changed = false;
  for (const { ids } of list) if (ids.every(id => remaining.includes(id))) {
    layout.push(ids); remaining = remaining.filter(id => !ids.includes(id)); changed = true;
  }
  for (const id of remaining) {
    outer: for (let r = 0; r < layout.length; r++) for (let j = 0; j <= layout[r].length; j++) {
      const test = [...layout[r].slice(0, j), id, ...layout[r].slice(j)];
      if (meld(test)) { layout[r] = test; changed = true; break outer; }
    }
  }
  return changed ? layout : null;
}
