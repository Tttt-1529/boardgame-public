// 3D is required even for recovering a seat. No asset state can authorize
// opening a playable lobby with a substitute board.
export function startupGate(required=[],graphics='idle',{launching=false,finished=false,issue=''}={}){
 const done=required.filter(x=>x==='done').length+(graphics==='done'?1:0);
 const coreReady=required.length>0&&required.every(x=>x==='done');
 const ready=coreReady&&graphics==='done';
 const broken=required.includes('error')||graphics==='error';
 return {done,coreReady,ready,broken,retry:!launching&&!finished&&Boolean(issue||broken),auto:!launching&&!finished&&ready&&!issue};
}
export function probeWebGL2(make=()=>document.createElement('canvas')){
 try{
  const canvas=make(),gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
  if(!gl||gl.isContextLost())return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
 }catch{return false;}
}
