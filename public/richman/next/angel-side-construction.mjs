import {sideBoardEnabled} from './side-board-scope.mjs';
// An existing, acknowledged 改建卡 can remove the old structure in order to
// replace it. Not a demolition action, a property mutation, or a client timer.
const types=new Set(['house','mall','park','bookstore','energy','hotel']);
const clamp=n=>Math.min(1,Math.max(0,n));
const ramp=(t,a,b)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n);};
export function angelSideRedevelopment(g,cue,{reduced=false,quality='standard'}={}){
 const m=g?.motion,e=m?.fx?.estateChange,t=cue?.phase,tile=m?.tile;
 const p=g?.properties?.[tile];
 if(!sideBoardEnabled(g?.mapId)||g.result||reduced||quality==='speed'||m?.kind!=='effect'||m.card!=='rebuild'||
    m.serial!==cue?.id||e?.tile!==tile||!p?.owner||e.level!==p.level||!Number.isInteger(p.level)||p.level<1||p.level>4||
    !types.has(e.from)||!['park','mall'].includes(e.to)||e.to===e.from||e.to!==p.building||
    !Number.isFinite(t)||t<0||t>=1)return null;
 // Within the original 960 ms slot: open up the roof, clear the old structure,
 // leave an actual visibly empty lot, lift the new structure into place.
 const stage=t<.37?'remove':t<.54?'clear':t<.84?'build':'settle';
 return {id:m.serial,tile,from:e.from,to:e.to,level:e.level,stage,phase:t,
  old:t<.37?1-ramp(t,.08,.37):0,
  roof:t<.28?1-ramp(t,.035,.28):0,
  next:t<.54?0:ramp(t,.54,.86),
  scrap:t>.12&&t<.62?clamp((t-.12)/.50):null};
}
export function createAngelSiteScraps(T,scene){
 const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
 const mesh=new T.InstancedMesh(geo,mat,8),ob=new T.Object3D(),ink=new T.Color();
 const bits=[[-.52,-.23,.11],[-.25,.30,.19],[.25,.33,.14],[.52,-.28,.14],[.43,.18,.24],[-.42,.20,.26],[.14,-.39,.29],[-.25,-.37,.23]];
 bits.forEach((_,i)=>mesh.setColorAt(i,ink.setHex(i%3===0?0x8e705e:i%3===1?0xede3c5:0xbda78b)));
 mesh.name='Angel side lot | swept masonry';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh);
 function draw(site,phase){
  mesh.visible=!!site&&Number.isFinite(phase);mesh.count=mesh.visible?bits.length:0;if(!mesh.visible)return;
  bits.forEach(([x,z,a],i)=>{
   const u=clamp((phase-a*.65)/(.81+a*.16)),arc=Math.sin(u*Math.PI),shrink=(1-ramp(u,.57,1))*site.scale;
   ob.position.set(site.x+x*(.42+.58*u)*site.scale,site.y+.145*site.scale+arc*(.18+a*1.28),site.z+z*(.42+.58*u)*site.scale);
   ob.rotation.set(i*.34+u*5.6,i+u*.94,u*4.1+i*.46);
   ob.scale.set(shrink*(.09+a*.19),shrink*.12,shrink*.13);ob.updateMatrix();mesh.setMatrixAt(i,ob.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {draw,dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();}};
}
