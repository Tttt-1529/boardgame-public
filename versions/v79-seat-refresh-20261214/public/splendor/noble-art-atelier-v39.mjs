import {preparedGameArt} from '/asset-entry.mjs';
// Original medallion portraits: ten patrons, with individual dress and regalia.
function fallbackPortrait(id){
 const i=Number(String(id).replace(/\D/g,''))||0,coats=['#456b74','#87596c','#586d47','#746194','#a16b42'],hair=['#4b3833','#ae916a','#6c5350','#c5b494','#403b39'],gold='#d8bb79',coat=coats[i%5],skin=i%3===0?'#c89570':i%3===1?'#edc4a0':'#dcb08b';
 const hats=[`<path d="M24 26 29 12 38 22 46 8 54 22 64 12 68 26Z" fill="${gold}"/><circle cx="46" cy="13" r="3" fill="#799d91"/>`,`<path d="M22 24Q29 4 59 13L70 25Z" fill="${coat}"/><path d="M42 13Q57 2 66 3L57 16" fill="#f3e4bc"/>`,`<path d="M24 24Q28 9 46 10Q64 10 68 24" fill="${hair[i%5]}"/><path d="M27 25H65" stroke="${gold}" stroke-width="5"/>`,`<path d="M23 26 28 14 40 18 46 8 54 18 65 14 69 26Z" fill="${gold}"/><circle cx="46" cy="18" r="3" fill="#a95667"/>`,`<path d="M21 24Q40 1 68 16L64 25Z" fill="${coat}"/><path d="M30 12 23 2 37 10" fill="${gold}"/>`];
 return `<svg class="noble-portrait" viewBox="0 0 92 100" role="img" aria-label="贵族肖像 ${i+1}"><ellipse cx="46" cy="50" rx="42" ry="47" fill="#eee6d5" stroke="${gold}" stroke-width="2"/><path d="M10 88Q13 65 33 63H59Q80 66 82 88" fill="${coat}"/><path d="M34 61 46 81 59 61" fill="#f4ead5"/><path d="M40 54V68L46 72 53 67V54" fill="${skin}"/><path d="M25 29Q21 57 32 62L36 43H58L63 62Q73 53 67 29" fill="${hair[i%5]}"/><ellipse cx="46" cy="39" rx="18" ry="23" fill="${skin}"/><path d="M30 31Q33 17 48 17L63 32 59 23 32 22" fill="${hair[i%5]}"/>${hats[i%5]}<path d="M36 39H40M53 39H57M43 52Q47 54 51 51M47 40 45 47 49 47" fill="none" stroke="#765044" stroke-width="1.4" stroke-linecap="round"/>${i%2===0?'<path d="M36 49Q45 43 46 50Q48 43 57 49L48 53 45 53Z" fill="'+hair[i%5]+'"/>':''}<path d="M28 70 35 87M64 70 57 87" stroke="${gold}" stroke-width="2"/><circle cx="46" cy="82" r="5" fill="${gold}"/><path d="M16 90H76" stroke="${gold}"/><path d="m14 44-4 6 4 6m64-12 4 6-4 6" fill="none" stroke="${gold}" stroke-width="1.5"/></svg>`;
}
export function noblePortrait(id){
  const image=/^n[0-9]$/.test(id)?preparedGameArt('/splendor/illustrations/nobles/'+id+'.webp'):null;
  return '<span class="noble-portrait-frame" aria-hidden="true">'+fallbackPortrait(id)
    +(image?'<i style="--portrait-image:url('+image+')" data-portrait="'+id+'"></i>':'')+'</span>';
}
