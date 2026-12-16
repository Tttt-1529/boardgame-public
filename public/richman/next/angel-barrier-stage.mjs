import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
// Pure provenance: a barrier is either still owned by the room, or a
// recorded walk on which the rules already removed that specific obstacle.
// No historical reconstruction from untrusted visuals, and no new rule state.
export function angelBarrierArrival(m,entry){
 if(m?.kind!=='walk'||entry?.key!=='trap'||!Array.isArray(m.path)||!Number.isInteger(entry.step)||
  entry.step<1||m.path[entry.step-1]!==entry.tile||!Number.isFinite(m.start)||!Number.isFinite(m.end)||m.end<=m.start)return null;
 const cadence=Number.isFinite(m.cadence)&&m.cadence>0?m.cadence:(m.end-m.start)/m.path.length;
 return Math.min(m.end,m.start+entry.step*cadence);
}
export function sampleAngelBarrierSet(game,now,{reduced=false,quality='standard'}={}){
 if(game?.mapId!=='angel'||game.phase!=='playing'||!Number.isFinite(now))return [];
 const low=reduced||quality==='speed',m=game.motion,rows=[];
 for(const [id,value] of Object.entries(game.obstacles??{})){
  const tile=Number(id);
  if(!Number.isInteger(tile)||tile<0||value?.kind!=='barrier')continue;
  const spawn=!low&&m?.kind==='effect'&&m.card==='barrier'&&m.actor===value.owner&&m.fx?.tile===tile&&m.start<=now&&now<m.end;
  const upp=spawn?smooth((now-m.start)/Math.min(330,m.end-m.start)):1;
  rows.push({tile,stage:upp<1?'raise':'set',pose:upp});
 }
 if(m?.kind==='walk'&&!low&&now>=m.start-150&&now<m.end){
  for(const step of m.stepsFX??[]){
   const at=angelBarrierArrival(m,step);
   if(at===null||rows.some(s=>s.tile===step.tile))continue;
   const since=now-at;
   const span=Math.max(1,Math.min(137,m.end-at));
   if(since>=span)continue;
   rows.push({tile:step.tile,stage:since<0?'approach':'yield',pose:1-smooth(since/span),step:step.step,at});
  }
 }
 return rows.sort((a,b)=>a.tile-b.tile);
}
export function createAngelBarrierStage(T,parent){
 const root=new T.Group();root.name='Angel Island | boardwalk traffic sign';
 const items=[];
 const color=(n)=>new T.Color(n);
 function plank(parts,{w,h,d,x=0,y=0,z=0,roll=0,c}){
  const g=new T.BoxGeometry(w,h,d);
  if(roll)g.rotateZ(roll);
  g.translate(x,y,z);
  const cols=new Float32Array(g.getAttribute('position').count*3),v=color(c);
  for(let i=0;i<cols.length;i+=3){cols[i]=v.r;cols[i+1]=v.g;cols[i+2]=v.b;}
  g.setAttribute('color',new T.BufferAttribute(cols,3));parts.push(g);
 }
 // Wedge and dark timber hinge sit on the front shoulder of the colored plot.
 // The sign has its own contrast; it is not a player-colored ownership icon.
 const foot=[];
 for(const x of [-.43,.43]){
  plank(foot,{w:.13,h:.09,d:.39,x,y:.046,c:0x334950});
  plank(foot,{w:.18,h:.088,d:.21,x,y:.121,c:0x7b6550});
 }
 plank(foot,{w:1.04,h:.106,d:.13,y:.11,c:0xb6a089});
 const gate=[];
 for(const x of [-.42,.42]){
  plank(gate,{w:.10,h:.52,d:.13,x,y:.25,c:0x544c47});
  plank(gate,{w:.128,h:.046,d:.162,x,y:.51,c:0xcbb48c});
  plank(gate,{w:.10,h:.055,d:.145,x,y:.16,c:0xaf9778});
 }
 plank(gate,{w:1.00,h:.25,d:.105,y:.40,c:0x946244});
 for(const z of [-.064,.064]){
  plank(gate,{w:.965,h:.197,d:.031,y:.40,z,c:0xffd997});
  for(const x of [-.33,-.108,.11,.332])plank(gate,{w:.066,h:.205,d:.012,x,y:.40,z:z*1.30,roll:-.39,c:0x785e4b});
 }
 for(const x of [-.40,.40])plank(gate,{w:.108,h:.082,d:.051,x,y:.53,c:0xf7ab57});
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.015});
 const entries=[foot,gate].map((list,i)=>{
  const geometry=mergeGeometries(list);
  list.forEach(g=>g.dispose());
  const mesh=new T.InstancedMesh(geometry,mat,64);
  mesh.name=i?'wood-and-reflectors':'hinged-footplates';mesh.count=0;mesh.frustumCulled=false;root.add(mesh);items.push(mesh);
  return mesh;
 });
 parent.add(root);
 const ob=new T.Object3D();
 let last='';
 function update(rows,placement){
  const slots=rows.slice(0,64).map(r=>({r,at:placement(r.tile)})).filter(z=>z.at);
  const sig=slots.map(({r,at})=>[r.tile,r.pose.toFixed(4),...at].join(':')).join('|');
  if(last===sig)return;
  last=sig;root.visible=slots.length>0;
  for(let j=0;j<entries.length;j++){
   const inst=entries[j];inst.count=slots.length;
   for(const [i,{r,at}] of slots.entries()){
    const [x,y,z,spin]=at;
    ob.position.set(x,y+(j?.16:0),z);
    ob.scale.set(1.14,1,1);
    // Leave the two steel feet planted; the cedar leaf rotates on its hinges.
    ob.rotation.set(j?(.5*Math.PI)*(1-r.pose):0,spin,0,'YXZ');
    ob.updateMatrix();inst.setMatrixAt(i,ob.matrix);
   }
   inst.instanceMatrix.needsUpdate=true;
  }
 }
 return {root,update,dispose(){root.removeFromParent();for(const i of items){i.geometry.dispose();i.dispose?.();}mat.dispose();}};
}
