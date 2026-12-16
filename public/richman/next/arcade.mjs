// Independent arcade simulations. Original timing, graphics, thresholds and pay tables.
// Launch press (two game families / sorting rule):
// https://games.sina.cn/gn/ol/2022-10-14/detail-imqmmthc0875675.d.html
// Contemporary 3DM play report (coin game):
// https://www.3dmgame.com/score/3742848.html
// 2022 first-hand review (four firing rows): https://www.gamersky.com/review/202210/1528427.shtml
export const ARCADE=Object.freeze({
 fuse:{label:'拆炸弹',icon:'✦',rules:'记住屏幕上的颜色顺序，再逐一选出正确格。失误即结算。'},
 dolls:{label:'投娃娃',icon:'🧸',rules:'蓝色娃娃入蓝篮，粉色娃娃入粉篮，炸弹玩具丢进废料桶。炸弹误投会清空该篮并结束。'},
 coins:{label:'接金币',icon:'◎',rules:'每拍移到金币所在的一格。先看下落标记，再选左、中或右。'},
 balloons:{label:'射气球',icon:'🎈',rules:'四排会随机出现气球。每波最多射两次，击中一排就消掉该排气球。'},
});
const COLORS=['mint','gold','iris','coral'];
const BINS=['blue','pink','waste'];
const LANES=['left','middle','right'];
const ROWS=['row1','row2','row3','row4'];
const NAMES={row1:'第一排',row2:'第二排',row3:'第三排',row4:'第四排',mint:'薄荷绿',gold:'金黄',iris:'星紫',coral:'珊瑚红',blue:'蓝篮',pink:'粉篮',waste:'废料桶',left:'左格',middle:'中格',right:'右格',bomb:'炸弹玩具',remember:'记好了',cashout:'提前结算'};
const KEYS={mint:'◆',gold:'☀',iris:'✿',coral:'●',blue:'💙',pink:'🌸',bomb:'◈',left:'①',middle:'②',right:'③'};
const SYMBOL={mint:'◆',gold:'☀',iris:'✿',coral:'●',blue:'蓝色娃娃',pink:'粉色娃娃',bomb:'炸弹玩具'};
const RATE={fuse:180,dolls:160,coins:150,balloons:110};
const rotation=Object.keys(ARCADE);
export const arcadeFor=id=>rotation[((Number(id)||0)%rotation.length+rotation.length)%rotation.length];
export function createArcade(kind,random){
 if(!Object.hasOwn(ARCADE,kind)||typeof random!=='function')throw TypeError('无效小游戏参数');
 const roll=xs=>{const v=random(xs.length);if(!Number.isInteger(v)||v<0||v>=xs.length)throw RangeError('无效随机结果');return xs[v];};
 const source=kind==='fuse'?COLORS:kind==='coins'?LANES:['blue','pink','blue','pink','bomb'];
 const total=kind==='fuse'?5:kind==='coins'?8:kind==='balloons'?5:10;
 const deck=Array.from({length:total},()=>{if(kind!=='balloons')return roll(source);const first=roll(ROWS);return [first,roll(ROWS.filter(r=>r!==first))];});
 // To teach the actual mechanic, the user is guaranteed at least one toy and both doll colors.
 if(kind==='dolls'){deck[0]=roll(['blue','pink']);deck[2]='bomb';deck[4]=deck[0]==='blue'?'pink':'blue';}
 return {kind,deck,total,step:0,points:0,bins:{blue:0,pink:0,waste:0},phase:kind==='fuse'?'study':'play',shots:0,popped:[],finished:false,reward:0,last:null};
}
export function arcadeOptions(a){
 if(!a||a.finished)return [];
 const options=a.phase==='study'?['remember']:a.kind==='fuse'?COLORS:a.kind==='dolls'?BINS:a.kind==='balloons'?ROWS:LANES;
 return [...options,'cashout'].map(key=>({type:'arcade',key}));
}
function end(a){a.phase='end';a.finished=true;a.reward=RATE[a.kind]*a.points;return a;}
export function arcadePlay(a,action){
 if(!action||Object.keys(action).length!==2||!arcadeOptions(a).some(op=>op.type===action.type&&op.key===action.key))throw RangeError('无效小游戏操作');
 const {key}=action;
 if(key==='cashout'){a.last='已提前结算';return end(a);}
 if(key==='remember'){a.phase='play';a.last=null;return a;}
 const target=a.deck[a.step];
 if(a.kind==='balloons'){
  a.shots++;
  if(target.includes(key)&&!a.popped.includes(key)){a.popped.push(key);a.points++;a.last=NAMES[key]+'命中';}
  else a.last=NAMES[key]+'未命中';
  if(a.shots<2&&a.popped.length<target.length)return a;
  a.shots=0;a.popped=[];
 }else if(a.kind==='dolls'){
  if(target==='bomb'&&key!=='waste'){
   a.points-=a.bins[key];a.bins[key]=0;a.last=NAMES[key]+'清空，本局结束';a.step++;return end(a);
  }
  if(key===target){a.bins[key]++;a.points++;a.last='投入'+NAMES[key];}
  else if(target==='bomb'&&key==='waste'){a.bins.waste++;a.last='已把炸弹玩具投入废料桶';}
  else a.last='娃娃放错了，没有得分';
 }else if(key===target){
  a.points++;a.last=a.kind==='coins'?'接到金币':'颜色正确';
 }else {
  a.last=a.kind==='coins'?'漏接了一枚':'顺序不对，挑战结束';
  if(a.kind==='fuse'){a.step++;return end(a);}
 }
 a.step++;
 return a.step>=a.total?end(a):a;
}
export function arcadeView(a,isActor){
 if(!a)return null;
 const {kind,total,step,points,bins,phase,finished,reward,last}=a;
 const v={kind,total,step,points,bins:{...bins},phase,finished,reward,last};
 if(isActor&&!finished){
  if(kind==='fuse'&&phase==='study')v.study=[...a.deck];
  if(kind==='balloons'){v.now=a.deck[step].filter(x=>!a.popped.includes(x));v.shots=2-a.shots;}
  else if(kind!=='fuse')v.now=a.deck[step];
 }
 return v;
}
export function arcadeBot(a){
 if(!a||a.finished)return null;
 const key=a.phase==='study'?'remember':a.kind==='balloons'?a.deck[a.step].find(x=>!a.popped.includes(x)):a.deck[a.step];
 return {type:'arcade',key:a.kind==='dolls'&&key==='bomb'?'waste':key};
}
export function arcadeLabel(action){
 if(action.type!=='arcade')return '';
 return (KEYS[action.key]?KEYS[action.key]+' ':'')+(NAMES[action.key]??'');
}
const h=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function arcadeCopy(a){
 if(!a||!Object.hasOwn(ARCADE,a.kind))return '';
 const d=ARCADE[a.kind],glyph=k=>'<i class="rm-arcade-token rm-arcade-'+h(k)+'">'+h(KEYS[k]??'')+' <span>'+h(SYMBOL[k]??NAMES[k]??'')+'</span></i>';
 const row=a.kind==='balloons'&&Array.isArray(a.now)?'<div class="rm-arcade-track rm-arcade-rows" aria-label="气球排列">'+ROWS.map(k=>'<b aria-label="'+h(NAMES[k])+'">'+(a.now.includes(k)?'🎈':'·')+'</b>').join('')+'</div><p>本波还可射 '+h(a.shots)+' 次</p>':a.kind==='coins'&&a.now?'<div class="rm-arcade-track" aria-label="下落金币">'+LANES.map(k=>'<b'+(k===a.now?' class="is-coin"':'')+' aria-label="'+h(NAMES[k])+'">'+(k===a.now?'◎':'·')+'</b>').join('')+'</div>':Array.isArray(a.study)?'<div class="rm-arcade-order" aria-label="记忆序列">'+a.study.map(glyph).join('')+'</div>':a.now?'<div class="rm-arcade-item">'+glyph(a.now)+'</div>':'';
 return '<section class="rm-arcade" aria-label="街机挑战"><h4>'+d.icon+' '+d.label+'</h4><p>'+d.rules+'</p>'+row+
  (a.kind==='dolls'?'<p>💙 蓝篮 '+a.bins.blue+'　🌸 粉篮 '+a.bins.pink+'</p>':'')+
  '<p class="rm-arcade-status" aria-live="polite">进度 '+h(a.step)+' / '+h(a.total)+'　得分 '+h(a.points)+(a.last?'　'+h(a.last):'')+'</p></section>';
}
