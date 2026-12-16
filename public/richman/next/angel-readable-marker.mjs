/**
 * Sparse active-pawn accent. Exactly one draw call, no canvas, DOM or texture.
 * Attach to a stable footing, not the animated up/down pose; show only the
 * active or interacted pawn. Pixels-per-world must use CSS pixels multiplied
 * by any inherited x/z scale. The owner costume remains the primary color cue.
 */
const planes=new WeakMap();
const vertex=`
varying vec2 vSeat;
void main(){
 vSeat=uv*2.0-1.0;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const fragment=`
varying vec2 vSeat;
uniform vec3 teamColor;
uniform float seatNumber;
uniform float pulse;
float disk(vec2 p,vec2 c,float r,float sm){
 return 1.0-smoothstep(r-sm,r+sm,length(p-c));
}
float rim(float d,float lo,float hi,float sm){
 return smoothstep(lo-sm,lo+sm,d)*(1.0-smoothstep(hi-sm,hi+sm,d));
}
void main(){
 vec2 p=vSeat;
 float r=length(p),sm=clamp(fwidth(r)*.73,.011,.055);
 vec3 ink=vec3(.009,.016,.030),paper=vec3(.97,.94,.81);
 float ring=rim(r,.52,.86,sm);
 float colorBand=rim(r,.595,.758,sm);
 float paperEdge=rim(r,.76,.833,sm)*.90;
 // Keep pulse in the small outer outline, not in the identity color or pips.
 float glow=rim(r,.862,.92,sm)*(.14+.17*pulse);
 float a=max(max(ring*.94,glow),colorBand);
 vec3 col=mix(ink,paper,paperEdge);
 col=mix(col,teamColor,colorBand);

 // Four possible hatch codes as dots in the near/front half, along a small
 // recessed medallion. A space between it and the team ring keeps it legible.
 vec2 c=vec2(0.,-.755);
 vec2 b=vec2(p.x,(p.y-c.y)*1.47);
 float center=length(b);
 float tag=disk(b,vec2(0.),.282,sm);
 float trim=rim(center,.241,.278,sm);
 float dotField=0.;
 for(int i=0;i<4;i++){
  float j=float(i);
  if(j<seatNumber) {
   vec2 mark=vec2((j-(seatNumber-1.)*.5)*.112,-.766);
   dotField=max(dotField,disk(p,mark,.043,sm*.60));
  }
 }
 col=mix(col,ink,tag);
 col=mix(col,paper,max(trim,dotField));
 a=max(a,max(tag*.97,dotField));
 if(a<.015)discard;
 gl_FragColor=vec4(col,a);
 #include <colorspace_fragment>
}
`;
const finite=(n,f)=>Number.isFinite(n)?n:f;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function makeAngelReadableMarker(T,{color='#D6C37A',seatIndex=0,pixels=42}={}){
 let geometry=planes.get(T);
 if(!geometry){geometry=new T.PlaneGeometry(2,2);geometry.rotateX(-Math.PI/2);planes.set(T,geometry);}
 const tone=/^#[0-9a-f]{6}$/i.test(color)?color:'#D6C37A';
 const seat=Number.isInteger(seatIndex)?((seatIndex%4)+4)%4:0;
 const material=new T.ShaderMaterial({
  uniforms:{teamColor:{value:new T.Color(tone)},seatNumber:{value:seat+1},pulse:{value:0}},
  vertexShader:vertex,fragmentShader:fragment,transparent:true,depthTest:true,depthWrite:false,
  toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 });
 const object=new T.Mesh(geometry,material);
 object.name='angel_active_seat_floor_marker';object.position.y=.018;object.renderOrder=4;
 object.userData.seatIndex=seat;object.userData.markerColor=tone.toLowerCase();
 const diameter=clamp(finite(pixels,42),31,61);
 function setPixels(pixelsPerWorld){
  const radius=clamp(diameter/(2*Math.max(1,finite(pixelsPerWorld,34))),.46,.89);
  object.scale.set(radius,1,radius);
 }
 function setPulse(progress=0){material.uniforms.pulse.value=clamp(finite(progress,0),0,1);}
 setPixels(34);
 let done=false;
 function dispose(){if(done)return;done=true;object.removeFromParent();material.dispose();}
 return {object,setPixels,setPulse,dispose};
}
