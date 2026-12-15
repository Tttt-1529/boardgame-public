import {Creature,T,E,K,C,mat} from './anatomy.mjs';
import {surface,ensureUV,classify} from './surfaces.mjs';
const color=(c,t=.2)=>{const value=new T.Color(C[c]??c);return (t<0?value.multiplyScalar(1+t):value.lerp(new T.Color('#fff2d9'),t)).getStyle();};
const profiles={
 alchemist:{muzzle:.12,nose:'pink',teeth:false},coach:{muzzle:.34,width:.31,teeth:true,lid:.42},
 copycat:{teeth:false,muzzle:.035},duelist:{muzzle:.09,lid:.65},genius:{width:.34,muzzle:.24,lid:.1},
 heckler:{open:.14,fangs:true,width:.33,muzzle:.15},hypnotist:{open:.11,fangs:true,teeth:false},
 lackey:{muzzle:.32,lid:.8,teeth:false},legs:{muzzle:.26,width:.27,lid:.45},
 mastermind:{muzzle:.24,lid:.9,teeth:false},party:{muzzle:.18,nose:'blue',teeth:false,lid:.1},
 rocket:{muzzle:.10,nose:'green',teeth:false},romantic:{muzzle:.38,width:.29,fangs:true,lid:.4},
 scoocher:{muzzle:.22,lid:.95,teeth:true},skipper:{muzzle:.31,lid:.35,teeth:false},
 thirdwheel:{muzzle:.33,lid:.65,teeth:false},twin:{muzzle:.30,fangs:true},
 leaptoad:{muzzle:.18,width:.37,open:.11,lid:0},stickler:{muzzle:.10,lid:1.0,teeth:false},
};
const tinySphere=new T.SphereGeometry(1,20,14),mediumSphere=new T.SphereGeometry(1,32,20),fullSphere=new T.SphereGeometry(1,40,28);
export class SculptedCreature extends Creature{
 static revision=3;
 constructor(id,name){super(id,name);this.revision=SculptedCreature.revision;this.kind=id.startsWith('twin-')?'twin':id;this.headSpecs=[];this.root.userData.refinementRound=this.revision;}
 mesh(parent,g,c,name,p=[0,0,0]){const mesh=super.mesh(parent,g,c,name,p);ensureUV(g);mesh.userData.surface=classify(name,this.kind);mesh.userData.refinementRound=this.revision;if(this.revision>=3)mesh.material=surface(mesh.userData.surface,c);return mesh;}
 ell(parent,p,r,c,name){const size=Math.max(...r),mesh=this.mesh(parent,size<.045?tinySphere:size<.15?mediumSphere:fullSphere,c,name,p);mesh.scale.fromArray(r);return mesh;}
 line(parent,points,r,c,name){const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),length=curve.getLength(),mesh=this.mesh(parent,new T.TubeGeometry(curve,Math.max(12,Math.min(96,Math.ceil(length*40))),r,r<.009?6:10,false),c,name);for(const [i,p]of [points[0],points.at(-1)].entries())this.ell(parent,p,[r,r,r],c,name+'端'+i);return mesh;}
 tube(parent,points,radii,colors,name){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n=Math.max(16,Math.min(112,Math.ceil(path.getLength()*30))),max=Math.max(...radii),k=max<.045?10:max<.14?16:28,frames=path.computeFrenetFrames(n,false),positions=[],ix=[],uv=[],g=new T.BufferGeometry();
  for(let i=0;i<=n;i++){const u=i/n*(radii.length-1),a=Math.floor(u),r=T.MathUtils.lerp(radii[a],radii[Math.min(a+1,radii.length-1)],u-a),q=path.getPoint(i/n);for(let j=0;j<=k;j++){const t=j/k*Math.PI*2,w=q.clone().addScaledVector(frames.normals[i],Math.cos(t)*r).addScaledVector(frames.binormals[i],Math.sin(t)*r);positions.push(...w);uv.push(j/k,i/n);if(i<n&&j<k){const o=i*(k+1)+j;ix.push(o,o+1,o+k+1,o+1,o+k+2,o+k+1);}}}
  const cap=positions.length/3;positions.push(...path.getPoint(0),...path.getPoint(1));uv.push(.5,0,.5,1);for(let j=0;j<k;j++)ix.push(cap,j+1,j,cap+1,n*(k+1)+j,n*(k+1)+j+1);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();for(let i=0;i<n;i++)g.addGroup(i*k*6,k*6,Math.floor(i/(n/10))%colors.length);g.addGroup(n*k*6,k*6,0);const mesh=this.mesh(parent,g,colors[0],name);mesh.material=colors.map(c=>this.revision>=3?surface(classify(name,this.kind),c):mat(c));return mesh;
 }
 face(parent,options={}){
  const a={color:'yellow',muzzle:.1,width:.27,height:.31,nose:null,teeth:true,lid:0,spacing:.15,open:.065,...options,...profiles[this.kind]};
  const {width:w,height:h,muzzle:z,color:c}=a,mouthZ=.32+z*1.35;
  this.organic(parent,[E([0,.055,-.025],[w,h,.245]),E([-.14,-.07,.11],[w*.58,.17,.19]),E([.14,-.07,.11],[w*.58,.17,.19]),E([0,-.115,.15+z*.35],[w*.78,.145,.16+z])],c,'精修颅骨、咬肌与有转折的吻颚',52,.075,[E([0,-.105,mouthZ],[w*.66,a.open,.10])]);
  this.ell(parent,[0,-.104,mouthZ-.055],[w*.64,a.open*.95,.08],'#382430','有深度的口腔内壁');
  this.line(parent,[[-w*.60,-.105,mouthZ+.015],[0,-.13-a.open*.35,mouthZ+.05],[w*.60,-.105,mouthZ+.015]],.012,color(c,-.08),'柔软下唇轮廓');
  if(a.teeth){for(let i=0;i<6;i++){const x=(i-2.5)*w*.19,depth=mouthZ+.03+Math.cos((i-2.5)*.32)*.018;if(a.fangs){const tooth=this.mesh(parent,new T.ConeGeometry(w*.075,.10,12),'white','弯牙弓上的尖牙',[x,-.09,depth]);tooth.rotation.z=Math.PI;}else{const tooth=this.box(parent,[x,-.075,depth],[w*.175,.058,.05],'white','嵌入牙龈的牙齿',.008);tooth.rotation.y=-x*.6;}}}
  if(a.open>.09)this.ell(parent,[0,-.13-a.open*.25,mouthZ+.01],[w*.32,.028,.04],'#d75b60','口内舌体');
  this.eyes(parent,{spacing:a.spacing,y:.16,z:.225,size:this.kind==='party'?.086:.077,lid:a.lid,color:c});
  if(a.nose){if(['lackey','mastermind','skipper','thirdwheel'].includes(this.kind)){this.tube(parent,[[0,.055,mouthZ-.08],[0,.02,mouthZ+.10],[.035,-.02,mouthZ+.20]],[w*.37,w*.33,.028],[a.nose],'从鼻梁延伸的尖长鼻');}else this.ell(parent,[0,.007,mouthZ+.04],[w*.40,.095,.105],a.nose,'有鼻翼转折的立体鼻端');
   for(const side of [-1,1])this.ell(parent,[side*w*.20,-.018,mouthZ+.123],[.014,.009,.006],color(a.nose,-.3),'小鼻孔');}
  if(!['copycat','coach','romantic','twin','leaptoad','hypnotist','thirdwheel'].includes(this.kind))for(const side of [-1,1]){this.organic(parent,[E([side*w,.025,-.025],[.068,.115,.06]),E([side*(w+.02),.035,.01],[.044,.073,.04])],c,'有耳轮与耳根的耳廓',32,.025);this.ell(parent,[side*(w+.015),.03,.045],[.025,.052,.012],color(c,-.13),'耳内软组织');}
  this.headSpecs.push({parent,...a,mouthZ});
 }
 eyes(parent,options={}){
  for(const g of [...parent.children])if(g.name==='精修眼组')g.removeFromParent();
  const group=new T.Group();group.name='精修眼组';parent.add(group);
  const {spacing=.16,y=.14,z=.255,size=.078,lid=0,color:c='yellow',spiral=false,socket=true}=options;
  for(const side of [-1,1]){
   const x=side*spacing;if(socket)this.ell(group,[x,y,z-size*.40],[size*1.34,size*1.30,size*.95],c,'连接眼窝的眼座');
   this.ell(group,[x,y,z],[size,size*1.15,size*.66],'white','湿润眼白');
   const irisX=x+.006,irisY=y-.009;
   if(!spiral){this.ell(group,[irisX,irisY,z+size*.61],[size*.40,size*.64,size*.10],'#282632','有弧度的瞳孔');this.ell(group,[irisX+.018,irisY+.024,z+size*.72],[size*.13,size*.17,size*.04],'white','眼球小高光');}
   const points=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI;points.push([x+Math.cos(a)*size*1.04,y+Math.sin(a)*size*1.14,z+size*.22]);}this.line(group,points,.009,c,'贴眼球的上眼睑边缘');
   if(lid>0){const g=new T.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*Math.min(.60,.33+lid*.26)),cap=this.mesh(group,g,c,'自然包住眼球的上眼睑',[x,y,z]);cap.scale.set(size*1.04,size*1.18,size*.72);cap.rotation.x=-.03;}
   if(spiral){const points=[];for(let i=0;i<100;i++){const a=i*.27,r=size*.82*(1-i/108);points.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z+size*.72]);}this.line(group,points,.006,'ink','真正螺旋虹膜');}
  }
 }
 hand(parent,c='yellow',gesture='open',scale=1){
  for(const child of [...parent.children])if(child.name==='精修手掌组')child.removeFromParent();
  const g=new T.Group();g.name='精修手掌组';g.scale.setScalar(scale);parent.add(g);
  this.organic(g,[E([0,-.055,.0],[.097,.12,.057]),E([-.065,-.025,.015],[.064,.085,.060])],c,'有掌丘的完整手掌',32,.035);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.047,len=[.17,.205,.19,.145][i],curl=gesture==='grip'||gesture==='point'&&i!==0;
   const points=curl?[[x,-.11,.0],[x,-.17,.052],[x,-.15,.12],[x,-.09,.12]]:[[x,-.105,0],[x*1.04,-.12-len*.42,.013],[x*1.08,-.12-len*.82,.023],[x*1.12,-.12-len,.035]];
   this.tube(g,points,[.026,.027,.023,.017],[c],'有指节转折的手指');
   const tip=points.at(-1);if(!curl)this.ell(g,[tip[0],tip[1]+.025,tip[2]-.015],[.015,.024,.006],color(c,.22),'柔和指甲');
   this.line(g,[[x-.016,-.125,.038],[x,-.128,.046],[x+.016,-.125,.038]],.0025,color(c,-.12),'掌指关节细褶');
  }
  this.tube(g,[[-.07,-.04,.025],[-.13,-.07,.055],[-.14,-.13,.09],[-.10,-.17,.11]],[.037,.035,.029,.021],[c],'对掌拇指');return g;
 }
 foot(parent,c='ink',scale=1){
  this.organic(parent,[E([0,-.018,.07],[.132*scale,.095*scale,.225*scale]),E([0,.065,-.035],[.105*scale,.15*scale,.13*scale])],c,'有鞋楦转折的完整鞋面',38,.045);
  const sole=this.box(parent,[0,-.079*scale,.065*scale],[.256*scale,.035*scale,.425*scale],color(c,-.10),'贴地外底',.035*scale);
  for(const side of [-1,1])this.line(parent,[[side*.10*scale,-.05*scale,-.08*scale],[side*.125*scale,-.05*scale,.12*scale],[side*.085*scale,-.05*scale,.25*scale]],.004*scale,color(c,.12),'鞋面与鞋底接缝');return sole;
 }
 coat(parent,c='blue',length=.9){
  const points=[[.34,1.04-length],[.45,1.12],[.465,1.52],[.40,1.94],[.37,1.94],[.435,1.52],[.42,1.12],[.31,1.04-length]].map(p=>new T.Vector2(...p));
  const g=new T.LatheGeometry(new T.SplineCurve(points).getPoints(96),96,.36,Math.PI*2-.72),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),fold=Math.sin(a*9+y*1.4)*.009*(1.6-y)*Math.max(0,Math.sin(a)**2);p.setXYZ(i,x+Math.sin(a)*fold,y,z+Math.cos(a)*fold);}
  g.computeVertexNormals();this.mesh(parent,g,c,'有厚度、肩部和受力褶皱的开襟衣服');
  for(const side of [-1,1]){
   const lap=this.box(parent,[side*.225,1.72,.36],[.15,.36,.05],c,'有翻折厚度的翻领');lap.rotation.z=side*.32;
   this.line(parent,[[side*.125,.98-length,.32],[side*.15,1.05,.39],[side*.18,1.45,.40],[side*.28,1.84,.31]],.007,color(c,.12),'衣襟双层滚边');
  }
 }
 fur(parent,p,r,c,count=55){
  const positions=[],indices=[],up=new T.Vector3(0,1,0);let n=0;
  for(let i=0;i<count*4;i++){
   const a=i*2.39996,b=Math.acos(1-2*(i+.5)/(count*4)),normal=new T.Vector3(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)),base=new T.Vector3(p[0]+normal.x*r[0],p[1]+normal.y*r[1],p[2]+normal.z*r[2]),tangent=new T.Vector3().crossVectors(normal,Math.abs(normal.y)>.9?new T.Vector3(1,0,0):up).normalize(),bitangent=new T.Vector3().crossVectors(normal,tangent),len=.035+.035*(.5+.5*Math.sin(i*13.5)),width=.007;
   for(let k=0;k<3;k++){const u=k/2,q=base.clone().addScaledVector(normal,len*u).addScaledVector(bitangent,-len*.45*u*u);for(const side of [-1,1])positions.push(...q.clone().addScaledVector(tangent,side*width*(1-u*.96)));if(k<2){const o=n+k*2;indices.push(o,o+1,o+2,o+1,o+3,o+2);}}
   n+=6;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();const mesh=this.mesh(parent,g,c,'顺着体表弯曲的成束绒毛');mesh.material=mesh.material.clone();mesh.material.side=T.DoubleSide;return mesh;
 }
 finish(){this.root.userData.refinement='解剖与表情、角色细节、材质三轮';return super.finish();}
}
