export const DICE_SPIN=520;
export const DICE_HOLD=1160;
export const ACTION_LIMIT=5000;
export const SKILL_LIMIT=10000;
export const RECRUIT_MS=1320;
export const decisionDuration=state=>state?.pending?.rollStep?ACTION_LIMIT:SKILL_LIMIT;
export const TRANSFORM_MS=1410;
export const AWARD_MS=1510;
export const SWALLOW_MS=1080;
export const SKILL_MS=900;
export const RESULT_HOLD=1000;
export const nativeMotionTime=state=>Math.min(4000,350+state.events.length*180);
export function skillBeat(state){
 return (state.skillEvents??[]).some(event=>event.kind==='skill'&&event.label!=='吞噬')?SKILL_MS:0;
}

export function runnerForm(runner){
 if(!['twin','egg'].includes(runner?.role))return runner?.role;
 if(runner.copyForm==='egg'&&runner.copied)return runner.copied;
 return runner.copyForm??runner.copied??runner.role;
}
export function raceBeat(previous,next){
 const same=previous?.race===next.race&&['race','raceResult','finished'].includes(next.phase);
 if(!same)return {rolled:false,transforms:[],awards:0,swallows:[]};
 const serial=previous.log.at(-1)?.id??0;
 const rolled=Boolean(next.roll&&(next.roll!==previous.roll||next.log.some(entry=>entry.id>serial&&/ 掷出 [1-6]$/.test(entry.text))));
 const transforms=next.runners.filter(r=>{
  return ['twin','egg'].includes(r.role)&&r.copied&&runnerForm(r)!==runnerForm(previous.runners.find(old=>old.id===r.id));
 });
 const awards=Math.max(0,next.results.length-previous.results.length);
 const swallows=next.serial===previous.serial?[]:(next.skillEvents??[]).filter(e=>e.kind==='swallow');
 return {rolled,transforms,awards,swallows};
}
export function roomMotionTime(previous,next){
 if(previous?.phase==='draft')return RECRUIT_MS;
 if(next.phase==='select')return 0;
 const {awards}=raceBeat(previous,next);
 return racePlayback(previous,next).duration+awards*AWARD_MS;
}

function movesTogether(a,b){
 if(a.id===b.id||a.kind!==b.kind)return false;
 if(a.together!=null&&a.together===b.together)return true;
 return a.kind==='warp'?a.from===b.to&&a.to===b.from:a.from===b.from&&a.to===b.to;
}
function beatDuration(beat){
 if(beat.kind==='dice')return DICE_SPIN+DICE_HOLD;
 if(beat.kind==='result')return RESULT_HOLD;
 if(beat.kind==='motion'){
  return Math.max(...beat.events.map(move=>move.kind==='warp'?780:move.kind==='bump'?670:
   Math.min(1580,400+Math.abs(move.to-move.from)*134)));
 }
 switch(beat.event.kind){
  case 'swallow':return 1400;
  case 'star':return 1330;
  case 'slip':return 940;
  case 'recover':return 680;
  default:if(beat.event.duel)return 2100;
   if(beat.event.label==='火箭推进')return 460;
   if(beat.event.label==='固定五格'||beat.event.contactAt!=null)return 570;
   return (beat.event.impacts?.length??0)>2?1240:1030;
 }
}

const abilityKey=event=>event.batch??event.serial;
const beatBatch=beat=>beat.event?.batch??beat.events?.[0]?.batch;
function combineGroupBeats(beats){
 const combined=[];
 for(let i=0;i<beats.length;){
  const batch=beatBatch(beats[i]);
  if(!batch){combined.push(beats[i++]);continue;}
  let end=i+1;
  while(end<beats.length&&beatBatch(beats[end])===batch)end++;
  const run=beats.slice(i,end);
  const casts=run.filter(b=>b.event?.kind==='skill');
  if(casts.length){
   const event={...casts[0].event,impacts:casts.flatMap(b=>b.event.impacts)};
   combined.push({kind:'skill',event});
  }
  const moves=run.flatMap(b=>b.kind==='motion'?b.events:[]);
  let moving=null;
  for(const move of moves){
   if(!moving||moving.events.some(event=>event.id===move.id)){
    moving={kind:'motion',events:[]};
    combined.push(moving);
   }
   moving.events.push(move);
  }
  const slips=run.flatMap(b=>b.event?.kind==='slip'?[b.event]:[]);
  if(slips.length)combined.push({kind:'skill',event:slips[0],slips});
  i=end;
 }
 return combined;
}

