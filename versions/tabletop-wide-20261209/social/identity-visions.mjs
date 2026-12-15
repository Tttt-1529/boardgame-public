const folder='/social-art/visions-v1/';

export const VISION_FACES={
 'wolf-alignment':{title:'狼人',art:folder+'wolf-alignment.webp',tone:'red',
  text:'查验为狼人，无法分辨具体是哪一种狼。'},
 'good-alignment':{title:'好人',art:folder+'good-alignment.webp',tone:'blue',
  text:'查验为好人，无法分辨是平民还是神职。'},
 'merlin-or-morgana':{title:'梅林／莫甘娜',art:folder+'merlin-or-morgana.webp',tone:'gold',
  text:'这张牌代表梅林或莫甘娜，无法凭牌面区分两人。'},
 'avalon-evil':{title:'邪恶阵营',art:folder+'avalon-evil.webp',tone:'red',
  text:'梅林认出了邪恶阵营，具体身份未揭示。'},
 'seer-order':{title:'先知系',art:folder+'seer-order.webp',tone:'blue',
  text:'观察者看见的先知类席位，具体身份未揭示。'},
};

export const VISION_ART_BY_GAME={
 werewolf:['wolf-alignment','good-alignment'],
 avalon:['avalon-evil','merlin-or-morgana'],
 werewords:['seer-order','wolf-alignment'],
};

/**
 * Accept only information already granted in this seat's view.
 * The revealed roster, private notes and colour decorations never grant a clue.
 */
export function privateVisions(view,viewer){
 if(!viewer||!view?.myRole||['deal-roles','reveal','finished'].includes(view.phase)
  ||!view.players?.some(player=>player.id===viewer))return [];
 const targets=new Set(view.players.map(player=>player.id).filter(id=>id!==viewer));
 const result=new Map();
 function put(target,type,event,extra={}){
  if(!targets.has(target))return;
  if(result.get(target)?.type==='exact'&&type!=='exact')return;
  result.set(target,{key:[event,target,type,extra.role].join(':'),target,type,...extra});
 }
 if(view.kind==='werewolf'){
  for(const [index,k] of (view.knowledge??[]).entries()){
   if(!k||!k.target)continue;
   const event='check:'+index+':'+(k.round??'');
   if(k.kind==='exact'&&typeof k.role==='string')put(k.target,'exact',event,{role:k.role});
   else if(typeof k.wolf==='boolean')put(k.target,k.wolf?'wolf-alignment':'good-alignment',event);
  }
 }else if(view.kind==='avalon'){
  if(view.myRole==='merlin')for(const target of view.knownEvil??[])put(target,'avalon-evil','opening');
  if(view.myRole==='percival')for(const target of view.merlinCandidates??[])put(target,'merlin-or-morgana','opening');
 }else if(view.kind==='werewords'){
  for(const grant of view.privateIdentityClues??[]){
   if(grant.type==='seer-order'||grant.type==='wolf-alignment')put(grant.target,grant.type,'night:'+grant.source,
    grant.source==='minion'?{text:'爪牙认出了这名狼人。'}:{});
  }
  for(const k of view.knowledge??[]){
   for(const target of k?.beholderSeats??[])if(!result.has(target))put(target,'seer-order','night:observer');
  }
 }
 return [...result.values()];
}
