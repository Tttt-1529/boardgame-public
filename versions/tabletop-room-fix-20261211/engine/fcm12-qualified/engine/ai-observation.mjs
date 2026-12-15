import { viewFor } from './game.mjs';
import { normalizeObservation } from './ai-actions.mjs';

// One representation for live decisions AND simulated continuations. UI-only
// fields must not make identical game positions miss the continuation cache.
export function decisionObservation(g,id){
 const observation=normalizeObservation(viewFor(g,id));
 delete observation.pendingPlayers;delete observation.version;delete observation.log;
 if(['reserve','restructure'].includes(g.phase)){observation.submitted=[];observation.ready=[];}
 else delete observation.submitted;
 return observation;
}
export const decisionKey=observation=>JSON.stringify(observation);
