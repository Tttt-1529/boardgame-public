import {angelEstateTier,describeAngelEstate,ANGEL_ESTATE_MATERIALS} from './angel-houses.mjs';
import {matchLook} from './ownership.mjs';
const buildingNames={house:'住宅',park:'公园',mall:'商场',energy:'能源中心',bookstore:'书店',hotel:'旅馆'};
const safeHex=x=>typeof x==='string'&&/^#[\da-f]{6}$/i.test(x);
const safeText=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const nc='#8D7565';
export function angelElevationSubject(g,tiles,infoTile){
 if(g?.mapId!=='angel'||!Array.isArray(tiles)||!g.properties||!Array.isArray(g.players))return null;
 const pending=g.pending,kind=g.motion?.kind,cue=g.motion?.fx;
 const auto=kind==='build'&&['purchase','build'].includes(cue?.key)?cue.tile:
  !g.motion&&['estate','takeover'].includes(pending?.kind)?pending.tile:undefined;
 const id=Number.isInteger(infoTile)?infoTile:auto;
 if(!Number.isInteger(id)||!g.properties[id]||!tiles[id]||g.result&&id!==infoTile)return null;
 const plot=g.properties[id];
 const who=g.players.find(x=>x.id===plot.owner),look=who?matchLook(g.players,who):null;
 const t=tiles[id],level=angelEstateTier(plot.level).stories;
 return {id,name:t.name,type:t.type,region:t.x>=7?2:t.y<=3?1:0,level,pinned:id===infoTile,
  building:level&&Object.hasOwn(buildingNames,plot.building)?plot.building:'house',
  owner:who?.name??null,seat:look?.label??'',color:look?.color??null};
}

// Orthographic front study, not an alternate game camera. Reuses every
// visible solid from the production estate geometry with z-aware ordering.
// No GPU dependency or screenshot, and no per-animation-frame DOM work.
export function describeFrontElevation(spec){
 if(!spec)return null;
 const parts=[],color=safeHex(spec.color)?spec.color:null;
 describeAngelEstate({level:spec.level,building:spec.building,tileType:spec.type,region:spec.region,color},
  (shape,kind,[x,y,z],[w,h,d],_rz,_rx,pigment)=>{
   if(z<-.34&&(kind==='glass'||kind==='window'||kind==='plaque'||kind==='trim'||kind==='plaster'&&w<.049))return; // rear facade details
   let base=y-h*.5,top=y+h*.5;
   if(shape==='gable'){base=y;top=y+h*.5;}
   parts.push({shape,kind,x,w,depth:z+d*.5,base,top,fill:safeHex(pigment)?pigment:ANGEL_ESTATE_MATERIALS[kind]??nc});
  });
 parts.sort((a,b)=>a.depth-b.depth);
 return {parts,floor:Math.min(...parts.map(q=>q.base)),peak:Math.max(...parts.map(q=>q.top)),left:Math.min(...parts.map(q=>q.x-q.w/2)),right:Math.max(...parts.map(q=>q.x+q.w/2))};
}
export function angelElevationMarkup(spec){
 if(!Number.isInteger(spec?.id))return '';
 const row=describeFrontElevation(spec);if(!row)return '';
 const title=safeText(spec.name),owner=spec.owner?'产权 '+safeText(spec.seat)+'号 · '+safeText(spec.owner):'未购入';
 const use=spec.level?buildingNames[spec.building]??'住宅':'空地',tone=safeHex(spec.color)?spec.color:'#BA9A79';
 const scale=Math.min(123/Math.max(.15,row.right-row.left),103/Math.max(.15,row.peak-row.floor)),cx=76,baseline=113;
 const px=n=>Number(n.toFixed(2));
 const pixels=row.parts.map(q=>{
  const x=px(cx+q.x*scale-q.w*scale*.5),y=px(baseline-(q.top-row.floor)*scale);
  const w=px(q.w*scale),h=px((q.top-q.base)*scale);
  const outline=q.kind==='plot'||q.kind==='owner'||q.shape==='gable'?' stroke="#3a423b" stroke-opacity=".62" stroke-width=".65"':'';
  const fixture='<title>'+({plaque:'归属标记',glass:'玻璃',owner:'产权构件',plaster:'墙体',leaf:'草坪',window:'窗',cap:'墙檐',trim:'结构装饰',plot:'地块底座'}[q.kind]??'构件')+'</title>';
  return q.shape==='gable'?'<path fill="'+q.fill+'" d="M'+x+' '+px(y+h)+' '+px(x+w*.5)+' '+y+' '+px(x+w)+' '+px(y+h)+'Z"'+outline+'>'+fixture+'</path>':
   '<rect fill="'+q.fill+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'+outline+'>'+fixture+'</rect>';
 }).join('');
 const stage='<svg viewBox="0 0 152 126" aria-hidden="true" class="angel-land-elevation" focusable="false">'+
  '<path d="M7 25h138m-138 22h138m-138 22h138m-138 22h138m-138 22h138 M26 8v108m+25-108v108m25-108v108m25-108v108m25-108v108" fill="none" stroke="#68949a" opacity=".22"/>'+
  '<path d="M9 114h134" fill="none" stroke="#8ec4b9" opacity=".55"/>'+pixels+'</svg>';
 return '<section class="panel angel-elevation-card" data-estate-elevation="'+spec.id+'" data-elevation-level="'+safeText(spec.level)+'" data-elevation-owner="'+tone+
   '" aria-label="'+title+' 正立面"><div><span class="angel-elevation-kicker">地产 · 正立面</span><b>'+title+'</b><span>'+safeText(use)+' · '+(spec.level?spec.level+' 级':'未建造')+'</span>'+
   '<span class="angel-elevation-seat" style="--estate-seat:'+tone+'">'+owner+'</span></div>'+stage+'</section>';
}
