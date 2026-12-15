'use client';
export const HOUSE_NAMES=['山墙小屋','平顶公馆','尖顶楼房','双拼别墅','门廊农舍','圆顶住宅'];

const models=[
 {front:'M-13 0 0-13 12 0V14H-13Z',side:'M12 0l8-7v15l-8 6Z',roof:'M-15 0 0-16 9-22 23-6 14 1 0-11-13 2Z',trim:'M-10 0 0-11 10 0M1-15l8-7',windows:[[-9,2,5,6],[5,2,5,6]]},
 {front:'M-15-9H12V14H-15Z',side:'M12-9l8-7V7l-8 7Z',roof:'M-17-10l8-7h31l-8 7Z',trim:'M-13-5H10M-12 11h21M-12-17v-5h10v4',windows:[[-11,0,7,5],[4,0,5,5]]},
 {front:'M-9-5 0-21 9-5V14H-9Z',side:'M9-5l7-6V8l-7 6Z',roof:'M-12-5 0-25l6-3 13 17-8 7-11-17-9 17Z',trim:'M-7-2H7M-6 10H6',windows:[[-2,-13,4,5],[-6,1,4,5],[3,1,4,5]]},
 {front:'M-15 0-8-9 0-2 8-9 15 0V14H-15Z',side:'M15 0l7-5V8l-7 6Z',roof:'M-18 0-8-13l8 7 8-7 7-5 10 13-8 6-9-11L0 0l-8-10-8 12Z',trim:'M0-1V14M2-9l6-4',windows:[[-12,3,4,5],[-6,3,4,5],[3,3,4,5],[9,3,4,5]]},
 {front:'M-16-3H15V14H-16Z',side:'M15-3l7-7V8l-7 6Z',roof:'M-19-3-12-15H12l12 5-8 7Z',trim:'M-18 8H15M-14 6v8M12 6v8M-10-13h21',windows:[[-10,0,5,5],[6,0,5,5]]},
 {front:'M-13 0a13 13 0 0 1 26 0V14H-13Z',side:'M13 0l8-6V8l-8 6Z',roof:'M-15 0a15 15 0 0 1 15-17l6-5Q19-21 22-7l-8 8C12-10-9-13-13 1Z',trim:'M0-18v-6m-4 2h8M-12 2H12',windows:[[-10,4,5,5],[6,4,5,5]]},
];
export type HouseTier=1|2|3;
const tierMetal={1:'#c9a779',2:'#c6cdc6',3:'#e5c477'};
const floorHeight=7;
const roofTop=[-22,-22,-28,-18,-15,-24];
const roofSpan=35;

export function CompanyHouse({variant=0,color='#c34632',tier=1}:{variant?:number;color?:string;tier?:HouseTier}){
 const shape=((variant%6)+6)%6,model=models[shape],added=tier-1;
 const rise=added*floorHeight,metal=tierMetal[tier];
 const buildingTransform=`translate(0 ${14-rise}) scale(1 ${roofSpan/(14-roofTop[shape])}) translate(0 -14)`;
 return <g data-house-shape={shape} data-house-tier={tier} className={'pg-company-house shape-'+shape}>
  <ellipse cx="3" cy="15" rx="20" ry="5" fill="#091922" opacity=".3"/>
  <path d="M-17 11 11 11 22 4 24 10 12 19-17 19-20 15Z" fill="#2e4b54" stroke="#142b35" strokeWidth="1"/>
  <path d="M-17 11H11L22 4 24 8 12 16H-20Z" fill={metal} stroke="#675b44" strokeWidth=".85"/>
  {added>0&&<>
   <path d={`M12 ${13-rise} 20 ${7-rise}V8l-8 6Z`} fill={color} stroke="#263943" strokeWidth="1.1"/>
   <path d={`M12 ${13-rise} 20 ${7-rise}V8l-8 6Z`} fill="#152d34" opacity=".52"/>
   <path d={`M-12 ${12-rise}H12V14H-12Z`} fill={color} stroke="#263943" strokeWidth="1.1"/>
   {Array.from({length:added},(_,i)=>{
    const y=13-(i+1)*floorHeight;
    return <g key={i} data-house-added-floor={i+1}>
     <path d={`M-12 ${y}H12l8-6`} fill="none" stroke={metal} strokeWidth="1.15"/>
     <rect className="pg-house-window" x="-8" y={y+2} width="4" height="4" rx=".55"/>
     <rect className="pg-house-window" x="4" y={y+2} width="4" height="4" rx=".55"/>
    </g>;
   })}
  </>}
  <g transform={buildingTransform}>
   <path d={model.side} fill={color} stroke="#24353c" strokeWidth="1.1" strokeLinejoin="round"/>
   <path d={model.side} fill="#142631" opacity=".42"/>
   <path d={model.front} fill={color} stroke="#253b42" strokeWidth="1.15" strokeLinejoin="round"/>
   <path d={model.roof} fill={color} stroke="#253941" strokeWidth="1.35" strokeLinejoin="round"/>
   <path d={model.roof} fill="#1b2e2c" opacity=".29"/>
   <path d={model.trim} fill="none" stroke={tier===3?'#ffde94':'#f6dfae'} strokeWidth="1.25" opacity=".8"/>
   {model.windows.map(([x,y,width,height],i)=><g key={i}>
    <rect className="pg-house-window" x={x} y={y} width={width} height={height} rx={shape===5?2:.75}/>
    {width>=5&&<path d={`M${x+width/2} ${y+.8}v${height-1.6}`} stroke="#776443" strokeWidth=".45" opacity=".65"/>}
   </g>)}
  </g>
  <path d="M-2 14V7a2.6 2.6 0 0 1 5 0v7Z" fill="#26363e" stroke="#67583e" strokeWidth=".6"/>
 </g>;
}
export function CompanyHouseIcon({variant=0,color}:{variant?:number;color:string}){
 return <svg viewBox="-25 -30 52 53" aria-hidden="true"><CompanyHouse variant={variant} color={color}/></svg>;
}
