// Screen-local safe placement of the already-authorized property receipt.
// Candidate hold bounds include intro, stamp and outtro; no last-frame jump.
const ok=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const valid=r=>ok(r)&&Number.isFinite(r.width)&&Number.isFinite(r.height)&&r.width>0&&r.height>0;
const hit=(a,b,pad)=>a.x+a.width+pad>b.x&&b.x+b.width+pad>a.x&&a.y+a.height+pad>b.y&&b.y+b.height+pad>a.y;
export function chooseAngelDeedPocket({anchor,viewport,bounds,ratio,protectedRects=[]}={}){
 if(!ok(anchor)||!(viewport?.width>=200&&viewport?.height>=135)||!Number.isFinite(ratio)||ratio<=0||!Array.isArray(bounds?.min)||!Array.isArray(bounds?.max))return null;
 const w=viewport.width,h=viewport.height,preferred=anchor.x>w*.52?-1:1;
 const modelWidth=bounds.max[0]-bounds.min[0];if(!(modelWidth>0))return null;
 // Use CSS pixels, not backing-buffer pixels. The first prototype was only
 // ~25 px on a typical desktop board; reserve 42–52 where there is room.
 const target=Math.min(52,Math.max(36,w*.061));
 const scale=Math.min(1.86,Math.max(.91,target/(modelWidth*ratio)));
 const scaleBy=scale*ratio;
 const l=Math.abs(bounds.min[0])*scaleBy,r=Math.abs(bounds.max[0])*scaleBy;
 const t=Math.abs(bounds.max[1])*scaleBy,b=Math.abs(bounds.min[1])*scaleBy;
 const padding=7,block=protectedRects.filter(valid);
 const dx=Math.max(43,(l+r)*.82),dy=Math.max(38,(t+b)*.75);
 const candidates=[
  [preferred*dx*1.10,-dy*.83],[preferred*dx*1.04,dy*.47],
  [-preferred*dx*1.06,-dy*.83],[-preferred*dx,dy*.53],
  [preferred*dx*1.60,-dy*.12],[-preferred*dx*1.54,-dy*.10],
  [preferred*dx*.45,-dy*1.48],[-preferred*dx*.45,-dy*1.52]
 ];
 for(const [u,v] of candidates){
  const x=anchor.x+u,y=anchor.y+v,rect={x:x-l,y:y-t,width:l+r,height:t+b};
  if(!valid(rect)||rect.x<padding||rect.y<padding||rect.x+rect.width>w-padding||rect.y+rect.height>h-padding)continue;
  if(block.some(o=>hit(rect,o,padding)))continue;
  return {x,y,scale,rect,side:u<0?-1:1};
 }
 return null; // The live turn log, owner label and voice still carry the sale.
}
