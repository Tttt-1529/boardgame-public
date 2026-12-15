export const TILE_PATTERNS={
 1:[[30,40]],2:[[30,23],[30,58]],3:[[17,18],[30,40],[43,62]],
 4:[[17,23],[43,23],[17,58],[43,58]],5:[[16,20],[44,20],[30,40],[16,60],[44,60]],
 6:[[17,18],[43,18],[17,40],[43,40],[17,62],[43,62]],
 7:[[14,16],[30,23],[46,30],[17,48],[43,48],[17,66],[43,66]],
 8:[[17,14],[43,14],[17,32],[43,32],[17,50],[43,50],[17,68],[43,68]],
 9:[[14,18],[30,18],[46,18],[14,40],[30,40],[46,40],[14,62],[30,62],[46,62]],
};
export const WAN_NUMERALS='一二三四五六七八九';
// Logs are capped at 120 entries; compare the overlapping suffix, not lengths.
export function mahjongActionNotice(before,after){
 const a=before?.log??[],b=after?.log??[];let overlap=Math.min(a.length,b.length);
 while(overlap&&a.slice(-overlap).some((line,i)=>line!==b[i]))overlap--;
 const added=b.slice(overlap),detail=added.find(line=>/胡牌|暗杠|杠了|碰了|换三张完成/.test(line));
 if(!detail)return null;
 return {label:/胡牌/.test(detail)?'胡':/暗杠|杠了/.test(detail)?'杠':/碰了/.test(detail)?'碰':'换三张',detail};
}
export function wallStacks(remaining){const sides=[[],[],[],[]];for(let i=0;i<Math.ceil(remaining/2);i++)sides[Math.min(3,Math.floor(i/Math.max(1,Math.ceil(Math.ceil(remaining/2)/4))))].push(Math.min(2,remaining-i*2));return sides;}
