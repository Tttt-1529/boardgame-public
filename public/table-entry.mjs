// Shared by the main lobby and standalone tables; retain the original credential store.
export const TABLE_GAMES=['splendor','exploding-kittens'];
export const isTableGame=game=>TABLE_GAMES.includes(game);
export const tableSessionKey=game=>'table.rooms.'+game+'.v1';
export const tableRoomEndpoint=game=>'/api/table-rooms/'+game;
export function validTableSession(game,s){return isTableGame(game)&&!!s&&typeof s.code==='string'&&new RegExp('^'+(game==='splendor'?'SP':'EK')+'[A-F0-9]{6}$').test(s.code)&&typeof s.token==='string'&&/^(?:[a-f0-9]{48}|[a-f0-9]{64})$/.test(s.token);}
export function tableSessions(game,storage){
 try{storage??=localStorage;const raw=JSON.parse(storage.getItem(tableSessionKey(game))||'{}');return Object.entries(raw||{}).map(([code,s])=>({...s,code})).filter(s=>validTableSession(game,s)).sort((a,b)=>(b.at||0)-(a.at||0));}catch{return[];}
}
export function rememberTableSession(game,s,storage=localStorage){
 if(!validTableSession(game,s))throw Error('无效席位凭据');
 const all=Object.fromEntries(tableSessions(game,storage).map(s=>[s.code,s]));all[s.code]={...all[s.code],...s};storage.setItem(tableSessionKey(game),JSON.stringify(all));
}
export function forgetTableSession(game,code,storage=localStorage){storage.setItem(tableSessionKey(game),JSON.stringify(Object.fromEntries(tableSessions(game,storage).filter(s=>s.code!==code).map(s=>[s.code,s]))));}
export function tableRoomSummary(game,row){
 const g=row.game,status=!g?'等待开局':g.phase==='finished'?'本局已结束':game==='splendor'?'第 '+g.round+' 轮':'第 '+g.turnCount+' 次行动';
 return `${status} · ${row.seats.length} 位玩家 · ${row.host===row.myId?'你是房主':'玩家'}`;
}
// The outer summary does not need card identities, private pending choices,
// logs, or any seat credential. The original inner table keeps its own view.
export function tableOverviewSnapshot(room,kind=room?.kind){
 if(!isTableGame(kind)||!Array.isArray(room?.game?.players))return null;
 const g=room.game;
 const counts=(p,field,key)=>Array.isArray(p[field])?p[field].length:Number.isSafeInteger(p[key])?p[key]:undefined;
 const values=(source,keys)=>Object.fromEntries(keys.flatMap(k=>Number.isFinite(source?.[k])?[[k,source[k]]]:[]));
 const colors=['white','blue','green','red','black','gold'];
 const players=g.players.map(p=>({
  id:p.id,name:p.name,...(typeof p.alive==='boolean'&&{alive:p.alive}),
  ...values(p,['score','points','handCount','cardsCount']),
  ...(kind==='splendor'&&{tokens:values(p.tokens,colors),bonuses:values(p.bonuses,colors),
   developmentCount:counts(p,'cards','developmentCount'),reservedCount:counts(p,'reserved','reservedCount'),nobleCount:counts(p,'nobles','nobleCount')}),
 }));
 return {code:room.code,kind,myId:room.myId,version:room.version,game:{players,active:g.active,phase:g.phase}};
}
