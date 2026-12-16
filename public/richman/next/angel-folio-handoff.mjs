// Seed folio is scenery aid only. Its cover is always the same, never held-card data.
export const ANGEL_FOLIO_CONTACT=.605;
export const ANGEL_FOLIO_LAST=.82;
const cut=x=>Math.max(0,Math.min(1,x));
const drift=(t,a,b)=>{const u=cut((t-a)/(b-a));return u*u*(3-2*u);};
const ok=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function sampleAngelFolioHandoff({phase,start,hand,reduced=false}={}){
 if(reduced||!Number.isFinite(phase)||phase<.27||phase>=ANGEL_FOLIO_LAST||!ok(start)||!ok(hand))return null;
 const dx=hand.x-start.x,dy=hand.y-start.y,dz=hand.z-start.z;
 const distance=Math.hypot(dx,dy,dz);
 if(distance>4.35)return null;
 // Target meets the bound lower edge, not the art's centre; easing is
 // deterministic and pure, with a final interval held in the moving palm.
 const t=drift(phase,.315,ANGEL_FOLIO_CONTACT),off=.13;
 const bow=Math.sin(Math.PI*t);
 // The board looks over +Z at both supported pitches. Bow toward that
 // side before entering the palm; a straight line grazed the player's cap.
 const p={x:start.x+dx*t-Math.sign(dx)*bow*.23,y:start.y+(dy+off)*t+bow*.22,z:start.z+dz*t+bow*.86};
 const close=drift(phase,.52,.69);
 const compact=1-.23*drift(phase,.62,.73)-.41*drift(phase,.755,ANGEL_FOLIO_LAST);
 return {x:p.x,y:p.y,z:p.z,phase,stage:phase<.315?'offer':phase<ANGEL_FOLIO_CONTACT?'travel':'receive',
  intoPalm:t,close,compact,edgeGap:Math.hypot(p.x-hand.x,p.y-off-hand.y,p.z-hand.z),distance};
}
export function selectAngelFolioHand(nodes,start,T){
 if(!ok(start)||!Array.isArray(nodes))return null;
 let closest=null,d=Infinity;
 const tmp=new T.Vector3();
 for(const item of nodes){
  if(!item)continue;
  item.getWorldPosition(tmp);
  if(!ok(tmp))continue;
  const n=Math.hypot(tmp.x-start.x,tmp.y-start.y,tmp.z-start.z);
  if(n<d){closest=item;d=n;}
 }
 return closest;
}
