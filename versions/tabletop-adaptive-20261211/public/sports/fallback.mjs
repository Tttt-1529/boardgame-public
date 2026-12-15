import {CAST,laneX} from './race.mjs';

export function createFallback(canvas){
  const ctx=canvas.getContext('2d');
  canvas.dataset.renderMode='2d';
  const color=n=>'#'+n.toString(16).padStart(6,'0');
  function draw(race,phase,time,standings=[]){
    const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    if(!w||!h)return;
    const {event}=race,player=race.racers[race.playerId];
    const camera=phase==='results'?event.finish:Math.max(0,player.z-4);
    ctx.fillStyle=color(event.sky);ctx.fillRect(0,0,w,h);
    const position=(x,z,y=0)=>{
      const q=1/(1+(z-camera+5)*.054), unit=Math.min(w/12,h/13)*q;
      return{x:w/2+x*unit,y:h*.28+h*.77*q-y*unit,unit};
    };
    function surface(x,far,near,width,tint){
      const a=position(x-width/2,near),b=position(x+width/2,near),c=position(x+width/2,far),d=position(x-width/2,far);
      ctx.fillStyle=tint;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.fill();
    }
    const near=camera-2,far=camera+46;
    surface(0,far,near,14,color(event.grass));
    surface(0,far,near,8,color(event.track));
    for(const x of [-4,-2,0,2,4])surface(x,far,near,x===0?.06:.065,'#fff3d3');
    for(const z of [0,event.finish]) if(z>=near&&z<=far) for(let i=0;i<16;i++)
      surface((i-7.5)*.5,z+.38,z-.38,.5,i%2?'#273346':'#fff3d3');
    function circle(x,y,r,tint){ctx.fillStyle=tint;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    function capsule(x,y,rx,ry,tint){ctx.fillStyle=tint;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
    if(phase==='results'){
      for(const [i,id] of standings.slice(0,3).entries()){
        const x=w/2+(i===0?0:i===1?-1:1)*Math.min(w*.21,145),y=h*.72+(i?24:0);
        ctx.fillStyle=['#ffd46e','#f5c1a0','#d0b5e2'][i];ctx.fillRect(x-42,y,84,h*.16);
        circle(x,y-34,29,color(CAST[id].color));
        ctx.fillStyle='#18374c';ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillText(CAST[id].name,x,y-28);ctx.fillText(String(i+1),x,y+29);
      }
      return;
    }
    for(const mark of [...event.features].reverse()){
      if(mark.at<near||mark.at>far)continue;
      const x=laneX(mark.lane),p=position(x,mark.at),u=p.unit;
      if(mark.kind==='boost'){surface(x,mark.at+1.1,mark.at-1.1,1.68,'#ffe38c');continue;}
      if(mark.kind==='hurdle'){
        ctx.fillStyle='#533866';ctx.fillRect(p.x-u*.65,p.y-u*.7,u*.12,u*.7);ctx.fillRect(p.x+u*.53,p.y-u*.7,u*.12,u*.7);
        ctx.fillStyle='#fff0c9';ctx.fillRect(p.x-u*.7,p.y-u*.75,u*1.4,u*.17);continue;
      }
      ctx.fillStyle='#f87557';ctx.beginPath();ctx.moveTo(p.x-u*.48,p.y);ctx.lineTo(p.x+u*.48,p.y);ctx.lineTo(p.x,p.y-u*.9);ctx.fill();
    }
    for(const runner of [...race.racers].sort((a,b)=>b.z-a.z)){
      if(runner.z<near||runner.z>far)continue;
      const p=position(runner.x,runner.z,runner.height),u=p.unit,spec=CAST[runner.id],step=Math.sin(runner.stride)*u*.16;
      const torsoY=p.y-u*.76,headY=p.y-u*1.44;
      capsule(p.x,p.y+runner.height*u,u*.5,u*.12,'#234b5650');
      for(const side of [-1,1]){
        capsule(p.x+side*u*.16,p.y-u*.20+side*step,u*.13,u*.15,'#24384b');
        capsule(p.x+side*u*.285,torsoY+side*step,u*.10,u*.18,color(spec.fur));
      }
      capsule(p.x,torsoY,u*.34,u*.35,color(spec.color));
      for(const side of [-1,1]){
        const taller=runner.id===0;
        capsule(p.x+side*u*.24,headY-u*(taller?.39:.24),u*.11,u*(taller?.29:.14),runner.id===2?'#273346':color(spec.fur));
      }
      capsule(p.x,headY,u*.39,u*.34,color(spec.fur));
      for(const side of [-1,1])circle(p.x+side*u*.14,headY-u*.05,u*.045,'#273346');
      capsule(p.x,headY+u*.085,u*.065,u*.036,'#273346');
      if(runner.id===race.playerId)circle(p.x,headY-u*.80,u*.06,'#fff2a3');
    }
  }
  return {draw};
}

