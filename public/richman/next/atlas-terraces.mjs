import {districts} from './atlas-footprints.mjs';
import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Water / soil / highlight / clay / deck / curb. Keep ownership colors out of the terrain.
const colors={
 cloud:[0x7696ae,0x7599aa,0xadbfb9,0x587695,0xe1d9c0,0xb99565],
 knight:[0x405765,0x6c8b70,0x95a470,0x665754,0xd4c399,0x8b735d],
 water:[0x39859a,0x628c73,0x90b17e,0x566e7c,0xd1bd9f,0x9a725b],
 deepsea:[0x214461,0x38667b,0x42918e,0x33516b,0xafcdc3,0x6c8496],
 candy:[0x937e96,0xc1989a,0xd4af96,0x876977,0xefe0c6,0xac7870],
 toys:[0x516a88,0x7b9a95,0xa2b48f,0x5a6474,0xe4c197,0x945d4f]
};
const clamp=x=>Math.max(0,Math.min(1,x));
const fade=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};
const cache=new WeakMap(),layouts=new WeakMap();
function survey(map){
 if(cache.has(map))return cache.get(map);
 const points=map.tiles.map(t=>[...worldTile(t),t.elevation]);
 const roads=edgeList(map).map(({a,b})=>{
  const [x,z,h]=points[a],[u,v,y]=points[b],dx=u-x,dz=v-z;
  return [x,z,h,dx,dz,y-h,1/(dx*dx+dz*dz)];
 });
 cache.set(map,roads);return roads;
}
// An upper envelope prevents a high terrace from clipping a nearby low walk.
// Only use authored elevation; the rules, graph, dice and ownership stay untouched.
export function atlasSurface(map,x,z){
 let d=1e5,grade=0,ceiling=1e5;
 for(const [u,v,h,dx,dz,dh,inv] of survey(map)){
  const t=clamp(((x-u)*dx+(z-v)*dz)*inv),q=(x-u-t*dx)**2+(z-v-t*dz)**2,y=h+t*dh;
  ceiling=Math.min(ceiling,y+q*.17);
  if(q<d){d=q;grade=y;}
 }
 const id=map.theme,r=Math.sqrt(d),s=Math.sin(x*.77+z*.36),wave=Math.cos(z*1.1-x*.31),grain=.018*s+.012*wave;
 let land=fade(3.6,1.86,r),wet=0,top=grade*.67+grain;
 switch(id){
  case 'cloud':
   land=fade(3.27+.15*s,1.65,r);top=grade*.86+grain;break;
  case 'knight':
   land=Math.max(land,fade(1.1,.85,Math.hypot(x/11,z/7)));top=.02+grain;break;
  case 'water':
   wet=fade(1.54,.79,Math.min(Math.abs(x-3.6+Math.sin(z*.58)),Math.abs(x+3.6-Math.cos(z*.68))));
   top=grade*.51+grain-.55*wet;break;
  case 'deepsea':
   land=fade(3+s*.41,1.57,r);wet=fade(1.17,3.2,r);top=grade*.45-.1+grain-.13*wet;break;
  case 'candy':land=fade(3.47+wave*.35,1.56,r);top=grade*.55+grain*1.6;break;
  case 'toys':land=fade(3.11,2.34,r);top=Math.floor(grade*3.34)*.16;break;
 }
 const y=-.817+land*(.817+Math.min(top,ceiling-.055));
 return {x,z,y,land,wet,grade};
}
export function atlasSidePlots(map){
 if(layouts.has(map))return layouts.get(map);
 const spec=districts[map.theme];if(!spec||map.tiles.length!==spec.count)return null;
 // Three classic maps already contain hazards. A single hazard does not denote brawl.
 const data=map.tiles.some(t=>t.type==='property'||t.type==='large')?spec.classic:spec.heat;
 const rows=data.map(([id,x,z,scale])=>{
  const tile=map.tiles[id],plot=['property','large'].includes(tile.type);
  const hx=(plot?.983:1.04)*scale,hz=(plot?.985:1.035)*scale;
  const points=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*.78*hx,z+j*.78*hz]))];
  const rests=points.map(([a,b])=>atlasSurface(map,a,b));
  const y=Math.max(tile.elevation-.124,...rests.map(r=>r.y+.084));
  return {id,x,y,z,scale,hx,hz,rests,high:tile.elevation,type:tile.type,role:plot?'plot':'venue',road:worldTile(tile)};
 });
 const sites=new Map(rows.map(s=>[s.id,s]));
 const reserved=(x,z,r=0)=>rows.some(s=>Math.abs(s.x-x)<s.hx+r&&Math.abs(s.z-z)<s.hz+r);
 const plan={scenery:map.theme,sites,rows,reserved};layouts.set(map,plan);return plan;
}
export function atlasWalkPad(t,theme){
 const [x,z]=worldTile(t);
 return {x,y:t.elevation+.271,z,w:1.30,d:1,kind:t.type,tone:colors[theme][4]};
}
export function atlasBases(batch,plan){
 const [, , ,stone,deck,trim]=colors[plan.scenery];
 for(const r of plan.rows){
  batch.add(1.83*r.hx,.128,1.81*r.hz,[r.x,r.y-.066,r.z],stone);
  batch.add(1.89*r.hx,.036,1.88*r.hz,[r.x,r.y-.018,r.z],trim);
  for(const t of r.rests.slice(1)){
   const top=r.y-.1,h=top-t.y+.14;
   if(h>.078)batch.add(.161,h,.169,[t.x,top-h/2,t.z],stone);
  }
  if(r.type==='station'&&plan.scenery==='cloud'){
   for(const k of [-1,1])batch.add(.076,.51,.082,[r.x+k*r.hx*.88,r.y+.26,r.z-.68*r.hz],deck);
  }
 }
}
export function atlasRoad(T,batch,map,a,b,path,start,end){
 const id=map.theme,[,,,stone,deck,trim]=colors[id],d=end.clone().sub(start),len=d.length();
 const mid=start.clone().lerp(end,.5),axis=new T.Vector3(-d.z,0,d.x).normalize();
 // A minimal-arc quaternion flips the road on steep, almost due-north slopes.
 // Build an orthonormal frame so its normal always faces up, even at a hairpin.
 const forward=d.normalize(),right=axis.clone().negate(),up=forward.clone().cross(right).normalize();
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward));
 const span=Math.max(.24,len-.82);
 const part=(w,h,l,p,c)=>batch.add(w,h,l,p.toArray(),c).quaternion.copy(rot);
 const width=path?.78:.852,braced=!!path||id==='cloud'||id==='water'||id==='toys';
 part(width,.104,span+.06,mid,stone);
 const surface=mid.clone();surface.y+=.042;
 part(width-.032,.045,span+.047,surface,deck);
 for(const sign of [-1,1]){
  const p=mid.clone().addScaledVector(axis,sign*width*.46);p.y+=.061;
  part(.038,.021,span*.95,p,trim);
 }
 if(path){
  const n=Math.ceil(len/(id==='water'?.33:id==='toys'?.53:.7));
  for(let i=1;i<n;i++){
   const p=start.clone().lerp(end,i/n);if(Math.abs(i/n-.5)*len>span*.45)continue;p.y+=.066;
   part(width*.84,.009,id==='water'?.023:.032,p,trim);
  }
 }
 let stilts=0,wet=0;
 for(const t of braced?[.18,.51,.82]:[.5]){
  const c=start.clone().lerp(end,t);
  for(const sign of [-1,1]){
   const p=c.clone().addScaledVector(axis,width*.37*sign),ground=atlasSurface(map,p.x,p.z);
   const top=p.y-.058,h=top-ground.y+.112;
   if(ground.wet>.45)wet++;
   if(h>.138){
    batch.add(.118,h,.138,[p.x,top-h/2,p.z],ground.wet>.45?trim:stone);stilts++;
   }
  }
 }
 return {a,b,kind:path??'ring',wet,stilts};
}
export function createAtlasGround(T,map){
 const group=new T.Group(),geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({vertexColors:true});
 const u=98,v=96,pos=[],shade=[],indices=[],id=map.theme;
 const [water,soil,leaf,wall]=colors[id].map(h=>new T.Color(h)),c=new T.Color();
 for(let i=0;i<=v;i++)for(let j=0;j<=u;j++){
  const x=(j/u-.5)*34.8,z=(i/v-.5)*36,s=atlasSurface(map,x,z);
  const ring=Math.hypot(x*.58,z*.76),grain=.48+.19*Math.cos(z*1.1+x*.67)+.16*Math.cos(x*.68-z*.52);
  const m=id==='toys'?.21*((Math.floor(x/1.42)+Math.floor(z/1.42))&1)+.21:
   id==='knight'?.35+.19*Math.sin(ring*2.31):
   id==='candy'?.34+.22*Math.cos(ring*2.71+z*.55):grain;
  c.copy(soil).lerp(leaf,m).lerp(wall,.56*(1-s.land)).lerp(water,Math.max(s.wet,1-s.land));
  pos.push(x,s.y,z);shade.push(c.r,c.g,c.b);
  if(i&&j){const k=i*(u+1)+j;indices.push(k-u-2,k-1,k,k-u-2,k,k-u-1);}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));
 geo.setIndex(indices);group.add(new T.Mesh(geo,mat));group.userData.dispose=()=>{mat.dispose();geo.dispose();};
 return group;
}
