import{Food,ProductIcon,DiningSymbol,PRODUCT_LABELS}from'./fcm-life/product-art';
'use client';
import { DoorOpen, Mailbox, Plane as PlaneIcon, Presentation, RadioTower } from 'lucide-react';
import { entrances } from '../engine/board.mjs';
import { PRODUCT_NAMES } from '../engine/catalog.mjs';

export const PLAYER_COLORS=['#c74331','#2d7891','#b58b2d','#7661a1','#3b8562'];
export const MEDIA:any={billboard:{name:'广告牌',Icon:Presentation,ink:'#623f24',paper:'#fff2ce'},mailbox:{name:'邮箱',Icon:Mailbox,ink:'#175b71',paper:'#e0f3f7'},radio:{name:'广播',Icon:RadioTower,ink:'#623975',paper:'#f1e7f7'},airplane:{name:'飞机',Icon:PlaneIcon,ink:'#244f81',paper:'#e7effa'}};
const P=PRODUCT_LABELS;
export const campaignTime=(m:any)=>m.eternal?'∞ 永久':`剩 ${m.remaining} 轮`;
const nameWidth=(s:string)=>Array.from(s).reduce((n,c)=>n+(/[^\x00-\x7f]/.test(c)?2:1),0);
function mapName(name:string,max=10){
 if(nameWidth(name)<=max)return name;
 let out='';for(const c of name){if(nameWidth(out+c)>max-2)break;out+=c;}return out+'…';
}
const ownerInfo=(game:any,m:any)=>{const i=game?.players.findIndex((p:any)=>p.id===m.owner)??-1,name=i<0?'未知玩家':game.players[i].name;return {color:PLAYER_COLORS[i]??'#566b64',short:mapName(name),name};};
export const campaignDescription=(game:any,m:any)=>`#${m.id} ${MEDIA[m.kind].name} · ${P[m.product]} · ${campaignTime(m)} · ${ownerInfo(game,m).name}`;

export function RestaurantToken({p,r,index}:any){
 const doors=entrances(p,r),drive=doors.length===4,name=mapName(p.name),label=`餐厅 · ${p.name} · ${r.open?'营业中':'即将开业'} · ${drive?'经理在岗，四角均为入口':'黄色门标为入口'}`;
 return <g aria-label={label} className="restaurant-token" data-building-kind="restaurant"><title>{label}</title>

  <g transform={`translate(${r.x*32} ${r.y*32})`} opacity={r.open?1:.55}>
   <rect x="2" y="3" width="60" height="59" rx="7" fill="#f7edcd" stroke={PLAYER_COLORS[index]} strokeWidth="2" strokeDasharray={r.open?undefined:'4 3'}/>
   <path d="M6 23h52v34H6Z" fill="#ecdcb5" stroke="#9d9e7e" strokeWidth=".8"/>
   <rect x="5" y="5" width="54" height="18" rx="3" fill="#405c55" stroke={PLAYER_COLORS[index]} strokeWidth="1.5"/>
   <rect x="7" y="7" width="50" height="14" rx="2" fill={PLAYER_COLORS[index]}/>
   <path d="M10 10v7m-2-7v3h4v-3m38 0v7m-2-7q-3 4 0 4" stroke="#fff0c8" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
   <circle cx="32" cy="14" r="9" fill="#fff5d5" stroke="#e8c784" strokeWidth="1"/><DiningSymbol x={32} y={14} size={14}/>
   <path d="M4 24h56l-3 8H7Z" fill="#fff5d4" stroke="#8e977e" strokeWidth=".8"/>
   {[7,19,31,43].map(x=><path key={x} d={`M${x} 24h6l-1 8h-6Z`} fill={PLAYER_COLORS[index]}/>)}
   <rect x="7" y="32" width="50" height="10" rx="2" fill="#fff6df" stroke={PLAYER_COLORS[index]} strokeWidth=".6"/>
   <text x="32" y="40" textAnchor="middle" fill={PLAYER_COLORS[index]} fontSize={nameWidth(name)>8?7.5:9} fontWeight={800}>{name}</text>
   <path d="M9 44h16v12H9Zm30 0h16v12H39Z" fill="#7db0b4" stroke="#fff5dc" strokeWidth="1.5"/><path d="m12 45 8 9m22-9 8 9" stroke="#d8f0e1" strokeWidth="1" opacity=".65"/>
   <rect x="28" y="43" width="8" height="14" rx="1" fill="#4a7976" stroke="#e6dec1" strokeWidth="1"/><path d="M34 48v4" stroke="#f9d379" strokeWidth="1.3"/>
   <path d="M26 58h12" stroke="#bbbea4" strokeWidth="2"/>
  </g>
  {doors.map(([x,y]:number[])=>{const dx=x===r.x?4:9,dy=y===r.y?4:9;return <g key={`${x},${y}`} aria-label={`入口格 ${x},${y}`} data-entrance={`${x},${y}`}>
   <rect x={x*32+dx} y={y*32+dy} width={19} height={19} rx={3} fill="#ffe19a" stroke="#422d11" strokeWidth={1.7}/>
   <DoorOpen x={x*32+dx+2} y={y*32+dy+2} width={15} height={15} color="#422d11" strokeWidth={2.3}/>
  </g>;})}
 </g>;
}

