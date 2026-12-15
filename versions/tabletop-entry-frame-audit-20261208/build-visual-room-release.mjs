import fs from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const source=import.meta.dirname;
const [prior,output,dependencies]=process.argv.slice(2);
if(!prior||!output||!dependencies)throw new Error('需要只读基线、独立输出目录和依赖目录');
const candidate=resolve(output),runtime=join(candidate,'runtime'),web=join(candidate,'web');
const baseline=resolve(prior);
const childOf=(a,b)=>a===b||a.startsWith(b+sep);
if(childOf(candidate,baseline)||childOf(baseline,candidate)||childOf(candidate,source))throw new Error('输出必须与基线和源码隔离');
const rig='magical-athlete/presentation-v79',rigSource='magical-athlete/presentation-v49';
const pick=(part,path)=>join(source,part,path);
execFileSync(process.execPath,[join(source,'build-social-words.mjs'),prior,candidate,dependencies],{stdio:'inherit'});
await fs.cp(pick('public',rigSource),join(web,rig),{recursive:true});
const {build}=createRequire(join(dependencies,'esbuild/package.json'))('./lib/main.js');
await build({
 absWorkingDir:source,entryPoints:['public/'+rigSource+'/rig-v63/actor-rig.mjs'],outfile:join(web,rig,'rig-v63.bundle.mjs'),bundle:true,format:'esm',minify:true,
 plugins:[{name:'one three runtime',setup(api){api.onResolve({filter:/three[.]module[.]min[.]js$/},()=>({path:'/sports/vendor/three.module.min.js',external:true}));}}],
});
for(const part of ['magical-athlete','sports']){
 const entry=join(web,part,'index.html'),html=await fs.readFile(entry,'utf8');
 const splash='<link rel="preload" as="image" href="/magical-athlete/presentation-v79/loading-course.webp" fetchpriority="high">';
 await fs.writeFile(entry,html.replaceAll('presentation-v78','presentation-v79').replaceAll('?v=78','?v=79').replace('</head>',splash+'</head>'));
}
for(const path of ['room-audience-ui.mjs','room-hub-client.mjs','room-watch.html','room-watch.mjs','room-audience.css','room-waiting.css','table-chat-theme.mjs','table-chat.css']){
 await fs.copyFile(pick('public',path),join(web,path));
}
const hub=await fs.readFile(pick('server','room-hub.mjs'),'utf8');
await fs.writeFile(join(runtime,'room-hub.mjs'),hub.replaceAll('../public/','./'));
const audience=await fs.readFile(pick('server','room-audience.mjs'),'utf8');
await fs.writeFile(join(runtime,'room-audience.mjs'),audience.replaceAll('../social/','./social/'));
for(const directory of ['exploding-kittens','tabletop-v391/static/exploding-kittens']){
 await fs.mkdir(join(web,directory),{recursive:true});
 for(const path of ['table-extras.mjs','tableplay.css']){
  await fs.copyFile(pick('public','exploding-kittens/'+path),join(web,directory,path));
 }
}
await fs.mkdir(join(runtime,'magical-athlete'),{recursive:true});
await fs.copyFile(pick('public',rigSource+'/race-timing.mjs'),join(runtime,'magical-athlete/race-timing.mjs'));
console.log('候选构建完成');
