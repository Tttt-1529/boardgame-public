import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';

const [baseline, output] = process.argv.slice(2);
assert(baseline && output, 'Usage: node build-adaptive-layout.mjs <v73 root> <output>');
const relativeOutput = relative(resolve(baseline), resolve(output));
assert(isAbsolute(relativeOutput) || relativeOutput === '..' ||
  /^\.\.[\\/]/.test(relativeOutput), 'Use an output directory outside the live site');

const source = import.meta.dirname;
const files = {
  'web/tabletop-responsive.css': 'public/tabletop-responsive.css',
  'web/magical-athlete/presentation-v79/board-scene.mjs': 'public/magical-athlete/presentation-v49/board-scene.mjs',
  'web/magical-athlete/presentation-v79/game.mjs': 'public/magical-athlete/presentation-v49/game.mjs',
};
const entry = 'web/sports/index.html';
const oldModule = 'presentation-v79/game.mjs?v=82';
const newModule = 'presentation-v79/game.mjs?v=83';
const hostedEntry = await readFile(join(baseline, entry), 'utf8');
assert.equal(hostedEntry.split(oldModule).length, 2, 'The deployed athlete entry changed');

const resources = new Map();
for (const [destination, asset] of Object.entries(files)) {
  const body = await readFile(join(source, asset), 'utf8');
  const normalized = body.replaceAll('\r\n', '\n');
  // Match the line endings of the verified hosted module.
  const contents = destination.endsWith('/game.mjs')
    ? normalized.replaceAll('\n', '\r\n')
    : normalized;
  resources.set(destination, contents);
}
resources.set(entry, hostedEntry.replace(oldModule, newModule));
for (const [path, contents] of resources) {
  await mkdir(dirname(join(output, path)), {recursive:true});
  await writeFile(join(output, path), contents);
}
await writeFile(join(output, 'files.json'), JSON.stringify([...resources.keys()], null, 2) + '\n');
