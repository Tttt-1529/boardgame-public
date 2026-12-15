import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import {VISION_ART_BY_GAME,VISION_FACES} from '../../social/identity-visions.mjs';
import './entry-assets.css';

const themes:Record<string,{title:string;portraits:string;focus:string;accent:string;ink:string}>={
 werewolf:{title:'狼人杀',portraits:'bloodmoon cupid darkknight demonhunter dreamer gargoyle gravekeeper guard hunter idiot knight merchant nightmare pureseer robber seer villager whitewolf witch wolf wolfbeauty wolfking wolfwitch',focus:'61%',accent:'#c4cef5',ink:'#101826'},
 avalon:{title:'阿瓦隆',portraits:'assassin brute cleric loyal lunatic merlin minion mordred morgana oberon percival revealer',focus:'55%',accent:'#f6d08c',ink:'#201916'},
 'cheese-thief':{title:'奶酪大盗',portraits:'follower sleeper thief trickster',focus:'57%',accent:'#ffd88a',ink:'#2c1b27'},
 werewords:{title:'狼人真言',portraits:'apprentice beholder doppel fortune mason mayor thing villager wolf wordminion wordseer',focus:'62%',accent:'#e5d492',ink:'#121d17'},
};
const completed=new Map<string,{url:string;image:HTMLImageElement}>();
const requests=new Map<string,Promise<boolean>>();
export const preparedArt=(url:string)=>completed.get(url)?.url??url;

function prepare(url:string,priority: RequestPriority = 'auto'){
 if(completed.has(url))return Promise.resolve(true);
 const existing=requests.get(url);
 if(existing)return existing;
 const task=(async()=>{
  let local='';
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(11000),priority});
   if(!response.ok)return false;
   local=URL.createObjectURL(await response.blob());
   const image=new Image();
   image.src=local;
   await image.decode();
   completed.set(url,{url:local,image});
   return true;
  }catch{
   if(local)URL.revokeObjectURL(local);
   return false;
  }finally{requests.delete(url);}
 })();
 requests.set(url,task);
 return task;
}

export function GameWordmark({title}: {title:string}){
 return <span className="game-wordmark" role="img" aria-label={title}>{Array.from(title).map((char,i)=><span key={i} aria-hidden="true">{char}</span>)}</span>;
}

export function SocialEntry({children}: {children:ReactNode}){
 const kind=location.pathname.replaceAll('/','');
 const theme=themes[kind];
 const artwork='/social-load/v40/'+kind+'.webp';
 const wordmark='/social-art/'+kind+'-wordmarks-v1/loading.webp';
 const [attempt,setAttempt]=useState(0),[done,setDone]=useState(0),[released,setReleased]=useState(false);
 const [failed,setFailed]=useState<number|null>(null),[splash,setSplash]=useState<{canvas:boolean;title:boolean}|null>(null);
 const roles=theme?.portraits.split(' ')??[];
 const visions: string[]=VISION_ART_BY_GAME[kind]??[];
 const count=roles.length+visions.length+3;
 useEffect(()=>{
  if(!theme)return;
  let active=true;
  const urls=['/entry-art/v54/'+kind+'.webp',...roles.map(role=>'/social-art/v6/'+kind+'/'+role+'.webp'),
   ...visions.map(type=>VISION_FACES[type].art)];
  const load=async(url:string,priority:RequestPriority='auto')=>{
   const ok=await prepare(url,priority);
   if(active)setDone(n=>n+1);
   return ok;
  };
  const opening=Promise.all([load(artwork,'high'),load(wordmark,'high')]).then(([canvas,title])=>{
   if(active)setSplash({canvas,title});
   return [canvas,title];
  });
  void Promise.all([opening,...urls.map(url=>load(url))]).then(([images,...results])=>{
   if(active)setFailed([...images,...results].filter(ok=>!ok).length);
  });
  return()=>{active=false;};
 },[attempt,kind,theme]);
 useEffect(()=>{
  if(!splash||failed!==0)return;
  const minimum=setTimeout(()=>setReleased(true),520);
  return ()=>clearTimeout(minimum);
 },[splash,failed]);
 if(!theme||released)return children;
 return <main data-game-preload data-game-theme={kind} className="social-entry-loading" style={{'--art-focus':theme.focus,'--loading-accent':theme.accent,'--loading-ink':theme.ink} as CSSProperties}>
  {splash?.canvas&&<img className="social-loading-canvas" src={preparedArt(artwork)} alt=""/>}
  <section aria-label="加载素材" aria-busy={failed===null}>
   <h1>{splash?.title?<img className="social-loading-title" src={preparedArt(wordmark)} alt={theme.title}/>:splash?theme.title:null}</h1>
   <div className="social-load-meter"><span>加载素材</span><output>{Math.round((done)/count*100)}%</output><progress aria-label="素材加载进度" max={count} value={done}/></div>
   {failed!==null&&failed>0&&<div className="social-load-recovery"><p role="status">部分素材加载失败</p><button onClick={()=>{setFailed(null);setDone(0);setAttempt(n=>n+1);}}>重试</button><button onClick={()=>setReleased(true)}>继续进入</button></div>}
  </section>
 </main>;
}
