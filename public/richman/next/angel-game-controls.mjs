// Local Angel table input. The DOM still owns Tab and the server owns moves.
// All callbacks read fresh state; no gamepad callback bypasses legal actions.
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Enter:'accept',' ':'accept',Escape:'cancel'};
const buttons={left:14,right:15,up:12,down:13,accept:0,cancel:1};
const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const isForm='input,select,textarea,option,form,[contenteditable]:not([contenteditable=false]),[role=combobox],[role=slider],[role=spinbutton]';
const available=el=>!!el&&el.isConnected!==false&&!el.disabled&&el.getAttribute?.('aria-disabled')!=='true'&&
 !el.closest?.('[inert],[hidden],[aria-hidden=true],:disabled')&&!!el.getClientRects?.().length;
function point(item){
 if(Number.isFinite(item?.point?.x)&&Number.isFinite(item?.point?.y))return item.point;
 const r=item?.el?.getBoundingClientRect?.();
 return r?{x:r.left+r.width/2,y:r.top+r.height/2}:null;
}
export function pickAngelSpatial(items,from,direction,origin){
 const vector=dirs[direction];if(!vector||!items.length)return null;
 const [sx,sy]=vector,p=point(from)??origin;
 const dots=items.filter(x=>x.id!==from?.id).map(x=>[x,point(x)]).filter(([,v])=>v);
 if(!dots.length)return null;
 const ranked=dots.map(([item,v],order)=>{
  const dx=v.x-(p?.x??0),dy=v.y-(p?.y??0),f=sx*dx+sy*dy,s=Math.abs(dx*sy-dy*sx);
  return {item,f,s,order,score:f>1?Math.hypot(dx,dy)*(1+s/f*1.6):Infinity};
 });
 if(!p||!from&&!ranked.some(r=>r.f>1)){
  // Entering in a direction chooses that outside edge, not DOM index 0.
  ranked.sort((a,b)=>b.f-a.f||a.s-b.s||a.order-b.order);
 }else ranked.sort((a,b)=>a.score-b.score||a.order-b.order);
 return ranked[0]&&(!from||Number.isFinite(ranked[0].score))?ranked[0].item:null;
}
export function createAngelGameControls({
 root,read,guardNative=()=>false,routeItems=()=>[],navItems=()=>[],activate=item=>{item.el.click();return true;}
}={}){
 if(!root||typeof read!=='function')throw new TypeError('Angel controls require root and a state reader');
 const doc=root.ownerDocument;
 let disposed=false,scopeKey,chosen,prior,submitted=false,retainedScope='',
  padIndex=null,padSignature='',lastButtons={},nativePress=null,heldDirection,repeatAt=0,lastPoll;
 function clearChoice(restore=false){
  const selected=chosen;chosen=null;
  if(restore&&available(prior)&&root.contains(prior))prior.focus({preventScroll:true});
  else if(restore&&selected!==null&&doc.activeElement&&root.contains(doc.activeElement))doc.activeElement.blur?.();
  prior=null;
 }
 function outsideControl(el){
  return !!el&&el!==doc.body&&el!==doc.documentElement&&(!root.contains(el)||!!el.closest?.(isForm));
 }
 function blocked(el){
  return doc.hidden||outsideControl(el)||[...(doc.querySelectorAll?.('dialog[open],[aria-modal=true]')??[])].some(available);
 }
 function current(el){
  const state=read()??{},route=state.routeKey!=null&&state.routeKey!=='',
   key=(route?'r:'+state.routeKey:'n:'+(state.navKey??''))+'|'+(state.enabled&&!state.blocked?'open':'closed');
  if(key!==scopeKey){
   clearChoice();submitted=false;heldDirection=null;scopeKey=key;
  }
  if(!state.enabled||state.blocked||blocked(el??doc.activeElement)){
   clearChoice();heldDirection=null;return null;
  }
  const factory=route?routeItems:navItems,seen=new Set(),list=[];
  for(const x of factory(state)??[]){
   if(x?.id==null||seen.has(x.id)||!available(x.el)||!root.contains(x.el))continue;
   list.push(x);seen.add(x.id);
  }
  return {state,key,route,list};
 }
 function select(item,s){
  if(!item)return false;
  if(chosen==null&&doc.activeElement!==item.el)prior=doc.activeElement;
  item.el.focus({preventScroll:true});
  if(doc.activeElement!==item.el)return false;
  chosen=item.id;retainedScope=s.key;return true;
 }
 function command(kind,s,target){
  if(!s)return false;
  const focused=s.list.find(x=>x.el===(target??doc.activeElement));
  const saved=retainedScope===s.key?s.list.find(x=>x.id===chosen):null;
  if(kind==='cancel'){
   if(!s.route||chosen==null)return false;
   clearChoice(true);return true;
  }
  if(kind in dirs){
   const from=focused??saved;
   const next=pickAngelSpatial(s.list,from,kind,s.route?s.state.routeOrigin:null);
   // A direction while already at an edge intentionally keeps that choice.
   return select(next??from,s);
  }
  if(kind!=='accept')return false;
  if(s.route){
   if(submitted)return true;
   // First confirm enters the fork, never takes the default route.
   if(!saved)return select(focused??s.list[0],s);
   // If focus deliberately moved to plain Tab-selected route, adopt it
   // instead of executing the previous route or letting native Submit fire.
   if(focused!==saved)return !!focused&&select(focused,s);
  }else if(!focused)return false;
  const item=focused??saved;
  if(!item)return false;
  const same=current(); // reject render replacement, turn advancement, modal or async lock
  if(same?.key!==s.key||!same.list.some(x=>x.id===item.id&&x.el===item.el))return true;
  if(s.route)submitted=true; // never submit twice for one route (input edge OR key repeat)
  let ok;
  try{ok=activate(item,s.route?'route':'navigation',same.state);}catch(err){submitted=false;throw err;}
  if(s.route&&ok===false)submitted=false;
  return true;
 }
 function keydown(event){
  if(disposed||event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||event.isComposing)return false;
  const kind=keys[event.key];if(!kind)return false;
  const s=current(event.target);
  const guard=kind==='accept'&&guardNative(event.target);
  if(guard&&(event.repeat||!s)){
   event.preventDefault?.();event.stopPropagation?.();return true;
  }
  if(kind==='accept'&&event.key===' '&&!event.repeat){
   nativePress=guard?{input:event.target,scope:s?.key}:null;
  }
  if(!s)return false;
  // Mutating Enter actions go through the same fresh-state check as A.
  // Plain links and forms and an ordinary Space press stay browser-native.
  if(kind==='accept'&&!s.route&&(!guard||event.key!=='Enter'))return false;
  const target=event.target===doc.body?null:event.target;
  let handled;
  if(event.repeat){
   // Repeat must not arm/commit/cancel; suppress native activation on routes.
   handled=kind==='accept'&&s.route;
   if(kind in dirs&&!(s.route&&chosen==null))handled=command(kind,s,target);
  }else handled=command(kind,s,target);
  // No unrelated Enter/Space can accidentally fire during a live route:
  // only participate if the route's options are actually rendered.
  if(kind==='accept'&&s.route&&s.list.length)handled=true;
  if(handled){event.preventDefault?.();event.stopPropagation?.();}
  return !!handled;
 }
 function keyup(event){
  if(event.key!==' '||!nativePress)return false;
  const from=nativePress;nativePress=null;
  if(current(event.target)?.key===from.scope&&event.target===from.input)return false;
  event.preventDefault?.();event.stopPropagation?.();return true;
 }
 function poll(pads,time=globalThis.performance?.now?.()??Date.now()){
  if(disposed)return false;
  const standard=Array.from(pads??[]).filter(p=>p?.connected!==false&&p?.mapping==='standard');
  const pad=standard.find(p=>p.index===padIndex)??standard[0];
  if(!pad){padIndex=null;padSignature='';heldDirection=null;lastButtons={};lastPoll=undefined;return false;}
  const signature=pad.index+':'+pad.id,pressed=Object.fromEntries(Object.entries(buttons).map(([k,i])=>[k,!!pad.buttons?.[i]?.pressed]));
  const oldScope=scopeKey,s=current();
  const suspended=lastPoll===undefined||time-lastPoll>1000||padSignature!==signature||oldScope!==scopeKey;
  const edge=k=>pressed[k]&&!lastButtons[k];
  padIndex=pad.index;padSignature=signature;lastPoll=time;
  let handled=false;
  if(s&&!suspended){
   // Cancel wins. Simultaneous direction and A moves focus only, never
   // commits the previous option while the user is selecting a new one.
   if(edge('cancel'))handled=command('cancel',s);
   else{
    const fresh=Object.keys(dirs).find(edge);
    if(!fresh&&edge('accept'))handled=command('accept',s);
    if(fresh){heldDirection=fresh;repeatAt=time+320;handled=command(fresh,s);}
    else if(!handled&&heldDirection&&pressed[heldDirection]&&time>=repeatAt){
     repeatAt=time+125;handled=command(heldDirection,s);
    }
   }
  }else heldDirection=null;
  if(heldDirection&&!pressed[heldDirection])heldDirection=null;
  lastButtons=pressed;return handled;
 }
 return {keydown,keyup,poll,dispose(){disposed=true;clearChoice();heldDirection=null;lastButtons={};}};
}
