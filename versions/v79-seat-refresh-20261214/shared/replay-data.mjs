// Public-state deltas only. Never run game actions in the viewer.
export function replayChanges(before,after,path=[]){
 if(JSON.stringify(before)===JSON.stringify(after))return [];
 if(!before||!after||typeof before!=='object'||typeof after!=='object'||Array.isArray(before)||Array.isArray(after))return [{path,value:structuredClone(after)}];
 const rows=[];for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  if(!(key in after))rows.push({path:[...path,key],remove:true});else rows.push(...replayChanges(before[key],after[key],[...path,key]));
 }return rows;
}
export function applyReplayChanges(before,changes){
 let result=structuredClone(before);
 for(const change of changes){
  if(!Array.isArray(change.path)||change.path.some(k=>typeof k!=='string'||['__proto__','prototype','constructor'].includes(k)))throw Error('Invalid replay path');
  if(!change.path.length){result=structuredClone(change.value);continue;}
  let parent=result;for(const key of change.path.slice(0,-1)){if(!parent||typeof parent!=='object')throw Error('Invalid replay state');parent=parent[key];}
  const key=change.path.at(-1);if(!parent||typeof parent!=='object')throw Error('Invalid replay state');if(change.remove)delete parent[key];else parent[key]=structuredClone(change.value);
 }return result;
}
