import {handleReplayRequest} from '../../../../server/replay.mjs';
import {roomStore} from '../../../../server/db';
async function handler(request:Request){try{return await handleReplayRequest(request,roomStore());}catch(error){console.error(error);return Response.json({error:'复盘服务暂时不可用，请重试'},{status:503});}}
export const GET=handler;
export const POST=handler;
