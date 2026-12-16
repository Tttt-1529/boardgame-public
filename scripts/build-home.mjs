import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { cp, mkdir, mkdtemp, rename, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { baseline: { type:'string' }, out: { type:'string' } } });
const root = resolve(import.meta.dirname, '..');
const buildDirectory = join(root, '.home-build');
const source = join(root, 'versions/v79-seat-refresh-20261214');
const artifactURL = 'https://github.com/Tttt-1529/boardgame-public/releases/download/home-performance-v78-build/boardgame-v78-build.zip';
const artifactSHA = 'f313aa15308c4b4be05c648d690e7db4d664133104d757507b2c8286fb0dfe64';
const destination = resolve(values.out ?? join(root, 'dist-home'));

assert(Number(process.versions.node.split('.')[0]) >= 24, '本机版构建需要 Node.js 24 或更新版本');
try {
  await stat(destination);
  throw Error('输出目录已存在，请使用 --out 指定新目录');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await mkdir(buildDirectory, {recursive:true});
const workspace = await mkdtemp(join(buildDirectory, 'v79-'));
const archive = values.baseline ? resolve(values.baseline) : join(workspace, 'boardgame-v78-build.zip');
if (!values.baseline) {
  console.log('从 GitHub Releases 下载 v78 基线');
  const response = await fetch(artifactURL, {signal:AbortSignal.timeout(600000)});
  assert(response.ok && response.body, '基线下载失败，HTTP '+response.status);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(archive, {flags:'wx'}));
}
const hash = createHash('sha256');
for await (const chunk of createReadStream(archive)) hash.update(chunk);
assert.equal(hash.digest('hex'), artifactSHA, 'v78 压缩包摘要不符');

function run(command, args) {
  const child = spawnSync(command, args, {cwd:workspace, stdio:'inherit', windowsHide:true});
  if (child.error) throw child.error;
  assert.equal(child.status, 0, command+' 执行失败');
}
if (process.platform === 'win32') run('tar.exe', ['-xf', archive]);
else run('unzip', ['-q', archive]);
run(process.execPath, [join(workspace,'assemble-v79.mjs'), source]);
// Create the parent, then reserve the destination so a parallel build cannot replace it.
await mkdir(resolve(destination, '..'), {recursive:true});
await mkdir(destination);
for (const folder of ['web','runtime']) {
  const from = join(workspace,'v79',folder), to = join(destination,folder);
  try { await rename(from, to); }
  catch (error) {
    if (error.code !== 'EXDEV') throw error;
    await cp(from, to, {recursive:true, errorOnExist:true, force:false});
  }
}
console.log('本机版 v79 已构建到 '+destination);
