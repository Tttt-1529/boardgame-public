import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MODES, newGame, expire, reveal, gameView, guess } from './public/engine.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/style.css', ['style.css', 'text/css']],
  ['/app.mjs', ['app.mjs', 'text/javascript']], ['/icons.mjs', ['icons.mjs', 'text/javascript']]
].map(([url, [file, type]]) => [url, [new URL('./public/' + file, import.meta.url), type + '; charset=utf-8']]));
const base = '/api/pairmatch/rooms';
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const sum = token => createHash('sha256').update(token).digest('hex');
const error = (status, reason) => Object.assign(new Error(reason), { status });
const DEFAULT_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; style-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"
};

async function jsonBody(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw error(415, 'json-only');
  let size = 0;
  const parts = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw error(413, 'too-long');
    parts.push(chunk);
  }
  let object;
  try { object = JSON.parse(Buffer.concat(parts)); } catch { throw error(400, 'bad-json'); }
  if (!object || Array.isArray(object) || typeof object !== 'object') throw error(400, 'bad-json');
  return object;
}

function player(name) {
  const trimmed = typeof name === 'string' ? name.normalize('NFC').trim() : '';
  if (!trimmed || [...trimmed].length > 18 || /[\u0000-\u001f\u007f]/u.test(trimmed)) throw error(400, 'bad-name');
  const token = randomBytes(24).toString('base64url');
  return [{ name: trimmed, digest: sum(token), ready: false, again: false }, token];
}

