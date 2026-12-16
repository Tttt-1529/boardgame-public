import {atlasEnabled} from './side-board-scope.mjs';
import {atlasBases,atlasRoad,createAtlasGround,atlasSurface} from './atlas-terraces.mjs';
import {createLanternNightscape} from './lantern-nightscape.mjs';
import {lanternSurface,lanternGates,lanternStreetBays,lanternWalkPad,addLanternSideBases,LANTERN_STREET_BAYS,LANTERN_LANES} from './lantern-side-plots.mjs';
import {createDuneSandscape} from './dune-sandscape.mjs';
import {duneSurface,addDuneSideBases,DUNE_DECOR} from './dune-side-plots.mjs';
import {createGearFoundryFloor} from './gear-foundry-floor.mjs';
import {gearSurface,gearControls,gearFoundry,gearWalkPad,gearDetent,addGearSiteFoundations,GEAR_FOUNDRY} from './gear-side-plots.mjs';
import {createMountainTerrace} from './mountain-terrace.mjs';
import {mountainSurface,addMountainSiteWalls,mountainTerminals} from './mountain-side-plots.mjs';
import {createSnowRailTerrain} from './snow-rail-terrain.mjs';
import {SNOW_PIER_DECOR,snowSurface,addSnowSiteFootings} from './snow-side-plots.mjs';
import {RIDGE_WATER,RIDGE_ISLETS,ridgeSurface,ridgePierDecor,addRidgeParcels} from './ridge-side-plots.mjs';
import {sideBoardEnabled} from './side-board-scope.mjs';
import {sideBoardLayout,sideRoadPad} from './side-board-layout.mjs';
import {addHarborSlipFoundings,harborPierDecor,distanceToHarborRoad} from './harbor-side-plots.mjs';
import {createAngelRoadTiles,createAngelRoundPlot} from './angel-rounded-boundaries.mjs';
import {angelSideRedevelopment,createAngelSiteScraps} from './angel-side-construction.mjs';
import {angelSidePlots,angelWalkPad,addAngelSideFoundations} from './angel-side-plots.mjs';
import {coralQuay,coralQuayFooting,CORAL_QUAY_STONE} from './angel-coral-quay.mjs';
import {bindCourierStand,courierDeparture} from './angel-courier-stand.mjs';
import {courierBound,courierEdge} from './angel-courier-bound.mjs';
import {streetSubject,streetSlice,streetInk,createStreetInk} from './angel-street-sight.mjs';
import {bindLordToss,sampleLordToss} from './angel-lord-toss.mjs';
import {createAngelStartFence} from './angel-start-fence.mjs';
import {bindAngelBrush,brushMotion,addBrushMotion} from './angel-brush.mjs';
import {PAWN_KEYS as pawnKeys} from './angel-rig-roles.mjs';
import {angelCastBodyScale} from './angel-cast-fit.mjs';
import {angelTideWingState,createTideWings,tideWingAnchors} from './angel-tide-wings.mjs';
import {createAngelFrameAudit} from './angel-frame-audit.mjs';
import {angelCashReceipt} from './angel-cash-receipt.mjs';
import {angelRentPursePose,createAngelRentPurse} from './angel-rent-purse.mjs';
import {ANGEL_NEW_SPIRITS,createAngelSpiritForm} from './angel-spirit-forms.mjs';
import {angelCardCounterSignal,createAngelCardCounters} from './angel-card-counter.mjs';
import {createAngelBarrierStage,sampleAngelBarrierSet} from './angel-barrier-stage.mjs';
import {angelBankSites,createAngelBankFront} from './angel-bank-front.mjs';
import {createAngelTrapShells,isAngelShell,sampleAngelTrapShells} from './angel-trap-shell.mjs';
import {bindAngelAliasCardActing,composeAngelAliasCardFace,sampleAngelAliasCardActing} from './angel-alias-card-acting.mjs';
import {ANGEL_COSTUME_CAST,applyAngelAliasCostume} from './angel-alias-costume.mjs';
import {addIslandWindmillRotor,ANGEL_WINDMILL_ID,islandWindmillParts,makeAngelWindClock} from './angel-windmill.mjs';
import {blendAngelEstateStand,placeAngelVisitorPing,readableParcelStand} from './angel-estate-formation.mjs';
import {angelCardCue,makeAngelCardClock} from './angel-card-cue.mjs';
import {createAngelCardStage,findAngelCardHands} from './angel-card-stage.mjs';
import {bindAngelDiceThrow,sampleAngelDiceThrow} from './angel-dice-throw.mjs';
import {angelTransaction,sampleAngelTransactionPose,bindAngelTransaction} from './angel-transaction.mjs';
import {bindAngelParasolGrip} from './angel-parasol-grip.mjs';
import {createAngelEstateCutaway} from './angel-estate-cutaway.mjs';
import {sampleAngelLandingFocus} from './angel-landing-focus.mjs';
import {angelEstateVolumes,angelViewObstructions,easeAngelCutaways} from './angel-estate-occlusion.mjs';
import {applyAngelPortraitLight} from './angel-portrait-light.mjs';
import {createAngelEstateShading} from './angel-estate-shading.mjs';
import {applyAngelCoastalLight,islandSpiritContact} from './angel-coastal-light.mjs';
import {createRake,cueTime,onceClipTime,neutralFoot,ANGEL_PLOT_SCALE} from './angel-beat-runtime.mjs';
import {boxBatch} from './board-box-batch.mjs';
import {autoQuality,cleanGraphics,renderRatio} from './render-quality.mjs';
import {makeAngelReadableMarker} from './angel-readable-marker.mjs';
import {contactLook,makeContactLight} from './angel-contact-light.mjs';
import {angelTimerHint,makeAngelRouteTimer} from './angel-route-warning.mjs';
import {createAngelVehicle,sampleAngelVehicle} from './angel-vehicles.mjs';
import {bindAngelRider,riderFit,riderSeatOrigin} from './angel-rider-seat.mjs';
import {bindAngelRiderGrip} from './angel-rider-grip.mjs';
import {bindAngelVehicleFootContact} from './angel-vehicle-foot-contact.mjs';
import {sampleAngelPark} from './angel-vehicle-parking.mjs';
import {composeAngelBoardingRider,composeAngelBoardingVehicle,sampleAngelBoardingBeat} from './angel-boarding-beat.mjs';
import {staticIslandPaletteParts} from './angel-board-static-props.mjs';
import {sampleAngelWeightTransfer,addAngelWeightTransfer} from './angel-weight-transfer.mjs';
import {angelReadableBeat,sampleAngelImpactReadability} from './angel-impact-readability.mjs';
import {createAngelImpactOverlay} from './angel-impact-overlay.mjs';
import {angelSpiritPlayerFace} from './angel-spirit-player-faces.mjs';
import {bindAngelSpiritGesture,sampleAngelSpiritGesture} from './angel-spirit-player-gesture.mjs';
import {applyAngelCharacterLook} from './angel-character-look.mjs';
import {BOARD_UNIT,worldTile,framing,LEGACY_PITCH} from './board-projection.mjs';
import {estateLook,seatLook} from './ownership.mjs';
import {createAngelEstateSystem} from './angel-houses.mjs';
import {bindAngelLordPerformance,sampleAngelLordPerformance} from './angel-lord-performance.mjs';
import {angelLordStrike} from './angel-lord-receipt.mjs';
import {bindAngelVictoryFinish,sampleAngelVictoryFinish} from './angel-victory-finish.mjs';
import {angelRentWithdrawal} from './angel-rent-withdrawal.mjs';
import {createAngelCrowdOverlay,createAngelCrowdProjector,layoutAngelCrowds} from './angel-crowd-readability.mjs';
import {angelBridgeCraft} from './angel-bridge-craft.mjs';
import {applyAngelLordCostume} from './angel-lord-costume.mjs';
import {applyAngelSeatCostume} from './angel-seat-costume.mjs';
import {sampleWalk,ground} from './movement.mjs';
import {edgeList,routeOpen,islandDecor} from './island.mjs';
import {T,duplicate} from './model-pack.mjs';
import {cues,reducedMotion} from './effect-style.mjs';
import {createAngelScenery} from './angel-scenery.mjs';
import {angelEffects} from './angel-fx.mjs';
import {angelPose} from './angel-direction.mjs';
import {sampleAngelFocus,setNativeFocus} from './angel-camera-focus.mjs';
import {angelImpact,buildExpressiveRig,expressiveFace} from './angel-expressive-rig.mjs';
import {bindAngelPerformance,sampleAngelPerformance} from './angel-performance.mjs';
import {effectRenderer} from './effect3d.mjs';
const D=BOARD_UNIT,Y=29,Z=19,coord=worldTile;
const spiritKeys={sun:'spirit-sun',fog:'spirit-fog',sprout:'spirit-sprout',wealth:'spirit-sun',poor:'spirit-fog',luck:'spirit-sprout',misfortune:'spirit-fog',angelic:'spirit-sun',devil:'spirit-fog',earth:'spirit-sprout',confused:'spirit-fog',warrior:'spirit-sun'};
const tileKeys={start:'tile-start',property:'tile-plot',large:'tile-large',bank:'tile-plot',shop:'tile-plot',news:'tile-plot',lotto:'tile-plot',magic:'tile-plot',switch:'tile-switch',supply:'tile-supply',hazard:'tile-hazard',rest:'tile-park',arcade:'tile-supply',station:'tile-switch',merchant:'tile-supply',hospital:'tile-plot',jail:'tile-switch'};
const buildings={bank:'build-bank',shop:'build-shop',news:'build-news',lotto:'build-lotto',magic:'build-magic',arcade:'landmark-cart',station:'landmark-station',merchant:'landmark-cart',hospital:'build-house',jail:'build-news'};
const shadowMaterial=new T.MeshBasicMaterial({color:0x173b3a,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const paint=(hex)=>new T.MeshStandardMaterial({color:hex,roughness:.89});
const cacheMat=new Map();
function flat(hex){
 if(!cacheMat.has(hex))cacheMat.set(hex,paint(hex));
 return cacheMat.get(hex);
}
function plate(w,h,d,p,color,scene){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),flat(color));m.position.set(...p);scene.add(m);return m;
}
function disc(radius,p,color,scene){
 const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,.065,32),flat(color));
 mesh.position.set(...p);scene.add(mesh);return mesh;
}
function sceneKeys(g,map){
 const geometry=g.mapId+':'+g.mode+':'+map.tiles.length;
 const estate=JSON.stringify([geometry,g.players.map(p=>p.id),Object.entries(g.properties).map(([k,p])=>[k,p.owner,p.level,p.building])]);
 return {terrain:geometry+(g.mapId==='sleepless'?':'+!!g.mechanism:''),estate,roads:geometry+':'+g.mechanism,
  props:JSON.stringify([geometry,sideBoardEnabled(g.mapId)?null:estate,Object.entries(g.obstacles??{}).map(([k,o])=>[k,o.kind])])};
}
function instances(scene,pack,placements,batched=false){
 const groups=new Map(), place=new T.Matrix4(),rotors=[];
 const yAxis=new T.Vector3(0,1,0),v=new T.Vector3(), s=new T.Vector3(),q=new T.Quaternion();
 for(const [id,[x,z],h,rot,k] of placements){
  const model=pack.models.get(id);if(!model)continue;
  v.set(x,h,z);s.setScalar(k);q.setFromAxisAngle(yAxis,rot);place.compose(v,q,s);
  const submit=(g,m,matrix)=>{
   const key=g.uuid+':'+m.uuid;
   if(!groups.has(key))groups.set(key,{g,m,a:[]});
   groups.get(key).a.push(new T.Matrix4().multiplyMatrices(place,matrix));
  };
  if(batched){
   const mill=id===ANGEL_WINDMILL_ID?islandWindmillParts(T,model):null;
   for(const entry of (mill?.body??staticIslandPaletteParts(T,model).entries))submit(entry.geometry,entry.material,entry.matrix);
   if(mill){
    const piece=addIslandWindmillRotor(T,mill,place);
    if(piece)rotors.push(piece);
   }
  }
  else model.model.traverse(node=>{
   if(!node.isMesh||!node.geometry||Array.isArray(node.material))return;
   submit(node.geometry,node.material,node.matrixWorld);
  });
 }
 const layer=new T.Group();layer.name='instanced environment';layer.userData.windmills=rotors;
 for(const rotor of rotors)layer.add(rotor.base);
 for(const {m,g,a} of groups.values()){
  const i=new T.InstancedMesh(g,m,a.length);i.frustumCulled=false;
  a.forEach((v,j)=>i.setMatrixAt(j,v));i.instanceMatrix.needsUpdate=true;layer.add(i);
 }
 scene.add(layer);return layer;
}
function presentation(s,id,p,v,now,reduced){
 if(!reduced&&s.motion?.kind==='walk'&&s.motion.actor===id){const pose=sampleWalk(s.motion,p,v,now,coord);if(pose)return pose;}
 const tile=v.tiles[p.position];if(!tile)return null;
 const [x,z]=coord(tile);
 return {x,z,y:ground(tile),rot:null,anim:s.result?.winners.includes(id)&&!reduced?'Celebrate':'Idle'};
}
export function createBoard3D(pack,onUnavailable,options={}){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setClearColor(0x1c545b);
 const startup=createAngelStartFence(renderer.getContext());
 const attrs=renderer.getContext().getContextAttributes();renderer.domElement.dataset.antialias=String(!!attrs?.antialias);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.30;
 renderer.domElement.className='richman-canvas';renderer.domElement.dataset.modelScene='true';
 const lost=e=>{e.preventDefault();onUnavailable?.(Error('WebGL 图形连接已中断'));};
 renderer.domElement.addEventListener('webglcontextlost',lost,{once:true});
 renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new T.Scene(),c=new T.OrthographicCamera(-550*D,550*D,370*D,-370*D,.1,150);
 const barrierStage=createAngelBarrierStage(T,scene),trapShells=createAngelTrapShells(T,scene),cardCounters=createAngelCardCounters(T,scene),bankFront=createAngelBankFront(T,scene),rentPurse=createAngelRentPurse(T,scene),tideWings=createTideWings(T,scene);
 let cardCounterLayout={map:null,shops:[]},tideLayout={map:null,anchors:[]};
 const frameAudit=createAngelFrameAudit();let auditPublished=frameAudit.state();
 function publishAudit(next){if(next!==auditPublished){auditPublished=next;options.onFrameAudit?.(next);}return next;}
 c.position.set(0,Y,Z);c.lookAt(0,0,0);
 const light=new T.HemisphereLight(0xffd9b1,0x544a92,2.13),sun=new T.DirectionalLight(0xffd7a1,3.51),rim=new T.DirectionalLight(0x5bd9ff,1.52);
 sun.position.set(-10,24,17);rim.position.set(10,16,-19);scene.add(light,sun,rim);
 const cameoFinishes=new Set();
 const cardStage=createAngelCardStage(T),cardClock=makeAngelCardClock(),cardSource=new T.Vector3();scene.add(cardStage.root);
 const visitorPoint=new T.Vector3(),visitorFace=new T.Vector3();
 let previousEstate=null;
 const siteScraps=createAngelSiteScraps(T,scene);
 const walkTiles=createAngelRoadTiles(T,scene);
 function retireEstate(){
  if(previousEstate){previousEstate.mesh.removeFromParent();previousEstate.mesh.userData.dispose();previousEstate=null;}
 }
 const fx=effectRenderer(scene,pack), showFX=angelEffects(T,scene,key=>{
  const gift=duplicate(pack,key),p=applyAngelPortraitLight(T,gift.object,{role:key,quality});cameoFinishes.add(p);return gift;
 }),impactLayer=createAngelImpactOverlay();
 const impactVec=new T.Vector3(),headVec=new T.Vector3();
 function impactLayout({g,map,now,shownFX,base,w,h,reduced}){
  const cue=shownFX.findLast(x=>angelReadableBeat(x,g.motion));
  const beat=cue&&angelReadableBeat(cue,g.motion);
  if(!beat||w<200||h<160||g.pending?.kind==='route'&&!g.motion)return null;
  const p=g.players.find(x=>x.id===beat.target),r=p&&pawns.get(p.id),spot=p&&presentation(g,p.id,p,map,now,reduced);
  if(!r?.headFocus||!spot||!r.group.visible)return null;
  // Project in uncropped CSS coordinates; remove the previous frame's optical
  // crop before the geometry measurement. GL backing size / DPR is separate.
  setNativeFocus(c,{zoom:1,x:50,y:50},w,h);
  const px=(x,y,z)=>{impactVec.set(x,y,z).project(c);return {x:(impactVec.x+1)*w*.5,y:(1-impactVec.y)*h*.5};};
  r.headFocus.getWorldPosition(headVec);
  const memo=r.prevImpactFloor;
  if(memo){headVec.x+=spot.x-memo.x;headVec.y+=spot.y-memo.y;headVec.z+=spot.z-memo.z;}
  const centre=px(headVec.x,headVec.y+.23*r.group.scale.y,headVec.z+.10);
  const size=1.12*r.group.scale.x*w/(c.right-c.left);
  const height=size*.91;
  const face={x:centre.x-size*.5,y:centre.y-height*.62,width:size,height};
  const floor=px(spot.x,spot.y+.17,spot.z);
  const origin=map.tiles[cue.from??g.players.find(q=>q.id===cue.actor)?.position];
  const source=origin?px(coord(origin)[0],ground(origin)+.23,coord(origin)[1]):null;
  const nearby=(t,x,z)=>t&&Math.hypot(x-spot.x,z-spot.z)<4.8;
  const anchors=Object.keys(g.properties).map(Number).flatMap(i=>{
   const t=map.tiles[i];if(!t)return [];
   const [x,z]=coord(t);return nearby(t,x,z)?[px(x,ground(t)+.23,z)]:[];
  });
  const viewport={width:w,height:h};
  return {cue,motion:g.motion,face,source,floor,viewport,baseFocus:base,boardAnchors:anchors,reduced};
 }
 function landingLayout(g,map,now,pitch,w,h,base,reduced,priority){
  const motion=g.motion;
  if(motion?.kind!=='walk'||!motion.path?.length||reduced||w<160||h<140)return {focus:base,receipt:null};
  const distance=Math.min(motion.end-motion.start,motion.cadence?motion.path.length*motion.cadence:motion.end-motion.start);
  const t=now-motion.start-distance;
  if(t< -240||now>=motion.end)return {focus:base,receipt:null};
  const p=g.players.find(q=>q.id===motion.actor);
  const pose=p&&sampleWalk(motion,p,map,now,coord),tile=map.tiles[motion.path.at(-1)];
  if(!tile||!pose)return {focus:base,receipt:null};
  const f=framing(pitch),proj=(x,y,z)=>({x:(x-c.left)*w/(c.right-c.left),y:(c.top-(y*f.cos-z*f.sin))*h/(c.top-c.bottom)});
  const [x,z]=coord(tile),offset=readableParcelStand(g.properties[tile.id],g.players,tile.id,p.id,{reduced:reduced||quality==='speed'});
  const foot=proj(pose.x,pose.y+.14,pose.z+.33),landing=proj(x+offset.x,ground(tile)+offset.rise,z+offset.z);
  const frame=host.getBoundingClientRect();
  // Static readout regions only: a ground label legitimately near the pawn
  // is the thing we want to keep legible, not a reason to disable the camera.
  const safeUI=[...host.querySelectorAll('.island-bug,.city-fx:not(:empty),[data-angel-dice]:not([hidden])')].map(el=>{
   const q=el.getBoundingClientRect();return {x:q.left-frame.left,y:q.top-frame.top,width:q.width,height:q.height};
  });
  const focus=sampleAngelLandingFocus({motion,now,baseFocus:base,foot,landing,viewport:{width:w,height:h},
   anchors:[{...landing,radius:9}],safeUI,reduced,routeChoice:g.pending?.kind==='route'&&!g.motion,priorityCue:priority});
  const origin=[focus.x*w*.01,focus.y*h*.01];
  return {focus,receipt:{tile:tile.id,ms:Math.round(t),zoom:+focus.zoom.toFixed(4),beat:focus.beat,
   pin:[+(origin[0]+(landing.x-origin[0])*focus.zoom).toFixed(2),+(origin[1]+(landing.y-origin[1])*focus.zoom).toFixed(2)],
   baseZoom:+base.zoom.toFixed(4)}};
 }
 function protectedOverlayRects(){
  const rect=host.getBoundingClientRect(),out=[];
  for(const node of host.querySelectorAll('.tile-owner-mark,.tile-level,.route-number,.island-bug,.city-fx:not(:empty),[data-angel-dice]:not([hidden])')){
   const t=node.getBoundingClientRect();if(t.width>0&&t.height>0&&t.right>=rect.left&&t.bottom>=rect.top&&t.left<=rect.right&&t.top<=rect.bottom)
    out.push({x:t.left-rect.left,y:t.top-rect.top,width:t.width,height:t.height});
  }
  return out;
 }

 let drawnCoast;
 const streetLabels=createStreetInk();
 const estateStage=createAngelEstateSystem(T),estateShades=createAngelEstateShading(T),estateCutaway=createAngelEstateCutaway(T),cutWindows=new Map();
 const shadowField=makeContactLight(T),shadowDraw=[],routeClock=makeAngelRouteTimer(T);scene.add(shadowField.inst,routeClock.object);
 let estateLayer=null,estateShadeLayer=null,estateShadeModels=[],estateVolumes=[],pitchSeen=null,cutTraceKey='',cutTrace=[];
 const scenery=[plate(65,.23,51,[0,-1.03,0],0x2778a1,scene),plate(31.8,.49,24.6,[0,-.52,0],0x4b4d87,scene),
  plate(30.9,.43,23.3,[0,-.36,0],0xdf9371,scene),plate(29.65,.40,22.05,[0,-.28,0],0x4e8c84,scene)];
 const tints={harbor:[0x235b98,0x354378,0xaa7f94,0x516c92],ridge:[0x2c9ac1,0x3a658a,0x61baa8,0x598ea1],angel:[0x087aa1,0x095c8f,0xffdb99,0x66c9a7]};
 const tones={harbor:[0xffcd9b,0x8ea4fc],ridge:[0xffd7a1,0x89ecff],angel:[0xffe3c1,0x8feafb]};
 for(let i=0;i<31;i++){const side=i%2===0?1:-1,k=i%13,w=.35+(i%4)*.25;
  plate(w,.013,.055,[side*(15.7+.47*(i%4)),-.888,-12+k*1.9+(i%3)*.43],i%2===0?0x67a9c6:0x9bc9cd,scene);}

 const envs=new Map(),windClock=makeAngelWindClock();
 const bulbShader=new T.MeshBasicMaterial({color:0xffe180,toneMapped:false});
 const lightRope=new T.MeshBasicMaterial({color:0xf8c55e,toneMapped:false});
 function landscape(theme,map){
  const key=sideBoardEnabled(theme)?theme+':'+map.tiles.length+((atlasEnabled(theme)||['snow','mountain','mechanic','desert','sleepless'].includes(theme))&&!map.tiles.some(t=>t.type==='property'||t.type==='large')?':heat':''):theme;
  if(envs.has(key))return envs.get(key);
  const group=theme==='angel'?createAngelScenery(T,map,{lite:(navigator.deviceMemory??8)<4,reserved:angelSidePlots(map)?.reserved}):theme==='snow'?createSnowRailTerrain(T,map):theme==='mountain'?createMountainTerrace(T,map):theme==='mechanic'?createGearFoundryFloor(T,map):theme==='desert'?createDuneSandscape(T,map):theme==='sleepless'?createLanternNightscape(T,map):atlasEnabled(theme)?createAtlasGround(T,map):new T.Group();
  scene.add(group);envs.set(key,group);
  if(theme==='angel'||theme==='snow'||theme==='mountain'||theme==='mechanic'||theme==='desert'||theme==='sleepless'||atlasEnabled(theme))return group;
  function ellipse(x,z,sx,sz,h,color){
   const o=disc(1,[x,h,z],color,group);o.scale.set(sx,1,sz);return o;
  }
  if(theme==='harbor'){
   const z=0,geo=createAngelRoundPlot(T,.024);
   for(const [w,h,l,yy,tone] of [[31.8,.49,24.6,-.52,0x4a4e72],[30.9,.43,23.3,-.36,0xa47c8d],[29.65,.40,22.05,-.28,0x71809a]]){
    const terrace=new T.Mesh(geo,flat(tone));terrace.scale.set(w,h,l);terrace.position.set(0,yy,z);group.add(terrace);
   }
   group.userData.dispose=()=>geo.dispose();
   ellipse(0,.45,9.3,7.6,-.060,0x6973a7);
   ellipse(0,.45,8.92,7.15,-.055,0xe193a4);
   ellipse(0,.45,8.68,6.98,-.046,0x6e84ae);
   ellipse(0,-1.9,3.4,3.02,-.034,0x426787);
   ellipse(0,-1.9,3.0,2.72,-.028,0x426fa8);
   const dock=harborPierDecor(map);
   for(const z of dock.lights){
    const pts=[];for(let i=0;i<=12;i++){const t=i/12,x=(2*t-1)*dock.span,y=dock.base+Math.pow(2*t-1,2)*.83;pts.push(new T.Vector3(x,y,z));
     const o=new T.Mesh(new T.SphereGeometry(.064,10,7),bulbShader);o.scale.y=1.31;o.position.set(x,y-.062,z);group.add(o);
    }
    const rope=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),25,.022,6,false),lightRope);group.add(rope);
    for(const x of [-dock.span,dock.span])plate(.09,dock.post,.09,[x,dock.post*.5,z],0x573455,group);
   }
   for(const [x,z] of [[-6.2,2.1],[5.7,-2.0],[.0,4.5]])ellipse(x,z,1.02,.67,-.009,0x96a9c8);
  }else if(map.palette){
   for(const [i,t] of map.tiles.entries()){
    if(i%3===0||t.inner&&i%2===0){
     const [x,z]=coord(t),r=i%7===0?2.01:1.76,h=ground(t)-.17;
     const rock=new T.Mesh(new T.CylinderGeometry(r*1.05,r*.85,h+.89,10),flat(map.palette[1]));rock.position.set(x,(h-.89)/2,z);rock.scale.z=.87;group.add(rock);
     ellipse(x,z,r*1.06,r*.94,h,map.palette[2]);ellipse(x,z,r*.95,r*.81,h+.025,map.palette[3]);
    }
   }
   for(let i=0;i<45;i++){const x=-15.8+(i*517%3140)/100,z=-12.5+(i*389%2550)/100;plate(.2+(i%5)*.12,.006,.046,[x,-.895,z],map.palette[2],group);}
  }else{
   if(theme==='ridge'){
    const edge=createAngelRoundPlot(T,.026);
    for(const [w,h,l,yy,tone] of [[31.8,.49,24.6,-.52,0x3e6384],[30.9,.43,23.3,-.36,0x60aa9e],[29.65,.40,22.05,-.28,0x7098a4]]){
     const terrace=new T.Mesh(edge,flat(tone));terrace.scale.set(w,h,l);terrace.position.set(0,yy,0);group.add(terrace);
    }
    group.userData.dispose=()=>edge.dispose();
   }
   ellipse(...RIDGE_WATER,-.063,0x54acc5);
   ellipse(0,.9,7.82,6.52,-.058,0x5cc5d0);
   for(const [i,color] of [0x8ad5df,0x78bddb,0x66b2d6].entries())ellipse(2.0-i*2.05,2.0-i*1.08,2.8+i*.47,1.61+i*.21,-.052+i*.006,color);
   for(const [x,z] of RIDGE_ISLETS)ellipse(x,z,1.44,1.02,-.025,0x87c6a4);
  }
  return group;
 }
 const pawns=new Map(),spirits=new Map(),seatMarkers=new Map();
 const crowdOverlay=createAngelCrowdOverlay(),projectCrowd=createAngelCrowdProjector(T),crowdHead=new T.Vector3();
 let crowdKey='',crowdVisible=false,crowdNext=0,crowdGroups=[],crowdPresented=null;
 function clearCrowd(){
  if(crowdKey||crowdVisible){crowdOverlay.clear();setData('crowdSeats','');}
  crowdKey='';crowdVisible=false;crowdNext=0;crowdGroups=[];crowdPresented=null;
 }
 let routeMemo=null;const fxProbe=new T.Vector3(),boardingOrigin=new T.Vector3(),parkingPlane=new T.Object3D();
 const roadGeo=new T.BoxGeometry(1,1,1),roadMat=paint(0xffffff),adaptive=autoQuality(),rake=createRake();
 let drawn={},lastGame=null,layer,roadLayer=null,frameHandle=0,shown=false,host=null,lastTime=0,all=null,ownerDiscs=new T.Group(),gameStarted=false;
 let w=0,h=0,geometryDirty=true,quality=cleanGraphics(options.graphics),lastRatio=0,deviceRatio=0;
 const setData=(key,value)=>{value=String(value);if(renderer.domElement.dataset[key]!==value)renderer.domElement.dataset[key]=value;};
 function queue(){if(shown&&all&&!document.hidden&&!frameHandle)frameHandle=requestAnimationFrame(draw);}
 function resize(){
  const nw=host?.clientWidth??0,nh=host?.querySelector('svg.board')?.clientHeight||host?.clientHeight||0;
  if(nw&&nh&&(nw!==w||nh!==h)){w=nw;h=nh;geometryDirty=true;queue();}
 }
 const ro=globalThis.ResizeObserver?new ResizeObserver(resize):null;
 function visible(){lastTime=0;if(document.hidden){startup.discard();publishAudit(frameAudit.abort('标签页已切到后台，本次未测量。'));windClock.suspend();cardClock.clear();if(frameHandle)cancelAnimationFrame(frameHandle);frameHandle=0;}else{geometryDirty=true;resize();queue();}}
 document.addEventListener('visibilitychange',visible);
 scene.add(ownerDiscs);
 function registerAppearance(g,map){
  const theme=g.mapId,angel=theme==='angel',lantern=theme==='sleepless',night=lantern&&!!g.mechanism;
  scenery.forEach((x,i)=>{x.visible=!angel&&(!map.palette||i===0)&&(!['harbor','ridge'].includes(theme)||i===0);x.material=flat(lantern&&i===0?(night?0x393b62:0x766985):(map.palette??tints[theme]??tints.harbor)[i]);});
  if(angel)applyAngelCoastalLight({renderer,hemisphere:light,key:sun,rim});
  else{
   sun.color.set((tones[theme]??tones.harbor)[0]);rim.color.set((tones[theme]??tones.harbor)[1]);
   sun.position.set(-10,24,17);rim.position.set(10,16,-19);
   renderer.setClearColor(0x1c545b);renderer.toneMappingExposure=1.30;
   light.color.set(0xffd9b1);light.groundColor.set(0x544a92);light.intensity=2.13;sun.intensity=3.51;rim.intensity=1.52;
  }
  setData('coastalLight',angel?'warm-key-soft-rim':'');
  const view=landscape(theme,map);
  if(lantern)view.userData.setNight(night);
  setData('lanternAppearance',lantern?JSON.stringify({night,haloCount:view.userData.halos(),seatLighting:'equal-day-night',ground:night?'ink-violet':'rose-stone'}):'');
  for(const sceneryLayer of envs.values())sceneryLayer.visible=sceneryLayer===view;
 }
 function refreshEstateShade(){
  if(estateShadeLayer){estateCutaway.detach(estateShadeLayer);estateShadeLayer.removeFromParent();estateShadeLayer.userData.dispose();estateShadeLayer=null;}
  if(estateShadeModels.length){
   estateShadeLayer=estateShades.build(estateShadeModels,{quality});
   scene.add(estateShadeLayer);estateCutaway.attach(estateShadeLayer);
  }
  setData('estateShadeCalls',estateShadeLayer?.userData.batchCount??0);setData('estateShadeTriangles',estateShadeLayer?.userData.shadeTriangles??0);
 }
 function regenerateEstates(g,map){
  if(estateLayer){estateCutaway.detach(estateLayer);scene.remove(estateLayer);estateLayer.userData.dispose();estateLayer=null;}
  const plan=sideBoardLayout(g.mapId,map);
  if(plan){
   const rows=estateLook(g,map.tiles),models=rows.map(row=>{
    const t=map.tiles[row.tile],[x,z]=coord(t);
    const at=plan?.sites.get(t.id), region=t.x>=7?2:t.y<=3?1:0;
    return at?{...row,x:at.x,y:at.y,z:at.z,scale:at.scale,region,sideLot:true}:{...row,x,y:ground(t),z,scale:ANGEL_PLOT_SCALE,region};
   });
   estateLayer=estateStage.build(models);setData('sideLandFrames',JSON.stringify(models.filter(m=>!m.level&&m.sideLot).map(m=>m.tile)));scene.add(estateLayer);estateCutaway.attach(estateLayer);estateShadeModels=models;
   renderer.domElement.dataset.propertyVisuals=JSON.stringify(rows.map(({tile,owner,color,level})=>({tile,owner,color,level})));
  }else{delete renderer.domElement.dataset.propertyVisuals;setData('sideLandFrames','');estateShadeModels=[];}
  estateVolumes=angelEstateVolumes(estateShadeModels);cutTraceKey='';cutTrace=[];
  refreshEstateShade();
 }
 function showEstateCutaway({g,map,pitch,ms,now,reduced,effect}){
  const booths=[],ink=[];
  if(g.mapId==='angel'&&!g.result&&pitch<50.1&&!reduced&&['dice','walk'].includes(g.motion?.kind)){
   const r=pawns.get(g.motion.actor);
   const sight=r?.group.visible&&r.headFocus&&streetSubject({root:r.group.position,head:r.headFocus.getWorldPosition(headVec),scale:r.group.scale.x,pitch});
   if(sight){
    if(g.motion.kind==='walk')for(const site of cardCounterLayout.shops){
     const cut=streetSlice(site,sight,g.motion,now);
     if(cut)booths.push(cut);
    }
    for(const tile of map.tiles){
     const row=streetInk(tile,!!g.properties[tile.id]?.owner,g.obstacles?.[tile.id],sight);
     if(row)ink.push(row);
    }
   }
  }
  streetLabels.show(host,ink);cardCounters.passage(booths);
  const opened=booths.map(r=>[r.tile,+r.strength.toFixed(3)]);
  setData('streetSight',ink.length||opened.length?JSON.stringify({opened,ink}):'');
  if(!sideBoardEnabled(g.mapId)||!estateVolumes.length){estateCutaway.clear();cutWindows.clear();setData('estateCutaways','');return;}
  const targets=[];
  if(pitch<50.1&&!g.result){
   const actors=new Set([g.motion?.actor??g.actor]);
   if(effect?.target)actors.add(effect.target);
   for(const id of actors){
    const r=pawns.get(id);if(!r?.group.visible)continue;
    const root=r.group.position,scale=r.group.scale.x,head=r.headFocus?.getWorldPosition(headVec)??null;
    const hx=head?.x??root.x,hy=head?.y??root.y+1.58*scale,hz=head?.z??root.z;
    // A hat alone is not sufficient; protect the actual face and body.
    const chestY=Math.min(hy-.23*scale,root.y+1.02*scale),cx=(root.x+hx)*.5,cz=(root.z+hz)*.5;
    targets.push({kind:'pawn',minRays:2,rays:[
     {x:hx,y:hy-.09*scale,z:hz},{x:cx-.13*scale,y:chestY,z:cz},
     {x:cx+.13*scale,y:chestY,z:cz},{x:root.x,y:root.y+.48*scale,z:root.z}]});
   }
   const selected=options.inspectTile?.(),choices=g.pending?.kind==='route'?(g.pending.options??[]):[];
   for(const id of new Set([...choices,selected])){
    const tile=map.tiles[id];if(!tile)continue;
    const [x,z]=coord(tile);targets.push({kind:'parcel',rays:[{x:x-.12,y:ground(tile)+.15,z:z+.34}]});
    const site=sideBoardLayout(g.mapId,map)?.sites.get(id);
    if(site?.role==='plot'&&id===selected)targets.push({kind:'parcel',rays:[{x:site.x,y:site.y+.178,z:site.z+site.hz*.90}]});
   }
  }
  const dir={x:0,y:Math.sin(pitch*Math.PI/180),z:Math.cos(pitch*Math.PI/180)};
  const key=Math.round(pitch*24)+':'+targets.map(r=>r.kind+r.rays.map(a=>[a.x,a.y,a.z].map(n=>Math.round(n*42)).join(',')).join(';')).join('/');
  if(key!==cutTraceKey){cutTraceKey=key;cutTrace=angelViewObstructions(estateVolumes,targets,dir);}
  const cut=easeAngelCutaways(cutWindows,cutTrace,ms,{reduced});
  estateCutaway.set(cut);
  setData('estateCutaways',cut.length?JSON.stringify(cut.map(({tile,cutY,strength,tags})=>({tile,s:+strength.toFixed(3),height:+cutY.toFixed(3),why:tags}))):'');
 }
 function cleanProps(){if(layer){layer.removeFromParent();for(const mesh of layer.children)mesh.dispose?.();layer=null;}}
 const venueBounds=new Map();
 function venueBox(id){
  const model=pack.models.get(id)?.model;if(!model)return null;
  if(!venueBounds.has(id)){model.updateMatrixWorld(true);venueBounds.set(id,new T.Box3().setFromObject(model));}
  const box=venueBounds.get(id);return !box.isEmpty()?box:null;
 }
 function fitVenue(id,site){
  const box=venueBox(id);if(!box)return null;
  const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  const s=Math.min(.84,site.hx*1.87/Math.max(.01,size.x),site.hz*1.79/Math.max(.01,size.z));
  return [id,[site.x-center.x*s,site.z-center.z*s],site.y-box.min.y*s,0,s];
 }
 function harborDecorGap(map,row){
  const [id,[x,z],_y,a,k]=row,p=venueBox(id);
  if(!p)return Infinity;
  const c=Math.cos(a),s=Math.sin(a),xs=[],zs=[];
  for(const u of [p.min.x,p.max.x])for(const v of [p.min.z,p.max.z]){
   xs.push(x+k*(u*c+v*s));zs.push(z+k*(v*c-u*s));
  }
  const [l,r,t,b]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  return distanceToHarborRoad(map,[(l+r)*.5,(t+b)*.5,(r-l)*.5,(b-t)*.5]);
 }
 function regenerateProps(g,map){
  cleanProps();
  for(const o of ownerDiscs.children)o.geometry?.dispose();
  ownerDiscs.clear();
  const places=[],theme=g.mapId,angel=theme==='angel',plan=sideBoardLayout(theme,map);
  const banks=angelBankSites(g,map,coord,ground).map(b=>{
   const site=plan?.sites.get(b.tile);return site?{...b,x:site.x,y:site.y,z:site.z,scale:site.scale}:b;
  });
  const fitted=[],landmarkClearance=[],removedDecor=[];
  setData('sideLots',plan?JSON.stringify(plan.rows.map(s=>[s.id,s.role,s.x,+s.y.toFixed(3),s.z,s.scale])):'');
  bankFront.update(banks);
  setData('bankFronts',banks.length?JSON.stringify(banks.map(s=>[s.tile,'arched-vault',bankFront.triangles])):'');
  for(const t of map.tiles){
   const xz=coord(t),h=ground(t),size=(theme==='angel'||map.palette)? .82:1,a=g.properties[t.id],owner=g.players.find(p=>p.id===a?.owner);
   if(angel&&a){
    const obstacle=g.obstacles?.[t.id];
    if(obstacle&&obstacle.kind!=='barrier'&&!isAngelShell(obstacle))places.push([obstacle.kind==='mine'?'prop-burst':'prop-trap',xz,h+.23,0,size]);
    continue; // Independent estate instances already include their own plot and facade.
   }

   if(plan){
    const at=plan.sites.get(t.id),id=at?.role==='venue'&&(!angel||!['shop','bank'].includes(t.type))?(buildings[t.type]??tileKeys[t.type]):null;
    if(theme==='mountain'&&t.type==='station')fitted.push([t.id,'mountain-terminal',at.scale]);
    else if(theme==='mechanic'&&t.type==='switch')fitted.push([t.id,'gear-control-house',at.scale]);
    else if(theme==='sleepless'&&t.type==='station')fitted.push([t.id,'lantern-transfer-hall',at.scale]);
    else{const venue=id&&fitVenue(id,at);if(venue){places.push(venue);fitted.push([t.id,id,+venue[4].toFixed(4)]);}}
    const o=g.obstacles?.[t.id];
    if(o&&(!angel||o.kind!=='barrier'&&!isAngelShell(o)))places.push([o.kind==='mine'?'prop-burst':o.kind==='barrier'?'prop-shield':'prop-trap',xz,h+.26,0,size]);
    continue;
   }
   const kind=tileKeys[t.type];
   if(kind)places.push([kind,xz,h,t.y>6?Math.PI*.095:0,1.02*size]);
   const elevated=['start','switch','hazard','supply','rest'].includes(t.type);
   if(!elevated){
    const bid=buildings[t.type]??(a&&(a.owner||a.level>0)?(a.building==='park'?'tile-park':a.building==='mall'?'build-mall':a.level>=2?'build-tower':'build-house'):null);
    if(bid&&!(angel&&['shop','bank'].includes(t.type)))places.push([bid,xz,h+.27*size,0,.81*size]);
   }
   if(g.obstacles?.[t.id]&&(!angel||g.obstacles[t.id].kind!=='barrier'&&!isAngelShell(g.obstacles[t.id])))places.push([g.obstacles[t.id].kind==='mine'?'prop-burst':g.obstacles[t.id].kind==='barrier'?'prop-shield':'prop-trap',xz,h+.3,0,1.05*size]);
   if(owner){const halo=disc(.98*size,[xz[0],h+.011,xz[1]],Number.parseInt(owner.color.slice(1),16),ownerDiscs);halo.scale.set(1.21,1,1.06);}
  }
  if(atlasEnabled(theme)){
   for(const [id,x,y,h,rot,k] of map.decor??[]){
    const point=coord({x,y}),[u,v]=point,t=atlasSurface(map,u,v),reach=Math.max(.42,k*.84);
    const gap=distanceToHarborRoad(map,[u,v,reach,reach]);
    if(pack.models.has(id)&&gap>.91&&!plan.reserved(u,v,reach+.14)&&t.land>.78&&t.wet<.4){
     places.push([id,point,t.y,rot,k]);landmarkClearance.push([id,point,+gap.toFixed(4)]);
    }else removedDecor.push([id,point,+gap.toFixed(4)]);
   }
  }else if(theme==='sleepless'){
   for(const [i,row] of LANTERN_STREET_BAYS.entries()){
    const [x,z]=row;landmarkClearance.push(['short-lantern-stand-'+(i+1),[x,z],+distanceToHarborRoad(map,row).toFixed(4)]);
   }
  }else if(theme==='desert'){
   for(const [id,[x,z],a,k] of DUNE_DECOR){
    const floor=duneSurface(map,x,z),row=[id,[x,z],floor.y,a,k],gap=harborDecorGap(map,row);
    if(pack.models.has(id)&&floor.land>.67&&floor.water<.37&&gap>.66&&!plan?.reserved(x,z,k*.57)){
     places.push(row);landmarkClearance.push([id,[x,z],+gap.toFixed(4)]);
    }else removedDecor.push([id,[x,z],Number.isFinite(gap)?+gap.toFixed(4):null]);
   }
  }else if(theme==='mechanic'){
   // Authored machines are drawn in the single stationary box batch,
   // and their certified bays are not exposed as tile or estate controls.
   for(const [i,r] of GEAR_FOUNDRY.entries())landmarkClearance.push(['foundry-'+(i+1),[r[0],r[1]],+distanceToHarborRoad(map,r).toFixed(4)]);
  }else if(theme==='mountain'){
   // Measured against the full Mountain path and the lots, not the old
   // dotted cylinder centroids. Any failing landscape prop stays off.
   for(const [id,x,z,a,k] of [['landmark-pine',6.52,-3.13,.23,.86],['landmark-pine',4.68,.48,-.30,.83],['landmark-flowerbed',-7.84,2.06,.18,.81],['landmark-pine',-6.4,-3.03,.8,.77],['landmark-flowerbed',7.44,4.08,.3,.82]]){
    const y=mountainSurface(map,x,z),row=[id,[x,z],y.y,a,k],gap=harborDecorGap(map,row);
    if(pack.models.has(id)&&y.land>.66&&y.wet<.37&&gap>=.67&&!plan?.reserved(x,z,k*.70)){
     places.push(row);landmarkClearance.push([id,[x,z],+gap.toFixed(4)]);
    }else removedDecor.push([id,[x,z],Number.isFinite(gap)?+gap.toFixed(4):null]);
   }
  }else if(theme==='snow'){
   for(const row of SNOW_PIER_DECOR){
    const gap=harborDecorGap(map,row),[id,point]=row;
    if(gap>=.65&&!plan?.reserved(...point,.36)){places.push(row);landmarkClearance.push([id,point,+gap.toFixed(3)]);}
    else removedDecor.push([id,point,Number.isFinite(gap)?+gap.toFixed(3):null]);
   }
  }else if(theme==='angel'||map.decor){
   for(const [id,x,y,h,rot,k] of (map.decor??islandDecor)){
    const point=coord({x,y}),occluder=!['landmark-wing-gate','landmark-island-windmill','landmark-pearl-shrine'].includes(id);
    if(!occluder||!plan?.reserved(...point,k*.51))places.push([id,point,h,rot,k]);
   }
  }
  else {
  const dock=theme==='harbor'?harborPierDecor(map):theme==='ridge'?{stations:ridgePierDecor()}:null;
  const placeDecor=(row)=>{
   if(dock){
    const gap=harborDecorGap(map,row);
    if(!(gap>=.62)){removedDecor.push([row[0],row[1],+gap.toFixed(3)]);return;}
    landmarkClearance.push([row[0],row[1],Number.isFinite(gap)?+gap.toFixed(3):null]);
   }
   places.push(row);
  };
  const points=dock?.stations??(g.mapId==='ridge'?[['landmark-station',[0,-3.7],0,0,2.1],['landmark-bridge',[1,5.2],0,Math.PI*.32,1.32]]:[['landmark-lighthouse',[0,-2.4],0,0,2.1],['landmark-station',[-3.65,5.2],0,.13,1.44],['landmark-bridge',[4.5,4.7],0,Math.PI*.22,1.29]]);
  for(const x of points)placeDecor(x);
  const streets=g.mapId==='ridge'?[[-7.4,-4.5],[7.4,4.3]]:[[-5.0,-3.7],[5.7,3.9]];
  for(const [x,z] of streets)if(!plan?.reserved(x,z,.64))placeDecor(['landmark-cart',[x,z],.025,.12,1.14]);
  for(const [x,z] of [[-9.1,6.8],[9.6,-6.8],[-7.9,-6.1],[8.1,7.0]])if(!plan?.reserved(x,z,.68))placeDecor(['landmark-flowerbed',[x,z],.03,0,1.22]);
  for(const [x,z] of [[-16.2,-10.0],[16.1,2.6],[-16.0,6.7],[16.3,-6.5]])placeDecor(['landmark-buoy',[x,z],-.78,.32,1.0]);
  for(const [x,z] of [[-6.7,-1.6],[6.1,-2.1],[-5.0,1.4],[5.8,2.6],[0,6.8]])if(!plan?.reserved(x,z,.71))placeDecor(['landmark-pine',[x,z],0,0,1.18]);
  }
  setData('harborDecor',theme==='harbor'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('ridgeDecor',theme==='ridge'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('snowDecor',theme==='snow'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('mountainDecor',theme==='mountain'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('gearDecor',theme==='mechanic'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('duneDecor',theme==='desert'?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('atlasDecor',atlasEnabled(theme)?JSON.stringify({landmarkClearance,removedDecor}):'');
  setData('lanternDecor',theme==='sleepless'?JSON.stringify({landmarkClearance,removedDecor}):'');
  layer=instances(scene,pack,places,sideBoardEnabled(theme));
  setData('propInstances',layer.children.length+(banks.length?1:0));setData('sideVenueFit',fitted.length?JSON.stringify(fitted):'');
  setData('map',places.length+banks.length);setData('mapTiles',map.tiles.length);
 }
 function regenerateRoads(g,map){
  if(roadLayer){scene.remove(roadLayer);roadLayer.dispose();}
  const theme=g.mapId,batch=boxBatch(T,roadGeo,roadMat),craftReceipt=new Map();
  const ridge=theme==='ridge',harbor=theme==='harbor',snow=theme==='snow',mountain=theme==='mountain',gear=theme==='mechanic',dune=theme==='desert',lantern=theme==='sleepless',night=lantern&&!!g.mechanism,quayBoard=ridge||harbor;
  let quaySegments=0,quayParts=0;const portBridges=[],wetRoads=[],snowRail=[],mountainRoutes=[],gearRoutes=[],duneRoads=[],lanternRoads=[],atlasRoads=[],atlas=atlasEnabled(theme);
  const quayTiles=new Set();
  const connect=(a,b,kind,closedWhen,path)=>{
   const one=map.tiles[a],two=map.tiles[b],island=theme==='angel'||!!map.palette;
   const [x1,z1]=coord(one),[x2,z2]=coord(two),base=(atlas||lantern)?.197:dune?.191:gear?.193:mountain?.186:snow?.192:kind==='coast'?(quayBoard?.165:-.05):.106;
   const ya=ground(one)+base,yb=ground(two)+base;
   const width=kind==='coast'?(quayBoard?1.02:island?.82:.71):quayBoard?.70:island?.54:.31;
   const hidden=kind==='hidden',open=!hidden||routeOpen({hidden:true,closedWhen},g.mechanism),ta=new T.Vector3(x1,ya,z1),tb=new T.Vector3(x2,yb,z2);
   if(atlas){
    atlasRoads.push(atlasRoad(T,batch,map,a,b,path,ta,tb));
    return;
   }
   if(lantern){
    const v=tb.clone().sub(ta),len=v.length(),mid=ta.clone().lerp(tb,.5);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize()),across=new T.Vector3(-(z2-z1),0,x2-x1).normalize();
    const wet=path==='river',market=path==='market',w=wet?.76:market?.81:.86;
    const lower=wet?0x806a68:0x89767c,top=night?(wet?0xa397a7:market?0xb5a8af:0xa6a1a9):(wet?0xb49a89:market?0xc5a9a2:0xc8b0a0);
    const part=(u,h,d,p,tone)=>batch.add(u,h,d,p.toArray(),tone).quaternion.copy(rotation);
    part(w,.140,len+.087,mid,lower);
    part(w-.041,.045,len+.072,mid.clone().add(new T.Vector3(0,.053,0)),top);
    for(const side of [-1,1]){
     const p=mid.clone().addScaledVector(across,side*w*.466);p.y+=wet?.121:.090;
     part(.039,wet?.048:.019,len*.965,p,night?0xcbb9ba:0xdfc4a9);
    }
    if(wet||market){
     const count=Math.ceil(len/(wet?.34:.61));
     for(let j=1;j<count;j++){
      const at=ta.clone().lerp(tb,j/count);at.y+=.079;
      part(w*.84,.008,wet?.026:.017,at,wet?0x8a7883:0xa69189);
     }
    }
    let water=0,stilts=0;
    for(const t of wet?[.19,.51,.81]:[.48]){
     const on=ta.clone().lerp(tb,t);
     if(lanternSurface(map,on.x,on.z).stream>.55)water++;
     for(const k of [-1,1]){
      const p=on.clone().addScaledVector(across,k*w*.38),floor=lanternSurface(map,p.x,p.z);
      const top=on.y-.065,h=top-floor.y+.064;
      if(h<(wet?.14:.21))continue;
      p.y=top-h*.5;batch.add(wet?.109:.155,h,wet?.123:.155,p.toArray(),lower);stilts++;
     }
    }
    lanternRoads.push({a,b,kind:path??'outer-street',atA:+ya.toFixed(3),atB:+yb.toFixed(3),stream:water,stilts});
    return;
   }
   if(dune){
    const diff=tb.clone().sub(ta),len=diff.length(),mid=ta.clone().lerp(tb,.50);
    const frame=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),diff.normalize());
    const across=new T.Vector3(-(z2-z1),0,x2-x1).normalize(),wet=path==='oasis',ridge=path==='dune',w=wet?.73:ridge?.78:.86;
    const body=wet?0x8e7462:0xb99c7c,cap=wet?0xc1a282:ridge?0xddc19a:0xcfb89a;
    const caps=(a,b,c,p,col)=>batch.add(a,b,c,p.toArray(),col).quaternion.copy(frame);
    caps(w,.137,len+.08,mid,body);
    caps(w-.036,.046,len+.077,mid.clone().add(new T.Vector3(0,.057,0)),cap);
    for(const q of [-1,1]){
     const p=mid.clone().addScaledVector(across,q*w*.467);p.y+=wet?.124:.096;
     caps(.038,wet?.046:.023,len*.97,p,wet?0xcaac88:0xe2cda8);
    }
    if(wet||ridge){
     const n=Math.ceil(len/(wet?.28:.58));
     for(let j=1;j<n;j++){
      const p=ta.clone().lerp(tb,j/n);p.y+=.083;
      caps(w*.81,.010,wet?.023:.017,p,wet?0x9d8775:0xb6a084);
     }
    }
    let stilts=0,water=0;
    for(const f of wet?[.18,.50,.83]:ridge?[.34,.72]:[.50]){
     const at=ta.clone().lerp(tb,f),wetspot=duneSurface(map,at.x,at.z).water;
     if(wetspot>.52)water++;
     for(const q of [-1,1]){
      const foot=at.clone().addScaledVector(across,q*w*.365),floor=duneSurface(map,foot.x,foot.z);
      const top=at.y-.045,h=top-floor.y+.065;
      if(h<(wet?.11:.23))continue;
      foot.y=top-h*.5;batch.add(wet?.119:.175,h,wet?.122:.195,foot.toArray(),body);stilts++;
     }
    }
    duneRoads.push({a,b,kind:path??'sand-rim',atA:+ya.toFixed(3),atB:+yb.toFixed(3),grade:+((yb-ya)/Math.max(.001,Math.hypot(x2-x1,z2-z1))).toFixed(4),watery:water,stilts});
    return;
   }
   if(gear){
    const v=tb.clone().sub(ta),len=v.length(),mid=ta.clone().lerp(tb,.50);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());
    const side=new T.Vector3(-(z2-z1),0,x2-x1).normalize(),service=path==='service';
    const width=hidden?.790:service?.756:.878;
    const crossing=hidden&&(a===38&&b===39||a===42&&b===43),under=crossing&&!open?.047:0;
    const base=hidden?0x50545e:0x68717d,cap=hidden?(open?0xbcc0be:0x747b87):service?0x9b8877:0x9ca3a7;
    const rail=hidden?(open?0xd5bc8d:0x818d96):service?0xb3a080:0xb4b9b8;
    const box=(w,h,d,p,c)=>batch.add(w,h,d,p.toArray(),c).quaternion.copy(q);
    const down=y=>new T.Vector3(0,y-under,0);
    box(width,.153,len+.080,mid.clone().add(down(0)),base);
    box(width-.039,.046,len+.077,mid.clone().add(down(.071)),cap);
    for(const n of [-1,1]){
     const at=mid.clone().addScaledVector(side,n*width*.470).add(down(hidden&&open?.125:.103));
     box(.039,hidden&&open?.057:.023,len*.955,at,rail);
    }
    if(hidden||service){
     const points=Math.ceil(len/(open?.51:.78));
     for(let i=1;i<points;i++){
      const at=ta.clone().lerp(tb,i/points).add(down(.097));
      if(crossing&&!open&&Math.hypot(at.x-.203,at.z+.583)<.59)continue;
      box(width*(hidden&&open?.82:.64),.009,hidden&&open?.027:.015,at,hidden&&open?0x8d8790:0x6b7581);
     }
    }
    let supports=0;
    for(const f of hidden?[.23,.74]:[.48]){
     const p=ta.clone().lerp(tb,f),floor=gearSurface(map,p.x,p.z),top=p.y-.06-under,leg=top-floor.y+.055;
     if(leg<.18)continue;
     if(crossing&&floor.pit>.72)continue;
     for(const n of [-1,1]){
      const point=p.clone().addScaledVector(side,n*width*.371);point.y=top-leg*.5;
      batch.add(.13,leg,.134,point.toArray(),base);supports++;
     }
    }
    gearRoutes.push({a,b,kind:path??'foundry-loop',entry:open,exit:true,style:!open?'patinated':'burnished',crossing,drop:under,supports});
    return;
   }
   if(mountain){
    const mid=ta.clone().lerp(tb,.5),vector=tb.clone().sub(ta),len=vector.length();
    const cross=new T.Vector3(-(z2-z1),0,x2-x1).normalize();
    const frame=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),vector.normalize());
    const grad=(yb-ya)/Math.max(.001,Math.hypot(x2-x1,z2-z1)),creek=path==='creek',stairs=path==='stairs';
    const w=creek?.745:stairs?.81:.845,dark=creek?0x776455:0x867868,top=creek?0xab9173:stairs?0xd1c6b0:0xb6afa1;
    const box=(W,H,D,p,tone)=>batch.add(W,H,D,p.toArray(),tone).quaternion.copy(frame);
    box(w,.154,len+.064,mid,dark);
    box(w-.038,.045,len+.071,mid.clone().add(new T.Vector3(0,.056,0)),top);
    for(const k of [-1,1]){
     const rim=mid.clone().addScaledVector(cross,k*(w*.466));rim.y+=creek?.137:.101;
     box(.040,creek?.053:.029,len*.965,rim,creek?0xb49a78:0xcbc2a5);
    }
    if(stairs||creek){
     const cells=Math.ceil(len/(stairs?.44:.31));
     for(let j=1;j<cells;j++){
      const p=ta.clone().lerp(tb,j/cells);p.y+=.080;
      // Saw-cut stone seams are nearly flush with the continuous walk surface.
      // They do not add a foot collision that the authoritative track lacks.
      box(w*.86,stairs?.008:.012,stairs?.020:.026,p,creek?0x8c735c:0xa09075);
     }
    }
    let stilts=0,wets=0;
    for(const f of creek?[.21,.53,.79]:stairs?[.26,.68]:[.48]){
     const p=ta.clone().lerp(tb,f),ground=mountainSurface(map,p.x,p.z);
     if(ground.wet>.5)wets++;
     for(const side of [-1,1]){
      const pt=p.clone().addScaledVector(cross,side*(w*.36));
      const below=mountainSurface(map,pt.x,pt.z).y,high=p.y-.044,height=high-below+.082;
      if(height<(creek?.13:.21))continue;
      pt.y=high-height*.50;
      batch.add(creek?.125:.178,height,creek?.128:.211,pt.toArray(),dark);stilts++;
     }
    }
    mountainRoutes.push({a,b,kind:path??'ridge-road',startY:+ya.toFixed(3),endY:+yb.toFixed(3),grade:+grad.toFixed(4),wet:wets,stilts});
    return;
   }
   if(snow){
    // The rail routes still use original nodes and grade. The visible deck
    // reaches the standing tread without creating new ways to walk or rail links.
    const q=tb.clone().sub(ta),len=q.length(),dir=q.normalize(),mid=ta.clone().lerp(tb,.50);
    const frame=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir);
    const side=new T.Vector3(-(z2-z1),0,x2-x1).normalize(),ice=path==='ice',raised=!!path,w=raised?.76:.87;
    const navy=ice?0x60798f:raised?0x746a69:0x8e9da6;
    const stone=ice?0xb4c8d4:raised?0xc8b5a1:0xcedadd;
    batch.add(w,.132,len+.105,mid.toArray(),navy).quaternion.copy(frame);
    batch.add(w-.038,.043,len+.096,mid.clone().add(new T.Vector3(0,.066,0)).toArray(),stone).quaternion.copy(frame);
    for(const k of [-1,1]){
     const lip=mid.clone().addScaledVector(side,k*(w*.471));lip.y+=raised?.110:.085;
     batch.add(.041,raised?.048:.022,len*.97,lip.toArray(),raised?(ice?0xd6e9eb:0xcebb9e):0xe4ecea).quaternion.copy(frame);
    }
    if(raised){
     const c=Math.ceil(len/.35);
     for(let j=1;j<c;j++){
      const knot=ta.clone().lerp(tb,j/c);knot.y+=.092;
      batch.add(w*.85,.017,.029,knot.toArray(),ice?0x829aaa:0x9d8a7a).quaternion.copy(frame);
     }
    }
    for(const u of raised?[.22,.71]:[.46]){
     const row=ta.clone().lerp(tb,u);
     const floor=snowSurface(map,row.x,row.z).y,top=row.y-.042,leg=top-floor+.068;
     if(leg<.185&&!raised)continue;
     for(const k of [-1,1]){
      const at=row.clone().addScaledVector(side,k*(w*.36));at.y=top-Math.max(leg,.13)*.5;
      batch.add(.113,Math.max(leg,.13),.112,at.toArray(),ice?0x567286:0x758690);
     }
    }
    snowRail.push({a,b,kind:path??'snow-road',startY:+ya.toFixed(3),endY:+yb.toFixed(3),len:+len.toFixed(3),grade:+((yb-ya)/Math.max(.001,Math.hypot(x2-x1,z2-z1))).toFixed(4)});
    return;
   }
   if(quayBoard&&kind==='coast'){
    const dir=tb.clone().sub(ta),len=dir.length(),mid=ta.clone().lerp(tb,.50),side=new T.Vector3(-(z2-z1),0,x2-x1).normalize();
    const frame=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize());
    const body=mid.clone();body.y-=.101;
    const wet=ridge&&[.21,.50,.79].some(t=>{const p=ta.clone().lerp(tb,t);return ridgeSurface(p.x,p.z).wet;});
    if(wet)wetRoads.push([a,b]);
    batch.add(width,.182,len+.07,body.toArray(),ridge?(wet?0x526b80:0x7c929f):0x837586).quaternion.copy(frame);
    const cap=mid.clone();cap.y+=.021;
    batch.add(width-.035,.046,len+.065,cap.toArray(),ridge?(wet?0x98aeb9:0xa7b7b6):0xa99a9e).quaternion.copy(frame);
    for(const k of [-1,1]){
     const trim=mid.clone().addScaledVector(side,k*(width*.454));trim.y+=.050;
     batch.add(.045,.022,len+.079,trim.toArray(),ridge?0xbccbd0:0xc2ac9e).quaternion.copy(frame);
    }
    if(wet)for(const t of [.28,.70]){
     const p=ta.clone().lerp(tb,t),surface=ridgeSurface(p.x,p.z);
     if(!surface.wet)continue;
     for(const k of [-1,1]){
      const leg=p.clone().addScaledVector(side,k*.326);leg.y-=.141;
      batch.add(.13,.291,.132,leg.toArray(),0x5a7186);
     }
    }
    return;
   }
   if(quayBoard&&kind==='bridge'){
    // Both existing shortcut connections get a low original iron/quay
    // deck, not an added shortcut or a new height in the room state.
    const axis=tb.clone().sub(ta),len=axis.length(),mid=ta.clone().lerp(tb,.50);
    const frame=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize());
    const side=new T.Vector3(-(z2-z1),0,x2-x1).normalize();
    batch.add(.74,.112,len,mid.toArray(),ridge?0x51677e:0x655e76).quaternion.copy(frame);
    batch.add(.65,.045,len,mid.clone().add(new T.Vector3(0,.076,0)).toArray(),ridge?0xaabdc3:0xb49b85).quaternion.copy(frame);
    for(const k of [-1,1]){
     const rim=mid.clone().addScaledVector(side,k*.356);rim.y+=.109;
     batch.add(.043,.057,len*.95,rim.toArray(),ridge?0xcadddf:0xd9b075).quaternion.copy(frame);
     for(const u of [.22,.50,.78]){
      const leg=ta.clone().lerp(tb,u).addScaledVector(side,k*.285);leg.y-=.107;
      batch.add(.110,.237,.110,leg.toArray(),ridge?0x68879d:0x77677c);
     }
    }
    const howMany=Math.ceil(len/.39);
    for(let i=1;i<howMany;i++){const knot=ta.clone().lerp(tb,i/howMany);knot.y+=.106;
     batch.add(.59,.013,.023,knot.toArray(),ridge?0x7a98ac:0x846773).quaternion.copy(frame);
    }
    portBridges.push({a,b,width:.74,deck:len,segments:howMany});
    return;
   }
   if(theme==='angel'&&path){
    const design=angelBridgeCraft(path,{a:ta.toArray(),b:tb.toArray(),open,width});
    if(design){
     for(const part of design.parts)batch.add(...part.scale,part.position,part.color).quaternion.fromArray(part.quaternion);
     let bridge=craftReceipt.get(path);
     if(!bridge){bridge={path,profile:design.profile.structure,open:design.open,segments:0,parts:0};craftReceipt.set(path,bridge);}
     bridge.segments++;bridge.parts+=design.parts.length;
     if(path==='cloudwalk'){
      bridge.rails=(bridge.rails??0)+design.parts.filter(p=>p.kind==='wood-rail').length;
      bridge.ties=(bridge.ties??0)+design.parts.filter(p=>p.kind==='wood-diagonal').length;
     }
     return;
    }
   }
   const quay=coralQuay({kind,a,b,mapId:theme,start:ta.toArray(),end:tb.toArray(),width});
   const col=quay?CORAL_QUAY_STONE:theme==='angel'?(kind==='coast'?0xbc9d73:open?0xf3bf75:0x587c91):kind==='coast'?(theme==='ridge'?0x457496:island?0xbd9067:0x536288):island?(open?0xfbc076:0x5b929f):(g.mechanism?0x8e7768:0xd3a177);
   const d=tb.clone().sub(ta),mid=ta.clone().lerp(tb,.5),shaft=batch.add(width,.077,d.length()+.23,mid.toArray(),col);
   shaft.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
   if(quay){
    quaySegments++;quayParts+=quay.parts.length;quayTiles.add(a);quayTiles.add(b);
    for(const q of quay.parts)batch.add(...q.scale,q.position,q.color).quaternion.copy(shaft.quaternion);
    return;
   }
   if(theme==='angel'&&(!hidden||open)){
    const lateral=new T.Vector3(-(z2-z1),0,x2-x1).normalize(),l=ta.distanceTo(tb);
    if(kind==='coast')for(const side of [-1,1]){
     const q=mid.clone().addScaledVector(lateral,side*width*.44);q.y+=.055;
     const border=batch.add(.054,.039,l,q.toArray(),0xf5d6a0);border.quaternion.copy(shaft.quaternion);
    }
    else for(let i=1;i<Math.ceil(l/.28);i++){
     const q=ta.clone().lerp(tb,i/Math.ceil(l/.28));q.y+=.048;
     const plank=batch.add(width*.90,.030,.058,q.toArray(),i%2?0xfbdc98:0xc98d57);plank.quaternion.copy(shaft.quaternion);
    }
   }
   if(island&&(kind!=='coast'||Math.abs(ya-yb)>.14)){
    const side=new T.Vector3(-(z2-z1),0,x2-x1).normalize();
    for(const k of [-1,1]){
     if(hidden&&!open)continue;
     const q=mid.clone().addScaledVector(side,k*(width*.54));q.y+=.152;
     const rail=batch.add(.051,.067,ta.distanceTo(tb),q.toArray(),kind==='coast'?0xf2cf91:0xecc98c);rail.quaternion.copy(shaft.quaternion);
    }
    if(kind!=='coast'){
     for(const f of [.10,.88]){
      const p=ta.clone().lerp(tb,f);
      const column=p.y+.85;batch.add(.16,column,.17,[p.x,p.y-column*.51,p.z],0x6291a0);
     }
     if(hidden&&!open)for(const f of [.20,.5,.80]){
      const p=ta.clone().lerp(tb,f);const closed=batch.add(width*.92,.11,.059,[p.x,p.y+.14,p.z],0xb1bdd0);
      closed.quaternion.copy(shaft.quaternion);
     }
    }
   }
  };
  for(const {a,b,kind,closedWhen,path} of edgeList(map))connect(a,b,kind,closedWhen,path);
  const plan=sideBoardLayout(theme,map);
  const walkPads=plan?map.tiles.map(t=>lantern?lanternWalkPad(t,night):gear?gearWalkPad(t,t.id>=36&&t.id<=40?!g.mechanism:t.id>=41&&t.id<=44?!!g.mechanism:true):({...sideRoadPad(theme,t),kind:t.type})):[];

  walkTiles.draw(walkPads);
  const civicMount=mountain?mountainTerminals(batch,plan):[];
  const controlHouses=gear?gearControls(batch,plan,!!g.mechanism):[];
  const litGates=lantern?lanternGates(batch,plan,night):[];
  if(atlas)atlasBases(batch,plan);
  else if(lantern){addLanternSideBases(batch,plan);lanternStreetBays(batch,map,night);}
  else if(dune)addDuneSideBases(batch,plan);
  else if(gear){addGearSiteFoundations(batch,plan);gearFoundry(batch,map);}
  else if(mountain)addMountainSiteWalls(batch,plan);
  else if(snow)addSnowSiteFootings(batch,plan);
  else if(harbor)addHarborSlipFoundings(batch,plan);
  else if(ridge){
   addRidgeParcels(batch,plan);
   for(const [_id,[x,z]] of ridgePierDecor()){
    batch.add(3.14,.12,2.31,[x,-.031,z],0x839ea5);
    for(const dx of [-1.13,1.13])for(const dz of [-.82,.82])batch.add(.16,.32,.18,[x+dx,-.157,z+dz],0x506e80);
   }
  }else if(plan)addAngelSideFoundations(batch,plan);
  setData('atlasRoads',atlas?JSON.stringify(atlasRoads):'');
  setData('lanternRoads',lanternRoads.length?JSON.stringify(lanternRoads):'');
  setData('lanternGates',litGates.length?JSON.stringify(litGates):'');
  setData('lanternLinks',lantern?JSON.stringify(LANTERN_LANES[night?1:0]):'');
  setData('lanternBanks',lantern?JSON.stringify(plan.rows.filter(s=>s.wet).map(s=>[s.id,s.role,s.wet,+s.y.toFixed(3)])):'');
  setData('duneRoads',duneRoads.length?JSON.stringify(duneRoads):'');
  setData('duneShoals',dune?JSON.stringify(plan.rows.filter(s=>s.wet).map(s=>[s.id,s.role,s.wet,+s.y.toFixed(3)])):'');
  setData('gearRoutes',gearRoutes.length?JSON.stringify(gearRoutes):'');
  setData('gearControls',controlHouses.length?JSON.stringify(controlHouses):'');
  setData('mountainRoutes',mountainRoutes.length?JSON.stringify(mountainRoutes):'');
  setData('mountainStations',civicMount.length?JSON.stringify(civicMount):'');
  setData('mountainRiverSites',mountain?JSON.stringify(plan.rows.filter(s=>s.wet).map(s=>[s.id,s.role,s.wet,+s.y.toFixed(3)])):'');
  setData('snowRail',snowRail.length?JSON.stringify(snowRail):'');
  setData('snowStations',snow?JSON.stringify(plan.rows.filter(s=>s.type==='station').map(s=>[s.id,s.high,s.x,+s.y.toFixed(3),s.z])):'');
  setData('snowIceSites',snow?JSON.stringify(plan.rows.filter(s=>s.ice).map(s=>[s.id,s.role,s.ice,+s.y.toFixed(3)])):'');
  setData('harborBridges',harbor&&portBridges.length?JSON.stringify(portBridges):'');
  setData('ridgeBridges',ridge&&portBridges.length?JSON.stringify(portBridges):'');
  setData('ridgeWetRoads',ridge?JSON.stringify(wetRoads):'');
  setData('ridgeWaterSites',ridge?JSON.stringify(plan.rows.filter(s=>s.wet).map(s=>[s.id,s.role,s.wet,+s.y.toFixed(3)])):'');
  setData('walkFrame',plan?JSON.stringify({shape:'solid-rounded',count:walkPads.length,triangles:walkTiles.triangles}):'');
  setData('coralQuay',quaySegments?quaySegments+':'+quayParts:'');
  setData('bridgeCraft',craftReceipt.size?JSON.stringify([...craftReceipt.values()]):'');
  roadLayer=batch.finish();if(roadLayer)scene.add(roadLayer);setData('roadInstances',roadLayer?.count??0);
 }
 function walkTrack(m,map,pos){
  if(!m?.path?.length||!pos?.step)return null;
  if(routeMemo?.motion!==m||routeMemo.map!==map){
   const paths=[m.from,...m.path].map(i=>map.tiles[i]).map(t=>t?coord(t):null);
   let total=0,dir=0;
   const edges=paths.slice(1).map((b,i)=>{
    const a=paths[i],x=b&&a?b[0]-a[0]:0,z=b&&a?b[1]-a[1]:0;
    const dist=Math.hypot(x,z),start=total;total+=dist;
    if(dist>.001)dir=Math.atan2(x,z);
    return {start,dist,yaw:dir};
   });
   routeMemo={motion:m,map,edges,total};
  }
  const edge=routeMemo.edges[pos.step-1];if(!edge)return null;
  return {final:pos.step===m.path.length,total:routeMemo.total,distance:edge.start+edge.dist*(pos.progress??0),yaw:edge.yaw,turn:Math.atan2(Math.sin(edge.yaw-pos.rot),Math.cos(edge.yaw-pos.rot))};
 }
 function dropActor(cache,id){
  const rec=cache.get(id);if(!rec)return;
  rec.stand?.restore();rec.brush?.dispose();rec.spiritForm?.dispose();rec.cardActing?.restore();rec.throwDice?.restore();rec.transaction?.dispose();rec.parasol?.dispose();rec.mixer.stopAllAction();rec.mixer.uncacheRoot(rec.object);rec.disposeCostume?.();rec.alias?.dispose();rec.victoryFinish?.restore();rec.lordPerformance?.reset();rec.lordLook?.dispose();rec.contacts?.dispose();rec.wheels?.model.dispose();rec.grips?.dispose();rec.vehicleFeet?.dispose();rec.portrait?.dispose();rec.look?.dispose();scene.remove(rec.group);rec.ownedGeometry.forEach(g=>g.dispose());cache.delete(id);
 }
 function blob(id,cache,key,scale,avatar,angel=false,costume=null,boss=null){
  const model=angel&&pack.angel?.models.has(key)?pack.angel:pack;
  const signature=key+':'+(avatar??'')+':'+(model===pack?'base':'angel')+':'+(costume?.color??'')+':'+(boss??'');
  let rec=cache.get(id);
  if(rec?.key===signature)return rec;
  if(rec)dropActor(cache,id);
  const {object,clips}=duplicate(model,key);const group=new T.Group(),body=new T.Group();group.scale.setScalar(scale);body.add(object);group.add(body);scene.add(group);
  const shadow=new T.Mesh(new T.CircleGeometry(.51,21),shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.y=.29;group.add(shadow);
  const ownedGeometry=[shadow.geometry];
  if(avatar>=4){
   const palette=[0x6ccce7,0xf197ff,0xd99637,0xfdf2a0,0xfeb1d1,0x66d4ad,0xe6bdff,0xdcd56d,0xa3d8ff,0xc2a367],color=costume?.color??palette[avatar-4];
   object.scale.set(...angelCastBodyScale(avatar));
   if(!angel){
    const helm=new T.Mesh(avatar%3===0?new T.ConeGeometry(.32,.44,6):avatar%3===1?new T.CylinderGeometry(.19,.31,.28,10):new T.IcosahedronGeometry(.22,0),flat(color));
    helm.position.set(avatar%2===0?-.23:.25,avatar%4===0?2.56:2.09,.025);helm.rotation.z=avatar%2===0?.31:-.30;body.add(helm);
    const cape=new T.Mesh(new T.SphereGeometry(.34,14,8),flat(color));cape.position.set(.10,.95,-.25);cape.scale.set(.9,.95,.27);body.add(cape);ownedGeometry.push(helm.geometry,cape.geometry);
   }
  }
  const costumeType=['char-courier','char-fox','char-pilot','char-garden'].indexOf(key);
  const disposeCostume=costume?applyAngelSeatCostume(T,object,{avatar:costumeType,color:costume.color,seatIndex:costume.index}):null;
  const look=angel&&model!==pack?applyAngelCharacterLook(T,object,key,quality,id==='lord'?null:avatar):null;
  const alias=angel&&model!==pack&&id!=='lord'&&ANGEL_COSTUME_CAST.some(p=>p.avatar===avatar&&p.id===key)?applyAngelAliasCostume(T,object,avatar,{quality}):null;
  const lordLook=angel&&model!==pack&&id==='lord'&&boss?applyAngelLordCostume(T,object,{boss,color:costume?.color}):null;
  const transaction=angel&&model!==pack&&id!=='lord'?bindAngelTransaction(T,object,key):null;
  const throwDice=lordLook?bindLordToss(T,object,boss):angel&&model!==pack&&id!=='lord'?bindAngelDiceThrow(T,object,key):null;
  const parasol=angel&&model!==pack?bindAngelParasolGrip(T,object,key,{quality}):null;
  const victoryFinish=angel&&model!==pack&&id!=='lord'?bindAngelVictoryFinish(object,key):null;
  const lordPerformance=lordLook?bindAngelLordPerformance(object,boss):null;
  const portraitRole=angel&&(model!==pack||key.startsWith('spirit-'))?key:null;
  const portrait=portraitRole?applyAngelPortraitLight(T,object,{role:portraitRole,quality}):null;
  const spiritResponse=angel&&model!==pack?bindAngelSpiritGesture(T,object,key):null;
  let headFocus=null;
  if(angel&&model!==pack)object.traverse(o=>{if(!headFocus&&/^pivot[_ ]head(?:[._]?\d{3})?$/.test(o.userData?.name??o.name))headFocus=o;});
  const stand=angel&&model!==pack&&id!=='lord'?bindCourierStand(object,avatar):null;
  rec={object,group,body,shadow,stand,parasol,brush:angel&&model!==pack&&id!=='lord'&&key==='char-fox'?bindAngelBrush(T,object,avatar,{quality}):null,transaction,throwDice,palmMeshes:throwDice&&!lordLook?findAngelCardHands(object):[],ownedGeometry,disposeCostume,lordLook,lordPerformance,victoryFinish,look,alias,cardActing:alias?bindAngelAliasCardActing(object,avatar):null,avatar,portrait,portraitRole,spiritResponse,headFocus,prevImpactFloor:null,expressive:angel&&model!==pack?buildExpressiveRig(T,object):null,contacts:angel&&model!==pack?bindAngelPerformance(T,object,key):null,rider:angel?bindAngelRider(T,object,key):null,grips:angel&&model!==pack?bindAngelRiderGrip(T,object,key):null,vehicleFeet:angel&&model!==pack?bindAngelVehicleFootContact(T,object,key):null,wheels:null,key:signature,mixer:new T.AnimationMixer(object),clips,active:null};
  cache.set(id,rec);return rec;
 }
 function animate(rec,name,cueId=''){
  if(rec.active===name&&rec.cueId===cueId)return;
  const prev=rec.clips.find(x=>x.name===rec.active),clip=rec.clips.find(x=>x.name===name);
  if(prev&&rec.active!==name)rec.mixer.existingAction(prev)?.fadeOut(.12);
  if(clip){
   const a=rec.mixer.clipAction(clip),oneshot=['Cast','Flinch','Celebrate','Bless'].includes(name);
   a.reset().setLoop(oneshot?T.LoopOnce:T.LoopRepeat,oneshot?1:Infinity);
   a.clampWhenFinished=oneshot;a.fadeIn(.09).play();
  }
  rec.active=name;rec.cueId=cueId;
 }
 function draw(ms){
  frameHandle=0;
  if(!shown||!all||!host)return;
  try{
   if(document.hidden)return;
   const {g,map,offset,pitch,keys}=all;
   const reduced=reducedMotion(),angel=g.mapId==='angel',quayBoard=sideBoardEnabled(g.mapId)&&!angel,coastal=angel||quayBoard,raw=Date.now()+offset;
   // Backpressure is local to the first few seconds of full 3D. A withheld
   // submission has no effects, frame-audit credit or movement markers.
   if(!startup.ready(performance.now(),angel&&!reduced,!g.motion&&!g.pending&&!g.result)){
    queue();return;
   }
   const now=options.sampleTime?.(raw,g.motion)??raw,shownFX=cues(g,now),effect=shownFX.at(-1);
   const motion=!!g.motion||(!reduced&&!!g.result&&!!effect);
   const pendingEncounter=angel?showFX.encounter(shownFX,g,now):null;
   const encounter=options.onEncounter?options.onEncounter(pendingEncounter,reduced):pendingEncounter;
   const stageFX=shownFX.filter(x=>!(pendingEncounter&&!encounter&&x.spirit&&x.id===pendingEncounter.id)&&
    !(angel&&x.key==='trap'&&(['barrier-set','barrier-stop'].includes(x.variant)||g.motion?.card==='trap')));


   const frameGap=lastTime?ms-lastTime:0;
   if(quality==='auto'&&adaptive.sample(frameGap,!!lastTime&&!reduced,!motion&&geometryDirty===false))geometryDirty=true;
   const dpr=window.devicePixelRatio||1;
   if(deviceRatio!==dpr){deviceRatio=dpr;geometryDirty=true;adaptive.reset();}
   const resizeNeeded=geometryDirty||w!==renderer._w||h!==renderer._h;
   if(w&&h&&resizeNeeded){
    const ratio=renderRatio(quality,dpr,adaptive.scale,w,h);
    if(lastRatio!==ratio||w!==renderer._w||h!==renderer._h){
     lastRatio=ratio;renderer._w=w;renderer._h=h;renderer.setDrawingBufferSize(w,h,ratio);
     setData('renderRatio',ratio.toFixed(3));setData('graphics',quality);
    }
   }
   const phase=cueTime(g.motion,now),livePitch=rake.sample(pitch,ms,reduced||!coastal);
   // Prime the first roll before expensive terrain draws hit the GPU queue.
   // This happens once per renderer, never in an action handler.
   if(angel)showFX.primeRoll(renderer,c);
   if(drawn.terrain!==keys.terrain)registerAppearance(g,map);
   if(drawn.estate!==keys.estate)regenerateEstates(g,map);
   if(drawn.props!==keys.props)regenerateProps(g,map);
   if(drawn.roads!==keys.roads)regenerateRoads(g,map);
   if(g.mapId==='mechanic'){
    const angle=gearDetent(g,phase,{reduced:reduced||quality==='speed'});
    landscape('mechanic',map).userData.gearDetent(angle);
    setData('gearDetent',angle.toFixed(4));
   }else if(renderer.domElement.dataset.gearDetent)delete renderer.domElement.dataset.gearDetent;
   if(g.mapId==='desert'){
    const storm=landscape('desert',map).userData.storm(g.storm,ms,reduced||quality==='speed');
    setData('duneStorm',storm?JSON.stringify(storm):'');
   }else if(renderer.domElement.dataset.duneStorm)delete renderer.domElement.dataset.duneStorm;


   drawn=keys;geometryDirty=false;
   const barriers=sampleAngelBarrierSet(g,now,{reduced,quality});
   barrierStage.update(barriers,id=>{
    const t=map.tiles[id];if(!t)return null;
    const [x,z]=coord(t);
    // Stay in front of the lot, not over its seat-color ribbon or on the walking center.
    const built=(g.properties[id]?.level??0)>0;
    const altitude=g.properties[id]?(built?.121:.149):.30;
    return [x+.045,ground(t)+altitude,z+(angelSidePlots(map)?.sites?-.14:built?.75:.65),-.10];
   });
   setData('barrierBeat',barriers.length?JSON.stringify(barriers.map(x=>[x.tile,x.stage,+x.pose.toFixed(3),x.step??null,x.at??null])):'');
   const shellRows=sampleAngelTrapShells(g,now,{reduced,quality});
   trapShells.update(shellRows,id=>{
    const tile=map.tiles[id];if(!tile)return null;
    const [x,z]=coord(tile),level=g.properties[id]?.level??0;
    // Inland shoulder: keep the toy out from under the arriving pawn and
    // off the water side of the parcel. Lower placement leaves the rank
    // and seat UI above it rather than centering the toy on either mark.
    const inward=x>=0?-1:1;
    if(angelSidePlots(map))return [x+inward*.08,angelWalkPad(tile).y,z-.14,inward*.14];
    return [x+inward*.69,ground(tile)+(g.properties[id]?(level?.145:.169):.30),z+(level?.94:.80),inward*.14];
   });
   setData('trapShells',shellRows.length?JSON.stringify(shellRows.map(s=>[s.tile,s.stage,+s.open.toFixed(3),s.at])):'');
   if(cardCounterLayout.map!==map){
    cardCounterLayout={map,shops:angel?map.tiles.filter(t=>t.type==='shop').map(t=>{
     const [x,z]=coord(t),side=angelSidePlots(map)?.sites.get(t.id);
     if(side)return {tile:t.id,position:[side.x,side.y,side.z],yaw:.04,scale:side.scale};
     // Tuck the display inside the bend so a pawn on the shop tile
     // does not stand in the open shutter or cover the tray.
     return {tile:t.id,position:[x+(t.inner?.36:.61),ground(t)+.234,z-.21],yaw:.12};
    }):[]};
   }
   if(tideLayout.map!==map)tideLayout={map,anchors:angel?tideWingAnchors(map,coord,ground):[]};
   const tide=angelTideWingState(g,now,{reduced,quality});
   tideWings.update(tideLayout.anchors,tide);
   setData('tideWings',tide&&tideLayout.anchors.length?JSON.stringify({...tide,value:+tide.value.toFixed(3),sites:tideLayout.anchors.map(x=>[x.id,x.branch])}):'');
      const shopSignal=angel?angelCardCounterSignal(g,map,now,{reduced,quality}):null;
   cardCounters.update(cardCounterLayout.shops,shopSignal,now,{snap:reduced||quality==='speed'});
   setData('cardCounter',shopSignal?JSON.stringify({...shopSignal,open:+shopSignal.open.toFixed(3),light:+shopSignal.light.toFixed(3)}):'');
   setData('cardCounterSites',cardCounterLayout.shops.map(s=>s.tile).join(','));

   const transaction=angelTransaction(g,effect,{reduced,quality});
   const raiseModel=transaction?.type==='raise'?estateShadeModels.find(r=>r.tile===transaction.tile):null;
   const raise=transaction?.type==='raise'?transaction:null;
   const redevelop=coastal?angelSideRedevelopment(g,effect,{reduced,quality}):null;
   const site=redevelop&&sideBoardLayout(g.mapId,map)?.sites.get(redevelop.tile);
   if(!redevelop||!site||!redevelop.old)retireEstate();
   else if(previousEstate?.serial!==redevelop.id){
    retireEstate();
    const p=estateShadeModels.find(r=>r.tile===redevelop.tile);
    if(p){const mesh=estateStage.build([{...p,building:redevelop.from,structureOnly:true}]);scene.add(mesh);previousEstate={mesh,serial:redevelop.id};}
   }
   if(redevelop&&site){
    previousEstate?.mesh.userData.setConstruction(redevelop.tile,redevelop.old,redevelop.roof);
    siteScraps.draw(site,redevelop.scrap);
    estateLayer?.userData.setConstruction?.(redevelop.tile,redevelop.next);
    estateShadeLayer?.userData.constructionShade?.(redevelop.next<.995?redevelop.tile:null);
   }else{
    siteScraps.draw(null);
    estateLayer?.userData.setConstruction?.(raise?.tile??null,raise?.height);
    estateShadeLayer?.userData.constructionShade?.(raise?.height<.995?raise.tile:null);
   }
   setData('sideConstruction',redevelop&&site?JSON.stringify({...redevelop,world:[site.x,site.y,site.z],oldMesh:!!previousEstate}):raise?JSON.stringify({...raise,world:raiseModel?[raiseModel.x,raiseModel.y,raiseModel.z]:null}):'');
   let transactionReceipt='',throwPalm=null,throwStage='',cardActor=null,giftHand=null,rentPurseProof='',rentWithdrawalProof='';
   rentPurse.clear();const liveRent=angel?angelCashReceipt(g,effect,map):null;
   const realCardCue=angel?angelCardCue(g,effect):null;
   const cardCue=cardClock.read({game:g,cue:realCardCue,now,frameGap,enabled:angel&&!reduced&&quality!=='speed'});
   if(pitchSeen!==livePitch){
    pitchSeen=livePitch;
    const f=framing(livePitch),r=Math.hypot(Y,Z);c.position.set(0,r*f.sin,r*f.cos);c.lookAt(0,0,0);
    c.top=(370+f.down)*D;c.bottom=(-370+f.down)*D;c.updateProjectionMatrix();
    c.updateMatrixWorld(); // Update inverse before same-frame rings and SVG are traced.
    setData('cameraPitch',Number(livePitch.toFixed(2)));if(coastal)options.onPitch?.(livePitch);
   }
   const baseFocus=angel?sampleAngelFocus(g,map,now,livePitch,reduced):null;
   const ending=angel?landingLayout(g,map,now,livePitch,w,h,baseFocus,reduced,encounter?.key??effect?.key):null;
   const transportFocus=ending?.focus??baseFocus;
   // Keep the active lot and the pawn together. This is a modest 3D-only
   // crop after the transaction is already accepted, never a choice camera.
   const landingFocus=transaction&&transportFocus&&transportFocus.x>=18&&transportFocus.x<=82&&transportFocus.y>=17&&transportFocus.y<=83
    ?{...transportFocus,zoom:transportFocus.zoom+transaction.lens}:transportFocus;
   const layout=angel?impactLayout({g,map,now,shownFX,base:landingFocus,w,h,reduced}):null;
   const candidate=layout&&sampleAngelImpactReadability(layout);
   const focus=candidate?.focus??landingFocus;
   setNativeFocus(c,focus,w,h);
   if(angel){setData('opticalZoom',focus.zoom.toFixed(4));options.onFocus?.(focus,now);}
   const readout=candidate&&sampleAngelImpactReadability({...layout,protectedRects:protectedOverlayRects()});
   if(readout){
    impactLayer.show(host,{...readout,viewport:layout.viewport});
    setData('readableImpact',JSON.stringify({kind:readout.kind,phase:+readout.phase.toFixed(3),zoom:+focus.zoom.toFixed(3),strips:readout.strips.length,face:readout.face}));
   }else{impactLayer.clear();setData('readableImpact','');}
   if(!angel&&renderer.domElement.dataset.opticalZoom)delete renderer.domElement.dataset.opticalZoom;
   if(angel){
    const land=envs.get('angel:'+map.tiles.length);
    land?.userData.update(ms/1000,reduced,quality);
    if(!renderer.domElement.dataset.harborHullCount)setData('harborHullCount',land?.userData.harborCraft().length??0);
    setData('harborMotion',land?.userData.harborStatus??'');
    const mills=layer?.userData.windmills??[],paused=reduced||quality==='speed'||(navigator.deviceMemory??8)<4;
    const angle=windClock.tick(ms,paused);
    for(const rotor of mills)rotor.spin.rotation.z=angle;
    setData('windmillMotion',mills.length?JSON.stringify(mills.map(r=>({blades:r.blades,parts:r.parts,angle:+angle.toFixed(4),paused}))):'');

    if(drawnCoast!==land){
     drawnCoast=land;
     setData('coastLandmarks',JSON.stringify(land?.userData.coastLandmarks?.map(({id,profile,parts})=>({id,profile,parts}))??[]));
    }

   }
   if(!angel)setData('windmillMotion','');
   setData('landingFocus',ending?.receipt&&!candidate?JSON.stringify(ending.receipt):'');
   const meeting=encounter&&map.tiles[encounter.tile],meetingXZ=meeting&&coord(meeting);
   const meetingSide=meetingXZ&&fxProbe.set(meetingXZ[0],ground(meeting),meetingXZ[1]).project(c).x>.02?-1:1;
   const dt=Math.min(.11,Math.max(0,frameGap/1000));lastTime=ms;
   for(const marker of seatMarkers.values())marker.object.visible=false;
   const present=new Set(g.players.map(p=>p.id));
   for(const id of pawns.keys())if(!present.has(id))dropActor(pawns,id);
   if(!shownFX.some(x=>x.key==='trap-hit'||x.key==='launch'&&x.variant==='hit')){setData('impactActor','');setData('impactProgress','');}
   shadowDraw.length=0;routeClock.set(null);setData('timerSteps','');
   // Only the actual settled occupants of a shared tile can produce a badge
   // strip. Travel has an authoritative target before the visible piece arrives.
   const travelling=g.motion?.kind==='walk'&&now<g.motion.end?g.motion.actor:null;
   const candidates=angel&&!g.result&&g.pending?.kind!=='route'&&!readout&&
     !stageFX.some(x=>x.spirit||['purchase','fortune','fog','sprout','launch','trap-hit','block'].includes(x.key))?
     g.players.filter(p=>!p.bankrupt&&p.id!==travelling):[];
   const piles=new Set(),visited=new Set();
   for(const p of candidates){
    if(visited.has(p.position))piles.add(p.position);
    else visited.add(p.position);
   }
   const visitor=angel?options.inspectVisitor?.():null;let pin=null;
   const nextCrowdKey=piles.size?candidates.map(p=>p.id+':'+p.position+':'+p.avatar).join('|')+':'+w+':'+h+':'+g.actor:'';
   const crowdPawns=nextCrowdKey&&(nextCrowdKey!==crowdKey||ms>=crowdNext)?[]:null;
   if(!nextCrowdKey)clearCrowd();
   let i=0;const vehicles=[],victoryPoses=[],formations=[];let submittedPhase=null,activeBrush='',cardActingProof='',parasolGrip='',boardingPhase='',boardingStep='',parkingPhase='',parkingRatio='',gripReceipt='',footReceipt='',weightReceipt='',encounterReceipt='',lordLookReceipt='',lordPerformanceReceipt='';
   for(const p of g.players){
    const pos=presentation(g,p.id,p,map,now,reduced);if(!pos)continue;
    const seat=seatLook(i,p.id==='lord');
    const r=blob(p.id,pawns,pawnKeys[p.avatar]??pawnKeys[0],.96,p.avatar,angel,angel?{color:seat.color,index:i}:null,angel&&g.mode==='challenge'&&p.id==='lord'?p.boss:null);
    let runEdge=null;
    let roomScale=angel?1.03:map.palette?.79:.90;
    r.stand?.restore();r.parasol?.restore();r.transaction?.restore();r.throwDice?.restore();r.victoryFinish?.restore();r.cardActing?.restore();r.contacts?.restore();r.spiritResponse?.restore();r.rider?.restore();r.grips?.restore();r.vehicleFeet?.restore();
    const equipped=angel&&p.vehicle===2?'bike':angel&&p.vehicle>=3?'car':'';
    if((r.wheels?.kind??'')!==equipped){
     if(r.wheels){r.group.add(r.body);r.wheels.model.dispose();r.wheels=null;}
     if(equipped){
      const model=createAngelVehicle(T,{kind:equipped,color:seat.color}),coachMeshes=[];
      model.setControlFit?.(pawnKeys[p.avatar]??pawnKeys[0]);
      model.object.traverse(n=>{if(n.isMesh)coachMeshes.push(n);});
      r.wheels={kind:equipped,model,coachMeshes,motion:null,oldDistance:0,miles:0,startYaw:null,sawWalk:false,observedEnd:null,departureCheck:null,departSerial:null,parked:false,acquiredRound:null};
      r.group.add(model.object);model.riderMount.add(r.body);
     }
    }
    const ride=r.wheels,boarding=ride?sampleAngelBoardingBeat({player:p,motion:g.motion,now,reduced}):null;
    if(ride&&!p.bankrupt)vehicles.push({seat:p.id,kind:ride.kind,color:ride.model.object.userData.ownerColor,wheels:ride.model.object.userData.wheelCount});
    const acts=g.motion?.actor===p.id,walking=acts&&g.motion?.kind==='walk';
    let throwPose=null;
    if(r.throwDice&&acts&&!p.bankrupt&&g.motion.kind==='dice'){
     const tossOptions={reduced,quality,riding:!!ride,side:pos.x<0?1:-1};
     throwPose=r.lordLook?sampleLordToss(g,p,effect,tossOptions):sampleAngelDiceThrow(g,effect,pawnKeys[p.avatar],tossOptions);
    }
    const deal=r.transaction&&transaction?.actor===p.id?sampleAngelTransactionPose(transaction,pawnKeys[p.avatar],{riding:!!ride}):null;
    const strike=acts&&r.lordPerformance&&!p.bankrupt&&!reduced&&quality!=='speed'?angelLordStrike({boss:p.boss,actor:p.id,motion:g.motion}):null;
    const strikeTarget=strike&&g.players.find(q=>q.id===strike.target);
    const strikeTile=map.tiles[strikeTarget?.position];
    const lordPose=strikeTile&&sampleAngelLordPerformance({boss:p.boss,actor:p.id,motion:g.motion,phase,reduced});
    if(r.lordLook&&!p.bankrupt){
     r.lordLook.update({phase,active:acts,reduced:reduced||quality==='speed'});
     lordLookReceipt=JSON.stringify({id:r.lordLook.id,motif:r.lordLook.motif.badge,batches:r.lordLook.drawBatches,color:seat.color});
    }
    if(ride&&boarding.active)ride.acquiredRound=g.round;
    if(ride&&walking){
     if(ride.departureCheck!==g.motion.serial){
      ride.departureCheck=g.motion.serial;
      ride.departSerial=ride.parked&&now-g.motion.start<170?g.motion.serial:null;
      ride.acquiredRound=null;
     }
     ride.observedEnd=g.motion.end;ride.sawWalk=true;
    }
    const park=ride?sampleAngelPark({p,game:g,map,visual:{...ride,currentAcquire:ride.acquiredRound===g.round},now,reduced}):null;
    if(ride)ride.parked=park.phase==='parked'||(!walking&&park.ground>.85);
    const localCue=angel?shownFX.findLast(x=>angelImpact(x,p.id,g.motion))??shownFX.findLast(x=>(x.target??x.actor)===p.id):effect;
    const impact=angel?angelImpact(localCue,p.id,g.motion):null;
    const legacyHit=!angel&&effect?.target===p.id&&(effect?.key==='trap-hit'||effect?.key==='launch'&&effect.variant!=='blocked'&&effect.phase>.62);
    const hit=!!impact||legacyHit,hitPhase=impact?.progress??effect?.phase??0;
    const withdrawal=r.victoryFinish&&angelRentWithdrawal(g,p,pawnKeys[p.avatar],now,{reduced,quality});
    const rentPose=r.victoryFinish&&liveRent?.from?.id===p.id&&!hit?
     angelRentPursePose(liveRent,p.id,pawnKeys[p.avatar],phase,{reduced,quality,riding:!!ride,bankrupt:p.bankrupt,result:!!g.result}):null;
    const aliasCardActing=r.cardActing&&realCardCue?.actor===p.id?
     sampleAngelAliasCardActing(p.avatar,realCardCue.phase,{reduced,quality,riding:!!ride,interrupted:hit||p.bankrupt}):null;
    const trace=(r.contacts||ride||(angel&&r.expressive))&&walking&&!reduced?walkTrack(g.motion,map,pos):null;
    const isWinner=g.result?.winners.includes(p.id);
    const personalFinish=!!r.victoryFinish&&isWinner;
    const victoryPose=personalFinish?sampleAngelVictoryFinish({result:g.result,player:p,role:pawnKeys[p.avatar],now,reduced,quality,riding:!!ride}):null;
    const choreography=hit&&!walking?'hit':throwPose?'palm-toss':deal?'transaction':isWinner?(personalFinish?'finish':'victory'):acts?(g.motion?.kind==='effect'?'cast':effect?.key==='purchase'?'purchase':g.motion?.kind):null;
    const pose=angel?angelPose(choreography,pos,p.avatar,choreography==='victory'?effect?.phase??1:hit&&!walking?hitPhase:phase,reduced):null;
    if(angel&&walking&&hit&&!reduced){
     // Keep authoritative walk footfall and clip; the small additive recoil
     // exposes the hit without replacing a gait preset on the path.
     const recoil=angelPose('hit',pos,p.avatar,hitPhase);
     pose.roll+=recoil.roll*.68;pose.pitch+=recoil.pitch*.58;
    }
    const squash=pose?.squash??pos.squash??0;
    const column=i%4;let dx=[-.42,.42,-.42,.42][column],dz=[.17,.17,-.38,-.38][column],lift=.28,floorY=pos.y+.28,turnOnPlot=0,crowdRest=false;
    if(angel){
     const at=tile=>readableParcelStand(g.properties[tile],g.players,tile,p.id,{reduced:reduced||quality==='speed'});
     const steps=pos.step&&g.motion?.kind==='walk'&&g.motion.actor===p.id?g.motion.path:null;
     if(steps&&r.formationWalk?.serial!==g.motion.serial){
      const depart=g.motion.from===r.standOnPlot?.tile&&r.standOnPlot.row?r.standOnPlot:null;
      r.formationWalk={serial:g.motion.serial,depart};
     }
     const start=steps?(pos.step===1?(r.formationWalk.depart??at(g.motion.from)):at(steps[pos.step-2])):null;
     const finish=at(steps?steps[pos.step-1]:p.position),end=steps?finish:blendAngelEstateStand(r.standOnPlot,finish,p.position,dt);
     if(!steps){r.standOnPlot=end;r.formationWalk=null;}
     else if(pos.step===steps.length){r.standOnPlot={...finish,tile:steps[pos.step-1]};}
     if(!steps&&end.row&&!p.bankrupt){crowdRest=!g.motion;turnOnPlot=end.yaw;formations.push([i+1,p.position,end.row,+end.x.toFixed(3),+end.z.toFixed(3)]);}
     if(steps&&p.avatar===0&&p.id!=='lord'&&!ride&&trace&&r.contacts&&quality!=='speed'){
      runEdge=courierEdge(g.motion,map,pos,coord,start,end);
     }
     const t=pos.q??1;
     dx=start?start.x+(end.x-start.x)*t:end.x;dz=start?start.z+(end.z-start.z)*t:end.z;lift=start?start.rise+(end.rise-start.rise)*t:end.rise;
     floorY=pos.y+lift;
     roomScale*=start?start.crowdScale+(end.crowdScale-start.crowdScale)*t:end.crowdScale;
     const rig=['char-courier','char-fox','char-pilot','char-garden'].indexOf(pawnKeys[p.avatar]??pawnKeys[0]);
     lift-=neutralFoot(rig,r.object.scale.y)*roomScale*(withdrawal?.scale??1);
    }
    if(quayBoard){
     const pile=g.players.filter(q=>!q.bankrupt&&q.position===p.position);
     const local=pile.findIndex(q=>q.id===p.id);
     if(walking){dx=0;dz=.105;}
     else{dx=(Math.max(0,local)-(pile.length-1)*.5)*.246;dz=.135;}
     lift=.28;floorY=pos.y+lift;
    }
    const clock=angel&&p.id===g.actor?angelTimerHint(g,p.id):null;
    if(clock){
     routeClock.set(clock,ms,reduced);
     const direction=pos.x>.80?-1:1;
     routeClock.object.position.set(pos.x+dx+direction*.91,floorY+1.86*roomScale,pos.z+dz-.20);
     routeClock.object.quaternion.copy(c.quaternion);setData('timerSteps',clock.steps);
    }
    const moveGesture=r.spiritResponse?sampleAngelSpiritGesture({id:p.id,role:pawnKeys[p.avatar]??pawnKeys[0],cue:encounter,side:meetingSide,reduced,riding:!!ride}):null;
    const weight=trace&&!ride?sampleAngelWeightTransfer(pawnKeys[p.avatar]??pawnKeys[0],pos,trace):null;
    const sweep=r.brush&&walking?brushMotion(p.avatar,pos,trace,{riding:!!ride,reduced}):null;
    if(sweep)activeBrush=[r.brush.name,pos.step,+sweep.flick.toFixed(3),+sweep.fan.toFixed(3)].join(':');
    let stance=addBrushMotion(!ride&&r.contacts&&(trace||moveGesture||crowdRest)?addAngelWeightTransfer(sampleAngelPerformance(r.contacts.kind,crowdRest?{...pos,anim:'Idle',phase:'idle'}:pos,{distance:trace?.distance,turn:trace?.turn,scale:roomScale}),weight):null,sweep);
    if(runEdge)stance=courierBound(stance,pos,runEdge,[pos.x+dx,floorY,pos.z+dz],{avatar:p.avatar,reduced,quality});
    if(g.actor===p.id&&weight?.phase)weightReceipt=JSON.stringify({role:(pawnKeys[p.avatar]??pawnKeys[0]).slice(5),phase:weight.phase,load:+weight.load.toFixed(3),lean:+weight.roll.toFixed(3),pitch:+weight.pitch.toFixed(3),step:pos.step??0});
    const departure=r.stand&&acts&&!ride&&!stance?courierDeparture(g,map,p,now,{reduced,quality,view:.24+turnOnPlot}):null;
    const hop=ride?0:departure?.lift??stance?.rootLift??pos.hop??0;
    if(g.actor===p.id)setData('courierStep',!r.stand||ride?'':departure?.stage??(walking&&!reduced?'run':'stand'));
    r.prevImpactFloor??={};r.prevImpactFloor.x=pos.x;r.prevImpactFloor.y=pos.y;r.prevImpactFloor.z=pos.z;r.group.visible=!p.bankrupt||!!withdrawal;r.group.scale.setScalar(roomScale*(withdrawal?.scale??1));r.group.position.set(pos.x+dx,pos.y+lift,pos.z+dz);
    if(angel&&g.actor===p.id&&!p.bankrupt&&!g.result){
     let marker=seatMarkers.get(seat.color);
     if(!marker){marker=makeAngelReadableMarker(T,{color:seat.color,seatIndex:i,pixels:40});scene.add(marker.object);seatMarkers.set(seat.color,marker);}
     marker.object.visible=true;
     // Inboard numbered marker leaves the visible road tires/color medallion clear.
     const sidestep=ride?(pos.x>0?-.77:.77)*roomScale:0;
     marker.object.position.set(pos.x+dx+sidestep,pos.y+Math.max(.154,lift+.045),pos.z+dz);
     marker.setPixels(h/(c.top-c.bottom)*(focus?.zoom??1));marker.setPulse(reduced?0:.50+.36*Math.sin(ms/237));
    }
    if(departure)r.group.rotation.y=departure.yaw;
    else if(pos.rot!==null)r.group.rotation.y=pos.rot;
    else if(reduced)r.group.rotation.y=ride?.68:0;
    else if(ride&&!g.motion&&p.visualFrom==null){
     // Show the two distinct wheelbases at a three-quarter parking angle.
     // It is purely local and is overridden by the authoritative route tangent.
     const view=.68;r.group.rotation.y+=Math.atan2(Math.sin(view-r.group.rotation.y),Math.cos(view-r.group.rotation.y))*Math.min(1,dt*11);
    }else if(angel&&['dice','cast','purchase','transaction','palm-toss','victory','finish'].includes(choreography)){
     const view=ride?.61:.24+turnOnPlot;r.group.rotation.y+=Math.atan2(Math.sin(view-r.group.rotation.y),Math.cos(view-r.group.rotation.y))*Math.min(1,dt*12);
    }
    if(ride){
     const {model,kind}=ride,fit=riderFit(pawnKeys[p.avatar],kind),side=pos.x>0?-1:1;
     const vehicleScale=.88*(boarding.active?Math.max(.14,boarding.coachScale):1);
     const seatPivot=model.riderMount.userData.rider[fit.mount];
     model.riderMount.position.set(...seatPivot);
     model.object.scale.setScalar(vehicleScale);
     const parkX=side*park.coachSide,py=(floorY-pos.y-lift)/roomScale,angle=r.group.rotation.y;
     model.object.position.set(side*boarding.coachX+parkX*Math.cos(angle),py,boarding.coachZ+parkX*Math.sin(angle));
     for(const part of ride.coachMeshes)part.visible=boarding.showCoach;
     if(trace){
      if(ride.motion!==g.motion.serial){ride.motion=g.motion.serial;ride.miles+=ride.oldDistance;ride.oldDistance=0;ride.startYaw=pos.rot;}
      ride.oldDistance=trace.distance;
     }else if(ride.motion!==null){ride.miles+=ride.oldDistance;ride.oldDistance=0;ride.motion=null;}
     const vpose=sampleAngelVehicle(kind,pos,{distance:ride.miles+ride.oldDistance,turn:trace?.turn,
      yawTravel:trace&&ride.startYaw!==null?pos.rot-ride.startYaw:0,
      radiusScale:vehicleScale*roomScale,reduced});
     // A turn does not pull the actual rig away from the map's vehicle path.
     model.update(composeAngelBoardingVehicle(boarding,{...vpose,brake:Math.max(vpose.brake,park.ground*.73)}));
     const seated=riderSeatOrigin(fit);
     if(boarding.active){
      // Convert the stationary on-ground origin to the moving/scaling coach's
      // seat space so the actor cannot slide around with the incoming prop.
      boardingOrigin.set(0,0,0);r.group.localToWorld(boardingOrigin);model.riderMount.worldToLocal(boardingOrigin);
      const b=composeAngelBoardingRider(boarding,{standing:boardingOrigin.toArray(),seated,
        standScale:1/vehicleScale,seatScale:fit.scale,side});
      r.body.position.set(...b.position);r.body.rotation.set(b.pitch+fit.lean*b.seatedWeight,0,b.roll);r.body.scale.setScalar(b.scale);
      if(g.actor===p.id){boardingPhase=boarding.phase;boardingStep=boarding.q.toFixed(3);}
     }else if(park.ground>.001){
      boardingOrigin.set(r.group.position.x+side*.45*roomScale,floorY+park.arc*roomScale,r.group.position.z);
      model.riderMount.worldToLocal(boardingOrigin);
      const [x,y,z]=seated,t=park.ground;
      r.body.position.set(x+(boardingOrigin.x-x)*t,y+(boardingOrigin.y-y)*t,z+(boardingOrigin.z-z)*t);
      r.body.rotation.set(fit.lean*(1-t)+park.incline,0,park.incline*.42*side);
      r.body.scale.setScalar(fit.scale+(1/vehicleScale-fit.scale)*t);
     }else{
      r.body.position.set(...seated);r.body.rotation.set(fit.lean+(pose?.pitch??0)*.26,0,0);r.body.scale.setScalar(fit.scale);
     }
     if(g.actor===p.id){parkingPhase=park.phase;parkingRatio=park.progress.toFixed(3);}
     if(acts)setData('activeWheelsRadians',vpose.roll.toFixed(4));
    }else{
     r.body.position.set(0,hop+(pose?.raise??0),0);r.body.rotation.set(pose?.pitch??0,0,departure?.lean??pose?.roll??pos.lean??0);
     const bodySquash=stance?.bound?0:stance?squash*.38:squash;
     r.body.scale.set(1+bodySquash*.42,1-bodySquash,1+bodySquash*.42);
    }
    r.shadow.visible=!angel;
    r.shadow.position.y=-.235;r.shadow.scale.setScalar(1-(hop??0)*.22);
    if(g.motion?.actor===p.id&&g.motion.kind==='walk')setData('gait',reduced?'static':pos.move??'idle');
    if(g.motion?.actor===p.id&&g.motion.kind==='walk'){
     submittedPhase=pos.phase;setData('step',pos.step??g.motion.path.length);setData('posePhase',reduced?'static':pos.phase??'travel');
    }else if(p.id===g.actor&&!g.motion)setData('posePhase',reduced?'static':'idle');
    if(!reduced){
     let a=ride&&walking||personalFinish||withdrawal?'Idle':pos.anim;
     if(g.motion?.kind==='dice'&&g.motion.actor===p.id)a=throwPose?'Idle':'Cast';
     if(g.motion?.kind==='build'&&g.motion.actor===p.id)a=deal?'Idle':angel&&effect?.key==='purchase'?'Celebrate':'Cast';
     if(g.motion?.kind==='effect'&&g.motion.actor===p.id&&(lordPose||effect?.key!=='block'))a='Cast';
     if(hit&&!walking)a='Flinch';
     animate(r,a,a==='Flinch'?localCue?.id??'':a==='Cast'?g.motion?.serial??'':'');r.mixer.update(dt);
     if(a==='Step'&&typeof pos.q==='number'){
      // Foot contact stays at the server-timestamped corresponding portion of the current tile,
      // even when this display skipped a frame. Do not drag the pawn path or game clock.
      const clip=r.clips.find(x=>x.name==='Step'),action=clip&&r.mixer.existingAction(clip);
      if(action){action.time=onceClipTime(clip.duration,pos.stridePhase??pos.q);r.mixer.update(0);}
     } else if((a==='Cast'||a==='Celebrate'||a==='Flinch')&&(acts||hit||g.result)){
      const clip=r.clips.find(x=>x.name===a),action=clip&&r.mixer.existingAction(clip);
      if(action){action.time=onceClipTime(clip.duration,hit?hitPhase:g.result?effect?.phase??1:phase);r.mixer.update(0);}
     }
    }else if(r.active){r.mixer.stopAllAction();r.active=null;}
    r.brush?.apply(sweep,!!ride);
    r.lordPerformance?.update(lordPose||null);
    let strikeYaw=0;
    if(lordPose){
     const [tx,tz]=coord(strikeTile),da=Math.atan2(tx-(pos.x+dx),tz-(pos.z+dz))-r.group.rotation.y;
     const aim=Math.max(-1.07,Math.min(1.07,Math.atan2(Math.sin(da),Math.cos(da))));
     const gain=Math.sin(Math.PI*phase)**2;
     const strength=ride?.24:1;
     strikeYaw=aim*gain*strength;
     r.body.rotation.x+=lordPose.torsoPitch*strength;
     r.body.rotation.y+=strikeYaw+lordPose.torsoTurn*strength;
     r.body.rotation.z+=lordPose.torsoBank*strength;
     lordPerformanceReceipt=JSON.stringify({boss:p.boss,actor:p.id,target:strike.target,card:strike.key,variant:strike.variant,stage:lordPose.stage,
      contact:strike.contact,serial:strike.serial,phase:+phase.toFixed(3),yaw:+strikeYaw.toFixed(3),pitch:+lordPose.torsoPitch.toFixed(3),prop:+lordPose.propTilt.toFixed(3)});
    }
    if(moveGesture)r.spiritResponse.apply(moveGesture);
    let seatedGround=null;
    if(ride){
     const baseGrip=boarding.grip*park.grip,holdRight=acts&&g.motion?.kind==='dice'&&!reduced?1-.90*Math.sin(Math.PI*phase)**2:1;
     r.rider?.apply(ride.kind,boarding.active?'boarding':walking?'ride':'pause',{seat:boarding.seat*(1-park.ground),grip:r.grips?0:baseGrip});
     const {model}=ride;
     const hands={leftHand:model.getControlObject('leftHand'),rightHand:model.getControlObject('rightHand')};
     const handProof=r.grips?.apply(hands,baseGrip,{rightWeight:holdRight*baseGrip});
     const L=model.getControlObject('leftFoot'),R=model.getControlObject('rightFoot');
     const full=boarding.seat;
     let footProof;
     if(L&&R){
      if(park.ground>.001&&!boarding.active){
       parkingPlane.position.set(r.group.position.x,floorY,r.group.position.z);
       parkingPlane.rotation.set(0,0,0);parkingPlane.updateMatrixWorld(true);
       const side=pos.x>0?-1:1,feetOut=[];
       const actual=[L,R].map((link,k)=>{
        const name=k===0?'leftFoot':'rightFoot',pivot=link.getWorldPosition(new T.Vector3()),t=park.foot[k];
        const ground=new T.Vector3(r.group.position.x+(side*.45+(k===0?-.12:.12))*roomScale,floorY,r.group.position.z+.040*roomScale);
        feetOut.push({x:ground.x,y:ground.y,z:ground.z,planted:t>.999});
        return {name,position:pivot.lerp(ground,t).add(new T.Vector3(0,park.lift[k],0))};
       });
       footProof=r.vehicleFeet?.apply({frame:parkingPlane,targets:Object.fromEntries(actual.map(x=>[x.name,x.position])),weight:1});
       seatedGround=feetOut;
      }else footProof=r.vehicleFeet?.apply({frame:model.riderMount.parent,frames:{leftFoot:L,rightFoot:R},targets:{leftFoot:L,rightFoot:R},weight:full});
     }
     if(g.actor===p.id){
      gripReceipt=JSON.stringify((handProof??[]).map(x=>[x.name,x.weight,+x.error.toFixed(4),+x.reach.toFixed(3),+x.limit.toFixed(3)]));
      footReceipt=JSON.stringify((footProof??[]).map(x=>[x.name,x.weight,+x.heightError.toFixed(5)]));
     }
    }
    if(!ride&&!stance)r.stand?.place();
    let feet=null;
    if(stance){
     feet=r.contacts.apply(stance,{floorY,rootX:pos.x+dx,rootZ:pos.z+dz,pathYaw:trace?.yaw??r.group.rotation.y,bodyYaw:r.group.rotation.y,scale:roomScale});
     if(acts){setData('contactRig',r.contacts.kind);setData('plantedFeet',feet?.filter(x=>x.planted).length??0);}
    }else if(g.actor===p.id){setData('contactRig','');setData('plantedFeet','');}
    if(angel&&(!p.bankrupt||withdrawal?.scale>.42))contactLook({x:pos.x+dx,y:floorY,z:pos.z+dz,angle:r.group.rotation.y,lift:hop,scale:roomScale*(withdrawal?.scale??1),feet:seatedGround??feet,kind:ride||pawnKeys[p.avatar]==='char-pilot'?'pilot':'walker'},shadowDraw);
    if(r.expressive){
     const target=localCue?.target===p.id?g.players.find(x=>x.id===localCue.actor&&x.id!==p.id)?.position:localCue?.tile;
     const faceTile=map.tiles[target],spot=faceTile&&coord(faceTile),rx=spot?.[0]-pos.x,rz=spot?.[1]-pos.z;
     const turn=Number.isFinite(rx)&&Math.hypot(rx,rz)>.16?Math.atan2(rx,rz)-r.group.rotation.y:.42;
     let face=expressiveFace({id:p.id,avatar:p.avatar,motion:g.motion,pos,effect:localCue,bearing:Math.atan2(Math.sin(turn),Math.cos(turn)),phase,reduced});
     if(weight?.phase&&!stance&&pawnKeys[p.avatar]==='char-pilot'){face.nod+=weight.pitch;face.tilt+=weight.roll*.85;}

     if(moveGesture){
      const bearing=Math.atan2(Math.sin(meetingSide*Math.PI*.5-r.group.rotation.y),Math.cos(meetingSide*Math.PI*.5-r.group.rotation.y));
      face=angelSpiritPlayerFace(face,{id:p.id,avatar:['courier','fox','pilot','garden'].indexOf(moveGesture.role),effect:encounter,bearing,reduced});
      face.yaw=Math.min(.68,Math.max(-.68,face.yaw+moveGesture.faceAim*.40));face.gaze=Math.min(1,Math.max(-1,face.gaze+moveGesture.faceAim*.40));
      encounterReceipt=JSON.stringify({role:moveGesture.role,gesture:moveGesture.gesture,kind:moveGesture.spirit,phase:+moveGesture.phase.toFixed(3),stage:moveGesture.stage,face:face.spiritFace??'',yaw:+face.yaw.toFixed(3),planted:feet?.filter(x=>x.planted).length??0});
     }
     if(lordPose){
      face.yaw=Math.max(-.66,Math.min(.66,face.yaw+strikeYaw*.24));
      face.gaze=Math.max(-1,Math.min(1,face.gaze+strikeYaw*.44));
      face.nod+=lordPose.headPitch;
     }
     if(throwPose?.face)Object.assign(face,throwPose.face);
     if(aliasCardActing)face=composeAngelAliasCardFace(face,aliasCardActing);
     r.expressive.apply(face);
     if(g.actor===p.id)setData('faceAim',face.yaw.toFixed(3));
     if(hit&&!reduced){setData('impactActor',p.id);setData('impactProgress',hitPhase.toFixed(3));}
    }
    // The finish layers on the living idle rig. Applying here lets its real
    // head turn follow expressives, rather than getting reset by the face rig.
    if(victoryPose&&r.victoryFinish.apply(victoryPose)){
     victoryPoses.push({id:p.id,role:victoryPose.role,gesture:victoryPose.gesture,stage:victoryPose.stage,phase:+victoryPose.phase.toFixed(3),at:g.result.at,
      pose:{head:+victoryPose.headPitch.toFixed(3),pitch:+victoryPose.torsoPitch.toFixed(3),left:victoryPose.left?.map(x=>+x.toFixed(3)),right:victoryPose.right?.map(x=>+x.toFixed(3))}});
    }
    if(withdrawal&&r.victoryFinish.apply(withdrawal)){
     rentWithdrawalProof=JSON.stringify({id:withdrawal.id,tile:withdrawal.tile,serial:withdrawal.serial,
      stage:withdrawal.stage,scale:+withdrawal.scale.toFixed(3),head:+withdrawal.head[0].toFixed(3)});
    }
    if(aliasCardActing&&r.cardActing.apply(aliasCardActing))
     cardActingProof=JSON.stringify({avatar:p.avatar,actor:p.id,serial:realCardCue.serial,type:realCardCue.type,gesture:aliasCardActing.gesture,
      stage:aliasCardActing.stage,phase:+aliasCardActing.phase.toFixed(3),side:aliasCardActing.side,nod:+aliasCardActing.face.nod.toFixed(3)});
    if(throwPose){throwPalm=r.throwDice.apply(throwPose);throwStage=throwPose.stage;}
    if(deal&&r.transaction?.apply(deal))transactionReceipt=JSON.stringify({...transaction,paper:r.transaction.visible()});
    // Last local correction, never applied over the vehicle's own stow pose.
    // Present the actual payer's palms without modifying the authoritative
    // payment, coin flight, shield result, or the third party's camera.
    if(rentPose&&r.palmMeshes[rentPose.side]&&r.victoryFinish.apply(rentPose)){
     const v=rentPurse.draw(rentPose,r.palmMeshes[rentPose.side],c);
     if(v)rentPurseProof=JSON.stringify(v);
    }
    if(r.parasol?.apply({riding:!!ride}))parasolGrip='held';
    if(cardCue?.actor===p.id&&!p.bankrupt){
     cardSource.set(pos.x+dx,floorY+1.05*roomScale,pos.z+dz);
     cardActor={source:cardSource,sourceHands:ride?[]:r.palmMeshes,preferSingle:pawnKeys[p.avatar]==='char-garden',preferredGrip:aliasCardActing?.side};
    }
    if(encounter?.spirit==='sprout'&&(encounter.target??encounter.actor)===p.id&&!p.bankrupt&&!ride&&!reduced&&quality!=='speed'){
     const hands=pawnKeys[p.avatar]==='char-garden'?r.palmMeshes.slice(0,1):r.palmMeshes;
     if(hands.some(Boolean))giftHand={actor:p.id,hands}; // same live rendered receivers as the peer sees
    }

    if(crowdPawns&&r.group.visible&&r.headFocus){
     const isActive=g.actor===p.id,marker=isActive?seatMarkers.get(seat.color):null;
     const proof=projectCrowd(c,{width:w,height:h},{id:p.id,tile:p.position,slot:p.id==='lord'?5:i+1,
      head:r.headFocus.getWorldPosition(crowdHead),foot:[pos.x+dx,floorY,pos.z+dz],
      active:isActive,settled:p.id!==travelling,role:pawnKeys[p.avatar],scale:roomScale,marker:marker?.object.position,markerPixels:40});
     if(proof)crowdPawns.push(proof);
    }
    if(visitor===p.id&&r.group.visible){
     if(r.headFocus)r.headFocus.getWorldPosition(visitorPoint);
     else visitorPoint.set(pos.x+dx,floorY+1.52*roomScale,pos.z+dz);
     visitorPoint.y+=.39*roomScale;visitorPoint.project(c);
     pin={id:p.id,tile:p.position,label:seat.label,color:seat.color,point:{x:(visitorPoint.x+1)*w*.5,y:(1-visitorPoint.y)*h*.5}};
    }
    i++;
   }
   if(crowdPawns){
    // At most twelve rectangle checks per second for an unchanged group.
    // Changes to occupants, focus priority or interaction clear it at once.
    crowdKey=nextCrowdKey;crowdNext=ms+84;
    crowdGroups=layoutAngelCrowds({viewport:{width:w,height:h},pawns:crowdPawns,protectedRects:protectedOverlayRects()});
   }
   let soloTile=null;
   if(pin&&options.onVisitor){
    const protectedRects=protectedOverlayRects();
    for(const r of pawns.values())if(r.group.visible&&r.headFocus){
     r.headFocus.getWorldPosition(visitorFace).project(c);
     const x=(visitorFace.x+1)*w*.5,y=(1-visitorFace.y)*h*.5;
     protectedRects.push({x:x-9,y:y-12,width:18,height:23});
    }
    const layout=placeAngelVisitorPing(pin.point,{width:w,height:h},protectedRects);
    if(layout)soloTile=pin.tile;
    options.onVisitor(layout?{...pin,...layout}:null);
    setData('visitorPosition',JSON.stringify({id:pin.id,x:+pin.point.x.toFixed(2),y:+pin.point.y.toFixed(2),ready:!!layout}));
   }else{options.onVisitor?.(null);setData('visitorPosition','');}
   if(crowdPawns||crowdPresented!==soloTile){
    crowdPresented=soloTile;
    const groups=soloTile===null?crowdGroups:crowdGroups.filter(o=>o.tile!==soloTile);
    if(groups.length){crowdOverlay.show(host,groups);crowdVisible=true;}
    else if(crowdVisible){crowdOverlay.clear();crowdVisible=false;}
    setData('crowdSeats',groups.length?JSON.stringify(groups.map(x=>({tile:x.tile,rect:x.rect,seats:x.seats}))):'');
   }
   showEstateCutaway({g,map,pitch:livePitch,ms,now,reduced,effect});
   setData('strideBrush',activeBrush);
   setData('aliasLooks',angel?JSON.stringify([...pawns.values()].filter(r=>r.alias&&r.group.visible).map(r=>({avatar:r.avatar,style:r.alias.style,draws:r.alias.draws,scale:r.object.scale.toArray()})).sort((a,b)=>a.avatar-b.avatar)):'');
   setData('castFinish',JSON.stringify([...pawns.values()].filter(r=>r.look).map(r=>({face:r.look.face,parts:r.look.finished}))));
   setData('portraitZones',quality==='speed'?0:[...pawns.values()].reduce((n,r)=>n+(r.portrait?.count??0),0));
   setData('lordLook',lordLookReceipt);setData('lordPerformance',lordPerformanceReceipt);setData('victoryFinish',victoryPoses.length?JSON.stringify(victoryPoses):'');
   setData('estateTransaction',transactionReceipt||(raise?JSON.stringify({...raise,paper:false}):''));
   setData('parasolGrip',parasolGrip);
   setData('spiritResponse',encounterReceipt);setData('weightTransfer',weightReceipt);setData('boardingPhase',boardingPhase);setData('boardingStep',boardingStep);setData('parkingPhase',parkingPhase);setData('parkingProgress',parkingRatio);setData('vehicleGrip',gripReceipt);setData('vehicleFootContact',footReceipt);
   setData('vehicles',JSON.stringify(vehicles));if(!vehicles.length)setData('activeWheelsRadians','');
   const npcs=g.spirits??[];
   const activeSpirits=new Set(npcs.map(s=>s.kind));
   for(const kind of spirits.keys())if(!activeSpirits.has(kind))dropActor(spirits,kind);
   for(const rec of spirits.values())rec.group.visible=false;
   for(const n of npcs){const t=map.tiles[n.position];if(!t||!(n.kind in spiritKeys))continue;const [x,z]=coord(t);
    const r=blob(n.kind,spirits,spiritKeys[n.kind],.86,undefined,angel);
    if(angel&&Object.hasOwn(ANGEL_NEW_SPIRITS,n.kind)&&!r.spiritForm){
     r.spiritForm=createAngelSpiritForm(T,n.kind,{quality});
     r.group.add(r.spiritForm.root);r.object.visible=false;
    }
    r.group.visible=true;r.group.position.set(x+.38,ground(t)+.64,z-.56);r.shadow.visible=false;
    if(angel)islandSpiritContact({x:x+.38,y:ground(t),z:z-.56},shadowDraw,{quality});
    if(r.spiritForm){r.spiritForm.tick(ms/1000,{reduced,quality});}
    else if(!reduced){animate(r,effect?.key==='fortune'&&n.kind==='sun'||effect?.key==='fog'&&n.kind==='fog'||effect?.key==='sprout'&&n.kind==='sprout'?'Bless':'Hover');r.mixer.update(dt);}else if(r.active){r.mixer.stopAllAction();r.active=null;}
   }
   setData('estateFormation',formations.length?JSON.stringify(formations):'');
   setData('characters',[...pawns.values()].filter(v=>v.group.visible).length);
   setData('spirits',[...spirits.values()].filter(v=>v.group.visible).length);
   setData('spiritFigures',angel?JSON.stringify([...spirits.entries()].filter(([,v])=>v.group.visible&&v.spiritForm).map(([id,v])=>({id,shape:v.spiritForm.info.form,draws:v.spiritForm.draws}))):'');
   setData('mapTheme',g.mapId);setData('angelCast',angel?pack.angel?.models.size??0:0);setData('angelScenery',angel?'coastal-diorama':'');

   let receiptLayout=null,cardProof=null;
   cardStage.clear();
   if(angel&&quality!=='speed'&&(stageFX.at(-1)?.key==='purchase'||cardActor&&!reduced)){
    const protectedRects=protectedOverlayRects();
    for(const r of pawns.values())if(r.group.visible&&r.headFocus){
     r.headFocus.getWorldPosition(headVec).project(c);
     const x=(headVec.x+1)*w*.5,y=(1-headVec.y)*h*.5;
     protectedRects.push({x:x-24,y:y-32,width:48,height:56});
    }
    receiptLayout={viewport:{width:w,height:h},protectedRects,quality};
    if(cardActor){cardProof=cardStage.draw(cardCue,{...receiptLayout,...cardActor,camera:c,reduced});cardClock.shown(cardCue,cardProof);if(cardProof)cardProof.sampledAt=Math.round(now);}
   }
   const slotTrapFX=shellRows.some(r=>r.stage==='snap')?stageFX.filter(x=>!(x.key==='trap-hit'&&x.trapOwner&&shellRows.some(r=>r.tile===x.tile&&r.stage==='snap'))):stageFX;
   if(angel){fx([],g,map,coord,reduced);const physicalSite=redevelop&&site?slotTrapFX.filter(x=>x.id!==redevelop.id):slotTrapFX;showFX(physicalSite,g,map,coord,reduced,c,now,encounter,readout?.id??null,receiptLayout,Boolean(transactionReceipt)||!!raise||!!redevelop,throwPalm,cardProof?realCardCue:null,giftHand,angelSidePlots(map)?.sites);}

   else{
    showFX([],g,map,coord,reduced,c);
    const visibleFX=quayBoard&&(raise||redevelop)?shownFX.filter(c=>c.id!==effect?.id):shownFX;
    fx(visibleFX,g,map,coord,reduced,quayBoard?sideBoardLayout(g.mapId,map)?.sites:null);
   }
   setData('palmDice',angel&&showFX.throwInfo&&throwPalm?JSON.stringify({...showFX.throwInfo,palm:throwPalm,stage:throwStage}):'');
   setData('aliasCardActing',cardActingProof);setData('rentPurse',rentPurseProof);setData('rentWithdrawal',rentWithdrawalProof);
   setData('cardPerformance',cardProof?JSON.stringify(cardProof):'');
   setData('cardSuppressed',cardCue?cardStage.suppressed():'');
   setData('deedReceipt',angel&&showFX.receipt?JSON.stringify(showFX.receipt):'');
   if(angel&&showFX.spiritContact)islandSpiritContact(showFX.spiritContact,shadowDraw,{quality,cameo:true});
   shadowField.update(shadowDraw);setData('softContacts',shadowField.inst.count);
   setData('effect',effect?.key??'');
   // Keep a read-only projection receipt for the transparent hit layer.
   const fxTile=angel&&effect?map.tiles[effect.tile??g.players.find(p=>p.id===(effect.target??effect.actor))?.position]:null;
   if(fxTile){
    const [x,z]=coord(fxTile);fxProbe.set(x,ground(fxTile),z).project(c);
    setData('effectTileProjection',fxTile.id+','+((fxProbe.x+1)*.5).toFixed(6)+','+((1-fxProbe.y)*.5).toFixed(6));
   }else if(renderer.domElement.dataset.effectTileProjection)delete renderer.domElement.dataset.effectTileProjection;
   setData('effectBatch',angel&&showFX.micro?JSON.stringify(showFX.micro):'');
   setData('spiritHandoff',angel&&showFX.folio?JSON.stringify(showFX.folio):'');
   setData('spiritPerformance',angel?showFX.spiritKind??'':'');setData('spiritForm',angel?showFX.spiritForm??'':'');setData('spiritBeat',angel?showFX.spiritBeat??'':'');
   renderer.render(scene,c);
   if(angel&&!reduced)startup.submit(performance.now());
   setData('startGates',startup.held);setData('startFence',startup.reason);setData('startRenewed',startup.renewed);
   if(angel&&!reduced&&g.motion?.kind==='walk')options.onWalkFrame?.(g.motion,submittedPhase);
   setData('gpuDrawCalls',renderer.info.render.calls);setData('gpuTriangles',renderer.info.render.triangles);
   if(frameAudit.state().state==='running')publishAudit(frameAudit.sample(performance.now(),{
    room:g.players.map(v=>v.id).join(':')+':'+g.mapId+':'+g.round+':'+g.actor,pitch:+livePitch.toFixed(2),graphics:quality,moving:motion,
    viewport:[w,h],buffer:[renderer.domElement.width,renderer.domElement.height],calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
   }));
   if(!gameStarted&&!renderer.getContext().isContextLost()){setData('rendered','true');gameStarted=true;options.onReady?.();}
   if(!reduced||motion||effect||!ro||frameAudit.state().state==='running')queue();else lastTime=0;
  }catch(e){shown=false;host?.classList.remove('board3d');if(host)delete host.dataset.nativeFocus;renderer.domElement.remove();onUnavailable?.(e);}
 }
 function state(g,map,offset,pitch){
  const prior=all;
  const keys=prior?.g===g&&prior?.map===map?prior.keys:sceneKeys(g,map);
  all={g,map,offset,pitch,keys};
  if(prior?.keys.estate!==keys.estate&&sideBoardEnabled(g.mapId))setData('seatVisuals',JSON.stringify(g.players.map((p,i)=>({seat:p.id,color:seatLook(i,p.id==='lord').color}))));
  if(!sideBoardEnabled(g.mapId))delete renderer.domElement.dataset.seatVisuals;
  return !prior||prior.pitch!==pitch||prior.keys.props!==keys.props||prior.keys.estate!==keys.estate||
   prior.keys.roads!==keys.roads||prior.g.actor!==g.actor||prior.g.phase!==g.phase||prior.g.storm!==g.storm||
   prior.g.motion?.serial!==g.motion?.serial||prior.g.players.some((p,i)=>p.position!==g.players[i]?.position||p.avatar!==g.players[i]?.avatar);
 }
 return {
  show(target,g,map,offset,pitch=LEGACY_PITCH){
   const game=g.players.map(p=>p.id).join(':')+':'+g.mapId;
   if(lastGame!==game){lastGame=game;windClock.reset();cardCounters.reset();cardClock.clear();showFX.reset();estateCutaway.clear();cutWindows.clear();cutTraceKey='';rake.reset(pitch);}
   if(host!==target){ro?.disconnect();host=target;ro?.observe(host);}
   state(g,map,offset,pitch);shown=true;resize();geometryDirty=true;
   renderer.domElement.hidden=false;host.classList.add('board3d');
   if(g.mapId==='angel')host.dataset.nativeFocus='true';else delete host.dataset.nativeFocus;host.prepend(renderer.domElement);queue();
  },
  setState(g,map,offset,pitch=all?.pitch??LEGACY_PITCH){if(state(g,map,offset,pitch)){geometryDirty=true;queue();}},
  toggleFrameAudit(){
   if(frameAudit.state().state==='running')publishAudit(frameAudit.abort());else publishAudit(frameAudit.begin(performance.now()));
   queue();
  },
  setGraphics(value){
   const next=cleanGraphics(value);if(next===quality)return;const shadeChanged=(next==='speed')!==(quality==='speed');quality=next;
   for(const cache of [pawns,spirits])for(const rec of cache.values()){
    rec.portrait?.dispose();rec.look?.setQuality(next);rec.alias?.setQuality(next);rec.spiritForm?.setQuality(next);rec.parasol?.setQuality(next);
    rec.portrait=rec.portraitRole?applyAngelPortraitLight(T,rec.object,{role:rec.portraitRole,quality}):null;
   }
   for(const p of cameoFinishes)p.setQuality(next);
   if(shadeChanged)refreshEstateShade();
   adaptive.reset();geometryDirty=true;setData('graphics',quality);queue();
  },
  hide(){streetLabels.clear();cardCounters.passage([]);startup.discard();publishAudit(frameAudit.abort('已退出3D或棋盘不可见，本次未测量。'));options.onVisitor?.(null);windClock.suspend();cardClock.clear();impactLayer.clear();clearCrowd();estateCutaway.clear();cutWindows.clear();shown=false;host?.classList.remove('board3d');if(host)delete host.dataset.nativeFocus;renderer.domElement.remove();if(frameHandle)cancelAnimationFrame(frameHandle);frameHandle=0;lastTime=0;ro?.disconnect();host=null;},
  dispose(){renderer.domElement.removeEventListener('webglcontextlost',lost);this.hide();document.removeEventListener('visibilitychange',visible);for(const id of pawns.keys())dropActor(pawns,id);for(const id of spirits.keys())dropActor(spirits,id);for(const e of envs.values())e.userData.dispose?.();for(const marker of seatMarkers.values())marker.dispose();cleanProps();for(const p of cameoFinishes)p.dispose();cameoFinishes.clear();showFX.dispose();tideWings.dispose();rentPurse.dispose();barrierStage.dispose();trapShells.dispose();cardCounters.dispose();bankFront.dispose();cardStage.dispose();impactLayer.dispose();crowdOverlay.dispose();shadowField.dispose();routeClock.dispose();estateCutaway.dispose();retireEstate();siteScraps.dispose();walkTiles.dispose();estateLayer?.userData.dispose();estateStage.dispose();estateShadeLayer?.userData.dispose();estateShades.dispose();roadLayer?.dispose();roadGeo.dispose();roadMat.dispose();renderer.dispose();renderer.forceContextLoss();}
 };
}
