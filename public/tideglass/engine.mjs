// Original Tideglass Workshop data and state machine. No artwork, board or card lists are imported.
export const HUES=['ember','iris','pine','lilac','sun'];
export const TYPES=[...HUES,'pearl','gold'];
export const WORDS={ember:'绯砂',iris:'潮蓝',pine:'松绿',lilac:'雾紫',sun:'蜜日',pearl:'月贝',gold:'金钥'};
export const GOALS={renown:18,seal:8,signature:9};
export const SUPPLY=Object.freeze({ember:4,iris:4,pine:4,lilac:4,sun:4,pearl:3,gold:3});
export const ABILITIES={none:'无即时效果',favor:'领一枚航标',snatch:'挑走对手一枚非金材料',gather:'从潮盘拿一枚同色材料',again:'完成这手后再行动一次',mirror:'选择一种已有工坊颜色'};
const titles=[
 ['红汐灯台','织珊转轮','绯砂小炉','归潮桥灯','赤日望塔','橘帆长廊','石榴门拱','绯浪熔窗','落晖总署','焰海灯群'],
 ['蓝湾回廊','雨蓝风匣','回声雨针','冰弧引水','雾鲸栈桥','虹潮铁轨','晴空滴塔','蓝砂横渡','深湾观测台','泊星电桥'],
 ['绿藤窗楣','晚松香站','绿色雨表','苔井作坊','青湾挂角','森汐浮台','羽松齿轮','绿苔铜梯','沉林大桥','归鸟榫台'],
 ['紫纱灯标','暮铃小艇','夜纱港窗','紫岸巡轮','薰草凉桥','残月瓷井','雾紫灯厅','暮星地标','花夜密库','星沙升降机'],
 ['日纹时钟','金沙标尺','黄昏灯罩','琥珀系泊','暮光阀台','金穗玻璃桥','蜜日门牌','曦光测塔','晨曦塔群','金蝉望灯']
];
const recipes=[
 {band:1,need:[0,2,1,0,0],points:0,seals:0,ability:'favor'},
 {band:1,need:[0,0,2,1,0],points:0,seals:0,ability:'gather'},
 {band:1,need:[1,0,0,1,2],points:1,seals:0,ability:'none'},
 {band:1,need:[1,1,0,0,1],points:0,seals:1,ability:'none'},
 {band:2,need:[0,3,0,2,0],points:2,seals:1,ability:'none'},
 {band:2,need:[2,0,1,0,2],points:2,seals:0,ability:'again'},
 {band:2,need:[0,1,0,2,2],points:1,seals:2,ability:'snatch',pearl:1},
 {band:3,need:[2,3,0,3,0],points:4,seals:1,ability:'favor'},
 {band:3,need:[0,2,3,0,3],points:5,seals:0,ability:'gather',pearl:1},
 {band:3,need:[2,0,2,3,0],points:3,seals:2,ability:'again'}
];
const burstNames=['洄游棱镜','涌泉折镜','极光照镜','浮岛分镜','霞湾光匣'];
export const CARDS=Object.freeze(Object.fromEntries(HUES.flatMap((h,k)=>[
 ...recipes.map((r,i)=>{
  const cost=Object.fromEntries(r.need.flatMap((n,j)=>n?[[HUES[(k+j)%5],n]]:[]));if(r.pearl)cost.pearl=r.pearl;
  const id='g'+k+'-'+i;return [id,Object.freeze({id,name:titles[k][i],hue:h,...r,cost:Object.freeze(cost)})];
 }),
 ['m'+k,Object.freeze({id:'m'+k,name:burstNames[k],hue:null,band:2,cost:Object.freeze({[h]:2,[HUES[(k+2)%5]]:2,pearl:1}),points:2,seals:1,ability:'mirror'})]
])));
export const CHARTERS=Object.freeze({
 beacon:{name:'灯塔执照',points:2,ability:'favor'},
 dock:{name:'泊位执照',points:2,ability:'snatch'},
 registry:{name:'海图执照',points:3,ability:'none'},
 voyage:{name:'夜航执照',points:1,ability:'again'}
});
const BLOCKED=new Set([0,5,24,29]);
const GRID=Array.from({length:30},(_,i)=>i).filter(i=>!BLOCKED.has(i));
const FILL=[...GRID].sort((a,b)=>{
 const metric=i=>Math.abs(i%6-2.5)+Math.abs(Math.floor(i/6)-2);
 return metric(a)-metric(b)||b%6-a%6||a-b;
});
const TRACKS=[1,2,3];
const OPEN={1:6,2:5,3:3};
const empty=()=>Object.fromEntries(TYPES.map(t=>[t,0]));
const sum=p=>TYPES.reduce((n,k)=>n+p[k],0);
function rng(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/2**32;}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function fill(s){for(const i of FILL){if(s.grid[i]===null&&s.bag.length)s.grid[i]=s.bag.pop();}}
const newSeat=name=>({name,tokens:empty(),built:[],reserved:[],charters:[],favor:0,milestones:[]});
export function initial({seed=42,first=0,names=['船匠甲','船匠乙']}={}){
 if(![0,1].includes(first)||!Array.isArray(names)||names.length!==2)throw Error('bad setup');
 const s={schema:1,phase:'main',pre:'favor',seed:seed>>>0,rng:seed>>>0,active:first,first,turn:1,grid:Array(30).fill(null),bag:[],available:{1:[],2:[],3:[]},decks:{1:[],2:[],3:[]},charters:Object.keys(CHARTERS),players:names.map(newSeat),pending:null,replay:false,finish:null,log:[]};
 s.players[1-first].favor=1;
 s.bag=shuffle(s,TYPES.flatMap(k=>Array(SUPPLY[k]).fill(k)));fill(s);
 for(const band of TRACKS){
  s.decks[band]=shuffle(s,Object.values(CARDS).filter(c=>c.band===band).map(c=>c.id));
  while(s.available[band].length<OPEN[band])s.available[band].push(s.decks[band].pop());
 }
 assertState(s);return s;
}
const note=(s,kind,data={})=>{s.log.push({kind,turn:s.turn,seat:s.active,...data});if(s.log.length>20)s.log.shift();};
function favor(s,seat){
 const p=s.players[seat],other=s.players[1-seat];
 if(p.favor+other.favor>=3&&other.favor>0){other.favor--;p.favor++;}
 else if(p.favor<3)p.favor++;
}
export function scores(p){
 const byColor=Object.fromEntries(HUES.map(h=>[h,0]));
 let renown=0, seal=0;
 for(const {id,hue} of p.built){const c=CARDS[id];renown+=c.points;seal+=c.seals;byColor[hue]+=c.points;}
 for(const id of p.charters)renown+=CHARTERS[id].points;
 return {renown,seal,signature:Math.max(...Object.values(byColor)),byColor};
}
function discounts(p){const out=Object.fromEntries(HUES.map(h=>[h,0]));for(const c of p.built)out[c.hue]++;return out;}
export function quote(p,id){
 const c=CARDS[id],off=discounts(p),need=empty();if(!c)return null;
 for(const k of [...HUES,'pearl']){
  const req=Math.max(0,(c.cost[k]??0)-(off[k]??0));
  need[k]=Math.min(req,p.tokens[k]);need.gold+=req-need[k];
 }
 return need.gold<=p.tokens.gold?need:null;
}
function takeLines(grid){
 const out=[],dirs=[[0,1],[1,0],[1,1],[1,-1]];
 for(const i of GRID){
  if(!grid[i]||grid[i]==='gold')continue;
  out.push({kind:'take',cells:[i]});
  for(const [dr,dc] of dirs){
   const cells=[i],row=Math.floor(i/6),col=i%6;
   for(let j=1;j<=2;j++){
    const y=row+dr*j,x=col+dc*j,k=y*6+x;
    if(y<0||y>4||x<0||x>5||!grid[k]||grid[k]==='gold')break;
    cells.push(k);out.push({kind:'take',cells:[...cells]});
   }
  }
 }
 return out;
}
const market=s=>TRACKS.flatMap(b=>s.available[b]);
function main(s,p){
 const out=takeLines(s.grid),g=GRID.filter(i=>s.grid[i]==='gold'),ids=[...market(s),...p.reserved.map(r=>r.id)];
 if(p.reserved.length<3)for(const cell of g){
  for(const id of market(s))out.push({kind:'reserve',cell,id});
  for(const band of TRACKS.filter(b=>s.decks[b].length))out.push({kind:'reserveHidden',cell,band});
 }
 for(const id of ids){if(CARDS[id].ability==='mirror'&&!p.built.length)continue;const pay=quote(p,id);if(pay)out.push({kind:'buy',id});}
 return out;
}
export function legal(s,seat){
 if(s.phase==='finished'||s.active!==seat)return [];
 const p=s.players[seat],other=s.players[1-seat],pending=s.pending;
 if(pending){
  if(pending.kind==='mirror')return [...new Set(p.built.map(x=>x.hue))].map(hue=>({kind:'mirror',hue}));
  if(pending.kind==='gather')return GRID.filter(i=>s.grid[i]===pending.hue).map(cell=>({kind:'gather',cell}));
  if(pending.kind==='snatch')return TYPES.filter(hue=>hue!=='gold'&&other.tokens[hue]).map(hue=>({kind:'snatch',hue}));
  if(pending.kind==='charter')return s.charters.map(id=>({kind:'charter',id}));
  if(pending.kind==='trim')return TYPES.filter(hue=>p.tokens[hue]).map(hue=>({kind:'trim',hue}));
  return [];
 }
 const out=main(s,p);
 if(s.bag.length&&(s.pre!=='locked')&&GRID.some(i=>s.grid[i]===null))out.push({kind:'refill'});
 if(s.pre==='favor'&&p.favor)for(const cell of GRID.filter(i=>s.grid[i]&&s.grid[i]!=='gold'))out.push({kind:'favor',cell});
 if(!out.length)out.push({kind:'pass'});
 return out;
}
function grab(s,p,i){p.tokens[s.grid[i]]++;s.grid[i]=null;}
function stockRemove(s,id){
 const c=CARDS[id],row=s.available[c.band],i=row.indexOf(id);
 if(i<0)return false;
 const next=s.decks[c.band].pop();if(next===undefined)row.splice(i,1);else row[i]=next;
 return true;
}
function checkpoints(s){
 const p=s.players[s.active],{seal}=scores(p),checkpoint=[3,6].find(k=>seal>=k&&!p.milestones.includes(k));
 if(checkpoint!==undefined){p.milestones.push(checkpoint);if(s.charters.length){s.pending={kind:'charter'};return;}}
 if(sum(p.tokens)>10){s.pending={kind:'trim'};return;}
 const v=scores(p),paths=Object.keys(GOALS).filter(k=>v[k]>=GOALS[k]);
 if(paths.length){s.phase='finished';s.finish={winner:s.active,paths,turn:s.turn};note(s,'win',{paths});return;}
 if(s.turn>=225){s.phase='finished';s.finish={winner:null,paths:[],turn:s.turn};note(s,'draw');return;}
 if(!s.replay)s.active=1-s.active;
 s.turn++;s.replay=false;s.pre='favor';
}
function effect(s,code,hue){
 const p=s.players[s.active],other=s.players[1-s.active];
 if(code==='favor')favor(s,s.active);
 if(code==='again')s.replay=true;
 if(code==='gather'&&s.grid.includes(hue)){s.pending={kind:code,hue};return;}
 if(code==='snatch'&&TYPES.some(k=>k!=='gold'&&other.tokens[k])){s.pending={kind:code};return;}
 checkpoints(s);
}
function same(a,b){
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(a).length!==Object.keys(b).length)return false;
 return Object.entries(a).every(([k,v])=>Array.isArray(v)?Array.isArray(b[k])&&v.length===b[k].length&&v.every((x,i)=>x===b[k][i]):v===b[k]);
}
export function move(before,seat,input){
 const a=legal(before,seat).find(v=>same(v,input));
 if(!a)throw Error('这不是当前席位可执行的操作。');
 const s=structuredClone(before),p=s.players[seat],q=s.players[1-seat];
 const pending=s.pending;s.pending=null;
 switch(a.kind){
  case 'favor':p.favor--;note(s,'favor',{cell:a.cell,type:s.grid[a.cell]});grab(s,p,a.cell);break;
  case 'refill':shuffle(s,s.bag);fill(s);favor(s,1-seat);s.pre='locked';note(s,'refill');break;
  case 'take':{
   const taken=a.cells.map(i=>s.grid[i]);if(taken.length===3&&taken.every(k=>k===taken[0])||taken.filter(k=>k==='pearl').length>=2)favor(s,1-seat);
   note(s,'take',{types:taken,cells:a.cells});for(const i of a.cells)grab(s,p,i);checkpoints(s);break;
  }
  case 'reserve':case 'reserveHidden':{
   const hidden=a.kind==='reserveHidden',id=hidden?s.decks[a.band].pop():a.id;
   if(!hidden)stockRemove(s,id);
   p.reserved.push({id,hidden,band:CARDS[id].band});grab(s,p,a.cell);
   note(s,'reserve',{band:CARDS[id].band});checkpoints(s);break;
  }
  case 'buy':{
   const c=CARDS[a.id],pay=quote(p,a.id);
   for(const k of TYPES)for(let n=0;n<pay[k];n++){p.tokens[k]--;s.bag.push(k);}
   if(!stockRemove(s,a.id))p.reserved.splice(p.reserved.findIndex(v=>v.id===a.id),1);
   note(s,'buy',{id:a.id});
   if(c.ability==='mirror'){s.pending={kind:'mirror',card:a.id};break;}
   p.built.push({id:c.id,hue:c.hue});effect(s,c.ability,c.hue);break;
  }
  case 'mirror':p.built.push({id:pending.card,hue:a.hue});note(s,'mirror',{hue:a.hue});checkpoints(s);break;
  case 'gather':grab(s,p,a.cell);note(s,'gather',{cell:a.cell,type:pending.hue});checkpoints(s);break;
  case 'snatch':q.tokens[a.hue]--;p.tokens[a.hue]++;note(s,'snatch',{type:a.hue});checkpoints(s);break;
  case 'charter':p.charters.push(a.id);s.charters=s.charters.filter(x=>x!==a.id);note(s,'charter',{id:a.id});effect(s,CHARTERS[a.id].ability);break;
  case 'trim':p.tokens[a.hue]--;s.bag.push(a.hue);note(s,'trim',{type:a.hue});checkpoints(s);break;
  case 'pass':note(s,'pass');checkpoints(s);break;
  default:throw Error('Unknown transition');
 }
 assertState(s);return s;
}
export function assertState(s){
 const all=[...s.grid.filter(Boolean),...s.bag,...s.players.flatMap(p=>TYPES.flatMap(k=>Array(p.tokens[k]).fill(k)))];
 if(s.grid.length!==30||[...BLOCKED].some(i=>s.grid[i]!==null)||all.length!==26||TYPES.some(k=>all.filter(x=>x===k).length!==SUPPLY[k]))throw Error('材料守恒失败');
 if(![0,1].includes(s.active)||s.players.length!==2||s.players.some(p=>p.reserved.length>3||p.favor<0)||s.players.reduce((n,p)=>n+p.favor,0)>3)throw Error('回合数据错误');
 const cards=[...market(s),...TRACKS.flatMap(k=>s.decks[k]),...s.players.flatMap(p=>[...p.built.map(c=>c.id),...p.reserved.map(c=>c.id)]),...(s.pending?.kind==='mirror'?[s.pending.card]:[])];
 if(cards.length!==Object.keys(CARDS).length||new Set(cards).size!==cards.length||cards.some(id=>!CARDS[id]))throw Error('图纸资源守恒失败');
}
export function visible(s,seat){
 return {phase:s.phase,pre:s.pre,active:s.active,first:s.first,turn:s.turn,grid:[...s.grid],bagCount:s.bag.length,
  blocked:[...BLOCKED],available:structuredClone(s.available),deckCount:Object.fromEntries(TRACKS.map(b=>[b,s.decks[b].length])),
  charters:[...s.charters],pending:s.pending?{kind:s.pending.kind,...(s.active===seat&&s.pending.card?{card:s.pending.card}:{})}:null,
  players:s.players.map((p,i)=>({name:p.name,tokens:{...p.tokens},work:scores(p),discounts:discounts(p),favor:p.favor,built:p.built.map(x=>({...x})),
    reserved:p.reserved.map(r=>i===seat?{...r}:{hidden:true,band:r.band}),charters:[...p.charters]})),
  legal:legal(s,seat),finish:s.finish?structuredClone(s.finish):null,log:s.log.map(x=>({...x}))
 };
}
