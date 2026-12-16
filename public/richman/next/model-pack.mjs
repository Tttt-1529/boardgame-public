import {batchRigidModel} from './rig-static-batch.mjs';
import * as T from '../../sports/vendor/three.module.min.js';
import {GLTFLoader} from '../../magical-athlete/presentation-v49/GLTFLoader.js';
import {clone as skeletonClone} from './rig-clone.mjs';
const ROOT=new URL('./models/',import.meta.url), ANGEL=new URL('./angel-cast/',import.meta.url);
let angelLoad=null;
let pending=null, generation=0;
const fetchFile=async (url,signal,reload=false)=>{
 const res=await fetch(url,{signal,cache:reload?'reload':'default'});
 if(!res.ok)throw Error('资源 '+url.pathname.split('/').at(-1)+' 未找到（'+res.status+'）');
 return res;
};
// The game requires the enhanced pack. Independent asset previews may report its absence.
export function loadAngelModels({strict=false,reload=false,timeout=3500}={}){
 if(angelLoad)return strict?angelLoad:angelLoad.catch(()=>null);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(Error('天使岛角色模型读取超时')),timeout);
 angelLoad=(async()=>{
  const manifest=await (await fetchFile(new URL('manifest.json',ANGEL),controller.signal,reload)).json();
  const expected=new Set(['char-courier','char-fox','char-pilot','char-garden']);
  if(manifest.schema!==1||!Array.isArray(manifest.models)||manifest.models.length!==4||manifest.models.some(s=>!expected.delete(s.id)||s.url!==s.id+'.glb'||s.bytes<20||s.bytes>1_500_000))throw Error('天使岛角色清单无效');
  const loader=new GLTFLoader(),models=new Map();
  await Promise.all(manifest.models.map(async spec=>{
   const content=await (await fetchFile(new URL(spec.url,ANGEL),controller.signal,reload)).arrayBuffer();
   if(content.byteLength!==spec.bytes||new DataView(content).getUint32(0,true)!==0x46546c67)throw Error('天使岛角色包损坏');
   const parsed=await loader.parseAsync(content,ANGEL.href);parsed.scene.updateMatrixWorld(true);
   if(!['Idle','Step','Cast','Flinch','Celebrate'].every(name=>parsed.animations.some(c=>c.name===name)))throw Error('动作剪辑不齐');
   models.set(spec.id,{model:parsed.scene,animations:parsed.animations,spec});
  }));
  return {manifest,models};
 })().catch(e=>{controller.abort();angelLoad=null;throw e;}).finally(()=>clearTimeout(timer));
 return strict?angelLoad:angelLoad.catch(()=>null);
}
export function loadModels(onProgress=()=>{},{reload=false}={}){
 if(pending)return pending;
 const ticket=++generation, abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(Error('3D 模型加载超时')),20000);
 pending=(async()=>{
  const m=await (await fetchFile(new URL('manifest.json',ROOT),abort.signal,reload)).json();
  if(m.schema!==1||!Array.isArray(m.models)||!m.models.length||m.models.length>64)throw Error('3D 模型清单不完整');
  const data=new Map(),loader=new GLTFLoader();
  let next=0,n=0;
  onProgress(0,m.models.length);
  await Promise.all(Array.from({length:4},async()=>{
   for(;;){
    const spec=m.models[next++];if(!spec)return;
    if(!/^[a-z0-9-]+\.glb$/.test(spec.url)||spec.url!==spec.id+'.glb')throw Error('3D 模型标识无效');
    const content=await (await fetchFile(new URL(spec.url,ROOT),abort.signal,reload)).arrayBuffer();
    if(content.byteLength!==spec.bytes||new DataView(content).getUint32(0,true)!==0x46546c67)throw Error(spec.id+' 不是清单中的完整模型');
    // Verify at packaging/test time. Avoid making Web Crypto a requirement on LAN play.
    const parsed=await loader.parseAsync(content,ROOT.href);
    parsed.scene.updateMatrixWorld(true);
    data.set(spec.id,{model:parsed.scene,animations:parsed.animations,spec});
    onProgress(++n,m.models.length);
   }
  }));
  return {manifest:m,models:data};
 })().catch(e=>{abort.abort();if(generation===ticket)pending=null;throw e;}).finally(()=>clearTimeout(timer));
 return pending;
}
export function duplicate(pack,id){
 const model=pack.models.get(id);
 if(!model)throw Error('缺少 3D 模型 '+id);
 if((id.startsWith('char-')||id.startsWith('spirit-'))&&!model.batchStats){
  model.batchStats=batchRigidModel(T,model.model,model.animations);
  model.model.updateMatrixWorld(true);
 }
 return {object:skeletonClone(model.model),clips:model.animations,spec:model.spec};
}
export { T };
