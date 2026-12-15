'use client';
import {useId} from 'react';
import type {ReactNode} from 'react';

// Hand silhouette traced from the user's overhead pose, not an OK-sign icon.
// In reference coordinates: index above the stack, thumb below, dorsum/wrist right.
// The reference is rotated as ONE shape to the table's canonical forward direction.
function gripOutline(grip: number) {
 const lift = (1 - grip) * 42;
 const lower = (1 - grip) * 49;
 const outsideEdge = `M57 ${714-lift}C47 ${700-lift} 46 ${680-lift} 52 ${660-lift}C73 ${550-lift*.28} 177 420 235 422C357 420 448 464 652 451C720 424 778 434 820 459C874 501 902 559 945 603L1090 790 930 1350C854 1350 776 1315 681 1280C571 1238 466 1170 375 1128C283 1099 191 ${1065+lower*.36} 157 ${1010+lower*.8}C130 ${974+lower} 113 ${929+lower} 141 ${911+lower}`;
 const silhouette = outsideEdge + `C169 ${889+lower} 225 ${906+lower} 280 ${924+lower*.6}C341 ${943+lower*.24} 390 948 436 940C477 936 495 914 505 878C524 814 508 738 482 682C449 636 397 621 347 613C291 602 252 ${602-lift*.28} 214 ${625-lift*.55}C191 ${646-lift*.76} 174 ${700-lift} 158 ${716-lift}C122 ${742-lift} 76 ${737-lift} 57 ${714-lift}Z`;
 return {outsideEdge, silhouette};
}
export const REFERENCE_GRIP=Object.freeze({anchor:{x:90,y:91.6},sourceCenter:{x:300,y:800},angle:55,scale:.115});

export function ReferenceGripHand({side='right',layer='all',grip=1}:{grip?:number;side?:'right'|'left';layer?:'all'|'back'|'front'}){
 const id=useId().replace(/:/g,'');
 const {outsideEdge, silhouette} = gripOutline(grip);
 return <svg viewBox="10 8 160 220" className="th-sculpted-hand refined-hand natural-right-hand topdown-hand curled-grip pinch-grip reference-grip" data-handedness={side} data-view-angle="80" data-reference-pose="dorsal-side-c" aria-hidden="true">
 <defs><linearGradient id={id+'skin'} x1="100" y1="450" x2="900" y2="1100" gradientUnits="userSpaceOnUse"><stop stopColor="#f0cdb1"/><stop offset=".44" stopColor="#e7bb99"/><stop offset="1" stopColor="#c99474"/></linearGradient><clipPath id={id+'clip'}><path d={silhouette}/></clipPath><clipPath id={id+'index-contact'}><path d="M27 544H195V752H27Z"/></clipPath><clipPath id={id+'thumb-contact'}><path d="M95 865H450V1160H95Z"/></clipPath></defs>
 <g transform={side==='left'?'translate(180 0) scale(-1 1)':''}><g transform="translate(90 91.6) rotate(55) scale(.115) translate(-300 -800)">
 {layer!=='front'&&<g className="curled-three-fingers" data-other-fingers="occluded">
  <path className="reference-dorsum" d={silhouette} fill={'url(#'+id+'skin)'}/>
  <path className="reference-outside-edge" d={outsideEdge} fill="none" stroke="#a67c5d" strokeWidth="7" strokeLinecap="round"/>
  <g clipPath={'url(#'+id+'clip)'}>
   <path d="M797 1228 1014 686 1051 715 833 1252Z" fill="#f9f1dd"/>
   <path d="M824 1252 1044 712 1166 803 944 1407Z" fill="#294c5c"/>
   <path d="M840 1254 1057 723" fill="none" stroke="#476777" strokeWidth="7"/>
  </g>
 </g>}
 {/* The contact layer uses the same skin surface, with no line through the grip opening. */}
 {layer!=='back'&&<g className="thumb-index-pinch" fill={'url(#'+id+'skin)'}>
  <path className="pinch-index" data-finger="index" d={silhouette} clipPath={'url(#'+id+'index-contact)'}/>
  <path className="pinch-thumb" data-finger="thumb" data-continuous-contour="true" d={silhouette} clipPath={'url(#'+id+'thumb-contact)'}/>
 </g>}
 </g></g></svg>;
}

// The hand paints once. Cut the matching silhouette out of the chip stack instead
// of drawing another skin layer across the thumb joint.
export function ChipGripMask({angle, grip=1, children}:{
 angle: number; grip?: number; children: ReactNode;
}) {
 const mask = useId().replace(/:/g,'') + '-held-chips';
 const {silhouette} = gripOutline(grip);
 return <div className="presence-chip-mask">
  <svg className="presence-chip-mask-defs" width="0" height="0" aria-hidden="true">
   <defs>
    <mask id={mask} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="-20" y="-20" width="66" height="72">
     <rect x="-20" y="-20" width="66" height="72" fill="white"/>
     <g transform={`translate(13 15) rotate(${angle})`}>
      <g className="presence-chip-mask-scale">
       <path d={silhouette} transform="rotate(55) scale(.115) translate(-300 -800)" fill="black"/>
      </g>
     </g>
    </mask>
   </defs>
  </svg>
  <div style={{maskImage: `url("#${mask}")`}}>{children}</div>
 </div>;
}
