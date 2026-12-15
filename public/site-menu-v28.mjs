import {gameCategories,games,gameAtPath} from './lobby-catalog.mjs';
import {installRoomEntranceTheme} from './room-entry-theme.mjs';
const prefsKey='board-lobby-preferences-v1';
export function lobbyPreferences(){
 try{const p=JSON.parse(localStorage.getItem(prefsKey)||'{}');return {density:p.density==='compact'?'compact':'comfortable'};}catch{return {density:'comfortable'};}
}
function savePreferences(value){
 localStorage.setItem(prefsKey,JSON.stringify(value));
 document.documentElement.dataset.boardDensity=value.density;
 window.dispatchEvent(new Event('board:preferences'));
}
const element=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
function link(label,href,cls){const a=element('a',cls,label);a.href=href;return a;}
function button(label,handler,cls){const b=element('button',cls,label);b.type='button';b.onclick=handler;return b;}
const playerName=()=>{try{return localStorage.getItem('board-player-name')?.trim()||'';}catch{return '';}};
let menu,dialog,profile;
function closePanels(){for(const d of menu?.querySelectorAll('details[open]')??[])d.open=false;}
function makeDialog(title){
 if(!dialog){dialog=element('dialog','site-settings-dialog');document.body.append(dialog);}
 dialog.replaceChildren();
 const header=element('header','site-settings-header');const heading=element('h2','',title);
 heading.id='site-settings-title';dialog.setAttribute('aria-labelledby',heading.id);
 header.append(heading,button('×',()=>dialog.close(),'site-settings-close'));
 header.lastChild.setAttribute('aria-label','关闭');
 dialog.append(header);
 if(!dialog.open)dialog.showModal();
 return dialog;
}
function openProfile(kind='profile'){
 closePanels();
 const legacy=document.querySelector('.games-nav .nav-profile');
 if(legacy){
  document.documentElement.dataset.siteProfileSection=kind;
  legacy.click();return;
 }
 const box=makeDialog('更改用户名'),form=element('form','site-settings-form');
 const label=element('label','','用户名'),input=element('input');input.maxLength=24;input.required=true;input.value=playerName();input.autocomplete='nickname';label.append(input);
 const msg=element('p','site-settings-note','新加入的房间将使用此用户名。'),save=element('button','site-primary','保存用户名');save.type='submit';
 form.append(label,msg,save);box.append(form);input.focus();input.select();
 form.onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(!name)return;try{localStorage.setItem('board-player-name',name);window.dispatchEvent(new Event('board:profile-changed'));refreshName();box.close();}catch{msg.textContent='无法保存用户名，请重试。';}};
}
function optionGroup(form,title,key,list,selected){
 const field=element('fieldset','site-setting-options');field.append(element('legend','',title));
 for(const [value,label] of list){const option=element('label','site-choice'),radio=element('input');radio.type='radio';radio.name=key;radio.value=value;radio.checked=value===selected;option.append(radio,element('span','',label));field.append(option);}form.append(field);
}
function openSettings(){
 closePanels();const box=makeDialog('游戏设置'),form=element('form','site-settings-form');const prefs=lobbyPreferences();
 optionGroup(form,'大厅卡片','density',[['comfortable','标准'],['compact','紧凑']],prefs.density);
 const note=element('p','site-settings-note','游戏动画默认完整播放。'),submit=element('button','site-primary','保存设置');submit.type='submit';
 form.append(note,submit);box.append(form);
 form.onsubmit=e=>{e.preventDefault();const values=new FormData(form);try{savePreferences({density:String(values.get('density')),entry:'choose'});box.close();}catch{note.textContent='无法保存设置，请重试。';}};
}
function refreshName(){
 if(!profile)return;const name=playerName();profile.querySelector('.site-player-avatar').textContent=Array.from(name)[0]||'游';profile.querySelector('.site-player-name').textContent=name||'玩家';
 if(location.pathname==='/'&&!name)menu.hidden=true;
 else menu.hidden=false;
}
function createCategoryPanel(){
 const details=element('details','site-menu-details'),summary=element('summary','','游戏分类');details.append(summary);
 const panel=element('div','site-category-panel');
 for(const category of gameCategories){
  const group=element('section','site-category-group');
  group.append(element('h3','',category.name));
  for(const game of games.filter(g=>g.category===category.id)){
   const a=link(game.name,game.href,'site-game-link');
   if(gameAtPath(location.pathname)?.id===game.id)a.setAttribute('aria-current','page');
   group.append(a);
  }panel.append(group);
 }
 details.append(panel);return details;
}
function groupRoomSwitch(){
 for(const panel of document.querySelectorAll('.room-hub-games:not([data-site-grouped])')){
  panel.dataset.siteGrouped='true';
  const choices=[...panel.querySelectorAll(':scope > span')];
  const buckets=new Map(gameCategories.map(category=>[category.id,[]]));
  const other=[];
  for(const wrap of choices){
   const label=wrap.querySelector('button')?.textContent?.trim()??'';
   const game=games.find(g=>label.startsWith(g.name))??(label.startsWith('快餐连锁')?games.find(g=>g.id==='food-chain'):null);
   if(game)buckets.get(game.category).push(wrap);else other.push(wrap);
  }
  const list=element('div','site-room-switch-grid');
  function section(title,items){if(!items.length)return;const group=element('section','site-room-switch-section');group.append(element('h3','',title),...items);list.append(group);}
  for(const category of gameCategories)section(category.name,buckets.get(category.id));
  section('其他桌游',other);panel.append(list);
 }
}
export function installSiteMenu(){
 if(window.top!==window)return;
 if(!document.body){document.addEventListener('DOMContentLoaded',installSiteMenu,{once:true});return;}
 installRoomEntranceTheme();
 if(menu?.isConnected||document.querySelector(".site-menu"))return;
 document.documentElement.dataset.siteMenu='active';
 document.documentElement.dataset.boardDensity=lobbyPreferences().density;
 menu=element('nav','site-menu');menu.setAttribute('aria-label','桌游大全菜单');
 const brand=link('', '/', 'site-brand');const mark=element('span','site-brand-mark','◇');const brandText=element('span','','桌游大全');brand.append(mark,brandText);
 const controls=element('div','site-menu-main');
 controls.append(link('游戏大厅','/','site-nav-home'),createCategoryPanel());
 const account=element('details','site-menu-details site-account');
 profile=element('summary','site-account-trigger');profile.append(element('span','site-player-avatar'),element('span','site-player-name'));
 const accountPanel=element('div','site-account-panel');accountPanel.append(button('更改用户名',()=>openProfile('profile')),button('游戏设置',openSettings));
 account.append(profile,accountPanel);
 menu.append(brand,controls,account);document.body.prepend(menu);
 if(!document.querySelector('link[data-site-interface]')){const css=element('link');css.rel='stylesheet';css.href='/site-interface-v28.css';css.dataset.siteInterface='true';document.head.append(css);}
 refreshName();groupRoomSwitch();
 const switchObserver=new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(n=>n instanceof Element&&(n.matches('.room-hub-games')||n.querySelector('.room-hub-games')))))groupRoomSwitch();});
 switchObserver.observe(document.body,{childList:true,subtree:true});
 for(const event of ['board:profile-changed','storage','focus'])window.addEventListener(event,refreshName);
 let last=playerName();setInterval(()=>{const current=playerName();if(current!==last){last=current;refreshName();}},700);
 menu.addEventListener('toggle',e=>{const active=e.target;if(active instanceof HTMLDetailsElement&&active.open)for(const d of menu.querySelectorAll('details[open]'))if(d!==active)d.open=false;},true);
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))closePanels();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanels();});
 document.addEventListener('click',e=>{const target=e.target?.closest('[data-open-site-settings]');if(target){e.preventDefault();openSettings();}});
}
if(typeof document!=='undefined')installSiteMenu();
