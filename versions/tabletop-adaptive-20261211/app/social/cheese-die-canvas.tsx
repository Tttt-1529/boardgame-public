import {useLayoutEffect,useRef} from 'react';

export const pips:Record<number,number[]>={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
type Vector=[number,number,number];
type Rotation=[number,number,number,number];
type Pose={orientation:Rotation;x:number;y:number;height:number;travel:number;spin:Vector;speed:number};
const faces:{value:number;normal:Vector;right:Vector;up:Vector}[]=[
 {value:1,normal:[0,0,1],right:[1,0,0],up:[0,1,0]},
 {value:6,normal:[0,0,-1],right:[-1,0,0],up:[0,1,0]},
 {value:2,normal:[1,0,0],right:[0,0,-1],up:[0,1,0]},
 {value:5,normal:[-1,0,0],right:[0,0,1],up:[0,1,0]},
 {value:3,normal:[0,1,0],right:[1,0,0],up:[0,0,-1]},
 {value:4,normal:[0,-1,0],right:[1,0,0],up:[0,0,1]},
];
const identity:Rotation=[0,0,0,1];
const initial:Pose={orientation:identity,x:-31,y:12,height:0,travel:0,spin:[0,0,1],speed:0};
const square=[[-1,-1],[1,-1],[1,1],[-1,1]];
const quarterTurn=Math.PI/2,tau=Math.PI*2,size=180,unit=90;
const bound=(n:number)=>Math.min(1,Math.max(0,n));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const arc=(t:number)=>4*t*(1-t);
export const dieLandMs=650;

function axisAngle([x,y,z]:Vector,angle:number):Rotation{
 const scale=Math.sin(angle/2)/Math.hypot(x,y,z);
 return [x*scale,y*scale,z*scale,Math.cos(angle/2)];
}
function multiply([a,b,c,d]:Rotation,[x,y,z,w]:Rotation):Rotation{
 return [d*x+a*w+b*z-c*y,d*y-a*z+b*w+c*x,d*z+a*y-b*x+c*w,d*w-a*x-b*y-c*z];
}
function dot(a:Rotation,b:Rotation){
 return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];
}
function slerp(from:Rotation,to:Rotation,t:number):Rotation{
 const angle=Math.acos(Math.min(1,Math.abs(dot(from,to)))),sign=dot(from,to)<0?-1:1;
 if(angle<1e-6)return to;
 const a=Math.sin((1-t)*angle)/Math.sin(angle),b=sign*Math.sin(t*angle)/Math.sin(angle);
 return from.map((n,i)=>n*a+to[i]*b) as Rotation;
}
const targets=[
 identity,identity,axisAngle([0,1,0],-quarterTurn),axisAngle([1,0,0],quarterTurn),
 axisAngle([1,0,0],-quarterTurn),axisAngle([0,1,0],quarterTurn),axisAngle([0,1,0],Math.PI)
];
function levelResult(value:number,from:Rotation){
 const upright=targets[value],opposite=multiply([0,0,1,0],upright);
 return Math.abs(dot(from,upright))>=Math.abs(dot(from,opposite))?upright:opposite;
}

