'use client';
import {useId} from 'react';

// The index lies ON the card; the parallel middle finger supports it UNDERNEATH.
// Photo coordinates point left. Rotate the whole dorsal hand, never individual fingers.
export function ReferenceGesture({knock=false,fold=false,side='right',layer='all',grip=1}:{grip?:number;knock?:boolean;fold?:boolean;side?:'right'|'left';layer?:'all'|'back'|'front'}){
 const id=useId().replace(/:/g,''),skin='url(#'+id+'skin)';
 const parted = (1 - grip) * 6;
 const foldPalm = 'M179 63C159 62 149 55 134 53Q117 48 104 54L96 69Q98 78 106 84L112 92Q114 98 108 107Q101 118 109 126Q117 133 127 121L135 111Q134 126 144 127Q154 126 158 115L179 125Z';
 const index = `M148 62Q130 56 116 54Q105 52 95 55L60 ${66-parted}Q46 ${68-parted} 46 ${76-parted}Q48 ${84-parted} 61 ${81-parted}L105 71Q121 68 135 76Q144 80 151 74Z`;
 const middle = `M127 74Q111 72 99 79L66 ${89+parted*.7}Q54 ${92+parted} 55 ${100+parted}Q58 ${108+parted} 70 ${105+parted}L107 96Q120 95 130 90Z`;
 const fist='M55 165C44 153 40 139 42 121L46 100Q47 90 57 90Q62 80 73 85Q82 78 94 87Q107 85 115 98L121 119Q125 137 110 153L105 169Z';
 const shuffle='M56 170C48 157 45 140 48 120L51 96Q53 87 61 89L63 107 66 83Q68 74 76 77L77 102 82 80Q85 72 92 77L91 105 99 88Q104 80 111 86L108 118Q119 122 116 133L104 170Z';
 return <svg viewBox="10 8 160 220" className={'th-sculpted-hand refined-hand natural-right-hand topdown-hand '+(knock?'fist':fold?'scissors card-clamp':'shuffle-grip')} data-handedness={side} data-view-angle="80" data-gesture={fold?'parallel-card-clamp':knock?'dorsal-knock':'dorsal-shuffle'} aria-hidden="true">
 <defs><linearGradient id={id+'skin'} x1="35" y1="55" x2="150" y2="165" gradientUnits="userSpaceOnUse"><stop stopColor="#ebc5a3"/><stop offset="1" stopColor="#d9ab88"/></linearGradient></defs>
 <g transform={side==='left'?'translate(180 0) scale(-1 1)':''}>
 {fold?<g transform="translate(90 91.6) rotate(90) translate(-70 -80)">
  {layer!=='front'&&<g fill={skin}>
   <path className="fold-dorsum" d={foldPalm}/>
   <path className="fold-middle-under" data-finger="middle" data-card-layer="under" d={middle}/>
   <path d={index}/>
   <path d="M152 61Q145 56 139 45Q137 39 130 40Q124 41 125 48Q127 56 135 61Z" fill="#e0b494"/>
   <path d="M136 105Q149 104 157 114Q149 109 140 117Z" fill="#b17e63" opacity=".22"/>
   <path d="M164 60 172 60 177 125 169 127Z" fill="#f9f0dc"/>
   <path d="M172 59 221 65 220 143 177 130Z" fill="#294c5c"/>
  </g>}
  {layer!=='back'&&<path className="fold-index-over" data-finger="index" data-card-layer="over" d={index} fill={skin}/>}
 </g>:<>
  {layer!=='front'&&<g fill={skin} stroke="#a98060" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
   <path d="M57 151H106V212H57Z" stroke="none"/>
   <path d={knock?fist:shuffle}/>
   {knock?<><path d="M51 103Q57 97 64 103M72 95Q78 91 85 98M93 97Q101 94 108 103" fill="none" stroke="#c39a7b"/><path d="M45 125Q37 117 42 110Q47 103 57 111L74 123Q80 129 75 134Q69 140 60 133Z" stroke="none"/></>:<path className="shuffle-finger-joints" d="M62 112 63 122M78 109 78 122M92 111 90 123" fill="none" stroke="#c39a7b"/>}
   <path d="M54 173Q80 167 109 174L111 186Q80 181 53 187Z" fill="#f9f0dc" stroke="none"/>
   <path d="M49 184Q80 178 114 185L121 239H43Z" fill="#294c5c" stroke="none"/>
  </g>}
  {!knock&&layer!=='back'&&<path className="shuffle-thumb-over" d="M51 126Q36 120 39 109Q42 101 50 105L69 117Q75 121 71 127Q67 132 60 129Z" fill={skin} stroke="#a98060" strokeWidth="1.1"/>}
 </>}
 </g></svg>;
}
