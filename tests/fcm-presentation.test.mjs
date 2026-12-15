import test from 'node:test';
import assert from 'node:assert/strict';
import {restaurantOptions} from '../engine/board.mjs';
import {handleRoomRequest} from '../server/rooms.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';
import {MemoryRoomStore} from '../server/storage.mjs';

test('FCM presentation follows live actions for current seats and hides reserve choices', async () => {
  const store = new MemoryRoomStore();
  async function send(path, token, body) {
    const request = new Request('http://test/api/rooms' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(token && {Authorization: 'Bearer ' + token}),
        ...(body && {'Content-Type': 'application/json'}),
      },
      ...(body && {body: JSON.stringify({requestId: crypto.randomUUID(), ...body})}),
    });
    const response = await withRoomMembership(request, store, 'rooms', (s, r) => handleRoomRequest(r, s));
    return {status: response.status, view: await response.json()};
  }

  const {view: host} = await send('', null, {name: 'Host'});
  const path = '/' + host.code;
  const {view: guest} = await send(path + '/join', null, {name: 'Guest'});
  const feed = after => path + '/presentation?after=' + after;
  assert.equal((await send(feed(0), null)).status, 403);
  assert.equal((await send(feed(0), host.token)).status, 409);
  const {view: ready} = await send(path + '/ready', guest.token, {version: guest.version, ready: true});
  const {view: started} = await send(path + '/start', host.token, {version: ready.version});
  const cursor = started.replay.recordedActions;
  const tokens = new Map([[host.myId, host.token], [guest.myId, guest.token]]);
  let version = started.version;

  for (let n = 0; n < 2; n++) {
    const {game} = await store.read(host.code);
    const id = game.setupQueue[0];
    const spot = restaurantOptions(game, game.players.find(p => p.id === id), true)[0];
    const placed = await send(path + '/action', tokens.get(id), {version, action: {type: 'placeRestaurant', ...spot}});
    assert.equal(placed.status, 200);
    version = placed.view.version;
  }
  const reserved = await send(path + '/action', guest.token, {version, action: {type: 'reserve', value: 300}});
  assert.equal(reserved.status, 200);
  const fetched = await send(feed(cursor), host.token);
  assert.equal(fetched.status, 200);
  const {events} = fetched.view;
  assert.deepEqual(events.map(e => e.seq), [cursor + 1, cursor + 2, cursor + 3]);
  assert.deepEqual(events.map(e => e.action.type), ['placeRestaurant', 'placeRestaurant', 'reserve']);
  assert.deepEqual(events.at(-1).action, {type: 'reserve'});
  assert(!events.at(-1).changes.some(c => c.path.includes('reserve')));
  assert(events.every(e => !Object.hasOwn(e, 'checkpoint') && !Object.hasOwn(e, 'summary')));
  assert.equal((await send(feed(-1), host.token)).status, 400);
  assert.equal((await send(feed(999), host.token)).view.reset, true);
  const left = await send(path + '/leave', guest.token, {version: reserved.view.version});
  assert.equal(left.status, 200);
  assert.equal((await send(feed(cursor), guest.token)).status, 403);
});
