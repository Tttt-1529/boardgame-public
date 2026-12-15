// Existing room regressions need a known actor; production new games draw seats.
// Normalize only this test's in-memory store after real start/rematch handling.
import {handleTableRequest as handleRaw} from '../server/table-rooms.mjs';
export async function handleFixedSeat(request,store,...args){
 const response=await handleRaw(request,store,...args),url=new URL(request.url);
 if(response.status!==200||!/^\/api\/table-rooms\/splendor\/[^/]+\/(?:start|rematch)$/.test(url.pathname))return response;
 const body=await response.json(),raw=await store.read(body.code);
 raw.game.players.sort((a,b)=>a.id.localeCompare(b.id));raw.game.active=0;raw.game.first=0;
 store.rooms.set(body.code,raw);body.game.players.sort((a,b)=>a.id.localeCompare(b.id));body.game.active=0;body.game.first=0;
 return new Response(JSON.stringify(body),{status:response.status,headers:response.headers});
}
