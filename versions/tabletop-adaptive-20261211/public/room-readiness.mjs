const simpleRows = ['exploding-kittens', 'splendor', 'power-grid'];
const socialGames = ['werewolf', 'avalon', 'cheese-thief', 'werewords'];
const layout = {
  ...Object.fromEntries(simpleRows.map(game => [game, ['.pg-seats > div, .room-seats > article[data-room-seat]', ':scope > b, .room-seat-name > b']])),
  ...Object.fromEntries(socialGames.map(game => [game, ['.social-seat-entry[data-player-id]', '.seat-caption > b']])),
  'food-chain': ['.stack > .card.row', ':scope > b'],
  'holdem': ['.th-seats > p', '.member-seat-name'],
  'island-trade': ['.it-seats > .member-seat-row', ':scope > span:not([data-ready-added], .seat-ready-badge, .member-seat-actions)'],
  'magical-athlete': ['section > .member', ':scope > span:not([data-ready-added], .seat-ready-badge)'],
  'richman': ['.lobby-seat', '.seat-name-line > .name'],
};
const legacyReady = /^(?:房主|已准备|准备|未准备)(?:\s*·\s*你)?$/;
const legacySuffix = /\s*·\s*(?:房主|已准备|准备|未准备)$/;

export function isSeatReady(room, seat) {
  return !seat.away && !seat.offline && (seat.id === room.host || seat.ready === true || (seat.ai && !seat.human));
}
export function seatReadiness(room, seat) {
  return !seat.offline && seat.id === room.host ? 'host' : isSeatReady(room, seat) ? 'ready' : 'waiting';
}

export function lobbyReadiness(room) {
  const inLobby = room.membership?.lobby ?? (!room.game && room.seats?.some(seat => typeof seat.ready === 'boolean'));
  if (!inLobby || room.game) return null;
  return (room.seats ?? []).map(seat => ({id: seat.id, name: seat.name, ready: Boolean(isSeatReady(room, seat)), state: seatReadiness(room, seat)}));
}

function ensureStyles(doc) {
  if (doc.head.querySelector('link[data-room-readiness]')) return;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/room-readiness.css';
  link.dataset.roomReadiness = '';
  doc.head.append(link);
}

export function setSeatReadiness(avatar, readiness) {
  if (!avatar) return;
  const doc = avatar.ownerDocument;
  ensureStyles(doc);
  let badge = avatar.nextElementSibling;
  if (!badge?.matches('.seat-ready-badge')) {
    badge = doc.createElement('span');
    badge.className = 'seat-ready-badge';
    avatar.after(badge);
  }
  const state = typeof readiness === 'string' ? readiness : readiness ? 'ready' : 'waiting';
  if (badge.dataset.state !== state) {
    badge.dataset.state = state;
    badge.textContent = {host:'房主',ready:'准备',waiting:'未准备'}[state];
  }
}

function clearSeat(row) {
  for (const node of row.querySelectorAll(':scope > [data-ready-added], :scope > .seat-ready-badge')) node.remove();
  for (const node of row.querySelectorAll('[data-ready-avatar], [data-ready-legacy]')) {
    node.removeAttribute('data-ready-avatar');
    node.removeAttribute('data-ready-legacy');
  }
  delete row.dataset.lobbyReadinessSeat;
}

function decorateSeat(row, seat, name) {
  row.dataset.lobbyReadinessSeat = seat.id;
  let avatar = row.querySelector(':scope > :is(svg, .seat-face, .room-seat-symbol, .seat-ready-initial)');
  if (!avatar) {
    avatar = row.ownerDocument.createElement('span');
    avatar.className = 'seat-ready-initial';
    avatar.dataset.readyAdded = '';
    avatar.setAttribute('aria-hidden', 'true');
    row.prepend(avatar);
  }
  if (avatar.matches('.seat-ready-initial')) {
    const initial = Array.from(seat.name.trim())[0] ?? '·';
    if (avatar.textContent !== initial) avatar.textContent = initial;
  }
  avatar.dataset.readyAvatar = '';
  setSeatReadiness(avatar, seat.state ?? seat.ready);
  for (const node of row.querySelectorAll(':scope > :is(span, div, small, b), .seat-caption > small, .room-seat-name > small')) {
    if (node.childElementCount === 0 && node !== name && node.matches(':not(.seat-ready-badge, .seat-ready-initial, [data-ready-added])')) {
      node.toggleAttribute('data-ready-legacy', legacyReady.test(node.textContent.trim()));
    }
  }
  const original = name.textContent.trim();
  const label = original.replace(/^👤\s*/, '').replace(legacySuffix, '');
  name.toggleAttribute('data-ready-legacy', original !== label);
  let cleanName = row.querySelector(':scope > .seat-ready-name');
  if (original === label) {
    cleanName?.remove();
  } else {
    if (!cleanName) {
      cleanName = row.ownerDocument.createElement(name.localName);
      cleanName.className = (name.className ? name.className + ' ' : '') + 'seat-ready-name';
      cleanName.dataset.readyAdded = '';
      name.after(cleanName);
    }
    if (cleanName.textContent !== label) cleanName.textContent = label;
  }
}

export function syncRoomReadiness(doc, game, seats) {
  const rows = new Set();
  const spec = layout[game];
  if (spec && seats?.length) {
    const [rowSelector, nameSelector] = spec;
    const groups = new Map();
    const byId = new Map(seats.map(seat => [seat.id, seat]));
    for (const row of doc.querySelectorAll(rowSelector)) {
      const name = row.querySelector(nameSelector);
      if (!name) continue;
      const id = row.dataset.playerId ?? row.dataset.roomSeat;
      if (id) {
        const seat = byId.get(id);
        if (seat) {
          decorateSeat(row, seat, name);
          rows.add(row);
        }
        continue;
      }
      const group = groups.get(row.parentElement) ?? [];
      group.push({row, name});
      groups.set(row.parentElement, group);
    }
    for (const group of groups.values()) {
      if (group.length !== seats.length) continue;
      const matches = group.every(({name}, i) => {
        const text = name.textContent.trim().replace(/^\d+\.\s*|^👤\s*/g, '');
        return text === seats[i].name || text.startsWith(seats[i].name + ' · ');
      });
      if (!matches) continue;
      group.forEach(({row, name}, i) => {
        decorateSeat(row, seats[i], name);
        rows.add(row);
      });
    }
  }
  for (const row of doc.querySelectorAll('[data-lobby-readiness-seat]')) {
    if (!rows.has(row)) clearSeat(row);
  }
}
