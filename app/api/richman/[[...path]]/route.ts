import {env} from 'cloudflare:workers';
import {createRichmanHandler} from '../../../../server/richman/handler.mjs';
import {createRichmanD1Store} from '../../../../server/richman/d1.mjs';

async function handler(request:Request){
 try{
  const db=(env as unknown as {DB:D1Database}).DB;
  if(!db)throw Error('D1 binding unavailable');
  return await createRichmanHandler(createRichmanD1Store(db),{strict3d:true,advanceOnRead:true}).handle(request);
 }catch{
  return Response.json({error:'大富翁好友房服务暂不可用，请稍后重试'},{status:503,headers:{'Cache-Control':'no-store'}});
 }
}
export const GET=handler;
export const POST=handler;
