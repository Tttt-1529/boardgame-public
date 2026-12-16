import { meld, tile, preview, suggest, OPEN } from './engine.mjs';

const root = document.querySelector('#app');
const route = '/api/number-runs/rooms';
const storageKey = 'num-run-session-v1';
const savedKey = 'num-run-recent-rooms-v1';
const CODE = /^[A-Z2-9]{6}$/;
const TOKEN = /^[A-Za-z0-9_-]{32}$/;
function remembered() {
  try {
    const all = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return Array.isArray(all) ? all.filter(x => x && CODE.test(x.code) && TOKEN.test(x.token) &&
      typeof x.name === 'string' && Number.isInteger(x.seat)) : [];
  } catch { return []; }
}
function remember(entry) {
  localStorage.setItem(savedKey, JSON.stringify([entry, ...remembered().filter(r => r.code !== entry.code)]));
}
const colorNames = ['海蓝', '朱红', '青绿', '葡紫'];
const marks = ['◆', '▲', '✦', '●'];
const label = ['待组合', '同色连号', '同数异色'];
const errors = {
  shape: '每组要有 3 张或以上，最多 13 张。',
  ownership: '有牌不属于你的手牌或牌桌。',
  duplicate: '不能把同一张牌放入两组。',
  loss: '重排不能拿走原来在桌上的牌。',
  empty: '至少要从手牌打出一张。',
  'opening-board': '首出不能借用桌上的牌。',
  'opening-points': '首出至少需要 30 分。',
  meld: '这个组合不是同色连号，也不是同数异色。',
  stale: '房间刚更新，请重看最新局面。',
  'bad-name': '请写 1 到 18 字的昵称。',
  'same-name': '这个昵称已经在房间中。',
  'room-full': '房间已满或已经开局。',
  waiting: '须等全员准备。',
  'seat-required': '这个浏览器没有该房间席位。',
  'not-found': '没有找到这个房间。'
};
const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let session = null, room = null, pending = false, rows = null, selected = [], note = '', order = 'color';
let pollTicket = null, legal = null, arrived = new Set();
try { session = JSON.parse(sessionStorage.getItem(storageKey) || 'null'); } catch {}
const requested = new URLSearchParams(location.search).get('room')?.toUpperCase();
if (session && (!CODE.test(session.code) || !TOKEN.test(session.token) || (requested && requested !== session.code))) session = null;
const rf = button => button ? 'disabled' : '';
function button(text, op, cls = '', disabled = false, extra = '') {
  return '<button type="button" class="' + cls + '" data-op="' + op + '" ' + rf(disabled) + ' ' + extra + '>' + text + '</button>';
}
const me = () => room?.players[room.seat];
const mine = () => room?.game?.phase === 'playing' && room.game.turn === room.seat;
const appUrl = () => route + '/' + session.code;
function notify(message = '') {
  note = message;
  const box = root.querySelector('#notice'); if (box) box.textContent = message;
}
function chooseSession(receipt) {
  remember({ code: receipt.code, token: receipt.token, seat: receipt.seat, name: receipt.players[receipt.seat].name });
  setSession(receipt);
  room = null; adopt(receipt, session);
}
function setSession(entry) {
  session = { code: entry.code, token: entry.token };
  sessionStorage.setItem(storageKey, JSON.stringify(session));
  const url = new URL(location.href);
  url.searchParams.set('room', session.code);
  history.replaceState(null, '', url);
}
async function request(url, body, current = session) {
  const opts = { cache: 'no-store', signal: AbortSignal.timeout(7500),
    headers: current?.token ? { Authorization: 'Bearer ' + current.token } : {} };
  if (body !== undefined) Object.assign(opts, { method: 'POST', body: JSON.stringify(body) });
  if (body !== undefined) opts.headers['Content-Type'] = 'application/json';
  const res = await fetch(url, opts);
  const json = await res.json();
  if (!res.ok) throw Object.assign(new Error(errors[json.error] ?? '操作没有完成，请重试。'), { status: res.status });
  return json;
}
function adopt(newRoom, current) {
  if (current !== session || newRoom.code !== current.code ||
      (room && (newRoom.seat !== room.seat || newRoom.revision <= room.revision))) return;
  const old = new Set(room?.game?.board.flat() ?? []);
  arrived = new Set(room?.match === newRoom.match && newRoom.game?.last?.kind === 'play'
    ? newRoom.game.board.flat().filter(id => !old.has(id)) : []);
  clearDrag();
  room = newRoom; rows = null; selected = []; notify(); render();
  arrived = new Set();
}
async function poll() {
  if (!session || pending || pollTicket === session) return;
  const current = pollTicket = session;
  try { adopt(await request(appUrl(), undefined, current), current); }
  catch (e) {
    if (current === session) {
      if (e.status === 401 || e.status === 404) {
        leave();
        notify('暂不能恢复此房，保存的席位还在。可检查服务或从入口重试。');
      } else notify(e.status ? e.message : '连接暂不可用，已自动重试。');
    }
  } finally { if (pollTicket === current) pollTicket = null; }
}
function leave() {
  sessionStorage.removeItem(storageKey);
  session = room = rows = null; selected = []; pending = false;
  history.replaceState(null, '', location.pathname); notify(); render();
}
async function act(op, data) {
  if (pending || !session || !room) return;
  const current = session;
  pending = true; notify();
  try {
    const newRoom = await request(appUrl() + '/' + op, { revision: room.revision, match: room.match, ...data }, current);
    adopt(newRoom, current);
  } catch (e) { if (current === session) notify(e.message); }
  finally { if (current === session) { pending = false; poll(); } }
}

