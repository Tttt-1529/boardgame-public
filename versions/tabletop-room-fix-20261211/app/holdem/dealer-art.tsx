'use client';
import {useId} from 'react';
import {ReferenceGripHand} from './reference-grip';
import {ReferenceGesture} from './reference-gestures';
export function TableHand({knock=false,fold=false,shuffle=false,side='right',layer='all',grip=1}:{grip?:number;knock?:boolean;fold?:boolean;shuffle?:boolean;side?:'right'|'left';layer?:'all'|'back'|'front'}){
 if(!knock&&!fold&&!shuffle)return <ReferenceGripHand side={side} layer={layer} grip={grip}/>;
 return <ReferenceGesture knock={knock} fold={fold} side={side} layer={layer} grip={grip}/>;
}
export function DealerPaddle(){
 const id=useId().replace(/:/g,'');
 return <svg className="dealer-paddle-art" viewBox="-310 -48 330 96" data-view-angle="80" aria-hidden="true"><defs><linearGradient id={id+'wood'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d1a56a"/><stop offset="1" stopColor="#a47744"/></linearGradient></defs>
 <path d="M-300-1H8V7H-300Q-307 3-300-1Z" fill="#69482e" opacity=".45"/>
 <path d="M-300-5H8V3H-300Q-307-1-300-5Z" fill={'url(#'+id+'wood)'} stroke="#765434" strokeWidth="1"/>
 <path d="M-293-3H-18" stroke="#e3c08a" strokeWidth="1.1"/>
 <path d="M2-35H16V35H2Z" fill={'url(#'+id+'wood)'} stroke="#775331" strokeWidth="1.2"/>
 <path d="M2 35H16V39H2Z" fill="#80532f"/><path d="M16-35 19-32V39L16 35Z" fill="#946337"/>
 <path d="M5-31V30M10-29V31" stroke="#dfba80" strokeWidth=".8" opacity=".8"/>
 </svg>;
}

