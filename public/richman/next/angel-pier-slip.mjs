// One extra, ordinary GET after dice. The portable server advances at 100ms;
// a late sample is not an instruction to lengthen, repeat or predict a move.
export function pierReadDelay(motion,now,fullMotion,audio){
 if(motion?.kind!=='dice'||(!fullMotion&&!audio)||!Number.isFinite(motion.end)||!Number.isFinite(now))return null;
 const left=motion.end-now;
 return left < -150 ? null : Math.max(0,left+112);
}

// Only an observed, live roll may be followed by a receipt. A matching serial
// alone is insufficient: a rematch uses the same seat IDs and serials.
export function createPierWatch(){
 let pending=null,slip=null,first=false;
 function clear(){pending=slip=null;first=false;}
 return {
  clear,
  change(g,serverTime,live){
   if(!live||g?.mapId!=='angel'||g.phase!=='playing'){clear();return;}
   const m=g.motion;
   if(m?.kind==='dice'){
    pending={serial:m.serial+1,actor:m.actor,from:m.fx?.tile,seen:false};slip=null;first=false;return;
   }
   if(!pending){
    if(!slip||m||!g.pending||g.arrival?.serial!==slip.serial||g.actor!==slip.actor)clear();
    return;
   }
   if(m?.kind==='walk'&&pending.serial===m.serial&&pending.actor===m.actor&&pending.from===m.from)return;
   const r=g.arrival,p=pending;clear();
   if(!r||m||!g.pending||p.seen||r.actor!==g.actor||p.actor!==r.actor||r.serial!==p.serial||r.serial!==g.motionSerial||p.from!==r.from)return;
   if(!Number.isFinite(serverTime-r.end)||serverTime<r.end||serverTime-r.end>5000)return;
   if(!Array.isArray(r.path)||!r.path.length||r.path.length>18||![r.from,...r.path].every(Number.isSafeInteger))return;
   if(g.players.find(x=>x.id===r.actor)?.position!==r.path.at(-1))return;
   slip=r;first=true;
  },
  drawn(m,phase){
   if(!pending||m?.kind!=='walk'||m.actor!==pending.actor||m.serial!==pending.serial)return;
   if(['launch','travel','contact'].includes(phase))pending.seen=true;
  },
  take(){
   if(!slip)return null;
   const result={...slip,animate:first};first=false;return result;
  }
 };
}

// The parchment is a miniature of the actual path in the board's X/Z plane.
// It never computes a route from dice pips or reads hidden events.
export function pierChart(r,map){
 const course=[r.from,...r.path].map(id=>map.tiles[id]);
 if(!course.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const xs=course.map(p=>p.x),ys=course.map(p=>p.y);
 const left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
 const scale=Math.min(100/Math.max(.001,w),40/Math.max(.001,h));
 return course.map(p=>[+(60+(p.x-left-w/2)*scale).toFixed(2),+(30+(p.y-top-h/2)*scale).toFixed(2)]);
}
export function pierMarkup(r,map,look,esc){
 if(!r)return '';
 const points=pierChart(r,map);
 if(!points)return '';
 const [x,y]=points[0],[tx,ty]=points.at(-1),coords=points.map(pair=>pair.join(',')).join(' ');
 const place=id=>esc(map.tiles[id].name),title=place(r.from)+' → '+place(r.path.at(-1));
 return '<aside class="pier-slip" data-pier-slip="'+[r.from,...r.path].join(',')+'" data-pier-draw="'+r.animate+'" style="--seat:'+look.color+'" aria-label="刚刚走过的路线">'+
  '<div class="pier-copy"><small><b>'+esc(look.label)+'</b> 刚走过 '+r.path.length+' 格</small><strong>'+title+'</strong></div>'+
  '<svg viewBox="0 0 120 60" aria-hidden="true" fill="none">'+
   '<path d="M6 16h10m-6-4v8m91 29h10m-5-4v8M8 49q3 3 6 0t6 0M89 10q3 3 6 0t6 0" stroke="#297e7a" stroke-opacity=".37" stroke-width="1.3"/>'+
   '<polyline points="'+coords+'" stroke="#b1c7ac" stroke-width="5" stroke-linejoin="round"/>'+
   '<polyline class="pier-ink" points="'+coords+'" pathLength="1" stroke="#153f4c" stroke-width="3" stroke-linejoin="round"/>'+
   points.slice(1,-1).map(([a,b])=>'<circle cx="'+a+'" cy="'+b+'" r="2.8" stroke="#143f4c" stroke-width="1.5" fill="#fff9de"/>').join('')+
   '<circle cx="'+x+'" cy="'+y+'" r="4" stroke="#143f4c" stroke-width="2" fill="#fff9de"/>'+
   '<g class="pier-seal" transform="translate('+tx+' '+ty+')"><path d="M0-8L8 0 0 8-8 0Z" fill="var(--seat)" stroke="#123e50" stroke-width="2"/><circle r="2.6" fill="#123e50"/></g>'+
  '</svg></aside>';
}
