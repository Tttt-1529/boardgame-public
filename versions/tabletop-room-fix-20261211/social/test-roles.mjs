import {req,evil} from './config-v6.mjs';

export function assignTestRoles(game,seats){
  const choices=new Map(seats.filter(seat=>seat.testRole&&!seat.ai).map(seat=>[seat.id,seat.testRole]));
  if(!choices.size)return;
  const table=game.players.map(p=>game.tricksterIds?.includes(p.id)?'trickster':p.role);
  const spare=[...(game.spares??[])],missing=[];
  for(const role of choices.values()){
    const index=table.indexOf(role);
    if(index>=0)table.splice(index,1);
    else missing.push(role);
  }
  for(const role of missing){
    const index=spare.indexOf(role),replace=table.findIndex(card=>card!=='robber');
    req(index>=0&&replace>=0,'指定身份和本局版型冲突，请重新选择');
    spare[index]=table.splice(replace,1)[0];
  }
  for(const p of game.players)p.role=choices.get(p.id)??table.shift();
  if(game.spares)game.spares=spare;
  if(game.kind==='werewords')game.mayor=game.players.find(p=>p.role==='mayor').id;
  if(game.kind==='cheese-thief'){
    game.tricksterIds=game.players.filter(p=>p.role==='trickster').map(p=>p.id);
    for(const p of game.players)if(p.role==='trickster')p.role='sleeper';
  }
  if(game.kind==='avalon'){
    for(const p of game.players)p.knowledge=[];
    const cleric=game.players.find(p=>p.role==='cleric');
    if(cleric)cleric.knowledge=[{text:'首任队长是'+(evil(game.players[game.leader].role)?'邪恶阵营':'好人阵营')+'。此信息不随队长轮换更新。'}];
  }
}
