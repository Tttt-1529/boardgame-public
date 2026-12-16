const finite=Number.isFinite;
const q=(v,p)=>v[Math.max(0,Math.ceil(v.length*p)-1)];
const fmt=x=>+x.toFixed(1);
// Browser render-loop intervals, not a GPU timer. No networking, no game
// writes, no personal data, and no background sampling before an opt-in.
export function createAngelFrameAudit({warm=650,length=6500,minFrames=22}={}){
 let run=null,current={state:'idle'};
 function begin(t){
  if(!finite(t))return current;
  run={start:t,first:null,last:null,key:null,samples:[],calls:[],tri:[]};
  return (current={state:'running'});
 }
 function abort(reason='已停止测量。'){
  if(!run)return current;
  run=null;return (current={state:'aborted',reason});
 }
 function sample(t,c){
  if(!run||!finite(t)||!c||!Array.isArray(c.buffer))return current;
  const {start}=run;
  const key=JSON.stringify([c.room,c.pitch,c.graphics,c.viewport,c.buffer]);
  if(c.moving)return abort('画面开始演出，本次不与静景比较。站定后再测。');
  if(!Number.isFinite(c.buffer[0])||!Number.isFinite(c.buffer[1])||c.buffer[0]<1||c.buffer[1]<1)return abort('仍在调整画面。本次未测量。');
  if(run.key===null)run.key=key;
  else if(run.key!==key)return abort('测量时更换了机位、窗口或画质。本次未记录。');
  if(t-start<warm)return current;
  if(run.first===null){run.first=t;run.last=t;return current;}
  const dt=t-run.last;
  if(dt>0){
   run.samples.push(dt);
   if(finite(c.calls))run.calls.push(c.calls);
   if(finite(c.tris))run.tri.push(c.tris);
   run.last=t;
  }
  if(t-run.first<length&&run.samples.length<1500)return current;
  const {samples:s,calls,tri}=run;run=null;
  if(s.length<minFrames)return (current={state:'aborted',reason:'有效帧太少，无法给出稳定读数。可切到性能档重试。'});
  const sorted=[...s].sort((a,b)=>a-b),total=s.reduce((a,b)=>a+b,0);
  return (current={state:'done',result:{frames:s.length,durationMs:Math.round(total),hz:fmt(1000*s.length/total),p50:fmt(q(sorted,.5)),p95:fmt(q(sorted,.95)),worst:fmt(sorted.at(-1)),
   buffer:[...c.buffer],viewport:[...c.viewport],pitch:c.pitch,quality:c.graphics,
   draws:calls.length?q([...calls].sort((a,b)=>a-b),.50):null,triangles:tri.length?q([...tri].sort((a,b)=>a-b),.50):null}});
 }
 return {begin,abort,sample,state:()=>current};
}
export function angelFrameAuditLabel(a,qualityName){
 if(a?.state==='running')return '正在测当前棋盘（约7秒）。请暂时不掷骰、不切机位或窗口。';
 if(a?.state==='aborted')return a.reason;
 if(a?.state!=='done')return '';
 const t=a.result;
 return [qualityName??t.quality,t.pitch+'°',t.buffer.join('×')+' 渲染像素','浏览器约 '+t.hz+' 帧/秒',
  '中位 '+t.p50+' ms', 'P95 '+t.p95+' ms',t.draws==null?null:'整帧约 '+t.draws+' 次绘制提交'].filter(Boolean).join(' · ');
}
