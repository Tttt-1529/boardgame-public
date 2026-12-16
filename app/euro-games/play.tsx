import{useGameAwards}from'../game-awards';
import {QuickRoomControls,useQuickRoom} from '../quick-room';
import SeatOverview from '../seat-overview';
'use client';
import {Factory,TrainFront,Coins,TreePine,Pickaxe,ScrollText,Package,BookOpen} from 'lucide-react';
import {euroActor,euroOptions,euroScore,GOOD_NAMES,GUILD_CONTRACTS,GUILD_SPOTS,RAIL_CITIES,RAIL_LINKS,guildCostText} from '../../engine/euro/game.mjs';
import './euro.css';
type Any=any;
const goodNames:Record<string,string>=GOOD_NAMES;
const meta={guild:{name:'工坊行会',en:'WORKSHOP GUILDS',description:'抢占行动位、经营生产工坊、完成城镇委托。八轮后以声望分数决胜。',Icon:Factory},rail:{name:'山谷铁道',en:'VALLEY RAILWAYS',description:'争夺铁路走廊、连通城市、运输货箱。八轮后以线路与交付得分决胜。',Icon:TrainFront}};
const colors=['#c0513d','#286f84','#7c65a1','#b47b25'];
function Resource({name,value}:{name:string;value:number}){const Icon=name==='wood'?TreePine:name==='ore'||name==='steel'?Pickaxe:name==='cargo'?Package:name==='knowledge'?BookOpen:Coins;return <span className="eu-resource" title={`${goodNames[name]??name} ${value}`}><Icon size={15}/><b>{value}</b><small>{goodNames[name]??(name==='knowledge'?'研习':'金币')}</small></span>;}
function GuildBoard({game,me,options,mine,busy,act}:{game:Any;me:Any;options:Any[];mine:boolean;busy:boolean;act:(id:string)=>void}){
 const contractOptions=new Map(options.filter(o=>o.type==='contract').map(o=>[o.index,o]));
 const limit=GUILD_SPOTS.find(spot=>spot.key==='contract')!.limit;
 const blocked=game.phase==='finished'?'本局已结算':busy?'同步中':!mine?'等对手行动':(game.occupied.contract??0)>=limit?'本轮交付位已满':'物资不足';
 return <><section className="eu-panel eu-board"><div className="eu-section-heading"><div><span className="eu-overline">PUBLIC CONTRACTS</span><h2>城镇委托</h2></div><p>提交指定物资后立即得分；新委托自动补位。</p></div><div className="eu-contracts">{game.market.map((index:number,i:number)=>{const contract=GUILD_CONTRACTS[index],option=contractOptions.get(i);return <article className="eu-contract" key={index} data-contract={index}><span className="eu-contract-number">0{i+1}</span><h3>{contract.name}</h3><p>{guildCostText(contract.cost)}</p><div><strong>+{contract.vp} 分</strong><span>+{contract.coins} 金币</span></div><button disabled={!option} onClick={()=>act(option.id)}>{option?'交付委托':blocked}</button></article>;})}</div></section>
 <section className="eu-panel"><div className="eu-section-heading"><div><span className="eu-overline">YOUR ENGINE</span><h2>我的工坊</h2></div><p>每轮开始自动产出；建造当下立即获得 2 分。</p></div><div className="eu-workshops">{me.workshops.length?me.workshops.map((good:string,i:number)=><span key={i}>{goodNames[good]}工坊 <b>每轮 +1</b></span>):<p>尚未建造工坊。先采木、采矿并准备金币。</p>}</div></section></>;
}
function GuildSeats({game}:{game:Any}){
 return <section className="eu-panel eu-seats"><div className="eu-section-heading"><div><span className="eu-overline">WORKER PLACEMENT</span><h2>公共工位</h2></div><p>全桌共用；空位每轮恢复。</p></div>
  <div className="eu-spot-grid">{GUILD_SPOTS.map(({key,label,limit})=>{const open=limit-(game.occupied[key]??0);return <span key={key} data-spot={key} data-open={open}><b>{label}</b><small>空 {open}/{limit}</small></span>;})}</div>
 </section>;
}
function RailBoard({game,options,act}:{game:Any;options:Any[];act:(id:string)=>void}){
 const buildable=new Map(options.filter(o=>o.type==='build').map(o=>[o.link,o]));
 return <section className="eu-panel eu-board"><div className="eu-section-heading"><div><span className="eu-overline">RAILWAY NETWORK</span><h2>山谷路网</h2></div><p>彩色线路已被占用；亮色「＋」可由你的网络继续铺设。</p></div><div className="eu-map" role="group" aria-label="山谷铁路城市和线路地图"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{RAIL_LINKS.map((link:Any)=>{const a=(RAIL_CITIES as Any[]).find((x:Any)=>x.id===link.a),b=(RAIL_CITIES as Any[]).find((x:Any)=>x.id===link.b),owner=game.players.findIndex((p:Any)=>p.id===game.links[link.id]);return <line key={link.id} data-link={link.id} className={owner>=0?'owned':buildable.has(link.id)?'buildable':''} style={owner>=0?{stroke:colors[owner]}:{}} x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>;})}</svg>
  {RAIL_LINKS.map((link:Any)=>{const option=buildable.get(link.id),a=(RAIL_CITIES as Any[]).find((x:Any)=>x.id===link.a),b=(RAIL_CITIES as Any[]).find((x:Any)=>x.id===link.b);return option?<button key={link.id} className="eu-edge-action" data-route={link.id} style={{left:(a.x+b.x)/2+'%',top:(a.y+b.y)/2+'%'}} aria-label={`铺设 ${link.a}—${link.b}：木材${link.wood}、钢材${link.steel}、金币${link.coins}`} title={`${link.a}—${link.b}：木材${link.wood}、钢材${link.steel}、金币${link.coins}`} onClick={()=>act(option.id)}><span aria-hidden="true">+</span></button>:null;})}
  {RAIL_CITIES.map((city:Any)=><div key={city.id} className="eu-city" style={{left:city.x+'%',top:city.y+'%'}} title={city.name}><b>{city.id}</b><span>{city.name}</span></div>)}
 </div><div className="eu-map-legend">{game.players.map((p:Any,i:number)=><span key={p.id}><i style={{background:colors[i]}}/>{p.name} · 起点 {p.home}</span>)}</div></section>;
}
export default function EuroPlay({kind}:{kind:'guild'|'rail'}){
 const info=meta[kind],Icon=info.Icon,id=kind==='guild'?'guild-workshop':'valley-rail';
 const controls=useQuickRoom(id),{room,busy}=controls,game=room?.game,myId=room?.myId;
 const me=game?.players.find((p:Any)=>p.id===myId),actor=game?euroActor(game):null;
 const options=game&&!busy&&!room.membership?.away?euroOptions(game,myId):[],ranked=game?euroScore(game):[];
 const act=(id:string)=>controls.write('action',{action:{id}});
 const guide=<details className="entry-guide"><summary>玩法</summary><p>{kind==='guild'?'每轮派出 3 名工人，建造工坊，完成城镇委托。':'每轮执行 2 次行动，铺设铁路并向连通的城市运货。'}</p></details>;
 useGameAwards(id,game,room?.code,!busy);
 return <main className={'eu-page '+kind}><header className="eu-hero"><div className="eu-hero-icon"><Icon size={30}/></div><div><h1>{info.name}</h1><p>{info.description}</p></div></header>
 <QuickRoomControls state={controls} guide={guide}/>
 {game&&<><SeatOverview snapshot={{...room,game:{...game,currentPlayer:actor}}}/>
 <div className="eu-status"><div><small>轮次</small><strong>{game.round} / {game.maxRounds}</strong></div><div><small>轮到谁</small><strong>{game.phase==='finished'?'对局结束':game.players[game.turn].name}</strong></div><div><small>我的分数</small><strong>{me.vp+(kind==='guild'?me.knowledge*2:0)}</strong></div></div>
 <div className="eu-layout"><div className="eu-main">{kind==='guild'?<><GuildSeats game={game}/><GuildBoard game={game} me={me} options={options} mine={actor===myId} busy={busy} act={act}/></>:<RailBoard game={game} options={options} act={act}/>}
 <section className="eu-panel eu-actions"><div className="eu-section-heading"><div><span className="eu-overline">YOUR MOVE</span><h2>{game.phase==='finished'?'最终排名':actor===myId?'选择一项行动':'等待对手行动'}</h2></div><p>{game.phase==='playing'?`本轮还可行动 ${game.actionsPerRound-game.placed[myId]} 次。灰色行动暂不可执行。`:''}</p></div>
 {game.phase==='finished'?<div className="eu-ranking">{game.ranking.map((p:Any,i:number)=><div key={p.id}><b>{i+1}. {p.name}</b><strong>{p.score} 分</strong><span>金币 {p.coins}</span></div>)}</div>:<div className="eu-action-groups">{[
  {title:'获取资源',items:options.filter((o:Any)=>o.type==='gather'||o.type==='mint'||o.type==='rest')},
  {title:kind==='guild'?'建设与研习':'铺设铁路',items:options.filter((o:Any)=>o.type==='build'||o.type==='study')},
  {title:kind==='guild'?'交付委托':'送货得分',items:options.filter((o:Any)=>o.type==='contract'||o.type==='deliver')},
 ].map(group=><div key={group.title}><h3>{group.title}</h3><div>{group.items.length?group.items.map((o:Any)=><button key={o.id} onClick={()=>act(o.id)}>{o.label}</button>):<span className="eu-none">暂无可执行行动</span>}</div></div>)}</div>}</section></div>
 <aside className="eu-sidebar"><section className="eu-panel"><div className="eu-section-heading"><h2>我的物资</h2></div><div className="eu-resources"><Resource name="coins" value={me.coins}/>{Object.entries(me.goods).map(([good,value])=><Resource key={good} name={good} value={Number(value)}/>)}{kind==='guild'&&<Resource name="knowledge" value={me.knowledge}/>}</div></section><section className="eu-panel"><h2>玩家与分数</h2><div className="eu-players">{ranked.map((p:Any)=>{const seat=game.players.find((x:Any)=>x.id===p.id),i=game.players.indexOf(seat);return <div key={p.id} data-player-id={p.id} style={{borderLeftColor:colors[i]}}><b>{p.name}{p.id==='human'?'（你）':''}</b><strong>{p.score} 分</strong><small>金币 {p.coins}{kind==='guild'?` · 工坊 ${seat.workshops.length}`:` · 线路 ${Object.values(game.links).filter(x=>x===p.id).length}`}</small></div>;})}</div></section></aside></div><details className="eu-panel eu-log game-history"><summary>对局记录</summary><div>{[...game.log].reverse().map((line:Any,i:number)=><p key={i}>第 {line.round} 轮 · {line.text}</p>)}</div></details></>}
 </main>;
}
