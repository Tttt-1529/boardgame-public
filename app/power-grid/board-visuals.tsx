'use client';
import {useId,useRef,useEffect,useLayoutEffect,useMemo,useState} from 'react';
import {MapLandscape,HousePiece} from './network-art';
import {CitySeal,cityLandmark} from './city-seals';
import type {HouseTier} from './company-houses';
import {citySlots,HOUSE_PRICES} from '../../engine/power-grid/city-slots.mjs';
import clubCrests from './club-crests.json';
import {fitNetwork,routeBadge} from './map-layout.mjs';
import './network-art.css';
import './city-popover.css';
import './resource-art.css';
import {cityPopoverPosition} from './city-popover-position.mjs';
import {House, Leaf} from 'lucide-react';
import {NAMES, PLANTS, REGIONS, RESOURCES, REFILL} from '../../engine/power-grid/data.mjs';
import {mapData,mapRefill} from '../../engine/power-grid/maps.mjs';
import {buildCost, resourcePrice} from '../../engine/power-grid/game.mjs';
import {mapDiagram, resourceSlots, resourcePreviewSlots} from '../../engine/power-grid/presentation.mjs';
type Any = any;
const names = NAMES as Any, plants = PLANTS as Any;
const colors = ['#c34632','#2176bd','#ad7710','#8360b0','#25845d','#454952'];
function ResourceArtwork({type}: {type:typeof paintedFuels[number]}) {
  return <svg className="pg-resource-art" viewBox="0 0 64 64" aria-hidden="true">
    <image data-pg-fuel-art={type} href={`/power-grid-studio/resources-v1/${type}.webp`} width="64" height="64"/>
  </svg>;
}

const paintedFuels = ['coal','oil','garbage','uranium'] as const;
function isPaintedFuel(type:string):type is typeof paintedFuels[number] {
  return paintedFuels.some(fuel=>fuel===type);
}

export function FuelIcon({type, empty=false, preview=false, spent=false}: {type:string; empty?:boolean; preview?:boolean; spent?:boolean}) {
  if (type === 'hybrid') return <span className="pg-fuel-token hybrid" aria-hidden="true"><ResourceArtwork type="coal"/><span>/</span><ResourceArtwork type="oil"/></span>;
  return <span className={'pg-fuel-token '+type+(empty?' empty':'')+(preview?' preview':'')+(spent?' spent':'')} aria-hidden="true">
    {isPaintedFuel(type)?<ResourceArtwork type={type}/>:<Leaf/>}
  </span>;
}

