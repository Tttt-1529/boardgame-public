import {handleTableRequest} from '../../../../server/table-rooms.mjs';
import {tableRoomStore} from '../../../../server/table-db';
async function handler(request:Request){try{return await handleTableRequest(request,tableRoomStore());}catch{return Response.json({error:'好友房服务暂时不可用，请稍后重试'},{status:503,headers:{'Cache-Control':'no-store'}});}}
export const GET=handler;
export const POST=handler;
