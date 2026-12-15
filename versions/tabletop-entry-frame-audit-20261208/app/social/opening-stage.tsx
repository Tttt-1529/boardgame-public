import {useCallback,useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {ROLE_TRAVEL_MS,ROLE_LIFT_MS,ROLE_FLIP_MS,ROLE_READ_MS,ROLE_RETURN_MS,roleArrival} from '../../social/role-deal.mjs';
import {CheeseDie,pips,dieLandMs} from './cheese-die-canvas';
import {RoleArt} from './role-art-v6';
import './opening-stage.css';

function useSeatOffsets(ids:string[],anchorSelector?:string,seatSelector='.seat-face'){
 const ref=useRef<HTMLDivElement>(null);
 const [offsets,setOffsets]=useState<Record<string,[number,number]>>({});
 const [anchor,setAnchor]=useState<[number,number]>([0,0]);
 const signature=ids.join('|');
 useLayoutEffect(()=>{
  const stage=ref.current;
  if(!stage)return;
  const seats=ids.map(id=>[id,document.querySelector('[data-player-id="'+CSS.escape(id)+'"] '+seatSelector)] as const);
  const locate=()=>{
   const center=stage.getBoundingClientRect(),next:Record<string,[number,number]>={};
   for(const [id,seat] of seats){
    const box=seat?.getBoundingClientRect();
    if(box)next[id]=[box.left+box.width/2-center.left-center.width/2,box.top+box.height/2-center.top-center.height/2];
   }
   setOffsets(next);
   if(anchorSelector){
    const box=stage.querySelector(anchorSelector)?.getBoundingClientRect();
    if(box)setAnchor([box.left+box.width/2-center.left-center.width/2,box.top+box.height/2-center.top-center.height/2]);
   }
  };
  locate();
  const observer=new ResizeObserver(locate);
  observer.observe(stage);
  for(const [,seat] of seats)if(seat)observer.observe(seat);
  window.addEventListener('resize',locate);
  return()=>{observer.disconnect();window.removeEventListener('resize',locate);};
 },[signature,anchorSelector,seatSelector]);
 return {ref,offsets,anchor};
}
const fraction=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(t:number)=>t*t*(3-2*t);
const position=([x,y]:number[])=>({'--seat-x':x+'px','--seat-y':y+'px'} as CSSProperties);

export function OpeningSeatCard({kind,index,mine,role}:any){
 return <span className="opening-seat-card" data-arrived="false" data-deal-index={index} data-own-seat={mine||undefined}>
  <span className="opening-seat-back"><RoleArt kind={kind} small/></span>
  {mine&&role&&<span className="opening-seat-front"><RoleArt kind={kind} role={role} small/></span>}
 </span>;
}

export function RoleDeal({game,viewer}:any){
 const deal=game.roleDeal,root=useRef<HTMLDivElement>(null),faceRef=useRef<HTMLDivElement>(null);
 const portrait=useRef(false);
 const timebase=useRef({client:performance.now(),server:game.serverNow});
 useLayoutEffect(()=>{
  const stage=root.current;
  if(!stage)return;
  const table=stage.closest('.social-table')??document;
  const dealer=[...stage.querySelectorAll<HTMLElement>('.deal-card')];
  const seats=deal.order.map((id:string)=>table.querySelector<HTMLElement>('[data-player-id="'+CSS.escape(id)+'"] .opening-seat-card'));
  const own=deal.order.indexOf(viewer);
  const card=stage.querySelector<HTMLElement>('.own-deal-card')!,rotor=card.querySelector<HTMLElement>('.opening-rotor')!;
  const tray=stage.querySelector<HTMLElement>('.opening-deck-tray')!;
  const arrives=deal.order.map((_:string,i:number)=>roleArrival(deal,i));
  const liftAt=(deal.liftAt??deal.flipAt-ROLE_LIFT_MS);
  let raf=0,liftStarted:number|null=null,flipStarted:number|null=null,status='';
  const pose=(node:HTMLElement,x:number,y:number,scale=1,angle=0)=>{node.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) rotate(${angle}deg) scale(${scale})`;};
  function draw(now:number){
   const elapsed=timebase.current.server+(now-timebase.current.client);
   const rect=stage!.getBoundingClientRect();
   const points=seats.map(seat=>{
    const b=seat?.getBoundingClientRect();
    return b?[b.x+b.width/2-rect.x-rect.width/2,b.y+b.height/2-rect.y-rect.height/2,b.width]:[0,0,0];
   });
   const cardWidth=Math.max(1,card.offsetWidth),dealerWidth=Math.max(1,dealer[0]?.offsetWidth??1);
   for(const [i,node] of dealer.entries()){
    const end=arrives[i],p=fraction((elapsed-(end-ROLE_TRAVEL_MS))/ROLE_TRAVEL_MS),arrived=p===1;
    node.dataset.flight=arrived?'done':p>0?'flying':'stack';
    node.style.visibility=arrived?'hidden':'visible';
    seats[i]?.setAttribute('data-arrived',String(arrived));
    if(arrived)continue;
    const [x,y,w]=points[i],t=smooth(p),stackX=(i-(dealer.length-1)/2)*2,stackY=Math.min(10,i)*1.6;
    pose(node,stackX*(1-t)+x*t,stackY*(1-t)+y*t-16*Math.sin(p*Math.PI),1+(w/dealerWidth-1)*t,(-5+Math.min(10,i))*(1-t)+5*Math.sin(p*Math.PI));
   }
   let step='deal';
   tray.style.opacity=String(1-fraction((elapsed-arrives.at(-1)!)/150));
   if(elapsed>=liftAt&&own>=0){
    const [x,y,w]=points[own],scale=Math.max(.25,w/cardWidth);
    if(liftStarted===null)liftStarted=now;
    const rising=fraction((now-liftStarted)/ROLE_LIFT_MS);
    if(rising===1&&portrait.current&&flipStarted===null)flipStarted=now;
    const flipAge=flipStarted===null?0:now-flipStarted;
    const turn=fraction(flipAge/ROLE_FLIP_MS),home=fraction((flipAge-ROLE_FLIP_MS-ROLE_READ_MS)/ROLE_RETURN_MS);
    const place=rising<1?1-smooth(rising):smooth(home);
    pose(card,x*place,y*place,1+(scale-1)*place);
    rotor.style.transform=`rotateY(${180*smooth(turn)}deg)`;
    card.dataset.face=turn===1?'front':'turning';
    card.style.visibility=home===1?'hidden':'visible';
    seats[own]?.setAttribute('data-lifted',String(home<1));
    if(home===1)seats[own]?.setAttribute('data-seat-face','front');
    step=home===1?'done':home>0?'return':turn===1?'read':flipStarted!==null?'flip':'lift';
   }
   if(step!==status){
    stage!.dataset.dealStep=step;card.dataset.away=String(step!=='deal'&&step!=='done');
    faceRef.current?.setAttribute('aria-hidden',String(!['flip','read','return','done'].includes(step)));
    status=step;
   }
   if(step!=='done')raf=requestAnimationFrame(draw);
  }
  draw(performance.now());
  return()=>cancelAnimationFrame(raf);
 },[deal.at,viewer]);
 useEffect(()=>{
  if(!game.myRole)return;
  let active=true;
  const ready=()=>{if(active)portrait.current=true;};
  const image=faceRef.current?.querySelector('img');
  if(image)void image.decode().then(ready,ready);else ready();
  return()=>{active=false;};
 },[game.myRole]);
 return <div ref={root} className="table-stage opening-stage" data-role-deal aria-label="发放身份牌">
  <div aria-hidden="true" className="opening-deck-tray"/>
  {deal.order.map((id:string,i:number)=><div className="opening-card deal-card" data-deal-seat={id} key={id} style={{zIndex:deal.order.length-i+3}}><RoleArt kind={game.kind}/></div>)}
  <div className="opening-card own-deal-card" data-private-deal={viewer}>
   <div className="opening-rotor"><div className="opening-side opening-back"><RoleArt kind={game.kind}/></div>
    <div className="opening-side opening-front" ref={faceRef} aria-hidden="true">{game.myRole&&<><RoleArt kind={game.kind} role={game.myRole} eager/><strong>{game.myRoleName}</strong></>}</div>
   </div>
  </div>
 </div>;
}

function DicePips({value}: {value:number}){
 return <svg viewBox="0 0 48 48" aria-hidden="true">{pips[value].map(i=><circle key={i} cx={12+i%3*12} cy={12+Math.floor(i/3)*12} r="3.5"/>)}</svg>;
}
const diceTimes={land:dieLandMs,hold:1000,return:600};
type DiceStage='rolling'|'landing'|'landed'|'returning'|'stored';
export function PrivateDice({dice,visible,wake}: {dice:number[];visible:boolean;wake:number[]}){
 return <p className="cheese-private-dice" data-dice-stored={visible} style={{visibility:visible?'visible':'hidden'}}>
  你的骰子 <b className="dice-row">{dice.map((value,index)=><span key={index} className="cheese-die cheese-die-slot" data-die-slot={index} aria-label={value+'点'}>{visible&&<DicePips value={value}/>}</span>)}</b>
  {wake.length>0&&<small>{wake.join('、')}点醒来</small>}
 </p>;
}

function DiceResultLayer({source,values,count,stage,arrived}: {
 source:{current:HTMLDivElement|null};values:number[];count:number;stage:Exclude<DiceStage,'stored'>;arrived:()=>void;
}){
 const layer=useRef<HTMLDivElement>(null);
 const returning=stage==='returning';
 useLayoutEffect(()=>{
  const view=layer.current;
  const fromNodes=[...source.current?.querySelectorAll('.cheese-die-anchor')??[]];
  if(!view||!fromNodes.length)return;
  const dice=[...view.children] as HTMLElement[];
  const startTime=performance.now();
  let frame=0;
  function draw(now:number){
   const progress=returning?fraction((now-startTime)/diceTimes.return):0;
   const weight=smooth(progress);
   const positions=dice.map((_,index)=>{
    const from=fromNodes[index].getBoundingClientRect();
    const slot=returning?document.querySelector(`[data-die-slot="${index}"]`)?.getBoundingClientRect():null;
    return {from,to:slot?.width?slot:from};
   });
   dice.forEach((die,index)=>{
    const {from,to}=positions[index];
    const x=from.left+(to.left-from.left)*weight,y=from.top+(to.top-from.top)*weight;
    const size=from.width+(to.width-from.width)*weight;
    Object.assign(die.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
   });
   if(returning&&progress===1)arrived();else frame=requestAnimationFrame(draw);
  }
  draw(startTime);
  return()=>cancelAnimationFrame(frame);
 },[source,returning,arrived]);
 return createPortal(<div className="cheese-dice-flight" data-result-stage={stage==='landed'?'rest':returning?'transfer':stage} ref={layer}>
  {Array.from({length:count},(_,i)=><CheeseDie key={i} value={stage==='rolling'?undefined:values[i]} index={i} stage={stage}/>)}
 </div>,document.body);
}
function CheeseArt(){
 return <svg className="cheese-art" viewBox="0 0 112 84" aria-hidden="true">
  <path d="M11 45 81 16l23 22-3 29-79 10-11-11Z" fill="#f4b644" stroke="#ad6c29" strokeWidth="2"/>
  <path d="m11 45 70-29 23 22-82 16Z" fill="#ffe28b" stroke="#b77a30" strokeWidth="2"/>
  <path d="m22 54 82-16-3 29-79 10Z" fill="#f6c25f"/>
  <path d="m11 46 11 8v22l-11-10Z" fill="#c98835"/>
  <g fill="#d08c36"><ellipse cx="66" cy="35" rx="7" ry="4"/><ellipse cx="81" cy="27" rx="4" ry="2.5"/><ellipse cx="43" cy="43" rx="4" ry="2.4"/><ellipse cx="35" cy="63" rx="5" ry="4.6"/><ellipse cx="60" cy="58" rx="7" ry="5.5"/><ellipse cx="87" cy="51" rx="5" ry="4.8"/><ellipse cx="81" cy="64" rx="3" ry="2.8"/></g>
 </svg>;
}
function MousePaw(){
 return <svg className="cheese-paw" viewBox="0 0 96 94" aria-hidden="true">
  <path d="M29 77c-9-5-15-15-17-23-2-8 1-14 7-16 5-2 10 2 13 8-3-11 1-20 8-21 7-1 12 5 13 14 1-10 6-16 13-14 6 1 9 8 8 17 4-7 9-8 14-5 7 5 5 15 0 24-5 8-11 13-17 17l-3 8c-10 6-25 6-35-1Z" fill="#d9b59f" stroke="#85645e" strokeWidth="2.5" strokeLinejoin="round"/>
  <path d="M27 52c6 2 9 9 11 14 5-2 13-3 20-1 7-7 13-8 19-6l-9 26c-10 6-25 7-35 0Z" fill="#f3d1bd"/>
  <path d="M40 57c2-7 9-11 16-10 8 1 14 7 13 13-1 7-9 8-15 6-7 1-17-2-14-9Z" fill="#f19dae" stroke="#be7988" strokeWidth="1.3"/>
  <ellipse cx="22" cy="48" rx="5" ry="6" transform="rotate(-26 22 48)" fill="#f3a8b5"/>
  <ellipse cx="42" cy="37" rx="5.4" ry="6.3" transform="rotate(-10 42 37)" fill="#f3a8b5"/>
  <ellipse cx="64" cy="36" rx="5.2" ry="6" transform="rotate(12 64 36)" fill="#f3a8b5"/>
  <ellipse cx="82" cy="47" rx="5" ry="6" transform="rotate(23 82 47)" fill="#f3a8b5"/>
  <path d="m33 79 6 3m29-4-4 4" fill="none" stroke="#c29a87" strokeWidth="2" strokeLinecap="round"/>
 </svg>;
}
export function CheeseTableStage({game,clock,seatNo,act,busy,diceStage='stored',onDiceArrived}:any){
 const phase=game.cheeseStage,grab=phase.grab;
 const {ref,offsets,anchor}=useSeatOffsets(grab?[grab.actor]:[],'[data-cheese-dish]');
 const [rolling,setRolling]=useState(false);
 const diceGroup=useRef<HTMLDivElement>(null);
 async function roll(){
  setRolling(true);
  try{await act({type:'roll-dice'});}finally{setRolling(false);}
 }
 const [stamp,setStamp]=useState({at:0,delay:0});
 useLayoutEffect(()=>{
  if(grab)setStamp({at:grab.at,delay:grab.at-game.serverNow});
 },[grab?.at]);
 const hour=['night','cheese-settle','cheese-shut'].includes(phase.kind);
 const prompt=phase.kind==='cheese-dark'?'天黑请闭眼':phase.kind==='cheese-dawn'?'天亮请睁眼'
  :phase.kind==='cheese-recruit'?'奶酪大盗请睁眼'
  :phase.kind==='cheese-partners-shut'?'奶酪大盗和同伙请闭眼'
  :phase.kind==='cheese-chat'?(phase.talking?'同伙已睁眼':'请继续闭眼')
  :hour?(phase.kind==='night'?phase.hour+'点，请对应玩家睁眼':phase.kind==='cheese-shut'?phase.hour+'点，请闭眼':phase.hour+'点'):'';
 const narration=phase.kind==='cheese-settle'?phase.hour+'点，请对应玩家睁眼':phase.kind==='cheese-chat'?'':prompt;
 useEffect(()=>{
  if(!narration||!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance)return;
  const line=new SpeechSynthesisUtterance(narration);line.lang='zh-CN';line.rate=1.08;
  window.speechSynthesis.speak(line);
  return()=>window.speechSynthesis.cancel();
 },[narration]);
 const night=Boolean(phase.dawnAt);
 if(night){
  const seconds=Math.max(0,Math.ceil((phase.dawnAt-clock)/1000));
  const peek=phase.peek;
  const canAct=game.deadline&&clock<game.deadline&&!busy;
  return <div ref={ref} className="table-stage night-judge-stage opening-stage cheese-night-stage" data-cheese-phase={phase.kind}>
   <div className="night-judge-panel">
    <span aria-hidden="true">{phase.kind==='cheese-dawn'?'☀':'☾'}</span><strong key={prompt} role="status">{prompt}</strong>
    {(phase.cheesePresent||phase.cheeseMissing||grab)&&<div className="cheese-dish" data-cheese-dish>
     {phase.canSteal?<button type="button" className="cheese-pickup" aria-label="偷取奶酪" disabled={!canAct} onClick={()=>void act({type:'steal'})}><CheeseArt/></button>
      :grab?<div className="cheese-resting" style={{animationDelay:stamp.delay+'ms'}}><CheeseArt/></div>
      :phase.cheesePresent?<CheeseArt/>
      :<div className="cheese-missing" role="status">啊，奶酪被偷了</div>}
    </div>}
    {phase.canRecruit&&<small>点击一名玩家的头像，选为同伙</small>}
    {phase.talking&&<small>同伙私聊 · 点击麦克风发言</small>}
    {game.peekAvailable&&<small>独自醒来 · 点击一名玩家的头像查看骰点</small>}
    {peek&&<div className="words-night-clue" role="status"><b>{seatNo(peek.peek)}号玩家是{peek.dice.join('、')}点</b></div>}
    {phase.kind!=='cheese-dawn'&&<time aria-label={'天亮倒计时 '+seconds+' 秒'}>天亮倒计时 <b>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</b></time>}
   </div>
   {grab&&stamp.at===grab.at&&<div className="cheese-grab" data-cheese-grab={grab.actor} key={grab.at} aria-hidden="true"
     style={{...position(offsets[grab.actor]??[0,0]),'--grab-delay':stamp.delay+'ms','--dish-x':anchor[0]+'px','--dish-y':anchor[1]+'px'} as CSSProperties}><CheeseArt/><MousePaw/><i className="cheese-crumbs"/></div>}
  </div>;
 }
 if(phase.kind==='discussion'){
  const seconds=Math.max(0,Math.ceil((game.deadline-clock)/1000));
  return <div className="table-stage cheese-opening-panel" data-cheese-phase="discussion"><strong>自由发言</strong><time aria-label={'剩余 '+seconds+' 秒'}>{seconds} 秒</time></div>;
 }
 const stage:DiceStage=rolling&&phase.rolledAt===null?'rolling':diceStage;
 const diceReady=(phase.rolledAt!==null||rolling)&&stage!=='stored';
 const mayChoose=phase.canChoose&&stage!=='rolling'&&stage!=='landing';
 return <div className="table-stage cheese-opening-panel" data-cheese-phase={phase.kind}>
  {diceReady&&stage!=='stored'&&<>
   <div ref={diceGroup} className="cheese-dice" data-roll-stage={stage} aria-hidden="true">{Array.from({length:phase.diceCount},(_,i)=><span key={i} className="cheese-die-anchor"/>)}</div>
   <DiceResultLayer source={diceGroup} values={game.dice} count={phase.diceCount} stage={stage} arrived={onDiceArrived}/>
  </>}
  {phase.kind==='cheese-table'&&!diceReady&&<CheeseArt/>}
  {phase.canRoll&&!rolling&&<button type="button" className="cheese-roll" disabled={busy||clock>=game.deadline} onClick={()=>void roll()}><span aria-hidden="true">⚄</span> 掷骰</button>}
  {phase.canChoose&&<div className="cheese-wake-choices" style={{visibility:mayChoose?'visible':'hidden'}}><strong>选择一个醒来点数</strong><div className="paired-choice">{[...new Set<number>(game.dice)].map(hour=><button type="button" key={hour} disabled={!mayChoose||busy||clock>=game.deadline} onClick={()=>void act({type:'choose-wake',hour})}>{hour} 点</button>)}</div></div>}
 </div>;
}

export function useCheeseRollPlayback(game:any){
 const phase=game?.cheeseStage;
 const rolledAt=phase?.rolledAt??null;
 const active=['cheese-roll','cheese-wake','cheese-dice','cheese-table'].includes(phase?.kind);
 const valuesReady=!!game?.dice?.length;
 const waitingGame=useRef<number|null>(null);
 const [seen,setSeen]=useState<{at:number;landAfter:number;animate:boolean}|null>(null);
 const [beat,setBeat]=useState<{at:number;stage:DiceStage}|null>(null);
 useLayoutEffect(()=>{
  if(game?.kind==='cheese-thief'&&(game.phase==='deal-roles'||phase?.canRoll))waitingGame.current=game.createdAt;
 },[game?.kind,game?.createdAt,game?.phase,phase?.canRoll]);
 useLayoutEffect(()=>{
  if(!active||rolledAt===null)return;
  const observed=waitingGame.current===game.createdAt;
  setSeen({at:rolledAt,landAfter:performance.now()+900,animate:observed||game.serverNow-rolledAt<=2900});
 },[rolledAt,active,game?.createdAt]);
 const stage:DiceStage=!active||rolledAt===null||seen?.at===rolledAt&&!seen.animate?'stored':beat?.at===rolledAt?beat.stage:'rolling';
 const arrived=useCallback(()=>{if(rolledAt!==null)setBeat({at:rolledAt,stage:'stored'});},[rolledAt]);
 useLayoutEffect(()=>{
  if(stage==='stored'||stage==='returning'||!valuesReady||!seen?.animate||seen.at!==rolledAt)return;
  const next:Record<Exclude<DiceStage,'stored'|'returning'>,[DiceStage,number]>={
   rolling:['landing',Math.max(0,seen.landAfter-performance.now())],landing:['landed',diceTimes.land],
   landed:['returning',diceTimes.hold],
  };
  const [after,delay]=next[stage];
  const timer=setTimeout(()=>setBeat({at:seen.at,stage:after}),delay);
  return()=>clearTimeout(timer);
 },[stage,rolledAt,seen,valuesReady]);
 return {stage,arrived};
}
