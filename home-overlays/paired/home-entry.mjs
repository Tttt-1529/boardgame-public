// Resolve the actual signed-in v79 profile before exposing the addon's existing resource gate.
const id=document.documentElement.dataset.homeAddon;
if(!['loomshift-weavers','kitecrest-banners'].includes(id))throw Error('未知大厅游戏');
const stage=document.querySelector('#stage');
function goLogin(){location.assign('/player-login.html?next='+encodeURIComponent(location.pathname+location.search));}
async function init(){
 try{
  const profile=await fetch('/api/player/status',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(profile.status===401){goLogin();return;}
  if(!profile.ok)throw Error();
  const {name}=await profile.json();
  if(typeof name!=='string'||!name)throw Error();
  const code=(new URLSearchParams(location.search).get('room')??'').toUpperCase();
  let current=null;
  if(/^[A-Z2-9]{6}$/.test(code)){
   const response=await fetch('/api/player/session',{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(response.status===401){goLogin();return;}
   if(!response.ok)throw Error();
   const data=await response.json();
   current=data.seats.find(s=>s.game===id&&s.code===code);
  }
  window.v79HomeAddon={name,current};
  await import('/'+id+'/app.mjs');
 }catch{
  const p=document.createElement('p'),retry=document.createElement('button');
  p.textContent='暂时无法打开游戏。等待恢复后再重试，原房间和座位不受影响。';
  retry.textContent='重试进入';retry.type='button';
  retry.addEventListener('click',()=>{retry.disabled=true;void init();});
  stage.replaceChildren(p,retry);
 }
}
void init();
