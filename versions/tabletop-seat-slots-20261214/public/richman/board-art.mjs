/* Original miniature-board artwork for the home game's original-rule edition.
 * This module only displays supplied geometry and public state. It does not
 * calculate prices, choose routes, advance clocks, or mutate the game.
 */
const ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>ESC[c]);
const num=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
const fmt=v=>Math.round(num(v)*100)/100;
const color=(v,fallback='#7a9a91')=>/^#[0-9a-f]{3}(?:[0-9a-f]{3})?(?:[0-9a-f]{2})?$/i.test(String(v))?String(v):fallback;
const shade=(v,amount)=>{let h=color(v).slice(1);if(h.length===3)h=h.split('').map(c=>c+c).join('');return '#'+[0,2,4].map(i=>Math.min(255,Math.max(0,parseInt(h.slice(i,i+2),16)+amount)).toString(16).padStart(2,'0')).join('');};
const path=(d,fill='none',stroke='none',width=1,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ellipse=(x,y,rx,ry,fill,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const circle=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const rect=(x,y,w,h,fill,rx=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const text=(x,y,value,size=8,fill='#3d594d',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="system-ui,sans-serif" ${extra}>${esc(value)}</text>`;
const diamond=(w,h,y,fill,stroke='none',width=.8)=>path(`M${-w} ${y}L0 ${y-h} ${w} ${y} 0 ${y+h}Z`,fill,stroke,width);
const star=(x,y,s=1,fill='#f3ce72')=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0-8 2.8-2.5 8-1.7 4 2.4 5 8 0 5.5-5 8-4 2.4-8-1.7-2.8-2.5Z',fill,'#bc9b53',.8)}</g>`;
let identity=0;
const COLORS=['#d984a2','#72ada5','#dea55d','#849aca','#a391c7'];
const HAIR=['#584349','#a29c8c','#313b45','#664f45','#a9745b','#344456','#8d6657','#e5bd61','#59744b','#344454','#8a594a','#b76b88','#79563e','#71567e','#d6ccaf','#775b45'];
const CHARACTER_KEYS=['xiaomei','atu','money','salon','baby','ninja','thousand','sarah','wumi','miyamoto','daniel','tangtang','john','wumela','ludwig','eleven'];
function avatarIndex(value){if(typeof value==='number'&&Number.isFinite(value))return Math.abs(Math.trunc(value))%16;const key=String(value??'0'),known=CHARACTER_KEYS.indexOf(key);return known>=0?known:[...key].reduce((a,c)=>a+c.codePointAt(0),0)%16;}

function head(index,{scale=1,x=0,y=0}={}){
 const i=avatarIndex(index),hair=HAIR[i],skin=i===3?'#bd906c':'#f4d3ae';let back='',front='';
 if([0,2,7,8,11,13,15].includes(i))back=path('M-11 6V-5Q-13-18 0-18T11-5V8L6 6-7 8Z',hair);
 if(i===0){back+=circle(-8,-14,4.7,hair)+circle(8,-14,4.7,hair);front=path('M-10-5Q-11-19 0-17T10-5L5-9 0-6-5-9Z',hair)+path('M-10-14-15-18-16-10Z','#d77f95')+path('M10-14 15-18 16-10Z','#d77f95');}
 else if(i===1)front=path('M-12-7Q-13-16 0-16T12-7Z','#e4cc86','#a18c5d',.7)+ellipse(0,-6,17,3.5,'#d5ba70')+path('M-5 4Q0 0 5 4L2 7-2 7Z','#eee4cd');
 else if(i===2)front=path('M-11-3Q-12-20 2-18Q14-15 10-4L5-10-2-6-8-9Z',hair)+circle(8,-12,2.5,'#dcbb60');
 else if(i===3)front=path('M-13-6Q-14-20 0-20Q15-19 13-6Z','#8db48e','#557b66',.8)+path('M-12-9Q1-18 13-10 M-8-16Q-1-9 9-7','none','#c9d2a2',2)+circle(0,-11,2,'#e2bd63')+path('M-6 3Q0 9 6 3L5 9Q0 15-5 9Z',hair);
 else if(i===4)front=path('M-5-11Q-7-17-2-16Q5-16 1-11','none',hair,2.3)+circle(-7,-11,2.6,'#d9a6a5');
 else if(i===5){back=path('M-12 5V-8Q-12-21 0-21T12-8V6Z','#455b70');front=path('M-12-8H12V-3H-12Z','#9ac3bb')+path('M-11 1H11V10Q0 17-11 10Z','#455b70')+path('M10-4 20 2 14 5 21 12 11 8Z','#a0c5ba');}
 else if(i===6)front=rect(-10,-24,20,14,'#7f6987',2)+ellipse(0,-10,15,3.5,'#6b5873')+rect(-10,-15,20,3,'#d3a97e',0)+path('M-6 5Q-3 1 0 5Q3 1 6 5Q3 8 0 6Q-3 8-6 5Z',hair);
 else if(i===7)front=path('M-10-3Q-12-18 0-18T10-3L5-8-5-8Z',hair)+path('M-9-15-11-24-4-20 0-27 5-20 11-24 9-15Z','#e7c66b','#ad8a45',.8)+circle(0,-19,1.8,'#d58a9f');
 else if(i===8)front=path('M-12-4Q-14-18 0-20Q14-17 12-4L5-8-5-8Z',hair)+path('M-6-15Q-15-29-4-27L1-18Q3-31 10-28L8-18Z','#91b87c','#5e845d',.6);
 else if(i===9)front=path('M-10-5Q-10-19 0-18T10-5L6-7-5-7Z',hair)+path('M-5-17Q-7-25 0-25T5-17Z',hair)+rect(-11,-8,22,3,'#bec9d2',1);
 else if(i===10)front=path('M-12-6Q-12-21 0-20Q13-19 12-6Z','#b87862','#8c5546',.7)+path('M-12-7H10L18-2H-12Z','#c78a6e')+rect(-6,-15,8,4,'#ead8ba',1);
 else if(i===11){back+=path('M-9-11Q-23-13-21 0L-15 9-14-5 M9-11Q23-13 21 0L15 9 14-5Z',hair);front=path('M-10-7Q-10-19 0-18T10-7L5-9 1-4-5-9Z',hair)+path('M-3-17-10-24-12-16-3-14 3-17 10-24 12-16 3-14Z','#edb2be','#bd7a96',.5);}
 else if(i===12)front=path('M-11-9-8-23Q0-17 8-23L11-9Z','#b68e5e','#7c634b',.8)+path('M-20-10Q0-4 20-10L18-6Q0 3-18-6Z','#c7a273','#8d704f',.7)+path('M-6 4Q0 1 6 4L4 8H-4Z',hair);
 else if(i===13)front=path('M-12 4V-9Q-10-22 2-19Q15-19 12 8L7 6 7-7 1-5-6-9-7 6Z',hair)+star(9,-12,.36,'#e8c56d');
 else if(i===14)front=path('M-13-2Q-15-16-6-20Q1-24 9-18Q17-13 12 3L7-5 2-7-4-4-8-7Z',hair)+circle(-10,-2,3,'#e3dac3')+circle(10,-2,3,'#e3dac3');
 else front=path('M-12-5Q-13-20 0-19T12-5L6-8 0-7-6-10Z',hair)+path('M-11-12H11V-8H-11Z','#ad9b75')+circle(-4.5,-10,3.8,'#b6cbca','stroke="#7d816f" stroke-width="1"')+circle(4.5,-10,3.8,'#b6cbca','stroke="#7d816f" stroke-width="1"')+path('M9-2Q16 4 8 12Q16 16 9 22','none',hair,4);
 const face=ellipse(0,-1,10,11,skin)+ellipse(-10,0,2.2,3,skin)+ellipse(10,0,2.2,3,skin)+ellipse(-5,3,2.3,1.1,'#d9958570')+ellipse(5,3,2.3,1.1,'#d9958570')+circle(-3.4,-1,1.05,'#424a43')+circle(3.4,-1,1.05,'#424a43')+path('M-2 5Q0 7 2 5','none','#ad7f6a',.8);
 return `<g transform="translate(${x} ${y}) scale(${scale})">${back}${face}${front}</g>`;
}

/** A self-contained portrait with no bitmap, external font, or shared SVG ID. */
export function renderPortrait(index,size=48){
 const i=avatarIndex(index),s=Math.max(16,Math.min(256,num(size,48))),cloth=COLORS[i%COLORS.length];
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 64 64" role="img" aria-label="角色头像">${rect(1,1,62,62,'#f3eedb',18,'stroke="#d7dcc6" stroke-width="1"')}${ellipse(32,59,22,7,'#c5cdb638')}${path('M12 64V52Q13 39 32 39T52 52V64Z',cloth,shade(cloth,-35),1.2)}${path('M26 41 32 50 38 41','#fff3d6')}${head(i,{x:32,y:31,scale:1.3})}</svg>`;
}

function tree(x,y,scale=1,tropical=false,variant=0){
 let art=ellipse(2,4,11,5,'#315e4421');
 if(tropical){art+=path('M-1 3Q4-13 0-31L4-31Q9-12 3 4Z','#a18b57','#7d774d',.7);for(let a=0;a<5;a++)art+=`<g transform="translate(2 -31) rotate(${a*69+variant*19})">${path('M0 0Q-8-11-24-3Q-12-2-5 3Q-3-2 0 0Z',a%2?'#78a172':'#568b6c','#4b795e',.7)}</g>`;art+=circle(0,-28,2.1,'#ba9a5a')+circle(5,-29,2,'#ba9a5a');}
 else if(variant%3===0)art+=path('M-2 3V-25H2V3Z','#9c855c')+path('M-13-5 0-29 13-5Z','#4d856b','#3b715a',.6)+path('M-11-17 0-39 11-17Z','#6f9c75','#578767',.6)+path('M-7-29 0-44 7-29Z','#9db57c','#76a06d',.5);
 else art+=path('M-2 3V-24H2V3Z','#9c855c')+ellipse(0,-23,13,15,'#628f6b')+circle(-7,-28,9,'#86ac7b')+circle(7,-22,9,'#719f72')+circle(2,-34,9,'#9dbb85');
 return `<g transform="translate(${fmt(x)} ${fmt(y)}) scale(${scale})" data-scenery="tree" pointer-events="none">${art}</g>`;
}

function building(level,kind,tint){
 const c=color(tint,'#9db2a2'),dark=shade(c,-44),light=shade(c,27),cream='#f7e8c8',wall='#ddcfb0',ink='#6c7160';
 if(kind==='park')return diamond(20,12,0,'#9dba86','#789a70')+tree(-7,-2,.44,false,1)+tree(8,1,.35,false,2)+path('M0 0 10-5 16-2 6 4Z','#e8d8ad','#aa9d7e',.5)+path('M5 4V8M13 0V4','none','#8c8b6d',.8);
 const h=12+Math.min(5,level)*6,w=kind==='residence'?14:18;
 let body=ellipse(4,4,w+4,9,'#38553924');
 if(kind==='energy'){
  body+=path('M-19-3V-21L0-32 19-21V-3L0 8Z','#b8c5b0',ink,.7)+path('M0 8V-12L19-23V-3Z','#91a99b',ink,.7)+path('M-22-22 0-35 22-22 0-9Z',c,dark,.8)+path('M-14-11-3-5V-13L-14-19Z','#b8d6ca',dark,.6);
  body+=path('M4-10V-25H10V-13M11-14V-36H17V-17','#bbcdc5',ink,1)+path('M5-33 10-39 15-36 10-30Z','#e0ebd2',ink,.6)+path('M-3-34 3-45 0-45 7-55 6-44 10-44 0-33Z','#f3d27b','#ba9b51',.7);
  return body+circle(-11,-11,3.3,'#f3d681')+path('M-11-14V-8M-14-11H-8','none','#ba9a4f',.8);
 }
 if(kind==='research'){
  body+=path('M-20-1V-15L0-27 20-15V-1L0 11Z',cream,ink,.8)+path('M0 11V-5L20-17V-1Z',wall,ink,.7)+path('M-22-16 0-29 22-16 0-3Z',light,dark,.8);
  body+=path('M-14-21Q-17-42 0-47Q17-42 14-21L0-13Z','#b2d5d1','#769e9c',1)+path('M0-47V-14M-12-33 0-26 12-33','none','#d5ebe0',1)+path('M0-47V-57M-6-57H6','none','#7a9588',1.5)+circle(0,-59,2,'#e7c47a');
  return body+path('M-13-11V-3L-7 0V-8Z','#7ba2a0',ink,.6)+path('M7-4V-12L13-16V-8Z','#80a5a3',ink,.6);
 }
 if(kind==='bookstore'){
  body+=path('M-18-1V-25L0-35 18-25V-1L0 10Z',cream,ink,.7)+path('M0 10V-15L18-26V-1Z',wall,ink,.7)+path('M-22-27 0-42 22-27 0-12Z',c,dark,1);
  body+=path('M-15-22Q-7-26 0-20Q7-26 15-22V-9Q7-14 0-8Q-7-14-15-9Z','#faf0d2',dark,.8)+path('M0-20V-8M-11-19-4-17M4-17 11-19','none','#b6aa86',.6)+path('M-13-2V-9L-6-5V2Z',dark,dark,.5)+path('M5 5V-4L14-9V0Z','#8ca9a3',ink,.6);
  return body;
 }
 if(kind==='mall'){
  body+=path('M-22-4V-21L2-34 24-21V-4L2 10Z','#e7dfc2',ink,.7)+path('M2 10V-10L24-23V-4Z','#b8ccbd',ink,.7)+path('M-24-23 1-37 26-23 1-8Z',c,dark,.8)+path('M-16-27V-35L0-44 16-35V-27L0-18Z','#f4e8cb',ink,.6);
  for(let i=0;i<5;i++)body+=path(`M${-18+i*4}-17v11l3 2v-11Z`,'#91b9b8','#e4e5cc',.5);
  for(let i=0;i<4;i++)body+=path(`M${6+i*4} 4v-12l3-2V2Z`,'#7caaa9','#d4ddc5',.5);
  return body+path('M-4-31 0-33 4-31V-26L0-24-4-26Z','#e6bd69',dark,.5);
 }
 if(kind==='hotel'){
  body+=path(`M-17-3V${-h-18}L0 ${-h-28} 17 ${-h-18}V-3L0 8Z`,cream,ink,.7)+path(`M0 8V${-h-7}L17 ${-h-18}V-3Z`,wall,ink,.7)+path(`M-20 ${-h-18} 0 ${-h-30} 20 ${-h-18} 0 ${-h-6}Z`,c,dark,.9);
  for(let y=-10;y>-h-8;y-=8)for(const x of[-11,-5,5,11])body+=path(`M${x} ${y}v-4l3 ${x<0?2:-2}v4Z`,x<0?'#a7c6bd':'#83a99f',ink,.4);
  body+=path('M-8 2V-9L-3-6V5Z',dark,dark,.6)+star(0,-h-22,.45,'#f7d67e');return body;
 }
 // Residential levels and chain stores share the same explicit height scale.
 body+=path(`M${-w}-3V${-h-5}L0 ${-h-13} ${w} ${-h-5}V-3L0 5Z`,cream,ink,.7)+path(`M0 5V${-h+3}L${w} ${-h-5}V-3Z`,wall,ink,.7);
 if(level<4||kind==='chain')body+=path(`M${-w-3} ${-h-5} 0 ${-h-21} ${w+3} ${-h-5} 0 ${-h+6}Z`,light,dark,.9)+path(`M0 ${-h-21} ${w+3} ${-h-5} 0 ${-h+6}Z`,c,dark,.7);
 else body+=path(`M${-w-2} ${-h-5} 0 ${-h-15} ${w+2} ${-h-5} 0 ${-h+6}Z`,c,dark,.9)+path(`M-10 ${-h-9}V${-h-17}L0 ${-h-23} 10 ${-h-17}V${-h-9}L0 ${-h-3}Z`,cream,ink,.6);
 for(let y=-10;y>-h+3;y-=7){for(const x of[-10,-5])body+=path(`M${x} ${y}v-3l2.5 1.5v3Z`,'#9bbfba',ink,.35);for(const x of[4,9])body+=path(`M${x} ${y+2}v-3l2.5-1.5v3Z`,'#79a4a3',ink,.35);}
 if(kind==='chain'){
  body+=path('M-21-6-2 4V10L-21 0Z',c,dark,.6)+path('M-2 4 20-8V-2L-2 10Z',dark,dark,.6);
  for(let i=0;i<5;i++)body+=path(`M${-21+i*4} ${-6+i*2}l2 1v6l-2-1Z`,'#fff0c9');
  body+=path('M-14 0V-6L-7-2V4Z','#92c0b9',ink,.5)+path('M6 2V-5L13-9V-2Z','#86b2ae',ink,.5);
 }else body+=path('M-4 3V-5L-9-8V0Z',dark,dark,.6)+circle(-6,-2,.7,'#f2cf77');
 if(level>=5)body+=path(`M0 ${-h-23}V${-h-37}`,'none',dark,1)+path(`M0 ${-h-37}H11L7 ${-h-30}H0Z`,light,dark,.7);
 return body;
}

function functionArt(type,amount){
 const cream='#f3e7cb',edge='#7b8b78';
 if(type==='bank')return ellipse(2,2,19,8,'#365d4123')+path('M-16-2V-24L0-33 16-24V-2L0 7Z',cream,edge,.8)+path('M0 7V-15L16-24V-2Z','#d0d7bb',edge,.7)+path('M-20-25 0-39 20-25 0-14Z','#8bb6a5','#5a897a',.9)+[-12,-6,5,11].map(x=>path(`M${x} ${x<0?-5:1}v-13l3 ${x<0?1.5:-1.5}v13Z`,'#faf5d8','#b6c5a7',.45)).join('')+text(0,-24,'¥',11,'#faf2ca','font-weight="800"');
 if(type==='shop')return path('M-16-2V-22L0-31 16-22V-2L0 7Z',cream,edge,.7)+path('M0 7V-13L16-22V-2Z','#d3ceac',edge,.7)+path('M-19-24 0-35 19-24 0-12Z','#d9a06a','#a87e59',.8)+path('M-19-10 0 1 19-10V-5L0 6-19-5Z','#81aaa0','#5b8d82',.7)+[-16,-8,0,8].map(x=>path(`M${x} ${-10+(x<0?(x+19)*.58:(19-x)*.58)}l4 2.3v5l-4-2.3Z`,'#f1e7c2')).join('')+path('M-12-2V-11L-5-7V2Z','#9bbeb6',edge,.6)+path('M6 3V-6L12-10V-1Z','#7f9f98',edge,.6);
 if(type==='hospital')return path('M-17 0V-22L0-32 17-22V0L0 10Z','#f2ece0',edge,.7)+path('M0 10V-12L17-22V0Z','#d6e0d5',edge,.6)+path('M-20-24 0-36 20-24 0-12Z','#8bbdb3','#6a9993',.8)+rect(-7,-32,14,12,'#fff6de',3)+path('M0-30V-22M-4-26H4','none','#d98b87',2.8)+path('M-10 4V-7L-4-4V7Z','#7c9d99',edge,.5)+path('M6 2V-6L12-9V-1Z','#a3c6be',edge,.5);
 if(type==='prison')return path('M-19 0V-22L0-33 19-22V0L0 11Z','#c5c6b6',edge,.7)+path('M0 11V-12L19-23V0Z','#a5b3a4',edge,.7)+path('M-21-23 0-35 21-23 0-11Z','#879c92','#687e73',.8)+[-13,-8,-3].map(x=>path(`M${x} ${-17+(x+13)*.55}v12l2 1v-12Z`,'#657e76')).join('')+path('M6 3V-9L13-13V-1Z','#6c867b')+path('M9 2V-10M12 0V-12','none','#cbd2b7',1)+circle(0,-27,3,'#e9d0a2');
 if(type==='lottery')return ellipse(0,1,18,8,'#335e4220')+path('M-13 0V-23L0-31 13-23V0L0 8Z','#f0d8a6','#b59a6d',.7)+path('M-16-24 0-35 16-24 0-14Z','#d7ae64','#ae8d51',.8)+rect(-9,-27,18,14,'#faf2d4',2,'stroke="#be9d5c" stroke-width=".7"')+text(0,-17,'7 7',6.5,'#b98756','font-weight="800"')+path('M-8-5V-10L-3-7V-2Z','#acbc9a')+star(0,-40,.6);
 if(type==='magic')return ellipse(0,0,20,9,'#788fa13a')+path('M-14-2V-23L0-33 14-23V-2L0 7Z','#e1d4df','#8d879b',.7)+path('M-19-25 0-52 19-25 0-16Z','#b29bbd','#867593',.8)+path('M0-52 7-30 19-25 0-16Z','#a08db1','#867593',.5)+path('M-5 5V-9Q0-18 5-9V5Z','#756e91')+star(-5,-33,.5,'#f5d88e')+circle(10,-44,2,'#e9d6a2');
 if(type==='minigame')return path('M-17 0V-21L0-31 17-21V0L0 10Z','#f1d8b8','#a58f73',.7)+path('M0 10V-11L17-21V0Z','#c9bc9c','#a58f73',.6)+path('M-20-23 0-35 20-23 0-11Z','#91b8bf','#678f9c',.8)+rect(-11,-26,22,14,'#477783',3)+path('M-7-19H-1M-4-22V-16','none','#e0e8cf',1.5)+circle(5,-18,1.4,'#e2b77b')+circle(8,-21,1.2,'#de96a2')+path('M-8 0V-8L-2-4V4Z','#92b4af','#6d938b',.6);
 if(type==='gate')return ellipse(0,0,22,10,'#9d9ac62c')+path('M-17 0V-24Q-17-49 0-49T17-24V0L10 4V-23Q10-40 0-40T-10-23V4Z','#b2c9bf','#729a92',1)+path('M-10 2V-23Q-10-40 0-40T10-23V2Q0 9-10 2Z','#c6c1dd','#9e96ba',.6)+path('M-4-28Q12-21 0-13T-3-2 M0-36Q-10-30-6-23','none','#f3e6be',1.5)+star(0,-47,.4,'#e6c872');
 if(type==='start')return path('M-21 1 0-11 21 1 0 13Z','#e6cb8e','#b59c60',.8)+path('M-6 0V-34','none','#9d9068',1.8)+path('M-5-34H14L9-25H-5Z','#d0918c','#ad716e',.8)+star(8,-30,.35,'#faedbb');
 if(type==='cash')return ellipse(0,1,14,8,num(amount)>=0?'#e4c278':'#c5b29a','stroke="#f4e9c5" stroke-width="1.1"')+ellipse(0,-2,13,7,num(amount)>=0?'#f3d790':'#d0c1a3')+text(0,1,num(amount)>=0?'+':'−',12,num(amount)>=0?'#af8c44':'#9a8067','font-weight="700"');
 return ellipse(0,0,17,10,'#d3b1a8','stroke="#f4e6c9" stroke-width="1.2"')+text(0,4,'!',16,'#fff3d2','font-weight="800"');
}

function propertyArt(tile,property,owner,playerIndex,streetColor){
 const owned=owner!=null,level=Math.max(0,Math.min(5,Math.trunc(num(property?.level)))),tint=color(owner?.color,color(streetColor,'#c6bd99'));
 let art='';
 if(!owned){art+=path('M-2-4V-18','none','#b9b499',1)+path('M-10-19H9V-10H-10Z','#f1edd3','#c5bfa4',.6)+text(-.5,-12.5,'售',5.6,'#a39f81','font-weight="650"');}
 else if(level===0){art+=diamond(15,9,-1,shade(tint,25),shade(tint,-15),.8)+path('M-7-3V-23','none','#e9e0bf',1.5)+path('M-7-23H7L2-16H-7Z',tint,shade(tint,-25),.7);}
 else art+=`<g transform="translate(0 -5)" data-building="${esc(property.building??'residence')}" data-level="${level}">${building(level,property.building??'residence',tint)}</g>`;
 if(owned)art+=`<g transform="translate(15 9)" data-owner="${esc(owner.id)}">${ellipse(0,0,5.2,4,tint,'stroke="#fff4d9" stroke-width=".8"')}${text(0,2,playerIndex+1,5.3,'#fff9e7','font-weight="800"')}</g>`;
 return art;
}

function pawn(player,index,point,active){
 const tint=color(player.color,COLORS[index%COLORS.length]),avatar=avatarIndex(player.avatar??index);let badge='';
 if(player.jailed)badge=circle(13,-29,5.5,'#a4b2a4')+path('M10-32V-26M13-32V-26M16-32V-26','none','#fff3d3',1);
 else if(player.hospital)badge=circle(13,-29,5.5,'#e5aaa0')+path('M13-32V-26M10-29H16','none','#fff6df',1.8);
 else if(player.sleep)badge=circle(13,-29,5.5,'#a9a0c7')+text(13,-27,'z',7,'#fff6df','font-weight="700"');
 return `<g data-pawn="${esc(player.id)}" data-player-number="${index+1}" transform="translate(${fmt(point.x)} ${fmt(point.y)})" pointer-events="none"><title>${esc(player.name)}</title>${active?ellipse(0,3,18,10,tint+'33','stroke="'+shade(tint,-20)+'" stroke-width="1.5" class="pawn-turn-ring"'):''}${ellipse(2,5,10,5,'#2c513533')}<g data-pawn-body>${path('M-6 7-5 11-1 12 0 6M2 7 3 12 7 10 6 5',shade(tint,-48),shade(tint,-48),.8)}${path('M-8 5-6-9Q0-14 6-9L8 5 0 10Z',tint,shade(tint,-33),.7)}${path('M-5-7-10 1M5-7 10 1','none','#e6bf99',3)}${path('M-3-9 0-4 3-9','#fff0d0')}${head(avatar,{y:-18,scale:.73})}${badge}</g>${circle(12,6,5.1,shade(tint,-25),'stroke="#fff3d8" stroke-width=".9"')}${text(12,8,index+1,5.8,'#fff7df','font-weight="800"')}${active?path('M-4-44H4L0-38Z','#e4b55f','#b28f50',.7):''}</g>`;
}

function scenery(tiles,box,tropical){
 const [vx,vy,vw,vh]=box,cx=vx+vw/2,cy=vy+vh/2,far=(x,y,margin=40)=>tiles.every(t=>Math.hypot(t.x-x,(t.y-y)*1.25)>margin);let out='';
 // Decorative placement is deterministic and avoids the supplied walking cells.
 for(let i=0;i<48;i++){const x=vx+50+(i*137%(vw-100)),y=vy+60+(i*73%(vh-120));if(Math.abs(x-cx)/(vw*.48)+Math.abs(y-cy)/(vh*.46)>1||!far(x,y,tropical?40:35))continue;out+=tree(x,y,.42+(i%4)*.09,tropical,i);}
 if(far(cx,cy,95)){
  if(tropical){out+=`<g transform="translate(${cx} ${cy+8})" data-scenery="island-garden">${ellipse(0,8,69,34,'#f1dfad')}${ellipse(0,6,60,29,'#87bdb4')}${ellipse(0,4,49,24,'#a4d2c2')}${path('M-32 4Q0-11 32 4M-21 14Q0 6 21 14','none','#e1edc8',1.5)}${tree(-39,-5,.8,true,0)}${tree(42,8,.65,true,1)}${path('M-8-4V-28L7-36 22-28V-4L7 4Z','#e5d5b2','#9a9a79',.7)}${path('M-14-29 7-44 28-29 7-16Z','#9eb8a0','#6d977c',.8)}${star(7,-36,.55,'#f2d797')}</g>`;}
  else{out+=`<g transform="translate(${cx} ${cy+8})" data-scenery="garden-monument">${ellipse(3,10,66,30,'#36573e1c')}${diamond(62,31,5,'#cbd2aa','#a5b789',1)}${diamond(47,23,0,'#e6dcbc','#bec5a2',1)}${path('M-23-2V-21L0-34 23-21V-2L0 11Z','#ddd5b5','#99a48b',.8)}${path('M0 11V-9L23-22V-2Z','#c3c8a7','#99a48b',.7)}${path('M-16-22V-51L0-61 16-51V-22L0-12Z','#afc0af','#778f80',.9)}${path('M-18-52-23-74-13-71-7-83 0-75 10-82 16-71 24-73 18-52 0-42Z','#c4cfb7','#8d9f8b',.9)}${path('M-12-30-32-42-37-29-19-17Z','#b2c3ae','#7c9784',.8)}${path('M15-36 37-59 46-50 23-24Z','#c8d2ba','#849b85',.8)}${star(40,-57,.65,'#d9c889')}</g>`;}
 }
 return out;
}

/**
 * Returns a self-contained SVG. All clickable tiles retain map coordinates.
 * Animation code can move [data-pawn] directly; every effect stays in this SVG.
 * options: {prefix, reducedMotion, selectedTile, highlightedTiles, showNames, interactive}.
 */
export function renderBoard(map,game={},options={}){
 const interactive=options.interactive!==false;
 const box=Array.isArray(map?.viewBox)&&map.viewBox.length===4?map.viewBox.map((v,i)=>num(v,i<2?0:i===2?1100:760)):[0,0,1100,760],tiles=(map?.tiles??[]).filter(t=>Number.isFinite(Number(t.x))&&Number.isFinite(Number(t.y))).map(t=>({...t,x:num(t.x),y:num(t.y)})),byId=new Map(tiles.map(t=>[String(t.id),t])),players=game.players??[],byPlayer=new Map(players.map((p,i)=>[String(p.id),{p,i}])),streets=new Map((map?.streets??[]).map(s=>[String(s.id),s]));
 const [vx,vy,vw,vh]=box,midX=vx+vw/2,midY=vy+vh/2,tropical=map?.id==='angel',prefix='rm-'+String(options.prefix??map?.id??'board').replace(/[^\w-]/g,'')+'-'+(++identity),id=s=>prefix+'-'+s;
 const xs=tiles.map(t=>t.x),ys=tiles.map(t=>t.y),minX=tiles.length?Math.min(...xs):vx+80,maxX=tiles.length?Math.max(...xs):vx+vw-80,minY=tiles.length?Math.min(...ys):vy+70,maxY=tiles.length?Math.max(...ys):vy+vh-70,cx=(minX+maxX)/2,cy=(minY+maxY)/2,rx=Math.min(vw*.495,(maxX-minX)/2+63),ry=Math.min(vh*.485,(maxY-minY)/2+40),edge=tropical?'#d6c798':'#a4b48b';
 const landPath=`M${fmt(cx)} ${fmt(cy-ry)}Q${fmt(cx+rx*.2)} ${fmt(cy-ry*.77)} ${fmt(cx+rx*.52)} ${fmt(cy-ry*.48)}L${fmt(cx+rx)} ${fmt(cy)}Q${fmt(cx+rx*.76)} ${fmt(cy+ry*.26)} ${fmt(cx+rx*.48)} ${fmt(cy+ry*.52)}L${fmt(cx)} ${fmt(cy+ry)}Q${fmt(cx-rx*.31)} ${fmt(cy+ry*.7)} ${fmt(cx-rx*.56)} ${fmt(cy+ry*.43)}L${fmt(cx-rx)} ${fmt(cy)}Q${fmt(cx-rx*.76)} ${fmt(cy-ry*.25)} ${fmt(cx-rx*.48)} ${fmt(cy-ry*.54)}Z`;
 const defs=`<defs><linearGradient id="${id('water')}" x2=".7" y2="1"><stop stop-color="${tropical?'#92c9c7':'#c9ded3'}"/><stop offset="1" stop-color="${tropical?'#669eae':'#a6c9bd'}"/></linearGradient><linearGradient id="${id('land')}" x2=".6" y2="1"><stop stop-color="${tropical?'#d1dca4':'#e2e6b4'}"/><stop offset="1" stop-color="${tropical?'#abc18e':'#b8c991'}"/></linearGradient><filter id="${id('shadow')}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="1.2" flood-color="#4d7056" flood-opacity=".18"/></filter></defs>`;
 let water='';for(let i=0;i<12;i++){const y=vy+35+i*vh/11;water+=path(`M${vx} ${fmt(y)}Q${fmt(vx+vw*.2)} ${fmt(y-17)} ${fmt(vx+vw*.4)} ${fmt(y)}T${fmt(vx+vw*.8)} ${fmt(y)}T${fmt(vx+vw*1.2)} ${fmt(y)}`,'none',tropical?'#d1e6d43b':'#edf3d72d',1.3);}
 const terrain=`${rect(vx,vy,vw,vh,'url(#'+id('water')+')')}${water}<g data-art-layer="terrain" pointer-events="none">${path(landPath,tropical?'#8bb5a2':'#8ea77e',edge,1,`transform="translate(0 ${tropical?12:11})"`)}${path(landPath,tropical?'#e7d6a7':'#eef0c8',tropical?'#c3d8ba':'#c1cda4',2)}${path(landPath,'url(#'+id('land')+')',tropical?'#ecdfb5':'#f2efce',1,`transform="translate(${fmt(cx*.016)} ${fmt(cy*.016)}) scale(.984)"`)}${scenery(tiles,box,tropical)}</g>`;
 let roads='',bridges='';const seen=new Set();
 for(const t of tiles)for(const neighbor of t.neighbors??[]){const nid=String(typeof neighbor==='object'?(neighbor.id??neighbor.to):neighbor),n=byId.get(nid);if(!n)continue;const key=[String(t.id),nid].sort().join('|');if(seen.has(key))continue;seen.add(key);const length=Math.hypot(t.x-n.x,t.y-n.y),d=`M${fmt(t.x)} ${fmt(t.y)}L${fmt(n.x)} ${fmt(n.y)}`;
  if(length>160&&(t.type==='gate'||n.type==='gate')){roads+=path(d,'none','#bcafd0',3,'stroke-dasharray="5 7" opacity=".65"');continue;}
  roads+=path(d,'none',tropical?'#9cae8d':'#8f9f7e',18,'transform="translate(0 3)"')+path(d,'none',tropical?'#e9d8b6':'#e9e1bf',16)+path(d,'none','#f9eed140',9);
  if(tropical&&length>58&&length<165){const a=Math.atan2(n.y-t.y,n.x-t.x)*180/Math.PI;bridges+=`<g data-scenery="bridge" transform="translate(${fmt((t.x+n.x)/2)} ${fmt((t.y+n.y)/2)}) rotate(${fmt(a)})">${rect(-length*.22,-8,length*.44,16,'#c9b18a',1,'stroke="#9e936d" stroke-width=".5"')}${Array.from({length:5},(_,i)=>path(`M${fmt(-length*.19+i*length*.095)}-7V7`,'none','#eee0bd',1)).join('')}${path(`M${fmt(-length*.24)}-9H${fmt(length*.24)} M${fmt(-length*.24)} 9H${fmt(length*.24)}`,'none','#a79871',1.4)}</g>`;}
 }
 const highlighted=new Set((options.highlightedTiles??[]).map(String)),ordered=[...tiles].sort((a,b)=>a.y-b.y||a.x-b.x);let tileArt='';
 for(const t of ordered){const property=game.properties?.[t.id],owned=property?.owner==null?null:byPlayer.get(String(property.owner)),street=streets.get(String(t.street)),streetTint=color(street?.color,'#a6b9a0'),selected=String(options.selectedTile??'')===String(t.id),isProperty=t.type==='property',w=isProperty?21:20,h=isProperty?12.5:12,floor=isProperty?shade(streetTint,45):tropical?'#ead9b3':'#e7ddba';
  const label=t.name??t.label??({property:'地产',bank:'银行',shop:'商店',event:'事件',lottery:'乐透',magic:'魔法屋',hospital:'医院',prison:'监狱',start:'起点',minigame:'小游戏',gate:'通道',cash:'金钱格'}[t.type]??'地格'),description=label+(owned?'，'+owned.p.name+'，'+num(property.level)+'级':'');
  let art=diamond(w,h,3,tropical?'#bca983':'#b6b495','#a6ac8d',.6)+diamond(w,h,0,floor,selected?'#efbc63':highlighted.has(String(t.id))?'#7faab1':'#f6edd1',selected||highlighted.has(String(t.id))?2.5:1.1);
  art+=isProperty?path(`M${-w+3}-1L0 ${-h+2} ${w-3}-1 0 ${h-3}Z`,'none',shade(streetTint,-4),.8)+path(`M${-w+2} 1 0 ${h-1} ${w-2} 1`,'none',streetTint,2.3)+propertyArt(t,property,owned?.p??null,owned?.i??0,streetTint):`<g transform="translate(0 -3)">${functionArt(t.type,t.amount)}</g>`;
  if(num(property?.closedUntil)>num(game.round))art+=`<g data-closed="true" pointer-events="none">${path('M-18-14 17 6M-18 6 17-14','none','#9a8d7d',2.4)}${rect(-12,-6,24,9,'#eee4cf',2)}${text(0,.5,'停业',5.3,'#927c6d','font-weight="700"')}</g>`;
  tileArt+=`<g class="board-tile${selected?' is-selected':''}" data-tile="${esc(t.id)}" data-type="${esc(t.type)}"${t.street!=null?' data-street="'+esc(t.street)+'"':''} transform="translate(${fmt(t.x)} ${fmt(t.y)})"${interactive?` role="button" tabindex="0" aria-label="${esc(description)}"`:''}>${interactive?`<title>${esc(description)}</title>`:''}<g aria-hidden="true">${art}</g>${interactive?diamond(w+1,h+2,0,'transparent','transparent',2).replace('<path ','<path class="tile-hit" '):''}${options.showNames?text(0,22,label,5.4,'#5e7160','pointer-events="none"'):''}</g>`;
 }
 let pawns='';const occupants=new Map();for(let i=0;i<players.length;i++){const p=players[i];if(p.bankrupt)continue;const t=byId.get(String(p.pos));if(!t)continue;const j=occupants.get(String(p.pos))??0;occupants.set(String(p.pos),j+1);const offset=j===0?0:j%2?-(5+j*2):5+j*2;pawns+=pawn(p,i,{x:t.x+offset,y:t.y+(j?2:0)},String(game.actor)===String(p.id));}
 return `<svg xmlns="http://www.w3.org/2000/svg" class="richman-board${tropical?' angel-board':' knight-board'}" viewBox="${box.map(fmt).join(' ')}" preserveAspectRatio="xMidYMid meet" ${interactive?`role="group" aria-label="${esc(map?.name??'大富翁地图')}"`:'aria-hidden="true" focusable="false"'} data-map="${esc(map?.id)}" data-original-art="true"><title>${esc(map?.name??'原创地图')}</title>${defs}<style>.richman-board .board-tile{cursor:pointer}.richman-board .board-tile:focus{outline:none}.richman-board .board-tile:hover .tile-hit,.richman-board .board-tile:focus-visible .tile-hit{stroke:#f5c673;stroke-width:2.8;fill:#fff4c516}.richman-board text{user-select:none}.richman-board [data-art-layer=people]{pointer-events:none}</style>${terrain}<g data-art-layer="roads" pointer-events="none">${roads}${bridges}</g><g data-art-layer="tiles">${tileArt}</g><g data-art-layer="people" filter="url(#${id('shadow')})">${pawns}</g><g data-art-layer="effects" pointer-events="none"></g></svg>`;
}

export const artworkInfo=Object.freeze({version:'original-miniature-estates-1.0.0',originalVectorArtwork:true,commercialBitmapsEmbedded:false,externalDependencies:false,terrainThemes:['knight','angel'],houseLevels:[0,1,2,3,4,5],portraitVariants:16,computesGameRules:false});
