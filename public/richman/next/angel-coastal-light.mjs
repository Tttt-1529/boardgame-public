// Calibrated, static set lighting for the Angel Island diorama. Apply on theme
// change, not each animation frame. Unlit swatches and HTML keep their exact
// source colors. The ordinary contact atlas gets a small mark for floaters.
export const OLD_ANGEL_LIGHT=Object.freeze({
 clear:0x125879,exposure:1.07,sky:0xc8f4ff,ground:0x906c58,ambient:1.82,key:0xffe3c1,keyPower:2.12,
 rim:0x8feafb,rimPower:1.22,keyXYZ:Object.freeze([-10,24,17]),rimXYZ:Object.freeze([10,16,-19])
});
export const ANGEL_COASTAL_LIGHT=Object.freeze({
 clear:OLD_ANGEL_LIGHT.clear,exposure:1.06,sky:0xd8edf4,ground:0x846e64,ambient:1.48,key:0xffe7cd,keyPower:2.26,
 rim:0xa6d5e7,rimPower:1.19,keyXYZ:Object.freeze([-12,20,16]),rimXYZ:Object.freeze([10,12,-17])
});
export function applyAngelCoastalLight({renderer,hemisphere,key,rim},preset=ANGEL_COASTAL_LIGHT){
 renderer.setClearColor(preset.clear);renderer.toneMappingExposure=preset.exposure;
 hemisphere.color.set(preset.sky);hemisphere.groundColor.set(preset.ground);hemisphere.intensity=preset.ambient;
 key.color.set(preset.key);key.intensity=preset.keyPower;key.position.set(...preset.keyXYZ);
 rim.color.set(preset.rim);rim.intensity=preset.rimPower;rim.position.set(...preset.rimXYZ);
}
const clean=x=>Number.isFinite(x);
export function islandSpiritContact(marker,out,{quality='standard',cameo=false}={}){
 if(!marker||quality==='speed'||![marker.x,marker.y,marker.z].every(clean))return out;
 const a=cameo?.37:.46;
 out.push({x:marker.x,y:marker.y+.010,z:marker.z,angle:0,rx:cameo?.53:.40,rz:cameo?.35:.29,opacity:a});
 return out;
}
