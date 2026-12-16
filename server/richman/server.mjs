import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createRichmanHandler,assertRichmanSnapshot} from './handler.mjs';
const clone=x=>structuredClone(x);
function fail(ok,msg,status=400){if(!ok)throw Object.assign(Error(msg),{status});}
export async function createRichmanRouter(dataDir,options={}){
 const directory=path.join(dataDir,'richman'),rooms=new Map(),broken=new Set();
 try{for(const file of await fs.readdir(directory)){if(!/^RM[A-F0-9]{8}\.json$/.test(file))continue;try{const bytes=await fs.readFile(path.join(directory,file));fail(bytes.length<2_000_000,'存档过大');const r=JSON.parse(bytes);assertRichmanSnapshot(r,file.slice(0,-5));rooms.set(r.code,r);}catch(e){broken.add(file.slice(0,-5));console.error('[大富翁存档] '+file+' 无法载入；原文件保留');}}}catch(e){if(e.code!=='ENOENT')throw e;}
 async function save(r){await fs.mkdir(directory,{recursive:true});const filename=path.join(directory,r.code+'.json'),temp=filename+'.'+randomBytes(6).toString('hex')+'.tmp';await fs.writeFile(temp,JSON.stringify(r),{flag:'wx'});try{await fs.rename(temp,filename);}catch(e){await fs.unlink(temp).catch(()=>{});throw e;}rooms.set(r.code,r);}

 const store={
  async read(code){return rooms.has(code)?clone(rooms.get(code)):null;},
  async count(){return rooms.size;},
  async create(r){if(rooms.has(r.code)||broken.has(r.code))return false;await save(r);return true;},
  async save(r,expected){if(rooms.get(r.code)?.version!==expected)return false;await save(r);return true;},
  async remove(code,version){if(rooms.get(code)?.version!==version)return false;await fs.rm(path.join(directory,code+'.json'),{force:true});rooms.delete(code);return true;},
  activeCodes(){return [...rooms.values()].filter(r=>r.status==='playing'&&r.game?.phase==='playing').map(r=>r.code);}
 };
 const handler=createRichmanHandler({
  ...store,
  async read(code){fail(!broken.has(code),'此房间存档需要主机检查，原存档已保留',503);return store.read(code);}
 },options);
 return {...handler,store,directory};
}
