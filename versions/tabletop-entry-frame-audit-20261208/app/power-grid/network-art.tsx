'use client';
import {CompanyHouse,type HouseTier} from './company-houses';
import atlas from './atlas-outlines.json';
type City={id:string;x:number;y:number;region:string};
type Region={id:string;color:string;name:string};
function hull(points:number[][]){const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cross=(o:number[],a:number[],b:number[])=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const a:number[][]=[],b:number[][]=[];for(const q of p){while(a.length>1&&cross(a.at(-2)!,a.at(-1)!,q)<=0)a.pop();a.push(q);}for(const q of p.slice().reverse()){while(b.length>1&&cross(b.at(-2)!,b.at(-1)!,q)<=0)b.pop();b.push(q);}return a.slice(0,-1).concat(b.slice(0,-1));}
function territory(cities:City[]){const points=cities.flatMap(c=>[[-30,-21],[30,-21],[30,24],[-30,24]].map(([x,y])=>[c.x+x,c.y+y])),p=hull(points);if(!p.length)return '';const mid=(a:number[],b:number[])=>[(a[0]+b[0])/2,(a[1]+b[1])/2];return 'M'+mid(p.at(-1)!,p[0]).join(' ')+' '+p.map((q,i)=>'Q'+q.join(' ')+' '+mid(q,p[(i+1)%p.length]).join(' ')).join(' ')+'Z';}
export function MapLandscape({map,cities,regions,viewBox,mapTransform,id}:{map:string;cities:City[];regions:Region[];viewBox:string;mapTransform:string;id:string}){
 const [x,y,w,h]=viewBox.split(/[ ,]+/).map(Number);
 const districts=regions.map(region=>({...region,path:territory(cities.filter(c=>c.region===region.id))})).filter(region=>region.path);
 const geography=atlas[map as keyof typeof atlas]??atlas.germany;
 return <g className="pg-landscape" data-map-treatment="dispatch-chart" aria-hidden="true" pointerEvents="none">
  <defs>
   <clipPath id={id+'frame'}><rect x={x} y={y} width={w} height={h} rx="16"/></clipPath>
   <radialGradient id={id+'board'} cx=".44" cy=".36" r=".82"><stop stopColor="#183945"/><stop offset="1" stopColor="#10262f"/></radialGradient>
   <pattern id={id+'grid'} width="55" height="55" patternUnits="userSpaceOnUse">
    <path d="M55 0H0V55" fill="none" stroke="#bac8b6" strokeWidth=".8" opacity=".17"/>
   </pattern>
  </defs>
  <rect x={x} y={y} width={w} height={h} rx="16" fill={'url(#'+id+'board)'}/>
  <g clipPath={'url(#'+id+'frame)'}>
   <g transform={mapTransform} fillRule="evenodd" data-atlas-outline={map}>
    {geography.neighbors.map((d,i)=><path key={i} d={d} className="pg-atlas-border pg-atlas-neighbor"/>)}
    {geography.land.map((d,i)=><path key={i} d={d} className="pg-atlas-border pg-atlas-land"/>)}
    {geography.water.map((d,i)=><path key={i} d={d} className="pg-atlas-border pg-atlas-water"/>)}
   </g>
   <rect x={x} y={y} width={w} height={h} fill={'url(#'+id+'grid)'}/>
   {districts.map(region=><path key={region.id} data-chart-region={region.id} d={region.path} fill={region.color} fillOpacity=".22"
     stroke={region.color} strokeOpacity=".8" strokeWidth="1.6" strokeDasharray="5 4"/>)}
  </g>
  <rect x={x+7} y={y+7} width={w-14} height={h-14} rx="10" fill="none" stroke="#b4a383" strokeOpacity=".65" strokeWidth="1.35"/>
  <g transform={'translate('+(x+w-30)+' '+(y+30)+')'} fill="none" stroke="#ddd0a6" opacity=".72">
   <circle r="13"/><path d="M0-16V16M-16 0H16"/>
   <path d="m0-11-3 13 3-2 3 2Z" fill="#ddd0a6"/>
  </g>
 </g>;
}
export function HousePiece({x,y,color,variant=0,tier,newlyBuilt=false,energized=false,name}:{
 x:number;y:number;color:string;variant?:number;tier:HouseTier;newlyBuilt?:boolean;energized?:boolean;name:string;
}){
 return <g className={'pg-house-piece'+(newlyBuilt?' just-built':'')} transform={'translate('+x+' '+y+')'} role="img" aria-label={name} data-house-energized={energized||undefined} data-house-arriving={newlyBuilt||undefined}>
  <title>{name}</title>
  <g className="pg-house-body"><g transform="scale(.67)"><CompanyHouse variant={variant} color={color} tier={tier}/></g></g>
  {newlyBuilt&&<ellipse className="pg-build-ring" cy="9" rx="15" ry="7" fill="none" stroke={color} strokeWidth="1.7"/>}
 </g>;
}
