import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';
const colors={
 night:'#40516A',ink:'#364A56',iron:'#6D6572',leather:'#786050',paper:'#F3DAA5',chalk:'#E4D4BE',
 gold:'#CFA46C',brass:'#A57C4D',wine:'#874A50',blue:'#557588',gray:'#B6B6B6',pine:'#457872',
 haze:'#856C9D',mint:'#9CB4A0',plaster:'#DEC2A6',rose:'#A66772',deep:'#465878',olive:'#697C5A',
 mirror:'#AAC4BC',tape:'#D49A76',sun:'#EDC688',plum:'#705B89',
};
const as=(avatar,name,tag,style,finish,scale,glow,id='char-courier')=>Object.freeze({avatar,name,tag,style,finish,scale:Object.freeze(scale),glow,id,color:0x425f65});
export const ANGEL_ALIAS_CAST=Object.freeze([
 as(4,'昼镜','镜城抄录员','mirror-cloche','抄录员致礼',[.81,1.05,.82],'#5c687e'),
 as(6,'石鼓','齿轮车工','riveted-tool-cap','车工确认',[1.10,.96,1.08],'#786065','char-pilot'),
 as(9,'堤砚','银行史官','ledger-stack-hat','史官致礼',[.85,1.07,.91],'#547773'),
 as(11,'桑榆','观星客','pointed-navigator','观星客致礼',[.93,1.10,.82],'#65738c'),
]);
export const ANGEL_EXTENSION_CAST=Object.freeze([
 as(10,'青瓷','手工制卡匠','porcelain-cap','试卡致礼',[.98,1.03,.98],'#4c677e','char-pilot'),
 as(7,'月绒','舟灯管家','crescent-lantern','花伞致礼',[.95,1.09,.90],'#687184','char-garden'),
 as(8,'沫铃','游艺主理人','carnival-feather','向导致礼',[1.06,.94,1.02],'#875f70','char-fox'),
]);
export const ANGEL_FINAL_CAST=Object.freeze([
 as(5,'墨潮','潮汐测绘师','chart-hood','海图致礼',[1.11,1.02,1.08],'#435c67','char-fox'),
 as(12,'银岚','星图画师','silver-atlas','星幕致礼',[.91,1.16,.94],'#506376','char-garden'),
 as(13,'原梭','沙地巡路员','sand-lantern','交接致礼',[1.18,.91,1.09],'#746350','char-pilot'),
]);
export const ANGEL_COSTUME_CAST=Object.freeze([...ANGEL_ALIAS_CAST,...ANGEL_EXTENSION_CAST,...ANGEL_FINAL_CAST]);
const key=o=>String(o?.userData?.name??o?.name??'').toLowerCase().replaceAll(' ','_');
const oldCap=/^(ridged_tall_messenger_cap|deep_visor|wing_badge|brass_courier_button_(face|outer_metal)|hat_ceramic_gold_bands)(?:[._]?0\d{2})?$/;
const pilotCap=/^(aviator_fuselage_cap|swing_aerial)(?:[._]?0\d{2})?$/;
const oldBag=/^(leather_bag_flap|side_postbag)(?:[._]?0\d{2})?$/;
export function applyAngelAliasCostume(T,object,avatar,{quality='standard'}={}){
 const profile=ANGEL_COSTUME_CAST.find(v=>v.avatar===avatar);
 if(!object?.traverse||!profile)return null;
 let head,torso;
 object.traverse(o=>{
  if(!head&&/^pivot_head(?:[._]?0\d{2})?$/.test(key(o)))head=o;
  if(!torso&&/^pivot_performance(?:[._]?0\d{2})?$/.test(key(o)))torso=o;
 });
 if(!head||!torso)return null; // leave fallback shapes alone
 const source=Number(key(head).match(/0(\d{2})$/)?.[1]??0);
 const rigId=['char-courier','char-fox','char-pilot','char-garden'][source];
 if(rigId!==profile.id)return null; // fitting never borrows another identity's seams
 const hidden=[],putAway=o=>{if(o?.visible){hidden.push(o);o.visible=false;}};
 for(const c of head.children){
  if(profile.id==='char-pilot'&&pilotCap.test(key(c))){putAway(c);continue;}
  if(!c.isMesh)continue;
  // The old chopped cap trims can be one batch. Only pure high crown
  // trims, not the face, eyes, sideburns or animated brow, may be replaced.
  const label=key(c);if(/^rig_batch_\d+$/.test(label)&&!c.geometry?.boundingBox)c.geometry?.computeBoundingBox();const bounds=c.geometry?.boundingBox;
  if(profile.id==='char-courier'&&(oldCap.test(label)||(/^rig_batch_\d+$/.test(label)&&bounds?.min.y>=.27&&bounds.max.y<.66)))putAway(c);
  if([7,12].includes(avatar)&&(label==='horizontal_petal_hat'||/^rig_batch_\d+$/.test(label)&&(
   c.material?.name?.endsWith('_wheat')&&bounds?.min.y>.39||c.material?.name?.endsWith('_sunshine')&&bounds?.min.y>.18)))putAway(c);
 }
 for(const c of torso.children)if(c.isMesh&&oldBag.test(key(c)))putAway(c);
 const crest=new T.Group(),costume=new T.Group();
 crest.name='alias_head_'+profile.style;costume.name='alias_costume_'+profile.style;
 head.add(crest);torso.add(costume);if(avatar===4)crest.position.y=.021;
 const groups=new Map(),geometryOwners=[],materials=new Map(),ornaments=[],matrix=new T.Object3D();
 // Vertex color changes only base albedo; roughness and metallic properties
 // still have their original finish, and each rig pivot remains independent.
 const finish=t=>(['gold','brass'].includes(t)?'metal':t==='gray'?'satin':'paint');
 function mat(f){
  if(!materials.has(f)){
   materials.set(f,new T.MeshStandardMaterial({vertexColors:true,roughness:f==='paint'?.75:.44,metalness:f==='metal'?.29:0}));
  }
  return materials.get(f);
 }
 function make(parent,g,t,x,y,z,scale,rot=[0,0,0],detail=false){
  matrix.position.set(x,y,z);matrix.scale.set(...scale);matrix.rotation.set(...rot);matrix.updateMatrix();
  g.applyMatrix4(matrix.matrix);
  const n=g.getAttribute('position').count,c=new T.Color(colors[t]),rgb=new Float32Array(n*3);
  for(let i=0;i<rgb.length;i+=3){rgb[i]=c.r;rgb[i+1]=c.g;rgb[i+2]=c.b;}
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  // Preserve optional geometry and index layouts; merging different layouts
  // via a non-indexed conversion would cost physical GPU vertex work.
  const f=finish(t),groupKey=parent.uuid+':'+f+':'+detail+':'+Object.keys(g.attributes).sort().join('/')+':'+!!g.index;
  if(!groups.has(groupKey))groups.set(groupKey,{parent,g:[],f,detail});
  groups.get(groupKey).g.push(g);
 }
 const box=(p,t,x,y,z,w,h,d,roll=0,detail=false)=>make(p,new T.BoxGeometry(1,1,1),t,x,y,z,[w,h,d],[0,0,roll],detail);
 const cyl=(p,t,x,y,z,r,h,ry=1,sides=16,rot=[0,0,0],detail=false)=>make(p,new T.CylinderGeometry(1,1,1,sides),t,x,y,z,[r,h,r*ry],rot,detail);
 const pebble=(p,t,x,y,z,w,h,d,roll=0,detail=false)=>make(p,new T.SphereGeometry(1,11,7),t,x,y,z,[w,h,d],[0,0,roll],detail);
 function shape(poly){const s=new T.Shape();poly.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();return s;}
 function surface(p,t,poly,x,y,z,depth=.075,roll=0,detail=false){
  make(p,new T.ExtrudeGeometry(shape(poly),{depth,bevelEnabled:true,bevelSegments:1,steps:1,curveSegments:1,bevelSize:.017,bevelThickness:.011}),t,x,y,z,[1,1,1],[0,0,roll],detail);
 }
 const coin=(p,t,x,y,z,r,h,detail=false)=>cyl(p,t,x,y,z,r,h,1,18,[Math.PI/2,0,0],detail);
 const strap=(x,y,w,h,angle,paint='leather')=>box(costume,paint,x,y,.288,w,h,.046,angle);
 const capRim=(t,w,depth,y)=>cyl(crest,t,0,y,.019,w,.056,depth,16);
 if(avatar===4){
  // Broad soft cloche with one high, offset fold and a small glass mirror
  // slung under the arm. Clean cream/oxide profiles, not another teal cap.
  capRim('paper',.394,.86,.264);
  pebble(crest,'plum',-.014,.405,-.018,.332,.207,.282,-.08);
  pebble(crest,'plum',.214,.489,-.034,.14,.126,.190,-.44);
  capRim('brass',.345,.90,.323);
  coin(crest,'gold',-.17,.337,.307,.076,.027);
  coin(crest,'mirror',-.17,.335,.325,.051,.015,true);
  strap(-.10,1.39,.086,.63,-.47,'plum');
  coin(costume,'leather',.405,1.115,.257,.206,.109);
  coin(costume,'gold',.405,1.115,.319,.194,.048);
  coin(costume,'mirror',.405,1.115,.348,.158,.025);
  box(costume,'chalk',.403,1.247,.369,.174,.028,.027,.08,true);
  box(costume,'paper',.438,.885,.28,.099,.109,.096,.25,true);
 }else if(avatar===6){
  // Flared plates and squared crown are recognisable even against the
  // neutral lighting. Small rivets are decorative and can skip on low.
  capRim('iron',.378,1,.27);
  surface(crest,'ink',[[-.33,.23],[-.29,.46],[-.19,.51],[.218,.51],[.334,.418],[.332,.23]],0,.071,-.317,.605);
  box(crest,'night',0,.623,-.019,.49,.067,.45);
  box(crest,'brass',0,.306,.334,.54,.039,.047);
  coin(crest,'gold',0,.418,.324,.105,.033);
  coin(crest,'ink',0,.418,.345,.079,.018);
  for(let i=0;i<8;i++){
   const a=Math.PI*i/4;box(crest,'gold',Math.sin(a)*.077,.418+Math.cos(a)*.077,.358,.028,.047,.019,-a,true);
  }
  strap(.081,1.4,.12,.55,.45,'wine');
  box(costume,'ink',.416,1.109,.260,.324,.264,.191,-.09);
  box(costume,'brass',.414,1.20,.382,.304,.043,.033,-.09);
  box(costume,'gray',.338,1.166,.419,.050,.148,.025,-.37);
  box(costume,'gray',.394,1.102,.426,.034,.198,.025,-.43);
 }else if(avatar===9){
  // Flat ledger cap, folded collar, and a stack with real page blocks.
  surface(crest,'pine',[[-.33,.239],[-.36,.363],[-.23,.433],[.251,.421],[.328,.352],[.31,.248]],0,0,-.311,.579);
  box(crest,'ink',.014,.453,-.043,.64,.071,.519,.075);
  box(crest,'pine',-.009,.488,-.092,.60,.077,.508,-.055);
  box(crest,'gold',.011,.415,.272,.642,.025,.055,.019,true);
  box(crest,'wine',-.181,.429,.321,.134,.061,.028,-.10);
  strap(-.074,1.39,.094,.56,-.33,'ink');
  surface(costume,'paper',[[.05,-.15],[.171,.057],[.217,.023],[.111,-.214],[.053,-.211]],-.051,1.514,.268,.017);
  surface(costume,'chalk',[[-.05,-.15],[-.171,.057],[-.211,.019],[-.111,-.214],[-.053,-.211]],-.051,1.514,.268,.018);
  box(costume,'wine',.402,.986,.242,.294,.342,.209,.07);
  box(costume,'paper',.423,.986,.359,.246,.298,.058,.07);
  box(costume,'ink',.423,1.123,.393,.276,.059,.032,.07);
  for(const y of [.91,.958,1.003,1.04])box(costume,'gold',.437,y,.400,.152,.012,.022,.08,true);
 }else if(avatar===11){
  // One long point and one low brim: the folded navigator hood has a
  // diagonal silhouette. Shoulder pieces repeat the shape at a smaller scale.
  surface(crest,'night',[[-.371,.249],[-.329,.376],[-.212,.428],[-.037,.487],[.16,.648],[.304,.463],[.353,.253],[.18,.223]],0,0,-.353,.573);
  surface(crest,'blue',[[.03,.25],[.11,.458],[.171,.638],[.285,.458],[.334,.245],[.205,.282]],0,0,-.014,.231);
  box(crest,'paper',-.212,.316,.258,.281,.035,.027,.18);
  coin(crest,'brass',.165,.438,.251,.089,.033);
  coin(crest,'night',.165,.438,.274,.063,.015);
  const flare=[[0,.045],[.014,.014],[.045,0],[.014,-.013],[0,-.045],[-.016,-.014],[-.045,0],[-.016,.014]];
  surface(crest,'sun',flare,.165,.438,.286,.008,0,true);
  surface(costume,'blue',[[-.20,.02],[-.08,.164],[.15,.156],[.24,-.031],[.008,-.18],[-.16,-.15]],-.197,1.465,.172,.129,.06);
  strap(-.039,1.36,.075,.59,-.39,'night');
  coin(costume,'leather',.458,1.057,.244,.145,.107);
  coin(costume,'gold',.458,1.057,.31,.123,.043);
  coin(costume,'ink',.458,1.057,.337,.092,.018);
  surface(costume,'sun',flare,.458,1.057,.35,.009,.47,true);
 }else if(avatar===10){
  // Card potter: a broad high crown edged with warm kiln brass and glaze.
  // The three short collar marks are kiln test swatches, not screen lights.
  capRim('deep',.420,.92,.262);capRim('brass',.431,.94,.224);
  pebble(crest,'pine',0,.384,-.063,.367,.184,.329);
  pebble(crest,'mirror',-.026,.494,-.137,.279,.095,.241,.04);
  coin(crest,'ink',0,.331,.291,.108,.034);
  coin(crest,'brass',0,.333,.312,.085,.028);
  for(const [i,k] of [.118,.162,.203].entries())box(crest,i===1?'mirror':'mint',0,.318+(i-1)*.048,.33,k,.017,.029,(i-1)*.14,true);
  box(costume,'deep',-.309,1.022,.275,.355,.292,.152,.14);
  box(costume,'paper',-.313,1.043,.361,.302,.241,.048,.14);
  for(let i=0;i<3;i++)box(costume,i===1?'brass':'pine',-.297,1.00+.041*i,.389,.197,.014,.017,.18+i*.06,i===2);
  strap(.067,1.30,.088,.42,.43,'blue');
 }else if(avatar===7){
  // A soft crescent sits above the curls instead of the old petal crown.
  // The bright pendant is a paper lantern, never the 2D seat marker.
  capRim('haze',.355,.97,.257);capRim('plaster',.367,.96,.217);
  const crescent=[[-.159,.16],[-.225,.104],[-.253,.006],[-.209,-.104],[-.114,-.158],[.01,-.145],[.106,-.075],[.14,.018],
   [.06,-.016],[-.034,.004],[-.112,.066],[-.133,.137]];
  surface(crest,'paper',crescent,.057,.438,.293,.047,-.27);
  pebble(crest,'haze',-.11,.360,-.076,.284,.165,.258,-.17);
  coin(crest,'gold',-.195,.320,.272,.073,.040);
  coin(crest,'mint',-.192,.323,.300,.048,.026,true);
  surface(costume,'haze',[[-.30,.05],[-.19,.142],[.09,.123],[.28,-.089],[.05,-.114],[-.072,-.070],[-.27,-.101]],0,.986,.252,.048,-.11);
  coin(costume,'leather',.328,.883,.324,.131,.055);
  pebble(costume,'paper',.328,.879,.372,.116,.151,.086,.02);
  for(const [x,w] of [[.272,.032],[.326,.030],[.378,.030]])box(costume,'brass',x,.880,.450,w,.183,.024,0,true);
  box(costume,'ink',.327,.991,.419,.138,.044,.041);
  box(costume,'ink',.326,.761,.416,.128,.040,.049);
 }else if(avatar===8){
  // Festival host: small winged topper between both original fox ears.
  // Keep their ears, face joints, scarf and legs; no palette-only swap.
  surface(crest,'wine',[[-.226,.445],[-.27,.515],[-.14,.60],[-.015,.706],[.096,.596],[.207,.618],[.263,.503],[.134,.447]],0,0,.035,.236);
  pebble(crest,'rose',-.162,.508,.084,.129,.131,.188,.19);
  pebble(crest,'haze',.154,.536,.099,.123,.140,.168,-.30);
  capRim('brass',.269,.96,.437);
  coin(crest,'mint',.025,.539,.315,.074,.031);
  coin(crest,'paper',.023,.538,.335,.052,.025);
  box(crest,'rose',.020,.535,.356,.063,.063,.018,.785,true);
  surface(costume,'rose',[[-.24,.12],[-.10,.18],[.041,.048],[.20,-.118],[.096,-.151],[-.042,-.046]],0,1.084,.260,.050,-.13);
  box(costume,'paper',-.17,1.12,.329,.117,.119,.045,.785);
  box(costume,'brass',-.157,1.13,.357,.27,.03,.027,-.077,true);
  for(const [j,x] of [-.32,.28].entries())pebble(costume,j===0?'haze':'wine',x,.948,.263,.112,.126,.090,j===0?.4:-.4);
 }else if(avatar===5){
  // A horizontal waxed chart hood, unlike the carnival's high feathers.
  // The original fox eyes and both ears can still orient during movement.
  capRim('night',.442,1.02,.315);
  surface(crest,'blue',[[-.352,.278],[-.30,.41],[-.15,.451],[.11,.429],[.312,.376],[.343,.288]],0,0,-.293,.532,-.075);
  box(crest,'ink',.026,.373,.322,.608,.091,.053,-.05);
  box(crest,'olive',-.204,.367,.355,.234,.034,.031,-.05);
  coin(crest,'gold',.235,.39,.365,.073,.041);
  coin(crest,'mirror',.233,.389,.392,.054,.013,true);
  // Offset folded waterproof chart and a rolled case on the same torso.
  surface(costume,'paper',[[-.175,-.117],[.17,-.098],[.19,.126],[.034,.168],[-.14,.122]],-.245,.835,.304,.038,-.12);
  for(const [x,y,a] of [[-.271,.911,.13],[-.248,.858,-.12],[-.222,.803,.16]])box(costume,'pine',x,y,.364,.231,.020,.019,a,true);
  strap(.15,.921,.09,.49,.77,'deep');
  cyl(costume,'night',.309,.961,.28,.109,.300,1,14,[0,.16,.26]);
  capRim('blue',.393,.85,.388);
 }else if(avatar===12){
  // Pleated atlas panels and a stiff silver fan, not another crescent.
  capRim('ink',.343,.92,.269);capRim('chalk',.407,.86,.234);
  surface(crest,'gray',[[-.295,.304],[-.219,.437],[-.067,.430],[.018,.521],[.083,.581],[.202,.438],[.32,.529],[.30,.273]],0,0,-.284,.551,.035);
  surface(crest,'deep',[[-.122,.273],[-.045,.445],[.068,.516],[.158,.368],[.122,.261]],.045,0,.306,.036,-.10);
  surface(crest,'chalk',[[0,.060],[.021,.016],[.068,0],[.022,-.018],[0,-.047],[-.019,-.016],[-.064,0],[-.02,.018]],.071,.419,.365,.022,.12);
  surface(costume,'ink',[[-.28,-.06],[-.14,.14],[.091,.024],[.261,.137],[.281,-.125],[.156,-.20],[-.024,-.12]],0,.989,.254,.059);
  for(const [i,a] of [-.22,-.078,.061,.194].entries())box(costume,i%2?'gray':'mirror',a,1.007,.333,.090,.224,.031,a*1.75,true);
  box(costume,'deep',-.392,.96,.296,.251,.323,.172,.075);
  box(costume,'paper',-.402,.957,.389,.212,.276,.052,.075);
  coin(costume,'brass',-.418,.989,.427,.063,.023);
 }else if(avatar===13){
  // A broad fabric shade and folded cloth, rather than a powered helmet.
  capRim('leather',.465,.97,.260);capRim('paper',.470,.92,.223);
  surface(crest,'tape',[[-.362,.239],[-.322,.411],[-.168,.497],[.126,.483],[.333,.367],[.369,.219]],0,0,-.284,.543,.04);
  box(crest,'wine',.015,.303,.284,.597,.079,.053,.045);
  box(crest,'brass',.223,.330,.329,.079,.096,.046,.09);
  surface(crest,'paper',[[-.023,.206],[.12,.216],[.088,-.017],[.036,-.081],[-.02,-.014]],.303,.021,-.15,.223,.066);
  surface(crest,'leather',[[-.018,.211],[.10,.225],[.131,.075],[.082,-.064],[.021,-.04]],-.421,.025,-.158,.239,-.095);
  box(costume,'leather',.402,.939,.248,.398,.318,.195,-.145);
  box(costume,'paper',.414,.96,.361,.356,.239,.048,-.15);
  for(const [i,x] of [.292,.411,.527].entries())box(costume,i===1?'brass':'wine',x,.957,.392,.051,.227,.034,-.16,i===1);
  strap(-.065,1.25,.137,.48,-.51,'wine');
 }
 for(const v of groups.values()){
  const merged=v.g.length===1?v.g[0]:mergeGeometries(v.g,false);
  const ready=merged?[merged]:v.g;
  if(merged&&v.g.length>1)for(const part of v.g)part.dispose();
  for(const geo of ready){
   geometryOwners.push(geo);const o=new T.Mesh(geo,mat(v.f));v.parent.add(o);
   if(v.detail)ornaments.push(o);
  }
 }
 const setQuality=q=>{for(const piece of ornaments)piece.visible=q!=='speed'&&q!=='low';};
 setQuality(quality);
 return {style:profile.style,head:crest,body:costume,draws:geometryOwners.length,setQuality,
  dispose(){crest.removeFromParent();costume.removeFromParent();for(const part of hidden)part.visible=true;
   for(const g of geometryOwners)g.dispose();for(const m of materials.values())m.dispose();}};
}
