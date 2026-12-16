import {angelWaterPigments} from './angel-water-pigments.mjs';
import {ANGEL_COAST_LANDMARKS,ANGEL_COAST_PALETTE,landmarkParts} from './angel-coast-landmarks.mjs';
import {HARBOR_FLEET,HARBOR_FINISH,harborDetails,sampleHarborMotion,harborSailGeometry} from './angel-harbor-craft.mjs';
// Original diorama: world meters; geometry and materials only, never changes the board graph.
import {islandLand,shoreFactor,edgeList} from './island.mjs';
const dx=2.728,dz=69*.031/(29/Math.hypot(29,19)),ox=-13.64,oz=-280*.031/(29/Math.hypot(29,19));
const wx=x=>ox+x*dx,wz=z=>oz+z*dz,seaY=-.73, bounds=[-22,22,-20,20];
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rand=n=>{const v=Math.sin(n*127.19+35.93)*43758.5453123;return v-Math.floor(v);};
const sn=(x,z)=>Math.sin(x*.49+z*.15)*.51+Math.sin(x*1.31-z*.84)*.29+Math.sin(x*2.62+z*2.28)*.2;
const smin=(a,b,k)=>{const q=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-q*q*k*.25;};
const islands=islandLand.map(([x,z,rx,rz,h])=>[wx(x),wz(z),rx*2.6,rz*2.49,h,Math.min(rx*2.6,rz*2.49)]);
const atlasCache=new Map(), terrainCache=new Map();
const terrainLimit=4; // The normal classic/hot x full/lite combinations.
function remember(cache,key,value,limit){
 cache.set(key,value);
 if(cache.size>limit)cache.delete(cache.keys().next().value);
 return value;
}
function coastalField(x,z,distanceOnly=false){
 let sd=1e3,up=0,wSum=0,ridge=0;
 for(let i=0;i<islands.length;i++){
  const [px,pz,rx,rz,h,r]=islands[i],u=(x-px)/rx,v=(z-pz)/rz,len=Math.hypot(u,v);
  // The maximum possible perturbation is 0.174. Beyond this lower bound
  // the island cannot affect the smooth union or the elevation blend.
  if((len-1.174)*r >= (distanceOnly?sd+.6:Math.max(sd+.6,1.55)))continue;
  const d=(len-shoreFactor(Math.atan2(v,u),i))*r;
  sd=smin(sd,d,.60);
  if(distanceOnly)continue;
  if(d<1.55){const w=(1.55-d)**2;up+=h*w;wSum+=w;}
  ridge=Math.max(ridge,h*fade(.15,-1.4,d));
 }
 const distance=sd+sn(x,z)*.15;return distanceOnly?distance:{sd:distance,h:wSum?up/wSum:0,ridge};
}
function tileWorld(t){return {x:wx(t.x),z:wz(t.y),h:t.elevation??0};}
function compileEdges(tiles,edges){
 const m=new Float64Array(edges.length*7);
 for(let i=0;i<edges.length;i++){
  const [a,b]=edges[i].map(id=>tiles[id]),dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
  m.set([a.x,a.z,dx,dz,a.h,b.h-a.h,len?1/len:0],i*7);
 }
 return m;
}
function footprint(edges,x,z){
 let d=10000,h=0;
 for(let i=0;i<edges.length;i+=7){
  const a=x-edges[i],b=z-edges[i+1],dx=edges[i+2],dz=edges[i+3];
  const f=clamp((a*dx+b*dz)*edges[i+6],0,1),u=a-dx*f,v=b-dz*f,q=u*u+v*v;
  if(q<d){d=q;h=edges[i+4]+edges[i+5]*f;}
 }
 return [Math.sqrt(d),h];
}
function coastSurface(edges,x,z,s){
  const [d,deck]=footprint(edges,x,z),n=sn(x,z);
  const turf=fade(.08,-1.31,s.sd),cliff=fade(.32,-.46,s.sd);
  let h=seaY-.22+cliff*(.52+s.h*.47)+turf*(.38+s.h*.67+s.ridge*.23+n*.085);
  if(d<1.27&&s.sd<.75)h=Math.min(h,mix(deck-.145,h,fade(.35,1.27,d)));
  if(s.sd>.08)h=Math.min(h,seaY-.16+fade(.38,.08,s.sd)*.30);
  return h;
}
export function inspectAngelCoastGround(map,points){
 const edges=compileEdges(map.tiles.map(tileWorld),edgeList(map).map(({a,b})=>[a,b]));
 return points.map(([x,z])=>({x,z,shore:coastalField(x,z,true),clear:footprint(edges,x,z)[0],height:coastSurface(edges,x,z,coastalField(x,z))}));
}
export function createAngelScenery(T,displayTiles,options={}){
 const map=Array.isArray(displayTiles)?null:displayTiles;
 const tiles=(map?.tiles??displayTiles??[]).map(tileWorld);
 // Prefer all game edges when passed the full board; an array also works with tile clearance.
 const edges=compileEdges(tiles,map?edgeList(map).map(({a,b})=>[a,b]):tiles.map((_,i)=>[i,i]));
 const lite=!!options.lite, root=new T.Group(), mat=[], geo=[];
 root.name='Angel Island / original coastal diorama';
 const gm=g=>{geo.push(g);return g;}, mm=m=>{mat.push(m);return m;};
 const base=(c,f=.74)=>mm(new T.MeshStandardMaterial({color:c,roughness:f}));
 const colors=names=>names.map(s=>new T.Color(s));
 const [rock,terrace,beach,wet,grassA,grassB,reed]=colors(['#84545b','#d39c76','#ffe59c','#bf865e','#328e58','#b5bf60','#216c61']);

 const N=lite?70:123,width=bounds[1]-bounds[0],depth=bounds[3]-bounds[2];
 const terrainKey=JSON.stringify([N,Array.from(edges)]),cacheHit=terrainCache.has(terrainKey);
 const bakeTerrain=()=>{
 const pos=new Float32Array((N+1)*(N+1)*3),rgb=pos.slice(),faces=new Uint16Array(N*N*6);
 let face=0;
 const c=new T.Color(),grass=new T.Color(),tmp=new T.Color();
 for(let j=0,i=0;j<=N;j++)for(let k=0;k<=N;k++,i++){
  const x=bounds[0]+k*width/N,z=bounds[2]+j*depth/N,s=coastalField(x,z),h=coastSurface(edges,x,z,s),n=sn(x,z);
  pos.set([x,h,z],i*3);
  const band=Math.sin((h+n*.055)*15.5)*.5+.5;
  c.copy(rock).lerp(terrace,band*.58+.12);
  tmp.copy(wet).lerp(beach,fade(.11,-.55,s.sd));
  c.lerp(tmp,fade(.15,-.24,s.sd)*(1-fade(-.18,-.8,s.sd)));
  grass.copy(grassA).lerp(grassB,clamp(.44+n*.57+s.h*.22,0,1)).lerp(reed,fade(-.2,.6,Math.sin(x*2.6+z*.82))*fade(-.9,-.32,s.sd)*.33);
  c.lerp(grass,fade(-.43,-1.09,s.sd));c.multiplyScalar(.94+.11*n);
  rgb.set([c.r,c.g,c.b],i*3);
  if(j&&k){const a=i-N-2,b=a+1,e=i-1;faces.set([a,e,b,b,e,i],face);face+=6;}
 }
 const tmpGeo=new T.BufferGeometry();
 tmpGeo.setAttribute('position',new T.BufferAttribute(pos,3));tmpGeo.setIndex(new T.BufferAttribute(faces,1));tmpGeo.computeVertexNormals();
 return {pos,rgb,faces,normals:tmpGeo.getAttribute('normal').array};
 };
 const {pos,rgb,faces,normals}=terrainCache.get(terrainKey)??remember(terrainCache,terrainKey,bakeTerrain(),terrainLimit);
 const shore=gm(new T.BufferGeometry());
 shore.setAttribute('position',new T.BufferAttribute(pos,3));shore.setAttribute('color',new T.BufferAttribute(rgb,3));shore.setAttribute('normal',new T.BufferAttribute(normals,3));shore.setIndex(new T.BufferAttribute(faces,1));
 root.add(new T.Mesh(shore,mm(new T.MeshStandardMaterial({vertexColors:true,roughness:.88}))));
 // The same signed-distance atlas also carries two authored shore pigments.
 const resolution=lite?144:256;
 const bakeAtlas=()=>{
  const bytes=new Uint8Array(resolution*resolution*4);
  for(let j=0,i=0;j<resolution;j++)for(let k=0;k<resolution;k++,i++){
   const x=bounds[0]+(k+.5)*width/resolution,z=bounds[2]+(j+.5)*depth/resolution;
   const [shelter,reef]=angelWaterPigments(x,z);
   bytes[i*4]=Math.round(clamp((coastalField(x,z,true)+3.5)/11,0,1)*255);
   bytes[i*4+1]=shelter;bytes[i*4+2]=reef;bytes[i*4+3]=255;
  }
  return bytes;
 };
 const bytes=atlasCache.get(resolution)??remember(atlasCache,resolution,bakeAtlas(),2);
 const atlas=new T.DataTexture(bytes,resolution,resolution);atlas.minFilter=T.LinearFilter;atlas.magFilter=T.LinearFilter;atlas.needsUpdate=true;
 const water=mm(new T.ShaderMaterial({
  uniforms:{shore:{value:atlas},time:{value:0},slow:{value:0},deep:{value:new T.Color('#0b506f')},shallows:{value:new T.Color('#37c9bf')},white:{value:new T.Color('#cafff1')},sound:{value:new T.Color('#156b84')},bank:{value:new T.Color('#71ccab')}},
  vertexShader:`varying vec2 q;varying vec2 world;void main(){q=uv;world=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D shore;uniform float time;uniform float slow;uniform vec3 deep,shallows,white,sound,bank;varying vec2 q;varying vec2 world;
  void main(){
   vec3 shape=texture2D(shore,vec2(q.x,1.-q.y)).rgb;
   float d=shape.r*11.-3.5,sand=shape.g,reef=shape.b;
   vec2 p=world;float t=time;
   // Angle-dependent wide paint, not a tiled procedural normal map. No
   // particle/sprite foam exists offshore. Ink wakes belong to boats.
   float swell=sin(p.x*.33+p.y*.43+t*.44);
   float depth=max(d,0.);
   float outside=smoothstep(.95,7.2,depth);
   float backshade=smoothstep(-20.,14.,p.y+p.x*.36);
   vec3 col=mix(sound,deep,outside)*(.94+.095*backshade);
   float slope=mix(2.35,5.30,sand);
   float shelf=1.-smoothstep(.12,slope,depth+swell*.095);
   float wet=1.-smoothstep(.32,1.78,depth);
   vec3 coastal=mix(shallows,bank,wet*sand*.82);
   col=mix(col,coastal,shelf*.97);
   // Filter high spatial frequencies by keeping the entire crest broader
   // than two native pixels at ordinary zoom. The foam is softest in a
   // lee, splits up against reefs, and reaches exactly zero beyond 1.44 m.
   float oblique=sin(p.x*1.10-p.y*.87+t*.72+swell*.77);
   float segment=smoothstep(-.49,.77,oblique*.70+swell*.31);
   float lead=mix(.18,.40,reef)+swell*.12+oblique*.07;
   float line=1.-smoothstep(.063,.215,abs(d-lead));
   float lip=(1.-smoothstep(.048,.176,abs(d-.82-reef*.10+oblique*.105)));
   float envelope=1.-smoothstep(1.02,1.44,d);
   float foam=(line*(.10+.26*reef)*(.20+.80*segment)+lip*reef*segment*.12)*envelope;
   col=mix(col,white,foam*mix(1.,.73,slow));
   gl_FragColor=vec4(col,1.0);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }));
 const sea=new T.Mesh(gm(new T.PlaneGeometry(width,depth)),water);
 sea.rotation.x=-Math.PI/2;sea.position.set((bounds[0]+bounds[1])/2,seaY,(bounds[2]+bounds[3])/2);root.add(sea);
 const pigment={...HARBOR_FINISH,...ANGEL_COAST_PALETTE,
  grass:'#448c47',leaf:'#17855e',lime:'#9dbd64',cream:'#ffe4b1',coral:'#e56f53',slate:'#38546b',teal:'#237f95',
  glass:'#ffe6a3',rock:'#a77565',dark:'#724855',wood:'#794e43',trim:'#47c9b4',violet:'#9d79b1',pink:'#f89885',white:'#fff4c5'
 };
 const matte=base('#ffffff'),glazed=base('#ffffff',.21),brush=new T.Color();
 const meshes={
  rock:gm(new T.IcosahedronGeometry(1,0)),soft:gm(new T.IcosahedronGeometry(1,1)),
  tower:gm(new T.CylinderGeometry(.78,1,1,12)),cyl:gm(new T.CylinderGeometry(1,1,1,12)),
  sail:gm(harborSailGeometry(T)),cone:gm(new T.ConeGeometry(1,1,12)),beam:gm(new T.BoxGeometry(1,1,1)),
  ring:gm(new T.TorusGeometry(.68,.14,6,16)),petal:gm(new T.SphereGeometry(1,9,6))
 };
 const groups=new Map(),sculpt=new T.Object3D(),fleet=[];
 let boatSlot=null;
 function add(shape,color,x,y,z,sx,sy,sz,ry=0,rz=0,rx=0,floating=false){
  const glazedPart=color==='glass'||color==='beaconAmber',key=shape+(glazedPart?':glazed':':matte');if(!groups.has(key))groups.set(key,{shape,glazedPart,m:[]});
  sculpt.position.set(x,y,z);sculpt.scale.set(sx,sy,sz);sculpt.rotation.set(rx,ry,rz);
  sculpt.updateMatrix();groups.get(key).m.push([sculpt.matrix.clone(),pigment[color],boatSlot,floating]);
 }
 function ground(x,z){const s=coastalField(x,z);return coastSurface(edges,x,z,s);}
 // Harbor compositions use cards of similar colors, not patterns that resemble click targets.
 function rocks(x,z,s,count){
  for(let i=0;i<count;i++){const a=rand(i+z*8)*Math.PI*2,r=rand(i+x*14)*s*.65,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
   const h=ground(px,pz);add('rock',i%3?'rock':'dark',px,Math.max(seaY-.1,h-.02)+s*.19,pz,s*(.32+rand(i+11)*.38),s*(.28+rand(i+234)*.26),s*(.32+rand(i+141)*.3),a,.16);}
 }
 const landmarks=[];
 function coastLandmark(spec){
  const {id,name,profile,x,z,size:s,top}=spec;
  const h=ground(x,z),parts=landmarkParts(spec,lite);
  for(const v of parts)add(v.shape,v.color,x+v.x*s,h+v.y*s,z+v.z*s,v.w*s,v.t*s,v.d*s,v.yaw,v.roll,v.pitch);
  landmarks.push({id,name,profile,x,y:h,z,top:h+top*s,parts:parts.length});
 }
 function foliage(x,z,s,variant){
  const h=ground(x,z),a=rand(x*17+z*32)*7;
  add('cyl','wood',x,h+.22*s,z,.067*s,.58*s,.067*s,a,.20);
  for(let i=0;i<5;i++){
   const v=a+i*2.5,r=.18+rand(i+x)*.22;
   add('soft',variant%2?(i%2?'leaf':'grass'):(i%2?'grass':'lime'),x+Math.cos(v)*r*s,h+(.48+rand(i+z)*.34)*s,z+Math.sin(v)*r*s,.29*s,.36*s,.30*s,v,.08);}
 }
 function house(x,z,s,roof){
  const h=ground(x,z);
  add('beam','rock',x,h+.11*s,z,1.02*s,.23*s,.77*s);
  add('beam','cream',x,h+.42*s,z,.96*s,.70*s,.72*s);
  add('cone',roof,x,h+.90*s,z,.81*s,.58*s,.65*s,Math.PI*.25);
  for(const o of [-.26,.25])add('beam','teal',x+o*s,h+.49*s,z+.365*s,.13*s,.17*s,.022*s);
  add('beam','wood',x,h+.33*s,z+.37*s,.16*s,.38*s,.038*s);
 }
 function boat(spec,index){
  const {x,z,yaw,size,kind,id}=spec,cos=Math.cos(yaw),sin=Math.sin(yaw),detail=harborDetails(kind);
  const rec={id,kind,index,x,z,yaw,size,cos,sin,mesh:[],pose:null};
  fleet.push(rec);boatSlot=rec;
  for(const p of detail.parts){
   add(p.shape,p.color,x+size*(p.x*cos+p.z*sin),seaY+p.y*size,z+size*(p.z*cos-p.x*sin),
    p.w*size,p.t*size,p.d*size,yaw+p.yaw,p.roll,p.pitch,p.floating);
  }
  boatSlot=null;
 }
 // Float only in actual water and outside all edges, even in hot mode.
 function clearHull(s){
  for(const dx of [-.51,.51])for(const dz of [-1.22,0,1.22]){
   const x=s.x+s.size*(dx*Math.cos(s.yaw)+dz*Math.sin(s.yaw)),z=s.z+s.size*(dz*Math.cos(s.yaw)-dx*Math.sin(s.yaw));
   if(coastalField(x,z,true)<.38||footprint(edges,x,z)[0]<1.38)return false;
  }
  return true;
 }

 const focal=ANGEL_COAST_LANDMARKS;
 for(const spec of focal){if(coastalField(spec.x,spec.z).sd<-.45&&footprint(edges,spec.x,spec.z)[0]>spec.clearance)coastLandmark(spec);}
 for(const [x,z,s,col] of [[-8.5,-1.75,.70,'teal'],[-7.35,-1.97,.58,'coral'],[9.4,-4.22,.69,'coral'],[8.77,-3.3,.50,'teal'],[5.4,7.19,.60,'violet']]){
  if(coastalField(x,z).sd<-.64&&footprint(edges,x,z)[0]>1.39&&!options.reserved?.(x,z,s*.62))house(x,z,s,col);
 }
 HARBOR_FLEET.forEach((s,i)=>{if(clearHull(s))boat(s,i);});
 for(let i=0,planted=0;i<(lite?145:220);i++){
  const x=-13.8+rand(i*2+14)*27.6,z=-9.6+rand(i*2+15)*20.9,s=coastalField(x,z),[d]=footprint(edges,x,z);
  if(d<1.27||options.reserved?.(x,z,.67)||focal.some(q=>Math.hypot(x-q.x,z-q.z)<1.35))continue;
  if(s.sd<-.75&&planted<(lite?26:54)){foliage(x,z,.54+rand(i+18)*.39,i);planted++;}
  else if(s.sd>=-.78&&s.sd<-.20&&i%4===0)rocks(x,z,.47+rand(i+31)*.47,4);
  else if(s.sd>.85&&s.sd<2.8&&i%3===0){
   for(let k=0;k<3;k++)add('rock',k%2?'pink':'trim',x+(k-1)*.25,seaY-.04+rand(i+k)*.14,z+rand(i+k+10)*.25,.20,.18+rand(i*2+k)*.21,.17,i*.32);
  }
 }
 for(const {shape,glazedPart,m} of groups.values()){
  const group=new T.InstancedMesh(meshes[shape],glazedPart?glazed:matte,m.length);
  m.forEach(([q,color,b,floating],i)=>{
   group.setMatrixAt(i,q);group.setColorAt(i,brush.set(color));
   if(b)b.mesh.push({group,i,matrix:q,floating});
  });
  group.computeBoundingSphere();
  if(m.some(row=>row[2]))group.boundingSphere.radius+=.45; // bound the animated mooring envelope
  root.add(group);
 }
 const offset=new T.Matrix4(),inverse=new T.Matrix4(),pose=new T.Matrix4(),surfacePose=new T.Matrix4();
 const pivot=new T.Object3D(),changed=new Set();
 let skinTime,lastBoatAt,lastStill;
 function moveFleet(t,still){
  if(still&&lastStill===true||!still&&lastStill===false&&lastBoatAt===Math.floor(t*30))return;
  lastStill=still;lastBoatAt=Math.floor(t*30);changed.clear();
  for(const boat of fleet){
   const f=sampleHarborMotion(boat.index,t,still),dx=f.surge*boat.cos+f.drift*boat.sin,dz=f.drift*boat.cos-f.surge*boat.sin;
   boat.pose=f;
   inverse.makeTranslation(-boat.x,-seaY,-boat.z);
   pivot.position.set(boat.x+dx,seaY+f.y,boat.z+dz);pivot.rotation.set(f.pitch,f.heading,f.roll,'YXZ');pivot.updateMatrix();
   offset.multiplyMatrices(pivot.matrix,inverse);
   for(const {group,i,matrix,floating} of boat.mesh){
    if(still)pose.copy(matrix);
    else if(floating){
     surfacePose.copy(matrix);const e=surfacePose.elements;
     e[0]*=f.wake;e[10]*=f.wake;e[12]+=dx*.82;e[14]+=dz*.82;pose.copy(surfacePose);
    }else pose.multiplyMatrices(offset,matrix);
    group.setMatrixAt(i,pose);changed.add(group);
   }
  }
  for(const group of changed)group.instanceMatrix.needsUpdate=true;
 }
 root.userData.coastLandmarks=landmarks;
 root.userData.harborCraft=()=>fleet.map(({id,kind,pose,x,z})=>({id,kind,x,z,bob:+(pose?.y??0).toFixed(3),tilt:+(pose?.roll??0).toFixed(3)}));

 root.userData.update=(seconds,reduced=false,quality='standard')=>{
  if(!Number.isFinite(seconds))return;
  if(skinTime===undefined)skinTime=seconds;
  const still=lite||reduced||quality==='speed';root.userData.harborStatus=still?'still':'drift';
  water.uniforms.time.value=still?0:(seconds-skinTime)%600;
  water.uniforms.slow.value=Number(still);moveFleet(seconds-skinTime,still);
 };
 root.userData.dispose=()=>{atlas.dispose();for(const a of geo)a.dispose();for(const a of mat)a.dispose();for(const a of root.children)a.dispose?.();};
 root.userData.assetStats={drawCalls:root.children.length,terrainTriangles:faces.length/3,coastAtlas:resolution,placementBatches:groups.size,terrainCached:cacheHit};
 return root;
}