export function PlantArtwork({id}: {id:number}){const c=plants[id],kind=c.type,n=id%3+1;return <svg className="pg-plant-art" viewBox="0 0 180 80" aria-hidden="true"><path d="M0 68Q46 51 90 64T180 62V80H0Z" fill="#b7cfbd"/><path d="M0 38Q53 16 98 35T180 28V65H0Z" fill="#dde9df"/>{kind==='green'?<><circle cx="147" cy="18" r="11" fill="#f4cb6c"/>{[40,91,132].map((x,i)=><g key={x}><path d={`M${x} 66V${29+i*3}`} stroke="#426957" strokeWidth="3"/><path d={`m${x} ${29+i*3} -18 -6m18 6 13 -17m-13 17 4 20`} stroke="#578e78" strokeWidth="5" strokeLinecap="round"/></g>)}</>:kind==='uranium'?<><path d="M30 65Q40 46 34 23H69Q63 46 79 65ZM88 65Q101 43 95 17h36q-8 30 9 48Z" fill="#c7c8bc" stroke="#677a75" strokeWidth="2"/><path d="M45 15q-9-12 2-13m65 8q-9-12 3-16" fill="none" stroke="#fff" strokeWidth="8" opacity=".8"/><circle cx="111" cy="44" r="9" fill="#dfbb59"/><path d="m111 38-5 8h10Z" fill="#57635e"/></>:<><path d="M20 66V44l27-16v16l28-16v16l24-13v35Z" fill={kind==='garbage'?'#8aa382':kind==='oil'?'#a77660':kind==='hybrid'?'#969076':'#78888d'} stroke="#4c635b" strokeWidth="2"/>{Array.from({length:n},(_,i)=><g key={i}><path d={`M${103+i*18} 65V${20-i*4}h10v${45+i*4}Z`} fill="#8b8880" stroke="#54635c" strokeWidth="2"/><path d={`M${108+i*18} ${15-i*4}q-9-8 1-13`} fill="none" stroke="#fff" strokeWidth="7" opacity=".75"/></g>)}<path d="M30 51h8m13 0h8m14 0h8M30 59h8m13 0h8m14 0h8" stroke="#ffe3a0" strokeWidth="4"/>{kind==='oil'&&<path d="M139 65V45q9-12 20 0v20Z" fill="#b77c59" stroke="#685e51" strokeWidth="2"/>}{kind==='garbage'&&<path d="m140 59 8-13 9 13h-7m-9-3 7 10 9-6" fill="none" stroke="#507c56" strokeWidth="4"/>}</>}<path d="M12 69h156" stroke="#54715b" strokeWidth="3" strokeLinecap="round"/></svg>;}
export function Plant({id, small=false}:Any) {
  if(small)return <PlantBadge id={id}/>;
  const c = plants[id];
  const fuelText = c.fuel ? `${c.fuel} 份${names[c.type]}${c.type==='hybrid'?'（每份可选煤或油）':''}` : '无需燃料';
  return <div className={'pg-plant '+(small?'small':'')} data-fuel={c.type} data-pg-plant={id} role="group" aria-label={`${id} 号电厂：${fuelText}，供电 ${c.power} 城`}>
    <div className="pg-plant-title"><b>{id}</b><span>{names[c.type]}</span></div>
    <span className="pg-plant-portrait"><PlantArtwork id={id}/><img alt="" src={`/power-grid-studio/plants/${id}.webp`} onError={e=>{e.currentTarget.hidden=true;}}/></span><div className="pg-plant-fuels" title={fuelText}>{c.fuel ? Array.from({length:c.fuel},(_,i)=><FuelIcon key={i} type={c.type}/>) : <><FuelIcon type="green"/><span>无需燃料</span></>}</div>
    <div className="pg-plant-output"><span>供电</span><House aria-hidden="true"/><strong>× {c.power}</strong></div>
  </div>;
}

export function PlantBadge({id}: {id:number}) {
  const c=plants[id];
  return <span className="pg-plant-badge" data-fuel={c.type} title={`${id} 号 · ${names[c.type]}${c.fuel?` × ${c.fuel}`:' · 免燃料'} · 供电 ${c.power} 城`} aria-label={`${id} 号电厂，${names[c.type]}${c.fuel?`需 ${c.fuel} 份`:'无需燃料'}，供电 ${c.power} 城`}><b>{id}</b><span className="pg-badge-fuel"><FuelIcon type={c.type}/>{c.fuel>0&&<span>×{c.fuel}</span>}</span><strong>⚡{c.power}</strong></span>;
}

function PriceColumn({price, resources, purchased, preview, previewSlots,holes=[]}:Any) {
  const types = price > 8 ? ['uranium'] : RESOURCES;
  const highlighted=types.some(resource=>resource===preview?.resource&&resourceSlots(resource,resources[resource]).some((slot,index)=>slot.price===price&&slot.occupied&&previewSlots.has(index)));
  return <div className={'pg-price-column '+(price>8?'uranium-only':'')+(highlighted?' pending':'')}>
    <div className="pg-price-label"><b>{price}</b><span>元</span></div>
    {types.map(resource => {
      const slots = resourceSlots(resource, resources[resource]).map((slot:Any,index:number)=>({...slot,index,occupied:slot.occupied&&!holes.some((h:Any)=>h.resource===resource&&h.index===index)})).filter((slot:Any)=>slot.price===price);
      const count = slots.filter((slot:Any)=>slot.occupied).length;
      const bought = slots.filter((slot:Any)=>purchased.some((item:Any)=>item.resource===resource&&item.index===slot.index)).length;
      const pending=resource===preview?.resource?slots.filter((slot:Any)=>slot.occupied&&previewSlots.has(slot.index)).length:0;
      return <div key={resource} className={'pg-price-slots '+resource} role="group" aria-label={`${price} 元${names[resource]}：剩余 ${count}，待购买 ${pending}，你本轮已买 ${bought}`} title={`${names[resource]} · ${price} 元/份 · 余 ${count}${pending?` · 待购买 ${pending}`:''}${bought?` · 你已买 ${bought}`:''}`}>
        {slots.map((slot:Any)=><span key={slot.index} data-resource-slot={`${resource}:${slot.index}`} data-occupied={slot.occupied}><FuelIcon type={resource} empty={!slot.occupied} preview={slot.occupied&&resource===preview?.resource&&previewSlots.has(slot.index)} spent={!slot.occupied&&purchased.some((item:Any)=>item.resource===resource&&item.index===slot.index)}/></span>)}
      </div>;
    })}
  </div>;
}

