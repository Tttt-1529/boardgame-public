// Prefer a nearby visible side without covering the selected city's hit target.
export function cityPopoverPosition(map,city,size,viewport){
 const w=Math.min(size.width,map.width-16),h=size.height,c={left:city.left-map.left,top:city.top-map.top,right:city.right-map.left,bottom:city.bottom-map.top},gap=10;
 const candidates=[{left:c.right+gap,top:c.top-35},{left:c.left-w-gap,top:c.top-35},{left:(c.left+c.right-w)/2,top:c.bottom+gap},{left:(c.left+c.right-w)/2,top:c.top-h-gap}].map(p=>({left:Math.max(8,Math.min(map.width-w-8,p.left)),top:Math.max(8,Math.min(map.height-h-8,p.top))}));
 const intersects=p=>p.left<c.right&&p.left+w>c.left&&p.top<c.bottom&&p.top+h>c.top;
 const score=p=>{const l=map.left+p.left,t=map.top+p.top;return Math.max(0,Math.min(l+w,viewport.width)-Math.max(l,0))*Math.max(0,Math.min(t+h,viewport.height)-Math.max(t,0))-Math.hypot(p.left+w/2-(c.left+c.right)/2,p.top+h/2-(c.top+c.bottom)/2)*.1;};
 const valid=candidates.filter(p=>!intersects(p));return(valid.length?valid:candidates).sort((a,b)=>score(b)-score(a))[0];
}
