const shapes={
 star:'M0 -29 9 -9 30 -8 14 7 19 29 0 17 -19 29 -14 7 -30 -8 -9 -9Z',
 relay:'M-30 12 -16 2 -5 18 9 4 17 13 30 2 30 17 17 28 8 19 -5 32 -17 17 -30 27Z M-22 -15 -10 -25 2 -15 -10 -5Z M8 -19 21 -29 33 -19 21 -9Z',
 boost:'M-23 -9 0 -31 23 -9 14 -1 0 -14 -14 -1Z M-23 13 0 -9 23 13 14 21 0 8 -14 21Z',
 mud:'M-24 -24 -14 -32 0 -19 14 -32 24 -24 0 -1Z M-24 0 -14 -8 0 5 14 -8 24 0 0 23Z',
 start:'M-19 -30 27 0 -19 30Z',
 finish:'M-29 -24H30V24H-29Z M-26 -21V-7H-9V-21Z M-8 -6V8H8V-6Z M9 -21V-7H27V-21Z M-26 9V21H-9V9Z M9 9V21H27V9Z',
 wild:'M4 -33 -25 3H-5L-13 33 26 -9H6L13 -33Z',
 garden:'M0 29V4Q-31 5 -28 -19Q-5 -20 0 -2Q5 -24 28 -26Q31 0 3 5V29Z',
};
export const trackSymbol=(kind,label='',cls='')=>'<svg class="'+cls+'" viewBox="-38 -38 76 76" '+(label?'role="img" aria-label="'+label+'"':'aria-hidden="true"')+'><path fill="currentColor" fill-rule="evenodd" d="'+shapes[kind]+'"/></svg>';
export function drawTrackMark(c,kind,x,y,size,position,arrow,heading=0){
 c.save();c.translate(x,y);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#263349';
 if(kind==='plain'){
  c.font='900 '+(size*.55)+'px system-ui';c.fillText(String(position),0,0);
 }else{
  c.save();c.translate(0,arrow?-size*.14:0);c.rotate(heading);c.scale(size/70,size/70);c.fill(new Path2D(shapes[arrow?'boost':kind]),'evenodd');c.restore();
  if(arrow){c.font='950 '+size*.42+'px system-ui';c.fillText((arrow>0?'+':'−')+Math.abs(arrow),0,size*.45);}
 }
 c.restore();
}
export function prizeIcon(rank,value){
 const gold=rank===1;
 return '<svg class="podium-prize '+(gold?'gold':'silver')+'" viewBox="0 0 54 62" role="img" aria-label="'+(gold?'冠军':'亚军')+' '+value+' 分"><path class="prize-outline" d="'+(gold?'M15 15H5V22Q5 34 17 34M39 15H49V22Q49 34 37 34':'M15 5H24L30 26H20ZM30 5H39L34 26H24Z')+'"/><path class="prize-body" d="'+(gold?'M14 9H40V26Q39 39 30 41V50L39 55V59H15V55L24 50V41Q15 39 14 26Z':'M27 21a18 18 0 1 0 0 36 18 18 0 0 0 0-36Z')+'"/><path class="prize-glint" d="'+(gold?'M18 14H21M19 20V24Q19 29 22 32':'M15 36q1-6 7-9')+'"/><text dominant-baseline="central" x="27" y="'+(gold?25:39)+'">'+value+'</text></svg>';
}
