import { isDeepStrictEqual } from 'node:util';

// This runner mutates one fresh test room. Never address a production service.
function requireCheck(ok, message) {
  if (!ok) throw new Error(message);
}

function localOrigin(value) {
  requireCheck(typeof value === 'string' &&
    /^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(value) &&
    Number(value.split(':').at(-1)) <= 65535, 'Expected IPv4 loopback origin with port');
  return value;
}

/**
 * Exercise a whole friends match using only the ordinary JSON room endpoints.
 * The game adapter chooses legal actions; no rules or private fixtures live here.
 */
export async function verifyRoom({
  origin, route, profile = 'rooms', capacity = 2, settings = {}, select, finished,
  maxMoves = 2500, restart, restartAfter = 3
}) {
  let base = localOrigin(origin);
  requireCheck(typeof route === 'string' && /^(\/[a-z0-9_-]+)+$/i.test(route), 'Invalid API route');
  requireCheck(profile === 'rooms' || profile === 'split', 'Unknown room profile');
  requireCheck(Number.isInteger(capacity) && capacity >= 2 && capacity <= 16, 'Invalid seat count');
  requireCheck(Number.isSafeInteger(maxMoves) && maxMoves > 0, 'Invalid move budget');
  requireCheck(typeof select === 'function' && typeof finished === 'function', 'Missing game adapter');
  if (restart !== undefined) {
    requireCheck(typeof restart === 'function' && Number.isSafeInteger(restartAfter) &&
      restartAfter > 0 && restartAfter <= maxMoves, 'Invalid restart checkpoint');
  }

  const split = profile === 'split';
  const revision = split ? 'rev' : 'revision';
  const keys = [];
  const counts = Array(capacity).fill(0);
  const noSession = view => {
    const encoded = JSON.stringify(view);
    requireCheck(!keys.some(key => encoded.includes(key)), 'Seat credential reflected in response');
  };

  async function request(path, seat, body, expected = 200) {
    const headers = { Origin: base };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (seat !== null) headers.Authorization = 'Bearer ' + keys[seat];

    let response, payload;
    try {
      response = await fetch(base + path, {
        method: body === undefined ? 'GET' : 'POST', headers,
        body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(15000)
      });
      payload = await response.json();
    } catch {
      throw new Error('Local room request failed or response was not JSON');
    }
    requireCheck(response.status === expected, 'Expected HTTP ' + expected + ', received ' + response.status);
    requireCheck(payload !== null && typeof payload === 'object' && !Array.isArray(payload), 'Expected JSON object');
    if (seat !== null) noSession(payload);
    return payload;
  }

  let code;
  const path = () => route + '/' + code;
  for (let seat = 0; seat < capacity; seat++) {
    const name = 'Local seat ' + (seat + 1);
    const receipt = seat === 0
      ? await request(route + (split ? '/create' : ''), null, { ...settings, capacity, mode: 'friends', name }, 201)
      : await request((split ? route : path()) + '/join', null, { code, name });
    const { token, ...details } = receipt;
    requireCheck(typeof token === 'string' && /^[A-Za-z0-9_-]{16,256}$/.test(token) &&
      !keys.includes(token), 'Missing, invalid or reused seat credential');
    keys.push(token);
    noSession(details);
    if (!seat) code = details.code;
    requireCheck(typeof code === 'string' && /^[A-Z0-9]{6}$/.test(code) &&
      details.code === code && details.seat === seat, 'Unexpected seat receipt');
  }

  function validate(view, seat) {
    requireCheck(view.code === code && view.seat === seat && view.capacity === capacity, 'Unexpected seat view');
    requireCheck(Number.isSafeInteger(view[revision]) && view[revision] >= 0 &&
      Number.isSafeInteger(view.match) && view.match >= 0, 'Invalid room version');
    return view;
  }

  async function readAll() {
    // Drain all seat requests before returning a failure to the test server.
    const reads = await Promise.allSettled(keys.map(async (_, seat) =>
      validate(await request(path() + (split ? '/state' : ''), seat), seat)));
    const failed = reads.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
    const views = reads.map(result => result.value);
    requireCheck(views.every(v => v[revision] === views[0][revision] &&
      v.match === views[0].match), 'Seat versions diverged');
    return views;
  }

  async function mutate(views, seat, operation, payload, nextMatch) {
    const prior = views[seat];
    const body = { ...payload, [revision]: prior[revision] };
    const dest = path() + '/' + operation;
    const reply = validate(await request(dest, seat, body), seat);
    requireCheck(reply[revision] === prior[revision] + 1 && reply.match === nextMatch, 'Unexpected room transition');
    const next = await readAll();
    requireCheck(isDeepStrictEqual(next[seat], reply), 'Command receipt differs from saved view');
    return { next, dest, body };
  }

  let views = await readAll();
  requireCheck(views.every(v => !v.game && v.match === 0), 'Expected a fresh lobby');
  if (!split) {
    for (let seat = 1; seat < capacity; seat++) {
      views = (await mutate(views, seat, 'ready', { ready: true }, 0)).next;
    }
  }
  views = (await mutate(views, 0, 'start', split ? {} : { firstSeat: 0 }, 1)).next;

  let moves = 0;
  let restored = false;
  while (true) {
    requireCheck(views.every(v => v.game), 'Missing active game view');
    const done = views.map(v => finished(v));
    requireCheck(done.every(x => typeof x === 'boolean' && x === done[0]), 'Seats disagree on finish');
    if (done[0]) break;
    requireCheck(moves < maxMoves, 'Move budget exhausted');
    const { seat, action } = await select(views, moves);
    requireCheck(Number.isInteger(seat) && seat >= 0 && seat < capacity &&
      action && typeof action === 'object' && !Array.isArray(action), 'Invalid action selection');
    const { next, dest, body } = await mutate(views, seat, split ? 'action' : 'act',
      split ? { action } : { action, match: 1 }, 1);
    views = next;
    counts[seat]++;
    moves++;
    if (moves === 1) {
      await request(dest, seat, body, 409);
      requireCheck(isDeepStrictEqual(await readAll(), views), 'Stale action changed a seat view');
    }
    if (restart && moves === restartAfter) {
      requireCheck(views.every(v => finished(v) === false), 'Restart checkpoint must be mid-match');
      base = localOrigin(await restart());
      requireCheck(isDeepStrictEqual(await readAll(), views), 'Seat view changed across restart');
      restored = true;
    }
  }

  requireCheck(counts.every(n => n > 0), 'Not every seat made a move');
  requireCheck(!restart || restored, 'Match ended before restart checkpoint');
  for (let seat = 0; seat < capacity; seat++) {
    const vote = split ? { ready: true } : { ready: true, match: 1 };
    const lastVote = seat + 1 === capacity;
    views = (await mutate(views, seat, split ? 'ready' : 'again', vote, lastVote ? 2 : 1)).next;
    if (!lastVote) {
      requireCheck(views.every(v => v.game && finished(v) === true), 'Game resumed before all votes');
    }
  }
  requireCheck(views.every(v => v.game && finished(v) === false), 'Rematch did not start');
  return { seats: capacity, moves, bySeat: counts, replayRejected: true, restored, rematch: true };
}
