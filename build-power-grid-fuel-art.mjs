import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';

const [baselineArg,candidateArg]=process.argv.slice(2);
assert(baselineArg&&candidateArg&&resolve(baselineArg)!==resolve(candidateArg),'需要基线和独立候选的 web 目录');
const baseline=resolve(baselineArg),candidate=resolve(candidateArg),root=import.meta.dirname;
const read=path=>readFile(path,'utf8');
async function emit(file,bytes){
 const target=join(candidate,file);
 await mkdir(dirname(target),{recursive:true});
 await writeFile(target,bytes);
}
const artDir='power-grid-studio/resources-v1';
const resourceAssets=['coal','oil','garbage','uranium'].map(fuel=>artDir+'/'+fuel+'.webp');
for(const asset of resourceAssets){
 await emit(asset,await readFile(join(root,'public',asset)));
}
const script='platform-v77/power-grid.js';
const css='platform-v77/power-grid.css';
const bundle=await read(join(baseline,script));
const matches=[...bundle.matchAll(/var (\w+)=\{coal:(\w+),oil:(\w+),garbage:\w+,uranium:\w+,green:(\w+)\};(?=function \w+\(\{type:\w+,empty:)/g)];
assert.equal(matches.length,1,'未找到资源图标组件');
const [segment,icons,coal,oil,green]=matches[0];
const start=matches[0].index;
const before=bundle.slice(0,start);
const render=before.match(/([A-Za-z_$][\w$]*)\.jsx\)\("path",\{d:"m8 8 3 5-4 7/);
assert(render,'未找到资源图标渲染入口');
const jsx='(0,'+render[1]+'.jsx)';
const helper='var pgResourceArt=(fuel)=>()=>'+jsx+'("svg",{className:"pg-resource-art",viewBox:"0 0 64 64","aria-hidden":"true",children:'+jsx+'("image",{"data-pg-fuel-art":fuel,href:"/'+artDir+'/"+fuel+".webp",width:64,height:64})});';
const map='var '+icons+'={coal:pgResourceArt("coal"),oil:pgResourceArt("oil"),garbage:pgResourceArt("garbage"),uranium:pgResourceArt("uranium"),green:'+green+'};';
const after=bundle.slice(start+segment.length);
const oldHybrid=jsx+'('+coal+',{}),'+jsx+'("span",{children:"/"}),'+jsx+'('+oil+',{})';
const newHybrid=jsx+'('+icons+'.coal,{}),'+jsx+'("span",{children:"/"}),'+jsx+'('+icons+'.oil,{})';
assert.equal(after.split(oldHybrid).length,2,'未找到煤油混合图标');
await emit(script,before+helper+map+after.replace(oldHybrid,newHybrid));
await emit(css,await read(join(baseline,css))+'\n'+await read(join(root,'app/power-grid/resource-art.css')));
const manifestPath='table-art-manifest.mjs';
const manifest=await read(join(baseline,manifestPath));
const powerArt=/export const powerArt=(\[[^\r\n]+\]);/;
const match=manifest.match(powerArt);
assert(match,'找不到电力公司素材预加载列表');
const images=Array.from(new Set([...resourceAssets.map(asset=>'/'+asset),...JSON.parse(match[1])]));
await emit(manifestPath,manifest.replace(powerArt,'export const powerArt='+JSON.stringify(images)+';'));
