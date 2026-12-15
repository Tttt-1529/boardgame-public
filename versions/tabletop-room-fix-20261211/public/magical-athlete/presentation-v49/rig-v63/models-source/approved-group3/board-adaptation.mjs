import * as T from '../vendor/three.module.min.js';
export const TILE={width:1.54,depth:1.90,top:0,spacing:1.69,soilWidth:1.58,soilDepth:1.97};
export const PROFILES={
 hugebaby:{width:TILE.width*.97,note:'补足坐姿胸腹、臀部及尿布的前后体积，突出不与他人同格的技能特征。',support:'坐姿与脚掌',rule:'起点可共格；起点以外按原规则将同格者放到身后一格，放置不算移动。复制能力例外仍由原规则判断，不用模型碰撞代替结算。'},
 hypnotist:{width:1.13,note:'低重心盘蛇；尾端怀表保留伸展空间，不用怀表决定身体大小。',support:'蛇腹盘躯',rule:'传送他人到自身格；必须允许同格显示，怀表不构成额外占格。'},
 inchworm:{width:1.17,note:'保留低矮双拱虫体；补足能接地的成对腹足。',support:'成对腹足',rule:'其他选手最终主要移动骰为1时触发，动画不可根据中间重掷结果提前泄露结算。'},
 lackey:{width:1.20,note:'宽而佝偻的袍体，以袍下两只真实脚掌落地。',support:'两只脚掌',rule:'其他选手最终主要移动骰为6时前进2；不提前跟随中间骰点。'},
 leaptoad:{width:1.15,note:'新增双后足落地、前肢收拢的待机；卡牌仍保留伸展飞跃。',support:'两只后足趾垫',rule:'前后移动均跳过被占用格，飞跃不改变逻辑落点。'},
 legs:{height:4.20,note:'保留巨人高度；以双鞋定位，不因高头和长臂越界而缩成普通身高。',support:'双红鞋',rule:'可选择固定主要移动5，仍受主要移动加减影响；不把长腿解释为多格占地。'},
 loser:{width:1.19,note:'完整厚螺壳立在低矮腹足上，小花不参与身体定尺。',support:'蜗牛腹足',rule:'回合开始独自末位得1分；表情与体量不暗示额外移动能力。'},
 magician:{height:1.80,note:'以象形身体的真实高度定尺，帽子、骰子和魔杖允许局部伸出格沿。',support:'双鞋',rule:'自身最多重掷两次；道具与星光不构成额外实体占格。'}
};
function ignored(o){for(let p=o;p;p=p.parent)if(p.userData.showcaseEffect||p.userData.effect||p.userData.prop||p.userData.outlineShell||p.userData.lineOnly||p.userData.boardMetricExcluded||p.geometry?.type==='TubeGeometry')return true;return false;}
const propName=/怀表|链环|链条|表链|手杖|卷柄|魔杖|高帽|骰|花茎|花瓣|花蕊|小花白|星光/;
export function bodyMesh(o){return o.isMesh&&!ignored(o)&&!propName.test(o.name);}
export function meshBounds(root,predicate=bodyMesh){root.updateMatrixWorld(true);const b=new T.Box3(),v=new T.Vector3();root.traverse(o=>{if(!o.isMesh||!predicate(o))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){o.getVertexPosition(i,v);b.expandByPoint(v.applyMatrix4(o.matrixWorld));}});return b;}
function supportMesh(id,o){if(!bodyMesh(o))return false;return ({hugebaby:/脚|脚掌|尿布|胸腹背部/,hypnotist:/连续|蛇|盘躯/,inchworm:/真实尺蠖腹足/,lackey:/完整跟班脚掌/,leaptoad:/近侧完整后腿|远侧完整后腿/,legs:/完整鞋底的巨人红鞋/,loser:/蜗牛承重身体/,magician:/鞋|脚/}[id]).test(o.name);}
function depthWarp(m){
 m.root.updateMatrixWorld(true);const snapshots=[];m.root.traverse(o=>{if(o===m.root||o.userData.showcaseEffect||o.userData.effect)return;for(let p=o.parent;p&&p!==m.root;p=p.parent)if(p.userData.showcaseEffect||p.userData.effect)return;snapshots.push({o,world:o.matrixWorld.clone()});});
 const points=[];for(const {o,world}of snapshots)if(bodyMesh(o)){const a=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<a.count;i++)points.push(v.fromBufferAttribute(a,i).applyMatrix4(world).clone());}
 const width=meshBounds(m.root).getSize(new T.Vector3()).x,target=width*(TILE.depth*.94)/(TILE.width*.97),blend=y=>{const t=T.MathUtils.clamp((y-.72)/.88,0,1);return t*t*(3-2*t);},factor=(y,lower)=>T.MathUtils.lerp(lower,1.85,blend(y));
 let low=1.85,high=4;for(let k=0;k<30;k++){const a=(low+high)/2;let z0=Infinity,z1=-Infinity;for(const p of points){const z=p.z*factor(p.y,a);z0=Math.min(z0,z);z1=Math.max(z1,z);}if(z1-z0<target)low=a;else high=a;}const lower=(low+high)/2,warp=p=>p.setZ(p.z*factor(p.y,lower)),worlds=new Map([[m.root,m.root.matrixWorld.clone()]]);let xyError=0;
 for(const {o,world}of snapshots){const desired=world.clone(),origin=warp(new T.Vector3().setFromMatrixPosition(world));desired.setPosition(origin);worlds.set(o,desired);const parent=worlds.get(o.parent)??o.parent.matrixWorld,local=parent.clone().invert().multiply(desired);local.decompose(o.position,o.quaternion,o.scale);
  if(!o.isMesh)continue;const g=o.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,inv=desired.clone().invert(),normalWorld=new T.Matrix3().getNormalMatrix(world),normalBack=new T.Matrix3().getNormalMatrix(desired).invert();
  for(let i=0;i<p.count;i++){const a=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(world),b=warp(a.clone()),normal=new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(normalWorld).normalize(),f=factor(a.y,lower),eps=.00001,df=(factor(a.y+eps,lower)-factor(a.y-eps,lower))/(2*eps);normal.set(normal.x,normal.y-a.z*df/f*normal.z,normal.z/f).applyMatrix3(normalBack).normalize();xyError=Math.max(xyError,Math.abs(a.x-b.x),Math.abs(a.y-b.y));b.applyMatrix4(inv);p.setXYZ(i,...b);n.setXYZ(i,...normal);}
  p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();g.userData.boardDepthSculpt={lowerFactor:lower,headFactor:1.85,frontXYUnchanged:true};o.geometry=g;
 }
 m.root.updateMatrixWorld(true);m.rest.clear();m.finish();m.root.userData.boardDepthSculpt={method:'smooth anatomical depth deformation baked into vertices and pivots',lowerFactor:lower,headFactor:1.85,targetNativeDepth:target,frontXYMaxError:xyError};
}
function wormFeet(m){
 const feet=[];m.root.updateMatrixWorld(true);const target=meshBounds(m.root,o=>bodyMesh(o)&&/连续绒虫体/.test(o.name)).min.y-.025;
 m.root.traverse(o=>{if(o.isMesh&&/^成对的真实尺蠖腹足$/.test(o.name))feet.push(o);});
 feet.forEach((foot,k)=>{foot.name+='_'+k;const path=foot.geometry.userData.path,rootY=path?.[0]?.[1]??meshBounds(foot).max.y;for(const o of [foot,...foot.children.filter(c=>c.isMesh)]){if(o!==foot)o.name=foot.name+'立体轮廓';o.geometry=o.geometry.clone();const g=o.geometry,a=g.attributes.position,b=a.clone(),world=o.matrixWorld,inv=world.clone().invert(),box=meshBounds(o,x=>x===o),ratio=(rootY-target)/Math.max(.00001,rootY-box.min.y);for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(world);v.y=rootY+(v.y-rootY)*ratio;v.applyMatrix4(inv);b.setXYZ(i,...v);}const temp=g.clone();temp.setAttribute('position',b);temp.computeVertexNormals();g.morphAttributes.position=[b];g.morphAttributes.normal=[temp.attributes.normal.clone()];g.morphTargetsRelative=false;o.updateMorphTargets();o.morphTargetInfluences[0]=1;g.userData.boardSupportMorph=true;temp.dispose();}});
 const prior=m.applyPose.bind(m);m.applyPose=mode=>{prior(mode);for(const f of feet)for(const o of [f,...f.children.filter(c=>c.isMesh)])o.morphTargetInfluences[0]=mode==='card'?0:1;m.root.updateMatrixWorld(true);};m.pose??=()=>{};
}
function frogRest(m){
 const names=['近侧完整后腿','远侧完整后腿','展开的完整近侧前肢'],original=names.map(n=>({b:m.joints[n],p:m.joints[n].position.clone(),q:m.joints[n].quaternion.clone()}));
 original[0].b.rotation.z+=.72;original[1].b.rotation.z+=.58;original[2].b.rotation.z+=1.00;m.root.updateMatrixWorld(true);
 const levels=original.slice(0,2).map(({b})=>meshBounds(b).min.y),floor=Math.min(...levels);original.slice(0,2).forEach(({b},i)=>b.position.y+=floor-levels[i]);
 m.pose=()=>{for(const {b,p,q}of original){b.position.copy(p);b.quaternion.copy(q);}};m.rest.clear();m.finish();
}
export function adaptBoard(m){
 const id=m.kind,p=PROFILES[id];m.root.traverse(o=>{if(o.geometry?.type==='TubeGeometry')o.userData.boardMetricExcluded=true;});if(id==='hugebaby')depthWarp(m);if(id==='inchworm')wormFeet(m);if(id==='leaptoad')frogRest(m);m.applyPose('natural');
 const native=meshBounds(m.root),support=meshBounds(m.root,o=>supportMesh(id,o));if(support.isEmpty())throw Error(id+' no anatomical ground support');const s=p.height?p.height/native.getSize(new T.Vector3()).y:p.width/native.getSize(new T.Vector3()).x;
 const anchor=support.getCenter(new T.Vector3());anchor.y=support.min.y;m.root.scale.setScalar(s);m.root.position.copy(anchor).multiplyScalar(-s);m.root.updateMatrixWorld(true);
 const world=meshBounds(m.root),ground=meshBounds(m.root,o=>supportMesh(id,o));m.root.userData.boardPlacement={version:'v61',units:'classic-v37 board scene units',tile:TILE,scale:s,nativeAnchor:anchor.toArray(),bounds:{min:world.min.toArray(),max:world.max.toArray()},supportBounds:{min:ground.min.toArray(),max:ground.max.toArray()},widthRatio:world.getSize(new T.Vector3()).x/TILE.width,depthRatio:world.getSize(new T.Vector3()).z/TILE.depth,height:world.getSize(new T.Vector3()).y,support:p.support,note:p.note,rule:p.rule,usesLegacyActorScale:false,logicalCells:1,scaleAndPoseAreArtInference:true};
 m.root.userData.cardFit.rootTransformAware=true;return m;
}
