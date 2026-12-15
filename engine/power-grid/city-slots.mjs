export const HOUSE_PRICES = [10,15,20];

export function citySlots(game,city){
  const owners=game.players.filter(player=>player.cities.includes(city.id));
  const byId=new Map(owners.map(player=>[player.id,player]));
  const slots=HOUSE_PRICES.map((_,index)=>byId.get(game.citySlots?.[city.id]?.[index])??null);
  const used=new Set(slots.filter(Boolean).map(player=>player.id));

  if(used.size<owners.length){
    // Old saves have the paid house price in the confirmed construction log.
    for(const entry of game.log??[]){
      for(const player of owners){
        if(used.has(player.id))continue;
        const prefix=`${player.name} 接入${city.name}，支付 `;
        if(!entry.text.startsWith(prefix))continue;
        const amount=Number(/＋建房 (10|15|20)）。$/.exec(entry.text)?.[1]);
        const index=HOUSE_PRICES.indexOf(amount);
        if(index>=0&&!slots[index]){slots[index]=player;used.add(player.id);break;}
      }
    }
    for(const player of owners){
      if(used.has(player.id))continue;
      const next=slots.indexOf(null);
      if(next>=0)slots[next]=player;
    }
  }
  return slots;
}

export function recordCitySlot(game,city,playerId,price){
  const slots=citySlots(game,city).map(player=>player?.id??null);
  slots[HOUSE_PRICES.indexOf(price)]=playerId;
  (game.citySlots??={})[city.id]=slots;
}
