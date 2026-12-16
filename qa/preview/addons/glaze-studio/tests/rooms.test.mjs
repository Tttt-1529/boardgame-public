import { test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { verifyRoom } from '../../../../room-contract/verify.mjs';
import { createServer } from '../server.mjs';

for (const variant of ['color', 'gray']) {
  for (const capacity of [2, 3, 4]) {
    test(variant + ' / ' + capacity + ' seats: complete HTTP match and rematch', async t => {
      const dir = await mkdtemp(join(tmpdir(), 'glaze-source-test-'));
      let server;
      async function listen() {
        server = await createServer({ stateDir: dir });
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        return 'http://127.0.0.1:' + server.address().port;
      }

      async function stop() {
        if (server?.listening) await new Promise(resolve => server.close(resolve));
      }
      t.after(async () => {
        await stop();
        await rm(dir, { recursive: true, force: true });
      });
      const result = await verifyRoom({
        origin: await listen(), route: '/api/glaze-studio/rooms', capacity, settings: { variant },
        finished: view => view.game.phase === 'finished',
        select: views => {
          const seat = views.findIndex(v => v.legal.length > 0);
          // Prefer a legal scoring row over sending everything to the floor.
          const legal = views[seat].legal;
          const action = legal.find(a => a.kind === 'wall' || a.row !== null) ?? legal[0];
          return { seat, action };
        },
        restart: async () => { await stop(); return listen(); }
      });
      t.diagnostic(JSON.stringify(result));
    });
  }
}
