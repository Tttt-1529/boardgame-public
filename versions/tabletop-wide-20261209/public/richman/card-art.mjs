// Original vector illustrations. No commercial game bitmap is embedded.
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path=(d,fill='none',stroke='currentColor',w=4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect=(x,y,w,h,fill,rx=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="currentColor" stroke-width="3"/>`;
const star=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0,-12 4,-4 12,0 4,4 0,12 -4,4 -12,0 -4,-4 Z','#ffe69a','#d99b38',2)}</g>`;
const house=(x=24,y=53,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0,0 28,-19 55,0 55,39 0,39 Z','#f5dfbd','#785d54',3)}${path('M-5,0 28,-27 61,0 28,10 Z','#df827e','#a14f69',3)}${rect(8,12,12,12,'#fff7bb',2)}${path('M33,39 V14 H47 V39','#bd997d','#806858',2)}</g>`;
const coin=(x,y,r=13)=>circle(x,y+3,r,'#bc8b35')+circle(x,y,r,'#f3c766')+circle(x,y,r-4,'#fadd8c')+path(`M${x-3},${y-6} l6,0 m-6,6 h6 m-6,6 h6 m-3,-15 v18`,'none','#ae7c25',2);
const dice=(x=35,y=44,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0,0 37,-9 54,7 54,44 17,53 0,36 Z','#fff9e7','#827f84',3)}${path('M0,0 17,15 54,7 M17,15 V53','none','#b8b3ad',2)}${circle(9,12,3,'#d66c72')}${circle(9,29,3,'#d66c72')}${circle(28,24,3,'#71596d')}${circle(43,34,3,'#71596d')}</g>`;
const bomb=(x=65,y=68,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M-4,-27 q-3,-14 10,-19 q12,-6 8,-18','none','#a58253',4)}${circle(0,0,26,'#48667a')}${circle(-8,-9,7,'#8fa6b4')}${rect(-9,-30,18,10,'#354c60',2)}${star(16,-61,.55)}</g>`;
const missile=(x=58,y=57,s=1)=>`<g transform="translate(${x} ${y}) rotate(35) scale(${s})">${path('M-12,24 V-8 Q-12,-30 0,-37 Q12,-30 12,-8 V24 Z','#f7ead5','#758b95',3)}${path('M-12,15 -25,32 -12,28 M12,15 25,32 12,28','#e1837e','#aa5d6b',3)}${path('M-8,28 Q0,63 8,28','#f4ba5e','#d38b45',3)}${circle(0,-8,7,'#a2d7df')}</g>`;
const cloud=()=>path('M28,70 Q12,70 17,55 Q18,44 34,47 Q34,23 54,27 Q68,15 81,32 Q103,28 106,48 Q121,55 111,69 Z','#f2f5e5','#7b9da8',3);
const shield=()=>path('M64,22 98,35 94,71 Q87,91 64,104 Q41,91 34,71 L30,35 Z','#a7d9ca','#4f9183',4);
const arrow=(d)=>path(d,'none','#d58d4f',7);
const person=(x,y,s=1,color='#d78ca5')=>`<g transform="translate(${x} ${y}) scale(${s})">${circle(0,-19,10,'#ffe0b7')}${path('M-12,15 -10,-4 Q0,-12 10,-4 L14,15 Z',color,'#79687b',2)}${path('M-7,15 -11,31 M8,15 12,31','none','#79687b',5)}</g>`;
const lock=(x=43,y=55,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M4,0 V-14 Q20,-40 36,-14 V0','none','#826e80',6)}${rect(0,0,40,33,'#e3b860',6)}${circle(20,13,4,'#8a6846')}${path('M20,15 V23','none','#8a6846',3)}</g>`;
const robot=(helmet=false)=>`${path('M39,70 25,92 M89,70 104,90 M48,91 43,106 M78,91 85,106','none','#73969d',8)}${rect(31,42,65,50,'#a7cdd2',12)}${rect(43,56,40,18,'#486570',7)}${circle(52,65,4,'#fff4b9')}${circle(74,65,4,'#fff4b9')}${path('M54,84 H73','none','#597984',3)}${helmet?path('M24,44 Q26,14 62,17 Q99,17 103,44 Z','#efc160','#bb9145',3):path('M64,40 V23 M54,22 H74','none','#8aa5a8',5)}`;
const card=(x,y,s=1)=>`<g transform="translate(${x} ${y}) rotate(-12) scale(${s})">${rect(0,0,35,48,'#f4e8c7',5)}${star(17,24,.65)}</g>`;
const portraits=()=>person(32,64,.65)+person(64,64,.65,'#8fbcbd')+person(96,64,.65,'#c1ad75');
const art={
 'buy-land':house(28,42,.9)+coin(89,95,17),
 'swap-property':house(10,49,.62)+house(76,75,.62)+arrow('M33,27 Q78,7 103,43 M92,30 104,43 87,43 M94,109 Q44,126 24,91 M24,105 24,91 39,94'),
 'rebuild':house(26,48,.95)+path('M79,24 92,37 68,61 56,49 Z','#84b9b8','#558888',3)+path('M52,52 26,83','none','#946947',8),
 'business-close':house(23,49,1)+lock(46,65,.7),
 'bulldozer':rect(17,69,91,18,'#707a7f',10)+rect(26,53,61,23,'#e1b956',5)+rect(58,30,29,27,'#abd5d9',4)+path('M28,67 14,49 5,83 H28 Z','#d8a950','#a67f46',3),
 'monster':path('M22,96 25,59 39,36 49,46 61,25 73,44 90,32 100,57 105,96 Z','#99b591','#688c79',4)+circle(47,61,6,'#fff9dd')+circle(80,61,6,'#fff9dd')+circle(47,62,2,'#426059')+circle(80,62,2,'#426059')+path('M43,82 Q65,94 86,79','none','#5a7465',4),
 'remote-dice':dice(38,53,.9)+rect(23,17,32,34,'#a1c9c9',5)+circle(39,30,6,'#b98db6')+path('M39,53 Q51,49 58,57 M34,58 Q49,54 57,63','none','#658c98',3),
 'tortoise':path('M29,74 Q23,27 66,28 Q109,28 103,75 Z','#88b79a','#5b8772',4)+circle(111,69,12,'#add4a6')+circle(115,65,2,'#53695a')+path('M41,72 32,86 M90,72 99,86 M40,45 60,62 82,42 M60,62 63,78','none','#5b8772',6),
 'turn':arrow('M26,68 Q15,27 57,24 Q98,21 101,59 M86,47 102,61 112,44 M102,72 Q103,111 62,108 Q23,108 25,81 M10,92 25,79 40,92'),
 'stay':person(65,63,1.3)+path('M24,109 H106','none','#91a7a0',6)+path('M31,25 V54 M22,40 H40','none','#d9a95b',5),
 'sleepwalk':person(61,71,1.2)+path('M83,10 Q60,25 82,40 Q53,44 53,22 Q57,7 83,10','#d9c792','#b29a6c',3)+path('M21,97 q-8,-10 1,-17 m14,25 q-8,-10 1,-17','none','#99aca1',3),
 'hibernate':path('M64,17 V108 M25,40 103,85 M24,85 103,40 M49,24 64,36 79,24 M49,101 64,89 79,101 M28,59 43,57 39,43 M91,43 86,57 101,59 M28,69 43,71 39,86 M91,86 86,71 101,69','none','#87b7c9',6),
 'barrier':path('M45,87 57,25 Q64,14 71,25 L84,87 Z','#e6a16c','#b47560',4)+path('M51,66 H78 M55,48 H73','none','#fff4d4',10)+rect(30,86,69,14,'#ae8172',5),
 'mine':path('M27,88 Q23,43 65,43 Q107,43 104,88 Z','#719399','#476c78',4)+rect(53,34,24,13,'#b1c9b3',3)+circle(41,68,4,'#e1aa72')+circle(88,68,4,'#e1aa72'),
 'time-bomb':bomb(58,78,.86)+circle(82,76,22,'#f4ddb0')+circle(82,76,17,'#fff4d5')+path('M82,62 V76 L93,80','none','#956c5f',3),
 'missile':missile(60,65,1.05),
 'invite-god':cloud()+star(63,39,.95)+arrow('M63,84 V109 M50,97 63,111 76,97'),
 'dismiss-god':cloud()+arrow('M64,102 V82 M51,92 64,78 77,92')+path('M96,17 117,38 M117,17 96,38','none','#ca8d99',4),
 'free-pass':shield()+path('M44,60 58,75 85,47','none','#fff6c8',8),
 'audit':rect(27,21,58,77,'#e8d4b0',6)+path('M38,39 H72 M38,51 H69 M38,63 H62','none','#a48c6d',3)+circle(87,78,18,'#a8d1d4')+circle(87,78,11,'#d7ece7')+path('M100,91 116,109','none','#826f73',8),
 'equal-poor':person(29,45,.7)+person(100,45,.7,'#95b9b4')+path('M18,80 H110 M64,65 V110 M46,112 H83','none','#9b8565',4)+coin(30,82,11)+coin(100,82,11),
 'equal-rich':portraits()+path('M19,103 H111 M64,83 V111','none','#a78f63',4)+coin(29,100,10)+coin(64,100,10)+coin(99,100,10),
 'steal':card(27,48,1)+path('M81,104 70,76 73,48 Q75,38 80,48 V67 L87,30 Q90,22 94,30 L91,65 99,41 Q104,35 106,42 L101,80 Q98,96 81,104 Z','#f5cba1','#bd8b78',3),
 'frame':rect(24,44,81,57,'#d4dae0',4)+path('M37,45 V99 M52,45 V99 M78,45 V99 M94,45 V99','none','#879ba7',5)+person(65,74,.8)+lock(49,17,.7),
 'same-fate':person(32,59,.95)+person(97,59,.95,'#a9b5cf')+path('M47,50 Q64,27 80,50 M47,82 Q64,106 80,82','none','#b49e85',5)+star(64,65,.55),
 'transfer':person(28,50,.8)+person(101,79,.8,'#a1b8c5')+arrow('M49,30 Q86,23 93,49 L103,38 M93,49 80,43 M79,109 Q40,114 30,83 L20,94 M30,83 44,89'),
 'negate':shield()+path('M48,44 80,77 M80,44 48,77','none','#fff5d2',8)+star(103,26,.5),
 'banana':path('M24,79 Q74,84 87,24 Q109,68 76,95 Q45,116 24,79 Z','#f5d66f','#bd9e53',4)+path('M28,82 Q59,97 85,45','none','#e2b657',4),
 'trap':path('M17,76 Q63,44 111,76 L101,94 Q62,118 26,94 Z','#859b91','#5a766c',4)+path('M20,77 32,59 40,77 52,57 64,75 78,58 87,78 101,63 108,78','#c2c4a8','#7f8976',3)+path('M34,91 H94','none','#475b55',6),
 'price-rise':house(18,62,.7)+arrow('M78,104 V28 M65,44 78,26 93,43')+coin(39,101,12),
 'robot':robot(),
 'worker':robot(true)+path('M14,89 23,105 42,81','none','#bf8f59',7),
 'quantum-missile':missile(61,70,1.1)+path('M22,52 Q70,15 105,54 Q111,85 25,97 Q4,80 22,52 Z','none','#b79dc9',3)+star(101,27,.6)+star(24,91,.5),
 'explosive':rect(30,36,22,65,'#d9847f',5)+rect(53,29,22,72,'#da9a7d',5)+rect(76,36,22,65,'#d9847f',5)+path('M29,52 H99 M29,85 H99','none','#b99c75',8)+path('M65,31 Q55,15 78,15','none','#987b5b',4)+star(84,14,.4),
 'super-dice':dice(28,44,1.1)+star(98,25,.7)+star(17,72,.5)+path('M42,17 Q19,15 15,38 M18,25 15,40 29,38','none','#ac8bb8',4),
 'jelly-wall':path('M22,98 V42 Q24,14 44,32 Q61,7 77,32 Q101,13 107,42 V98 Z','#b6a0c4','#8d78a6',4)+path('M37,43 V78 M59,34 V89 M88,43 V78','none','#dcd0e2',5),
 'portal':path('M26,103 V46 Q26,10 64,10 Q102,10 102,46 V103 Z','#89bdc6','#568b9a',5)+path('M39,102 V46 Q40,25 64,25 Q88,25 89,46 V102 Z','#e2cfa5','#aa957a',3)+path('M64,39 Q30,68 64,92 Q93,75 64,56 Q43,63 64,79','none','#f9f3d4',5),
 'teleport':path('M32,45 Q1,73 32,104 Q61,73 32,45 Z','#bdd9de','#80a7b7',4)+path('M98,14 Q68,43 98,72 Q128,43 98,14 Z','#c5b4d5','#9784b1',4)+person(64,57,.65)+arrow('M42,64 83,43 M72,40 85,42 81,56'),
 'motorcycle':circle(28,88,19,'#647781')+circle(99,88,19,'#647781')+circle(28,88,10,'#d6d4b6')+circle(99,88,10,'#d6d4b6')+path('M28,86 47,59 76,63 99,86 M43,60 H64 M75,63 84,35 H97','none','#c9877d',7)+rect(41,47,31,10,'#85949a',4),
 'car':path('M14,83 V62 L35,54 46,32 H82 L99,55 114,64 V87 H14 Z','#8bb5bf','#567f91',4)+path('M43,53 51,39 H75 L88,54 Z','#d9e6d7','#70939a',2)+circle(36,87,14,'#5e727e')+circle(94,87,14,'#5e727e')+circle(36,87,6,'#d9d8bc')+circle(94,87,6,'#d9d8bc'),
 'magic':card(19,50,1.1)+card(77,36,1.1)+star(69,21,.6)+path('M55,91 Q65,104 89,96','none','#bda479',4),
 'activate':rect(40,45,46,56,'#b1bebe',12)+path('M47,46 Q47,14 71,18 Q87,21 90,36','none','#85929d',5)+path('M52,61 74,61 M64,51 V77','none','#d98c72',6)+star(100,24,.6)+star(25,38,.5),
 'rapid-missile':missile(37,74,.77)+missile(75,57,.77)+star(105,91,.75),
 'glory':house(7,70,.57)+house(49,61,.57)+house(85,75,.57)+circle(63,30,19,'#f2cf76')+path('M64,4 V0 M38,11 32,5 M88,11 94,5 M34,32 H23 M94,32 H105','none','#d6ab53',4),
 'distress':house(7,63,.62)+house(75,63,.62)+lock(40,44,1.1),
 'greening':path('M60,104 V46 M60,73 36,58 M60,67 85,45','none','#81976e',7)+path('M60,53 Q31,23 46,17 Q71,16 60,53 M62,58 Q84,12 103,26 Q111,48 62,58 M50,79 Q16,79 19,53 Q44,47 50,79','#a7c492','#678d73',3)+star(96,92,.7),
 'calamity':house(8,80,.6)+house(70,79,.6)+path('M89,7 30,47 53,62 109,28','#e6ae71','#b4866f',4)+circle(39,58,16,'#ad9d9d')+path('M20,83 7,67 M76,56 94,62 M54,88 60,112','none','#cba076',4),
 'divine-favor':cloud()+star(64,40,1.35)+star(26,87,.6)+star(102,89,.6)+path('M44,99 Q64,111 85,98','none','#c6ad73',4)
};
const ids=['buy-land','swap-property','rebuild','business-close','bulldozer','monster','remote-dice','tortoise','turn','stay','sleepwalk','hibernate','barrier','mine','time-bomb','missile','invite-god','dismiss-god','free-pass','audit','equal-poor','equal-rich','steal','frame','same-fate','transfer','negate','banana','trap','price-rise','robot','worker','quantum-missile','explosive','super-dice','jelly-wall','portal','teleport','motorcycle','car','magic','activate','rapid-missile','glory','distress','greening','calamity','divine-favor'];
const names=['购地卡','换屋卡','改建卡','停业卡','工程车卡','怪兽卡','遥控骰子卡','乌龟卡','转向卡','停留卡','梦游卡','冬眠卡','路障卡','地雷卡','定时炸弹卡','飞弹卡','请神卡','送神卡','免费卡','查账卡','均贫卡','均富卡','拾取卡','谋划卡','同命卡','转移卡','无懈卡','香蕉皮卡','陷阱卡','涨价卡','机器娃娃卡','机器工人卡','量子飞弹卡','炸药卡','超级骰子卡','果冻墙卡','随意门卡','传送卡','机车卡','汽车卡','魔术卡','启动卡','急速弹卡','辉煌卡','窘困卡','绿化卡','灾祸卡','神眷卡'];
export const cardArtCatalog=Object.freeze(ids.map((id,i)=>Object.freeze({id,name:names[i],super:i>=42,originalArtwork:true})));
export function renderCardArt(id,{prefix='card-'+id}={}){
 const entry=cardArtCatalog.find(c=>c.id===id);if(!entry)throw Error('Unknown card artwork');if(!/^[\w-]+$/.test(prefix))throw Error('Invalid SVG identity');
 const color=entry.super?'#af91b7':'#85b7b4',edge=entry.super?'#806b92':'#5a9294';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 244" role="img" aria-labelledby="${prefix}-title"><title id="${prefix}-title">${entry.name}</title><defs><linearGradient id="${prefix}-surface" x2=".8" y2="1"><stop stop-color="#fff9dc"/><stop offset="1" stop-color="${color}"/></linearGradient><linearGradient id="${prefix}-rim" x2="1" y2="1"><stop stop-color="#f7f5d6"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs><rect x="5" y="8" width="166" height="232" rx="20" fill="#596d7155"/><rect x="3" y="3" width="170" height="232" rx="20" fill="url(#${prefix}-rim)" stroke="${edge}" stroke-width="2"/><rect x="10" y="10" width="156" height="218" rx="15" fill="url(#${prefix}-surface)" stroke="#fff7d8" stroke-width="2"/><ellipse cx="88" cy="142" rx="60" ry="17" fill="${edge}" opacity=".12"/><g transform="translate(23 30)" color="#6c7d7c">${art[id]}</g><path d="M25,173 H151" stroke="${edge}" stroke-width="1" opacity=".45"/><text x="88" y="203" text-anchor="middle" fill="#334d55" font-family="system-ui,sans-serif" font-weight="700" font-size="${entry.name.length>5?17:20}">${entry.name}</text>${entry.super?`<path d="M18,18 25,31 33,18" fill="#f9e8a8" stroke="#bca163" stroke-width="2"/><path d="M144,18 151,31 159,18" fill="#f9e8a8" stroke="#bca163" stroke-width="2"/>`:''}</svg>`;
}
