// Render six already-dealt Werewolf seats in game order. No game state is written.
export function sixSeatWerewolfLayout(kind,game,roomSeats){
 const players=game?.players;
 if(kind!=='werewolf'||!Array.isArray(players)||players.length!==6)return null;
 const live=new Map((roomSeats??[]).map(seat=>[seat.id,seat]));
 return players.map(({id,name})=>live.get(id)??{id,name,historical:true});
}
