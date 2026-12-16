import {env} from 'cloudflare:workers';
import {D1GlazeStore,handleGlazeRequest} from '../../../../../server/glaze-studio-worker.mjs';
async function handler(request:Request){
 const db=(env as unknown as {DB:D1Database}).DB;
 if(!db)return Response.json({error:'好友房暂时不可用'},{status:503,headers:{'Cache-Control':'no-store'}});
 return handleGlazeRequest(request,new D1GlazeStore(db));
}
export const GET=handler;
export const POST=handler;