export function ResourceMarket({g,myId,preview}:Any) {
  const purchased = g.resourcePurchases?.[myId]??[];
  const previewSlots=new Set<number>(preview?resourcePreviewSlots(preview.resource,g.resources[preview.resource],preview.quantity):[]);
  const previewCost=previewSlots.size?resourcePrice(g,preview.resource,preview.quantity):null;
  return <section className="pg-resource-board" aria-label="资源市场价格格">
    <div className="pg-resource-summary">{RESOURCES.map(r=><div key={r} data-pg-resource={r}><FuelIcon type={r}/><span><b>{names[r]}</b><small>余 {g.resources[r]} · {g.resources[r]?`最低 ${resourcePrice(g,r)} 元`:'售罄'}</small></span></div>)}</div>
    <div className="pg-price-track">
      <div className="pg-price-common">{[1,2,3,4,5,6,7,8].map(price=><PriceColumn key={price} price={price} resources={g.resourcePresentation?.stocks??g.resources} holes={g.resourcePresentation?.holes??[]} purchased={purchased} preview={preview} previewSlots={previewSlots}/>)}</div>
      <div className="pg-price-high"><span className="pg-uranium-caption">铀专用</span><div>{[10,12,14,16].map(price=><PriceColumn key={price} price={price} resources={g.resources} purchased={purchased} preview={preview} previewSlots={previewSlots}/>)}</div></div>
    </div>
    <p className="pg-market-key" role="status">{previewCost!==null?`金色＝待购 ${names[preview.resource]} ${preview.quantity} 份，合计 ${previewCost} Elektro；确认后这些格子变暗。`:'金色＝当前待购资源；实心＝在售，灰格＝本轮已买，空槽＝已售出。'}</p>
    <table className="pg-refill"><caption>{g.players.length} 人局 · 每轮发电结算后补货（供应池不足时少补）</caption><thead><tr><th>阶段</th>{RESOURCES.map(r=><th key={r}>{names[r]}</th>)}</tr></thead><tbody>{(mapRefill(g.map) as Any)[g.players.length].map((row:number[],i:number)=><tr key={i} className={g.step===i+1?'current':''}><th>{i+1}{g.step===i+1?' · 当前':''}</th>{row.map((n,j)=><td key={j}>+{n}</td>)}</tr>)}</tbody></table>
  </section>;
}