const hops:{ms:number;height:number;spin:Vector;speed:number;x:number;y:number}[]=[
 {ms:505,height:34,spin:[.70,.48,-.51],speed:.0148,x:17,y:-8},
 {ms:355,height:17,spin:[.90,-.26,-.36],speed:.0105,x:7,y:-2.8},
 {ms:250,height:8.3,spin:[.44,-.79,.43],speed:.0079,x:3.8,y:-1},
 {ms:200,height:5.3,spin:[.71,.51,.32],speed:.0055,x:1.9,y:.52},
 {ms:160,height:3.4,spin:[.90,.20,-.39],speed:.0041,x:.7,y:.38},
 {ms:140,height:2.6,spin:[.64,-.38,.40],speed:.0033,x:.46,y:-.6},
 {ms:112,height:1.65,spin:[.80,.29,.20],speed:.0027,x:.30,y:-.27},
 {ms:88,height:1.0,spin:[.56,.63,.22],speed:.0021,x:.20,y:-.10},
];
function rollingPose(elapsed:number,index:number):Pose{
 const time=Math.max(0,elapsed+index*48),mirror=index%2?-1:1;
 let pose={...initial,x:initial.x*mirror};
 let passed=0;
 for(const hop of hops){
  const age=Math.min(hop.ms,time-passed),progress=age/hop.ms;
  const spin:Vector=[hop.spin[0],mirror*hop.spin[1],mirror*hop.spin[2]];
  const rotation=axisAngle(spin,age*hop.speed);
  const height=hop.height*arc(progress),travel=pose.travel+age*hop.speed;
  pose={orientation:multiply(rotation,pose.orientation),height,travel,spin,speed:hop.speed,
   x:pose.x+mirror*hop.x*progress,y:pose.y+hop.y*progress};
  if(progress<1)return pose;
  passed+=hop.ms;
 }
 return {...pose,speed:0};
}
function finishRoll(from:Pose,value:number){
 const orientation=levelResult(value,from.orientation);
 const angle=2*Math.acos(Math.min(1,Math.abs(dot(from.orientation,orientation))));
 const end:Pose={...initial,orientation,x:0,y:0,travel:from.travel+angle};
 return {
  end,
  sample(elapsed:number):Pose{
   const t=bound(elapsed/dieLandMs);
   if(t===0)return from;
   if(t===1)return end;
   const settle=t*t*(3-2*t),drift=1-(1-t)**3;
   // A little angular momentum carries through contact before the final face settles.
   const carry=axisAngle(from.spin,from.speed*dieLandMs*t*(1-t)**3);
   const rock=multiply(carry,slerp(from.orientation,orientation,settle));
   const first=bound(t/.51),last=bound((t-.56)/.33);
   const height=from.height*(1-first)+2.7*arc(first)+.82*arc(last);
   return {...end,orientation:rock,x:lerp(from.x,0,drift),y:lerp(from.y,0,drift),
    height,travel:from.travel+angle*settle};
  },
 };
}

