import * as T from './models-source/vendor/three.module.min.js';
import {buildCreature} from './models-source/creatures.mjs';
import {mergeGeometries} from './models-source/vendor/BufferGeometryUtils.js';
import {ACTING} from './acting-catalog.mjs';
const clamp=T.MathUtils.clamp;
const sampleVertex=new T.Vector3();

// Cells per stride, reach, and torso balance for each physical form.
const strideProfiles={
 alchemist:[1.45,.65,.70],baba:[1.65,1.02,1.44],banana:[1.10,.95,1.33],blimp:[3.40,.28,.85],
 centaur:[1.48,1.17,1.19],cheerleader:[1.30,1.02,1.10],coach:[1.76,.90,1.28],copycat:[1.32,.81,.72],
 dicemonger:[1.55,.74,.65],duelist:[2.18,1.24,.63],egg:[1.23,.52,1.53],flipflop:[1.48,.67,1.30],
 genius:[1.15,.86,.54],gunk:[1.84,.85,1.40],hare:[1.31,1.18,1.14],heckler:[1.62,1.09,1.51],
 hugebaby:[2.62,.95,1.63],hypnotist:[1.90,.72,.97],inchworm:[1.24,1.10,1.32],lackey:[1.12,1.08,1.24],
 leaptoad:[2.17,1.20,.96],legs:[10,1.27,.72],loser:[1.32,.54,.56],magician:[1.92,.85,.81],
 mastermind:[1.78,.52,.38],mouth:[1.17,1.09,1.60],party:[1.27,1.04,1.63],rocket:[3.02,.40,.91],
 romantic:[1.82,.74,.42],scoocher:[1.24,.50,1.26],sisyphus:[2.04,.94,1.24],skipper:[2.26,.40,1.50],
 stickler:[1.47,.73,.85],suckerfish:[1.77,.62,.73],thirdwheel:[1.56,.85,1.09],twin:[1.61,.88,1.06],
};
export const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export const pulse=t=>Math.sin(Math.PI*clamp(t,0,1))**2;
export function coordinate(i){if(i<=12)return new T.Vector3(-12.55+i*1.97,0,-5.55);if(i>=16)return new T.Vector3(11.09-(i-16)*1.69,0,5.55);const a=(i-12)*Math.PI/4;return new T.Vector3(11.09+3.15*Math.sin(a),0,-5.55*Math.cos(a));}
// Fan-out is a presentation tray for ONE numbered cell. Actor scale is never changed.
export function placement(snapshot){const map=new Map(),groups=new Map(),reserved=[];for(const r of snapshot.runners){if(r.out||r.place)continue;const list=groups.get(r.pos)??[];list.push(r);groups.set(r.pos,list);}
 for(const [cell,list]of [...groups].sort((a,b)=>a[0]-b[0])){list.sort((a,b)=>a.id.localeCompare(b.id));const p=coordinate(cell),columns=Math.min(3,list.length),width=columns*2.05,side=cell<16?-1:1;let centre=T.MathUtils.clamp(p.x,-13.5+width/2,13.5-width/2);if(list.length>1){const candidates=Array.from({length:27},(_,i)=>i-13).sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre));centre=candidates.find(x=>x-width/2>=-15&&x+width/2<=15&&reserved.every(r=>r.side!==side||Math.abs(r.x-x)>=(r.width+width)/2+.15))??centre;reserved.push({x:centre,width,side});}list.forEach((r,i)=>{const n=list.length,col=i%3,row=Math.floor(i/3),count=Math.min(3,n-row*3);const point=n===1?p.clone():new T.Vector3(centre+(col-(count-1)/2)*2.05,0,side*(7.85+row*2.15));map.set(r.id,{point,cell,shared:n>1,tray:n>1});});}
 for(const r of snapshot.runners)if(r.out||r.place)map.set(r.id,{point:new T.Vector3(-9+2.3*(r.owner??0),0,r.out?2.4:-.3),cell:r.pos,tray:true,eliminated:!!r.out,finished:!!r.place});return map;}
