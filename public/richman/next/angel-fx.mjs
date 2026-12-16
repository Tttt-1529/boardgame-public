import {makeAngelMicroBatch} from './angel-fx-batch.mjs';
import {createAngelDeedReceipt} from './angel-deed-receipt.mjs';
import {chooseAngelDeedPocket} from './angel-deed-pocket.mjs';
import {seatLook} from './ownership.mjs';
import {presentableAngelEncounter} from './angel-spirit-player-gesture.mjs';
import {makeSpiritPerformance,SPIRIT_SHOW_MS} from './angel-spirit-performance.mjs';
import {makeAngelDiceStage,purchaseBeat} from './angel-dice-stage.mjs';
import {ground} from './movement.mjs';
import {EFFECTS} from './effect-style.mjs';
const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const unit=(n,a,b)=>clamp((n-a)/(b-a));
const ease=t=>1-(1-t)**3;
const mix=(a,b,u)=>a+(b-a)*u;
const pips={1:[[0,0]],2:[[-1,1],[1,-1]],3:[[-1,1],[0,0],[1,-1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
export function angelEffects(T,scene,makeSpirit){
 const stage=new T.Group();stage.name='Angel Island | turn show';scene.add(stage);
 const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.39,metalness:.06,...options});
 const glow=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide});
 const ivory=mat(0xfff1d4),mint=mat(0xcff9ef),pink=mat(0xffded1),ruby=mat(0xb74249),ink=mat(0x234758),gold=mat(0xedaa3b,{metalness:.34});
 const edge=.41,r=.092,p=new T.Shape();
 p.moveTo(-edge+r,-edge);p.lineTo(edge-r,-edge);p.quadraticCurveTo(edge,-edge,edge,-edge+r);p.lineTo(edge,edge-r);
 p.quadraticCurveTo(edge,edge,edge-r,edge);p.lineTo(-edge+r,edge);p.quadraticCurveTo(-edge,edge,-edge,edge-r);p.lineTo(-edge,-edge+r);p.quadraticCurveTo(-edge,-edge,-edge+r,-edge);
 const dieGeo=new T.ExtrudeGeometry(p,{depth:.73,bevelEnabled:true,bevelThickness:.041,bevelSize:.032,bevelSegments:3,curveSegments:5});dieGeo.translate(0,0,-.365);
 const pipGeo=new T.SphereGeometry(1,12,8);
 const axis=new T.Vector3(0,0,1),vertical=new T.Vector3(0,1,0),normals=[[0,0,1],[0,-1,0],[-1,0,0],[1,0,0],[0,1,0],[0,0,-1]].map(v=>new T.Vector3(...v));
 function makeDie(material){
  const die=new T.Group();die.add(new T.Mesh(dieGeo,material));
  const dots=new T.InstancedMesh(pipGeo,ink,20),lone=new T.InstancedMesh(pipGeo,ruby,1);
  const q=new T.Quaternion(),position=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4();
  let cursor=0;
  for(let i=1;i<=6;i++){
   const n=normals[i-1];q.setFromUnitVectors(axis,n);
   for(const [px,py] of pips[i]){
    const radius=i===1?.095:.059;
    position.set(px*.197,py*.197,0).applyQuaternion(q).addScaledVector(n,i===1||i===6?.410:.448);
    size.set(radius,radius,.015);
    matrix.compose(position,q,size);
    if(i===1)lone.setMatrixAt(0,matrix);else dots.setMatrixAt(cursor++,matrix);
   }
  }
  lone.instanceMatrix.needsUpdate=true;dots.instanceMatrix.needsUpdate=true;
  lone.computeBoundingSphere();dots.computeBoundingSphere();die.add(lone,dots);
  return die;
 }
 const dice=[makeDie(ivory),makeDie(mint),makeDie(pink)];stage.add(...dice);
 const ringGeo=new T.RingGeometry(.86,1,48);
 const rings=Array.from({length:4},()=>{const r=new T.Mesh(ringGeo,glow(0xffffff,0));r.rotation.x=-Math.PI/2;r.material.forceSinglePass=true;r.renderOrder=4;stage.add(r);return r;});
 const starShape=new T.Shape();for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?.30:1;i?starShape.lineTo(Math.sin(a)*k,Math.cos(a)*k):starShape.moveTo(0,1);}
 const starGeo=new T.ShapeGeometry(starShape);const coinGeo=new T.CylinderGeometry(1,1,.22,16);
 const starMaterial=glow(0xffffff,.9);starMaterial.forceSinglePass=true;
 const particleMat=mat(0xffd66e,{emissive:0xf1a730,emissiveIntensity:.21});
 const particles=makeAngelMicroBatch(T,starGeo,starMaterial,26,'Angel | small stars',6);
 const coins=makeAngelMicroBatch(T,coinGeo,particleMat,10,'Angel | small coins');
 stage.add(particles.mesh,coins.mesh);
 const shard=new T.Group();stage.add(shard);
 const shield=new T.Mesh(new T.SphereGeometry(1,32,16),glow(0x75ecff,.18));shield.renderOrder=5;shard.add(shield);
 const shieldRim=new T.Mesh(new T.TorusGeometry(1,.036,8,6),glow(0xaffbff,.81));shard.add(shieldRim);
 const wing=new T.Group();stage.add(wing);
 for(const side of [-1,1]){
  const bank=new T.Group();wing.add(bank);bank.rotation.z=side*-.14;
  for(let i=0;i<3;i++){const l=new T.Mesh(new T.SphereGeometry(1,16,9),ivory);l.scale.set(.17,.57-i*.07,.082);
   l.position.set(side*(.34+i*.18),i*.11,0);l.rotation.z=side*-(.65+i*.17);bank.add(l);}
 }
 const crest=new T.Mesh(new T.TorusGeometry(.31,.038,8,32),gold);crest.position.y=.66;crest.rotation.x=1.08;wing.add(crest);
 const deed=createAngelDeedReceipt(T);stage.add(deed.object);deed.object.visible=false;
 const receiptPosition=new T.Vector3();
 const show=makeSpiritPerformance(T,makeSpirit);stage.add(show.root);
 let lastAt=null;
 const pastel={sun:'fortune',fog:'fog',sprout:'sprout'};
 // Show an encounter even when a slower renderer skips the short central ring.
 // The scheduled timestamp comes from the authoritative walk beat, not a new
 // event, balance update or delay. It may draw while a later trap UI is up.
 const cameo=(cue,g,now)=>{
  const walking=g.motion?.kind==='walk'?g.motion:null;
  if(walking){
   const duration=Math.max(1,walking.end-walking.start),n=walking.path?.length??0;
   const cadence=Number.isFinite(walking.cadence)?walking.cadence:duration/Math.max(1,n);
   const scheduled=walking.stepsFX?.map((fx,index)=>({fx,index,at:walking.start+fx.step*cadence-95})).findLast(x=>
     pastel[x.fx.spirit]&&now>=x.at&&now-x.at<SPIRIT_SHOW_MS);
   if(scheduled){
    const {fx,index,at}=scheduled,id=walking.serial+'-'+index;
    if(!lastAt||lastAt.cue.id!==id)lastAt={cue:{...fx,id,actor:walking.actor},start:at};
    cue=null;
   }
  }
  if(cue&&pastel[cue.spirit]&&(!lastAt||lastAt.cue.id!==cue.id||lastAt.cue.spirit!==cue.spirit))lastAt={cue:{...cue},start:now-Math.min(.58,Math.max(0,cue.phase??0))*SPIRIT_SHOW_MS};
  if(!lastAt||now<lastAt.start-10||now-lastAt.start>=SPIRIT_SHOW_MS)return null;
  return {...lastAt.cue,key:pastel[lastAt.cue.spirit],phase:clamp((now-lastAt.start)/SPIRIT_SHOW_MS)};
 };
 const diceStage=makeAngelDiceStage(T),pocketProjection=new T.Vector3();
 const grab=(xs,g,now)=>presentableAngelEncounter(xs,cameo(xs.findLast(x=>pastel[x.spirit]),g,now));
 const draw=(xs,g,map,coord,reduced,camera,now=Date.now(),performance=undefined,readableId=null,receiptLayout=null,physical=false,throwPalm=null,shownCard=null,giftHand=null,sideSites=null)=>{
  const observed=xs.at(-1),inherit=performance===undefined?grab(xs,g,now):performance,cue=observed??inherit,style=cue&&EFFECTS[cue.key];
  draw.spiritKind='';draw.spiritForm='';draw.spiritBeat='';draw.spiritContact=null;draw.receipt=null;draw.throwInfo=null;draw.folio=null;draw.micro=null;particles.clear();coins.clear();deed.object.visible=false;
  stage.visible=!!style;if(!style){show.hide();return;}
  const playerTile=id=>g.players.find(p=>p.id===id)?.position,point=idx=>map.tiles[idx];
  const mark=point(cue.tile??playerTile(cue.target??cue.actor)),origin=point(cue.from??playerTile(cue.actor));
  if(!mark){stage.visible=false;return;}
  const lot=['purchase','build'].includes(cue.key)||cue.estateChange?sideSites?.get(mark.id):null;
  const [x,z]=lot?.role==='plot'?[lot.x,lot.z]:coord(mark),[ox,oz]=origin?coord(origin):[x,z],y=lot?.role==='plot'?lot.y:ground(mark),oy=ground(origin),t=cue.phase;
  const flight=style.shape==='shot'&&t<.62,guard=style.shape==='guard',bright=['blessing','gift','mist'].includes(style.shape);
  const money=['coins','transfer','build'].includes(style.shape);
  const stamp=cue.key==='purchase',victory=cue.key==='victory',isDice=cue.key==='dice',impact=flight?0:style.shape==='shot'?unit(t,.57,.99):t;
  const faces=cue.values?.length?cue.values:[cue.value??1],purchase=purchaseBeat(t,reduced);
  const poses=isDice?diceStage({camera,x,y,z,faces,phase:t,reduced,launch:throwPalm,support:(px,pz)=>{
   let h=y;for(const tile of map.tiles){const [cx,cz]=coord(tile);if(Math.hypot(cx-px,cz-pz)<1.12)h=Math.max(h,ground(tile));}return h;
  }}):[];
  for(let i=0;i<dice.length;i++){
   const cube=dice[i],pose=poses[i];cube.visible=!!pose?.visible;if(!cube.visible)continue;
   cube.position.set(pose.x,pose.y,pose.z);cube.scale.setScalar(pose.scale);cube.quaternion.copy(pose.rotation);
  }
  if(poses[0]?.fromPalm&&throwPalm)draw.throwInfo={phase:+t.toFixed(3),first:[poses[0].x,poses[0].y,poses[0].z],scale:+poses[0].scale.toFixed(3),visible:poses[0].visible};
  // Reserve the pawn/property center for its 3D silhouettes; show the sealed
  // deed in its closest inboard pocket instead of over the owner or building.
  pocketProjection.set(x,y,z).project(camera);
  const pocket=pocketProjection.x>.02?-1:1;
  const cardPending=shownCard&&t<shownCard.activation;
  const formal=!!inherit?.spirit&&!reduced&&(!observed||!['dice','purchase','victory'].includes(observed.key))&&!!point(inherit.tile);
  const run=isDice?unit(t,.54,.99):impact,radius=victory?1.72:bright?1.94:guard?1.36:stamp?1.32:1.54;
  rings.forEach((ring,i)=>{
   const local=unit(run,i*.075,1),size=.48+ease(local)*radius*(1-i*.15);
   ring.visible=!cardPending&&!flight&&(reduced?i===0:i<(stamp||formal||victory?1:3));
   const appear=isDice?unit(t,.59,.73):i===0?1:unit(run,i*.07,i*.13);
   ring.material.color.set(i%2?style.accent:style.color);ring.material.opacity=reduced?.78:stamp?purchase.ring*.70:formal?(1-impact)*.49:Math.max(.00,(1-local)**1.5*appear*(.78-i*.12));if(ring.material.opacity<.005)ring.visible=false;ring.position.set(x,y+.29+i*.016,z);ring.scale.setScalar(reduced?.97:size);
  });
  const calmImpact=readableId!=null&&cue.id===readableId;
  if(calmImpact)for(let i=1;i<rings.length;i++)rings[i].visible=false;
  const f=unit(t,.12,.64);
  const tx=mix(ox,x,f),tz=mix(oz,z,f),ty=mix(oy,y,f)+.62+1.58*Math.sin(Math.PI*f);
  const cameraQ=camera.quaternion;
  if(formal){
   const spot=point(inherit.tile),[gx,gz]=coord(spot);
   const side=pocketProjection.set(gx,ground(spot),gz).project(camera).x>.02?-1:1;
   if(show.update(inherit.spirit,inherit.phase,{x:gx,y:ground(spot),z:gz,side,camera,receiver:inherit.spirit==='sprout'&&giftHand?.actor===(inherit.target??inherit.actor)?giftHand:null,tile:inherit.tile,eventId:inherit.id,form:inherit.spiritForm})) {draw.folio=show.root.userData.folio;draw.spiritKind=show.root.userData.spiritKind;draw.spiritForm=show.root.userData.spiritForm;draw.spiritBeat=show.root.userData.spiritBeat;const center=show.root.children.find(n=>n.visible)?.position;if(center)draw.spiritContact={x:center.x,y:ground(spot),z:center.z};}
  }else show.hide();
  shard.visible=guard&&!cardPending&&!reduced&&!calmImpact;
  if(shard.visible){shard.position.set(x,y+1.1,z);shard.scale.setScalar(.42+ease(unit(t,.05,.48))*.97);shield.material.color.set(style.color);shield.material.opacity=.08+.16*(1-t);shieldRim.material.opacity=1-t;shieldRim.quaternion.copy(cameraQ);}
  wing.visible=bright&&!reduced&&!formal;
  if(wing.visible){wing.position.set(x+pocket*1.21,y+.80+1.50*ease(unit(t,.06,.78)),z-.19);wing.quaternion.copy(cameraQ);wing.scale.setScalar((.43+.25*Math.sin(Math.PI*t))*Math.max(.01,1-unit(t,.80,1)));crest.rotation.z=t*2.4;}
  if(stamp&&receiptLayout&&(reduced||t>.10&&t<.96)){
   const owner=g.properties?.[cue.tile]?.owner??cue.actor,seat=g.players.findIndex(p=>p.id===owner);
   const {viewport,protectedRects,quality}=receiptLayout,w=viewport.width,h=viewport.height;
   if(seat>=0&&seat<4&&quality!=='speed'){
    receiptPosition.set(x,y+.84,z).project(camera);
    const anchor={x:(receiptPosition.x+1)*w*.5,y:(1-receiptPosition.y)*h*.5};
    const zoom=camera.view?.enabled?camera.view.fullWidth/camera.view.width:1;
    const safe=chooseAngelDeedPocket({anchor,viewport,bounds:deed.bounds,ratio:w/(camera.right-camera.left)*zoom,protectedRects});
    if(safe){
     const color=seatLook(seat,false).color;
     deed.object.position.copy(receiptPosition.set(safe.x/w*2-1,1-safe.y/h*2,receiptPosition.z-.012).unproject(camera));
     deed.object.quaternion.copy(cameraQ);deed.object.scale.setScalar(safe.scale);
     deed.object.visible=true;deed.set({phase:t,slot:seat+1,color,reduced});
     draw.receipt={slot:seat+1,color,phase:+t.toFixed(3),rect:safe.rect,checked:protectedRects.length,reduced:!!reduced};
    }
   }
  }
  starMaterial.color.set(style.accent);starMaterial.opacity=flight?.93:Math.min(.96,(1-impact)*1.35);
  const available=shownCard||physical||calmImpact||formal&&bright||stamp&&draw.receipt?0:isDice?8:stamp?5:guard?14:victory?6:bright?9:19;
  const starCount=!reduced&&(!isDice||t>.67)&&(!stamp||t>.27&&t<.76)?available:0;
  particles.begin();
  for(let i=0;i<starCount;i++){
   const s=particles.pose;
   const q=i*2.39997,rand=((i*13+5)%17)/17,second=((i*19+8)%23)/23,u=isDice?unit(t,.60,.99):impact;
   const r=.27+ease(u)*radius*(.47+.59*rand), h=(.55+second)*(victory?.57:bright?2.05:1.25)*Math.max(0,Math.sin(Math.PI*(u+.08)));
   if(flight){const lag=clamp(f-i*.011),k=.10+rand*.27;s.position.set(mix(ox,x,lag)+Math.cos(q)*k,mix(oy,y,lag)+.65+1.56*Math.sin(Math.PI*lag)+Math.sin(q)*k,mix(oz,z,lag)+Math.sin(q)*k);}
   else s.position.set(x+r*Math.cos(q),y+.32+h,z+r*Math.sin(q));
   const size=(.06+rand*.105)*Math.max(.01,flight?1-u:(1-u)**.48)*(i===0?2.3:1);
   if(flight&&i===0)s.position.set(tx,ty,tz);
   s.quaternion.copy(cameraQ);s.rotateZ(q+t*(4+rand));s.scale.set(size,size*(.62+second*.49),size);particles.push();
  }
  const receiver=cue.to!==undefined?point(cue.to):null,[rx,rz]=receiver?coord(receiver):[x,z];
  const coinCount=!reduced&&!physical&&!cardPending&&money&&!(stamp&&draw.receipt)&&(!stamp||t>.30&&t<.81)?(stamp?4:6):0;
  coins.begin();
  for(let i=0;i<coinCount;i++){
   const coin=coins.pose;
   const q=i*2.40,u=unit(t,i*.027,1),spread=.5+u*.96;
   coin.position.set(mix(x,rx,u)+(stamp?pocket*1.23:0)+Math.cos(q)*spread,y+.37+((stamp?.83:1.4)+(i%4)*.24)*Math.sin(Math.PI*u),mix(z,rz,u)+Math.sin(q)*spread);
   coin.rotation.set(u*8+i,.18+i*.38,.26+u*4);coin.scale.setScalar(Math.max(.01,.15*(1-unit(u,.65,1))));coins.push();
  }
  const stars=particles.commit(),moneyPieces=coins.commit();
  if(stars||moneyPieces)draw.micro={cue:cue.key,phase:+t.toFixed(3),stars,coins:moneyPieces,drawGroups:Number(!!stars)+Number(!!moneyPieces)};
 };
 // In the bundled r178, compile() links programs but shader diagnostics and
 // uniform discovery wait until first use. Doing this *after* a queue of
 // terrain frames can block the UI for seconds on software WebGL. Prime only
 // the mesh, instanced pips, ring and spark variants. Neither scene traversal
 // nor uniform lookup renders a die or advances any clock or sound.
 let primed=false;
 draw.primeRoll=(renderer,camera)=>{
  if(primed||typeof renderer.compile!=='function')return;
  primed=true;
  const programs=new Set();
  for(const root of [dice[0],rings[0],particles.mesh]){
   for(const material of renderer.compile(root,camera,scene)??[]){
    const program=renderer.properties?.get?.(material)?.currentProgram;
    if(program&&!programs.has(program)){
     program.getUniforms?.();programs.add(program);
    }
   }
  }
 };
 draw.encounter=grab;
 draw.reset=()=>{lastAt=null;draw.receipt=null;draw.folio=null;draw.micro=null;particles.clear();coins.clear();deed.object.visible=false;draw.spiritKind='';draw.spiritForm='';draw.spiritBeat='';draw.spiritContact=null;show.reset();};
 draw.dispose=()=>{scene.remove(stage);show.dispose();deed.dispose();const geos=new Set(),materials=new Set();stage.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();if(o.geometry)geos.add(o.geometry);if(o.material)materials.add(o.material);});geos.forEach(o=>o.dispose());materials.forEach(o=>o.dispose());};
 return draw;
}
