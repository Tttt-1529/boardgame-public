// Turn a face over by 180 degrees only when necessary. Never flatten its original tilt.
export function uprightAngle(angle){
 const normalized=((angle+180)%360+360)%360-180;
 return normalized>90?normalized-180:normalized< -90?normalized+180:normalized;
}
export function publicCardPose(event,index,players,viewer){
 const count=Math.max(1,players.length),mine=Math.max(0,players.findIndex(p=>p.id===viewer));
 const relative=(players.findIndex(p=>p.id===event.actor)-mine+count)%count;
 return{x:((event.seq*41+index*27)%65)-32,y:((event.seq*31+index*17)%43)-21,
  angle:uprightAngle(relative*360/count+((event.seq*37+index*19)%23)-11)};
}