export function CampaignToken({game,m}:any){
 const {Icon,ink,paper}=MEDIA[m.kind],owner=ownerInfo(game,m);
 let x:number,y:number,w:number,h:number;
 if(m.kind==='airplane'){const row=m.axis==='row';x=row?-2:m.start;y=row?m.start:-2;w=row?2:m.width;h=row?m.width:2;}
 else {if(!m.cells?.length)return null;x=Math.min(...m.cells.map((c:number[])=>c[0]));y=Math.min(...m.cells.map((c:number[])=>c[1]));w=Math.max(...m.cells.map((c:number[])=>c[0]))-x+1;h=Math.max(...m.cells.map((c:number[])=>c[1]))-y+1;}
 const W=w*32,H=h*32,tiny=w===1&&h===1,flat=h===1&&!tiny,tall=w===1&&h>1;
 const term=m.eternal?'∞':`${m.remaining}轮`,title=campaignDescription(game,m);
 return <g transform={`translate(${x*32} ${y*32})`} aria-label={title} className={`campaign-token campaign-${m.kind}`} data-campaign={m.id}>
  <title>{title}</title>
  <rect x={2} y={2} width={W-4} height={H-4} rx={m.kind==='mailbox'?Math.min(10,(W-4)/2):3} fill={paper} stroke={owner.color} strokeWidth={2.5}/>
  {m.cells?.map(([cx,cy]:number[])=> <rect key={`${cx},${cy}`} x={(cx-x)*32+2} y={(cy-y)*32+2} width={28} height={28} fill="none" stroke={ink} strokeOpacity={.12}/>)}
  <Icon x={tiny||tall?4:6} y={4} width={tiny||tall?10:flat?15:16} height={tiny||tall?10:flat?15:16} color={ink} strokeWidth={2}/>
  <text x={flat?6:W-5} y={flat?28:tiny||tall?11:13} textAnchor={flat?'start':'end'} fill={ink} fontSize={tiny||tall||flat?7:9} fontWeight={700}>#{m.id}</text>
  <Food kind={m.product} x={flat?34:W/2} y={tiny?19:flat?13:tall?H/2:H/2-1} size={tiny?11:flat?17:tall?18:Math.min(30,H*.43,W*.43)}/>
  <text x={W/2} y={tiny?28:flat?28:H-17} textAnchor="middle" fill={ink} fontSize={tiny?7.5:flat?8:10} fontWeight={650}>{tiny||flat||tall?term:campaignTime(m)}</text>
  {!tiny&&<text x={flat?W-5:W/2} y={H-5} textAnchor={flat?'end':'middle'} fill={owner.color} fontSize={flat?7:9} fontWeight={750}>{mapName(owner.name,flat?4:tall?4:10)}</text>}
 </g>;
}

export function CampaignLegend({game}:any){
 if(!game?.campaigns.length)return null;
 return <section className="campaign-legend" aria-label="地图广告信息"><h3>地图上的广告 <small>边框颜色表示所属餐厅</small></h3><div className="campaign-legend-grid">
  {[...game.campaigns].sort((a:any,b:any)=>a.id-b.id).map((m:any)=>{const {Icon,name,ink,paper}=MEDIA[m.kind],owner=ownerInfo(game,m);return <article key={m.id} className="campaign-key" style={{borderLeftColor:owner.color}}>
   <span className="campaign-key-icon" style={{background:paper,color:ink}}><Icon size={25}/></span><div><b className="fcm-product-line" title={campaignDescription(game,m)}>#{m.id} {name} <ProductIcon kind={m.product} size={26}/></b><p>{campaignTime(m)} · <span style={{color:owner.color}}>{owner.name}</span></p></div>
  </article>;})}
 </div></section>;
}
