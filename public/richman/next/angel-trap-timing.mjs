export const ANGEL_TRAP_POP_MS=420;
export const ANGEL_TRAP_RECOIL_MS=330;
/** Only a card-owned trap with genuine room provenance can consume this prop.
 * Mines, bombs, hazard tiles, roadblocks and their shield effects use their old beats. */
export function angelTrapContact(game,entry){
 const m=game?.motion;
 if(game?.mapId!=='angel'||m?.kind!=='walk'||!Array.isArray(m.path)||!Number.isInteger(entry?.step)||
  entry.step<1||m.path[entry.step-1]!==entry.tile||!['trap-hit','block'].includes(entry.key)||
  !game.players?.some(p=>p.id===entry.trapOwner&&p.id!==m.actor)||
  !Number.isFinite(m.start)||!Number.isFinite(m.end)||!Number.isFinite(m.cadence)||m.cadence<=0)return null;
 const at=m.start+entry.step*m.cadence;
 return at<m.end?at:null;
}
