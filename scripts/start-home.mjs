import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const [rawPort = '3080', rawBuild = join(root,'dist-home')] = process.argv.slice(2);
const port = Number(rawPort);
assert(/^\d+$/.test(rawPort) && port <= 65535, '端口应为 0–65535');
const build = resolve(rawBuild);
const { startPrivateServer } = await import(pathToFileURL(join(build,'runtime/server.mjs')));
const instance = await startPrivateServer({
  host:'127.0.0.1', port, publicOrigin:'', workers:1,
  webDir:join(build,'web'), dataDir:join(build,'local-data'),
});
console.log('桌游大全 v79 http://127.0.0.1:'+instance.address.port+'/');
async function close() {
  process.removeListener('SIGINT', close);
  process.removeListener('SIGTERM', close);
  await instance.close();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