export function racePlayback(previous,next){
 const beats=[];
 if(!previous||previous.race!==next.race||!['race','raceResult','finished'].includes(next.phase))return {beats,duration:0};
 const lastDuel=next.skillEvents?.find(e=>e.duel)?.duel;
 const pairing=previous.pending?.duel??lastDuel??next.pending?.duel;
 const slides=(next.skillEvents??[]).filter(e=>e.kind==='slip'&&Number.isInteger(e.slipAt));
 const tagged=new Map(),fallAfter=new Map(),linkedSlips=new Set();
 const contacts=new Map();
 for(const cue of next.skillEvents??[]){
  if(cue.contactAt==null)continue;
  const move=(next.events??[]).findLast(e=>e.kind==='move'&&e.id===cue.id&&Math.min(e.from,e.to)<cue.contactAt&&cue.contactAt<Math.max(e.from,e.to));
  if(move)contacts.set(move,[...(contacts.get(move)??[]),cue.contactAt]);
 }
 for(const slip of slides){
  const motion=(next.events??[]).findLast(e=>e.id===slip.id&&e.to===slip.at&&Math.min(e.from,e.to)<slip.slipAt&&slip.slipAt<Math.max(e.from,e.to));
  if(motion){
   const previous=tagged.get(motion);
   if(previous==null||Math.abs(slip.slipAt-motion.from)<Math.abs(previous-motion.from))tagged.set(motion,slip.slipAt);
   fallAfter.set(motion,slip);linkedSlips.add(slip);
  }
 }
 const tracked=next.timeline??[
  ...(raceBeat(previous,next).rolled?[{kind:'dice',value:next.roll}]:[]),
  ...(next.skillEvents??[]).map((_,index)=>({kind:'skill',index})),
  ...(next.events??[]).map((_,index)=>({kind:'motion',index})),
 ];
 for(const mark of tracked){
  if(mark.kind==='dice'){
   const match=mark.match??pairing;
   const at=match?.at??previous.runners.find(r=>r.id===match?.challenger)?.pos;
   beats.push(mark.duel&&match?{...mark,pairing:{...match,at}}:mark);
   continue;
  }
  if(mark.kind==='skill'){
   const event=next.skillEvents[mark.index];
   const slide=event.ability==='banana'&&event.kind==='skill'&&event.impacts?.length&&event.impacts.every(hit=>slides.some(slip=>slip.id===hit.id&&[...tagged.keys()].some(move=>move.id===slip.id)));
   if(event.label!=='吞噬'&&!slide&&!linkedSlips.has(event))beats.push({kind:'skill',event});
   continue;
  }
  const event=next.events[mark.index],last=beats.at(-1);
  const move={...event,...(tagged.has(event)&&{slipAt:tagged.get(event)}),...(contacts.has(event)&&{contacts:contacts.get(event)}),...(fallAfter.has(event)&&{fallAfter:fallAfter.get(event)})};
  if(move.from===move.to)continue;
  if(last?.kind==='motion'&&last.events.every(e=>e.batch===move.batch&&movesTogether(e,move)))last.events.push(move);
  else beats.push({kind:'motion',events:[move]});
 }
 const playback=combineGroupBeats(beats).flatMap(beat=>{
  const slips=beat.events?.flatMap(move=>move.fallAfter?[move.fallAfter]:[])??[];
  return slips.length?[beat,{kind:'skill',event:slips[0],slips}]:[beat];
 });
 const results=new Map(),sources=new Map(),unlinked=[];
 playback.forEach((beat,i)=>{
  const event=beat.event;
  if(beat.kind==='skill'&&event.kind!=='slip'&&(event.impacts?.length||event.kind==='swallow')){
   const key=abilityKey(event),source=sources.get(key);
   if(key==null)unlinked.push({event,index:i});
   else if(source){
    source.index=i;source.event.impacts.push(...event.impacts);
   }else sources.set(key,{event:{...event,impacts:[...(event.impacts??[])]},index:i});
  }else if(beat.kind==='motion'||event?.kind==='slip'){
   for(const impact of beat.events??beat.slips??[event]){
    const primary=sources.get(impact.batch??impact.skillSerial);
    if(primary){primary.index=i;beat.skillSource??=primary.event;}
    for(const serial of impact.modifiers??[]){
     const source=sources.get(serial);
     if(source){
      source.index=i;
      source.event.impacts=source.event.impacts.map(hit=>hit.id===impact.id?{...hit,text:hit.text+' · '+impact.from+' → '+impact.to}:hit);
      beat.skillSource??=source.event;
     }
    }
   }
  }
 });
 for(const {event,index} of [...sources.values(),...unlinked]){
  const queue=results.get(index)??[];
  queue.push({kind:'result',event});results.set(index,queue);
 }
 let duration=0;
 return {beats:playback.flatMap((beat,i)=>{
  const key=beat.event&&abilityKey(beat.event);
  const path=key==null?null:playback.slice(i+1).find(b=>b.events?.some(e=>e.skillSerial===key||e.modifiers?.includes(key)))?.events;
  return [path?{...beat,path}:beat,...(results.get(i)??[])];
 }).map(beat=>{
  const ms=beatDuration(beat),start=duration;
  duration+=ms;
  return {...beat,start,end:duration};
 }),duration};
}
