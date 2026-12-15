const ownerOf=(state,id)=>state.runners?.find(r=>r.id===id)?.owner;

export function turnCues(state,{beat=null,playing=false,recruitingOwner=null,previousOwner=null}={}){
 const event=beat?.skillSource??beat?.event;
 const ability=event&&(event.kind==='skill'||event.kind==='swallow');
 const skill=ability?(event.owner??ownerOf(state,event.id)):null;
 if(recruitingOwner!=null)return {owner:recruitingOwner,skill:null,kind:'draft'};
 if(state.phase==='draft')return {owner:state.draftOrder[state.draftIndex],skill:null,kind:'draft'};
 if(!playing&&['select','raceResult'].includes(state.phase))return {owner:state.nextStarter,skill:null,kind:'next'};
 if(state.phase==='race'||playing){
  const roller=beat?.kind==='dice'?ownerOf(state,beat.id):null;
  const main=state.runners?.[state.turn]?.owner;
  const acting=playing?(roller??previousOwner):main??state.pending?.owner;
  const reaction=!playing&&state.pending?.owner!==main?state.pending?.owner:null;
  return {owner:acting??main,skill:skill??reaction??null,kind:'race'};
 }
 return {owner:null,skill:null,kind:null};
}
