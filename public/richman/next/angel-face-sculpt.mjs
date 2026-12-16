/**
 * v1.9J: original sculpted Angel faces, installed on an already duplicated
 * v1.5 hero only. Replaces the formerly shared oval opening/teeth/tongue
 * template with four low-relief contours. The authored expression_mouth and
 * blink/gaze pivots (and their animated bindings) are never renamed or moved.
 */
const profiles=Object.freeze([
 {id:'courier',width:.091,top:[.007,.006,.001,.004,.011],bottom:[.005,-.014,-.019,-.012,.009],lip:'#5D2936',z:.013},
 {id:'fox',width:.108,top:[.008,.015,.022,.042,.047],bottom:[.006,-.019,-.032,-.021,.045],lip:'#592639',z:.015},
 {id:'pilot',width:.074,top:[.009,.005,.000,.005,.009],bottom:[.007,-.007,-.009,-.007,.007],lip:'#25263D',z:.012},
 {id:'garden',width:.061,top:[.001,.003,.005,.008,.013],bottom:[-.001,-.009,-.013,-.007,.011],lip:'#673343',z:.013}
]);
export const ANGEL_FACE_PROFILES=Object.freeze(profiles.map(({id})=>id));
const pattern=(x)=>new RegExp('^'+x+'[._]?[0-9]*$');
function find(parent,name){let out;const re=pattern(name);parent.traverse(n=>{if(!out&&re.test(n.name))out=n;});return out;}
const clamp=t=>Math.max(0,Math.min(1,t));
function curveY(ys,u){
 const f=clamp(u)*4,i=Math.min(3,Math.floor(f)),q=f-i;
 const [a,b,c,d]=[ys[Math.max(0,i-1)],ys[i],ys[i+1],ys[Math.min(4,i+2)]];
 // Catmull-Rom interpolates the hand-shaped keys without a visibly faceted mouth.
 return .5*((2*b)+(-a+c)*q+(2*a-5*b+4*c-d)*q*q+(-a+3*b-3*c+d)*q*q*q);
}
function relief(T,width,upper,lower,z,range=[-1,1]){
 const vertices=[],index=[],n=16;
 for(let i=0;i<=n;i++){
  const s=i/n,x=range[0]+s*(range[1]-range[0]),v=(x+1)/2;
  const y1=curveY(upper,v),y2=Math.min(y1-.0006,curveY(lower,v));
  // Rounded against face: corners recede into the cheeks, with a real closed
  // profile and back wall, rather than an oversized coplanar colored card.
  const surface=z-.012*x*x;
  vertices.push(width*x,y1,surface,width*x,y2,surface-.001,
    width*x,y1,surface-.018,width*x,y2,surface-.018);
  if(i===0)index.push(0,1,2,2,1,3);
  if(i===n){const a=4*i;index.push(a,a+2,a+1,a+2,a+3,a+1);}
  else{
   const a=4*i,b=a+4;
   index.push(a,a+1,b,b,a+1,b+1,a+2,b+2,a+3,b+2,b+3,a+3,
    a,b,a+2,b,b+2,a+2,a+1,a+3,b+1,b+1,a+3,b+3);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index);g.computeVertexNormals();return g;
}
const no=()=>({applied:false,id:null,mouth:null,visor:false,dispose(){}});
export function applyAngelFaceSculpt(T,object,{avatar=0}={}){
 const p=profiles[avatar];
 if(!object?.isObject3D||!p)return no();
 const mouth=find(object,'expression_mouth');
 if(!mouth||mouth.getObjectByName('angel_face_sculpt'))return no();
 const oldMouth=mouth.children.filter(n=>n.isMesh&&/^(mouth_aperture|shaded_tongue|small_visible_smile_teeth)[._]?[0-9]*$/.test(n.name));
 if(oldMouth.length!==3)return no();
 const restored=new Map(),groups=[],geos=new Set(),mats=new Set();
 const hide=n=>{restored.set(n,n.visible);n.visible=false;};
 const group=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);groups.push(g);return g;};
 const material=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.57,metalness:.01,...extra});mats.add(m);return m;};
 const cont=(parent,geo,m,name)=>{const x=new T.Mesh(geo,m);x.name=name;geos.add(geo);parent.add(x);return x;};
 const sculpt=group(mouth,'angel_face_sculpt');
 sculpt.userData.profile=p.id;
 for(const n of oldMouth)hide(n);
 const lip=material(p.lip);
 cont(sculpt,relief(T,p.width,p.top,p.bottom,p.z),lip,'carved_'+p.id+'_opening');
 if(avatar===1){
  const tooth=material('#FAECCF');
  cont(sculpt,relief(T,p.width,[.015,.010,.018,.027,.035],[.008,.004,.010,.017,.030],.018,[.10,.64]),tooth,'single_side_tooth');
  const warm=material('#C05D78');
  cont(sculpt,relief(T,p.width,[.001,-.014,-.019,-.012,.001],[-.003,-.020,-.030,-.017,-.002],.017,[-.36,.40]),warm,'low_fox_tongue');
 }else if(avatar===0){
  const lighter=material('#AA5360');
  cont(sculpt,relief(T,p.width,[.008,-.015,-.013,-.009,.003],[.002,-.018,-.017,-.013,-.001],.016,[-.55,.40]),lighter,'fold_of_courier_lip');
 }else if(avatar===2){
  const indicator=material('#A2DED7',{emissive:0x5a9b96,emissiveIntensity:.19});
  cont(sculpt,relief(T,p.width,[.009,.003,.000,.003,.009],[.007,-.000,-.004,-.000,.007],.015,[-.42,.42]),indicator,'signal_arc');
 }else{
  const lighter=material('#B36B78');
  cont(sculpt,relief(T,p.width,[.000,.001,.006,.009,.016],[-.001,-.002,.002,.004,.013],.015,[-.54,.50]),lighter,'garden_soft_lip_highlight');
 }
 let visor=false;
 if(avatar===2){
  const eyes=[];
  object.traverse(n=>{if(/^actuated_eye_[+-]?[0-9]+(?:[._][0-9]+)?$/.test(n.name))eyes.push(n);});
  const hood=find(object,'front_visor_aluminum_housing');
  if(hood&&eyes.length===2&&eyes.every(n=>n.children.some(child=>/^gaze_[+-]?[0-9]+(?:[._][0-9]+)?$/.test(child.name)))){
   const frame=material('#223751',{metalness:.34,roughness:.42}),edge=material('#618E95',{metalness:.23,roughness:.45});
   const diode=material('#AEE5D8',{emissive:0x539488,emissiveIntensity:.24});
   for(const eye of eyes){
    const gaze=eye.children.find(ch=>/^gaze_/.test(ch.name));
    for(const old of [...eye.children,...gaze.children])if(old.isMesh)hide(old);
    const inset=group(eye,'angel_visor_recess');
    // Eye pivot front is z≈.478, existing visor sits behind near z=.435,
    // edge is z≈.48. Every lens/optic component remains under z=.49.
    const bore=cont(inset,new T.SphereGeometry(1,14,8),frame,'beveled_eye_cowl');
    bore.position.z=-.018;bore.scale.set(.086,.051,.013);
    const rim=cont(inset,new T.TorusGeometry(1,.085,8,18),edge,'recessed_visor_rim');
    rim.position.z=-.009;rim.scale.set(.059,.033,.023);
    const optics=group(gaze,'angel_visor_optics');
    const lamp=cont(optics,new T.SphereGeometry(1,14,8),diode,'frosted_indicator_lens');
    lamp.position.z=-.039;lamp.scale.set(.042,.022,.013);
    visor=true;
   }
  }
 }
 let disposed=false;
 function dispose(){
  if(disposed)return;disposed=true;
  for(const g of groups)g.removeFromParent();
  for(const [n,v] of restored)n.visible=v;
  for(const g of geos)g.dispose();for(const m of mats)m.dispose();
 }
 return {applied:true,id:p.id,mouth,visor,dispose};
}
