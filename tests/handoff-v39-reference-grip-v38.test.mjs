import {fileURLToPath} from 'node:url';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),require=createRequire(import.meta.url);
function compile(entry){const r=buildSync({entryPoints:[fileURLToPath(new URL('../'+entry,import.meta.url))],bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic',logLevel:'silent'}),module={exports:{}};new Function('require','module','exports',r.outputFiles[0].text)(require,module,module.exports);return module.exports;}
const {TableHand}=compile('app/holdem/dealer-art.tsx'),{REFERENCE_GRIP}=compile('app/holdem/reference-grip.tsx');
const render=props=>renderToStaticMarkup(React.createElement(TableHand,props));

test('握筹码使用照片轮廓：侧开C形、上食指/下拇指/后手背，不再正面捏圈',()=>{
 const html=render({});assert.match(html,/data-reference-pose="dorsal-side-c"/);assert.match(html,/class="reference-dorsum"/);assert.match(html,/data-finger="index"/);assert.match(html,/data-finger="thumb"/);assert.match(html,/data-other-fingers="occluded"/);assert.doesNotMatch(html,/paw-beans|palm-pad/);
 assert.deepEqual(REFERENCE_GRIP,{anchor:{x:90,y:91.6},sourceCenter:{x:300,y:800},angle:55,scale:.115});
});
test('照片手型仍按背层/筹码/指尖前层绘制，两层严格共用变换和空虎口',()=>{
 const back=render({layer:'back'}),front=render({layer:'front'});assert.match(back,/reference-dorsum/);assert.doesNotMatch(back,/class="pinch-index"|class="pinch-thumb"/);assert.doesNotMatch(front,/class="reference-dorsum"/);assert.match(front,/class="pinch-index"/);assert.match(front,/class="pinch-thumb"/);
 const transform='translate(90 91.6) rotate(55) scale(.115) translate(-300 -800)';assert.ok(back.includes(transform));assert.ok(front.includes(transform));assert.match(back,/data-handedness="right"/);assert.match(front,/data-handedness="right"/);
});
test('握筹码与洗牌/敲桌/夹牌使用各自的专用图形，仍保留推杆',()=>{
 for(const props of[{shuffle:true},{knock:true},{fold:true}]){const html=render(props);assert.doesNotMatch(html,/data-reference-pose/);assert.match(html,/data-view-angle="80"/);}
 assert.match(read('app/holdem/dealer-art.tsx'),/if\(!knock&&!fold&&!shuffle\)return <ReferenceGripHand/);assert.match(read('app/holdem/dealer-art.tsx'),/export function DealerPaddle/);
});
test('放大验收使用实际手型与筹码组件，不另画一套展示图，不调用房间API',()=>{
 const inspector=read('private-server/grip-inspector.tsx');assert.match(inspector,/import \{TableHand\}/);assert.match(inspector,/import \{HeldChips,Card\}/);assert.match(inspector,/<TableHand layer="back"/);assert.match(inspector,/<TableHand layer="front"/);assert.match(inspector,/<HeldChips amount=\{amount\}/);assert.doesNotMatch(inspector,/fetch\(|localStorage|api\/|setInterval/);
});
test('虎口与筹码柱共用中心：1–6枚可见筹码与所有座位旋转均不会错位',()=>{
 assert.ok(Math.abs((REFERENCE_GRIP.anchor.x-10)/160-.5)<1e-12);assert.ok(Math.abs((REFERENCE_GRIP.anchor.y-8)/220-.38)<1e-12);
 const {HeldChips}=compile('app/holdem/table-art.tsx');
 for(const amount of[5,10,15,20,25,30,110,199]){const html=renderToStaticMarkup(React.createElement(HeldChips,{amount}));assert.match(html,/data-grip-stack-anchor="center"/);const bottoms=[...html.matchAll(/bottom:([\d.]+)px/g)].map(m=>Number(m[1])),offset=Number(html.match(/translateY\(([\d.]+)px\)/)[1]);const center=-15+offset+((30-Math.max(...bottoms)-24)+(30-Math.min(...bottoms)))/2;assert.ok(Math.abs(center)<1e-10,amount+' center='+center);}
});
