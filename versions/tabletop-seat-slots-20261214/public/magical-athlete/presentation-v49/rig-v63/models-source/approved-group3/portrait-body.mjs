import {T,E,K,mat} from './anatomy.mjs';import {solid,eye,pair,stroke,hair} from './portrait-heads.mjs';import {surface} from './surfaces.mjs';import {grip,gripHuman} from './role-refinements.mjs';
const sides=[-1,1],find=(m,n)=>m.root.getObjectByName(n);
function remove(m,re){const list=[];m.root.traverse(o=>{if(re.test(o.name))list.push(o);});for(const o of list)o.removeFromParent();}
function paint(mesh,color,type='skin'){mesh.material=surface(type,color);mesh.userData.surface=type;}
function stripes(mesh,{colors=['#228b43','#e45da7'],vertical=true}={}){
 const n=128,data=new Uint8Array(n*n*4),a=colors.map(c=>new T.Color(c).convertLinearToSRGB());for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=Math.floor(vertical?(x/n*8+y/n*2):(y/n*7))%2,c=a[k],i=(x+y*n)*4;data[i]=Math.round(c.r*255);data[i+1]=Math.round(c.g*255);data[i+2]=Math.round(c.b*255);data[i+3]=255;}
 const tex=new T.DataTexture(data,n,n);tex.name='环绕整件衣料的条纹';tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;mesh.geometry=mesh.geometry.clone();mesh.geometry.deleteAttribute('color');const material=surface('cloth','white').clone();material.map=tex;material.vertexColors=false;mesh.material=material;mesh.userData.surface='cloth';
}
function shortJacket(m,bottom=.93){m.root.traverse(o=>{if(o.isMesh&&o.name.includes('受力褶皱的开襟衣服')){o.geometry=o.geometry.clone();const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,1.94-(1.94-p.getY(i))*(1.94-bottom)/1.80);o.geometry.computeVertexNormals();}});remove(m,/衣襟双层滚边/);}
function thickBand(m,points,width=.17){const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),n=56,section=[[-.5,-.35],[-.42,-.5],[.42,-.5],[.5,-.35],[.5,.35],[.42,.5],[-.42,.5],[-.5,.35]],positions=[],indices=[],uv=[];for(let i=0;i<=n;i++){const q=curve.getPoint(i/n),t=curve.getTangent(i/n),wide=new T.Vector3().crossVectors(t,new T.Vector3(0,0,1)).normalize(),normal=new T.Vector3().crossVectors(t,wide).normalize();for(let j=0;j<8;j++){const [x,z]=section[j];positions.push(...q.clone().addScaledVector(wide,x*width).addScaledVector(normal,z*.04));uv.push(j/8,i/n);if(i<n){const a=i*8+j,b=i*8+(j+1)%8;indices.push(a,b,a+8,b,b+8,a+8);}}}for(let j=1;j<7;j++)indices.push(0,j+1,j,n*8,n*8+j,n*8+j+1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return m.mesh(m.root,g,'yellow','有圆角截面、内外侧与端面的完整黄带');}
function blimp(m,stage){m.root.rotation.y=-Math.PI/2;for(const side of sides)m.ell(m.root,[0,1.25+side*.43,-1.13],[.075,.28,.37],'grey','与气囊尾根相连的垂直尾鳍');const cloud=find(m,'尾部排气云');cloud.clear();for(let i=0;i<18;i++){const a=i*2.39996,r=.35+.18*Math.sin(i*.7);m.ell(cloud,[Math.cos(a)*r,Math.sin(a)*r,-.12-(i%3)*.10],[.20,.22,.24],i%3?'#eae6c2':'#e77b26','推进尾云的完整蓬松体积');}for(const side of sides)stroke(m,m.root,[[side*.12,1.36,1.45],[side*.14,1.40,1.44],[side*.18,1.38,1.43]],.004,'#525a62','受风的眼部皱褶');}
function rebuildBanana(m,stage){
 m.root.clear();m.joints={};m.headSpecs=[];m.portraitHeads=[];
 m.tube(m.root,[[-.70,.45,0],[-.30,.58,0],[.10,.94,0],[.40,1.47,-.02],[.44,1.77,-.03]],[.08,.20,.235,.15,.030],['yellow'],'弯曲而有完整背腹的连续香蕉体');
 m.ell(m.root,[.44,1.79,-.03],[.09,.04,.08],'ink','完整黑蕉蒂');m.ell(m.root,[-.78,.43,-.02],[.055,.07,.07],'ink','香蕉尾端黑蒂');
 solid(m,m.root,[E([.43,1.08,.0],[.16,.15,.18]),K([.46,1.08,.02],[.60,.99,.025],.052)],'yellow','与蕉体相连的侧面鼻端',44,.035);
 for(const side of sides){const g=new T.Group();g.position.set(.37,1.25,side*.19);g.rotation.y=side<0?Math.PI:0;m.root.add(g);eye(m,g,{x:0,y:0,z:0,rx:.048,ry:.067,depth:.022,c:'yellow',gaze:.25,stage});stroke(m,g,[[-.09,-.23,.015],[-.05,-.20,.04],[.015,-.22,.045]],.008,'#8a652d','侧面柔和嘴线');}
 for(let i=0;i<4;i++){const angle=i*Math.PI/2+.3;m.tube(m.root,[[-.43,.34,.02],[-.43+Math.cos(angle)*.25,.12,Math.sin(angle)*.23],[-.43+Math.cos(angle)*.53,.035,Math.sin(angle)*.48]],[.075,.09,.008],['#a88232'],'有完整厚度的展开蕉皮');}
 if(stage>=5)for(const side of sides)stroke(m,m.root,[[-.67,.49,side*.16],[-.20,.78,side*.20],[.22,1.20,side*.17],[.43,1.70,side*.05]],.0045,'#d6b71d','随香蕉体弯曲的分瓣棱线');m.inventory.push('香蕉果体与正反两侧面部均为立体重塑');
}
function rebuildBaby(m,stage){
 const neck=find(m,'颈褶');neck.clear();m.portraitHeads=[neck];m.headSpecs=[{parent:neck}];
 solid(m,neck,[E([0,.02,-.025],[.30,.16,.25]),E([0,.47,-.05],[.57,.57,.43]),E([-.28,.71,-.055],[.31,.32,.39]),E([.28,.71,-.055],[.31,.32,.39])],'#d370b6','宽方圆角大头与真实后脑',62,.09);
 for(const side of sides){m.ell(neck,[side*.585,.43,-.015],[.060,.11,.068],'#d370b6','巨婴真实耳廓');eye(m,neck,{x:side*.115,y:.43,z:.386,rx:.043,ry:.040,depth:.021,lid:.55,c:'#d370b6',stage});}
 m.ell(neck,[0,.275,.42],[.025,.022,.025],'#c5599e','小小的婴儿鼻');m.ell(neck,[0,.13,.45],[.115,.075,.040],'orange','卡面橙色奶嘴挡片');m.ring(neck,[0,.13,.496],.046,.009,'navy','蓝色奶嘴环');
 if(stage>=5){stroke(m,neck,[[-.25,.29,.36],[-.22,.20,.40],[-.13,.17,.43]],.004,'#b94c97','奶嘴旁的面颊肉褶');stroke(m,neck,[[.25,.29,.36],[.22,.20,.40],[.13,.17,.43]],.004,'#b94c97','奶嘴旁的面颊肉褶');}const hip=find(m,'坐姿骨盆');hip.scale.x=1.08;
}
function cheer(m,stage){
 remove(m,/大紫鼻|笑口|^牙$|精修眼组|上扬的黄色眉毛/);
 pair(m,m.root,{spacing:.12,y:1.69,z:.345,rx:.125,ry:.15,depth:.070,c:'#e9502d',gaze:.12,stage});
 m.ell(m.root,[0,1.39,.48],[.435,.37,.30],'#8b3fa4','与口鼻根相连的巨大紫鼻');m.ell(m.root,[0,.98,.40],[.31,.13,.10],'ink','花球生物的宽笑口');
 for(let i=0;i<4;i++)m.ell(m.root,[(i-1.5)*.115,.965,.494],[.057,.045,.028],'white','宽笑口下排圆牙');for(const side of sides)for(let i=0;i<5;i++)hair(m,m.root,[[side*.14,1.82,.35],[side*(.21+i*.03),1.88,.33],[side*(.29+i*.03),1.83,.30]],.009,'yellow','醒目的黄色眉毛');
}
function gunk(m,stage){
 remove(m,/精修眼组|垂长嘴|^舌$/);pair(m,m.root,{spacing:.084,y:1.42,z:.225,rx:.048,ry:.057,depth:.025,lid:.85,c:'lime',stage});m.ell(m.root,[0,1.08,.27],[.073,.17,.035],'#30262a','黏液怪细长的张口');m.ell(m.root,[0,.96,.300],[.043,.055,.015],'red','口内小红舌');m.root.traverse(o=>{if(o.isMesh&&/黏液|滴流|胶体|流动/.test(o.name))paint(o,'#8eaa36','wet');});
}
function snail(m,stage){m.root.rotation.y=Math.PI/2;for(const side of sides){const ball=find(m,'触角眼');}const list=[];m.root.traverse(o=>{if(/触角眼|眼柄上的瞳孔/.test(o.name))list.push(o);});list.forEach(o=>o.removeFromParent());for(const side of sides){m.ell(m.root,[side*.19,1.28,.79],[.074,.10,.058],'white','立体条纹触角眼');for(let j=0;j<6;j++){const angle=(j-2.5)*.24,points=[];for(let i=0;i<=16;i++){const t=-.9+i/16*1.8;points.push([side*.19+Math.sin(angle+t*.3)*.066,1.28+t*.082,.79+Math.cos(angle+t*.3)*.058]);}stroke(m,m.root,points,.004,'ink','沿眼球弯曲的条纹');}}}
function egg(m,stage){
 const inner=find(m,'内部生物颈肩');inner.clear();m.headSpecs=[{parent:inner}];m.portraitHeads=[inner];solid(m,inner,[E([0,-.19,0],[.28,.26,.21]),E([0,.015,.04],[.20,.20,.19])],'#b7c597','壳内完整绿皮小生物',44,.05);
 m.ell(inner,[0,-.025,.22],[.105,.11,.095],'red','壳内醒目的红球鼻');for(const side of sides){m.ell(inner,[side*.13,.09,.12],[.055,.06,.033],'white','壳内生物眼白');m.ell(inner,[side*.13,.09,.15],[.012,.03,.006],'ink','壳内眼瞳');}
 const cap=new T.Group();cap.position.set(0,.28,-.015);inner.add(cap);m.mesh(cap,new T.CylinderGeometry(.19,.26,.18,48),'navy','完整蓝色变形帽');m.ell(cap,[0,-.09,0],[.33,.022,.25],'navy','变形帽完整帽檐');for(const side of sides)eye(m,cap,{x:side*.10,y:.02,z:.212,rx:.065,ry:.072,depth:.018,spiral:true,c:'navy',stage});
 const top=find(m,'上蛋壳铰接');for(let i=0;i<10;i++){const a=i/10*Math.PI*2;m.ell(top,[Math.cos(a)*.60,.025,Math.sin(a)*.52],[.08,.025,.07],'white','上壳边缘的内衬分块');}
}
function inchworm(m,stage){
 remove(m,/连续绒虫脊体|顺着体表弯曲的成束绒毛|腹面小足|腹节软褶/);
 const path=[];for(let i=0;i<14;i++)path.push([Math.sin(i*.50)*.32,.30+Math.sin(i*.75)**2*.80,(i-6.5)*.19]);m.tube(m.root,path,[.19,.19,.19,.19],['blue','purple'],'连接所有节体的完整脊体');
 for(let i=0;i<14;i++){const p=[Math.sin(i*.50)*.32,.30+Math.sin(i*.75)**2*.80,(i-6.5)*.19],c=i%2?'purple':'blue';const g=new T.Group();g.position.fromArray(p);m.root.add(g);solid(m,g,[E([0,0,0],[.23,.245,.23]),E([.12,.05,.02],[.16,.17,.16]),E([-.10,-.025,-.04],[.17,.18,.17])],c,'有腹面和背面的蓬松节体',38,.04);m.fur(g,[0,.0,0],[.23,.245,.23],c,35);if(i%2)for(const side of sides)m.ell(g,[side*.15,-.17,.025],[.075,.095,.09],c,'腹面承重小足');}
 m.root.rotation.y=1.24;
}
function giant(m){
 const spine=find(m,'巨人完整脊柱'),neck=find(m,'巨人颈部');for(const node of spine.children){if(node===neck)continue;if(node.isBone&&node.name.startsWith('巨人肩'))node.position.y+=.85;else if(node.isMesh&&/完整腹腰/.test(node.name)){node.geometry=node.geometry.clone();const p=node.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*1.26);node.geometry.computeVertexNormals();}else if(/蝶结|领尖/.test(node.name))node.position.y+=.75;}
 const bow=spine.children.filter(o=>o.type==='Group');for(const b of bow)if(b.children.some(c=>/蝶结/.test(c.name)))b.position.y+=.75;neck.position.y=3.70;
 m.pose=()=>{spine.rotation.set(Math.PI,0,0);neck.rotation.set(0,0,0);for(const side of sides)grip(m,find(m,'巨人肩'+side),find(m,'巨人肘'+side),find(m,'巨人手'+side),[side*.85,1.55,.15],[side*.15,0,1]);};
 m.root.userData.giantAnatomyReason='长躯干使同一巨人在髋部前屈后，头部能接近地面；卡牌相机从巨人背后观看弯下的本人正脸。';
}
function shellCloth(m,parent,color,{bottom=.90,top=1.86,asymmetric=false}={}){
 const count=88,rows=30,p=[],uv=[],ix=[];for(let layer=0;layer<2;layer++)for(let y=0;y<=rows;y++)for(let i=0;i<=count;i++){const a=i/count*Math.PI*2,t=y/rows,upper=top+(asymmetric?.25*Math.cos(a):0),height=T.MathUtils.lerp(bottom,upper,t),r=(.38+.07*Math.sin(t*Math.PI)+.012*Math.sin(a*11+t*3))-(layer?.030:0);p.push(Math.sin(a)*r,height,Math.cos(a)*r);uv.push(i/count,t);if(y<rows&&i<count){const n=layer*(rows+1)*(count+1)+y*(count+1)+i;if(layer)ix.push(n,n+count+1,n+1,n+1,n+count+1,n+count+2);else ix.push(n,n+1,n+count+1,n+1,n+count+2,n+count+1);}}
 const offset=(rows+1)*(count+1);for(const row of [0,rows])for(let i=0;i<count;i++){const a=row*(count+1)+i,b=a+offset;ix.push(a,b,a+1,a+1,b,b+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return m.mesh(parent,g,color,'包绕胸背并有内外表面的单肩白袍');
}
function fish(m,stage){
 remove(m,/精修眼组/);for(const side of sides){const g=new T.Group();g.position.set(side*.35,1.10,.24);g.rotation.y=side*Math.PI/2;m.root.add(g);eye(m,g,{x:0,y:0,z:0,rx:.088,ry:.046,depth:.025,lid:.90,c:'lime',stage});}m.root.rotation.y=1.12;
}
export function reshapeBody(m,stage){
 switch(m.kind){
 case 'alchemist':remove(m,/有节段的炼金杆/);for(const [x,height]of [[.44,2.75],[.55,2.60]])m.line(m.root,[[x,1.35,.52],[x+.025,2.10,.50],[x+.06,height,.46]],.023,'orange','并排持握的完整炼金杆');gripHuman(m,1,[.47,1.92,.54]);gripHuman(m,-1,[-.38,1.51,.50],'open');break;
 case 'banana':rebuildBanana(m,stage);break;
 case 'baba':{const roof=find(m,'屋底骨盆');let n=0;roof.traverse(o=>{if(o.name==='坡屋面'){o.rotation.z=(n++===0?1:-1)*.53;}});for(const side of sides){const z=side*.48,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.61,.58,z, .61,.58,z, 0,1.00,z, -.61,.58,z+side*.025, .61,.58,z+side*.025, 0,1.00,z+side*.025],3));g.setIndex([0,1,2,5,4,3,0,3,4,0,4,1,1,4,5,1,5,2,2,5,3,2,3,0]);g.computeVertexNormals();const wall=m.mesh(roof,g,'yellow','与坡屋面闭合的完整山墙');wall.material=wall.material.clone();wall.material.side=T.DoubleSide;}m.root.rotation.y=-.90;break;}
 case 'blimp':blimp(m,stage);break;
 case 'centaur':m.root.rotation.y=1.12;m.pose=()=>{find(m,'马髋-0.34-0.7').rotation.x=1.10;find(m,'马膝-0.34-0.7').rotation.x=-.25;};break;
 case 'cheerleader':cheer(m,stage);break;
 case 'copycat':for(const side of sides){const cat=find(m,'完整蓝猫'+side);cat.scale.x=1.08;cat.scale.y=.85;const head=find(m,'猫头'+side);head.scale.set(1.04,1.18,1.04);}break;
 case 'dicemonger':{const board=find(m,'独立骰子陈列架');board.position.x=.22;find(m,'脊柱').rotation.z=.08;gripHuman(m,-1,[-.29,1.84,.60]);gripHuman(m,1,[.69,1.84,.60]);break;}
 case 'duelist':for(const side of sides){find(m,side<0?'左髋':'右髋').scale.y=.76;find(m,side<0?'左踝':'右踝').scale.y=1/.76;}find(m,'骨盆').position.y-=.21;break;
 case 'egg':egg(m,stage);break;
 case 'flipflop':remove(m,/有宽度的柔软带状器官/);for(const side of sides)thickBand(m,[[side*.50,.30,.45],[side*.30,.86,.49],[side*.16,1.42,.30]]);m.root.scale.y=.88;break;
 case 'gunk':gunk(m,stage);break;
 case 'heckler':remove(m,/背部鳞脊/);for(let i=0;i<9;i++)hair(m,find(m,'脊柱'),[[0,.77,-.17],[.03,.64-i*.055,-.30],[.10,.52-i*.055,-.32]],.023,'yellow','从后颅延伸到背部的黄鬃');break;
 case 'hugebaby':rebuildBaby(m,stage);break;
 case 'inchworm':inchworm(m,stage);break;
 case 'lackey':solid(m,find(m,'脊柱'),[E([0,.65,-.40],[.55,.67,.68]),E([0,1.00,-.43],[.46,.43,.54])],'pink','包覆完整胸背的驼背衣袍',58,.07);m.root.rotation.y=.77;break;
 case 'legs':giant(m);break;
 case 'loser':snail(m,stage);break;
 case 'magician':shortJacket(m);break;
 case 'mastermind':for(const side of sides){const collar=m.box(find(m,'脊柱'),[side*.32,.82,.02],[.28,.50,.12],'green','围绕完整颈肩的高绿翻领');collar.rotation.z=side*.48;}break;
 case 'mouth':{const body=find(m,'口角与口腔躯体');body.scale.y=1.10;break;}
 case 'rocket':{const rocket=find(m,'双臂抱持的完整火箭');rocket.scale.x=rocket.scale.z=1.17;break;}
 case 'romantic':shortJacket(m);break;
 case 'sisyphus':{remove(m,/有厚度、肩部和受力褶皱的开襟衣服|有翻折厚度的翻领|衣襟双层滚边|包身布褶/);shellCloth(m,m.root,'white',{asymmetric:true});const rock=find(m,'完整岩石质量体'),holder=m.joint(m.root,'独立巨石挂点',rock.position.toArray());holder.userData.prop=true;holder.add(rock);rock.position.set(0,0,0);m.pose=()=>{holder.position.set(-1.60,.68,-.42);for(const side of sides){find(m,side<0?'左肩':'右肩').rotation.set(0,0,side*2.10);find(m,side<0?'左肘':'右肘').rotation.set(0,0,side*.13);}};break;}
 case 'skipper':{const hull=find(m,'有内舱与船底的船壳');hull.geometry=hull.geometry.clone();const p=hull.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(.92-.10*p.getZ(i)/1.5));hull.geometry.computeVertexNormals();break;}
 case 'suckerfish':fish(m,stage);break;
 }
 if(stage>=6){
  const palette={copycat:{'#77bcd7':'#679dca'},genius:{'#77bcd7':'#6a9fca','#dd5eae':'#d332aa'},leaptoad:{'#77bcd7':'#6caed3'},romantic:{'#dd5eae':'#d64dac'},alchemist:{'#21833e':'#087932'},hugebaby:{'#dd5eae':'#cd62ac','#d370b6':'#cd62ac'}}[m.kind];if(palette)m.root.traverse(o=>{if(!o.isMesh)return;const recolor=material=>{const next=palette['#'+material.color.getHexString()];if(!next)return material;const clone=material.clone();clone.color.set(next);return clone;};o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material);});
  m.root.traverse(o=>{if(!o.isMesh)return;if(m.kind==='party'&&/胸廓与背部肌肉|开襟衣服/.test(o.name))stripes(o);if(m.kind==='thirdwheel'&&o.name==='胸廓与背部肌肉')stripes(o,{colors:['#e9539c','#c62e39'],vertical:false});if(m.kind==='twin'&&o.name==='胸廓与背部肌肉'&&o.material.vertexColors)stripes(o,{colors:['#252529','#fff4df'],vertical:false});
   for(const material of Array.isArray(o.material)?o.material:[o.material]){if(material.normalMap&&/cloth/.test(material.name)){o.material=material.clone();o.material.normalScale.set(.28,.28);}}
  });
 }
}
