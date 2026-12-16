// Original harbor miniatures. Coordinates use the craft's beam, height and
// keel. They are decor, never enter road/sea routing, owner logic or HUD.
export const HARBOR_FLEET=Object.freeze([
 {id:'postal',kind:'launch',x:-14.28,z:8.60,size:1.15,yaw:-.45},
 {id:'shoal',kind:'sail',x:-12.15,z:11.35,size:.82,yaw:.55},
 {id:'pearl',kind:'cargo',x:.10,z:10.76,size:.96,yaw:-.78},
 {id:'outer',kind:'sail',x:12.45,z:.36,size:.78,yaw:.76},
 {id:'night',kind:'launch',x:16.02,z:5.38,size:.79,yaw:.52}
].map(Object.freeze));
export const HARBOR_FINISH=Object.freeze({
 hullBlue:'#335263',hullRed:'#A4543D',hullTeal:'#347365',
 deckGold:'#E5B77A',railSand:'#FFF0CA',ripe:'#B97442',
 amber:'#D5A54E',cloth:'#FFDEA1',strake:'#8F6B5A',waterGlint:'#69B8B0',tipGlint:'#B0D6C9'
});
const h=Object.freeze({
 launch:[.48,1.23,'hullRed'],sail:[.405,1.13,'hullTeal'],cargo:[.52,1.18,'hullBlue']
});
export function harborDetails(kind){
 if(!Object.hasOwn(h,kind))return null;
 const [beam,long,paint]=h[kind],parts=[];
 function add(shape,color,x,y,z,w,t,d,{yaw=0,pitch=0,roll=0,floating=false}={}){
  parts.push({shape,color,x,y,z,w,t,d,yaw,pitch,roll,floating});
 }
 // A high curved gunwale, lighter deck and dark keel read before the trim.
 add('soft',paint,0,.10,0,beam,.178,long);
 add('soft','deckGold',0,.205,.025,beam*.87,.058,long*.88);
 add('soft','strake',0,.024,-.095,beam*.86,.060,long*.86);
 add('soft','railSand',0,.244,long*.54,beam*.49,.032,long*.20);
 for(const s of [-1,1]){
  add('beam','railSand',s*beam*.78,.202,-.08,.039,.035,long*1.32,{yaw:-s*.057});
  add('rock','waterGlint',s*(beam*.74+.09),.008,long*.54,.039,.008,long*.33,{yaw:s*.25,floating:true});
  add('rock','tipGlint',s*(beam+.080),.011,-long*.49,.039,.008,long*.26,{yaw:-s*.24,floating:true});
  add('rock','waterGlint',s*(beam+.15),.007,-long*1.06,.041,.008,long*.37,{yaw:-s*.23,floating:true});
 }
 if(kind==='launch'){
  add('beam',paint,0,.377,.05,.64,.31,.85);
  add('soft','railSand',0,.555,.05,.409,.086,.515);
  add('beam','hullBlue',0,.438,.493,.48,.145,.027);
  for(const sign of [-1,1]){
   add('beam','hullBlue',sign*.327,.439,.078,.014,.122,.50);
   add('beam','railSand',sign*.337,.438,.066,.014,.134,.028);
   add('beam','deckGold',sign*.309,.277,-.69,.073,.040,.34);
  }
  add('cyl','hullBlue',-.147,.659,-.21,.053,.216,.053,{roll:.095});
  add('cyl','amber',-.152,.766,-.21,.063,.048,.063);
  add('soft','railSand',0,.395,.895,.086,.065,.060);
 }else if(kind==='sail'){
  add('cyl','wood',-.065,.776,.026,.029,1.27,.027);
  add('beam','wood',-.055,.430,-.330,.033,.045,1.11,{pitch:-.135});
  add('sail','cloth',-.053,.908,-.313,.90,.964,.135,{yaw:-Math.PI/2,roll:-.065});
  add('sail','railSand',.113,.763,.49,.49,.65,.10,{yaw:-Math.PI/2,roll:.03});
  add('soft','amber',-.063,1.425,.024,.043,.044,.043);
  add('beam','deckGold',0,.27,-.73,.47,.17,.34);
 }else{
  for(const [x,z,depth] of [[-.169,-.28,.38],[.166,-.21,.42],[0,.25,.33]]){
   add('beam','ripe',x,.326,z,.276,.235,depth);
   for(const dx of [-.077,.077])add('beam','railSand',x+dx,.449,z,.023,.025,depth+.015);
   add('beam','deckGold',x,.343,z+depth*.51,.19,.049,.018);
  }
  add('beam','hullTeal',0,.38,-.77,.44,.34,.49);
  add('soft','deckGold',0,.577,-.79,.29,.065,.29);
  add('beam','hullBlue',0,.449,-.513,.29,.119,.022);
  add('beam','railSand',0,.23,.92,.60,.067,.18);
 }
 return {parts,long,beam};
}

export function sampleHarborMotion(index,seconds,pause=false){
 const t=Number.isFinite(seconds)?seconds:0,phase=index*2.143;
 if(pause)return {surge:0,drift:0,y:0,roll:0,pitch:0,heading:0,wake:1};
 return {surge:.122*Math.sin(t*.68+phase),drift:.145*Math.sin(t*.43+phase),
  y:.060*Math.sin(t*1.79+phase),roll:.077*Math.sin(t*1.3+phase),
  pitch:.048*Math.cos(t*1.48+phase),heading:.081*Math.sin(t*.85+phase),
  wake:.91+.095*Math.sin(t*2.2+phase)};
}
export function harborSailGeometry(T){
 // Two-sided cloth. Pronounced seam and modest fullness at the leech, not a cone.
 const a=[-.49,-.44,0],b=[.49,-.54,.09],c=[-.32,.51,0],d=[-.19,-.14,.69],e=[.12,-.39,.49];
 const tri=[a,c,d,c,b,d,b,e,d,e,a,d,e,b,a];
 const points=tri.flat().concat(tri.reduce((list,_,i)=>i%3===0?list.concat(tri[i],tri[i+2],tri[i+1]):list,[]).flat());
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();return g;
}
