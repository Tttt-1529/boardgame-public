// Viewing does not draw, reorder or reveal the cards to other players.
export function futureSchedule(count=3){
 count=Math.max(0,Math.min(3,count));
 const takeAt=200,spreadAt=800,flipAt=1000,flipStep=450,flip=350;
 const flippedAt=count?flipAt+(count-1)*flipStep+flip:spreadAt;
 const returnAt=flippedAt+1000,landedAt=returnAt+600,duration=landedAt+150;
 return{count,takeAt,spreadAt,flipAt,flipStep,flip,flippedAt,returnAt,landedAt,duration};
}
export function futureBeat(m,now){
 const s=futureSchedule(m.count),t=now-m.startedAt;
 return{...s,t,out:t>=s.takeAt&&t<s.landedAt,visible:t>=0&&t<s.landedAt,
  faces:Array.from({length:s.count},(_,i)=>t>=s.flipAt+i*s.flipStep+s.flip/2)};
}
