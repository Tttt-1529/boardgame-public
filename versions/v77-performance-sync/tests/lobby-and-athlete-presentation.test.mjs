import assert from 'node:assert/strict';
import {test} from 'node:test';
import {games,gameCategories} from '../public/lobby-catalog.mjs';
import {playbackRunners} from '../public/magical-athlete/presentation-v49/motion.mjs';
test('game library has distinct entries, covers and valid categories',()=>{
 assert.equal(games.length,16);
 assert.equal(new Set(games.map(g=>g.href)).size,16);
 assert.equal(new Set(games.map(g=>g.art)).size,16);
 assert(games.every(g=>gameCategories.some(c=>c.id===g.category)));
});
test('victims remain visible until their own swallow animation',()=>{
 const runners=[{id:'mouth'},{id:'banana',out:1},{id:'leaptoad',out:1}];
 const bites=[{id:'mouth',target:'banana'},{id:'mouth',target:'leaptoad'}];
 const ids=index=>playbackRunners(runners,[],false,bites,index,()=>false).map(r=>r.id);
 assert.deepEqual(ids(-1),['mouth','banana','leaptoad']);
 assert.deepEqual(ids(0),['mouth','banana','leaptoad']);
 assert.deepEqual(ids(1),['mouth','leaptoad']);
 assert.deepEqual(ids(2),['mouth']);
});
