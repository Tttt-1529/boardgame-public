// Fixed match-slot identification, independent of avatar, team, order of play or ownership changes.
// These exact sRGB literals are shared by authoritative room views, accessible SVG/HTML and WebGL's unlit ownership panels.
export const SEAT_LOOK=Object.freeze([
 Object.freeze({color:'#56C9FF',label:'1',shape:'circle',name:'天蓝'}),
 Object.freeze({color:'#FF7769',label:'2',shape:'square',name:'珊瑚红'}),
 Object.freeze({color:'#FBD052',label:'3',shape:'diamond',name:'金黄'}),
 Object.freeze({color:'#B491FF',label:'4',shape:'triangle',name:'紫'}),
 Object.freeze({color:'#B5E572',label:'王',shape:'crown',name:'领主绿'})
]);
export function seatLook(index,boss=false){
 return boss?SEAT_LOOK[4]:(Number.isInteger(index)&&index>=0&&index<4?SEAT_LOOK[index]:SEAT_LOOK[0]);
}
// Public slot calculation also handles saved matches created before these colors existed.
export function matchLook(players,player){
 const index=players.findIndex(p=>p.id===player?.id);
 return seatLook(index,player?.id==='lord');
}
export function estateLook(game,tiles){
 const own=new Map(game.players.map((p,i)=>[p.id,seatLook(i,p.id==='lord')]));
 return tiles.flatMap(t=>{
  const p=game.properties[t.id];if(!p)return [];
  const owner=p.owner??null,color=own.get(owner)?.color??null;
  return [{tile:t.id,owner,color,level:p.level??0,building:p.building??'house',tileType:t.type}];
 });
}
