import {probeWebGL2,startupGate} from './startup-gate.mjs';
const $=id=>document.getElementById(id),born=performance.now(),app=$('app'),initial=app.innerHTML;
const sleep=n=>new Promise(r=>setTimeout(r,n));
function style(again){
 return new Promise((resolve,reject)=>{
  const el=document.createElement('link');el.rel='stylesheet';el.href=new URL('./city.css'+(again?'?retry=1':''),import.meta.url);
  el.onload=()=>resolve(el);el.onerror=()=>{el.remove();reject(new Error('界面样式未加载'));};document.head.append(el);
 });
}
const core=[
 {name:'界面与棋盘样式',load:style},
 {name:'地图与卡片数据',load:i=>import('./catalog.mjs'+(i?'?retry='+i:''))},
 {name:'大厅与游戏控制器',load:i=>import('./client.mjs'+(i?'?retry='+i:''))},
];
let modelImports,probed=false;
const model={load:async(i,report)=>{
 if(!probed&&!probeWebGL2())throw Object.assign(new Error('当前浏览器无法启用 WebGL 2。请检查硬件加速，或换用支持 WebGL 2 的浏览器。'),{hardware:true});
 probed=true;
 // Preserve already verified models on a partial file failure. A new import
 // URL is needed only if the module itself failed.
 modelImports??=Promise.all([import('./model-pack.mjs'+(i?'?retry='+i:'')),import('./board3d.mjs'+(i?'?retry='+i:''))]).catch(e=>{modelImports=null;throw e;});
 const [pack,view]=await modelImports;
 // Wait for both loads to settle so a retry never reuses an unfinished failed request.
 const loads=await Promise.allSettled([
  pack.loadModels((a,b)=>report(a===b?'基础模型已核对，正在检查角色动作…':'基础模型 · '+a+' / '+b+' 件'),{reload:!!i}),
  pack.loadAngelModels({strict:true,reload:!!i,timeout:17000}),
 ]);
 const error=loads.find(x=>x.status==='rejected');
 if(error)throw error.reason;
 const [assets,angel]=loads.map(x=>x.value);
 return {assets:{...assets,angel},make:view.createBoard3D};
}};
let launching=false,finished=false,issue='';
const stateName={idle:'排队',loading:'读取中',retry:'正在重试',done:'已就绪',error:'未就绪'};
const text=(node,s)=>{if(node&&node.textContent!==s)node.textContent=s;};
function view(){
 const list=$('load-packs');if(!list)return;list.replaceChildren();
 for(const pack of core){
  const el=document.createElement('li'),name=document.createElement('span'),mark=document.createElement('small');
  name.textContent=pack.name;el.append(name,mark);list.append(el);pack.el=el;pack.mark=mark;
 }
 // A page reload also retries any failed transitive ES module. The current
 // URL and stored room seat remain untouched.
 $('load-retry').onclick=()=>{if(!launching&&!finished)location.reload();};
}
const status=()=>startupGate(core.map(p=>p.state),model.state,{launching,finished,issue});
function draw(){
 if(finished||!$('load-packs'))return;
 const {done,coreReady,broken,retry,ready}=status(),progress=$('load-progress');
 progress.value=done;progress.max=core.length+1;app.dataset.boot3d=model.state??'idle';
 app.dataset.boot3dAttempts=model.attempt??0;
 text($('load-tally'),done+' / '+progress.max);
 for(const p of core){p.el.dataset.state=p.state??'idle';text(p.mark,stateName[p.state]??stateName.idle);p.el.title=p.error??'';}
 $('load-retry').hidden=!retry;
 const again=[...core,model].some(p=>p.state==='retry');
 text($('load-stage'),launching?'正在打开游戏大厅':broken||issue?'3D 尚未就绪':again?'正在重新读取资源':ready?'3D 已就绪':'正在准备 3D 牌桌');
 text($('load-status'),issue?'未能打开大厅：'+issue:launching?'资源已通过检查。即将进入建房或恢复原席位。':broken?'尚不能进入游戏。资源恢复后可重新加载，原席位不会被清除。':again?'首次读取未完成，正在自动重试一次…':coreReady?'模型和动作均通过检查后才可进入大厅。':'正在读取游戏所需资源。');
 $('load-model').dataset.state=model.state??'idle';
 text($('load-3d'),model.state==='done'?'基础与天使岛 3D 模型、动作均已就绪':model.state==='error'?model.error:model.note??'等待基础资源…');
}
function launch(){
 if(!status().auto)return;
 launching=true;draw();
 void(async()=>{
  try{
   await sleep(Math.max(65,420-(performance.now()-born)));
   await core[2].value.mount(app,model.value);
   finished=true;
  }catch(e){
   launching=false;issue=e?.message||'初始化失败';
   if(!$('load-packs')){app.removeAttribute('data-state');app.innerHTML=initial;view();}
   draw();
  }
 })();
}
function request(pack){
 if(finished||launching||pack.state==='loading'||pack.state==='done')return;
 const version=pack.attempt??0;pack.attempt=version+1;pack.state='loading';pack.error='';
 pack.note=pack===model?'正在读取完整 3D 模型和动作…':'';draw();
 void(async()=>{
  let timer;
  try{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('读取超时')),pack===model?26000:14000);});
   const value=await Promise.race([pack.load(version,report=>{
    if(pack.state==='loading'&&pack.attempt===version+1){pack.note=report;draw();}
   }),timeout]);
   pack.value=value;pack.state='done';
  }catch(e){
   pack.error=e?.message||'读取失败';
   if(version===0&&!e?.hardware){pack.state='retry';draw();await sleep(720);request(pack);return;}
   pack.state='error';
  }finally{clearTimeout(timer);}
  draw();
  const s=status();
  if(s.coreReady&&!model.state)request(model);
  else if(s.auto)launch();
 })();
}
view();core.forEach(request);draw();
