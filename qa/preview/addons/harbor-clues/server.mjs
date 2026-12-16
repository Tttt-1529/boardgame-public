import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { newCase, publicCase, play } from './engine.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/style.css', ['style.css', 'text/css']],
  ['/app.mjs', ['app.mjs', 'text/javascript']], ['/items.mjs', ['items.mjs', 'text/javascript']],
  ['/cover.svg', ['cover.svg', 'image/svg+xml']]
].map(([url, [file, type]]) => [url, [new URL('./public/' + file, import.meta.url), type + '; charset=utf-8']]));
const base = '/api/harbor-clues/rooms';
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
    if (size > 4096) throw error(413, 'too-long');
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

export function roomServer({ stateDir = null } = {}) {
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
    return {
      code: room.code, seat: i, capacity: room.capacity, revision: room.revision, match: room.match, difficulty:room.difficulty,
      players: room.players.map(p => ({ name: p.name, ready: p.ready, again: p.again })),
      game: publicCase(room.game, i)
    };
  }
  function start(r) {
    r.match++;
    r.players.forEach(p => p.again = false);
    r.game = newCase(r.capacity, r.difficulty, r.game?.solution);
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
      if (![2,3,4].includes(data.capacity)||!['harbor','fog'].includes(data.difficulty)) throw error(400, 'bad-capacity');
      if (rooms.size >= 256) throw error(503, 'room-limit');
      const [p, token] = player(data.name);
      p.ready = true;
      const r = { code: code(), capacity: data.capacity, difficulty:data.difficulty, revision: 1, match: 0, game: null, players: [p] };
      persist(r); send(res, 201, { ...view(r, 0), token }); return;
    }
    const a = /^\/api\/harbor-clues\/rooms\/([A-Z2-9]{6})(?:\/(join|ready|start|act|again))?$/.exec(u.pathname);
    if (!a) throw error(404, 'not-found');
    if (req.method === 'GET' && !a[2]) {
      const r = rooms.get(a[1]);
      if (!r) throw error(404, 'room-missing');
      const i = seat(r, req);
      if (u.searchParams.get('known')===String(r.revision)) {
        send(res, 200, { code:r.code, seat:i, revision:r.revision, unchanged:true }); return;
      }
      send(res, 200, view(r, i)); return;
    }
    if (req.method !== 'POST' || !a[2]) throw error(405, 'method');
    const data = await jsonBody(req);
    const old = rooms.get(a[1]);
    if (!old) throw error(404, 'room-missing');
    const currentSeat = a[2] === 'join' ? null : seat(old, req);
    const r = structuredClone(old);
    let i, token;
    if (a[2] === 'join') {
      if (r.game || r.players.length >= r.capacity) throw error(409, 'room-full');
      const [p, secret] = player(data.name);
      if (r.players.some(x => x.name === p.name)) throw error(409, 'same-name');
      i = r.players.length;
      r.players.push(p); token = secret;
    } else {
      i = currentSeat;
      const comparable = Number.isSafeInteger(data.revision) && data.revision >= 1 && data.revision <= r.revision;
      const sameRun = data.match === r.match;
      if (!comparable||!sameRun) throw error(409, 'stale');
      const sameStage = a[2] === 'act' && comparable && sameRun && r.game?.phase === 'investigate';
      // Readiness belongs to a seat, not the last client's revision. An obsolete match
      // still cannot cast a vote into a new match.
      const parallel = comparable && ((a[2] === 'again' && sameRun && r.game && r.game.phase !== 'investigate') ||
        (a[2] === 'ready' && !r.game && data.match === r.match));
      if (data.revision !== r.revision && !sameStage && !parallel) throw error(409, 'stale');
      switch (a[2]) {
        case 'ready':
          if (r.game || i === 0 || typeof data.ready !== 'boolean') throw error(422, 'ready');
          r.players[i].ready = data.ready; break;
        case 'start':
          if (r.game || i !== 0 || r.players.length !== r.capacity || r.players.some(p => !p.ready)) {
            throw error(422, 'waiting');
          }
          start(r); break;
        case 'act': {
          if (!sameStage) throw error(409, 'stale');
          const out = play(r.game,i,data.action,r.capacity);
          if (!out.ok) throw error(['already', 'stage','trial','board-changed'].includes(out.reason) ? 409 : 422, out.reason);
          r.game = out.state;
          break;
        }
        case 'again':
          if (data.match !== r.match) throw error(409, 'stale');
          if ((!r.game||r.game.phase==='investigate') || typeof data.ready !== 'boolean') throw error(422, 'waiting');
          r.players[i].again = data.ready;
          if (r.players.every(p => p.again)) start(r);
          break;
      }
    }
    r.revision++;
    persist(r);
    send(res, 200, token ? { ...view(r, i), token } : view(r, i));
  }
  return createServer({ requestTimeout:12_000, headersTimeout:10_000 },(req, res) => {
    serve(req, res).catch(e => {
      if (!res.headersSent) send(res, e.status ?? 500, { error: e.status ? e.message : 'unavailable' });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const local = fileURLToPath(new URL('./.harbor-clues-state/', import.meta.url));
  const server = roomServer({ stateDir: process.env.HARBOR_CLUES_STATE_DIR || local });
  server.listen(Number(process.argv[2] ?? 4299), '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    console.log(url);
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      const browser = spawn('explorer.exe', [url], { stdio: 'ignore', detached: true });
      browser.on('error', () => console.log('在浏览器手动打开 ' + url));
      browser.unref();
    }
  });
}
