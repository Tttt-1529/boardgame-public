import {ANGEL_REMOTE_CONTACT} from './angel-remote-dial.mjs';
// User-opted local tabletop sound. Never deliberately creates or wakes an
// AudioContext before the button, sends telemetry, or mutates simulation.
import {renderAngelFoley} from './angel-table-foley.mjs';
import {ANGEL_CONSTRUCTION_CONTACT} from './angel-transaction.mjs';
export const ANGEL_AUDIO_KEY='richman-angel-foley';
const markers=Object.freeze({remote:['remote',ANGEL_REMOTE_CONTACT],dice:['dice',.72],purchase:['purchase',.34],fortune:['fortune',.25],sprout:['sprout',.26],fog:['fog',.24],block:['block',.07],'trap-hit':['launch',.14],debit:['debit',.38],reward:['reward',.39],build:['build',ANGEL_CONSTRUCTION_CONTACT]});
export function angelSoundMark(cue,now){
 if(!cue||cue.id==null||!Number.isFinite(cue.phase)||!Number.isFinite(now))return null;
 if(cue.key==='launch'&&cue.variant!=='hit')return null;
 if(cue.key==='remote'&&!(Number.isInteger(cue.value)&&cue.value>=1&&cue.value<=6))return null;
 if(['debit','reward','build'].includes(cue.key)&&(!Number.isFinite(cue.amount)||cue.amount<=0||cue.variant==='blocked'))return null;
 const rule=cue.key==='launch'?['launch',.625]:markers[cue.key];
 if(!rule)return null;
 const [kind,at]=rule,phase=cue.phase;
 return {id:String(cue.id)+':'+cue.key,kind,ready:phase>=at&&phase<.94,expired:phase>=.94};
}
// A slower renderer can miss the short visual ring. Reuse the already
// authoritative step timestamp as a bounded aural confirmation window.
export function angelCashAudioAt(m){
 const cue=m?.fx;
 if(!cue||!['debit','reward','build'].includes(cue.key)||!Number.isFinite(cue.amount)||cue.amount<=0||cue.variant==='blocked'||
    !Number.isFinite(m.start)||!Number.isFinite(m.end)||m.end<=m.start)return null;
 return m.start+(m.end-m.start)*markers[cue.key][1];
}
export function angelRemoteAudioAt(m){
 const cue=m?.fx;
 if(m?.kind!=='effect'||m.card!=='remote'||cue?.key!=='remote'||!Number.isInteger(cue.value)||cue.value<1||cue.value>6||
    !Number.isFinite(m.start)||!Number.isFinite(m.end)||m.end<=m.start)return null;
 return m.start+(m.end-m.start)*ANGEL_REMOTE_CONTACT;
}
export function angelAudioCues(game,now,raw){
 const m=game?.motion;
 if(raw.some(c=>c.key==='remote'))raw=raw.filter(c=>c.key!=='remote'||m?.kind==='effect'&&m.card==='remote'&&c.id===m.serial&&c.actor===m.actor&&m.fx?.value===c.value);
 if(m?.kind!=='walk'||!m.stepsFX?.length){
  // Narrow catch window only while the room still presents this same
  // authoritative receipt. Hidden/reconnect seeding still consumes it.
  const at=angelCashAudioAt(m)??angelRemoteAudioAt(m);
  if(at!==null&&now>=at&&now<=Math.min(m.end+60,at+465)){
   const cue={...m.fx,id:m.serial,actor:m.actor,phase:Math.min(.919,(now-m.start)/(m.end-m.start))};
   const out=raw.filter(x=>x.id!==cue.id||x.key!==cue.key);out.push(cue);return out;
  }
  return raw;
 }
 let widened=null;
 const cadence=m.cadence||(m.end-m.start)/Math.max(1,m.path?.length??1);
 // Keep money quiet during the look-ahead sparkle: credit is shown and
 // announced only once the route actually reaches that board tile.
 for(const [i,step] of m.stepsFX.entries()){
  if(step.key==='reward'&&now<m.start+step.step*cadence&&raw.some(r=>r.id===m.serial+'-'+i)){
   widened=(widened??raw).filter(r=>r.id!==m.serial+'-'+i);
  }
 }
 for(const [i,row] of m.stepsFX.entries()){
  const rule=markers[row.key];if(!rule||row.key==='reward'&&!(row.amount>0))continue;
  const since=now-(m.start+row.step*cadence),id=m.serial+'-'+i;
  if(since<0||since>590)continue;
  const phase=rule[1]+(1-rule[1])*since/590;
  if(!widened)widened=raw.slice();
  const at=widened.findIndex(x=>x.id===id&&x.key===row.key);
  const next={...row,id,actor:m.actor,phase};
  if(at===-1)widened.push(next);else if(phase>widened[at].phase)widened[at]=next;
 }
 return widened??raw;
}
export function makeAngelSoundGate(){
 const heard=new Map();
 const prune=()=>{while(heard.size>112)heard.delete(heard.keys().next().value);};
 function emit(cues,now,silent=false){
  const go=[];
  for(const cue of cues){
   const signal=angelSoundMark(cue,now);
   if(!signal||heard.has(signal.id))continue;
   if(signal.ready||signal.expired||silent){heard.set(signal.id,now);if(signal.ready&&!silent)go.push(signal);}
  }
  prune();return go;
 }
 return {emit,clear(){heard.clear();}};
}
export function createAngelTableAudio({Context=globalThis.AudioContext??globalThis.webkitAudioContext}={}){
 const gate=makeAngelSoundGate(),voices=new Set(),buffers=new Map();
 let context=null,output=null,wanted=false,disposed=false,failed=false;
 function clearVoices(){for(const v of voices){try{v.stop();}catch{}}voices.clear();}
 const running=()=>wanted&&context?.state==='running'&&!failed&&!disposed;
 const status=()=>failed?'unsupported':running()?'on':wanted?'waiting':'off';
 function seed(list,now){gate.emit(list,now,true);}
 function prepare(){
  if(!context||!output||disposed||!wanted)return;
  for(const [kind] of Object.values(markers))createBuffer(kind);
 }
 function createBuffer(kind){
  if(!buffers.has(kind)){
   const samples=renderAngelFoley(kind,{sampleRate:context.sampleRate});
   if(!samples.length)return null;
   const b=context.createBuffer(1,samples.length,context.sampleRate);
   b.copyToChannel(samples,0);buffers.set(kind,b);
  }
  return buffers.get(kind);
 }
 async function enable(){
  if(disposed)return false;
  wanted=true;
  if(!Context){failed=true;return false;}
  try{
   if(!context){
    context=new Context({latencyHint:'interactive'});output=context.createGain();output.gain.value=.26;output.connect(context.destination);
   }
   if(context.state!=='running')await context.resume();
   failed=false;
   const later=globalThis.requestIdleCallback??((f)=>setTimeout(f,60));
   later(prepare,{timeout:500});
   return running();
  }catch{failed=true;return false;}
 }
 function disable(){wanted=false;clearVoices();}
 function pause(){clearVoices();}
 return {
  status,enable,disable,pause,seed,reset(){gate.clear();clearVoices();},
  tick(list,now,{silence=false}={}){
   const items=gate.emit(list,now,silence||!running());
   if(!items.length)return 0;
   let count=0;
   for(const {kind} of items){
    const b=createBuffer(kind);if(!b)continue;
    if(voices.size>=2){const oldest=voices.values().next().value;voices.delete(oldest);try{oldest.stop();}catch{}}
    const voice=context.createBufferSource();voice.buffer=b;voice.connect(output);voices.add(voice);
    voice.onended=()=>{voice.disconnect();voices.delete(voice);};
    voice.start();count++;
   }
   return count;
  },
  dispose(){disposed=true;clearVoices();buffers.clear();output?.disconnect();void context?.close().catch(()=>{});context=null;output=null;}
 };
}
