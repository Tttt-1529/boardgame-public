import {buildCreature as previous} from './creatures-v49.mjs';import {refineSurfaces} from './surface-refinement.mjs';
export function buildCreature(id,revision=8){const m=previous(id,6);if(revision<=6)return m;return refineSurfaces(m,revision);}
