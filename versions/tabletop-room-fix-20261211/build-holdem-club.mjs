import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';

const [baseShell, output, dependencyDirectory] = process.argv.slice(2);
if (!baseShell || !output) {
  throw Error('用法 node build-holdem-club.mjs <共用入口备份> <输出 web 目录> [依赖目录]');
}

const source = import.meta.dirname;
const dependencies = resolve(dependencyDirectory ?? join(source, 'node_modules'));
const {build} = createRequire(join(dirname(dependencies), 'package.json'))('esbuild');
const assetPath = '/tabletop-v391/holdem-club-v35';
const shell = join(resolve(output), 'tabletop-v391/tabletop-v391/index.html');
const original = await readFile(resolve(baseShell), 'utf8');
const entry = original.match(/<script type="module" crossorigin src="(\/tabletop-v391\/assets\/[^"]+\.js)"><\/script>/);
const style = original.match(/<link rel="stylesheet" crossorigin href="(\/tabletop-v391\/assets\/[^"]+\.css)">/);
assert(entry && style && !original.includes('id="tabletop-styles"'), '需要独立德州扑克入口接入前的可用共用入口');

await build({
  absWorkingDir: source,
  entryPoints: {'holdem-club': 'tabletop-v391/main.tsx'},
  outdir: join(resolve(output), assetPath.slice(1)),
  nodePaths: [dependencies],
  conditions: ['style'],
  bundle: true,
  jsx: 'automatic',
  format: 'esm',
  minify: true,
  define: {'process.env.NODE_ENV': '"production"'},
  alias: {'@': source, 'next/navigation': join(source, 'private-client/navigation.tsx')},
  loader: {'.svg': 'file', '.png': 'file', '.webp': 'file'},
  external: ['/social-art/*', '/power-grid-art/*', '/holdem-art/*', '/assets/*'],
  logLevel: 'info',
});

const html = original.replace(entry[0], '')
  .replace(style[0], style[0].replace('<link ', '<link id="tabletop-styles" '))
  .replace('</head>', `<script type="module">
 const holdem = /^\\/holdem\\/?$/.test(location.pathname);
 if (holdem) document.getElementById('tabletop-styles').href = '${assetPath}/holdem-club.css';
 await import(holdem ? '${assetPath}/holdem-club.js' : '${entry[1]}');
 </script></head>`);
await mkdir(dirname(shell), {recursive: true});
await writeFile(shell, html);
