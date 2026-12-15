import{gameEmblem,awardTheme}from'./award-themes.mjs';
import{winnerIdentities}from'./award-identity.mjs';
export const AWARD_TARGETS={'food-chain':'.fcm-living-map','power-grid':'.pg-map-scroll,.pg-board,.pg-map','holdem':'.th-club .th-round-strip,.th-table,.presence-table','splendor':'.market-layout,.game-layout,#app','exploding-kittens':'.cat-physical-scene,.cat-table,.table-felt,#app','richman':'.board-shell','island-trade':'.it-map-panel','sichuan-mahjong':'.mj-table-stage,.sm-table,.sm-center,.sm-board','guild-workshop':'.eu-board','valley-rail':'.eu-map,.eu-board','card-chaos':'.table-board,.board,#app',werewolf:'.social-table-layout,.social-table-stage,.social-stage,.table-stage',avalon:'.social-table-layout,.social-table-stage,.social-stage,.table-stage','cheese-thief':'.social-table-layout,.social-table-stage,.social-stage,.table-stage',werewords:'.social-table-layout,.social-table-stage,.social-stage,.table-stage'};
const teams={good:'好人阵营',evil:'狼人阵营',thief:'大盗阵营',mice:'小鼠阵营',mouse:'小鼠阵营',trickster:'捣蛋鼠',third:'第三方阵营',lovers:'情侣阵营'};
export function awardResult(kind,g){
 if(!g||g.phase!=='finished')return null;const players=g.players??[],byId=id=>players.find(p=>p.id===id),known=ids=>[...new Set(ids??[])].filter(id=>byId(id));let ids=known(g.winners??(typeof g.winner==='string'&&byId(g.winner)?[g.winner]:[])),label='',detail='';
 if(kind==='richman')ids=known(g.result?.winners);
 if(kind==='holdem'){ids=players.filter(p=>p.stack>0).length===1?players.filter(p=>p.stack>0).map(p=>p.id):[];detail='牌桌最终结果';}
 if(['island-trade','guild-workshop','valley-rail'].includes(kind)&&g.ranking?.length)ids=known([g.ranking[0].id]);
 if(kind==='sichuan-mahjong'){const best=Math.max(...players.map(p=>p.score));ids=players.filter(p=>p.score===best).map(p=>p.id);detail='本局最终积分';if(!players.some(p=>p.won)){ids=[];label='本局流局';detail='本局无人胡牌';}}
 if(['werewolf','avalon','cheese-thief','werewords'].includes(kind)){label=teams[g.winner]??(g.winner==='draw'?'平局':'');if(kind==='avalon')label=g.winner==='good'?'亚瑟阵营':g.winner==='evil'?'莫德雷德阵营':label;}
 if(kind==='splendor'&&g.finishReason!=='target'){ids=[];label='本局流局';detail='未产生正式胜者';}
 if(kind==='card-chaos'&&g.finishReason!=='goal'&&!ids.length){label='本局结束';detail='未产生正式胜者';}
 const names=ids.map(id=>String(byId(id).name??'玩家'));return{kind,ids,names,title:label?label+(ids.length?'获胜':''):names.length?names.join('、')+(names.length>1?'共同获胜':'获得胜利'):'本局结束',detail,team:!!label&&!!ids.length,members:winnerIdentities(kind,g,ids)};
}
const records=new Map(), dismissed=new Map();
const style=`
.game-awards{box-sizing:border-box;display:flex;align-items:center;gap:12px;position:relative;z-index:2;width:min(calc(100% - 24px),760px);margin:12px auto;padding:10px 16px;border:1px solid color-mix(in srgb,var(--award-ink) 36%,transparent);border-radius:14px;background:color-mix(in srgb,var(--award-bg) 93%,transparent);color:var(--award-ink);font-family:system-ui,'Microsoft YaHei',sans-serif;animation:award-enter .42s ease-out both}
.game-awards-emblem{width:32px;height:32px;flex:none}.game-awards-emblem svg{width:100%;height:100%}
.game-awards-content{min-width:0;flex:1}
.game-awards .game-awards-dismiss{flex:none;align-self:start;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:8px;background:transparent;color:inherit;font:600 23px/1 system-ui;cursor:pointer}
.game-awards .game-awards-dismiss:hover,.game-awards .game-awards-dismiss:focus-visible{background:#ffffff22}
body .room-replay-center{position:static!important;transform:none!important;inset:auto!important;min-width:0!important;width:auto!important;max-width:100%!important;margin:10px auto!important;padding:4px 0!important;z-index:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:none!important;display:flex;align-items:center;justify-content:center;gap:10px}
body .room-replay-center>small{color:inherit}
.game-awards-title{margin:0;font-size:clamp(15px,2.3vw,20px);line-height:1.24;color:inherit;overflow-wrap:anywhere}
.game-awards-meta{margin:3px 0 0;line-height:1.35;font-size:12px;color:inherit;opacity:.82;overflow-wrap:anywhere}
@keyframes award-enter{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
`;
function ensureStyle(){
 if(document.getElementById('game-awards-style'))return;
 const node=document.createElement('style');node.id='game-awards-style';node.textContent=style;document.head.append(node);
}
function text(tag,value,cls){const e=document.createElement(tag);e.className=cls;if(value)e.textContent=value;return e;}
export function clearAwards(kind){records.get(kind)?.node.remove();records.delete(kind);}
/** @param {{kind?:string,game?:any,key?:any,ready?:boolean,target?:any}} options */
export function presentAwards({kind,game,key='',ready=true,target}={}){
 if(typeof document==='undefined')return;
 const result=ready?awardResult(kind,game):null;
 if(!result){if(game&&game.phase!=='finished')dismissed.delete(kind);clearAwards(kind);return;}
 const requested=target??(AWARD_TARGETS[kind]??'main').split(',').map(s=>document.querySelector(s.trim())).find(Boolean);
 if(!requested?.parentElement)return;
 ensureStyle();
 const match=game.createdAt??game.startedAt??null;
 const signature=JSON.stringify([key,match,result.title,result.ids]);
 const storageKey='boardgame.award-dismissed.'+kind;
 let saved=false;
 if(match!==null)try{saved=sessionStorage.getItem(storageKey)===signature;}catch{}
 if(saved||dismissed.get(kind)===signature)return;
 const old=records.get(kind);
 if(old?.signature===signature&&old.node.isConnected)return;
 clearAwards(kind);
 const host=text('section','','game-awards'),theme=awardTheme(kind,game.winner);
 host.dataset.awards=kind;host.setAttribute('role','status');
 for(const prop of ['bg','ink'])host.style.setProperty('--award-'+prop,theme[prop]);
 const emblem=text('span','','game-awards-emblem');emblem.innerHTML=gameEmblem(kind,theme.ink);emblem.setAttribute('aria-hidden','true');
 const content=text('div','','game-awards-content');
 content.append(text('h2',result.title,'game-awards-title'));
 const detail=result.team?result.names.join(' · '):result.detail;
 if(detail)content.append(text('p',detail,'game-awards-meta'));
 const close=text('button','×','game-awards-dismiss');
 close.type='button';close.setAttribute('aria-label','关闭颁奖');
 close.onclick=()=>{
  dismissed.set(kind,signature);
  if(match!==null)try{sessionStorage.setItem(storageKey,signature);}catch{}
  clearAwards(kind);
  document.querySelector('.room-replay-center button:not(:disabled),.cat-table-replay button:not(:disabled)')?.focus({preventScroll:true});
 };
 host.append(emblem,content,close);
 requested.before(host);records.set(kind,{signature,node:host});
}
