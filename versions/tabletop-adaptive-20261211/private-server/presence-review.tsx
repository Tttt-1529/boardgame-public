// Local build only: a pauseable inspection of the EXACT live table component.
// No room/API, saved games or hidden-opponent identities are used.
import {useEffect,useMemo,useState} from 'react';
import {createHoldem,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {dealSchedule,settlementSchedule,holdemPresence} from '../engine/holdem/presence.mjs';
import {pokerStreetTiming,PRESENTATION_VERSION} from '../public/tabletop-presence-timing.mjs';
import {GripInspector} from './grip-inspector';
import {PresenceTable} from '../app/holdem/presence-table';
import '../app/holdem/table.css';
import '../app/holdem/real-table.css';
import '../app/holdem/tabletop.css';
import '../app/holdem/choreography.css';
import '../app/holdem/presence.css';
export default function PresenceReview(){
 const [count,setCount]=useState(2),[actor,setActor]=useState(0);
 const cases=useMemo(()=>{
  const seats=Array.from({length:count},(_,i)=>({id:i?'opponent'+i:'you',name:i?'对手'+i:'你'})),opening=createHoldem(seats,{cinematic:true},0),schedule=dealSchedule(opening.tableEvents[0]),f=schedule.flights[0];
  const chosen=seats[Math.min(actor,count-1)].id;let betting=structuredClone(opening);
  for(let i=0;i<count&&betting.players[betting.turn].id!==chosen;i++)betting=applyHoldem(betting,betting.players[betting.turn].id,{type:'call'},betting.motionUntil+100);
  const bet=applyHoldem(betting,chosen,{type:'raise',to:120},betting.motionUntil+100),e=bet.tableEvents.at(-1);
  let flop=structuredClone(bet);for(let i=0;i<8&&flop.phase==='preflop';i++){const player=flop.players[flop.turn];flop=applyHoldem(flop,player.id,{type:player.streetBet<flop.currentBet?'call':'check'},flop.motionUntil+100);}const b=flop.tableEvents.find((x:any)=>x.kind==='board'),burn=flop.tableEvents.find((x:any)=>x.kind==='burn'),street=pokerStreetTiming(b);
  let folded=structuredClone(opening);for(let i=0;i<8&&!['between','finished'].includes(folded.phase);i++)folded=applyHoldem(folded,folded.players[folded.turn].id,{type:'fold'},folded.motionUntil+100);const fold=folded.tableEvents.find((x:any)=>x.kind==='fold'),settle=folded.tableEvents.find((x:any)=>x.kind==='settle'),payment=settlementSchedule(settle)[0];
  let checking=structuredClone(opening);for(let i=0;i<count&&checking.phase==='preflop';i++){const p=checking.players[checking.turn];checking=applyHoldem(checking,p.id,{type:p.streetBet<checking.currentBet?'call':'check'},checking.motionUntil+100);}
  for(let i=0;i<count&&checking.players[checking.turn].id!==chosen;i++)checking=applyHoldem(checking,checking.players[checking.turn].id,{type:'check'},checking.motionUntil+100);
  checking=applyHoldem(checking,chosen,{type:'check'},checking.motionUntil+100);const check=checking.tableEvents.filter((x:any)=>x.kind==='check'&&x.actor===chosen).at(-1);
  let showdown=structuredClone(opening);for(let i=0;i<12&&!['between','finished'].includes(showdown.phase);i++){const p=showdown.players[showdown.turn];showdown=applyHoldem(showdown,p.id,showdown.currentBet<1000?{type:'raise',to:1000}:{type:'call'},showdown.motionUntil+100);}const reveal=showdown.tableEvents.find((e:any)=>e.kind==='showdown'),showPay=showdown.tableEvents.find((e:any)=>e.kind==='settle');
  return [
   {label:'① 空牌位',game:opening,time:opening.tableEvents[0].startedAt+schedule.timing.shuffleStart+100,help:'洗牌时没有预先放好的底牌。'},
   {label:'② 第一张在途',game:opening,time:f.arrivedAt-80,help:'飞行牌与接收牌位一样大；目的牌位仍然为空。'},
   {label:'③ 第一张落地',game:opening,time:f.arrivedAt+20,help:'此时才出现一张背面。其他未送达的牌位仍为空。'},
   {label:'④ 两张收齐',game:opening,time:schedule.allLanded+80,help:'两轮背面朝上发完，尚未揭开自己的底牌。'},
   {label:'⑤ 翻面中',game:opening,time:schedule.flipAt+schedule.timing.flip*.5,help:'自己的两张牌同步翻面，对手仍然只显示牌背。'},
   {label:'⑥ 翻面完成',game:opening,time:schedule.endsAt+1,help:'发牌与翻面结束后才开放行动。'},
   {label:'⑦ 拿筹码前',game:bet,time:e.startedAt+e.duration*.15,help:'未拿起时，筹码仍在玩家手边，底池没有提前增加。'},
   {label:'⑧ 筹码在手中',game:bet,time:e.startedAt+e.duration*.5,help:'筹码已经离开手边，尚未进入底池；不复制两份。'},
   {label:'⑨ 筹码落池',game:bet,time:e.startedAt+e.duration*.8,help:'手将筹码放下之后，底池才增加。'},
   {label:'⑩ 公共牌在途',game:flop,time:b.startedAt+street.lead+street.flight*.75,help:'公共牌也送入真实牌位；落下前不显示牌面。'},
   {label:'⑪ 公共牌未翻',game:flop,time:b.startedAt+street.lead+3*street.step+street.rest*.5,help:'三张公共牌全部落下后，再统一翻面。'},
   {label:'⑫ 公共牌翻面',game:flop,time:b.startedAt+street.lead+3*street.step+street.rest+street.flip*.5,help:'翻牌、转牌、河牌沿用同样的物体交接规则。'},
   {label:'⑬ 弃牌落点',game:folded,time:fold.startedAt+fold.duration*.7,help:'弃牌送到发牌区旁边，不再飞向玩家下方。'},
   {label:'⑭ 推杆派奖',game:folded,time:payment.startedAt+payment.duration*.55,help:'荷官用长杆木板头把筹码推到赢家手边；途中不会提前到账。'},
   {label:'⑮ 筹码已交接',game:folded,time:payment.landedAt+10,help:'工具放下筹码后，赢家手边才增加；边池与退款合并为每席一次交接。'},
   {label:'⑯ 右手敲桌',game:checking,time:check.startedAt+check.duration*.5,help:'同一只右手根据当前玩家的座位朝桌心伸出；拇指不镜像到另一侧。'},
   {label:'⑰ 收手方向',game:bet,time:e.startedAt+e.duration*.9,help:'放下筹码后向该玩家自己的桌边收手，不再全部向画面下方退出。'},
   {label:'⑱ 盲注交接',game:opening,time:opening.tableEvents[0].startedAt+850,help:'先交大小盲，再洗牌发底牌；不同座位的右手方向不同。'},
   {label:'⑲ 夹牌待飞',game:folded,time:fold.startedAt+fold.duration*.38,help:'食指和中指夹住两张暗牌；底牌位已经腾空，尚未松手。'},
   {label:'⑳ 烧牌入堆',game:flop,time:burn.startedAt+burn.duration*.5,help:'发翻牌前，将一张暗牌送入荷官旁的弃牌区，不显示牌面。'},
   {label:'㉑ 赢家高亮',game:folded,time:settle.endsAt+20,help:'派奖动作结束后高亮赢家；此后倒计时10秒自动下一手，也可手动提前。'},
   {label:'㉒ 摊牌翻开',game:showdown,time:reveal.startedAt+225,help:'先翻开所有未弃牌玩家的底牌，尚不收走底池。'},
   {label:'㉓ 比牌停顿',game:showdown,time:reveal.startedAt+650,help:'翻牌结束后0.3秒内完成比牌；底池和手边筹码仍保持原位。'},
   {label:'㉕ 亮框等派奖',game:showdown,time:reveal.endsAt+350,help:'赢家边框已高亮，停留0.7秒之后才开始推筹码。'},
   {label:'㉔ 木板杆派奖',game:showdown,time:showPay.startedAt+showPay.duration*.5,help:'赢家高亮0.7秒后才用长杆木板头推筹码，不再使用耙。'},
  ];
 },[count,actor]);
 const [index,setIndex]=useState(new URLSearchParams(location.search).has('gripCloseup')?7:0),[playing,setPlaying]=useState(false),[playTime,setPlayTime]=useState(0);
 useEffect(()=>{if(!playing)return;let raf=0;const start=performance.now(),until=cases[0].game.motionUntil+250;const tick=()=>{const t=Math.min(until,performance.now()-start);setPlayTime(t);if(t<until)raf=requestAnimationFrame(tick);else{setIndex(5);setPlaying(false);}};tick();return()=>cancelAnimationFrame(raf);},[playing,cases]);
 const c=playing?{...cases[0],time:playTime,help:'中速连续播放：空位 → 背面落牌 → 收齐翻面。'}:cases[index],view=holdemView(c.game,'you'),v=holdemPresence({...view,viewerId:'you'},c.time)!;
 return <main className="th-page presence-review"><header><span>本机中速精修版 · 动作逐帧检查 · {PRESENTATION_VERSION}</span><h1>让牌真正落到你面前</h1><p>下面是与真实对局相同的桌面组件，暂停在交接关键帧；不是独立动画演示。<a href="/holdem">进入真实德州对局 →</a></p></header><label>检查人数 <select aria-label="检查人数" value={count} onChange={e=>{setPlaying(false);setActor(0);setCount(Number(e.target.value));}}>{[2,3,4,5,6,7,8].map(n=><option key={n} value={n}>{n}人桌</option>)}</select></label> <label>动作座位 <select aria-label="动作座位" value={actor} onChange={e=>{setPlaying(false);setActor(Number(e.target.value));}}>{Array.from({length:count},(_,i)=><option key={i} value={i}>{i?'对手'+i:'你'}</option>)}</select></label> <button onClick={()=>{setIndex(0);setPlayTime(0);setPlaying(!playing);}}>{playing?'停止播放':'连续播放发牌'}</button><nav aria-label="关键帧">{cases.map((x,i)=><button key={x.label} onClick={()=>{setPlaying(false);setIndex(i);}} aria-pressed={index===i}>{x.label}</button>)}</nav><p className="review-caption">{c.help} <span>手边筹码 {v.players.reduce((n:any,p:any)=>n+p.stack,0)} ＋ 途中 {v.inFlight} ＋ 底池 {v.pot} ＝ {count*1000}</span></p>{!playing&&[0,7,15,18].includes(index)&&<GripInspector key={index} gesture={index===0?'shuffle':index===15?'knock':index===18?'fold':'carry'} amount={c.game.tableEvents.findLast((e:any)=>e.kind==='bet')?.amount??110}/>}<div className="th-play-area"><PresenceTable key={playing?'playing':index} game={view} myId="you" now={c.time} fixedTime/></div><small>仅本机检查，无真实房间、无训练、不读写任何原有对局。</small></main>;
}

