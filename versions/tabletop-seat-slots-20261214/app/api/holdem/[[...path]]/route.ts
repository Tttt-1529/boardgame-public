import {handleHoldemRequest} from '../../../../server/holdem-rooms.mjs';
import {roomStore} from '../../../../server/db';
async function handler(request:Request){try{return await handleHoldemRequest(request,roomStore());}catch(e){console.error(e);return Response.json({error:'房间服务暂时不可用，请稍后重试'},{status:503});}}
export const GET=handler;
export const POST=handler;