function tileHtml(id, interactive, substitutions = []) {
  const s = tile(id);
  const wild = s.color === null;
  const meaning = substitutions.find(x => x.id === id);
  const title = wild ? '百搭' + (meaning ? ' 代 ' + colorNames[meaning.color] + meaning.value : '') : colorNames[s.color] + ' ' + s.value;
  const inner = '<span class="glyph" aria-hidden="true">' + (wild ? '◇' : marks[s.color]) + '</span>' +
    '<strong aria-hidden="true">' + (wild ? '★' : s.value) + '</strong>' +
    '<small aria-hidden="true">' + (wild ? (meaning ? marks[meaning.color] + meaning.value : '百搭') : '') + '</small>';
  const cls = 'tile col-' + (wild ? 'wild' : s.color) + (selected.includes(id) ? ' selected' : '') + (arrived.has(id) ? ' arrived' : '');
  return interactive ? '<button type="button" class="' + cls + '" data-op="tile:' + id + '" aria-label="' +
    title + '" aria-pressed="' + selected.includes(id) + '">' + inner + '</button>'
    : '<span class="' + cls + '" role="img" aria-label="' + title + '">' + inner + '</span>';
}
function home() {
  const recent = remembered();
  const list = recent.length ? '<section class="tray recent"><h3>恢复本机席位</h3><p>仅限此浏览器配置，不跨设备同步。</p><ul>' +
    recent.map(r => '<li><span>' + h(r.name) + ' · ' + r.code + ' · 席 ' + (r.seat + 1) + '</span>' +
      button('恢复', 'resume:' + r.code, 'outline') + button('忘记此席', 'forget:' + r.code, 'text') + '</li>').join('') +
    '</ul></section>' : '';
  const code = new URLSearchParams(location.search).get('room')?.toUpperCase();
  return '<div class="hero"><div><p class="kicker">2–4 席 · 一台电脑 · 桌面与触控</p><h2>一手数字，<br>重排整桌。</h2><p>先用手牌凑到 30 分，之后可把桌上的组合拆开重组。先清空牌架的人赢。</p></div>' +
    '<div class="hero-tiles" aria-hidden="true"><span>4</span><span>5</span><span>6</span></div></div>' + list +
    '<div class="forms"><form id="create"><h3>创建好友桌</h3><label>昵称<input name="name" maxlength="18" required placeholder="例如：星屿"></label>' +
    '<label>席位<select name="capacity"><option value="2">2 人</option><option value="3">3 人</option><option value="4">4 人</option></select></label><button class="solid" type="submit">创建房间</button></form>' +
    '<form id="join"><h3>加入已有桌</h3><label>房间码<input name="code" value="' + h(/^[A-Z2-9]{6}$/.test(code ?? '') ? code : '') + '" maxlength="6" autocomplete="off" required></label>' +
    '<label>昵称<input name="name" maxlength="18" required placeholder="例如：青瓷"></label><button class="outline" type="submit">加入房间</button></form></div>';
}
function seats() {
  return '<ul class="seats">' + room.players.map((p, i) => '<li class="' +
    (room.game?.turn === i && room.game.phase === 'playing' ? 'turn' : '') + '"><strong>' + h(p.name) + (room.seat === i ? ' · 你' : '') +
    '</strong><span>' + (room.game ? p.count + ' 张 · ' + (p.opened ? '已首出' : '待首出') : p.ready ? '已准备' : '待准备') + '</span></li>').join('') + '</ul>';
}
function waiting() {
  return '<section class="tray"><p class="kicker">候场　' + room.players.length + ' / ' + room.capacity + ' 席</p><h2>房号 <code id="room-code">' + room.code +
    '</code></h2><p>在同一电脑另开独立浏览器配置或无痕窗口，用房间码加入。每个窗口只显示自己的手牌。</p>' +
    seats() + '<div class="actions">' +
    (room.seat === 0 ? button('开始对局', 'start', 'solid', room.players.length < room.capacity || room.players.some(p => !p.ready))
      : button(me().ready ? '取消准备' : '准备', 'ready', 'solid')) + button('离开本页席位', 'leave', 'outline') + '</div></section>';
}
function scoreTable(g) {
  return '<section id="scores" class="tray result"><p class="kicker">第 ' + room.match + ' 局 · 已结算</p><h2>' +
    (g.result.winner === null ? '本局并列' : h(room.players[g.result.winner].name) + ' 胜出') +
    '</h2><p>' + (g.result.reason === 'empty' ? '牌架清空' : '牌池为空，全员连续跳过') +
    '</p><ol>' + room.players.map((p, i) => '<li><strong>' + h(p.name) + '</strong><span>余牌 ' + g.result.points[i] +
      '　｜　本局 ' + (g.result.delta[i] > 0 ? '+' : '') + g.result.delta[i] + '　｜　累计 ' + p.total + '　｜　胜 ' + p.wins + '</span></li>').join('') +
    '</ol><p id="rematch-status">' + room.players.filter(p => p.again).length + ' / ' + room.capacity + ' 席准备再开</p>' +
    button(me().again ? '取消再开' : '同桌再开', 'again', 'solid') + ' ' + button('离开本页席位', 'leave', 'outline') + '</section>';
}
function rackHtml(g) {
  const parked = new Set((rows ?? []).flat());
  const numbered = [...g.rack].filter(id => !parked.has(id)).sort((a, b) => order === 'number'
    ? (tile(a).value ?? 99) - (tile(b).value ?? 99) || a - b : a - b);
  return '<section class="tray rack"><div class="section-head"><div><p class="kicker">只在此窗口可见</p><h3>我的牌架 <small id="rack-total">' + g.rack.length + '</small></h3></div>' +
    button(order === 'number' ? '按颜色' : '按数字', 'sort', 'text') + '</div><div id="rack-tiles" class="tiles">' +
    numbered.map(id => tileHtml(id, mine())).join('') + (numbered.length ? '' : '<span class="empty">牌都在草稿里，提交后才算出牌。</span>') + '</div></section>';
}
function boardHtml(g) {
  const draft = rows ?? g.board;
  legal = rows ? preview(g.board, g.rack, me().opened, rows) : null;
  return '<section class="tray desk"><div class="section-head"><div><p class="kicker">点牌选中，再点该行移动</p><h3>' +
    (rows ? '桌面草稿' : '桌面') + ' <small>' + draft.length + ' 组</small></h3></div>' +
    button('新建一组', 'new', 'outline', !mine() || !selected.length, 'data-drop="new"') + '</div>' +
    '<div id="groups">' + (draft.length ? draft.map((row, index) => {
      const info = meld(row), showEdits = mine() && me().opened;
      return '<article data-drop="' + index + '" class="row ' + (rows && !info ? 'needs' : '') + '"><div class="row-tag"><b>' +
        (index + 1) + ' · ' + label[info?.kind === 'run' ? 1 : info?.kind === 'group' ? 2 : 0] + '</b>' +
        (info ? ' <span>' + info.points + ' 分</span>' : '') + '</div><div class="tiles">' +
        row.map(id => tileHtml(id, showEdits || (mine() && g.rack.includes(id)), info?.wilds)).join('') + '</div>' +
        (mine() && selected.length ? '<div class="row-tools">' +
          button('放到这组', 'into:' + index, 'text', !showEdits && !row.every(id => g.rack.includes(id))) +
          (selected.length === 1 && row.includes(selected[0]) ? button('前移', 'shift:' + index + ':-1', 'text') +
            button('后移', 'shift:' + index + ':1', 'text') : '') + '</div>' : '') + '</article>';
    }).join('') : '<p class="empty">桌面还是空的。从手牌选一组，再点“新建一组”。</p>') + '</div></section>';
}
function game() {
  const g = room.game, finished = g.phase === 'finished';
  const turn = finished ? '本局结束' : mine() ? '轮到你' : h(room.players[g.turn].name) + ' 正在排牌';
  const last = g.last ? h(room.players[g.last.seat].name) +
    (g.last.kind === 'play' ? ' 打出 ' + g.last.count + ' 张。' : g.last.kind === 'draw' ? ' 摸了 1 张。' : ' 跳过。') : '新局开始。';
  const board = boardHtml(g);
  return '<section id="match" data-revision="' + room.revision + '" data-match="' + room.match + '" data-turns="' + g.turns + '"><div class="scorebar">' +
    '<div><p class="kicker">第 ' + room.match + ' 局 · 房号 ' + room.code + '</p><h2>' + turn + '</h2><p>' + last + '</p></div>' +
    '<div class="pool"><strong>' + g.drawCount + '</strong><small>牌池余牌</small></div></div>' + seats() +
    (finished ? scoreTable(g) : rackHtml(g)) + board +
    (mine() ? '<div class="toolbar"><div class="tools">' + button('找一组', 'suggest', 'outline', Boolean(rows)) +
      button('选中牌回手', 'return', 'outline', !rows || !selected.some(id => g.rack.includes(id) && rows.flat().includes(id))) +
      button('撤回草稿', 'reset', 'text', !rows) + '</div><p id="preview-note">' +
      (rows ? legal?.ok ? '能出 ' + legal.played.length + ' 张' : (errors[legal?.code] ?? '调整这个组合再提交。') : me().opened
      ? '至少用一张手牌；整理完，桌上每组都须合法。' : '首出仅用自己的手牌，合计至少 ' + OPEN + ' 分。') +
      '</p><div class="tools">' + button((rows ? '撤草稿并' : '') + (g.drawCount ? '摸牌结束' : '跳过'), 'draw', 'outline') +
      button('确认出牌', 'submit', 'solid', !legal?.ok) + '</div></div>' : '') + '</section>';
}
const guide = '<details class="rules"><summary>怎么玩</summary><ul><li>同数异色：3–4 张同一数字，每张花色不同。</li><li>同色连号：同色牌按从小到大连续排列，至少 3 张；13 后不接 1。</li><li>首出仅用自己的手牌，分数合计至少 30。首出后的下一回合起可以重排桌面，但不能拿走桌牌。</li><li>百搭代替缺位，结束前必须放在合法组内。无法出牌或不想出牌时摸 1 张并结束回合。</li><li>本机不计时；牌池空且所有席连续跳过就按剩牌计分。详见包内规则说明。</li></ul></details>';
function render() {
  const marked = document.activeElement?.dataset?.op;
  root.innerHTML = '<p id="notice" aria-live="polite" role="status">' + h(note) + '</p>' +
    (!room ? session ? '<div class="tray"><p>正在恢复本机房间…</p>' + button('回到入口', 'leave', 'outline') + '</div>'
      : home() : room.game ? game() : waiting()) + guide;
  if (marked) [...root.querySelectorAll('[data-op]')].find(b => b.dataset.op === marked && !b.disabled)?.focus({ preventScroll: true });
}
const draft = () => rows ?? room.game.board.map(g => [...g]);
function moveInto(index) {
  if (!selected.length) return;
  const source = draft();
  rows = source.map((g, i) => i === index ?
    [...g.filter(id => !selected.includes(id)), ...selected] : g.filter(id => !selected.includes(id))).filter(g => g.length);
  if (index === null) rows.push([...selected]);
  selected = []; render();
}


