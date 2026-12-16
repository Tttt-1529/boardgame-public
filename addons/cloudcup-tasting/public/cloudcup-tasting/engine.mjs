export const SEATS=2, PICKS=5;
export const MENUS=Object.freeze([
 Object.freeze({name:'晨雾茶席',fav:2,temperature:3,blurb:'花香是一号主角，求温润三刻。'}),
 Object.freeze({name:'午光果席',fav:1,temperature:5,blurb:'果味衬壶，求明快五刻。'}),
 Object.freeze({name:'晚霞对盏',fav:0,temperature:2,blurb:'以茶收尾，求清浅两刻。'})
]);
export const KINDS=Object.freeze(['茶叶','果片','花香','小点']);
const arrays=[
 [['云芽',1,1],['谷红',2,2],['柳尖',1,0],['松焙',2,2],['蜜叶',2,1],['暮青',1,0],['岩盏',2,2],['春毫',1,1]],
 [['白梨',2,-1],['杏脯',1,0],['山楂',2,-1],['熟桃',2,1],['甜梅',1,0],['金柑',2,-1],['雪橙',1,0],['桂圆',1,1]],
 [['桂香',2,1],['玉兰',1,0],['野菊',1,-1],['金蕊',1,1],['薄雾花',2,-1],['月白',2,0],['微茉',1,0],['木铃',2,1]],
 [['芝麻盏',2,1],['脆米',2,2],['软栗',1,1],['白酥',3,0],['栗茸',2,1],['茶饼',2,0],['麦卷',2,2],['梨糕',2,-1]]
];
export const CARDS=Object.freeze(Object.fromEntries(arrays.flatMap((l,k)=>l.map(([name,points,heat],i)=>{
 const id='c'+k+(i+1);return [id,Object.freeze({id,k,name,points,heat})];
}))));
const assert=(ok,text)=>{if(!ok)throw Error(text);};
function scramble(deck,seed){
 let s=seed>>>0;const u=new Uint32Array(1);
 const get=seed===undefined?()=>crypto.getRandomValues(u)[0]:()=>{
  let b=s=(s+0x6D2B79F5)>>>0;b=Math.imul(b^b>>>15,b|1);b^=b+Math.imul(b^b>>>7,b|61);return (b^b>>>14)>>>0;
 };
 for(let i=deck.length-1;i>0;i--){const n=i+1,c=0x100000000-(0x100000000%n);let r;do{r=get();}while(r>=c);
  const j=r%n;[deck[i],deck[j]]=[deck[j],deck[i]];
 }
}
const marker=g=>g.phase==='select'?'cup-'+g.round+'-'+g.pick:g.phase==='interlude'?'rest-'+g.round:null;
function deal(g){
 g.pending=[null,null];g.next=[false,false];g.pick=0;g.phase='select';
 for(const p of g.players){p.hand=[];p.spread=[];}
 for(let j=0;j<PICKS;j++)for(let k=0;k<SEATS;k++)g.players[(g.first+k)%2].hand.push(g.deck.pop());
}
export function initial({seed,first=0,names=['茶客甲','茶客乙']}={}){
 assert((first===0||first===1)&&names.length===2,'需要两个茶席。');
 const deck=Object.keys(CARDS);scramble(deck,seed);
 const g={phase:'select',first,round:0,pick:0,seq:0,deck,players:names.map(name=>({name,hand:[],spread:[],used:false,total:0,exact:0})),pending:[],next:[],history:[],last:null,finish:null};
 deal(g);return g;
}
export function score(spread,round){
 const c=spread.map(x=>({card:CARDS[x.id],warm:x.warm}));
 const menu=MENUS[round],basic=c.reduce((sum,x)=>sum+x.card.points,0),count=k=>c.filter(x=>x.card.k===k).length;
 const pairs=Math.min(count(0),count(1))*3,flavor=count(menu.fav);
 const heat=c.reduce((sum,x)=>sum+x.card.heat+(x.warm?2:0),0),diff=Math.abs(heat-menu.temperature);
 const temp=diff===0?4:diff===1?2:0;
 return {basic,pairs,flavor,heat,temp,goal:menu.temperature,exact:diff===0,total:basic+pairs+flavor+temp};
}
function finishCourse(g){
 const scores=g.players.map(p=>score(p.spread,g.round));
 for(let i=0;i<2;i++){
  g.players[i].total+=scores[i].total;if(scores[i].exact)g.players[i].exact++;
 }
 g.history.push({round:g.round,scores,plates:g.players.map(p=>structuredClone(p.spread))});
 if(g.round===MENUS.length-1){
  const totals=g.players.map(p=>p.total),exact=g.players.map(p=>p.exact);
  const d=totals[0]-totals[1]||exact[0]-exact[1];
  g.phase='finished';g.finish={totals,exact,winner:d===0?null:d>0?0:1};
 }else g.phase='interlude';
}
export function move(g,i,a){
 assert((i===0||i===1)&&a&&a.stage===marker(g)&&marker(g)!==null,'这个暗选或下一席已过，请按最新面板。');
 if(g.phase==='interlude'){
  assert(a.kind==='next','请先阅读本席的结算。');
  if(g.next[i])return g;
  const out=structuredClone(g);out.next[i]=true;
  if(out.next.every(Boolean)){out.round++;deal(out);}return out;
 }
 assert(a.kind==='choose'&&typeof a.warm==='boolean'&&typeof a.id==='string'&&Object.hasOwn(CARDS,a.id),'请选择一张有效的暗牌。');
 if(g.pending[i]){
  const p=g.pending[i];assert(p.id===a.id&&p.warm===a.warm,'你已确认这一手，请等待另一席。');return g;
 }
 const self=g.players[i];
 assert(self.hand.includes(a.id),'选择必须来自自己的当前手牌。');
 assert(!a.warm||!self.used,'这一席已经用过本局一次回温。');
 const out=structuredClone(g);out.pending[i]={id:a.id,warm:a.warm};
 if(!out.pending.every(Boolean))return out;
 const previous=out.pending.map(p=>({...p})),leftovers=out.players.map((p,j)=>p.hand.filter(id=>id!==previous[j].id));
 for(let k=0;k<2;k++){
  const p=out.players[k];p.spread.push(previous[k]);p.hand=leftovers[1-k];
  if(previous[k].warm)p.used=true;
 }
 out.last={round:out.round,pick:out.pick,plates:previous};
 out.pick++;out.seq++;out.pending=[null,null];
 if(out.pick===PICKS)finishCourse(out);return out;
}
export function visible(g,i){
 assert(i===0||i===1,'没有这个席位。');
 return {phase:g.phase,first:g.first,round:g.round,pick:g.pick,seq:g.seq,stage:marker(g),menu:MENUS[g.round],
  players:g.players.map((p,j)=>({name:p.name,count:p.hand.length,total:p.total,exact:p.exact,used:p.used,spread:structuredClone(p.spread),...(j===i?{hand:p.hand.slice()}:{})})),
  ready:g.pending.map(Boolean),ownPending:g.pending[i]?{...g.pending[i]}:null,next:g.next.slice(),
  history:structuredClone(g.history),last:g.last?structuredClone(g.last):null,finish:g.finish?structuredClone(g.finish):null};
}
