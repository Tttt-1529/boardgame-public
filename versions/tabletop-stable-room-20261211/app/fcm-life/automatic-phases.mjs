import {CARDS,PRODUCTS,WORK_STEPS} from '../../engine/catalog.mjs';
import {applyAction} from '../../engine/game.mjs';
import {trainingPanelState} from '../../engine/interaction.mjs';
import {campaignOptions,entrances,adjacent,road,gardenCells,emptyArea,rect,restaurantPlacementError,tile,chainDistance} from '../../engine/board.mjs';
// A human convenience layer. The server's existing rules remain authoritative.
// Unknown or incomplete information keeps the choice on screen rather than skipping it.
export function hasWorkChoice(g,p,step=WORK_STEPS[g.workStep]){
 if(!p||!Array.isArray(p.employees)||!g.stock)return true;
 const work=p.employees.filter(e=>e.status==='work'),unused=work.filter(e=>!p.usage?.[e.id]);
 if(step==='recruit'){
  const recruiters=[{id:'ceo',cap:1},...work.filter(e=>CARDS[e.kind]?.recruit).map(e=>({id:e.id,cap:CARDS[e.kind].recruit}))];
  for(const r of recruiters.filter(r=>(p.usage?.[r.id]??0)<r.cap))for(const[k,c]of Object.entries(CARDS))if(c.entry){try{applyAction(g,p.id,{type:'recruit',recruiter:r.id,kind:k});return true;}catch{}}
  return false;
 }
 if(step==='train')return p.employees.some(e=>e.virtual)||trainingPanelState(g,p).trainable.length>0;
 if(step==='campaign')return work.some(e=>CARDS[e.kind]?.marketing&&campaignOptions(g,p,e,{fast:true}).length>0);
 if(step==='produce')return unused.some(e=>{const c=CARDS[e.kind];if(!c)return true;if(c.produce||e.kind==='errand_boy')return true;return c.drinks&&p.restaurants.some(r=>r.open&&(c.flight||entrances(p,r).some(s=>adjacent(s).some(q=>road(g.board,q)))));});
 if(step==='develop'){
  if(!unused.some(e=>CARDS[e.kind]?.develop))return false;
  if((g.gardensUsed??0)<8&&g.board.houses.some(h=>!h.garden&&['north','south','east','west'].some(side=>emptyArea(g,gardenCells(h,side)))))return true;
  if(!Array.from({length:8},(_,i)=>21+i).some(id=>!g.board.houses.some(h=>h.id===id)))return false;
  for(let y=0;y<g.board.height-1;y++)for(let x=0;x<g.board.width-1;x++)for(const rotate of[false,true]){const cells=rect(x,y,rotate?3:2,rotate?2:3);if(emptyArea(g,cells)&&cells.some(c=>adjacent(c).some(q=>road(g.board,q))))return true;}
  return false;
 }
 if(step==='restaurant'){
  const managers=unused.filter(e=>CARDS[e.kind]?.restaurant);if(!managers.length)return false;
  for(const e of managers){const moves=e.kind==='regional_manager'?[null,...p.restaurants]:[null];for(const move of moves){if(!move&&p.restaurants.length>=3)continue;for(let y=0;y<g.board.height-1;y++)for(let x=0;x<g.board.width-1;x++)for(let door=0;door<4;door++){
   if(restaurantPlacementError(g,p,{x,y,door},false,move?.id))continue;
   if(e.kind==='local_manager'){const cell=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]][door],t=tile(cell);if(chainDistance(g,p,rect(t[0]*5,t[1]*5,5,5))>3)continue;}
   return true;
  }}}
  return false;
 }
 return true;
}
export function automaticPhaseAction(room,{playing=false,catchingUp=false,busy=false,paused=false,hidden=false,confirmEnd=true}={}){
 const g=room?.game,p=g?.players?.find(p=>p.id===room.myId);
 if(!g||!p||p.ai||room.membership?.away||!g.pendingPlayers?.includes(p.id)||playing||catchingUp||busy||paused||hidden)return null;
 try{
  if(['dinner','marketing'].includes(g.phase))return {type:'resolve'};
  if(g.phase==='payday'&&p.employees.length===0)return {type:'pay',fire:[]};
  if(g.phase==='cleanup'&&(!(p.milestones.freezer!==undefined&&p.milestones.freezer<g.round)||PRODUCTS.every(k=>p.inventory[k]===0)))return {type:'cleanup',keep:{}};
  if(g.phase==='work'&&(!confirmEnd||g.workStep<WORK_STEPS.length-1)&&!hasWorkChoice(g,p))return {type:'next'};
 }catch{return null;}
 return null;
}