let drag = null, ignoreAfterDrop = 0, lastDropped = null;
const dest = node => node?.closest('[data-drop]');
function clearDrag() {
  drag?.over?.classList.remove('drop-over');
  drag?.ghost?.remove();
  drag = null;
}
root.addEventListener('pointerdown', e => {
  const source = e.target.closest('button.tile[data-op]');
  if (!source || e.button !== 0 || !e.isPrimary || pending || !mine()) return;
  drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, id: Number(source.dataset.op.split(':')[1]) };
});
root.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointer) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    root.setPointerCapture(e.pointerId);
    const ghost = document.createElement('div');
    ghost.className = 'tile drag-ghost col-' + (tile(drag.id).color ?? 'wild');
    ghost.textContent = tile(drag.id).value ?? '★';
    ghost.setAttribute('aria-hidden', 'true');
    document.body.append(ghost);
    drag.ghost = ghost;
  }
  e.preventDefault();
  drag.ghost.style.transform = 'translate(' + (e.clientX - 22) + 'px,' + (e.clientY - 30) + 'px)';
  const over = dest(document.elementFromPoint(e.clientX, e.clientY));
  if (over !== drag.over) {
    drag.over?.classList.remove('drop-over');
    over?.classList.add('drop-over');
    drag.over = over;
  }
  if (e.clientY < 95) window.scrollBy(0, -16);
  else if (e.clientY > window.innerHeight - 45) window.scrollBy(0, 16);
});
root.addEventListener('pointercancel', e => { if (e.pointerId === drag?.pointer) clearDrag(); });
root.addEventListener('lostpointercapture', e => { if (e.target === root && e.pointerId === drag?.pointer) clearDrag(); });
root.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { id, ghost } = drag;
  const target = dest(document.elementFromPoint(e.clientX, e.clientY))?.dataset.drop;
  clearDrag();
  if (!ghost) return;
  lastDropped = id; ignoreAfterDrop = performance.now() + 250;
  if (!target || !mine()) return;
  const index = target === 'new' ? null : Number(target);
  const g = room.game;
  const row = index === null ? null : draft()[index];
  if (!me().opened && (!g.rack.includes(id) || (row && row.some(t => !g.rack.includes(t))))) return;
  selected = selected.includes(id) ? selected : [id];
  moveInto(index);
});

