import {gameRoomCode} from '../../public/room-entry-code.mjs';
import{auctionPresence,auctionLabels}from'./presence-v12.mjs';
import RoomMembership,{TableReplayControls} from '../room-membership';
import {WaitingRoom} from "../room-waiting";
'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Zap,Copy,Check,RefreshCw} from 'lucide-react';
import {Checkbox} from '@/components/ui/checkbox';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {CITIES,EDGES,REGIONS,RESOURCES,NAMES,PLANTS,CONFIG,PHASES,PAYMENT} from '../../engine/power-grid/data.mjs';
import {actor,actualMarket,buildCost,resourcePrice,fits,production,powerPlans,retainedFuel,validRegions} from '../../engine/power-grid/game.mjs';
import {suggestFuelPurchase} from '../../engine/power-grid/purchase-suggestion.mjs';
import {mapData} from '../../engine/power-grid/maps.mjs';
import './power-grid.css';
import './map.css';
import './board-visuals.css';
import {Plant, FuelIcon, MapBoard, ResourceMarket} from './board-visuals';
import {usePlayerProfile} from '../player-profile';
import './workspace.css';
import './physical-grid.css';
import SeatOverview from '../seat-overview';
import {IncomeTrack} from './income-track';
import {CompanyHouseIcon,HOUSE_NAMES} from './company-houses';
import {usePhysicalGrid,GridPhysicalMotion} from './physical-flow';
import {RoomEntranceFields} from '../room-entrance';
import {DispatchStrip,GridSettlement} from './studio-ui';
import './studio.css';
type Any=any;
const names=NAMES as Any,plants=PLANTS as Any,config=CONFIG as Any;
const colors=['#c34632','#2176bd','#ad7710','#8360b0','#25845d','#454952'];
const uuid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function Pick({value,onChange,options,label}:Any){return <Select value={String(value)} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectContent>{options.map((o:Any)=><SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>)}</SelectContent></Select>}
function Controls({g,p,mine,send,busy,selected,setSelected,onResourcePreview}:Any){
 const [plant,setPlant]=useState(String(actualMarket(g)[0]??'')),[bid,setBid]=useState(g.auction?g.auction.bid+1:Number(actualMarket(g)[0])),[quantities,setQuantities]=useState<Any>({coal:1,oil:1,garbage:1,uranium:1}),[resource,setResource]=useState('coal'),[drop,setDrop]=useState(String(p.plants.find((id:number)=>id!==g.pendingDiscard?.newPlant)??''));
 const manuallyEditedQuantities=useRef(new Set<string>());
 const quantity=quantities[resource],setQuantity=(n:number)=>{manuallyEditedQuantities.current.add(resource);setQuantities((old:Any)=>({...old,[resource]:n}));};
 const [keep,setKeep]=useState<Any>(retainedFuel(p.plants.filter((id:number)=>id!==Number(drop)),p.fuel));
 const [units,setUnits]=useState<Any[]>(()=>powerPlans(p)[0]?.units??[]);

 useEffect(()=>{if(g.phase==='resources'&&mine){const suggestion=suggestFuelPurchase(g,p);if(suggestion){setResource(suggestion.resource);if(!manuallyEditedQuantities.current.has(suggestion.resource))setQuantities((old:Any)=>({...old,[suggestion.resource]:suggestion.quantity}));}}},[g.phase,mine,JSON.stringify(p.fuel),JSON.stringify(g.resources),p.plants.join(','),p.cash]);
 useEffect(()=>{onResourcePreview(g.phase==='resources'&&mine?{resource,quantity,round:g.round,playerId:p.id}:null);},[g.phase,mine,resource,quantity,g.round,p.id,onResourcePreview]);
 useEffect(()=>{if(g.auction)setBid((b:number)=>Math.max(b,g.auction.bid+1));},[g.auction?.bid]);
 useEffect(()=>{if(!g.auction){const first=actualMarket(g)[0];setPlant(String(first??''));setBid(first??0);}},[g.auction?.plant]);
 const action=(label:string,a:Any,disabled=false)=><button className="pg-primary" disabled={busy||disabled} onClick={()=>send(a)}>{label}</button>;
 if(g.phase==='finished')return <><h2>{g.winners.map((id:string)=>g.players.find((o:Any)=>o.id===id).name).join('、')} 获胜</h2><p>按可供电城市数、剩余现金、已连接城市数依次比较。终局不再领取发电收入。</p></>;
 if(!mine)return <><h3>等待 {g.players.find((o:Any)=>o.id===actor(g))?.name}</h3><p className="muted">{g.players.find((o:Any)=>o.id===actor(g))?.ai?'电脑正在行动':'等待其他玩家行动'}</p></>;
 if(g.pendingDiscard)return <><h3>淘汰一座旧电厂</h3><p className="muted">新买的电厂必须保留；可将燃料转移到剩余电厂，多余资源退回供应池。</p><label>淘汰电厂<Pick label="淘汰电厂" value={drop} onChange={(v:string)=>{setDrop(v);setKeep(retainedFuel(p.plants.filter((id:number)=>id!==Number(v)),p.fuel));}} options={p.plants.filter((id:number)=>id!==g.pendingDiscard.newPlant).map((id:number)=>({value:id,label:`${id} 号 · ${names[plants[id].type]} · 供电 ${plants[id].power} 城`}))}/></label>{RESOURCES.map(r=><label key={r}>保留{names[r]}（现有 {p.fuel[r]}）<input type="number" min="0" max={p.fuel[r]} value={keep[r]} onChange={e=>setKeep({...keep,[r]:Number(e.target.value)})}/></label>)}{action('确认淘汰',{type:'discard',plant:Number(drop),keep},!fits(p.plants.filter((id:number)=>id!==Number(drop)),keep))}</>;
 if(g.phase==='auction'){
  if(g.auction)return <><h3>竞拍 {g.auction.plant} 号电厂</h3><Plant id={g.auction.plant}/><p>当前最高：{g.auction.bid} · {g.players.find((o:Any)=>o.id===g.auction.high).name}</p><label>你的出价<input type="number" min={g.auction.bid+1} max={p.cash} value={bid} onChange={e=>setBid(Number(e.target.value))}/></label>{action('确认加价',{type:'bid',amount:bid},!Number.isSafeInteger(bid)||bid<=g.auction.bid||bid>p.cash)}<button disabled={busy} onClick={()=>send({type:'pass'})}>退出本次竞拍</button><p className="muted">退出后不能重返本次竞拍，但仍可参加后面的电厂竞拍。</p></>;
  const chosen=actualMarket(g).includes(Number(plant))?Number(plant):actualMarket(g)[0];return <><h3>选择一座电厂起拍</h3><label>当前市场<Pick label="竞拍电厂" value={chosen??''} onChange={(v:string)=>{setPlant(v);setBid(Number(v));}} options={actualMarket(g).map((id:number)=>({value:id,label:`${id} 号 · ${names[plants[id].type]} · 供电 ${plants[id].power} 城`}))}/></label><label>起拍价<input type="number" min={chosen} max={p.cash} value={Math.max(bid||0,chosen??0)} onChange={e=>setBid(Number(e.target.value))}/></label>{action('发起竞拍',{type:'auction',plant:chosen,amount:Math.max(bid||0,chosen??0)},!chosen||Math.max(bid||0,chosen??0)>p.cash)}<button disabled={busy||g.round===1} onClick={()=>send({type:'pass'})}>本轮不买电厂</button><p className="muted">{g.round===1?'第一轮每人必须购买一座电厂。':'放弃本轮后，不能再参与本轮其他竞拍。'}</p></>;
 }
 if(g.phase==='resources'){const cost=resourcePrice(g,resource,quantity),can=Number.isSafeInteger(quantity)&&quantity>0&&Number.isFinite(cost)&&cost<=p.cash&&fits(p.plants,{...p.fuel,[resource]:p.fuel[resource]+quantity});return <><h3>采购电厂燃料</h3><p className="muted">逆顺位采购。仓储为各电厂两轮用量；混合电厂共享煤、油容量。</p><label>资源<Pick label="资源类型" value={resource} onChange={setResource} options={RESOURCES.map(r=>({value:r,label:`${names[r]} · 剩余 ${g.resources[r]}`}))}/></label><label>数量<input type="number" min="1" max={g.resources[resource]} value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><p>总价：{Number.isFinite(cost)?`${cost} Elektro`:'库存不足'}</p>{action('购买资源',{type:'buy',resource,quantity},!can)}<button disabled={busy} onClick={()=>send({type:'pass'})}>结束采购</button></>}

 if(g.phase==='bureaucracy'){let result:Any=null;try{result=production(p,units);}catch{}return <><h3>选择本轮发电的电厂</h3><button className="pg-small" onClick={()=>setUnits(powerPlans(p)[0].units)}>建议：最大供电、少耗燃料</button>{p.plants.map((id:number)=>{const c=plants[id],unit=units.find(u=>u.plant===id);return <div className="pg-power-choice" key={id}><label><Checkbox checked={!!unit} onCheckedChange={v=>setUnits(v?[...units,{plant:id,coal:Math.min(c.fuel,p.fuel.coal)}]:units.filter(u=>u.plant!==id))}/><span>{id} 号 · 供电 {c.power} 城<br/><small>{c.fuel?`${names[c.type]} × ${c.fuel}`:'无需燃料'}</small></span></label>{unit&&c.type==='hybrid'&&<label>使用煤炭（其余用油）<input type="number" min="0" max={c.fuel} value={unit.coal} onChange={e=>setUnits(units.map(u=>u.plant===id?{...u,coal:Number(e.target.value)}:u))}/></label>}</div>})}<p role="status">{result?`供电 ${result.powered} / ${p.cities.length} 城 · 收入 ${PAYMENT[Math.min(20,result.powered)]}`:'所选电厂燃料不足，请调整'}</p>{action('确认发电并结算',{type:'power',units},!result)}<p className="muted">不运行任何电厂也可领取 10。每座电厂每轮至多运行一次。</p></>}
 return null;
}
function BuildDock({g,p,selected,onSelect,onBuild,onUndo,onPass,canBuild,busy,undo,error,dismiss,sync}:Any){
 const choices=useMemo(()=>mapData(g.map).cities.filter(c=>g.regions.includes(c.region))
  .map(c=>({...c,cost:buildCost(g,p,c.id)})).filter(c=>c.cost)
  .sort((a,b)=>a.cost!.total-b.cost!.total),[g,p]);
 const target=choices.find(c=>c.id===selected);
 const price=target?.cost?.total;
 return <>
  {error&&<div className="pg-build-error" role="alert"><span>{error}</span><div>{sync&&<button type="button" onClick={sync}>重试同步</button>}<button type="button" aria-label="关闭提示" onClick={dismiss}>×</button></div></div>}
  <div className="pg-build-dock">
   <div className="pg-build-status" role="status"><span>{canBuild?'轮到你建设':g.players.find((o:Any)=>o.id===actor(g))?.name+' 正在建设'}</span>
    <span>剩余资金 <b data-build-cash>{p.cash}</b> 元 · <b>{p.cities.length}</b> 城</span></div>
   {canBuild&&<div className="pg-build-field"><Pick label="建设城市" value={target?.id??''} onChange={onSelect}
    options={choices.map(c=>({value:c.id,label:`${c.name} · ${c.cost!.total} 元`}))}/>
    <small>{price!==undefined?`建房 ${target?.cost?.house} ＋ 连接 ${target?.cost?.connection} ＝ ${price} 元`:'点击地图或选择城市'}</small></div>}
   <div className="pg-build-buttons">
    {canBuild&&<button type="button" className="pg-build-confirm" disabled={busy||!target||price===undefined||price>p.cash} onClick={()=>target&&onBuild(target.id)}>确认建设</button>}
    <button type="button" disabled={busy||!undo?.available} onClick={onUndo}>撤回</button>
    {canBuild&&<button type="button" disabled={busy} onClick={onPass}>结束建设</button>}
   </div>
  </div>
 </>;
}

