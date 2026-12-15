import { handleRoomRequest } from '../../../../server/rooms.mjs';
import { roomStore } from '../../../../server/db';
async function handler(request:Request){try{return await handleRoomRequest(request,roomStore());}catch(e){console.error(e);return Response.json({error:'房间数据库尚未准备好，请运行数据库迁移'},{status:503});}}
export const GET=handler;
export const POST=handler;