root.addEventListener('submit', async e => {
  if (e.target.id !== 'create' && e.target.id !== 'join') return;
  e.preventDefault(); if (pending) return;
  const f = new FormData(e.target), create = e.target.id === 'create';
  const code = String(f.get('code') ?? '').trim().toUpperCase();
  if (!create && !/^[A-Z2-9]{6}$/.test(code)) { notify('房间码应是 6 位。'); return; }
  pending = true; notify();
  try { chooseSession(await request(route + (create ? '' : '/' + code + '/join'),
    { name: f.get('name'), ...(create ? { capacity: Number(f.get('capacity')) } : {}) }, null)); }
  catch (error) { notify(error.message); }
  finally { pending = false; }
});
function control(b) {
  if (b.disabled || pending) return;
  const [op, i, j] = b.dataset.op.split(':');
  if (op === 'leave') { leave(); return; }
  if (op === 'resume') {
    const entry = remembered().find(r => r.code === i);
    if (entry) { setSession(entry); room = null; notify(); render(); poll(); }
    return;
  }
  if (op === 'forget') {
    localStorage.setItem(savedKey, JSON.stringify(remembered().filter(r => r.code !== i)));
    notify('已忘记这个浏览器中保存的席位。'); render(); return;
  }
  if (op === 'start') { act('start', {}); return; }
  if (op === 'ready') { act('ready', { ready: !me().ready }); return; }
  if (op === 'again') { act('again', { ready: !me().again }); return; }
  if (op === 'sort') { order = order === 'color' ? 'number' : 'color'; render(); return; }
  if (!mine()) return;
  const g = room.game;
  if (op === 'tile') { const id = Number(i); selected = selected.includes(id) ? selected.filter(t => t !== id) : [...selected, id]; render(); }
  else if (op === 'new') moveInto(null);
  else if (op === 'into') moveInto(Number(i));
  else if (op === 'shift') {
    rows = draft(); const row = rows[Number(i)], from = row.indexOf(selected[0]), to = from + Number(j);
    if (from >= 0 && to >= 0 && to < row.length) [row[to], row[from]] = [row[from], row[to]];
    render();
  } else if (op === 'return') {
    rows = draft().map(gp => gp.filter(id => !selected.includes(id) || !g.rack.includes(id))).filter(gp => gp.length);
    selected = []; render();
  } else if (op === 'reset') { rows = null; selected = []; render(); }
  else if (op === 'draw') act('act', { action: { kind: 'draw' } });
  else if (op === 'submit' && legal?.ok) act('act', { action: { kind: 'play', rows } });
  else if (op === 'suggest') {
    const found = suggest(g.board, g.rack, me().opened);
    if (!found) notify('没有找到简单出法。可以自己拆组重排，也可以摸牌。');
    else { rows = found; selected = []; notify('已放入草稿，核对后再确认。'); render(); }
  }
}

let tapStart = null, lastTap = null;
root.addEventListener('pointerdown', e => {
  const b = e.target.closest('button[data-op]:not(.tile)');
  if (e.pointerType === 'touch' && e.isPrimary && b && !b.disabled) {
    tapStart = { b, pointer: e.pointerId, x: e.clientX, y: e.clientY };
  }
});
root.addEventListener('pointercancel', e => { if (tapStart?.pointer === e.pointerId) tapStart = null; });
root.addEventListener('pointerup', e => {
  if (e.pointerId !== tapStart?.pointer) return;
  const at = tapStart;
  tapStart = null;
  if (e.target.closest('button[data-op]') !== at.b || Math.hypot(e.clientX - at.x, e.clientY - at.y) > 12) return;
  lastTap = { button: at.b, time: performance.now() };
  control(at.b);
});
root.addEventListener('click', e => {
  const b = e.target.closest('button[data-op]');
  if (!b || (e.detail && b === lastTap?.button && performance.now() - lastTap.time < 500) ||
      (b.dataset.op === 'tile:' + lastDropped && e.detail && performance.now() < ignoreAfterDrop)) return;
  control(b);
});

render(); poll(); setInterval(poll, 600);
