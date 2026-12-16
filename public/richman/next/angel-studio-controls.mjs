import {pickAngelSpatial} from './angel-game-controls.mjs';

const keys={accept:0,back:1,up:12,down:13,left:14,right:15};
const dirs=['up','down','left','right'];
const valid=(root,el)=>el?.isConnected&&root.contains(el)&&!el.disabled&&
 !el.closest?.('[inert],[hidden],[aria-hidden=true]')&&!!el.getClientRects?.().length;
export function createAngelStudioControls(root,{active=()=>true,back=()=>{},play=()=>{},read=()=>root.querySelectorAll('button,input[type=range]')}={}){
 const doc=root.ownerDocument;
 let past={},signature='',neutral=false,at=null,repeat=null;
 function clear(){past={};signature='';neutral=false;at=null;repeat=null;}
 function command(key){
  if(doc.hidden||!active())return false;
  if(key==='back'){back();return true;}
  const e=doc.activeElement,items=[...read()].filter(x=>valid(root,x)).map((el,i)=>({el,id:i}));
  const current=items.find(x=>x.el===e);
  if(key==='accept'){
   if(!current){items[0]?.el.focus({preventScroll:true});return !!items.length;}
   if(e.matches('input[type=range]')){play();return true;}
   if(e.matches('button')){e.click();return true;}
   return false;
  }
  if(!dirs.includes(key))return false;
  if(current&&e.matches('input[type=range]')&&(key==='left'||key==='right')){
   const min=Number(e.min)||0,max=Number(e.max)||100;
   e.value=String(Math.max(min,Math.min(max,Number(e.value)+(key==='left'?-1:1)*Math.max(1,Math.round((max-min)*.05)))));
   e.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));return true;
  }
  const next=pickAngelSpatial(items,current??null,key,null);
  if(!next)return false;
  next.el.focus({preventScroll:true});next.el.scrollIntoView({block:'nearest',inline:'nearest'});
  return true;
 }
 function poll(pads,time=globalThis.performance?.now?.()??Date.now()){
  if(!active()||doc.hidden){clear();return false;}
  const all=Array.from(pads??[]).filter(x=>x?.mapping==='standard'&&x.connected!==false);
  const pad=all.find(p=>p.index+':'+p.id===signature)??all[0];
  if(!pad){clear();return false;}
  const stamp=pad.index+':'+pad.id;
  if(stamp!==signature||at===null||time-at>1000){clear();signature=stamp;}
  at=time;
  const pressed=Object.fromEntries(Object.entries(keys).map(([k,i])=>[k,!!pad.buttons?.[i]?.pressed]));
  if(!neutral){neutral=Object.values(pressed).every(x=>!x);past=pressed;return false;}
  const edge=k=>pressed[k]&&!past[k];
  let fire=null;
  if(edge('back'))fire='back';
  else if(edge('accept'))fire='accept';
  else{
   const fresh=dirs.find(edge),held=dirs.find(k=>pressed[k]);
   if(fresh){fire=fresh;repeat={key:fresh,at:time+420};}
   else if(held&&repeat?.key===held&&time>=repeat.at){fire=held;repeat.at=time+125;}
   else if(!held)repeat=null;
  }
  past=pressed;
  return fire?command(fire):false;
 }
 return {poll,clear};
}
