/** A presentation cue describes only public room events, not card identities. */
export function acceptedCardCue(previous, current){
 if(previous?.phase!=='playing'||!['playing','finished'].includes(current?.phase))return null;
 const seen=previous.log.at(-1)?.id;
 if(!Number.isSafeInteger(seen))return null;
 for(let i=current.log.length-1;i>=0;i--){
  const event=current.log[i];
  if(!Number.isSafeInteger(event.id)||event.id<=seen)break;
  if(event.type==='draw'||event.type==='bad')return {kind:'deck',id:event.id};
  if(event.type==='play'&&event.cards?.length)return {kind:'discard',id:event.id};
  if(event.type==='finish')return {kind:'finish',id:event.id};
 }
 return null;
}

const targets={
 deck:['.card-back',[
  {transform:'translateY(0px) rotate(-6deg)'},
  {transform:'translateY(-8px) rotate(-9deg)',offset:.38},
  {transform:'translateY(0px) rotate(-6deg)'},
 ],260],
 discard:['.discard-mini .mini-card',[
  {transform:'translateY(-9px) rotate(-4deg) scale(.97)'},
  {transform:'translateY(1px) rotate(7deg)',offset:.7},
  {transform:'translateY(0px) rotate(6deg)'},
 ],260],
 finish:['#view-results',[
  {transform:'translateY(0px)'},
  {transform:'translateY(-3px)',offset:.5},
  {transform:'translateY(0px)'},
 ],230],
};
export function playCardCue(scope,cue,reduced){
 if(!cue||reduced||!targets[cue.kind])return false;
 const [selector,keys,duration]=targets[cue.kind];
 const el=scope.querySelector(selector);
 if(!el||typeof el.animate!=='function')return false;
 el.dataset.cardCue=cue.kind;
 el.animate(keys,{duration,easing:'cubic-bezier(.18,.65,.25,1)'});
 return true;
}
