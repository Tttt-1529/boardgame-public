import{useEffect,useRef,useState}from'react';import Original,{AvatarClock}from'./table-stage-v6';import{ballotStage,BALLOT_TIMING}from'../../social/ballot-timing.mjs';import{wordNightStep}from'../../social/werewords-night.mjs';import{RoleDeal,CheeseTableStage}from'./opening-stage';export{AvatarClock};
function Pending({g,clock}:any){const ref=useRef<HTMLDivElement>(null),[origins,setOrigins]=useState<any>({}),delays=useRef<any>({});useEffect(()=>{const locate=()=>{const box=ref.current?.getBoundingClientRect();if(!box)return;const m:any={};for(const p of g.players){const b=document.querySelector('[data-player-id="'+p.id+'"] .seat-face')?.getBoundingClientRect();if(b)m[p.id]={x:b.x+b.width/2-box.x-box.width/2,y:b.y+b.height/2-box.y-box.height/2};}setOrigins(m);};locate();addEventListener('resize',locate);addEventListener('scroll',locate,true);return()=>{removeEventListener('resize',locate);removeEventListener('scroll',locate,true);};},[g.players.map((p:any)=>p.id).join(',')]);return <div ref={ref} className="av7-pending" aria-label="已扣放的匿名票牌" data-scene="pending-ballots">{g.ballotArrivals.map((b:any,i:number)=><div key={b.id} className="av7-deposit" data-voter={b.id} aria-label="已扣放一票" style={{'--from-x':(origins[b.id]?.x??0)+'px','--from-y':(origins[b.id]?.y??90)+'px','--slot':i-(g.players.length-1)/2,'--angle':(i%3-1)*5+'deg',animationDelay:-(delays.current[b.id]??(delays.current[b.id]=Math.max(0,clock-b.at)))+'ms'} as any}><div className="av7-back">✦</div></div>)}</div>}
function Fan({g,clock}:any){const ref=useRef<HTMLDivElement>(null),[width,setWidth]=useState(550),[initialDelay]=useState(()=>Math.max(0,clock-g.scene.at)),scene=g.scene,elapsed=Math.max(0,clock-scene.at),stage=ballotStage(elapsed),count=scene.cards.length,step=Math.min(44,Math.max(9,(width-100)/Math.max(1,count-1)));useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(()=>setWidth(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[]);return <div ref={ref} className={'av7-result av7-state-'+stage} data-scene="anonymous-fan" data-stage={stage} style={{'--elapsed':elapsed+'ms','--initial-delay':-initialDelay+'ms'} as any}><div className={'av7-verdict '+(scene.details.passed?'blue':'red')} aria-live="polite">{elapsed>=BALLOT_TIMING.verdictAt?(scene.details.passed?'发车成功':'发车失败'):''}</div><div className="av7-fan">{scene.cards.map((c:any,i:number)=>{const n=i-(count-1)/2,angle=n*Math.min(6,45/Math.max(1,count-1)),chosen=c.yes===scene.details.passed;return <div className={'av7-card '+(c.yes?'yes':'no')+(chosen?' majority':' minority')} data-vote={c.yes?'yes':'no'} data-majority={chosen} key={scene.id+'-'+i} style={{'--x':n*step+'px','--arc':Math.abs(n)*2.5+'px','--angle':angle+'deg','--i':i} as any}><div className="av7-card-body"><div className="av7-back">✦</div><div className="av7-face"><span>{c.yes?'✓':'×'}</span><b>{c.yes?'赞成':'反对'}</b></div></div></div>})}</div></div>}
function NightStage({cue,clock,hunterStatus,vision,nightClue}:any){
 const windowStep=cue.windows?wordNightStep(cue.windows,clock):null;
 const step=windowStep?.step??(cue.step==='dawn'?'dawn':cue.step==='dark'&&!cue.role?'dark':clock>=cue.closes?'close':clock>=cue.opens?'act':clock<cue.darkUntil&&cue.step==='dark'?'dark':'open');
 const role=windowStep?.role??cue.role;
 const clue=nightClue&&windowStep?.step==='act'&&windowStep.id===nightClue.id&&clock<nightClue.until?nightClue:null;
 const text=step==='dawn'?'天亮请睁眼':step==='dark'?'天黑请闭眼':role+(step==='open'?'请睁眼':step==='close'?'请闭眼':'请行动');
 const narration=step==='act'?(windowStep?role+'请睁眼':''):text;
 useEffect(()=>{
  if(!narration||!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance)return;
  const speech=new SpeechSynthesisUtterance(narration);speech.lang='zh-CN';speech.rate=1.12;window.speechSynthesis.speak(speech);
  return()=>window.speechSynthesis.cancel();
 },[narration]);
 const left=Math.max(0,Math.ceil((cue.ends-clock)/1000));
 return <div className="table-stage night-judge-stage" data-night-step={step}>
  <div className="night-judge-panel"><span aria-hidden="true">{step==='dawn'?'☀':'☾'}</span><strong key={text} role="status">{text}</strong>{step==='act'&&typeof hunterStatus==='boolean'&&<small>{hunterStatus?'你的猎枪状态：可开枪':'你的猎枪状态：不可开枪'}</small>}{step==='act'&&vision&&<small className="private-seer-result">{vision}</small>}{clue&&<div className="words-night-clue" role="status" key={clue.id}><small>{clue.label}</small><b>{clue.text}</b></div>}{cue.ends&&step!=='dawn'&&<time aria-label={'天亮倒计时 '+left+' 秒'}>天亮倒计时 <b>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</b></time>}</div>
 </div>;
}
export default function TableStage(props:any){const{game:g,clock}=props;
 if(g.roleDeal&&g.phase==='deal-roles')return <RoleDeal key={g.roleDeal.at} {...props}/>;
 if(g.cheeseStage)return <CheeseTableStage {...props}/>;
 if(g.nightCue){
 const checked=g.phase==='night-seer'&&g.myRole==='seer'&&g.hasNightAction?g.knowledge?.findLast((k:any)=>k.round===g.round&&typeof k.wolf==='boolean'):null;
 const carried=props.privateVisions;
 return <NightStage cue={g.nightCue} clock={clock} hunterStatus={g.hunterNightStatus}
  nightClue={g.privateIdentityClues?.length?null:g.nightClue}
  vision={checked&&!carried?.has(checked.target)?props.seatNo(checked.target)+' 号 · '+(checked.wolf?'狼人':'好人'):null}/>;
}
 if(g.wordsVersion>=32&&['mayor-setup','mayor-offer','mayor-dice','choose-word','guess','question-review','find-seer','word-vote'].includes(g.phase))return null;
 if(g.phase==='finished')return <div className="table-stage" aria-hidden="true"/>;if(g.avalonFlowVersion===7&&g.phase==='team-vote'&&g.teamVote==='anonymous')return <div className="table-stage av7-stage" aria-label="桌面中央"><Pending g={g} clock={clock}/></div>;if(g.avalonFlowVersion===7&&g.phase==='table-reveal'&&g.scene?.kind==='team-result'&&g.scene.details.anonymous)return <div className="table-stage av7-stage" aria-label="桌面中央"><Fan g={g} clock={clock}/></div>;return <Original {...props}/>;}
