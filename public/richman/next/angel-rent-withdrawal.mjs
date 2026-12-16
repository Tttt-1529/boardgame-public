// A visual grace beat only, during an already-authorized settlement.
// It neither keeps the bankrupt seat active nor delays the next turn/result.
const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
export function angelRentWithdrawal(g,p,role,now,{reduced=false,quality='standard'}={}){
 const m=g?.motion,fx=m?.fx,base=String(role??'').replace(/^char-/,'');
 if(g?.mapId!=='angel'||reduced||quality==='speed'||!p?.bankrupt||p.id==='lord'||p.vehicle>1||
    !['courier','fox','pilot','garden'].includes(base)||m?.kind!=='settle'||fx?.key!=='debit'||
    m.actor!==p.id||fx.target!==p.id||fx.tile!==p.position||fx.to==null||!(fx.amount>0)||
    !Number.isFinite(now)||!(m.end>m.start)||now<m.start||now>=m.end)return null;
 const t=(now-m.start)/(m.end-m.start);
 if(t>=.89)return null;
 const incl=smooth((t-.10)/.32);
 const fold=smooth((t-.47)/.42),scale=1-.96*fold;
 return {id:p.id,tile:p.position,serial:m.serial,role:base,phase:t,scale,stage:t<.16?'acknowledge':t<.53?'bow':'fold',
  head:[.35*incl,(p.position%2?.06:-.06)*incl,.09*incl],
  torso:[.21*incl,0,-.06*incl],
  left:[-.44*incl,.16*incl,-.35*incl],
  right:[-.60*incl,-.11*incl,.34*incl]};
}
