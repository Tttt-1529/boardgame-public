import {CARDS} from './engine/catalog.mjs';import {encodeFCM} from './engine/learning/features.mjs';const kinds=Object.keys(CARDS);
export const featureSchema='public-fcm-first-work-action-v1';
export function encodeWorkAction(observation,id,action){
 if(observation.phase!=='work'||![0,1].includes(observation.workStep)||!['next','recruit','train'].includes(action?.type))throw Error('Public first recruitment/training action only');
 const keys=Object.keys(action).sort(),allowed=action.type==='next'?['type']:action.type==='recruit'?['kind','recruiter','type']:['employee','path','trainers','type'];if(keys.some(k=>!allowed.includes(k)))throw Error('Unknown action fields are not model inputs');
 const p=observation.players.find(p=>p.id===id);if(!p)throw Error('Known acting player required');const employee=action.type==='train'?p.employees.find(e=>e.id===action.employee):null,teachers=action.type==='train'?action.trainers.map(id=>p.employees.find(e=>e.id===id)):[];
 if(action.type==='recruit'&&!CARDS[action.kind]||action.type==='train'&&(!employee||!Array.isArray(action.path)||!action.path.length||action.path.some(k=>!CARDS[k])||teachers.some(t=>!t)||teachers.length!==action.path.length))throw Error('Actor-own canonical action metadata required');
 const from=employee?.kind??null,to=action.type==='recruit'?action.kind:action.type==='train'?action.path.at(-1):null;
 return [...encodeFCM(observation,id),...['next','recruit','train'].map(t=>Number(t===action.type)),...kinds.map(k=>Number(k===from)),...kinds.map(k=>Number(k===to)),(action.path?.length??0)/8,...kinds.map(k=>teachers.filter(t=>t.kind===k).length/8)];
}