function paintDie(ctx:CanvasRenderingContext2D,{orientation:[qx,qy,qz,qw],x,y,height}:Pose){
 const xx=2*qx*qx,yy=2*qy*qy,zz=2*qz*qz,xy=2*qx*qy,xz=2*qx*qz,yz=2*qy*qz;
 const wx=2*qw*qx,wy=2*qw*qy,wz=2*qw*qz;
 const orient=([x,y,z]:Vector):Vector=>[
  (1-yy-zz)*x+(xy-wz)*y+(xz+wy)*z,
  (xy+wz)*x+(1-xx-zz)*y+(yz-wx)*z,
  (xz-wy)*x+(yz+wx)*y+(1-xx-yy)*z,
 ];
 // An orthographic camera fixed perpendicular to the table does not map Z to screen X or Y.
 const project=(vector:Vector)=>{
  const [dx,dy]=orient(vector);
  return [size/2+x+unit*dx,size/2-y-unit*dy];
 };
 ctx.clearRect(0,0,size,size);
 if(height>.02){
  const shadowX=size/2+x+height*.18,shadowY=size/2-y+height*.18;
  const shadow=ctx.createRadialGradient(shadowX,shadowY,27,shadowX,shadowY,51+height*.27);
  shadow.addColorStop(0,`rgba(38,20,35,${Math.min(.29,height*.013)})`);
  shadow.addColorStop(1,'rgba(38,20,35,0)');
  ctx.fillStyle=shadow;
  ctx.fillRect(0,0,size,size);
 }
 let level=0,visible=0;
 for(const face of faces){
  const vertical=orient(face.normal)[2];
  level=Math.max(level,vertical);
  if(vertical<.001)continue;
  visible++;
  const point=(u:number,v:number)=>project(face.normal.map((n,i)=>n*.5+face.right[i]*u+face.up[i]*v) as Vector);
  const outline=new Path2D(),curve=lerp(.035,.18,vertical**3);
  for(const [i,[x,y]] of square.entries()){
   const prev=square[(i+3)%4],next=square[(i+1)%4];
   const [ax,ay]=point((x*(1-curve)+prev[0]*curve)*.5,(y*(1-curve)+prev[1]*curve)*.5);
   const [bx,by]=point((x*(1-curve)+next[0]*curve)*.5,(y*(1-curve)+next[1]*curve)*.5);
   const [cx,cy]=point(x*.5,y*.5);
   if(i===0)outline.moveTo(ax,ay);else outline.lineTo(ax,ay);
   outline.quadraticCurveTo(cx,cy,bx,by);
  }
  outline.closePath();
  const light=lerp(.62,1,vertical);
  const tone=ctx.createLinearGradient(43+x,42-y,134+x,134-y);
  tone.addColorStop(0,`rgb(${Math.round(255*light)} ${Math.round(243*light)} ${Math.round(212*light)})`);
  tone.addColorStop(1,`rgb(${Math.round(223*light)} ${Math.round(189*light)} ${Math.round(136*light)})`);
  ctx.fillStyle=tone;ctx.fill(outline);
  ctx.strokeStyle='#ba885b';ctx.lineWidth=1.4;ctx.stroke(outline);
  for(const pip of pips[face.value]){
   const x=(pip%3-1)*.205,y=(1-Math.floor(pip/3))*.205;
   ctx.beginPath();
   for(let i=0;i<16;i++){
    const a=i/16*tau,[px,py]=point(x+Math.cos(a)*.061,y+Math.sin(a)*.061);
    if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
   }
   ctx.closePath();ctx.fillStyle='#703943';ctx.fill();
  }
 }
 return {visible,level};
}

export function CheeseDie({value,index,stage}:{value?:number;index:number;stage:string}){
 const canvas=useRef<HTMLCanvasElement>(null),pose=useRef<Pose>(initial);
 const paintedPose=useRef<Pose|null>(null);
 const started=useRef<number|null>(null),landing=useRef<ReturnType<typeof finishRoll>|null>(null);
 useLayoutEffect(()=>{
  const surface=canvas.current,ctx=surface?.getContext('2d');
  if(!surface||!ctx)return;
  const begin=performance.now();
  let frame=0;
  started.current??=begin;
  if(stage==='landing')landing.current=finishRoll(pose.current,value??1);
  else if(stage!=='rolling'&&!landing.current)landing.current=finishRoll(initial,value??1);
  const draw=(now:number)=>{
   pose.current=stage==='rolling'?rollingPose(now-started.current!,index):
    stage==='landing'?landing.current!.sample(now-begin):landing.current!.end;
   if(pose.current!==paintedPose.current){
    paintedPose.current=pose.current;
    const {visible,level}=paintDie(ctx,pose.current);
    surface.dataset.faces=String(visible);
    surface.dataset.flat=level.toFixed(4);
    surface.dataset.height=pose.current.height.toFixed(2);
    surface.dataset.orientation=pose.current.orientation.map(n=>n.toFixed(5)).join(',');
    surface.dataset.rotation=pose.current.travel.toFixed(4)+',0,0';
   }
   if(stage==='rolling'||stage==='landing'&&now-begin<dieLandMs)frame=requestAnimationFrame(draw);
  };
  draw(begin);
  return()=>cancelAnimationFrame(frame);
 },[stage,value,index]);
 const fixed=stage==='landed'||stage==='returning';
 return <div className="cheese-die-viewport" data-result-value={fixed?value:undefined} role="img" aria-label={fixed?`${value}点`:'骰子翻滚中'}>
  <canvas className="cheese-die-canvas" ref={canvas} width={size} height={size} data-camera="overhead-orthographic" aria-hidden="true"/>
 </div>;
}
