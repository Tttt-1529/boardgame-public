/**
 * Original Angel Island ownership wearables. The procedural pieces are separate
 * rigid children of the animated torso or trolley; none of the GLB material,
 * geometry, bones or clips are edited. Each pawn owns its own material objects.
 */
const validColor=/^#[0-9a-f]{6}$/i;
const find=(o,name)=>{
 const prefix=name.replaceAll(' ','_');let hit;
 o.traverse(n=>{const key=n.name.replaceAll(' ','_');if(!hit&&(key===prefix||new RegExp('^'+prefix+'[._]?[0-9]+$').test(key)))hit=n;});
 return hit;
};
function strip(T,rx,rz,height,angle1,angle2,center,tilt=0){
 const positions=[],indices=[],n=Math.ceil((angle2-angle1)*9);
 for(let i=0;i<=n;i++){
  const a=angle1+(angle2-angle1)*i/n,x=Math.sin(a)*rx+center[0],z=Math.cos(a)*rz+center[2];
  for(const e of [-1,1])positions.push(x,center[1]+Math.sin(a)*tilt+e*height*.5,z);
  if(i<n){const q=i*2;indices.push(q,q+2,q+1,q+1,q+2,q+3);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function mesh(T,g,m,group,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);group.add(o);return o;
}
const offsets=[[[0,0]],[[-1,0],[1,0]],[[0,.85],[-1,-.67],[1,-.67]],[[-1,.75],[1,.75],[-1,-.75],[1,-.75]]];
export function applyAngelSeatCostume(T,object,{avatar=0,color='#D6C37A',seatIndex=0}={}){
 const id=Number.isInteger(avatar)?avatar:0,seat=Number.isInteger(seatIndex)?((seatIndex%4)+4)%4:0;
 if(!validColor.test(color))color='#D6C37A';
 const torso=find(object,'pivot_performance')??object;
 const trolley=id===2?find(object,'pivot trolley'):null;
 const group=new T.Group();group.name='angel_seat_wearable';group.userData.color=color.toLowerCase();group.userData.seatIndex=seat;
 (trolley??torso).add(group);
 const make=(hex)=>new T.MeshBasicMaterial({color:hex,side:T.DoubleSide,toneMapped:false});
 const dark=make('#19243A'),light=make('#FCF8E8'),owner=make(color);
 // Explicit canvas-independent glyph. A dark disk makes the pips readable on all hues.
 function badge(x,y,z,back=false,scale=1){
  const b=new T.Group();b.name='seat_mark_'+(seat+1);b.position.set(x,y,z);b.rotation.y=back?Math.PI:0;b.scale.setScalar(scale);group.add(b);
  mesh(T,new T.CircleGeometry(.106,22),light,b);mesh(T,new T.CircleGeometry(.092,22),dark,b,0,0,.0013);
  for(const [xx,yy] of offsets[seat])mesh(T,new T.CircleGeometry(.0185,10),light,b,xx*.041,yy*.043,.0026);
 }
 function band(rx,rz,h,y,a,b,tilt=0,z=0){
  mesh(T,strip(T,rx,rz,h+.050,a,b,[0,y,z],tilt),dark,group);
  mesh(T,strip(T,rx+.003,rz+.003,h,a,b,[0,y,z],tilt),owner,group);
 }
 if(id===0){
  // Shoulder to shoulder sailor's open tabard; no face or satchel recolor.
  band(.364,.317,.190,1.430,-Math.PI,Math.PI,.114);
  badge(-.075,1.407,.339);badge(.018,1.435,-.337,true);
 }else if(id===1){
  // The scout's broad reversible sash sits below the fixed camera accessory.
  band(.435,.351,.212,.555,-Math.PI,Math.PI,-.092);
  badge(-.066,.553,.365);badge(.028,.554,-.368,true);
 }else if(id===2&&trolley){
  // Unlit two-sided racing identification plate, paired with wheel-hub swatches.
  for(const sign of [-1,1]){
   mesh(T,new T.BoxGeometry(1.22,.182,.037),dark,group,0,.045,sign*.480);
   mesh(T,new T.BoxGeometry(1.14,.125,.013),owner,group,0,.046,sign*.504);
   badge(0,.047,sign*.514,sign<0,.69);
   for(const z of [-.227,.227]){
    const m=mesh(T,new T.CircleGeometry(.098,22),dark,group,sign*.695,-.053,z);m.rotation.y=Math.PI*.5;
    const n=mesh(T,new T.CircleGeometry(.070,19),owner,group,sign*.700,-.053,z);n.rotation.y=m.rotation.y;
   }
  }
 }else if(id===2){
  // Defensive fallback if a different exporter omits the trolley pivot.
  band(.501,.372,.198,.777,-Math.PI,Math.PI);badge(0,.775,.396);badge(0,.775,-.395,true);
 }else{
  // Flared obi above her pleated skirt; does not cover the flower/handheld parasol.
  band(.387,.352,.207,.682,-Math.PI,Math.PI,.045,-.018);
  badge(0,.690,.351);badge(0,.670,-.390,true);
 }
 let disposed=false;
 return ()=>{if(disposed)return;disposed=true;group.removeFromParent();group.traverse(n=>n.geometry?.dispose());dark.dispose();light.dispose();owner.dispose();group.clear();};
}
