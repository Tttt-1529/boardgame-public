export const annotationKey=(room,id,game)=>'social-private-marks.v1:'+room+':'+id+':'+game;
export function readMarks(storage,key,ids,roles){try{const raw=JSON.parse(storage.getItem(key)??'{}');if(!raw||typeof raw!=='object'||Array.isArray(raw))return{};return Object.fromEntries(Object.entries(raw).filter(([id,role])=>ids.includes(id)&&roles.includes(role)));}catch{return{};}}
export function writeMark(storage,key,current,id,role){const next={...current};if(role)next[id]=role;else delete next[id];storage.setItem(key,JSON.stringify(next));return next;}
