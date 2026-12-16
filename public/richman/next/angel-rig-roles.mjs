// One routing table for visual readouts and actuators. These are mesh
// families, not the fourteen game identities or their server turn cadence.
export const RIG_INDEX=Object.freeze([0,1,2,3,0,1,2,3,1,0,2,0,3,2]);
export const RIG_NAMES=Object.freeze(RIG_INDEX.map(n=>['courier','fox','pilot','garden'][n]));
export const PAWN_KEYS=Object.freeze(RIG_NAMES.map(name=>'char-'+name));
