// Display order only. Never reorder the engine's employee array or management slots.
import {CARDS} from './catalog.mjs';
const groups=['management','people','marketing','kitchen','buyer','price','expansion','service'];
const kinds=Object.keys(CARDS);
export function sortEmployeeCards(employees,priority=[]){
 const highlighted=new Set(employees.filter(e=>priority.includes(e.id)).map(e=>e.kind));
 return [...employees].sort((a,b)=>(Number(highlighted.has(b.kind))-Number(highlighted.has(a.kind)))||compare(a,b));
}
function compare(a,b){
 const ga=groups.indexOf(CARDS[a.kind]?.group),gb=groups.indexOf(CARDS[b.kind]?.group);
 return (ga<0?99:ga)-(gb<0?99:gb)||(kinds.indexOf(a.kind)<0?999:kinds.indexOf(a.kind))-(kinds.indexOf(b.kind)<0?999:kinds.indexOf(b.kind))||String(a.kind).localeCompare(String(b.kind))||String(a.id).localeCompare(String(b.id),'en',{numeric:true});
}
