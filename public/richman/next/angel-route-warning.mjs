// Shows already-public room fields only. Never chooses a path or consumes an
// inventory item. The pause during movement avoids pre-announcing the result.
export function angelTimerHint(game,id){
 if(game?.mapId!=='angel'||game.motion||game.result||game.phase!=='playing')return null;
 const p=game.players?.find(q=>q.id===id),steps=p?.bomb?.steps;
 if(!Number.isSafeInteger(steps)||steps<=0||p.bankrupt)return null;
 const exactRoute=game.pending?.kind==='route'&&game.actor===id;
 const imminent=exactRoute?Number.isInteger(game.remaining)&&game.remaining>=steps:steps<=2;
 const label='定时玩具弹还剩 '+steps+' 步';
 const detail=p.shield?'护盾可挡一次伤害；路上的陷阱也会消耗它。':'这是移动步数，不是回合倒计时。';
 return {steps,imminent,exactRoute,active:game.actor===id,shield:!!p.shield,label,detail};
}
export function makeAngelRouteTimer(T){
 const object=new T.Group();object.name='angel tabletop timer';
 // Original enamel stopwatch decoration; no real-world mechanism represented.
 const f=(color)=>new T.MeshStandardMaterial({color,roughness:.58,metalness:.11});
 const casing=f(0x513755),ring=f(0xfcc968),face=f(0xffecc7),mark=f(0x9e4d36),cap=f(0xffd680);
 const g=[];
 const mesh=(geo,m,x,y,z)=>{g.push(geo);const r=new T.Mesh(geo,m);r.position.set(x,y,z);object.add(r);return r;};
 const disc=(r,d,zz,m)=>{const o=mesh(new T.CylinderGeometry(r,r,d,28),m,0,0,zz);o.rotateX(Math.PI*.5);return o;};
 disc(.305,.100,0,casing);disc(.257,.021,.060,ring);disc(.216,.014,.073,face);
 mesh(new T.BoxGeometry(.140,.1,.09),cap,0,.332,.0);
 const pointer=new T.Group();pointer.position.z=.088;object.add(pointer);
 const hand=mesh(new T.BoxGeometry(.065,.177,.020),mark,0,.075,.013);pointer.add(hand);
 const dot=mesh(new T.SphereGeometry(.042,12,8),casing,0,0,.025);pointer.add(dot);
 return {object,set(hint,ms=0,reduced=false){
   object.visible=!!hint;
   if(hint){pointer.rotation.z=-(Math.min(8,hint.steps)-1)*Math.PI*.25;ring.emissive.set(hint.imminent?0x5c260e:0x000000);ring.emissiveIntensity=hint.imminent?(reduced?.26:.29+.11*Math.sin(ms/220)):.035;}
  },dispose(){object.removeFromParent();g.forEach(x=>x.dispose());[casing,ring,face,mark,cap].forEach(x=>x.dispose());}};
}
