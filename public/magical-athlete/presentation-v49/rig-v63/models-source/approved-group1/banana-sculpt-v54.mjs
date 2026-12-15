import {Creature} from './anatomy.mjs';import {surface} from './surfaces.mjs';import {T,FRAME,point,part,stroke,contour,horizontalSkin,surfaceDepth,leaf,addShowcase} from './artwork-volume.mjs';
// Camera-space landmarks measured on the current card. Depth is authored in 3D.
export const BANANA_ROWS=[
 [43,208,214,.035],[48,196,216,.065],[55,193,219,.09],[65,184,221,.125],
 [75,177,224,.15],[85,170,225,.17],[95,163,226,.185],[105,156,227,.20],
 [115,145,227,.21],[125,132,227,.22],[135,115,227,.22],[145,95,227,.215],
 [150,82,224,.205],[153,74,205,.20],[156,65,198,.195],[160,53,194,.19],
 [164,43,187,.18],[166,41,161,.175],[169,39,170,.17],[173,37,182,.165],
 [176,36,177,.155],[181,35,165,.145],[185,34,152,.135],[189,38,142,.12],
 [193,44,128,.10],[197,50,109,.08],[201,58,84,.05],[203,66,73,.018],
];
export function sculptBanana(role){const m=new Creature(role.id,role.name);m.kind=role.id;m.portraitHeads=[];m.headSpecs=[];m.polishChanges=[];const fruit=m.joint(m.root,'完整蕉体骨架');const body=part(m,fruit,horizontalSkin(BANANA_ROWS),'#ffdf09','连续蕉体：背弧、腹弧与嘴吻同一网格');body.userData.anatomicalCore=true;contour(m,body,.008);
 for(const side of [-1,1]){const ink=(points,color='#383224',r=.006)=>stroke(m,fruit,points.map(([u,v])=>[u,v,side*(surfaceDepth(BANANA_ROWS,u,v)+.004)]),color,r);
  ink([[208,46],[208,66],[204,88],[195,111],[181,132],[165,148],[145,160],[122,169],[106,173]],'#5e5023',.0055);
  ink([[39,174],[57,173],[76,172]],'#625323',.005);ink([[40,168],[49,165]],'#625323',.005);
  ink([[200,133],[197,130],[192,130],[187,133],[184,138],[184,144],[187,148],[192,148],[197,147]],'#4e4428',.0065);
  ink([[205,93],[209,89],[213,89],[216,91]],'#51482a',.006);
  const eye=new T.Group();eye.name='长在蕉体侧面的眼睛'+side;eye.position.copy(point(211,103,side*(surfaceDepth(BANANA_ROWS,211,103)+.014)));eye.rotation.z=-.34;if(side<0)eye.rotation.y=Math.PI;fruit.add(eye);
  const white=part(m,eye,new T.SphereGeometry(1,40,28),'#fffef7','侧面完整眼球','eye');white.scale.set(.036,.060,.021);contour(m,white,.15);
  const pupil=part(m,eye,new T.SphereGeometry(1,28,20),'#24251f','偏右上方的瞳孔','eye');pupil.scale.set(.015,.027,.007);pupil.position.set(.012,.014,.020);
 }
 const hat=new T.Group();hat.name='小黑帽与蕉蒂连接';hat.position.copy(point(203,43,.0));hat.rotation.z=.18;fruit.add(hat);const brim=part(m,hat,new T.SphereGeometry(1,40,24),'#20221d','完整黑帽檐','cloth');brim.scale.set(.22,.020,.14);const crown=part(m,hat,new T.SphereGeometry(1,40,24),'#20221d','软黑帽冠','cloth');crown.position.set(-.01,.076,0);crown.scale.set(.145,.094,.105);const fold=part(m,hat,new T.SphereGeometry(1,32,24),'#20221d','帽冠偏斜的软折','cloth');fold.position.set(.020,.13,0);fold.scale.set(.070,.055,.075);
 const tip=part(m,fruit,new T.SphereGeometry(1,32,24),'#26251e','连接果肉的黑色尾蒂','skin',point(31,181));tip.scale.set(.045,.083,.105);tip.rotation.z=-.15;
 const feet=[
 {name:'后左蕉皮支点',z:-.11,leg:[[72,195],[69,202],[64,206]],poly:[[41,207],[51,204],[63,206],[72,208],[79,215],[63,215],[51,211]]},
 {name:'中左蕉皮支点',z:.13,leg:[[119,193],[106,205],[97,208]],poly:[[88,209],[97,207],[109,210],[115,216],[101,216],[90,214]]},
 {name:'中右蕉皮支点',z:-.15,leg:[[137,188],[154,198],[141,211]],poly:[[132,213],[143,209],[153,210],[166,216],[153,217],[138,217]]},
 {name:'前右蕉皮支点',z:.15,leg:[[147,184],[165,199],[179,213]],poly:[[176,214],[188,206],[201,202],[211,204],[206,209],[195,216],[181,219]]},
 ];
 for(const f of feet){const root=m.joint(m.root,f.name);const pts=f.leg.map(([u,v])=>point(u,v,f.z)),curve=new T.CatmullRomCurve3(pts);const leg=part(m,root,new T.TubeGeometry(curve,32,.019,10,false),'#f4d729','从果体长出的完整蕉皮腿');contour(m,leg,.005);leaf(m,root,f.poly,f.z);stroke(m,root,f.poly.slice(0,4).map(([u,v])=>[u+1,v+1,f.z+.025]),'#61552a',.004);}
 // A fifth folded peel is visible behind the forward foot in the card.
 stroke(m,m.root,[[136,190,-.12],[162,195,-.19],[175,201,-.19]],'#c7a427',.018);leaf(m,m.root,[[174,201],[184,190],[198,187],[204,190],[198,199],[189,203]],-.19,.018);
 const pivot=point(108,190,0);fruit.position.copy(pivot);for(const child of fruit.children)child.position.sub(pivot);for(const f of feet){const b=m.root.getObjectByName(f.name),p=point(...f.leg[0],f.z);b.position.copy(p);for(const child of b.children)child.position.sub(p);}addShowcase(m,128,221);m.root.userData.cardFit={version:'v54',frame:FRAME,authoredDepth:true,originalImageTexture:false,changes:['完整蕉体重新建模，取消独立圆鼻','按卡面位置重建眼睛、嘴线、小黑帽及四个蕉皮支点','连续皮肤具有完整前后截面，背侧也有果皮生长线'],exactMatchAccepted:false};m.root.userData.cardFidelity={version:'v54',changes:m.root.userData.cardFit.changes,pixelExactAccepted:false};m.root.userData.skill=role.text;m.root.userData.polish={plan:{detail:'蕉体、脸部和蕉皮支点按卡面整体重塑。',rule:'超越导致绊倒的公开结果确认后显示滑行弧；预览仅为演示。'}};m.inventory=['同一闭合蕉体的背腹和嘴吻','两侧有根眼座','真实立体黑帽与尾蒂','四个蕉皮腿支点与后侧折皮'];m.finish();return m;}
