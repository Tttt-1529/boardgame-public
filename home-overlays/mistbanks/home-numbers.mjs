import {randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import {join} from 'node:path';

const codeRx=/^[A-Z2-9]{6}$/;
const numberRx=/^\d{6,9}$/;
export async function addonNumbers(addon){
 const dir=addon.privatePath,file=join(dir,'number-directory-v1.json');
 let entries={};
 try{
  const raw=JSON.parse(await fs.readFile(file,'utf8'));
  if(raw.version!==1||!raw.entries||Array.isArray(raw.entries)||Object.entries(raw.entries).some(([n,c])=>!numberRx.test(n)||!codeRx.test(c))||new Set(Object.values(raw.entries)).size!==Object.keys(raw.entries).length)throw Error('大厅扩展房号索引无效');
  entries=raw.entries;
 }catch(e){if(e.code!=='ENOENT')throw e;}
 const info=(number,code)=>({number,game:addon.id,code,path:'/'+addon.id+'?room='+code,name:addon.title});
 return {
  has:number=>Object.hasOwn(entries,number),
  async resolve(number){
   const code=entries[number];
   return code&&await addon.read(code)?info(number,code):null;
  },
  async ensure(code,allocate,occupied){
   if(!codeRx.test(code))throw Error('大厅扩展内部房间编号无效');
   const entry=Object.entries(entries).find(([,v])=>v===code);
   if(entry&&!await occupied(entry[0]))return entry[0]; // After rollback, an original room always keeps its number.
   const number=await allocate(),next={...entries};
   if(entry)delete next[entry[0]];
   next[number]=code;
   const temporary=file+'.'+randomBytes(8).toString('hex');
   await fs.mkdir(dir,{recursive:true});await fs.writeFile(temporary,JSON.stringify({version:1,entries:next}),{flag:'wx',mode:0o600});
   try{await fs.rename(temporary,file);}catch(e){await fs.unlink(temporary).catch(()=>{});throw e;}
   entries=next;
   return number;
  }
 };
}
