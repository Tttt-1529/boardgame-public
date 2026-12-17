import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {mkdir,chmod} from 'node:fs/promises';

const codeRx=/^[A-Z2-9]{6}$/;
const tokenRx=/^[a-f0-9]{48}$/;
export async function createAddonHome(dataDir,{id,title,openStore,handleGame}){
 if(!['mistbanks','lantern-relay','loomshift-weavers','kitecrest-banners'].includes(id))throw Error('未知大厅游戏');
 const prefix='/api/'+id+'/rooms';
 const matcher=new RegExp('^'+prefix+'/([A-Z2-9]{6})(?:/(join|ready|start|act|again))?$');
 const privatePath=join(dataDir,'home-addons',id);
 await mkdir(privatePath,{recursive:true,mode:0o700});
 if(process.platform!=='win32')await chmod(privatePath,0o700);
 const store=await openStore(privatePath);
 const read=code=>codeRx.test(code)?store.read(code,Date.now()):null;
 const match=(room,token)=>room&&tokenRx.test(token??'')?room.players.findIndex(row=>row.hash===createHash('sha256').update(token).digest('hex')):-1;
 const metadata=(number,code)=>({number,code,game:id,path:'/'+id+'?room='+code,name:title});
 const json=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 return {
  id,title,privatePath,read,routeCode:url=>matcher.exec(new URL(url).pathname)?.[1],
  seat:async(number,code,token)=>{
   const room=await read(code),i=match(room,token);
   if(i<0)return null;
   return {...metadata(number,code),seatName:room.players[i].name,count:room.players.length,capacity:2,phase:room.game?.phase??'lobby'};
  },
  async handle(request,player,ensure,resume,remember){
   const url=new URL(request.url),path=url.pathname;
   const m=matcher.exec(path);
   const code=m?.[1],operation=m?.[2];
   const name=player.name;
   const mint=request.method==='POST'&&(path===prefix||operation==='join');
   const credential=/^Bearer ([0-9a-f]{48})$/.exec(request.headers.get('authorization')??'')?.[1];
   if(request.method==='POST'&&request.headers.has('origin')&&request.headers.get('origin')!==url.origin)return json('请从当前页面操作。',403);
   if(mint){
    const raw=await request.text();
    if(Buffer.byteLength(raw)>4096)return json('操作过长。',413);
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json('请选择 JSON 提交。',415);
    let body;try{body=JSON.parse(raw);}catch{return json('操作格式无效。',400);}
    if(!body||typeof body!=='object'||Array.isArray(body))return json('操作格式无效。',400);
    if(code){
     const saved=resume(code);
     if(saved&&match(await read(code),saved)>=0){
      const headers=new Headers(request.headers);headers.set('authorization','Bearer '+saved);
      const response=await handleGame(new Request(new URL(prefix+'/'+code,url),{headers}),store);
      if(!response.ok)return response;
      const data=await response.json(),number=await ensure(code);
      remember(number,code,saved);
      return Response.json({...data,token:saved,roomHub:metadata(number,code)},{headers:response.headers});
     }
    }
    request=new Request(url,{method:'POST',headers:request.headers,body:JSON.stringify({...body,name})});
   }else if(code&&credential){
    const room=await read(code),i=match(room,credential);
    if(i>=0&&room.players[i].name!==name)return json('此原座属于不同的大厅账号。',403);
   }
   const response=await handleGame(request,store);
   if(!response.ok)return response;
   const data=await response.json();
   const number=await ensure(data.code);
   if(data.token||credential)remember(number,data.code,data.token??credential);
   return Response.json({...data,roomHub:metadata(number,data.code)},{status:response.status,headers:response.headers});
  }
 };
}