export function roomServer({ stateDir = null, chooseInt = randomInt, clock = Date.now } = {}) {
  let initial = [];
  const statePath = stateDir ? join(stateDir, 'rooms.json') : null;
  if (statePath) {
    mkdirSync(stateDir, { recursive: true, mode: 0o700 });
    try { initial = JSON.parse(readFileSync(statePath, 'utf8')); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  const rooms = new Map(initial.map(room => [room.code, room]));
  function persist(room) {
    if (statePath) {
      const snapshot = [...rooms.values()].filter(r => r.code !== room.code);
      snapshot.push(room);
      writeFileSync(statePath + '.next', JSON.stringify(snapshot), { mode: 0o600 });
      renameSync(statePath + '.next', statePath);
    }
    rooms.set(room.code, room);
  }
  function code() {
    for (let i = 0; i < 2000; i++) {
      const value = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
      if (!rooms.has(value)) return value;
    }
    throw error(503, 'room-limit');
  }
  function seat(room, req) {
    const secret = /^Bearer ([A-Za-z0-9_-]{32})$/.exec(req.headers.authorization ?? '')?.[1];
    const index = secret ? room.players.findIndex(p => p.digest === sum(secret)) : -1;
    if (index < 0) throw error(401, 'seat-required');
    return index;
  }
  function view(room, i) {
    const g = room.game;
    return {
      code: room.code, seat: i, capacity: room.capacity, mode: room.mode, revision: room.revision, match: room.match,
      players: room.players.map((p, n) => ({ name: p.name, ready: p.ready, again: p.again,
        points: g?.points[n] ?? 0, wins: room.wins[n] ?? 0, total: room.totals[n] ?? 0 })),
      game: gameView(g)
    };
  }
  function start(r, time) {
    r.match++;
    r.players.forEach(p => p.again = false);
    r.game = newGame({ capacity: r.capacity, mode: r.mode, now: time, pick: chooseInt });
  }
  function updateGame(r, state) {
    r.game = state;
    if (state.final) {
      r.totals = r.totals.map((v, j) => v + state.points[j]);
      if (state.final.winners.length === 1) r.wins[state.final.winners[0]]++;
    }
  }
  function refreshClock(old, time) {
    const updated = expire(old.game, time) ?? reveal(old.game, time);
    if (!updated) return old;
    const r = structuredClone(old);
    updateGame(r, updated);
    r.revision++;
    persist(r);
    return r;
  }
  function send(res, status, body) {
    res.writeHead(status, { ...DEFAULT_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  }
  async function serve(req, res) {
    const u = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' || req.method === 'HEAD') {
      const item = assets.get(u.pathname);
      if (item) {
        const body = readFileSync(item[0]);
        res.writeHead(200, { ...DEFAULT_HEADERS, 'Content-Type': item[1], 'Content-Length': body.length });
        res.end(req.method === 'HEAD' ? '' : body); return;
      }
    }
    if (req.method === 'POST' && req.headers.origin &&
        req.headers.origin !== 'http://' + req.headers.host) throw error(403, 'local-origin');
    if (req.method === 'POST' && u.pathname === base) {
      const data = await jsonBody(req);
      if (![2, 3, 4, 5, 6].includes(data.capacity)) throw error(400, 'bad-capacity');
      const mode = data.mode === 'friends' || data.mode === undefined ? 'quick' : data.mode;
      if (!Object.hasOwn(MODES, mode)) throw error(400, 'bad-mode');
      if (rooms.size >= 256) throw error(503, 'room-limit');
      const [p, token] = player(data.name);
      p.ready = true;
      const r = { code: code(), capacity: data.capacity, mode, revision: 1, match: 0, game: null, players: [p],
        totals: Array(data.capacity).fill(0), wins: Array(data.capacity).fill(0) };
      persist(r); send(res, 201, { ...view(r, 0), token }); return;
    }
    const a = /^\/api\/pairmatch\/rooms\/([A-Z2-9]{6})(?:\/(join|ready|start|act|again))?$/.exec(u.pathname);
    if (!a) throw error(404, 'not-found');
    if (req.method === 'GET' && !a[2]) {
      const r = rooms.get(a[1]);
      if (!r) throw error(404, 'not-found');
      const i = seat(r, req);
      send(res, 200, view(refreshClock(r, clock()), i)); return;
    }
    if (req.method !== 'POST' || !a[2]) throw error(405, 'method');
    const data = await jsonBody(req);
    const old = rooms.get(a[1]);
    if (!old) throw error(404, 'not-found');
    const time = clock();
    const currentSeat = a[2] === 'join' ? null : seat(old, req);
    const r = structuredClone(refreshClock(old, time));
    let i, token;
    if (a[2] === 'join') {
      if (r.game || r.players.length >= r.capacity) throw error(409, 'room-full');
      const [p, secret] = player(data.name);
      if (r.players.some(x => x.name === p.name)) throw error(409, 'same-name');
      i = r.players.length;
      r.players.push(p); token = secret;
    } else {
      i = currentSeat;
      const sameBoard = a[2] === 'act' && data.match === r.match && data.round === r.game?.round &&
        Number.isSafeInteger(data.revision) && data.revision >= 1 && data.revision <= r.revision;
      if (data.revision !== r.revision && !sameBoard) throw error(409, 'stale');
      switch (a[2]) {
        case 'ready':
          if (r.game || i === 0 || typeof data.ready !== 'boolean') throw error(422, 'ready');
          r.players[i].ready = data.ready; break;
        case 'start':
          if (r.game || i !== 0 || r.players.length !== r.capacity || r.players.some(p => !p.ready)) {
            throw error(422, 'waiting');
          }
          start(r, time); break;
        case 'act': {
          if (!sameBoard) throw error(409, 'stale');
          const move = guess(r.game, i, data.action?.symbol, time);
          if (!move.ok) throw error(['finished','late','opening'].includes(move.reason) ? 409 : 422, move.reason);
          updateGame(r, move.state);
          break;
        }
        case 'again':
          if (data.match !== r.match) throw error(409, 'stale');
          if (r.game?.phase !== 'finished' || typeof data.ready !== 'boolean') throw error(422, 'waiting');
          r.players[i].again = data.ready;
          if (r.players.every(p => p.again)) start(r, time);
          break;
      }
    }
    r.revision++;
    persist(r);
    send(res, 200, token ? { ...view(r, i), token } : view(r, i));
  }
  return createServer((req, res) => {
    serve(req, res).catch(e => {
      if (!res.headersSent) send(res, e.status ?? 500, { error: e.status ? e.message : 'unavailable' });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const local = fileURLToPath(new URL('./.pairmatch-state/', import.meta.url));
  const server = roomServer({ stateDir: process.env.PAIRMATCH_STATE_DIR || local });
  server.listen(Number(process.argv[2] ?? 4280), '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    console.log(url);
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      const browser = spawn('explorer.exe', [url], { stdio: 'ignore', detached: true });
      browser.on('error', () => console.log('在浏览器手动打开 ' + url));
      browser.unref();
    }
  });
}