function signature(m){return [m.type,m.color?.getHex(),m.roughness,m.metalness,m.opacity,m.transparent,m.side,m.vertexColors,m.depthWrite,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.map?.uuid,m.normalMap?.uuid,m.emissive?.getHex()].join('|');}
// Merge only rigid, non-morph mesh leaves under the same actual animated parent.
// This preserves all head, limb, prop, skin and expression pivots.
export function batchRigid(m){let before=0,after=0,batches=0;const parents=[];m.root.traverse(o=>{if(o.isMesh)before++;if(o.children.length)parents.push(o);});
 for(const parent of parents){const buckets=new Map();for(const o of [...parent.children]){if(!o.isMesh||o.isSkinnedMesh||o.children.length||o.geometry.morphAttributes?.position?.length||Array.isArray(o.material)||!o.visible||o.userData.showcaseEffect||o.userData.effect||o.userData.dynamicExpression)continue;const key=signature(o.material)+'|'+Object.keys(o.geometry.attributes).sort().map(k=>k+o.geometry.attributes[k].itemSize).join(',')+'|'+!!o.geometry.index+'|'+o.renderOrder;const list=buckets.get(key)??[];list.push(o);buckets.set(key,list);}
  for(const list of buckets.values()){if(list.length<2)continue;const gs=list.map(o=>{o.updateMatrix();const g=o.geometry.clone();g.applyMatrix4(o.matrix);return g;});let g;try{g=mergeGeometries(gs,false);}catch{}for(const x of gs)x.dispose();if(!g)continue;const mesh=new T.Mesh(g,list[0].material);mesh.name='同一刚性挂点的合批';mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;mesh.renderOrder=list[0].renderOrder;parent.add(mesh);for(const o of list)parent.remove(o);batches++;}
 }m.root.traverse(o=>{if(o.isMesh)after++;});return{before,after,batches};}
