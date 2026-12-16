import{useGameAwards}from'../game-awards';
import {QuickRoomControls,useQuickRoom} from '../quick-room';
'use client';
import {useEffect,useState} from 'react';
import {SUITS,SUIT_NAMES} from '../../engine/mahjong/sichuan.mjs';
import {mahjongPresence} from '../../engine/mahjong/presence.mjs';
import {wallStacks} from '../../engine/mahjong/tile-art.mjs';
import {exchangeTriplet} from '../../engine/mahjong/table-presentation.mjs';
import {MahjongTile as Tile} from './tile-art';
import {MahjongMotion} from './table-motion';
import './tabletop.css';
import './choreography.css';
import './presence.css';
import './home-adapt.css';
type Any=any;
const positions=['bottom','right','top','left'],winds=['东','南','西','北'];
const phases:Record<string,string>={exchange:'换三张',dingque:'定缺',playing:'摸打',claim:'碰杠胡回应',finished:'本局结束'};
function Melds({player,final=player}:{player:Any;final?:Any}){return <div className="mj-melds" data-meld-owner={player.id}>{final.melds.map((m:Any,i:number)=><div key={i} className="mj-meld" data-meld-index={i} data-meld-next={i===final.melds.length-1?player.id:undefined} aria-label={i>=player.melds.length?undefined:m.type==='kong'?'杠':'碰'}>{Array.from({length:m.type==='kong'?4:3},(_,n)=><Tile key={n} value={m.tile} small className={i>=player.melds.length?'mj-ghost':''} back={m.type==='kong'&&m.from===player.id&&(n===0||n===3)}/>)}</div>)}</div>;}
function Avatar({player,position,clock,now,busy}:{player:Any;position:string;clock:Any;now:number;busy:boolean}){
 const active=clock?.id===player.id,seconds=active?Math.max(0,Math.ceil((clock.deadline-Math.max(now,clock.startedAt))/1000)):null;
 return <div className={'mj-seat mj-seat-'+position+(active&&!busy?' active':'')+(player.won?' won':'')}><div className="mj-avatar"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill={position==='bottom'?'#b4975f':'#416e65'}/><path d="M8 60Q9 36 30 36Q51 36 52 60" fill="#e8d6b0"/><ellipse cx="30" cy="25" rx="12" ry="14" fill="#f0cea8"/><path d="M17 27Q12 7 30 8Q48 8 43 28L37 19 23 18Z" fill="#31443e"/><path d="M24 28H27M34 28H37" stroke="#34483b" strokeWidth="2"/><path d="M27 35Q31 38 35 34" fill="none" stroke="#a16d4b" strokeWidth="1.5"/></svg>{active&&<b className={'mj-seat-countdown '+(!busy&&seconds!==null&&seconds<=5?'urgent':'')} role="timer" aria-label={player.name+'操作剩余'+seconds+'秒'}>{busy?'…':seconds}</b>}</div><div><b>{player.name}</b><span>{player.won?'已胡':player.missing?'缺'+(SUIT_NAMES as Any)[player.missing]:'待定缺'} · {player.score}分</span></div>{player.won&&<strong className="mj-hu-seal">胡</strong>}</div>;
}
export default function MahjongTabletop(){
 const roomControls=useQuickRoom('sichuan-mahjong'),{room,busy:submitting}=roomControls;
 const [selected,setSelected]=useState<number[]>([]),[error,setError]=useState(''),[wallTime,setWallTime]=useState(Date.now()),[focus,setFocus]=useState(false);
 const game=room?.game,myId=room?.myId,actor=game?.actor;
 const now=wallTime+(room?.clockOffset??0),visual=game?mahjongPresence(game,now):null;
 const mine=game?.players.findIndex((p:Any)=>p.id===myId)??0;
 const rotate=(players:Any[])=>[...players.slice(mine),...players.slice(0,mine)];
 const players=game?rotate(game.players):[];
 const shown=visual?rotate(visual.players):[];
 const me=shown[0],clock=game?.presentation?.clock,busy=submitting||room?.membership?.away||now<(game?.presentation?.until??0);
 const options=game?.options??[],available=new Set(options.filter((a:Any)=>a.type==='discard').map((a:Any)=>a.tile));
 useGameAwards('sichuan-mahjong',visual,room?.code,!busy);
 useEffect(()=>{const timer=setInterval(()=>setWallTime(Date.now()),100);return()=>clearInterval(timer);},[]);
 useEffect(()=>{setSelected([]);setError('');},[room?.code,game?.presentation?.serial]);
 function act(action:Any){
  if(busy||actor!==myId||room.membership?.away||clock&&now>=clock.deadline)return;
  void roomControls.write('action',{action});
 }
 function choose(index:number){
  if(busy||actor!==myId||room.membership?.away)return;
  if(game.phase==='exchange'){
   const triplet=exchangeTriplet(me.hand,index);
   if(triplet.length!==3)return setError('这个花色不足3张，请选另一门。');
   setSelected(triplet);setError('');
  }else if(selected[0]===index)act({type:'discard',tile:me.hand[index]});
  else setSelected([index]);
 }
 const walls=game?wallStacks(visual.wall.length):[],last=visual?.lastDiscard,seconds=clock?Math.max(0,Math.ceil((clock.deadline-Math.max(now,clock.startedAt))/1000)):0;
 const drawn=game?.phase==='playing'&&actor===myId&&visual.lastDraw?me.hand.lastIndexOf(visual.lastDraw):-1;
 const handOrder=me?me.hand.map((tile:string,index:number)=>({tile,index})).filter((x:Any)=>x.index!==drawn):[];
 if(drawn>=0)handOrder.push({tile:me.hand[drawn],index:drawn});
 const missingCount=!busy&&game?.phase==='playing'&&actor===myId&&me?.missing?me.hand.filter((t:string)=>t[0]===me.missing).length:0;
 const controls=<div className="mj-inside-controls" aria-label="桌内行动区"><div className="mj-control-status">{clock&&<b className={seconds<=5&&!busy?'urgent':''}>{busy?'…':(actor===myId?'你的':'对手')+'时间 '+seconds+'秒'}</b>}{missingCount>0&&<small className="mj-missing-hint" aria-live="polite">先打缺门：{(SUIT_NAMES as Any)[me.missing]} · {missingCount} 张</small>}</div><div className="mj-decision-buttons">
  {game?.phase==='exchange'&&actor===myId&&<><span>已选 {selected.length}/3 张</span><button className="mj-primary" disabled={busy||selected.length!==3} onClick={()=>act({type:'exchange',tiles:selected.map(i=>me.hand[i])})}>确认换三张</button></>}
  {game?.phase==='dingque'&&actor===myId&&SUITS.map((suit:string)=><button key={suit} disabled={busy} onClick={()=>act({type:'missing',suit})}>定缺{(SUIT_NAMES as Any)[suit]} <small>{me.hand.filter((t:string)=>t[0]===suit).length}张</small></button>)}
  {game?.phase==='claim'&&actor===myId&&options.map((o:Any)=><button key={o.type} disabled={busy} className={'mj-response response-'+o.type} onClick={()=>act({type:o.type})}>{({win:'胡',pong:'碰',kong:'杠',pass:'过'} as Any)[o.type]}</button>)}
  {game?.phase==='playing'&&actor===myId&&<>{options.filter((o:Any)=>o.type==='win'||o.type==='kong').map((o:Any)=><button key={o.type+(o.tile??'')} disabled={busy} className={'mj-response response-'+o.type} onClick={()=>act(o)}>{o.type==='win'?'胡':'杠'}</button>)}<button className="mj-primary" disabled={busy||selected.length!==1} onClick={()=>act({type:'discard',tile:me.hand[selected[0]]})}>打出{selected.length===1?' '+me.hand[selected[0]][1]+(SUIT_NAMES as Any)[me.hand[selected[0]][0]]:''}</button></>}
 </div></div>;
 return <main className={'mj-page '+(focus?'mj-focus':'')}><header className="mj-page-header"><div><h1>四川麻将 <small>血战到底</small></h1></div>{game&&<button onClick={()=>setFocus(!focus)}>{focus?'退出专注':'专注牌桌'}</button>}</header>
 <QuickRoomControls state={roomControls} guide={<details className="entry-guide"><summary>玩法</summary><p>换三张、定缺后摸打。每次限时 15 秒，桌上动画完成后开始计时。</p></details>}/>
 {game&&
 <><section className="mj-top-info"><span>四川血战 · {phases[game.phase]}</span><span>余牌 <b>{visual.wall.length}</b> 张</span><strong>{busy?'动作进行中':actor===myId?'轮到你':'等待 '+(game.players.find((p:Any)=>p.id===actor)?.name??'结算')}</strong></section><div className="mj-layout"><div className="mj-table-wrap"><section className="mj-table-stage mj-cinematic-stage" aria-label="四人围坐四川麻将牌桌"><div className="mj-wood-frame"><div className="mj-green-felt"/></div><div className="mj-table-watermark">雅 聚<br/><small>四川 · 血战到底</small></div>
 <div className="mj-compass"><span className="wind-top">西</span><span className="wind-right">南</span><span className="wind-bottom">东</span><span className="wind-left">北</span><b>{visual.wall.length}</b><small>余牌</small>{actor&&!busy&&<i className={'mj-turn-arrow arrow-'+positions[players.findIndex((p:Any)=>p.id===actor)]}/>}</div>
 {positions.map((position,i)=><div key={position} data-wall={position} className={'mj-wall mj-wall-'+position} aria-label={winds[i]+'侧牌墙'}>{walls[i].map((n:number,j:number)=><i key={j} className={n===1?'single':''}/>)}</div>)}
 {shown.map((p:Any,i:number)=><Avatar key={p.id} player={p} position={positions[i]} clock={clock} now={now} busy={busy}/>)}
 {shown.slice(1).map((p:Any,i:number)=><div key={p.id} data-hand-owner={p.id} className={'mj-opponent-rack rack-'+positions[i+1]} aria-label={p.name+'的'+p.hand.length+'张'+(p.won?'已胡手牌':'暗牌')}><div className="mj-opponent-tiles">{Array.from({length:Math.max(p.hand.length,game.presentation?.events?.[0]?.kind==='deal'?13:0)},(_,n)=><span className="mj-hand-slot" data-hand-index={n} key={n}>{n<p.hand.length?<Tile value={p.hand[n]} back={!p.won} small/>:<Tile back small className="mj-ghost"/>}</span>)}<span className={'mj-hand-slot '+(players[i+1].hand.length>p.hand.length&&game.presentation?.events?.some((e:Any)=>e.kind==='draw'&&e.actor===p.id)?'mj-reserved-draw':'mj-draw-anchor')} data-draw-owner={p.id}><Tile back small className="mj-ghost"/></span></div><Melds player={p} final={game.players.find((x:Any)=>x.id===p.id)}/></div>)}
 {shown.map((p:Any,i:number)=><div key={p.id} data-river-owner={p.id} className={'mj-river river-'+positions[i]} aria-label={p.name+'的弃牌堆'}><div>{p.discards.map((tile:string,n:number)=><span key={n+'-'+tile} data-river-index={n} className={last?.from===p.id&&n===p.discards.length-1&&!last.claimed?'mj-last-discard':''}><Tile value={tile} small/></span>)}<span data-river-next={p.id}><Tile small back className="mj-ghost"/></span></div></div>)}
 {game.players.map((p:Any)=>[p.id,visual.exchangePackets?.[p.id]??0]).map(([id,count]:any)=><div key={id} data-packet-owner={id} className={'mj-exchange-packet packet-'+positions[players.findIndex((p:Any)=>p.id===id)]}>{Array.from({length:count},(_,n)=><Tile key={n} back small/>)}</div>)}{controls}<div className="mj-own-rack" data-hand-owner={myId}><Melds player={me} final={players[0]}/><div className={'mj-own-hand '+(visual.maskOwnHand?'mj-masked-hand':busy&&game.presentation?.events?.[0]?.kind==='deal'?'mj-opening-reveal':'')} aria-label="我的麻将手牌">{handOrder.map(({tile,index}:Any)=><span className="mj-hand-slot" data-hand-index={index} data-draw-owner={index===drawn?myId:undefined} key={index}><Tile value={tile} back={visual.maskOwnHand} className={index===drawn?'mj-new-draw':''} selected={selected.includes(index)} disabled={busy||actor!==myId||!['playing','exchange'].includes(game.phase)||game.phase==='playing'&&!available.has(tile)} onClick={()=>choose(index)}/></span>)}{game.presentation?.events?.[0]?.kind==='deal'&&Array.from({length:13-me.hand.length},(_,n)=><span className="mj-hand-slot" data-hand-index={me.hand.length+n} key={'empty'+n}><Tile back className="mj-ghost"/></span>)}<span className={'mj-hand-slot '+(players[0].hand.length>me.hand.length&&game.presentation?.events?.some((e:Any)=>e.kind==='draw'&&e.actor===myId)?'mj-reserved-draw':'mj-draw-anchor')} data-draw-owner={drawn<0?myId:undefined}><Tile back className="mj-ghost"/></span></div></div><MahjongMotion game={{...game,players}} now={now}/>
 </section></div><aside className="mj-side-panel"><section><span>THE SCOREBOARD</span><h2>四方积分</h2>{[...game.players].sort((a:Any,b:Any)=>b.score-a.score).map((p:Any)=><div className="mj-score-row" key={p.id}><span>{p.name}<small>{p.won?p.winInfo.patterns.join('＋'):'继续摸打'}</small></span><b>{p.score>0?'+':''}{p.score}</b></div>)}</section><details><summary>本桌规则与计时</summary><p>每步15秒，动画不占思考时间。普通回合超时优先打出刚摸的牌（必须遵守定缺）；回应超时自动过，换三张／定缺超时自动合法选择。</p><p>仍沿用原简化四川血战：换三张、定缺、不吃牌；未增加一炮多响、查叫、退税及杠分。</p><p>原创桌面、牌面和动画，不是欢乐麻将商业素材。</p></details></aside></div><details className="mj-log-panel game-history"><summary>刚才发生了什么</summary><div>{[...game.log].reverse().map((t:string,i:number)=><p key={i}>{t}</p>)}</div></details></>}
 {error&&<p className="mj-error" role="status">{error}</p>}</main>;
}