function BuildMapHeader({g,animating,skip,roomControls}:Any){
 return <div className="pg-build-map-header">
  <strong>第 {g.round} 轮 · 建设</strong>
  <details className="pg-build-turns"><summary>顺位</summary><div className="pg-build-turn-panel"><ol>
   {[...g.order].reverse().map((id:string)=>{
    const player=g.players.find((p:Any)=>p.id===id);
    return <li key={id} aria-current={id===actor(g)?'step':undefined}><strong>{player.name}</strong>
     <span>{player.cities.length} 城 · 现金 {player.cash} · 产能 {player.plants.reduce((n:number,id:number)=>n+plants[id].power,0)}</span></li>;
   })}
  </ol>{roomControls}</div></details>
  {animating&&<button type="button" onClick={skip}>略过演出</button>}
 </div>;
}

export default function PowerGrid(){
 const {name:profileName}=usePlayerProfile();
 const [name,setName]=useState(profileName||'我的电力公司'),[code,setCode]=useState(''),[room,setRoom]=useState<Any>(null),[session,setSession]=useState<Any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[difficulty,setDifficulty]=useState('normal'),[selected,setSelected]=useState(''),[mapChoice,setMapChoice]=useState('germany'),[regions,setRegions]=useState<string[]>(REGIONS.slice(0,3).map(r=>r.id)),[copied,setCopied]=useState(false),[restoring,setRestoring]=useState(true);
 const [clockNow,setClockNow]=useState(Date.now()),[clockOffset,setClockOffset]=useState(0);
 const [resourcePreview,setResourcePreview]=useState<Any>(null);
 const [openBuildMap,setOpenBuildMap]=useState<string|null>(null);
 const [buildReceipt,setBuildReceipt]=useState(0);
 const presentation=usePhysicalGrid(room),displayRoom=presentation.displayRoom;
 const sessionRef=useRef<Any>(null),actionInFlight=useRef(false);const g=displayRoom?.game,p=g?.players.find((o:Any)=>o.id===displayRoom.myId),host=room?.host===room?.myId;
 function accept(data:Any,s:Any){if(sessionRef.current?.code!==s.code||sessionRef.current?.token!==s.token)return;if(data.serverNow)setClockOffset(data.serverNow-Date.now());setRoom((old:Any)=>!old||old.code!==data.code||data.version>=old.version?data:old);}
 async function load(s:Any){const res=await fetch('/api/power-grid/'+s.code,{headers:{Authorization:'Bearer '+s.token}}),data:Any=await res.json();if(!res.ok)throw new Error(data.error??'读取失败');accept(data,s);return data;}
 useEffect(()=>{if(new URLSearchParams(location.search).has('new')){setRestoring(false);return;}try{const wanted=new URLSearchParams(location.search).get('room')?.toUpperCase(),all=JSON.parse(localStorage.getItem('pg-sessions')??'{}'),saved=wanted?all[wanted]:null;if(wanted)setCode(wanted);if(saved?.code&&saved?.token){sessionRef.current=saved;setSession(saved);}}catch{}setRestoring(false);return ()=>{sessionRef.current=null;};},[]);
 useEffect(()=>{if(!session)return;let alive=true;const poll=async()=>{try{await load(session);}catch(e:Any){if(alive)setError(e.message);}};void poll();const timer=setInterval(poll,2200);return ()=>{alive=false;clearInterval(timer);};},[session]);
 useEffect(()=>{const n=room?.seats.length;if(config[n])setRegions(old=>validRegions(old,n,mapChoice)?old:mapData(mapChoice).regions.slice(0,config[n].regions).map(r=>r.id));},[room?.seats.length,mapChoice]);
 async function api(op:string,body:Any={},isNew=false){if(room?.membership?.away&&['action','tick','next','undo','rebuy','message'].includes(op))return false;
  if(busy||presentation.animating||actionInFlight.current)return false;actionInFlight.current=true;setBusy(true);setError('');const s=sessionRef.current;
  try{const target=isNew&&op==='join'?await gameRoomCode(code,'power-grid'):'';if(isNew&&op==='join'){const saved=JSON.parse(localStorage.getItem('pg-sessions')??'{}')[target];if(saved){sessionRef.current=saved;setSession(saved);localStorage.setItem('pg-session',JSON.stringify(saved));await load(saved);return true;}}
   const path=isNew?(op==='join'?`/${target}/join`:''):`/${s.code}/${op}`;
   const res=await fetch('/api/power-grid'+path,{method:'POST',headers:{'Content-Type':'application/json',...(!isNew?{Authorization:'Bearer '+s.token}:{})},body:JSON.stringify(isNew?body:{...body,version:room.version,requestId:uuid()})}),data:Any=await res.json();
   if(!res.ok){if(res.status===409&&s){await load(s);if(op==='tick')return false;}throw new Error(data.error??'操作失败');}
   if(isNew){const next={code:data.code,token:data.token};sessionRef.current=next;setSession(next);localStorage.setItem('pg-session',JSON.stringify(next));const all=JSON.parse(localStorage.getItem('pg-sessions')??'{}');all[next.code]=next;localStorage.setItem('pg-sessions',JSON.stringify(all));setRoom(data);}else accept(data,s);
   return true;
  }catch(e:Any){if(isNew||sessionRef.current===s)setError(e.message);return false;}finally{actionInFlight.current=false;setBusy(false);}
 }
 useEffect(()=>{if(!g||busy||presentation.animating||!g.players.find((o:Any)=>o.id===actor(g))?.ai)return;const t=setTimeout(()=>void api('tick'),550);return ()=>clearTimeout(t);},[room?.version,session,busy,presentation.animating]);
 useEffect(()=>{if(!g?.auction)return;const t=setInterval(()=>setClockNow(Date.now()),250);return()=>clearInterval(t);},[!!g?.auction]);
 useEffect(()=>{if(!g?.auction||busy||presentation.animating)return;if(!room.auctionClock||clockNow+clockOffset>=room.auctionClock.deadline)void api('tick');},[clockNow,room?.auctionClock?.deadline,busy,presentation.animating]);
 const bidRemaining=room?.auctionClock?Math.max(0,Math.ceil((room.auctionClock.deadline-clockNow-clockOffset)/1000)):null;
  const recommendedCity=g?.phase==='building'&&p&&actor(g)===p.id?mapData(g.map).cities.filter(c=>g.regions.includes(c.region)).map(c=>({id:c.id,cost:buildCost(g,p,c.id)})).filter(c=>c.cost!==null).sort((a,b)=>a.cost!.total-b.cost!.total)[0]?.id:null;
 const mapSelection=selected||recommendedCity;
 const building=g?.phase==='building';
 const buildMapId=building?`${room.code}:${g.round}`:null;
 const fullscreen=building&&openBuildMap===buildMapId;
 const canBuild=fullscreen&&actor(g)===p.id&&!room?.membership?.away;
 const actionBusy=busy||presentation.animating;
 useEffect(()=>{if(!building)setOpenBuildMap(null);},[building]);
 async function buildCity(city:string){
  if(canBuild&&await api('action',{action:{type:'build',city}}))setBuildReceipt(n=>n+1);
 }
 async function copy(){try{await navigator.clipboard.writeText(`${location.origin}/?room=${room.roomHub?.number??room.code}`);setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{setError(`请手动复制房间码 ${room.roomHub?.number??room.code}`);}}
 function leave(){sessionRef.current=null;setSession(null);setRoom(null);setError('');localStorage.removeItem('pg-session');}
 const roomControls=<RoomMembership settlementReplay room={room} session={session} endpoint="/api/power-grid" onRoom={setRoom} onLeave={leave}/>;
 const resync=session?()=>void load(session).then(()=>setError('')).catch(e=>setError(e.message)):null;
 const send=(action:Any)=>api('action',{action}),notice=<div className="pg-notice">非官方开发测试 · {g?.map==='china'?'中国主题玩法':g?.map==='north-america'?'北美原创地图 · 经典规则':'德国经典玩法'}<br/>基础与中国扩展机制参考正式规则；中国、北美城市网络及连接费用为本站原创示意，非官方实体地图。职业 v3 使用经济规划，大师保留原策略；均尚未经过真人等级验证。</div>;
 const lobbyGuide=<details className="entry-guide"><summary>玩法</summary><div className="pg-guide"><ol><li><b>确定顺位</b><p>城市越多越靠前，同城数比较最高电厂编号。</p></li><li><b>电厂竞拍</b><p>依次起拍，围桌加价，每轮最多买一座。</p></li><li><b>采购资源</b><p>逆顺位买燃料，越便宜的资源越先被买走。</p></li><li><b>建设城市</b><p>逆顺位扩张，支付建房和最低路径连接费用。</p></li><li><b>发电结算</b><p>选择运行的电厂，消耗燃料、获得收入，再补货。</p></li></ol><div className="pg-win"><Zap/><p>终局比的是<b>实际能供电的城市数</b>，不只是建城数量。</p></div><a href="https://www.riograndegames.com/wp-content/uploads/2022/11/PowerGrid.pdf" target="_blank" rel="noreferrer">阅读经典版正式规则书</a> · <a href="https://www.riograndegames.com/wp-content/uploads/2013/02/PGrechargedChinaKorea.pdf" target="_blank" rel="noreferrer">阅读中国扩展规则</a></div></details>;
 return <div className="pg-shell pg-studio">{g&&!building&&<SeatOverview snapshot={{...displayRoom,game:{...g,currentPlayer:actor(g)}}}/>}<header className="pg-header"><div><span className="eyebrow">POWER GRID / CLASSIC</span><h1><Zap/>电力公司</h1></div><div className="pg-header-right">{g&&<span>第 {g.round} 轮 · 第 {g.step} 阶段</span>}{room&&<><button onClick={copy} aria-label="复制电力公司邀请链接">{copied?<Check size={17}/>:<Copy size={17}/>} {room.roomHub?.number??room.code}</button></>}</div></header>{!building&&roomControls}{!building&&error&&<div className="pg-error" role="alert">{error}{session&&<button onClick={()=>void load(session).then(()=>setError('')).catch(e=>setError(e.message))}><RefreshCw size={16}/>重试同步</button>}</div>}
 {!g?room?<WaitingRoom game="power-grid" room={room} session={session} endpoint="/api/power-grid" onRoom={setRoom} busy={busy} heading="开局设置">{host&&<><label>电脑难度<Pick label="电力公司电脑难度" value={difficulty} onChange={setDifficulty} options={[{value:'easy',label:'简单 · 保守竞价'},{value:'normal',label:'一般 · 兼顾产能与费用'},{value:'master',label:'大师（实验）· 评估发电与建城'},{value:'professional',label:'职业 v3（实验）· 联合规划购料与扩张'}]}/></label><button disabled={busy||room.seats.length>=6} onClick={()=>api('configure',{addAI:difficulty})}>添加电脑</button><details className="waiting-advanced"><summary>地图与竞拍</summary><div><label>每次加价思考时限<Pick label="竞价思考时限" value={room.bidSeconds??10} onChange={(v:string)=>api('configure',{bidSeconds:Number(v)})} options={[5,10,15,20,30,60,120].map(n=>({value:n,label:`${n} 秒${n===10?'（默认）':''}`}))}/></label><p className="muted">加价、退出限时；选择电厂不限时。</p><label>对局地图<Pick label="对局地图" value={mapChoice} onChange={setMapChoice} options={[{value:'germany',label:'德国经典地图'},{value:'china',label:'中国主题地图 · 扩展规则'},{value:'north-america',label:'北美原创城市网络 · 经典规则'}]}/></label><p className="muted">{mapChoice==='china'?'中国玩法使用依编号出场的电厂、较紧的资源补充；城市连线为本站原创示意，非官方实体棋盘。':mapChoice==='north-america'?'北美城市与连接费用为本站原创设计，电厂、资源和阶段使用经典玩法；并非官方实体地图。':'德国经典玩法。'}</p><label>地图区域 · 需选 {config[room.seats.length]?.regions??3} 个相连区域</label><div className="pg-region-options">{mapData(mapChoice).regions.map(r=><label key={r.id}><Checkbox checked={regions.includes(r.id)} onCheckedChange={v=>setRegions(v?[...regions,r.id]:regions.filter(x=>x!==r.id))}/><span style={{color:r.color}}>{r.name}</span></label>)}</div></div></details><button className="pg-primary" disabled={busy||room.membership?.canStart===false||room.seats.length<2||!validRegions(regions,room.seats.length,mapChoice)} onClick={()=>api('start',{regions,map:mapChoice})}>开始对局</button></>}{notice}{lobbyGuide}</WaitingRoom>:<main className="pg-setup"><section className="pg-panel"><RoomEntranceFields name={name} setName={setName} nameLabel="公司名称" code={code} setCode={setCode} prefix="PG" gameName="电力公司" busy={busy} restoring={restoring} onCreate={()=>void api('create',{name},true)} onJoin={()=>void api('join',{name},true)}/>{session&&<><p>正在恢复 {session.code} 的进度…</p><button onClick={leave}>返回创建／加入</button></>}{notice}</section>{lobbyGuide}</main>:<main className="pg-workspace" data-grid-phase={g.phase} data-build-map={building?fullscreen?'open':'preview':undefined}><DispatchStrip phase={g.phase} round={g.round} animating={presentation.animating} skip={presentation.skip}/><aside className="pg-panel pg-actions" data-presentation-busy={presentation.animating}>{fullscreen?<BuildDock g={g} p={p} selected={mapSelection}
   onSelect={setSelected} onBuild={buildCity} onUndo={()=>api('undo')}
   onPass={()=>send({type:'pass'})} canBuild={canBuild} busy={actionBusy} undo={room.undo} error={error} dismiss={()=>setError('')} sync={resync}/>:<><div className="pg-phase">{(PHASES as Any)[g.phase]}</div><div className="pg-summary"><div><b data-build-cash={building||undefined}>{p.cash}</b><span>{building?'剩余资金':'现金'}</span></div><div><b>{p.cities.length}</b><span>城市</span></div><div><b>{p.plants.reduce((n:number,id:number)=>n+plants[id].power,0)}</b><span>总产能</span></div></div>{!building&&<>{g.auction&&<p className="pg-timer" role="timer">竞价剩余 <b>{bidRemaining??room.bidSeconds} 秒</b><small>超时自动退出本次竞拍</small></p>}<fieldset className="pg-control-fieldset" disabled={busy||presentation.animating}><Controls key={`${g.round}-${g.phase}-${actor(g)}-${g.pendingDiscard?.newPlant??''}`} g={g} p={p} mine={actor(g)===p.id} send={send} busy={busy||presentation.animating} selected={selected} setSelected={setSelected} onResourcePreview={setResourcePreview}/></fieldset>{room.undo?.available&&<div className="pg-undo"><button disabled={busy||presentation.animating} onClick={()=>api('undo')}>撤回：{room.undo.label}</button><small>下一位玩家提交动作前有效；可连续撤回。</small></div>}<details><summary>规则与开发状态</summary>{notice}<p>城市第二／第三席位分别为 15／20。发电收入按完整收入表计算。</p></details></>}</>}</aside><section className="pg-center"><div className="pg-markets"><div className="pg-panel"><div className="pg-panel-heading"><h2>电厂市场</h2><span>牌堆余 {g.deckCount} 张</span></div>{g.auction&&<div className="pg-auction-status" role="status"><b>正在竞拍 {g.auction.plant} 号电厂</b><span>当前价 <strong>{g.auction.bid} Elektro</strong></span><span>领先：{g.players.find((o:Any)=>o.id===g.auction.high)?.name??"未知"}</span><span>下一口至少 {g.auction.bid+1} Elektro</span></div>}<div className="pg-market">{g.market.filter((id:number)=>id!==99).map((id:number,i:number)=><div key={id} data-market-tier={g.map!=='china'&&g.step!==3&&i>=4?'future':'current'} className={g.auction?.plant===id?"pg-market-live":""}><Plant id={id}/><small className="pg-plant-price">{g.auction?.plant===id?`当前价 ${g.auction.bid} Elektro`:g.map!=='china'&&g.step!==3&&i>=4?`未来底价 ${id} Elektro`:`起拍 ${id} Elektro`}</small><small>{g.map==='china'||g.step===3||i<4?'可竞拍':'未来市场'}</small></div>)}</div>{g.pendingStep3&&<p className="pg-notice">第三阶段卡已出现，将在下一阶段切换市场。</p>}</div><div className="pg-panel"><div className="pg-panel-heading"><h2>资源市场</h2><span>单价随库存浮动</span></div><ResourceMarket g={g} myId={p.id} preview={!presentation.animating&&g.phase==='resources'&&actor(g)===p.id&&resourcePreview?.round===g.round&&resourcePreview?.playerId===p.id?resourcePreview:null}/></div></div><div className="pg-panel pg-network"><div className="pg-panel-heading"><h2>{g.map==='china'?'中国城市网络':g.map==='north-america'?'北美城市网络':'德国城市网络'}</h2><span>{g.map==='china'?'原创示意地图 · 连线数字＝费用':g.map==='north-america'?'北美原创示意 · 连线数字＝费用':'按德国方位排布 · 连线数字＝费用'}</span></div>{g.auction&&<div className="pg-network-bid" role="status"><b>竞拍 {g.auction.plant} 号电厂</b><span>当前 {g.auction.bid} Elektro · 下一口至少 {g.auction.bid+1} · {g.players.find((o:Any)=>o.id===g.auction.high)?.name} 领先</span></div>}<IncomeTrack player={p}/><MapBoard g={g} p={p} fullscreen={fullscreen} preview={building&&!fullscreen}
   onOpenFullscreen={()=>setOpenBuildMap(buildMapId)} onCloseFullscreen={()=>setOpenBuildMap(null)} buildReceipt={buildReceipt}
   toolbar={fullscreen?<BuildMapHeader g={g} animating={presentation.animating} skip={presentation.skip} roomControls={roomControls}/>:null}
   selected={building&&!fullscreen?null:mapSelection} onSelect={setSelected} cue={presentation.cue} arrivalHandled onBuild={buildCity} onUndo={()=>api('undo')} undo={room.undo} canBuild={canBuild} busy={actionBusy}/><div className="pg-company-legend" aria-label="公司房屋图例">{g.players.map((o:Any,i:number)=><span key={o.id} data-player-id={o.id}><CompanyHouseIcon variant={i} color={colors[i]}/><b>{o.name}</b><small>{HOUSE_NAMES[i]}</small></span>)}</div><div className="pg-map-legend">{mapData(g.map).regions.filter(r=>g.regions.includes(r.id)).map(r=><span key={r.id} style={{borderColor:r.color}}>{r.name}</span>)}</div></div></section><aside className="pg-sidebar"><section className="pg-panel pg-players-panel"><h2>玩家与本轮顺位</h2><p className="muted">城市多者靠前，同城比较最高号电厂；竞拍从上往下，采购和建城从下往上。</p>{g.order.map((id:string,i:number)=>{const o=g.players.find((p:Any)=>p.id===id),index=g.players.indexOf(o);return <div className={'pg-player '+(actor(g)===id?'active':'')} key={id} data-pg-seat={id} data-auction-state={auctionPresence(g,id)} title={(auctionLabels as Any)[auctionPresence(g,id)??'']} style={{borderLeftColor:colors[index]}}><h3><CompanyHouseIcon variant={index} color={colors[index]}/>{i+1}. {o.name}{id===p.id?'（你）':''}</h3><p>{o.cities.length} 城 · 现金 {o.cash}</p><div className="pg-player-plants">{o.plants.map((n:number)=><Plant key={n} id={n} small/>)}</div><p className="pg-fuel" aria-label={RESOURCES.map(r=>`${names[r]} ${o.fuel[r]}`).join('，')}>{RESOURCES.map(r=><span key={r} title={`${names[r]} ${o.fuel[r]} 份`}><FuelIcon type={r}/><span>{o.fuel[r]}</span></span>)}</p>{o.powered>0&&<small>上轮供电 {o.powered} 城</small>}</div>})}<GridSettlement game={g} complete={g.phase==='finished'&&!presentation.animating}>
 <TableReplayControls room={room} session={session} endpoint="/api/power-grid" onRoom={(value)=>accept(value,session)}
   onStart={()=>void api('rematch')} starting={busy}/>
</GridSettlement></section></aside><details className="pg-panel pg-log-panel game-history"><summary>对局记录</summary><div className="pg-log" role="region" aria-label="对局记录，可滚动查看以往轮次" tabIndex={0}>{[...g.log].reverse().map((l:Any,i:number)=><p key={i}><small>第 {l.round} 轮</small>{l.text}</p>)}</div></details></main>}<GridPhysicalMotion cue={presentation.cue} myId={room?.myId}/></div>
}
