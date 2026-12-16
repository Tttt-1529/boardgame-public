// Shared presentation-only gate. Trust the room's recorded event, never
// infer a hit from the pawn's pose/hand or the appearance of a red projectile.
const listed=new Set(['doctor','kraken']),launches=new Set(['launch','superlaunch']);
export function angelLordStrike({boss,actor,motion}={}){
 if(!listed.has(boss)||actor!=='lord'||motion?.kind!=='effect'||motion.actor!==actor||
    !launches.has(motion.card)||motion.fx?.key!=='launch'||motion.fx.actor!==actor||
    typeof motion.target!=='string'||!motion.target||motion.target===actor||motion.fx.target!==motion.target||
    !Number.isInteger(motion.serial)||!Number.isFinite(motion.start)||!Number.isFinite(motion.end)||motion.end<=motion.start)return null;
 const {variant,amount}=motion.fx;
 if(!Number.isInteger(amount)||amount<0||variant==='blocked'&&amount!==0||!['hit','blocked'].includes(variant))return null;
 return {boss,actor,target:motion.target,key:motion.card,variant,amount,contact:variant==='blocked'?.58:.62,serial:motion.serial};
}
export function angelLordReadout({game,now}={}){
 if(game?.mapId!=='angel'||game.mode!=='challenge'||!Number.isFinite(now))return null;
 const m=game.motion;
 if(!m||now<m.start||now>=m.end)return null;
 const caster=game.players?.find(p=>p.id==='lord'&&!p.bankrupt);
 const strike=angelLordStrike({boss:caster?.boss,actor:caster?.id,motion:m});
 if(!strike)return null;
 const target=game.players.find(p=>p.id===strike.target);
 if(!target)return null;
 const phase=(now-m.start)/(m.end-m.start),live=phase>=strike.contact;
 const kind=live?(strike.variant==='blocked'?'guard':'hit'):'aim';
 const targetName=String(target.name??'对手');
 const title=kind==='guard'?targetName+' · 护盾挡下，本次未扣款':kind==='aim'?
  (strike.boss==='doctor'?'镜环蓄势':'潮须蓄势')+' · '+targetName:
  targetName+' · 命中'+(strike.amount?'，扣款 '+strike.amount.toLocaleString('zh-CN'):'');
 return {kind,title,serial:strike.serial,target:strike.target};
}
