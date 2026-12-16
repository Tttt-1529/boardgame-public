import {createAngelSpiritForm} from './angel-spirit-forms.mjs';
import {ANGEL_FOLIO_LAST,sampleAngelFolioHandoff,selectAngelFolioHand} from './angel-folio-handoff.mjs';
// Original close-read choreography, built over the editable sun/fog/sprout GLBs.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const norm=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=t=>t*t*(3-2*t);
const wave=(t,a,b)=>t>a&&t<b?Math.sin(Math.PI*norm(t,a,b)):0;
export const SPIRIT_SHOW_MS=680;
export const SPIRIT_MOTIFS=Object.freeze({sun:'Tide Medallion',fog:'Rain Lantern',sprout:'Seed Folio'});
export function spiritBeat(kind,phase){
 const t=clamp(phase),inward=smooth(norm(t,.02,.29)),end=smooth(norm(t,.74,.995));
 const reveal=wave(t,.24,.83),flare=wave(t,.37,.72),value=(.38+.62*inward)*(1-end);
 if(kind==='sun')return {stage:t<.24?'bow':t<.73?'stamp':'depart',scale:value,slide:1.91+.32*(1-inward),height:.20+.67*wave(t,.01,.94),pitch:-.39*wave(t,.04,.42)+.19*flare,yaw:.54*(1-inward)-.14*reveal,tilt:-.10*reveal,prop:reveal,append:flare};
 if(kind==='fog')return {stage:t<.30?'peek':t<.71?'ring':'depart',scale:value,slide:2.00+.32*wave(t,.10,.70),height:.32+.41*wave(t,.14,.87),pitch:.12*reveal,yaw:-.48*(1-inward)+.22*wave(t,.55,.92),tilt:-.44*wave(t,.06,.43)+.14*wave(t,.50,.90),prop:reveal,append:wave(t,.30,.68)};
 return {stage:t<.29?'curl':t<.71?'unfurl':'depart',scale:value,slide:2.02+.17*(1-inward),height:.13+.49*wave(t,.18,.58)+.16*wave(t,.54,.84),pitch:.39*wave(t,.04,.34)-.27*wave(t,.32,.69),yaw:-.23+.51*wave(t,.30,.76),tilt:.14*flare,prop:reveal,append:wave(t,.33,.82)};
}
export function makeSpiritPerformance(T,makeSpirit){
 const root=new T.Group();root.name='Angel Island | spirit performance';root.visible=false;
 const data=new Map(), geos=new Set(), mats=new Set(), right=new T.Vector3(), forward=new T.Vector3(), look=new T.Vector3(), origin=new T.Vector3(), transfer=new T.Vector3(),palmProbe=new T.Vector3();
 const material=(color,roughness=.55,metalness=.03)=>{const a=new T.MeshStandardMaterial({color,roughness,metalness});mats.add(a);return a;};
 const paper=material(0xffecc4),gold=material(0xc98b3d,.34,.43),ink=material(0x3a2346),pearl=material(0x82c6c8,.36,.24),lilac=material(0xb6a3df),leaf=material(0x346a50),lime=material(0x80b36b),berry=material(0xd7767f);
 const add=(parent,g,m,x,y,z)=>{geos.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const orb=(parent,m,p,s)=>{
  const a=add(parent,new T.SphereGeometry(1,10,7),m,...p);a.scale.set(...s);return a;
 };
 const halo=(parent,m,p,r,w)=>{
  const a=add(parent,new T.TorusGeometry(r,w,7,22),m,...p);return a;
 };
 const pin=(parent,m,p,r,h,ro=0)=>{
  const a=add(parent,new T.CylinderGeometry(r,r,h,12),m,...p);a.rotation.x=ro;return a;
 };
 function ensure(kind,form){
  const style=kind==='sun'&&form==='wealth'||kind==='fog'&&form==='poor'?form:null;
  const id=style??kind;
  if(data.has(id))return data.get(id);
  const custom=style?createAngelSpiritForm(T,style):null;
  const {object,clips}=custom?{object:custom.root,clips:[]}:makeSpirit('spirit-'+kind),pivot=new T.Group();
  pivot.name=custom?.info.form??SPIRIT_MOTIFS[kind];pivot.add(object);root.add(pivot);
  const pose=new T.AnimationMixer(object), clip=clips.find(x=>x.name==='Bless'), action=clip?pose.clipAction(clip):null;
  if(action){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();}
  const prop=new T.Group();pivot.add(prop);prop.name='spirit_motif_prop';
  let spiritPivot=null,sunPivot=null;
  object.traverse(n=>{if(/^pivot_spirit[._]?\d*$/.test(n.name))spiritPivot=n;if(/^pivot_sun_relief[._]?\d*$/.test(n.name))sunPivot=n;});
  const body=sunPivot??spiritPivot??object;
  const face=new T.Group();body.add(face);face.name='sculpted_spirit_expression';
  const details=[];let hood=null;
  if(custom){
   prop.visible=false; // these two dolls already physically carry their pocket props
  }else if(kind==='sun'){
   // Sculpted dimples and cheek folds stay around the existing eyes/mouth.
   for(const d of [-1,1]){
    orb(face,paper,[d*.259,-.055,.196],[.052,.022,.014]);
    const brow=orb(face,ink,[d*.140,.174,.206],[.060,.015,.015]);brow.rotation.z=d*.19;details.push(brow);
   }
   const sun=pin(prop,gold,[0,0,0],.247,.067,Math.PI*.5);sun.name='medallion body';
   halo(prop,paper,[0,0,.044],.184,.016);
   const faceDisk=pin(prop,ink,[0,0,.045],.154,.015,Math.PI*.5);faceDisk.name='engraved ink recess';
   for(let i=0;i<4;i++){
    const q=i*Math.PI*.5,ray=orb(prop,paper,[Math.cos(q)*.095,Math.sin(q)*.095,.062],[.074,.024,.011]);ray.rotation.z=q;
   }
   orb(prop,gold,[0,0,.077],[.050,.050,.024]);
  }else if(kind==='fog'){
   // Hinge the canopy around its own underside on this encounter clone. It
   // deliberately lifts during the lantern beat so the sleepy face stays
   // readable at the low isometric gameplay camera.
   const panels=body.children.filter(x=>/^(fluted_rain_umbrella|umbrella_stitched_radial_rib|dripping_tips)/.test(x.name));
   if(panels.length>=10){
    hood=new T.Group();hood.name='lantern_reveal_hinge';hood.position.y=1.11;
    body.add(hood);for(const part of panels){hood.add(part);part.position.y-=1.11;}
   }
   // An opaque "lower face" ornament remains legible below the canopy even
   // if the performance source was batched (ribs and eyelids may share plum).
   // Do not animate a fused material group as if it were only the hood.
   orb(face,lilac,[0,.858,.255],[.204,.156,.075]);
   for(const d of [-1,1]){
    orb(face,ink,[d*.085,.886,.328],[.044,.052,.014]);
    orb(face,pearl,[d*.083,.882,.341],[.021,.026,.010]);
    const lid=orb(face,ink,[d*.086,.929,.330],[.043,.011,.014]);lid.rotation.z=d*.22;details.push(lid);
   }
   orb(face,ink,[0,.809,.323],[.050,.013,.015]);
   // The rain lantern is the only emitted object; no stochastic particle veil.
   pin(prop,ink,[0,-.13,0],.156,.046);pin(prop,ink,[0,.18,0],.145,.047);
   orb(prop,lilac,[0,.018,0],[.130,.177,.115]);orb(prop,pearl,[0,.019,.089],[.088,.134,.043]);
   const front=halo(prop,paper,[0,.016,.122],.098,.012);front.scale.y=1.26;
   const hook=halo(prop,gold,[0,.257,0],.079,.016);hook.rotation.y=.28;
  }else{
   for(const d of [-1,1]){
    orb(face,berry,[d*.205,.699,.344],[.054,.024,.020]);
    const blink=orb(face,ink,[d*.146,.810,.355],[.043,.010,.013]);blink.rotation.z=-d*.18;details.push(blink);
   }
   orb(face,paper,[0,.655,.373],[.066,.023,.013]);
   const soil=pin(prop,leaf,[0,-.077,0],.156,.069);soil.name='seed folio base';
   add(prop,new T.BoxGeometry(.386,.270,.095),leaf,0,.027,.017);
   add(prop,new T.BoxGeometry(.359,.245,.080),paper,.003,.028,.041);
   add(prop,new T.BoxGeometry(.378,.274,.045),paper,0,.028,.089);
   add(prop,new T.BoxGeometry(.050,.279,.126),gold,-.169,.026,.047);
   for(const offset of [-.176,.175])add(prop,new T.BoxGeometry(.027,.220,.013),paper,offset,.018,.115);
   const f1=new T.Group(),f2=new T.Group();prop.add(f1,f2);
   [f1,f2].forEach((f,i)=>{const d=i===0?-1:1;f.position.set(d*.02,.035,.116);
    const blade=orb(f,i===0?leaf:lime,[d*.082,.042,0],[.122,.051,.020]);blade.rotation.z=d*.39;
    const seam=orb(f,paper,[d*.078,.050,.019],[.078,.008,.008]);seam.rotation.z=d*.39;});
   details.push(f1,f2);
  }
  const item={pivot,object,pose,clip,action,prop,details,hood,custom,gift:null};data.set(id,item);return item;
 }
 function hide(){root.visible=false;root.userData.folio=null;root.userData.spiritForm='';for(const x of data.values())x.pivot.visible=false;}
 function update(kind,phase,{x,y,z,side,camera,receiver,tile,eventId,form}){
  if(!Object.hasOwn(SPIRIT_MOTIFS,kind)||!camera||typeof makeSpirit!=='function'){hide();return false;}
  hide();const a=ensure(kind,form),b=spiritBeat(kind,phase);if(b.scale<.025)return false;
  root.visible=true;a.pivot.visible=true;root.userData.spiritKind=kind;root.userData.spiritBeat=a.custom?(phase<.26?'show':phase<.74?'greet':'return'):b.stage;root.userData.spiritForm=a.custom?.info.form??'';
  right.setFromMatrixColumn(camera.matrixWorld,0);right.y=0;right.normalize();if(right.lengthSq()<.1)right.set(1,0,0);
  forward.set(-right.z,0,right.x);look.set(camera.position.x-x,camera.position.y-y,camera.position.z-z);
  const direction=side<0?-1:1;
  a.pivot.position.set(x+direction*right.x*b.slide-forward.x*.58,y+.46+b.height-(a.custom?.13:0),z+direction*right.z*b.slide-forward.z*.58);
  a.pivot.rotation.set(b.pitch,Math.atan2(look.x,look.z)+direction*b.yaw,direction*b.tilt);
  // These full-body dolls have a narrower silhouette than the base seals.
  // Their cameo fills the same projected space without enlarging roamers.
  a.pivot.scale.setScalar((a.custom?1.70:1.13)*b.scale);
  if(a.custom)a.custom.tick(phase*1.2,{beat:phase});
  if(a.action){
   // Life-cycle of the reusable mixer must not disable subsequent cameos.
   a.action.enabled=true;a.action.paused=false;
   const clock=kind==='sprout'?clamp(phase)*.265:clamp(phase);
   a.pose.setTime(Math.min(.997,clock)*a.clip.duration);
  }
  if(a.hood){a.hood.position.set(0,1.11+.32*b.append,-.19*b.append);a.hood.rotation.x=.37*b.append;}
  if(kind==='sprout'&&(!a.gift||a.gift.id!==eventId))a.gift={id:eventId,hand:null,delivered:false};
  a.prop.visible=!a.custom&&b.prop>.04&&!(a.gift?.delivered&&(phase>=ANGEL_FOLIO_LAST||!receiver));
  if(a.prop.visible){
   a.prop.position.set(direction*(kind==='sprout'&&receiver?-.43:kind==='fog'?.78:.72),kind==='sun'?1.09:kind==='fog'?.64:.59,.36);
   a.prop.rotation.set(b.append*.23, direction*(1-b.prop)*.37, direction*(kind==='fog'?-b.append*.27:b.append*.35));
   a.prop.scale.setScalar(.48+.66*b.prop);
   if(kind==='sprout'){
    let tuck=0;
    if(receiver?.hands?.length){
     a.prop.getWorldPosition(origin);
     if(!receiver.hands.includes(a.gift.hand))a.gift.hand=selectAngelFolioHand(receiver.hands,origin,T);
     const palm=a.gift.hand?.getWorldPosition(palmProbe),beat=palm&&sampleAngelFolioHandoff({phase,start:origin,hand:palm});
     if(beat){
      a.prop.position.copy(a.pivot.worldToLocal(transfer.set(beat.x,beat.y,beat.z)));
      a.prop.rotation.x+=.28*beat.intoPalm;a.prop.rotation.z*=1-.87*beat.intoPalm;
      a.prop.scale.multiplyScalar((1+.22*Math.sin(Math.PI*beat.intoPalm))*beat.compact);
      tuck=beat.close;if(beat.stage==='receive')a.gift.delivered=true;
      const n=x=>+x.toFixed(3);
      root.userData.folio={actor:receiver.actor,tile,stage:beat.stage,phase:n(phase),from:origin.toArray().map(n),palm:palm.toArray().map(n),
       resting:transfer.copy(a.prop.position).applyMatrix4(a.pivot.matrixWorld).toArray().map(n),edgeGap:n(beat.edgeGap),spread:n(beat.distance)};
     }
    }
    a.details[2].rotation.z=.68*(1-b.append)+.47*tuck;a.details[3].rotation.z=-.68*(1-b.append)-.47*tuck;
   }
  }
  if(kind!=='sprout')for(const [i,n] of a.details.entries())n.rotation.z=(i===0?-1:1)*(.17+.29*b.append);
  return true;
 }
 function dispose(){
  hide();root.removeFromParent();
  for(const a of data.values()){a.pose.stopAllAction();a.pose.uncacheRoot(a.object);a.custom?.dispose();}
  root.clear();data.clear();
  for(const g of geos)g.dispose();for(const m of mats)m.dispose();
 }
 return {root,update,hide,reset(){for(const a of data.values())a.gift=null;hide();},dispose};
}
