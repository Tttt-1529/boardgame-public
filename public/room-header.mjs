import {athleteWordmarks} from './room-entry-theme.mjs';
import {lobbyReadiness, syncRoomReadiness} from './room-readiness.mjs';

export function roomHeaderModel(data){
 if(!data?.roomHub)return null;
 const membership=data.membership;
 const status=membership?.away?(membership.takeover==='computer'?'电脑托管中':'席位已保留'):'';
 return{...data.roomHub,version:data.version,status,statusKind:membership?.away?'away':'',readiness:lobbyReadiness(data)};
}

// In-game controls keep their existing handlers. Room exit uses the shared hall route.
export function createRoomHeader({onToggle,onChange,onLayout,onLeave,onSeatsChanged}){
 let bar=null,model=null,options={},signature='',queued=0;const observers=new Map();
 function documents(){const docs=[document];for(const f of document.querySelectorAll('iframe'))try{if(f.contentDocument?.body)docs.push(f.contentDocument);}catch{}return docs;}
 function candidates(){return documents().flatMap(doc=>[...doc.querySelectorAll('.room-membership>button,.friend-bar button,.game-frame-toolbar button,.sitebar button,#rules,#new')]).filter(b=>!b.hidden&&!b.closest('.room-hub-toolbar'));}
 function native(key){const items=candidates(),match={leave:b=>b.id==='room-leave'||b.id==='leave'||b.textContent.trim()==='退出房间',resume:b=>b.id==='room-resume-seat'||b.textContent.trim()==='接回操作',rules:b=>b.id==='rules'||b.id==='rules-open'||b.textContent.trim()==='玩法',rematch:b=>b.id==='room-rematch',close:b=>b.id==='room-close',new:b=>b.id==='new'||b.textContent.trim()==='新局'};return items.find(match[key]);}
 function make(tag,text,cls){const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;}
 function button(text,click,cls){const el=make('button',text,cls);el.type='button';el.onclick=click;return el;}
 function proxy(key,label){const source=native(key);if(!source)return null;const el=button(label??source.textContent.trim(),()=>{const fresh=native(key);if(fresh&&!fresh.disabled)fresh.click();},'room-header-action');el.disabled=source.disabled;el.dataset.nativeAction=key;return el;}
 function schedule(){if(queued)return;queued=requestAnimationFrame(()=>{queued=0;draw();});}
 function watch(){
  const docs=documents();
  for(const [doc,observer] of observers)if(!docs.includes(doc)){
   observer.disconnect();observers.delete(doc);
  }
  for(const doc of docs)if(doc.body&&!observers.has(doc)){
   const observer=new MutationObserver(records=>{
    const changedSeats=records.some(record=>record.type==='childList'&&(
     record.target.closest?.('.waiting-seats')||
     [...record.addedNodes].some(node=>node.matches?.('.waiting-seats')||node.querySelector?.('.waiting-seats'))
    )||record.type==='attributes'&&record.target.matches?.('.waiting-seat'));
    // A rebuilt grid must receive positions in the same paint, not at the
    // next toolbar animation frame.
    if(changedSeats)onSeatsChanged?.(doc);
    if(records.some(r=>!bar?.contains(r.target)&&r.target!==bar))schedule();
   });
   observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','data-waiting-seat','data-self']});
   observers.set(doc,observer);
  }
 }
 function syncOffline(doc,seats){
  if(doc!==document&&seats?.some(seat=>seat.offline)&&!doc.head.querySelector('[data-room-offline-style]')){
   const link=doc.createElement('link');link.rel='stylesheet';link.href='/room-hub.css';link.dataset.roomOfflineStyle='';doc.head.append(link);
  }
  const marked=new Set();
  for(const seat of seats??[])if(seat.offline){
   const id=CSS.escape(String(seat.id));
   const rows=doc.querySelectorAll(`[data-player-id="${id}"],[data-room-seat="${id}"],[data-waiting-seat="${id}"],[data-player-card="${id}"],[data-player="${id}"],[data-seat-id="${id}"],[data-seat="${id}"].opponent,[data-seat="${id}"].guild-panel,[data-anchor="seat-${id}"]`);
   for(const row of rows){
    let anchor=row.querySelector('.waiting-avatar,.score-avatar,.seat-face,.seat-avatar,.physical-cat-avatar,.player-avatar,.seat-number,.table-seat-order,.presence-seat-bank,[data-ready-avatar]')??row;
    if(anchor instanceof doc.defaultView.HTMLImageElement)anchor=anchor.parentElement;
    marked.add(anchor);
    if(anchor.querySelector(':scope > .offline-seat-icon'))continue;
    const icon=doc.createElement('span');
    icon.className='offline-seat-icon';icon.setAttribute('role','img');icon.setAttribute('aria-label','掉线');icon.title='掉线';
    icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v4m8-4v4M7 8h10v3a5 5 0 0 1-5 5v4M7 11a5 5 0 0 0 1.4 3.5M4 4l16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    anchor.toggleAttribute('data-offline-static',doc.defaultView.getComputedStyle(anchor).position==='static');
    anchor.setAttribute('data-offline-avatar','');anchor.append(icon);
   }
  }
  for(const el of doc.querySelectorAll('[data-offline-avatar]'))if(!marked.has(el)){
   el.removeAttribute('data-offline-avatar');el.removeAttribute('data-offline-static');el.querySelector(':scope > .offline-seat-icon')?.remove();
  }
 }
 function draw(){if(!model||window.top!==window)return;watch();document.documentElement.classList.add('room-hub-unified');for(const doc of documents()){if(doc!==document)doc.documentElement.classList.add('room-hub-unified-embedded');syncRoomReadiness(doc,model.game,model.readiness);syncOffline(doc,model.seats);}
  onLayout?.();
  const connection=documents().flatMap(d=>[...d.querySelectorAll('#connection-status')]).map(el=>el.textContent.trim()).find(t=>t&&!t.includes('提交中'));
  const actions=['resume','rules','rematch','close','new'].map(k=>{const el=native(k);return[k,!!el,!!el?.disabled];}),next=JSON.stringify({model:{...model,version:undefined},...options,actions,connection});
  if(bar?.isConnected&&signature===next)return;signature=next;
  if(!bar?.isConnected){bar=make('section',null,'room-hub-toolbar');bar.setAttribute('aria-label','游戏与房间');const mount=document.querySelector('nav')??document.querySelector('.sitebar')??document.querySelector('header');if(mount)mount.after(bar);else document.body.prepend(bar);}bar.replaceChildren();
  const game=make('div',null,'room-header-game');if(document.querySelector('.sitebar')){const home=make('a','←','room-header-home');home.href='/';home.setAttribute('aria-label','返回大厅');game.append(home);}
  const name=button(model.name,onToggle,'room-header-name');
  if(model.game==='magical-athlete')name.innerHTML=model.readiness?athleteWordmarks.lobby:athleteWordmarks.table;
  const change=button('更换游戏',onToggle,'room-header-change');for(const b of[name,change]){b.disabled=!model.canSwitch||options.sending;b.title=model.canSwitch?'': '本局结束后可以换游戏';b.setAttribute('aria-expanded',String(!!options.menu));b.setAttribute('aria-controls','room-header-games');}if(model.previewOnly){name.title='本机源码预览';name.removeAttribute('aria-controls');}game.append(name);if(!model.previewOnly)game.append(change);bar.append(game);
  const number=make('span','房间 '+model.number+(model.count?' · '+model.count+'/'+model.capacity:''),'room-header-number');bar.append(number);
  if(connection||model.status){const status=make('span',connection||model.status,'room-header-status');status.dataset.state=connection?'offline':model.statusKind;status.setAttribute('role','status');bar.append(status);}
  const controls=make('div',null,'room-header-actions'),copy=button('复制邀请',async()=>{try{await navigator.clipboard.writeText(location.origin+'/?room='+model.number);copy.textContent='已复制';}catch{copy.textContent=model.number;}},'room-header-action');controls.append(copy);
  for(const key of['rules','resume','rematch']){const b=proxy(key);if(b)controls.append(b);}const leave=button('退出房间',onLeave,'room-header-action room-header-leave');leave.disabled=!!(options.sending||options.leaving);controls.append(leave);
  const extras=['new','close'].map(k=>proxy(k)).filter(Boolean);if(extras.length){const more=make('details',null,'room-header-more');more.append(make('summary','更多'));const group=make('div');group.append(...extras);more.append(group);controls.append(more);}bar.append(controls);
  if(options.menu&&model.canSwitch){const panel=make('div',null,'room-hub-games');panel.id='room-header-games';panel.setAttribute('role','group');panel.setAttribute('aria-label','选择下一款游戏');if(!model.host)panel.append(make('p','由房主更换游戏','room-header-note'));for(const g of model.options){const wrap=make('span');wrap.title=g.reason||(!model.host?'由房主更换游戏':g.hint)||g.name;const b=button(g.name,()=>onChange(g.id));b.disabled=!model.host||g.disabled||options.sending||g.id===model.game;b.setAttribute('aria-label',g.name+(g.reason?'：'+g.reason:''));if(g.id===model.game)b.setAttribute('aria-current','true');if(g.hint)b.append(make('small',g.hint));wrap.append(b);panel.append(wrap);}bar.append(panel);}
 }
 document.addEventListener('load',schedule,true);document.addEventListener('click',e=>{if(options.menu&&bar&&!e.composedPath().includes(bar))onToggle();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&options.menu){onToggle();bar?.querySelector('.room-header-name')?.focus();}});
 return{update(value,settings){model=value;options=settings;draw();return bar;},clear(){model=null;signature='';bar?.remove();bar=null;document.documentElement.classList.remove('room-hub-unified');for(const doc of documents()){if(doc!==document)doc.documentElement.classList.remove('room-hub-unified-embedded');syncRoomReadiness(doc,null,null);syncOffline(doc,null);}for(const observer of observers.values())observer.disconnect();observers.clear();},error(text){if(!bar)return;const el=make('span',text,'room-hub-error');el.setAttribute('role','alert');bar.append(el);}};
}
