import {matchLook} from './ownership.mjs';

// Take the authoritative order and the independent winning set exactly as
// recorded. A winning team can have two members in different asset ranks.
export function angelFinishRows(result,players=[]){
 if(!Array.isArray(result?.ranking)||!Array.isArray(result?.winners)||!Array.isArray(players))return [];
 const won=new Set(result.winners);
 return result.ranking.map((p,index)=>{
  const look=matchLook(players,p),status=won.has(p.id)?'winner':p.bankrupt?'out':'in';
  return {id:p.id,rank:index+1,seat:look.label,color:look.color,name:p.name,assets:p.assets,status};
 });
}

export const angelFinishMedal='<svg class="angel-finish-medal" viewBox="0 0 66 66" width="52" height="52" aria-hidden="true"><path fill="#183b4a" stroke="#8cb8b0" stroke-width="1.3" d="M33 2l23 11 8 21-11 20-20 10-21-10L2 34l8-21z"/><path fill="none" stroke="#c49c62" stroke-width="1.4" d="M33 7l17 8 9 19-9 17-17 8-17-8-9-17 9-19z"/><path fill="#eac995" d="M30 32c-11 0-18-5-19-13 9 1 16 6 22 13 6-7 13-12 22-13-1 8-8 13-19 13l3 14h-4v5h-4v-5h-4z"/><circle cx="33" cy="23.5" r="3.7" fill="#f8dfad"/><path d="M14 32h8m22 0h8M19 39h6m16 0h6" stroke="#7ec6be" stroke-width="1.4" stroke-linecap="round"/></svg>';
