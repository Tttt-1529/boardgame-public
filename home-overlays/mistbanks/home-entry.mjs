const pane=document.querySelector('#loading-gate'),retry=pane.querySelector('button'),notice=pane.querySelector('[role=status]'),meter=pane.querySelector('progress');
const id=document.documentElement.dataset.homeAddon||'mistbanks';
if(!['mistbanks','lantern-relay'].includes(id))throw Error('未知大厅游戏');
const assets=['cover.svg','mark.svg','style.css','app.mjs','engine.mjs','home-seat.mjs','home-seat.css'].map(file=>'/'+id+'/'+file);
let loading=false,retryNo=0;
function decode(blob){
 const img=new Image(),url=URL.createObjectURL(blob);
 img.src=url;
 return img.decode().finally(()=>URL.revokeObjectURL(url));
}
async function enter(){
 if(loading)return; loading=true;retry.hidden=true;meter.value=0;notice.textContent=id==='mistbanks'?'正在铺开渡口与棋盘……':'正在点亮港口的灯塔……';
 try{
  const profile=await fetch('/api/player/status',{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(profile.status===401){location.assign('/player-login.html?next='+encodeURIComponent(location.pathname+location.search));return;}
  if(!profile.ok)throw Error();
  const {name}=await profile.json();
  if(typeof name!=='string'||!name)throw Error();
  const results=await Promise.allSettled(assets.map(async asset=>{
   const res=await fetch(asset,{cache:retryNo?'reload':'default',signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error();
   if(asset.endsWith('.svg'))await decode(await res.blob()); else await res.arrayBuffer();
   meter.value++;
  }));
  if(results.some(x=>x.status==='rejected'))throw Error();
  const requested=(new URLSearchParams(location.search).get('room')??'').toUpperCase();
  if(/^[A-Z2-9]{6}$/.test(requested)){
   const session=await fetch('/api/player/session',{cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!session.ok)throw Error();
   const {seats}=await session.json();
   window.mistbanksHomeSeat=seats.find(seat=>seat.game===id&&seat.code===requested);
  }
  window.mistbanksHomeProfile=name;
  await import('/'+id+'/app.mjs'+(retryNo?'?retry='+retryNo:''));
  pane.hidden=true;
 }catch{notice.textContent='主题资源未就绪，暂不开放房间。';retry.hidden=false;}
 finally{loading=false;}
}
retry.addEventListener('click',()=>{retryNo++;void enter();});
void enter();
