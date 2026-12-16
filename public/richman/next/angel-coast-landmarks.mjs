// The two public coastal landmarks are original scenery, not buildable plots.
// Authored in three-quarter view so their silhouette also reads at 44 degrees.
const part=(shape,color,x,y,z,w,t,d,yaw=0,roll=0,pitch=0)=>Object.freeze({shape,color,x,y,z,w,t,d,yaw,roll,pitch});
export const ANGEL_COAST_PALETTE=Object.freeze({
 beaconStone:'#EEE2C5',beaconShade:'#B2A58B',beaconNavy:'#245165',beaconVerdigris:'#528A86',
 beaconCopper:'#B98F60',beaconGold:'#E4B96C',beaconAmber:'#FFE5AA',beaconGrout:'#574D56',bellClay:'#A67256',bellRoof:'#86625B',
});
const p=part,ta=Math.PI*.25;
const first=[
 p('cyl','beaconGrout',0,.055,0,.77,.17,.69),p('tower','beaconShade',0,.19,0,.67,.32,.61),
 p('cyl','beaconStone',0,.335,0,.51,.085,.51),
 p('tower','beaconStone',0,.94,0,.438,1.2,.435),p('cyl','beaconVerdigris',0,1.515,0,.397,.10,.398),
 p('cyl','beaconShade',0,1.66,0,.54,.09,.54),p('cyl','beaconNavy',0,1.72,0,.52,.075,.52),
 p('cyl','beaconAmber',0,1.96,0,.319,.43,.315),p('cyl','beaconGold',0,1.96,0,.20,.16,.20),
 p('cone','beaconVerdigris',0,2.255,0,.489,.34,.489),p('tower','beaconNavy',0,2.135,0,.403,.116,.408),
 p('cyl','beaconCopper',0,2.41,0,.04,.11,.04),p('soft','beaconGold',0,2.49,0,.056,.067,.058),
 // Elevated service door, horizontal threshold and a lower course of masonry.
 p('beam','beaconShade',-.038,.46,.438,.21,.27,.085),
 p('beam','beaconNavy',-.038,.481,.488,.136,.219,.037),
 p('beam','beaconStone',-.038,.36,.52,.204,.055,.13),
 p('beam','beaconStone',-.038,.31,.59,.226,.06,.134),
 p('beam','beaconShade',-.038,.26,.64,.239,.06,.15),
];
// A three-quarter rail leaves the open side and dark door legible at low pitch.
for(let i=0;i<10;i++){
 const a=Math.PI*2*i/10-.10, x=Math.sin(a),z=Math.cos(a),next=a+Math.PI/10;
 first.push(p('cyl','beaconCopper',.499*x,1.79,.499*z,.021,.13,.021));
 first.push(p('beam','beaconCopper',Math.sin(next)*.47,1.852,Math.cos(next)*.47,.309,.034,.038,next));
}
for(let i=0;i<8;i++){
 const a=Math.PI*i/4;first.push(p('cyl','beaconNavy',.329*Math.sin(a),1.96,.329*Math.cos(a),.021,.405,.021));
}
for(const [a,h] of [[-.1,1.19],[2.04,.96],[-1.52,.86]]){
 const x=Math.sin(a),z=Math.cos(a);
 first.push(p('beam','beaconShade',x*.38,h,z*.382,.18,.235,.071,a),p('beam','beaconNavy',x*.411,h+.01,z*.414,.112,.155,.029,a));
}
const second=[
 // Broad weathered foundation, smaller square columns and an open roof: the
 // protruding brass bell reads as a figure instead of another striped tower.
 p('beam','beaconGrout',0,.08,0,1.42,.23,1.22,.09),
 p('beam','bellClay',0,.235,0,1.23,.25,1.08,.09),
 p('beam','beaconShade',0,.40,0,1.15,.095,.99,.09),
 p('beam','bellClay',0,.59,0,1.02,.33,.85,.09),
 p('beam','beaconShade',0,.784,0,1.10,.072,.93,.09),
 p('beam','beaconNavy',-.21,.55,.453,.14,.21,.034,.09),
 p('beam','beaconNavy',.236,.55,.414,.14,.21,.034,.09),
 p('beam','beaconShade',0,.35,.60,.36,.075,.23,.09),
 p('beam','bellClay',0,.28,.69,.41,.068,.24,.09),
 p('beam','beaconShade',0,.21,.77,.49,.068,.25,.09),
 p('beam','beaconCopper',0,1.46,.32,.84,.073,.10,.09),
 p('tower','beaconGold',.018,1.227,.343,.225,.34,.225),
 p('cyl','beaconGold',.018,1.045,.343,.276,.064,.272),
 p('soft','beaconCopper',.018,.957,.343,.064,.078,.066),
 p('beam','beaconNavy',0,1.58,-.105,1.10,.115,.80,.09),
 p('beam','bellRoof',0,1.68,-.103,1.19,.14,.91,.09),
 p('cone','bellRoof',0,1.875,-.121,.735,.43,.55,ta+.09),
 p('soft','beaconGold',0,2.115,0,.065,.078,.074)
];
for(const x of [-.422,.422])for(const z of [-.32,.32]){
 second.push(p('beam','beaconStone',x,1.21,z,.133,.75,.139,.09),
  p('beam','beaconShade',x,.86,z,.207,.114,.209,.09),p('beam','bellClay',x,1.51,z,.189,.13,.186,.09));
}
for(const i of [-1,1]){
 second.push(p('beam','beaconCopper',i*.295,1.475,.335,.31,.05,.049,i*.29,i*.68));
 second.push(p('soft','beaconVerdigris',i*.49,.19,.565,.162,.229,.147,.1,i*.02));
}

export const ANGEL_COAST_LANDMARKS=Object.freeze([
 Object.freeze({id:'windward-beacon',name:'风塔信标',profile:'lamp',x:-8.35,z:-3.93,size:1.08,clearance:1.83,top:2.56,parts:Object.freeze(first)}),
 Object.freeze({id:'coral-tide-bell',name:'珊瑚岬潮钟',profile:'bell',x:8.5,z:3.62,size:.92,clearance:1.83,top:2.23,parts:Object.freeze(second)}),
]);
export function landmarkParts(spec,lite=false){
 if(!spec)return [];
 if(!lite)return spec.parts;
 if(spec.profile==='lamp')return spec.parts.filter((v,i)=>i<17||i>=37&&i%2===1);
 return spec.parts.filter((v,i)=>i<18||i>=18&&i<30&&(i-18)%3===0||i>=30&&i%2===0);
}