export function MapBoard({g,p,selected,onSelect,arrivalHandled=false,onBuild,onUndo,undo,canBuild=false,busy=false,cue,fullscreen=false,preview=false,toolbar,onOpenFullscreen,onCloseFullscreen,buildReceipt}:Any) {
  const container=useRef<HTMLDivElement>(null),popover=useRef<HTMLDivElement>(null),launch=useRef<HTMLButtonElement>(null),mapClose=useRef<HTMLButtonElement>(null),[size,setSize]=useState({width:0,height:0}),[opened,setOpened]=useState(false),[anchor,setAnchor]=useState({left:12,top:12}),lastDrag=useRef(0);
  const [zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0}),drag=useRef<any>(null),dragged=useRef(false);
  useLayoutEffect(()=>{
    const node=container.current;
    if(!node)return;
    const update=()=>{
      const {clientWidth:width,clientHeight:height}=node;
      if(width&&height)setSize(old=>old.width===width&&old.height===height?old:{width,height});
    };
    update();
    const observer=new ResizeObserver(update);
    observer.observe(node);
    return ()=>observer.disconnect();
  },[fullscreen,preview]);
  const aspect=size.height?size.width/size.height:1.5;
  const china=g.map==='china',mapName=china?'中国':g.map==='north-america'?'北美':'德国';
  const regionKey=g.regions.join(',');
  const diagram=useMemo(()=>fitNetwork(mapDiagram(regionKey.split(','),g.map),aspect),[regionKey,g.map,aspect]);
  const cities=diagram.cities as Any[],regions=mapData(g.map).regions;
  const artId='pg'+useId().replace(/[^a-zA-Z0-9]/g,''),ownership=new Set<string>(g.players.flatMap((o:Any)=>o.cities.map((c:string)=>o.id+':'+c))),previous=useRef(ownership);
  useEffect(()=>{previous.current=ownership;},[g]);
  const selectedCity=cities.find(c=>c.id===selected),quote=selectedCity?buildCost(g,p,selected):null;
  const landmark=selectedCity?cityLandmark(g.map,selectedCity.id):undefined;
  type Club={name:string;source:string};
  const clubs=(clubCrests as Record<string,Record<string,Club>>)[g.map]??{};
  const selectedClub=selectedCity?clubs[selectedCity.id]:undefined;
  const crestPath=(id:string)=>`/power-grid-studio/club-crests/${g.map}/${id}.webp`;
  const route=new Set<string>(),quotePath=quote?.path??[];
  for(let i=1;i<quotePath.length;i++)route.add([quotePath[i-1],quotePath[i]].sort().join(':'));
  const onRoute=(a:string,b:string)=>route.has([a,b].sort().join(':'));
  const path:string[]=cue?.kind==='build'?cue.path:[];
  const hops=Math.max(0,path.length-1);
  const wireBeat=Math.min(155,475/Math.max(1,hops));
  const wireTravel=Math.max(140,wireBeat*1.28);
  const houseDelay=hops?Math.max(290,(hops-1)*wireBeat+wireTravel-42):120;
  const routeIndex=(a:string,b:string)=>path.findIndex((from,i)=>i+1<path.length&&((from===a&&path[i+1]===b)||(from===b&&path[i+1]===a)));
  const lit=new Set<string>(cue?.kind==='power'?cue.lit:[]);
  const width=132,height=76;
  const [vx,vy,vw,vh]=diagram.viewBox.split(' ').map(Number),zw=vw/zoom,zh=vh/zoom,px=Math.max(-(vw-zw)/2,Math.min((vw-zw)/2,pan.x)),py=Math.max(-(vh-zh)/2,Math.min((vh-zh)/2,pan.y));
  const lastFullscreen=useRef(false);
  useLayoutEffect(()=>{
    if(fullscreen&&!lastFullscreen.current)mapClose.current?.focus({preventScroll:true});
    if(preview&&lastFullscreen.current)launch.current?.focus({preventScroll:true});
    lastFullscreen.current=fullscreen;
  },[fullscreen,preview]);
  useLayoutEffect(()=>{setOpened(false);},[buildReceipt]);
  const cameraMode=useRef('');
  const fitScale=size.width&&size.height?Math.min(size.width/vw,size.height/vh):1;
  const readableZoom=Math.max(1,Math.min(3,Math.ceil(1.18/fitScale)/2));
  const centerCity=(city:Any)=>setPan({x:city.x-(vx+vw/2),y:city.y-(vy+vh/2)});
  const buildTarget=fullscreen&&cue?.kind==='build'?cue.city:null;
  useLayoutEffect(()=>{
    const board=container.current;
    if(!size.width||!board||board.clientWidth!==size.width||board.clientHeight!==size.height)return;
    const mode=fullscreen?(size.width<760||size.height<460?'detail':'full'):preview?'preview':'table';
    if(cameraMode.current===mode)return;
    cameraMode.current=mode;
    setOpened(false);
    const minimum=mode==='detail'?readableZoom:1;
    setZoom(minimum);
    if(minimum>1&&selectedCity)centerCity(selectedCity);
    else setPan({x:0,y:0});
  },[fullscreen,preview,size,vw,vh,vx,vy,selectedCity]);
  useLayoutEffect(()=>{
    if(!fullscreen||zoom===1)return;
    const target=cities.find(c=>c.id===(buildTarget??selected));
    if(!target)return;
    const minX=vx+(vw-zw)/2+px,minY=vy+(vh-zh)/2+py;
    if(target.x-width/2<minX||target.x+width/2>minX+zw||target.y-height/2<minY||target.y+height/2>minY+zh)centerCity(target);
    // Focus follows a newly chosen city or a confirmed build. Dragging leaves the camera where the player puts it.
  },[fullscreen,selected,buildTarget]);
  const adjustZoom=(value:number)=>{
    const next=Math.max(1,Math.min(3,value));
    setZoom(next);
    if(next===1||!fullscreen)setPan({x:0,y:0});
  };
  function focusCity(){
    if(!selectedCity)return;
    setZoom(value=>Math.max(2,value,fullscreen&&size.width<760?readableZoom:1));
    centerCity(selectedCity);
  }
  useLayoutEffect(()=>{if(!opened)return;const element=container.current;if(!element)return;const update=()=>{const city=element.querySelector('[data-city-id="'+selected+'"]');if(!city)return;const bounds=element.getBoundingClientRect(),rect=city.getBoundingClientRect(),w=popover.current?.offsetWidth??Math.min(244,bounds.width-16),h=popover.current?.offsetHeight??200;setAnchor(cityPopoverPosition(bounds,rect,{width:w,height:h},{width:innerWidth,height:innerHeight}));};update();const observer=new ResizeObserver(update);observer.observe(element);window.addEventListener('resize',update);window.addEventListener('scroll',update,{passive:true});return()=>{observer.disconnect();window.removeEventListener('resize',update);window.removeEventListener('scroll',update);};},[opened,selected,aspect,zoom,px,py,p.cash,quote?.total]);
  return <>
    {!preview&&<div className="pg-map-toolbar">{toolbar}<div className="pg-map-controls" role="group" aria-label="地图缩放"><button type="button" onClick={focusCity} disabled={!selectedCity}>聚焦城市</button><button aria-label="缩小地图" disabled={zoom===1} onClick={()=>adjustZoom(zoom-.5)}>−</button><button onClick={()=>adjustZoom(1)} title="恢复全图">{fullscreen||zoom===1?'全图':Math.round(zoom*100)+'%'}</button><button aria-label="放大地图" disabled={zoom===3} onClick={()=>adjustZoom(zoom+.5)}>＋</button>
      {fullscreen&&<button ref={mapClose} type="button" className="pg-map-close" aria-label="退出地图全屏" title="退出地图全屏" onClick={onCloseFullscreen}>×</button>}
    </div></div>}
    <div className="pg-map-preview-container">
    <div className="pg-map-scroll" data-map-zoomed={zoom>1} data-map-fullscreen={fullscreen||undefined} data-map-preview={preview||undefined} inert={preview||undefined} aria-hidden={preview||undefined} data-map-theme="dispatch-chart" data-map-edition={g.map} ref={container}><svg className={'pg-map '+(china?'pg-map-china':'')} viewBox={`${vx+(vw-zw)/2+px} ${vy+(vh-zh)/2+py} ${zw} ${zh}`} preserveAspectRatio="xMidYMid meet" aria-label={`${mapName}城市网络，连线数字为连接费用，点击城市查看详情${zoom>1?'；已放大，可拖动查看':''}`} role="group" tabIndex={0}
      onPointerDown={e=>{if(!preview&&zoom>1){dragged.current=false;drag.current={x:e.clientX,y:e.clientY,px,py};}}}
      onPointerMove={e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;if(Math.hypot(dx,dy)>5){dragged.current=true;lastDrag.current=Date.now();e.currentTarget.setPointerCapture(e.pointerId);const scale=e.currentTarget.getScreenCTM()?.a||1;setPan({x:drag.current.px-dx/scale,y:drag.current.py-dy/scale});}}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onClickCapture={e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false;}}}
      onKeyDown={e=>{if(e.target!==e.currentTarget||zoom===1)return;const delta:{[key:string]:number[]}={ArrowLeft:[-50,0],ArrowRight:[50,0],ArrowUp:[0,-50],ArrowDown:[0,50]};if(delta[e.key]){e.preventDefault();const [x,y]=delta[e.key];setPan({x:px+x,y:py+y});}}}>
      <MapLandscape map={g.map} cities={cities} regions={regions} viewBox={diagram.viewBox} mapTransform={diagram.mapTransform} id={artId}/>
      {diagram.labels.map(({a,b,w,path:d,reversePath}:Any)=>{
        const ca=cities.find(c=>c.id===a),cb=cities.find(c=>c.id===b),highlight=onRoute(a,b);
        const routeStep=routeIndex(a,b);
        const travel=routeStep>=0&&path[routeStep]===b?reversePath:d;
        const timing={animationDelay:(routeStep*wireBeat)+'ms',animationDuration:wireTravel+'ms'};
        return <g key={a+b} data-grid-wire={a+':'+b}>
          <title>{ca.name} — {cb.name}：{w} 元</title>
          <g className={highlight?'pg-route-pipe route-active':'pg-route-pipe'} aria-hidden="true">
            <path d={d} className="pg-route-shadow"/><path d={d} className="pg-route-line"/><path d={d} className="pg-route-spine"/>
          </g>
          {routeStep>=0&&<g key={cue.id} data-pg-route-step={routeStep}>
            <path d={travel} pathLength="1" fill="none" className="pg-grid-pulse-line" style={timing}/>
            <path d={travel} pathLength="1" fill="none" className="pg-grid-moving-charge" style={timing}/>
          </g>}
        </g>;
      })}
      {diagram.labels.map(({a,b,w,x,y,inline}:Any)=>{
        const highlight=onRoute(a,b);
        return <g key={a+b} data-route-cost={w} data-route-fit={inline?'inline':'tight'} className={'pg-route-cost '+(highlight?'route-active':'')}>
          <title>{cities.find(c=>c.id===a)?.name} — {cities.find(c=>c.id===b)?.name}：连接费 {w} 元</title>
          <rect x={x-routeBadge.x} y={y-routeBadge.y} width={routeBadge.x*2} height={routeBadge.y*2} rx="4"/>
          <text x={x} y={y+.6} textAnchor="middle" dominantBaseline="central">{w}</text>
        </g>;
      })}
      {cities.map(c=>{
        const arrival=cue?.kind==='build'&&cue.city===c.id?cue.actor:null;
        const slots=citySlots(g,c);
        if(arrival&&!slots.some((p:Any)=>p?.id===arrival)){
          const available=cue.slot??slots.indexOf(null);
          if(available>=0&&!slots[available])slots[available]=g.players.find((p:Any)=>p.id===arrival);
        }
        const owners=slots.filter(Boolean),club=clubs[c.id];
        const cost=buildCost(g,p,c.id),region=regions.find(r=>r.id===c.region),active=selected===c.id;
        const cityMark=cityLandmark(g.map,c.id);
        return <g key={c.id} data-city-id={c.id} style={arrival?{'--house-delay':houseDelay+'ms'} as React.CSSProperties:undefined} data-network-signal={lit.has(c.id)?'powered':cue?.kind==='build'&&cue.city===c.id?'connected':undefined} role="button" tabIndex={0} aria-pressed={active} aria-label={`${c.name}，${owners.length} 家公司${cost?`，建设费用 ${cost.total}`:'，不可建设'}`} onClick={()=>{if(!preview){onSelect(c.id);setOpened(true);}}} onDoubleClick={e=>{e.preventDefault();e.stopPropagation();if(canBuild&&!busy&&cost&&cost.total<=p.cash&&Date.now()-lastDrag.current>500)onBuild?.(c.id);}} onKeyDown={e=>{if(!preview&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onSelect(c.id);setOpened(true);}}} className={'pg-city '+(active?'suggested':'')}>
          <title>{c.name} · {region?.name}{club?' · '+club.name:''}{cityMark?' · '+cityMark[0]:''}{active&&cost?` · 推荐建设 ${cost.total} 元`:''}</title>
          <rect className="pg-city-plaque" x={c.x-width/2} y={c.y-height/2} width={width} height={height} rx={china?10:12} fill={active?'#fff0b5':'#fff'} stroke={active?'#b57400':region?.color} strokeWidth={active?3:2}/>
          {club?<image href={crestPath(c.id)} x={c.x-57} y={c.y-34} width="24" height="24" data-club-crest={club.name} aria-hidden="true"/>:
            <g transform={`translate(${c.x-55} ${c.y-32}) scale(.68)`}><CitySeal map={g.map} id={c.id} color={region?.color}/></g>}
          <text className="pg-city-name" x={c.x+12} y={c.y-16} fontSize={c.name.length>6?11.5:c.name.length>5?13.5:16} textAnchor="middle">{c.name}</text>
          <path className="pg-city-slot-rule" d={'M'+(c.x-57)+' '+(c.y-4)+'h114'} stroke="#c6b788" strokeWidth="1"/>
          {HOUSE_PRICES.map((price,i)=>{
            const owner=slots[i],x=c.x-37+i*37;
            const index=owner?g.players.findIndex((p:Any)=>p.id===owner.id):-1;
            const arriving=owner&&arrival===owner.id&&!owner.cities.includes(c.id);
            return <g key={price} data-house-slot={price} data-house-owner={owner?.id}>
              {owner?<HousePiece key={owner.id} x={x} y={c.y+15} tier={(i+1) as HouseTier} variant={index} color={colors[index]}
                energized={lit.has(c.id)&&owner.id===cue?.actor} newlyBuilt={arriving||(!arrivalHandled&&!previous.current.has(owner.id+':'+c.id))}
                name={owner.name+' · '+c.name+'的房屋 · '+price+' 元'}/>:
              <rect className="pg-empty-foundation" aria-hidden="true" x={x-14} y={c.y+3} width="28" height="20" rx="3"
                fill="#e3ddc7" stroke="#c4b896" strokeDasharray="2 2" opacity={i<g.step?.85:.4}/>}
              <text className="pg-house-price" x={x} y={c.y+34} textAnchor="middle" data-slot-open={i<g.step||!!owner}>{price}</text>
            </g>;
          })}
        </g>;
      })}
    </svg>{!preview&&opened&&selectedCity&&<div ref={popover} role="dialog" aria-label={selectedCity.name+'建设'} className="pg-city-popover" data-city={selectedCity.id} data-quote={fullscreen||undefined} style={anchor} onKeyDown={e=>{if(e.key==='Escape')setOpened(false);}}>
      <div className="pg-city-popover-heading"><strong>{selectedCity.name}</strong><button type="button" aria-label="关闭城市操作" onClick={()=>setOpened(false)}>×</button></div>
      {selectedClub&&<div className="pg-city-landmark pg-city-club"><img src={crestPath(selectedCity.id)} alt="" width="27" height="27"/><span>{selectedClub.name}</span></div>}
      {landmark&&<div className="pg-city-landmark"><svg viewBox="-3 -4 38 32" width="31" height="28" aria-hidden="true"><CitySeal map={g.map} id={selectedCity.id} color={regions.find(r=>r.id===selectedCity.region)?.color}/></svg><span>{landmark[0]}</span></div>}
      <dl><div><dt>建设总费用</dt><dd data-build-required>{quote?quote.total:g.players.some((o:Any)=>o.id===p.id&&o.cities.includes(selectedCity.id))?'已建设':'不可建设'}</dd></div><div><dt>{quote?'建后余额':'剩余资金'}</dt><dd data-build-remaining className={quote&&p.cash<quote.total?'insufficient':''}>{p.cash-(quote?.total??0)}</dd></div></dl>
      {(!fullscreen||quote)&&<p className="pg-city-price-detail">{!fullscreen&&`当前资金 ${p.cash} 元`}{!fullscreen&&quote?' · ':''}{quote&&`建房 ${quote.house} ＋ 连接 ${quote.connection}`}</p>}
      {!canBuild&&<p className="pg-city-availability">{g.phase==='building'?'等待轮到你建设':'当前不是建设阶段'}</p>}
      <div className="pg-city-popover-actions"><button type="button" className="pg-city-build" disabled={!canBuild||busy||!quote||quote.total>p.cash} onClick={()=>onBuild?.(selectedCity.id)}>修建</button><button type="button" disabled={busy||!undo?.available} onClick={()=>onUndo?.()}>撤回</button></div>
    </div>}</div>
      {preview&&<button ref={launch} type="button" className="pg-map-launch" onClick={onOpenFullscreen}>
        <span>打开建设地图 <span aria-hidden="true">↗</span></span>
      </button>}
    </div>
    <div className="pg-map-detail" aria-live="polite">{selectedCity ? <><strong>{selectedCity.name}</strong><span>{regions.find(r=>r.id===selectedCity.region)?.name} · {quote?`建城 ${quote.house} ＋ 连接 ${quote.connection} ＝ ${quote.total} 元`:'当前不可建设'}{quote&&quote.path.length>1?` · 路径：${quote.path.map((id:string)=>cities.find(c=>c.id===id)?.name).join(' → ')}`:''}</span></> : <span>点击城市查看名称、最低路径与建设费用</span>}</div>
  </>;
}
