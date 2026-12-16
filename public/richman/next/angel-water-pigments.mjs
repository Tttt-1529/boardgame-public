// Artistic coastal zones. World-space ellipses paint the SAME RGBA atlas.
// R remains the original SDF, G is sheltered shoal, B exposed rocky shore.
const fit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function bank(x,z,a,b,ex,ez){
 return smooth(fit(1-((x-a)/ex)**2-((z-b)/ez)**2));
}
export function angelWaterPigments(x,z){
 const sand=Math.max(
  bank(x,z,-7.1,9.1,6.8,5.9), // Coral Bay including the quay's seaward basin
  bank(x,z,-13.4,2.4,4.1,5.9)*.89, // sheltered Shell Harbor
  bank(x,z,5.1,10.2,5.9,4.3)*.92,
  bank(x,z,1.,3.,7.7,4.6)*.70);
 const rock=Math.max(
  bank(x,z,-7.35,-8.5,8,4.6)*.93, // exposed bluff
  bank(x,z,11.6,-6.8,5.7,7.7),
  bank(x,z,10.2,5.4,5.5,5.0)*.63);
 return [Math.round((.10+.90*sand)*255),Math.round(rock*(1-.62*sand)*255)];
}
