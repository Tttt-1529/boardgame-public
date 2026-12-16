// Non-interactive SVG escalation layer for the already-clipped impact packet.
// Coordinates are in host-local CSS pixels; never append this beneath the
// camera-transformed SVG/canvas. No DOM or layout reads at module import.
const NS='http://www.w3.org/2000/svg';
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const hex=x=>typeof x==='string'&&/^#[\da-f]{6}$/i.test(x);
export function createAngelImpactOverlay(){
 let layer,doc,rows=[],disposed=false,last=0;
 function set(el,key,value){
  const v=String(value);if(el.getAttribute(key)!==v)el.setAttribute(key,v);
 }
 function make(owner){
  doc=owner;layer=doc.createElementNS(NS,'svg');rows=[];last=0;
  set(layer,'class','angel-impact-overlay');
  set(layer,'aria-hidden','true');set(layer,'focusable','false');
  set(layer,'preserveAspectRatio','none');set(layer,'display','none');
  set(layer,'pointer-events','none');
  Object.assign(layer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',overflow:'hidden',pointerEvents:'none'});
 }
 function row(i){
  if(rows[i])return rows[i];
  const group=doc.createElementNS(NS,'g');
  const outer=doc.createElementNS(NS,'line'),inner=doc.createElementNS(NS,'line');
  for(const line of [outer,inner]){
   set(line,'vector-effect','non-scaling-stroke');
   // Butt caps keep the guaranteed mask clearance and do not bridge cuts.
   set(line,'stroke-linecap','butt');
  }
  group.appendChild(outer);group.appendChild(inner);layer.appendChild(group);
  const out={group,outer,inner};rows.push(out);return out;
 }
 function clear(){
  if(!layer)return;
  set(layer,'display','none');
  if(layer.getAttribute('data-impact-kind')!==null)layer.removeAttribute('data-impact-kind');
 }
 return {
  show(host,packet){
   if(disposed)return false;
   const strips=packet?.strips,palette=packet?.palette,
    w=packet?.viewport?.width??host?.clientWidth,h=packet?.viewport?.height??host?.clientHeight;
   if(!host?.ownerDocument||!Array.isArray(strips)||!strips.length||!hex(palette?.core)||!hex(palette?.edge)||
    !Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!['guard','hit'].includes(packet.kind)){
    clear();return false;
   }
   if(!layer||host.ownerDocument!==doc){layer?.remove();make(host.ownerDocument);}
   if(layer.parentNode!==host)host.appendChild(layer);
   set(layer,'viewBox','0 0 '+w+' '+h);
   const width=Number.isFinite(palette.stroke)?Math.max(.7,Math.min(2.8,palette.stroke)):2.2;
   let count=0;
   for(const strip of strips){
    if(!finitePoint(strip?.from)||!finitePoint(strip?.to)||!(strip.alpha>0)||!Number.isFinite(strip.alpha))continue;
    const {group,outer,inner}=row(count++),ground=strip.layer==='ground';
    set(group,'display','inline');set(group,'opacity',Math.min(1,strip.alpha)*(ground?.65:1));
    for(const line of [outer,inner]){
     set(line,'x1',strip.from.x);set(line,'y1',strip.from.y);
     set(line,'x2',strip.to.x);set(line,'y2',strip.to.y);
    }
    set(outer,'stroke',palette.edge);set(outer,'stroke-opacity',.86);
    set(outer,'stroke-width',(ground?.73:1)*(width+1.7));
    set(inner,'stroke',palette.core);set(inner,'stroke-opacity',.97);
    set(inner,'stroke-width',(ground?.68:1)*width);
   }
   for(let i=count;i<last;i++)set(rows[i].group,'display','none');
   last=count;
   if(!count){clear();return false;}
   set(layer,'data-impact-kind',packet.kind);set(layer,'display','inline');
   return true;
  },
  clear,
  dispose(){if(disposed)return;disposed=true;layer?.remove();layer=undefined;doc=undefined;rows=[];last=0;}
 };
}
