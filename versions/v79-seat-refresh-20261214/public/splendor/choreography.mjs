// Public presentation only. This same sequence sets the server's turn barrier.
export function choreography(event){
 const steps=[],tokens=[];let at=0,cursor='seat';
 const step=(type,ms,anchor=cursor,extra={})=>{const s={type,start:at,end:at+ms,from:cursor,anchor,...extra};steps.push(s);at=s.end;cursor=anchor;return s;};
 const reach=(anchor,ms=320,extra={})=>step('reach',ms,anchor,extra);
 const pick=(chip,anchor,{payment=false}={})=>{
  reach(anchor,payment?220:340);const grip=step('pinch',160,anchor,{pose:'chip'}),id=tokens.length;
  tokens.push({id,color:chip.color,count:chip.count,pickAt:grip.end,from:anchor,to:null,releaseAt:null,payment});
  step('lift',120,anchor,{pose:'chip',lift:15});return tokens[id];
 };
 let card=null,refill=null;if(event.kind==='pass')return{steps,tokens,card,refill,duration:0};step('enter',160,'seat');
 if(event.kind==='take'||event.kind==='double'){
  for(const chip of event.chips.filter(c=>c.direction==='to-player'))for(let i=0;i<chip.count;i++)pick({...chip,count:1},'bank:'+chip.color);
  reach('seat',500,{lift:16,pose:'chip'});const drop=step('release',240,'seat');
  for(const token of tokens){token.to='own:'+token.color;token.releaseAt=drop.end;token.dropStart=drop.start;}
 }else if(event.kind==='buy'||event.kind==='return'){
  // Gather the full payment into one held stack; visit the bank only once.
  for(const chip of event.chips.filter(c=>c.direction==='to-bank'))pick(chip,'own:'+chip.color,{payment:true});
  if(tokens.length){reach('bank',460,{pose:'chip',lift:18});const drop=step('release',220,'bank');for(const token of tokens){token.to='bank:'+token.color;token.dropStart=drop.start;token.releaseAt=drop.end;}}
  if(event.kind==='buy'){
   reach('card',400);step('card-grip',180,'card',{pose:'card'});const lift=step('card-lift',140,'card',{pose:'card',lift:18});
   card={pickAt:lift.start,flipStart:null,flipEnd:null,goldAt:null,releaseAt:0,dropStart:0};
   reach('seat-card',520,{pose:'card',lift:20});const drop=step('card-release',220,'seat-card',{pose:'card'});card.dropStart=drop.start;card.releaseAt=drop.end;
  }
 }else if(event.kind==='reserve'||event.kind==='reserveBlind'){
  const gold=event.chips.find(c=>c.color==='gold'&&c.direction==='to-player'),token=gold?pick({...gold,count:1},'bank:gold'):null;
  reach('card',420,{pose:token?'chip':'open',lift:14});step('card-grip',180,'card',{pose:'card'});
  const lift=step('card-lift',140,'card',{pose:'card',lift:18}),flip=step('card-flip',460,'card',{pose:'card',lift:22});
  card={pickAt:lift.start,flipStart:flip.start,flipEnd:flip.end,goldAt:null,dropStart:0,releaseAt:0};
  if(token){const place=step('gold-on-back',240,'card',{pose:'card',lift:18});card.goldAt=place.end;token.cardStart=place.start;token.cardAt=place.end;}
  reach('seat-card',540,{pose:'card',lift:18});const drop=step('card-release',220,'seat-card',{pose:'card'});card.dropStart=drop.start;card.releaseAt=drop.end;
  if(token){token.to='own:gold';token.dropStart=drop.start;token.releaseAt=drop.end;}
 }else{reach('market',420);step('acknowledge',360,'market');reach('seat',400);}
 // Reveal only the new PUBLIC market card, after the purchased/reserved card lands.
 if(event.refill){reach('deck',300,{pose:'card'});const grip=step('refill-grip',120,'deck',{pose:'card'}),fly=step('refill-flight',380,'refill',{pose:'card',lift:16}),flip=step('refill-flip',360,'refill',{pose:'card'});refill={pickAt:grip.end,arriveAt:fly.end,flipStart:flip.start,flipEnd:flip.end};step('refill-release',140,'refill');}
 step('retreat',200,'seat');return{steps,tokens,card,refill,duration:at};
}
export function phaseAt(plan,elapsed){return plan.steps.find(s=>elapsed<s.end)??plan.steps.at(-1)??null;}
// Ease into each grip; a small arc lifts the wrist clear of the table.
export function sampleHand(plan,elapsed,anchors){
 const phase=phaseAt(plan,elapsed);if(!phase)return null;
 const index=plan.steps.indexOf(phase),previous=plan.steps[index-1],p=Math.max(0,Math.min(1,(elapsed-phase.start)/(phase.end-phase.start))),q=p*p*(3-2*p),a=anchors(phase.from),b=anchors(phase.anchor),moving=phase.from!==phase.anchor;
 const liftA=previous?.lift??0,liftB=phase.lift??0,grip=s=>s?.pose==='card'?0.65:s?.pose==='chip'?1:0;
 return{phase,p,x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q-(moving?Math.sin(Math.PI*p)*18:0),lift:liftA+(liftB-liftA)*q,grip:grip(previous)+(grip(phase)-grip(previous))*q,cardGrip:phase.pose==='card',opacity:phase.type==='enter'?q:phase.type==='retreat'?1-q:1,angle:moving?Math.sin(Math.PI*p)*Math.max(-10,Math.min(10,(b.x-a.x)/32)):0};
}