function pivotMeshes(root,test,name){const found=[];root.traverse(o=>{if(o.isMesh&&test(o))found.push(o);});if(!found.length)return null;root.updateMatrixWorld(true);const box=new T.Box3();for(const o of found)box.union(new T.Box3().setFromObject(o));const world=box.getCenter(new T.Vector3()),parent=found[0].parent,g=new T.Group();g.name=name;g.position.copy(parent.worldToLocal(world));parent.add(g);for(const o of found)g.attach(o);return g;}
export class ActorRig{
 constructor(id,{batch=true}={}){
  this.id=id;this.plan=ACTING[id];this.m=buildCreature(id,25);this.m.applyPose('natural');this.container=new T.Group();this.container.name=id+' · 独立表演容器';this.container.add(this.m.root);this.home=this.m.root.position.clone();
  this.m.root.traverse(o=>{if(o.userData.showcaseEffect||o.userData.effect)o.visible=false;if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  this.nodes=[];this.m.root.traverse(o=>{if(o.isGroup||o.isBone)this.nodes.push(o);});
  const names=this.nodes.filter(o=>o!==this.m.root);
  this.heads=names.filter(o=>/头颅|完整.*头|头颈|猫头与颈|人形头|短颈和|颅骨/.test(o.name)&&!o.name.includes('后脑的')&&!o.name.includes('头巾'));
  const extraHeads={coach:'鳄鱼颈椎',skipper:'船长完整后脑与长鼻',thirdwheel:'完整黄色长吻与头巾',rocket:'科学家完整后脑与面部',scoocher:'绒犬完整长吻与后脑'};if(extraHeads[id]){const h=names.find(o=>o.name===extraHeads[id]);if(h)this.heads.push(h);}
  this.heads=this.heads.filter(o=>!this.heads.some(p=>p!==o&&isAncestor(p,o)));
  this.arms=names.filter(o=>/肩肘腕|完整.*手臂|完整施法手臂|左肩$|右肩$|前侧交叉手臂|近侧交叉手臂/.test(o.name));
  this.legs=names.filter(o=>/髋膝踝|完整.*后腿|前腿$|鸟髋|马髋|兔后髋|蕉皮支点$|猫前腿|完整.*短腿|迈步腿|承重腿|鳄鱼腿|髋(?:关节)?(?:-?1)?$/.test(o.name));
  if(id==='hare')this.legs=names.filter(o=>/^(近侧折叠|远侧承重)后腿$|前爪|兔前肢/.test(o.name));
  if(id==='centaur')this.legs=names.filter(o=>/落地前腿$|抬起的[左右]后腿$/.test(o.name));
  this.legs=this.legs.filter(o=>!this.legs.some(parent=>parent!==o&&isAncestor(parent,o)));
  this.rearHooves=id==='centaur'?names.filter(o=>/^.*抬起的[左右]后腿$/.test(o.name)):[];
  this.bodies=names.filter(o=>/完整.*骨盆|骨盆.*胸背|骨盆$|完整连续|完整蕉体骨架|完整气囊/.test(o.name));
  this.bodies=this.bodies.filter(o=>!this.bodies.some(p=>p!==o&&isAncestor(p,o))).slice(0,2);
  // Steering ring turns around its hub; fixed axle and boat hull stay fixed.
  this.wheel=id==='skipper'?pivotMeshes(this.m.root,o=>/完整红舵轮缘|舵轮的真实辐条|完整舵轮轮毂/.test(o.name),'舵轮轮毂旋转控制'):id==='thirdwheel'?pivotMeshes(this.m.root,o=>/轮胎|轮圈|轮辐|辐条|轮毂/.test(o.name)&&!/坐垫|踏板/.test(o.name),'独轮胎真实轮轴控制'):null;
  this.props=names.filter(o=>/怀表挂点|可绕后侧铰点/.test(o.name));this.eyestalks=names.filter(o=>/完整眼柄_/.test(o.name));this.pupils=[];this.m.root.traverse(o=>{if(id!=='baba'&&o.isMesh&&/瞳孔|黑色长瞳/.test(o.name)&&!o.userData.outlineShell){o.userData.dynamicExpression=true;this.pupils.push(o);}});
  const socket=names.find(o=>o.name==='吸附挂点');this.socket=socket??null;
  // Preserve literal attachment clusters. Hands holding book/rocket/steering wheel
  // are not animated independently away from their fixed props.
  if(['skipper','rocket','romantic','stickler','dicemonger','lackey'].includes(id))this.arms=[];
  if(id==='copycat')this.arms=[];
  this.rocket=names.find(o=>o.name==='实际抱在胸前的完整火箭')??null;
  this.rocketMount=this.rocket?.position.clone();
  this.mouthParts=id==='mouth'?names.filter(o=>/完整口角/.test(o.name)):[];
  this.stirWands=null;
  if(id==='alchemist'){
   const body=this.m.root.getObjectByName('术士完整胸背与骨盆');
   const handAssembly=body?.children.filter(o=>/完整炼金杖|藤杖周身节纹|炼金杖端头|完整施法手臂/.test(o.name))??[];
   if(handAssembly.length){
    const group=new T.Group();group.name='两手与炼金杖';group.position.set(.34,1.12,.29);body.add(group);
    for(const part of handAssembly)group.attach(part);
    this.stirWands=group;this.arms=[];
   }
  }
  const controlled=new Set([...this.heads,...this.arms,...this.legs,...this.rearHooves,...this.bodies,...this.props,...this.pupils,...this.eyestalks,...this.mouthParts,...(this.stirWands?[this.stirWands]:[]),...(this.rocket?[this.rocket]:[]),...(this.wheel?[this.wheel]:[])]);
  this.rest=[...controlled].map(o=>({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}));
  this.batch=batch?batchRigid(this.m):null;this.height=this.m.root.userData.boardPlacement.height;this.rootScale=this.m.root.scale.clone();this.support=this.m.root.userData.boardPlacement.supportBounds;this.reset();
  this.floorSamples=[];this.container.updateMatrixWorld(true);const floor=this.support.min[1],candidates=[];this.m.root.traverse(o=>{if(!o.isMesh||!o.visible||o.userData.outlineShell||o.userData.lineOnly)return;for(let p=o;p;p=p.parent)if(p.userData.prop||p.userData.showcaseEffect||p.userData.effect)return;const attr=o.geometry.attributes.position;for(let i=0;i<attr.count;i+=Math.max(1,Math.floor(attr.count/2000))){const p=o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld);if(p.y>=floor-.02&&p.y<=floor+.025)candidates.push({o,i});}});for(let i=0;i<candidates.length;i+=Math.max(1,Math.ceil(candidates.length/256)))this.floorSamples.push(candidates[i]);this.floorReference=this.sampleFloor();
 }
 reset(){for(const {o,p,q,s}of this.rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}this.m.root.position.copy(this.home);this.container.rotation.set(0,0,0);this.container.scale.set(1,1,1);}
 pose({time=0,move=0,progress=0,distance=0,cue=0,tripped=false,look=0,finished=false,style='',stride=0,sticky:gripped=false,jaw=0,stir=null}={}){
  this.reset();
  const motor=this.plan.motor,c=this.plan.channels,[cycle,reach,balance]=strideProfiles[this.id];
  const gait=distance/cycle,phase=gait*Math.PI*2;
  const slipping=style==='slide',sticky=style==='sticky'||gripped,bumping=style==='bump'||style==='kick';
  const striding=style==='stride'&&this.id==='legs',boosting=style==='rocket'||style==='ignition';
  const travel=slipping||bumping||striding||boosting?0:move;
  const w=travel*Math.min(1,progress*14,(1-progress)*14)*Math.sin(phase),weight=Math.abs(w),k=cue;
  const ramp=travel*Math.min(1,progress*10,(1-progress)*10);
  const strideAir=Math.sin(Math.PI*stride);
  const brace=striding&&progress<.18?Math.sin(Math.PI*progress/.36):0;
  const plant=striding&&progress>.76?Math.sin(Math.PI*(progress-.76)/.24):0;
  const lean=slipping?-.38-.20*Math.sin(progress*Math.PI):boosting?.22:sticky?.23:bumping?-.30:striding?.12*brace+.20*strideAir-.16*plant:0;
  const walking=['walk','stride','step','trot','chicken'].includes(motor);
  const climbing=['crawl','slither','slide','scoot','rock','inch'].includes(motor);
  for(const h of this.heads){h.rotation.y+=clamp(look,-.16,.16)+k*(c.headY??0);h.rotation.z+=k*(c.headZ??0)+(finished?-.035:0);}
  for(const p of this.pupils)p.position.x+=clamp(look,-.16,.16)*.035;
  this.eyestalks.forEach((o,i)=>o.rotation.y+=k*.075*Math.sin(i*.8)+w*.08);
  this.arms.forEach((o,i)=>{
   const side=i%2?-1:1;
   o.rotation.z+=k*(i%2?(c.armRZ??0):(c.armLZ??0))+(slipping?.25*side:w*.14*side);
   if(walking)o.rotation.x+=w*.22*side;
  });
  this.legs.forEach((o,i)=>{
   const side=i%2?-1:1,step=walking?(motor==='stride'?.44:.25):motor==='leap'||motor==='hop'?.27:.11;
   o.rotation.x+=w*step*side*reach+(sticky?Math.max(0,w*side)*.22:0);
   if(this.id==='hare'){
    const hind=/后腿/.test(o.name),swing=Math.sin(phase-(hind?0:1.34))*ramp;
    o.rotation.z+=swing*(hind?.56:.38);
    o.rotation.x+=swing*.28;
   }else if(this.id==='centaur'){
    const step=Math.sin(phase+(i%2?Math.PI:0)+(o.name.includes('后腿')?Math.PI*.54:0))*ramp;
    o.rotation.z+=step*.44;o.rotation.x+=step*.28;
   }else if(this.id==='banana'){
    const step=Math.sin(phase+i*Math.PI*.63)*ramp;
    o.rotation.z+=step*.38;o.position.y+=Math.max(0,step)*.22;o.position.z+=step*.13;
   }
   if(striding)o.rotation.x+=side*(.11*brace+(sticky?.62:.88)*strideAir)+.14*plant;
   if(slipping)o.rotation.x+=(i%2?.64:-.16)*Math.sin(progress*Math.PI*.85);
   o.rotation.z+=k*(i%2?(c.legRZ??0):(c.legLZ??0))*.6+Math.max(0,w*side)*.09;
  });
  for(const hoof of this.rearHooves)hoof.rotation.z-=k*.62;
  for(const b of this.bodies){
   b.rotation.z+=k*(c.bodyZ??0)*.75+(climbing?w*.06:0);
   if(climbing){b.scale.z*=1+w*.08;b.scale.y*=1-w*.055;}
  }
  for(const p of this.props)p.rotation.z+=k*(c.propZ??0);
  if(this.stirWands&&stir!==null){
   const amp=Math.sin(Math.PI*stir),angle=stir*Math.PI*5;
   this.stirWands.rotation.x+=.25*amp*(1+.5*Math.cos(angle));
   this.stirWands.rotation.z+=.34*amp*Math.sin(angle);
   this.stirWands.position.x+=.18*amp*Math.cos(angle);
   this.stirWands.position.z+=.18*amp*Math.sin(angle);
  }
  if(this.wheel)this.wheel.rotation.z+=motor==='cycle'?-gait*Math.PI*2:k*(c.propZ??.10);
  if(this.rocket&&boosting){
   const mount=style==='ignition'?Math.min(1,cue):Math.min(1,.68+progress*3,Math.max(.08,(1-progress)*6));
   this.rocket.rotation.x+=mount*Math.PI*.44;
   this.rocket.position.x*=1-mount*.83;
   this.rocket.position.y-=this.rocketMount.y*.57*mount;
   this.m.root.position.y+=.16*mount;
  }
  for(const mouth of this.mouthParts){mouth.scale.y*=1+.22*jaw;mouth.rotation.x-=.12*jaw;}
  const bob=motor==='float'?Math.sin(time*2)*.04+ramp*.075*Math.sin(phase*.6):
   (motor==='hop'||motor==='leap')?ramp*.26*Math.max(0,Math.sin(phase)):walking?weight*(motor==='stride'?.065:motor==='trot'?.096:.063):0;
  this.container.position.y=bob-(striding?.13*brace+.10*plant:0);
  this.container.rotation.x=lean+(motor==='boat'?.04*w:motor==='rush'?-.09*travel:0);
  this.container.rotation.z=(motor==='boat'||motor==='cycle')?.09*w:climbing?.055*w:walking?.035*w:0;
   this.container.rotation.z*=balance;
  if(climbing){
   this.container.rotation.y+=w*.13*balance;
   if(this.id!=='banana'){
    this.container.scale.z*=1+w*(motor==='crawl'?.10:.055);
    this.container.scale.y*=1-w*(motor==='crawl'?.065:.038);
   }
  }
  if(this.id==='banana')this.container.rotation.z+=w*.15;
  if(motor==='rush')this.container.rotation.x-=ramp*.20;
  if(motor==='boat')this.container.rotation.z+=ramp*.11*Math.sin(phase*.45);
  if(motor==='rock'){this.container.rotation.x+=w*.22;this.container.position.y+=weight*.025;}
  if(motor==='scoot')this.container.rotation.x+=weight*.07;
  if(motor==='float')this.container.rotation.y+=w*.095;
  if(tripped)for(const h of this.heads)h.rotation.z+=.08;
  if(Number.isFinite(this.floorReference)&&(travel||k||striding)){
   const current=this.sampleFloor();
   this.container.position.y+=Math.max(0,this.floorReference-current);
  }
  return this;
 }
 sampleFloor(){this.container.updateMatrixWorld(true);let min=Infinity;for(const {o,i}of this.floorSamples??[]){const p=o.getVertexPosition(i,sampleVertex).applyMatrix4(o.matrixWorld);min=Math.min(min,p.y-this.container.position.y);}return min;}
}
function isAncestor(p,o){for(let q=o.parent;q;q=q.parent)if(q===p)return true;return false;}
