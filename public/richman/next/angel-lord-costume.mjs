// Original encounter costumes. They decorate the authoritative boss pawn only;
// avatars, right-side names/status, crew ownership, movement and stats are untouched.
import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

import {ANGEL_LORD_MOTIFS} from './angel-lord-motifs.mjs';
export {ANGEL_LORD_MOTIFS} from './angel-lord-motifs.mjs';
const valid=/^#[0-9a-f]{6}$/i;
const at=(value,lo=0,hi=1)=>Math.min(hi,Math.max(lo,Number.isFinite(value)?value:0));
const name=n=>String(n?.userData?.name??n?.name??'').replaceAll(' ','_');
function find(root,key){const r=new RegExp('^'+key+'[._]?[0-9]*$');let first;root.traverse(n=>{if(!first&&r.test(name(n)))first=n;});return first;}
export function applyAngelLordCostume(T,object,{boss,color='#B5E572'}={}){
 if(!object?.isObject3D||!Object.hasOwn(ANGEL_LORD_MOTIFS,boss)||object.getObjectByName('angel-lord-costume'))return null;
 const torso=find(object,'pivot_performance'),head=find(object,'pivot_head');
 if(!torso||!head)return null;
 color=valid.test(color)?color:'#B5E572';
 const motif=ANGEL_LORD_MOTIFS[boss],rigs=[],stored=new Map(),finished=[];
 const group=(p,n,pos=[0,0,0])=>{const g=new T.Group();g.name=n;g.position.set(...pos);p.add(g);rigs.push(g);return g;};
 const torsoLook=group(torso,'angel-lord-costume'),headLook=group(head,'angel-lord-headwear');
 torsoLook.userData={lordBoss:boss,lordBadge:motif.badge,ownershipHex:color.toUpperCase()};
 const standard=(c,r=.57,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const shade={
  ink:standard('#243144',.66), trim:standard('#C6A06E',.44,.30), ivory:standard('#F5ECCF',.62),
  body:standard({doctor:'#2F6670',kraken:'#655487',bear:'#3B5267',moon:'#74547D'}[boss],.60,.10),
  jewel:standard({doctor:'#8AD6CC',kraken:'#9EDAD7',bear:'#E8AC64',moon:'#D7B6D5'}[boss],.43,.10),
  owner:new T.MeshBasicMaterial({color,toneMapped:false})
 };
 const tmp=new T.Object3D(),spin=[];
 function shape(host,part,m,at=[0,0,0],rot=[0,0,0],scale=[1,1,1]){
  tmp.position.set(...at);tmp.rotation.set(...rot);tmp.scale.set(...scale);tmp.updateMatrix();part.applyMatrix4(tmp.matrix);
  if(!stored.has(host))stored.set(host,new Map());
  const set=stored.get(host);if(!set.has(m))set.set(m,[]);set.get(m).push(part);
 }
 const box=(p,m,c,s,rot)=>shape(p,new T.BoxGeometry(...s),m,c,rot);
 const ell=(p,m,c,s)=>shape(p,new T.SphereGeometry(1,12,8),m,c,undefined,s);
 const ring=(p,m,c,r,width,arc=Math.PI*2,turn=0)=>shape(p,new T.TorusGeometry(r,width,8,30,arc),m,c,[0,0,turn]);
 const block=(p,m,c,r,h,verts=16)=>shape(p,new T.CylinderGeometry(r,r,h,verts),m,c,[Math.PI/2,0,0]);
 function stroke(parent,m,points,r){
  const c=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)),false,'centripetal');
  shape(parent,new T.TubeGeometry(c,Math.max(4,points.length*4),r,7,false),m);
 }
 // Thick badge with ownership edge + legible symbol, never replacing an
 // existing player number/crown or deriving the symbol from color.
 function badge(host,x,y,z){
  const k=[x,y,z],f=z+.031,front=[x,y,f];
  block(host,'ink',k,.143,.038,boss==='bear'?8:boss==='doctor'?4:22);
  block(host,'owner',[x,y,z+.019],.125,.013,boss==='bear'?8:boss==='doctor'?4:22);
  block(host,'ink',[x,y,z+.028],.103,.006,boss==='doctor'?4:22);
  if(boss==='doctor'){
   for(const [a,b,c,d] of [[-.063,0,.063,0],[0,-.063,0,.063]])stroke(host,'ivory',[[x+a,y+b,f],[x+c,y+d,f]],.010);
   ell(host,'ivory',front,[.028,.028,.014]);
  }else if(boss==='kraken'){
   for(const y0 of [-.041,0,.041])stroke(host,'ivory',[[x-.060,y+y0-.006,f],[x-.020,y+y0+.013,f],[x+.021,y+y0-.009,f],[x+.061,y+y0+.006,f]],.009);
  }else if(boss==='bear'){
   ring(host,'ivory',front,.046,.009);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;box(host,'ivory',[x+Math.cos(a)*.063,y+Math.sin(a)*.063,f],[.025,.014,.010],[0,0,a]);
   }
  }else ring(host,'ivory',[x+.003,y,f],.057,.012,Math.PI*1.32,.77);
 }

 if(boss==='doctor'){
  const scope=group(torsoLook,'lord-doctor-observatory',[-.59,2.08,-.26]);
  scope.rotation.y=-.23;
  ring(scope,'trim',[0,0,0],.426,.034);
  ring(scope,'body',[0,0,.018],.356,.027);
  const rotor=group(scope,'lord-doctor-dial',[0,0,.051]);spin.push({o:rotor,axis:'z',amount:1.13});
  stroke(rotor,'ivory',[[-.287,0,0],[-.13,.055,0],[.06,-.017,0],[.28,0,0]],.018);
  ring(rotor,'trim',[0,0,0],.093,.020);ell(rotor,'jewel',[0,0,.024],[.055,.055,.052]);
  for(const side of [-1,1])ell(scope,'jewel',[side*.426,0,.022],[.064,.064,.050]);
  stroke(torsoLook,'body',[[.03,1.41,-.26],[-.41,1.60,-.29],[-.65,1.78,-.26]],.047);
  box(torsoLook,'trim',[.291,1.32,-.33],[.31,.51,.102],[-.13,-.17,-.16]);
  box(torsoLook,'ivory',[.287,1.35,-.391],[.23,.38,.029],[-.13,-.17,-.16]);
  for(let n=0;n<3;n++)box(torsoLook,'body',[.29,1.25+n*.073,-.407],[.15,.017,.014],[0,0,-.16]);
  badge(torsoLook,-.264,1.23,.328);
 }else if(boss==='kraken'){
  for(const sign of [-1,1]){
   const anchor=[sign*.270,.72,-.19];
   const crest=group(torsoLook,'lord-kraken-crest-'+(sign<0?'left':'right'),anchor);
   const local=points=>points.map(([x,y,z])=>[x-anchor[0],y-anchor[1],z-anchor[2]]);
   stroke(crest,'body',local([[sign*.270,.72,-.19],[sign*.57,.88,-.27],[sign*.81,1.16,-.18],[sign*.79,1.38,.025],[sign*.66,1.45,.126]]),.084);
   stroke(crest,'trim',local([[sign*.43,.79,-.131],[sign*.70,1.01,-.128],[sign*.75,1.24,-.015],[sign*.65,1.38,.116]]),.026);
   ell(crest,'jewel',local([[sign*.66,1.44,.129]])[0],[.084,.089,.064]);
   // A raised, round pearl at the end of each curled tide crest, not a weapon.
   stroke(headLook,'body',[[sign*.35,.19,-.20],[sign*.54,.29,-.18],[sign*.66,.39,-.12],[sign*.63,.57,-.024]],.059);
   ell(headLook,'ivory',[sign*.63,.568,-.023],[.064,.067,.056]);
  }
  const shell=group(torsoLook,'lord-kraken-back-tidewheel',[0,.85,-.345]);spin.push({o:shell,axis:'z',amount:-.74});
  ring(shell,'trim',[0,0,-.02],.259,.029);ring(shell,'body',[0,0,-.035],.225,.053);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ell(shell,'jewel',[Math.cos(a)*.177,Math.sin(a)*.177,-.065],[.035,.049,.029]);}
  badge(torsoLook,.286,.498,.335);
 }else if(boss==='bear'){
  for(const sign of [-1,1]){
   const x=sign*.449;
   ell(headLook,'body',[x,.398,-.025],[.164,.184,.126]);
   block(headLook,'trim',[x,.411,.072],.111,.058,18);
   ring(headLook,'ink',[x,.412,.107],.074,.019);
   block(headLook,'jewel',[x,.411,.110],.046,.022,16);
  }
  const gauges=group(torsoLook,'lord-bear-regulator',[-.56,.82,-.085]);spin.push({o:gauges,axis:'z',amount:.82});
  block(gauges,'trim',[0,0,0],.185,.084,16);block(gauges,'ink',[0,0,.05],.149,.021);
  block(gauges,'ivory',[0,0,.065],.117,.011);
  stroke(gauges,'body',[[0,-.024,.076],[0,0,.076],[.079,.052,.076]],.013);
  box(torsoLook,'body',[0,.86,-.46],[.61,.42,.15]);
  for(const side of [-1,1])for(let n=0;n<4;n++)ring(torsoLook,'trim',[side*.228,.76+n*.062,-.548],.066,.011);
  badge(torsoLook,.307,.843,.375);
 }else{
  const moon=group(torsoLook,'lord-moonbook-arc',[-.54,1.68,-.25]);spin.push({o:moon,axis:'z',amount:.34});
  ring(moon,'trim',[0,0,0],.409,.053,Math.PI*1.42,.60);
  ring(moon,'ivory',[0,0,.039],.340,.035,Math.PI*1.34,.72);
  ell(moon,'jewel',[-.365,-.093,.046],[.065,.071,.058]);
  box(torsoLook,'trim',[-.309,1.02,-.327],[.29,.38,.107],[-.19,.27,.24]);
  box(torsoLook,'ivory',[-.312,1.03,-.389],[.23,.30,.031],[-.19,.27,.24]);
  for(let n=0;n<3;n++)box(torsoLook,'body',[-.441,1.068-n*.079,-.374],[.107,.031,.036],[0,0,.19]);
  badge(torsoLook,-.282,.91,.267);
 }
 for(const [host,mats] of stored)for(const [slot,pieces] of mats){
  const merged=mergeGeometries(pieces,false);
  for(const part of pieces)part.dispose();
  if(merged){merged.computeBoundingSphere();const mesh=new T.Mesh(merged,shade[slot]);mesh.name='lord-'+boss+'-'+slot;host.add(mesh);finished.push(mesh);}
 }
 stored.clear();
 function update({phase=0,active=false,reduced=false}={}){
  const t=at(phase),arc=active&&!reduced?Math.sin(Math.PI*t)**2:0;
  for(const {o,axis,amount} of spin)o.rotation[axis]=arc*amount;
 }
 let dead=false;
 function dispose(){
  if(dead)return;dead=true;
  for(const g of rigs)g.removeFromParent();
  for(const f of finished)f.geometry.dispose();
  for(const m of Object.values(shade))m.dispose();
 }
 return {id:boss,motif,drawBatches:finished.length,update,dispose};
}
