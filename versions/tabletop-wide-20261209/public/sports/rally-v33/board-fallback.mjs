import {COURSES,RACERS,coordinate,tileAt} from './board-rules.mjs';
const backgrounds=['#afd9c9','#ebc1bc','#b5ddeb'];
const colors={plain:'#ffedcf',start:'#54bdad',finish:'#ffcb75',boost:'#89d7df',mud:'#d99dbd',star:'#ffda89',relay:'#9db2f2'};
const labels={start:'起',finish:'终',boost:'↑',mud:'−',star:'★',relay:'⇉'};
export function createBoardFallback(canvas){
  const ctx=canvas.getContext('2d');
  canvas.dataset.renderMode='2d';
  let flipped=false;
  return {
    draw({cup,walk,roll,effect}){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.fillStyle=backgrounds[cup.course];ctx.fillRect(0,0,w,h);
      const course=COURSES[cup.course],unit=Math.min(w/28,h/19);
      const near=(point)=>[w/2+(flipped?-1:1)*point.x*unit,h/2+point.z*unit];
      ctx.fillStyle='#456b75';ctx.beginPath();ctx.roundRect(w/2-14*unit,h/2-9*unit,28*unit,18*unit,unit*.9);ctx.fill();
      for(let i=0;i<=course.finish;i++){
        const [x,y]=near(coordinate(i)),kind=tileAt(course,i);
        ctx.fillStyle=colors[kind];ctx.beginPath();ctx.roundRect(x-1.23*unit,y-1.03*unit,2.46*unit,2.06*unit,unit*.17);ctx.fill();
        ctx.fillStyle='#344450';ctx.font='bold '+Math.max(9,unit*.7)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(labels[kind]??String(i),x,y+.57*unit);
      }
      for(const trap of cup.traps??[]){
        const [x,y]=near(coordinate(trap.at));ctx.fillStyle='#794698';
        ctx.beginPath();ctx.ellipse(x,y-unit*.35,unit*.42,unit*.21,0,0,2*Math.PI);ctx.fill();
      }

      if(cup.beacon){
        const [x,y]=near(coordinate(cup.beacon.position));
        ctx.fillStyle='#a26a28';ctx.font='bold '+Math.max(12,unit)+'px sans-serif';ctx.fillText('✷',x,y-unit*.55);
      }
      const stack=new Map();
      for(const racer of cup.racers){
        const moving=racer.id===walk?.id,spec=RACERS[racer.id],point=moving?walk:coordinate(racer.position);
        const count=moving?0:stack.get(racer.position)??0;
        if(!moving)stack.set(racer.position,count+1);
        const [px,py]=near(point),x=px+(count%2-.5)*unit*.75,y=py+(Math.floor(count/2)-.5)*unit*.55-(moving?walk.height*unit:0);
        ctx.fillStyle=spec.color;ctx.beginPath();ctx.arc(x,y,unit*.55,0,2*Math.PI);ctx.fill();
        if(cup.racers[cup.turn]?.id===racer.id&&!cup.over){ctx.strokeStyle='#203f53';ctx.lineWidth=2;ctx.stroke();}
        ctx.font=Math.max(10,unit*.79)+'px sans-serif';ctx.fillText(spec.icon,x,y+.03*unit);
      }
      if(effect&&performance.now()-effect.start<790){
        const [x,y]=near(coordinate(effect.at)),p=(performance.now()-effect.start)/790;
        ctx.strokeStyle='rgba(255,249,190,'+(1-p)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,(.6+p*1.9)*unit,0,2*Math.PI);ctx.stroke();
      }
      if(roll){
        const p=Math.min(1,(performance.now()-roll.start)/roll.duration);
        ctx.save();ctx.translate(w*.5,h*.50);ctx.rotate((1-p)*4);ctx.fillStyle='#fff1d2';
        ctx.beginPath();ctx.roundRect(-22,-22,44,44,9);ctx.fill();
        ctx.fillStyle='#283b49';ctx.font='bold 24px sans-serif';ctx.fillText(String(p<1?1+Math.floor(p*15)%6:roll.value),0,0);ctx.restore();
      }
    },
    flip(){flipped=!flipped;return flipped?"反向":"全图";},
  };
}


