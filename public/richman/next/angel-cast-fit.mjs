// Static proportions used by the board and the art inspector. This is
// presentation state only, not one of the room's roles, abilities or teams.
const base=Object.freeze([1,1,1]);
const every=Object.freeze([
 [.81,1.05,.82],[1.09,.83,1.09],[1.10,.96,1.08],[1.08,.94,1.12],[.88,1.04,.95],
 [.85,1.07,.91],[.99,.87,1.12],[.93,1.10,.82],[.96,.95,1.09],[1.07,1.04,1.09],
].map(Object.freeze));
export function angelCastBodyScale(i){return Number.isInteger(i)?every[i-4]??base:base;}
export function angelStudioSeat(s,avatar){
 if(s?.avatar!==avatar||!Number.isInteger(avatar)||avatar<0||avatar>13||!Number.isInteger(s.index)||s.index<0||s.index>3||
  !/^#[0-9a-f]{6}$/i.test(s.color??''))return null;
 return {index:s.index,color:s.color.toUpperCase(),avatar};
}
