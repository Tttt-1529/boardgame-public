import {closedLock,surfaceLine,projectedLine} from './detail-sculpting.mjs';
import {Creature} from './anatomy.mjs';
import {sweptSurface} from './controlled-surfaces.mjs';
import {ensureUV} from './surfaces.mjs';
import {T,FRAME,point,part,stroke,contour,horizontalSkin,surfaceDepth,addShowcase} from './artwork-volume.mjs';
const RED='#d71e25',ORANGE='#f47115',WHITE='#fffdf3',INK='#302a24';
const HORSE=[[60,91,106,.10],[64,77,118,.27],[74,59,127,.39],[88,51,143,.44],[103,61,167,.45],[122,74,190,.44],[141,91,193,.40],[159,111,187,.32],[174,129,174,.19],[178,147,160,.07]];
const CHEST=[[78,182,211,.12],[86,165,224,.22],[103,164,233,.29],[123,169,233,.29],[144,175,218,.25],[157,185,205,.14],[161,193,197,.035]];
const HEAD=[[30,220,225,.035],[34,211,232,.085],[42,209,233,.12],[48,208,236,.13],[52,208,241,.13],[56,209,238,.13],[60,208,235,.13],[66,209,236,.12],[72,210,234,.12],[76,211,230,.11],[86,205,221,.13],[92,200,211,.12]];
function skin(m,parent,rows,color,name,z=0,type='skin'){const g=horizontalSkin(rows,80,128);g.translate(0,0,z);const mesh=part(m,parent,g,color,name,type);contour(m,mesh,.006);return mesh;}
function sweep(m,parent,pixels,radii,color,name,flatten=.8,type='skin'){const g=sweptSurface(pixels.map(p=>point(...p).toArray()),radii,{around:40,along:96,flatten}),mesh=part(m,parent,g,color,name,type);contour(m,mesh,.005);return mesh;}
function rebase(group,p){group.position.copy(p);for(const c of group.children)c.position.sub(p);}
function hoof(m,parent,poly,z){const shape=new T.Shape();poly.forEach(([u,v],i)=>{const p=point(u,v);if(i)shape.lineTo(p.x,p.y);else shape.moveTo(p.x,p.y);});shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3});g.translate(0,0,z-.08);const o=part(m,parent,g,'#f1db24','具有蹄底与后跟的金黄蹄','leather');contour(m,o,.005);}
export function sculptCentaur(role){const m=new Creature(role.id,role.name);m.kind=role.id;m.portraitHeads=[];m.headSpecs=[];m.polishChanges=[];
 const pelvis=m.joint(m.root,'完整马身骨盆');skin(m,pelvis,HORSE,RED,'高抬后躯和饱满胸腹的完整马身',-.11,'fur');
 // Four independently articulated limbs; the lifted pair have their own rear depth.
 for(const [name,pts,radii,poly,z]of [
 ['后侧抬起的左后腿',[[69,107,-.27],[61,124,-.29],[48,132,-.26]],[.10,.09,.07],[[44,130],[46,145],[58,142],[62,138],[51,133]],-.26],
 ['抬起的右后腿',[[65,89,.06],[53,88,.08],[39,111,.13],[30,122,.14]],[.13,.11,.10,.08],[[24,110],[18,132],[32,133],[35,127],[39,121],[34,113]],.14],
 ['远侧落地前腿',[[161,158,-.25],[145,183,-.24],[125,207,-.21]],[.12,.105,.09],[[121,211],[121,224],[141,225],[142,222],[133,212]],-.21],
 ['近侧落地前腿',[[172,150,.10],[173,168,.16],[173,189,.19],[184,219,.24]],[.08,.13,.11,.10],[[184,221],[187,229],[209,229],[208,225],[199,218]],.24]]){
  const leg=m.joint(pelvis,name);sweep(m,leg,pts,radii,RED,name+'连续皮肤',.9,'fur');hoof(m,leg,poly,z);rebase(leg,point(...pts[0]));
 }
 // Tail and mane are closed oval-section hair masses, with strand lines on both sides.
 const tail=m.joint(pelvis,'上扬卷尾根');const tailPath=[[53,89,0],[34,88,.03],[20,77,.04],[17,57,.03],[26,40,.03],[45,33,.02],[63,33,.02],[76,42,.02],[79,54,.01],[74,65,0]];
 sweep(m,tail,tailPath,[.055,.10,.13,.14,.13,.12,.11,.085,.03],WHITE,'完整回卷的白色长尾',.78,'fur');
 for(const side of [-1,1])for(let j=0;j<5;j++){const path=tailPath.slice(1,-1).map(([u,v,z],i)=>[u+(j-2)*1.7,v+(j-2)*1.9,z+side*(.10+Math.sin(i/7*Math.PI)*.04)]);stroke(m,tail,path,INK,.004);}
 rebase(tail,point(57,90,0));
 const trunk=m.joint(pelvis,'人形脊柱胸廓');skin(m,trunk,CHEST,ORANGE,'连入马胸的完整橙色人身',.14);
 const head=m.joint(trunk,'有颈椎连接的人形头颅');skin(m,head,HEAD,ORANGE,'后脑额头长鼻与下颌的完整头部',.14);
 // Elfin ear is a thick organic pointed volume, not an image triangle.
 const earRows=[[34,189,190,.015],[36,190,197,.045],[40,191,205,.075],[45,194,206,.085],[51,196,202,.045],[54,198,200,.01]];skin(m,head,earRows,ORANGE,'厚实尖耳廓',.26);stroke(m,head,[[192,38,.31],[199,40,.36],[201,45,.36]],INK,.007);
 for(const path of [[[222,41],[226,42],[229,40]],[[222,47],[226,48],[229,46]],[[222,58],[227,59],[232,57]],[[215,63],[221,66],[228,66]],[[216,70],[222,73],[229,73]]])stroke(m,head,path.map(([u,v])=>[u,v,.14+surfaceDepth(HEAD,u,v)+.01]),INK,.006);
 const mane=m.joint(trunk,'向后流动的完整白鬃');sweep(m,mane,[[226,27,.15],[215,30,.16],[206,42,.22],[204,60,.28],[195,74,.42],[177,79,.45],[156,77,.46],[137,72,.47],[122,74,.47],[119,83,.47],[128,84,.47]],[.055,.10,.15,.13,.12,.11,.10,.09,.08,.04],WHITE,'连接后脑颈背的风中白鬃',.80,'fur');
 for(let j=0;j<3;j++){const shift=(j-1)*3.0;closedLock(m,mane,[[213,37,.29+j*.015],[208,55,.39+j*.015],[199,73+shift,.52+j*.012],[180,80+shift,.56+j*.010],[160,77+shift,.56+j*.010],[140,72+shift,.56+j*.010],[124,77+shift,.54+j*.012]],[.020,.032,.040,.037,.033,.022,.003],WHITE,'顺风波浪白鬃的独立发束'+j,.75);}
 const maneTargets=mane.children.filter(o=>o.isMesh&&!o.userData.outlineShell);for(const side of [-1,1])for(const path of [[[213,35],[209,54],[202,71],[189,80],[174,83],[156,80],[140,75],[127,77]],[[208,42],[204,63],[196,78],[181,85],[161,83],[141,77],[126,80]],[[209,52],[205,70],[194,83],[176,88],[155,85],[137,79]]])projectedLine(m,mane,maneTargets,path,{color:INK,radius:.0055,side});
 const fringe=skin(m,head,[[24,217,221,.02],[25,214,226,.065],[28,210,231,.10],[32,207,234,.10],[35,206,232,.07],[39,207,210,.025]],WHITE,'包覆头顶的白色额发',.18,'fur');stroke(m,head,[[212,35,.29],[216,31,.30],[219,28,.29]],INK,.004);
 // Crossed arms have shoulder/elbow/hand masses at different depths.
 for(const [name,pts,rs]of [['后侧交叉手臂',[[174,95,.27],[173,121,.36],[190,117,.45],[223,105,.51]],[.10,.115,.11,.065]],['近侧交叉手臂',[[223,94,.26],[230,120,.40],[230,128,.50],[211,122,.56],[190,104,.57]],[.10,.13,.12,.10,.075]]]){const arm=m.joint(trunk,name);sweep(m,arm,pts,rs,ORANGE,name+'完整肩肘腕');rebase(arm,point(...pts[0]));}
 const hand=skin(m,trunk,[[96,208,216,.025],[98,208,226,.055],[101,208,230,.055],[105,208,231,.06],[108,210,228,.05],[111,214,223,.025]],ORANGE,'搭在上臂上的完整四指手',.53);for(let j=0;j<3;j++)closedLock(m,trunk,[[211,100+j*3,.57],[219,99+j*3,.59],[226,100+j*3,.59],[229,102+j*3,.57]],[.018,.022,.020,.006],ORANGE,'搭臂手指的完整指节'+j,.9,'skin');
 for(let j=0;j<3;j++)stroke(m,trunk,[[212,101+j*3,.620],[221,100+j*3,.625],[228,102+j*3,.620]],INK,.005);for(const [u,v]of [[192,145]]){const n=part(m,trunk,new T.SphereGeometry(.012,20,16),INK,'腹部肚脐','skin',point(u,v,.40));}
 stroke(m,pelvis,[[68,113,.25],[88,129,.32],[108,133,.33],[121,128,.31]],INK,.008);
 rebase(head,point(210,82,.14));rebase(mane,point(213,42,.03));rebase(trunk,point(190,153,.14));rebase(pelvis,point(139,129,0));
 addShowcase(m,125,240);m.root.userData.cardFit={version:'v55',frame:FRAME,authoredDepth:true,originalImageTexture:false,changes:['重塑高抬后躯的红色完整马身与四蹄卡面站姿','橙色胸腹、人形长鼻、交叉双臂重新分配体积与前后层次','鬃毛加入粗细渐变的波浪实体发束，搭臂手指具真实指节，近侧马腿根部过渡更自然'],exactMatchAccepted:false};m.root.userData.cardFidelity={version:'v55',changes:m.root.userData.cardFit.changes,pixelExactAccepted:false};m.root.userData.skill=role.text;m.root.userData.polish={plan:{detail:'傲慢抱臂、白鬃卷尾与抬起后腿的半人马体态。',rule:'超越已确认后，后退2格的反馈由游戏结算决定；模型预览不结算位置。'}};m.root.traverse(o=>{if(o.isMesh)ensureUV(o.geometry);});m.inventory=['完整红马躯与四条独立可转动的腿','橙色人形胸背、长鼻头颅与有厚度尖耳','肩肘腕交叉双臂和搭臂手指','全体积白鬃、卷尾与四枚厚蹄'];m.finish();return m;}
