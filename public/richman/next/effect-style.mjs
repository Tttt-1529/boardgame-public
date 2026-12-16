import {ANGEL_TRAP_RECOIL_MS,angelTrapContact} from './angel-trap-timing.mjs';
// Display-only cue contract. No rules, randomness or scoring depend on these effects.
export const EFFECTS=Object.freeze({
 dice:{prop:'prop-die',icon:'🎲',label:'掷骰',color:'#77ECF6',accent:'#FFF1B6',shape:'dice'},
 remote:{prop:'prop-remote',icon:'◎',label:'定点锁定',color:'#54EBF5',accent:'#C5FFFA',shape:'target'},
 build:{prop:'prop-hammer',icon:'◆',label:'施工升级',color:'#FFC244',accent:'#FFEBA0',shape:'build'},
 reverse:{prop:'prop-compass',icon:'↶',label:'方向改变',color:'#DB8DFF',accent:'#FFCFFD',shape:'turn'},
 shield:{prop:'prop-shield',icon:'⬡',label:'护盾展开',color:'#6FCBFF',accent:'#D6F4FF',shape:'guard'},
 block:{prop:'prop-shield',icon:'⬡',label:'护盾挡下',color:'#A2F6FF',accent:'#F2FFFF',shape:'guard'},
 launch:{prop:'prop-burst',icon:'✴',label:'冲击弹',color:'#FF6F6D',accent:'#FFD16D',shape:'shot'},
 trap:{prop:'prop-trap',icon:'◈',label:'陷阱布置',color:'#FFB658',accent:'#FFEFC0',shape:'trap'},
 'trap-hit':{prop:'prop-trap',icon:'⚡',label:'触发陷阱',color:'#F98164',accent:'#FFF0A0',shape:'shock'},
 fortune:{prop:'prop-charm',icon:'✦',label:'晴铃赐福',color:'#FFE060',accent:'#EDFF99',shape:'blessing'},
 tide:{prop:'landmark-wing-gate',icon:'⇄',label:'隐潮高桥',color:'#63fff1',accent:'#ffe77f',shape:'blessing'},
 sprout:{prop:'prop-gift',icon:'❧',label:'芽芽赠卡',color:'#9efb86',accent:'#fff6a8',shape:'gift'},
 fog:{prop:'spirit-fog',icon:'☂',label:'雾伞附身',color:'#BDACFC',accent:'#A4B6FC',shape:'mist'},
 purchase:{prop:'prop-coin',icon:'✚',label:'购入地产',color:'#9FF3A6',accent:'#FFFFB4',shape:'coins'},
 debit:{prop:'prop-coin',icon:'◉',label:'支付租金',color:'#FEBD72',accent:'#FFDFA9',shape:'transfer'},
 reward:{prop:'prop-coin',icon:'✚',label:'收到奖励',color:'#FEE365',accent:'#F9FFC8',shape:'coins'},
 supply:{prop:'prop-gift',icon:'❊',label:'拿到补给',color:'#67F2BA',accent:'#B5FEF1',shape:'gift'},
 ticket:{prop:'prop-ticket',icon:'◇',label:'彩票开奖',color:'#FBC4FF',accent:'#FFDFC2',shape:'gift'},
 victory:{prop:'prop-trophy',icon:'✦',label:'比赛胜利',color:'#FFD161',accent:'#FF81B8',shape:'confetti'}
});
export const LOW_KEY='richman-reduced-motion';
export const reducedMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||(()=>{try{return localStorage.getItem(LOW_KEY)==='on';}catch{return false;}})();
const clamp=v=>Math.max(0,Math.min(1,v));
export function cues(game,now){
 const m=game?.motion;
 if(m&&now>=m.start-150&&now<m.end+35){
  const p=clamp((now-m.start)/Math.max(m.end-m.start,1)),id=m.serial;
  if(m.kind==='walk'){
   const n=m.path.length,a=[];
   for(const [i,x] of (m.stepsFX??[]).entries()){
    const trapAt=x.key==='trap-hit'?angelTrapContact(game,x):null;
    if(trapAt!==null){
     // The planted object, recoil, caption and sound share the same start.
     const span=Math.min(ANGEL_TRAP_RECOIL_MS,m.end-trapAt);
     if(now>=trapAt&&now<trapAt+span)a.push({...x,id:id+'-'+i,phase:clamp((now-trapAt)/span),actor:m.actor});
     continue;
    }
    const centre=m.cadence?x.step*m.cadence/(m.end-m.start):x.step/n,span=Math.max(.29,1/n),nudge=clamp((p-centre+.43*span)/span);
    if(x.key==='trap'){ // the rules use this step cue only for a road barrier
     const contact=m.start+centre*(m.end-m.start);
     if(now>=contact)a.push({...x,id:id+'-'+i,phase:clamp((now-contact)/Math.max(1,m.end-contact)),actor:m.actor,variant:'barrier-stop'});
    }else if(p>=centre-.43*span&&p<=centre+.57*span)a.push({...x,id:id+'-'+i,phase:nudge,actor:m.actor});
   }
   return a;
  }
  const fx=m.fx??(m.card?{key:m.card,target:m.target,tile:m.tile}:m.kind==='dice'?{key:'dice',value:m.value}:m.kind==='build'?{key:'build',tile:m.tile}:null);
  if(fx&&EFFECTS[fx.key]){
   if(fx.key==='launch'&&fx.variant==='blocked'&&p>=.58)return [{...fx,key:'block',id:id+'-blocked',phase:(p-.58)/.42,actor:m.actor}];
   return [{...fx,id,phase:p,actor:m.actor,...(m.card==='barrier'&&fx.key==='trap'?{variant:'barrier-set'}:{})}];
  }
 }
 if(game?.result?.at&&now<game.result.at+2700)return [{id:'victory-'+game.result.at,key:'victory',phase:clamp((now-game.result.at)/2700),actor:game.result.winners[0]}];
 return [];
}
export function cueLabel(cue){
 const s=EFFECTS[cue.key];
 if(!s)return '';
 if(cue.estateChange?.tile===cue.tile&&['park','mall'].includes(cue.estateChange?.to)){
  const target=cue.estateChange.to==='park'?'公园':'商场';
  return cue.phase<.54?'改建卡 · 拆除旧建筑':'改建卡 · 改为'+target;
 }
 if(cue.key==='remote'||cue.key==='dice')return s.label+(cue.value?' · '+cue.value+' 点':'');
 if(cue.key==='tide')return (cue.mechanism??s.label)+(cue.mechanism?(cue.variant==='open'?' · 线路 B':' · 线路 A'):cue.variant==='open'?' · 已开启':' · 已关闭');
 if(cue.key==='trap'&&cue.variant==='barrier-stop')return '在路障前停止';
 if(cue.key==='trap'&&cue.variant==='barrier-set')return '路障已放置';
 if(cue.key==='fortune'&&cue.spiritForm==='wealth')return '财神附身';
 if(cue.key==='fog'&&cue.spiritForm==='poor')return '穷神附身';
 if(cue.discount)return '购入地产 · 角色折扣';
 if(cue.key==='launch'&&cue.variant==='hit'&&cue.phase>.65)return cue.amount?'命中 · −'+cue.amount.toLocaleString('zh-CN'):'命中';
 if(cue.key==='debit'||cue.key==='trap-hit')return cue.amount?s.label+' · −'+cue.amount.toLocaleString('zh-CN'):s.label;
 if(cue.key==='reward'&&cue.amount)return s.label+' · +'+cue.amount.toLocaleString('zh-CN');
 return s.label;
}
