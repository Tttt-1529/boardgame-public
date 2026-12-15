import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';

const [base, output, dependencyDirectory] = process.argv.slice(2);
if (!base || !output) {
  throw Error('用法 node build-kittens-reaction.mjs <发布前的拆弹猫资源目录> <输出目录> [依赖目录]');
}

const root = import.meta.dirname;
const source = join(root, 'public/exploding-kittens');
const target = 'web/tabletop-v391/static/exploding-kittens';
const runtime = 'runtime/kittens-compact.mjs';
const names = await readdir(resolve(base));
const changed = new Set(['app.mjs', 'engine.mjs', 'physical-table.mjs', 'presentation-v24.css', 'ui.mjs']);
const cacheKey = 'cat-reaction-v36';
const files = [runtime];
const dependencies = resolve(dependencyDirectory ?? join(root, 'node_modules'));
const {build} = createRequire(join(dirname(dependencies), 'package.json'))('esbuild');

assert.match(await readFile(join(base, 'table.html'), 'utf8'), /app\.mjs\?v=cat-motion-v34/);
await mkdir(join(output, target), {recursive: true});
await build({
  absWorkingDir: root,
  entryPoints: ['public/exploding-kittens/engine.mjs'],
  outfile: resolve(output, runtime),
  bundle: true,
  platform: 'node',
  format: 'esm',
});

for (const name of names) {
  if (!name.endsWith('.mjs') && name !== 'table.html' && !changed.has(name)) continue;
  const previous = await readFile(join(base, name), 'utf8');
  let next = previous;
  if (changed.has(name)) {
    next = (await readFile(join(source, name), 'utf8')).replace(/\r\n/g, '\n');
    if (name.endsWith('.mjs')) {
      const imports = new Map([...previous.matchAll(/['"]((?:\.\.?\/|\/)[^?'"]+\.mjs)(\?v=[^'"]+)?['"]/g)]
        .map(([, spec, query]) => [spec, query ?? '']));
      next = next.replace(/(['"])(\.\.?\/[^?'"]+\.mjs)\1/g, (_, quote, spec) => {
        if (spec === '../room-readiness.mjs') spec = '/room-readiness.mjs';
        assert(imports.has(spec), '找不到原发布中的模块路径 ' + spec);
        return quote + spec + imports.get(spec) + quote;
      });
    }
  }
  next = next.replace(/(\.\/[\w-]+\.mjs|(?:app\.mjs|presentation-v24\.css))\?v=cat-motion-v34/g, (match, spec, offset) => {
    return next[offset - 1] === '.' ? match : spec + '?v=' + cacheKey;
  });
  if (next === previous) continue;
  const file = target + '/' + name;
  await writeFile(join(output, file), next);
  files.push(file);
}

files.sort((a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')));
await writeFile(join(output, 'release-files.json'), JSON.stringify(files, null, 2) + '\n');
