export const dimensions=[658,170];

const materials={
 cream:['#fff8dc','#f5d59b','#c39362','#683d35'],
 cheese:['#fff3ab','#ffc966','#d78135','#83462b'],
 rind:['#ffdfa1','#db9751','#a65832','#622f2a'],
 wood:['#f7d2a1','#b98152','#765149','#4b3232'],
 silver:['#fff2d7','#d8cfe1','#8d859c','#4b435f'],
 plum:['#f3c8da','#a86b9a','#603c69','#38243d'],
 berry:['#ffdbc8','#db8c90','#a25262','#5d3446'],
 moss:['#eef2ba','#adba82','#647b63','#3f4d44'],
 mouse:['#f9d4a9','#d7a273','#9b6554','#593c3d'],
 ivory:['#fffce4','#efe2bf','#b4a6a1','#5e5361'],
 night:['#d8ebee','#91a1c1','#526788','#32364f'],
};

const scenes={
 loading:{cheese:'cheese',trim:'night',cloth:'plum',tray:'wood',tail:'berry',angle:[-.038,.025,-.03,.041],lift:[1,-2,2,-1],ornament:'moon'},
 entry:{cheese:'cheese',trim:'rind',cloth:'berry',tray:'wood',tail:'mouse',angle:[-.029,.019,.028,-.023],lift:[0,1,-2,1],ornament:'sign'},
 waiting:{cheese:'cream',trim:'moss',cloth:'berry',tray:'rind',tail:'berry',angle:[-.015,-.018,.034,-.027],lift:[2,-2,0,1],ornament:'tablecloth'},
 table:{cheese:'cheese',trim:'wood',cloth:'night',tray:'rind',tail:'mouse',angle:[-.01,.012,.007,-.009],lift:[0,0,0,0],ornament:'token'},
};

export function paintCheeseThiefWordmark(canvas,stage){
 const ctx=canvas.getContext('2d'),theme=scenes[stage],small=stage==='table';
 const density=canvas.width/dimensions[0];
 ctx.setTransform(density,0,0,density,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineJoin='round';
 ctx.lineCap='round';

 function fill(d,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(d));
 }
 function line(d,color,width=1.25){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(d));
 }
 function ellipse(x,y,w,h,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  ctx.fill();
 }
 function piece(d,material,top,bottom,detail,ring=false){
  const [light,mid,dark,edge]=materials[material];
  const contour=new Path2D(d),rule=ring?'evenodd':'nonzero';
  ctx.save();
  ctx.translate(1.1,small?2.8:3.8);
  ctx.fillStyle=edge;
  ctx.strokeStyle=edge;
  ctx.lineWidth=small?2.8:2.4;
  ctx.stroke(contour);
  ctx.fill(contour,rule);
  ctx.restore();
  const body=ctx.createLinearGradient(0,top,0,bottom);
  body.addColorStop(0,light);
  body.addColorStop(.28,mid);
  body.addColorStop(.69,mid);
  body.addColorStop(1,dark);
  ctx.fillStyle=body;
  ctx.fill(contour,rule);
  ctx.strokeStyle=edge;
  ctx.lineWidth=small?1.4:.95;
  ctx.stroke(contour);
  ctx.save();
  ctx.clip(contour,rule);
  if(detail)detail();
  ctx.strokeStyle=light+'d2';
  ctx.lineWidth=small?2:1.7;
  ctx.stroke(contour);
  ctx.restore();
 }
 function holes(cutouts){
  for(const [x,y,r] of cutouts){
   ellipse(x,y+.7,r,r*.78,'#ffeca5');
   ellipse(x,y-.3,r*.87,r*.66,'#b76e31');
   ellipse(x+.35,y+r*.1,r*.67,r*.48,'#ce863c');
  }
 }
 function paw(x,y,scale,material){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ellipse(0,3,6,4.6,material);
  for(const [px,py,r] of [[-6,-2,2],[-2.1,-4,2.25],[2.3,-4,2.05],[6,-2,1.8]]){
   ellipse(px,py,r,r*1.12,material);
  }
  ctx.restore();
 }
 function die(x,y){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(theme.ornament==='sign'?.12:-.11);
  piece('M-15-12l19-5 13 9 0 17-19 7-14-9Z',theme.trim,-17,16);
  piece('M-14-12l18-4 12 8-19 6Z','ivory',-16,0);
  piece('M-14-11l11 9v16l-12-8Z','cream',-11,14);
  piece('M-2-2l18-6v17l-18 6Z','silver',-8,15);
  for(const [a,b] of [[-7,-10],[0,-9],[7,-7]])ellipse(a,b,1.65,1.3,'#684157');
  ellipse(-8,2,1.5,1.75,'#7b514c');
  ellipse(5,5,1.65,1.8,'#554866');
  ellipse(11,3,1.6,1.75,'#554866');
  ctx.restore();
 }

 function cheeseCut(d,top,bottom,{face,crust,shine,pores,ring=false}){
  piece(d,theme.cheese,top,bottom,()=>{
   if(face)fill(face,'#ffe395');
   if(crust){
    const edge=ctx.createLinearGradient(0,top,0,bottom);
    edge.addColorStop(0,'#eeb267');
    edge.addColorStop(.58,'#cc7837');
    edge.addColorStop(1,'#985027');
    fill(crust,edge);
   }
   holes(pores);
   if(shine)line(shine,'#fff5c4',1.9);
  },ring);
 }
 function sleepingMouse(){
  // The folded nightcap and the crescent eyes follow the Sleeper card.
  piece('M19 46q3-12 24-15 15 0 22 12l-5 8q-23 7-43 2Z',
   'night',31,55);
  piece('M20 47q-9-1-7 5 3 7 20 5 9-1 8-5-2-2-5 1-14 4-18 0-2-3 3-3Z',
   'berry',47,58);
  piece('M24 43q-5-11 6-17 10-7 21 3 11 3 13 11-1 8-13 9-16 2-27-6Z',
   'mouse',23,51,()=>{
    fill('M32 41q8 5 15-7 4-4 10 2 7 5 5 7-8 9-21 5Z','#f6d4ac');
    line('M42 35q3 5 8 3m4 1q3 2 5 0','#593849',1.5);
    ellipse(62,41,2.4,1.7,'#ab666e');
    ellipse(51,46,4.6,2.1,'#e8b78c');
   });
  piece('M20 37q-2-15 9-21 13-8 29 6l2 7q-11-4-22 3-10-1-14 7Z',
   'night',13,39,()=>{
    fill('M22 32q9-15 28-10l7 5q-18-2-32 11Z','#7475a7');
    line('M29 24v5m-2-2h5m14-8v6m-3-3h6','#ffe4ad',1.3);
   });
  ellipse(26,36,5.4,6.8,'#d29983');
  ellipse(26,36,3.1,4.3,'#e4a1a5');
  ellipse(18,39,3.4,3.8,'#f6dda2');
  const dreams='M5 19h9l-8 10h8 M20 11q3-1 6-1l-5 7 6-1 M32 7h5l-4 5h5';
  line(dreams,'#42364f',4.1);
  line(dreams,'#fae4ad',2.5);
 }
 function tricksterMouse(){
  // The raised paw and crooked jester cap frame a tossed die.
  piece('M103 89q4-6 15-6 5-1 10 4l13 2 5-7q3-3 6 0l-6 14-16-1-5 9-18-2Z',
   'moss',81,105,()=>{
    fill('M107 91l10-5 8 1-7 16-9-2Z','#e2934e');
    line('M118 88l3 8m-9-6 2 9','#f4c870',1.5);
   });
  piece('M123 84q-6-3-4-10 2-6 8-7 7-1 13 6l7 4-2 5q-2 3-8 2-4 8-12 5Z',
   'mouse',67,90,()=>{
    fill('M127 82q5-6 10-4l7 2-6 6q-6 5-11-4Z','#fadcb1');
    line('M132 75q4-4 6-1m-9 9q5 4 9-1','#664050',1.55);
    ellipse(146,77,2.2,1.65,'#9f5160');
    fill('M134 82l5-1-2 3-2 0Z','#fff4d8');
   });
  ellipse(124,74,4.8,6.2,'#c5846b');
  ellipse(124,74,2.8,3.9,'#e4a19a');
  piece('M116 69q-7-2-5-8 3-6 13 1 4-10 12-9 7 1 7 7-9-2-9 7l7 4-13 2Z',
   'moss',53,73,()=>{
    fill('M112 60q7-5 13 5l5 6-10-1Z','#df914d');
    line('M131 62q5-8 10-5','#8fc4a4',1.5);
   });
  for(const [x,y] of [[112,62],[143,59]])ellipse(x,y,2.6,2.7,'#ffd186');
  fill('M143 84l3-4 2 2 3-3 2 2-3 6Z','#f2c89d');
  ctx.save();
  ctx.translate(147,59);
  ctx.rotate(.5);
  ctx.scale(.37,.37);
  die(0,0);
  ctx.restore();
  line('M145 51q-4-3-9-3m19 21 2 4','#ffcf82',1.6);
 }
 function glyph(index,fn){
  ctx.save();
  ctx.translate([13,174,337,500][index],10+theme.lift[index]);
  ctx.translate(74,73);
  ctx.rotate(theme.angle[index]);
  ctx.translate(-74,-73);
  fn();
  ctx.restore();
 }


 // 鼠尾写出「女」，斜切奶酪的正面与外皮沿着「乃」折下来。
 glyph(0,()=>{
  piece('M38 31l13-5 3 8-15 38q15 15 31 24l-7 12Q40 97 25 76Z',
   theme.tail,26,108,()=>line('M43 34L30 74q12 13 32 25','#ffe0cb',2));
  piece('M55 57l13 5q-13 46-56 76l-9-10q36-25 52-71Z','mouse',57,138,()=>{
   line('M56 66q-10 29-38 55','#ffe3b1',2.35);
  });
  cheeseCut('M4 62l60-11 12 9-4 10-66 9-4-7Z',51,79,{
   face:'M4 62l60-11 12 9-68 13Z',crust:'M8 73l68-13-4 10-66 9Z',
   pores:[[21,65,4.1],[47,61,3.4]],shine:'M9 63l42-8',
  });
  const cheeseRind='M80 31q22-6 31-7 6 7 16-2l15-1 14 14-13 35 10-1q9 0 7 13l-8 44q-4 17-18 22l-17-1-7-16 15-2q7 2 10-9l6-30-20 2-9-9 10-35-44 8-6-10Z';
  cheeseCut(cheeseRind,21,148,{
   face:'M76 42q32-13 66-17l9 10-68 14Z',
   crust:'M142 25l14 10-13 35 10-1 7 9-8 48q-4 17-18 22l-17-1-7-16 10 0 4 8 10 1q10-5 12-18l8-44-20 2-1-10 12-33Z',
   pores:[[104,40,6.7],[136,55,4.8],[127,77,4.3],[149,96,4.9],[141,120,3.6]],
   shine:'M84 37l22-5m28-1 9-2m2 52-3 17',
  });
  cheeseCut('M96 48l21-5 3 7q-12 48-52 88l-16 1-5-7c23-26 42-61 49-84Z',43,139,{
   face:'M101 48l14-4q-11 46-54 89l-11-1q34-41 51-84Z',
   crust:'M118 46l4 3q-11 48-54 89l-16 1 9-7q40-40 57-86Z',
   pores:[[98,62,4.9],[86,92,5.8],[67,117,4.2]],shine:'M98 53q-13 42-43 74',
  });
 });


 // 「酉」保留窗孔，整块从带蜡皮的圆奶酪上切下来。
 glyph(1,()=>{
  const cheeseWheel='M10 36q22-9 43-6l15 10-1 83q-1 15-30 18-23 2-34-9l1-85Z M18 55l34-3 3 6-2 60q-15 7-34 4l-5-6Z';
  cheeseCut(cheeseWheel,30,142,{
   face:'M5 42q20-9 42-6l10 9-4 87q-23 9-45-1Z',
   crust:'M52 30l16 10-1 83q-3 16-34 19-21 0-30-10l0-9q22 14 52 1l3-82Z',
   pores:[[10,72,3.3],[10,111,3.3],[59,85,3.8],[24,132,3.5],[46,131,2.9]],
   shine:'M7 50v75q17 12 38 6',
   ring:true,
  });
  cheeseCut('M2 35q2-11 31-15 23-4 36 2l3 8-2 13q-27 5-61 5l-7-5Z',18,49,{
   face:'M1 33q13-13 43-14 24-2 29 9-12 11-48 13-14 0-24-4Z',
   crust:'M1 37q22 9 69-5l0 11q-27 5-61 5l-7-5Z',
   pores:[[15,34,3.9],[35,28,5.2],[55,28,3.3]],shine:'M10 30q15-8 37-8',
  });
  piece('M20 43l10 0-2 25-8 11-8-4 6-12ZM40 42l10-1 1 22 7 3-4 10-13-4Z','cream',41,79);
  cheeseCut('M11 92l45-5 5 5-2 9-48 4-4-5Z',87,105,{
   face:'M10 93l46-7 6 5-54 9Z',crust:'M9 100l51-8-1 9-48 4Z',pores:[[34,95,3.2]],
  });
  piece('M102 17l15 5-18 29-16 15-9-7 16-18Z','cream',17,66);
  cheeseCut('M102 31l38-10 13 11q-6 25-40 44l-26 8-11-10 23-11q17-10 26-23l-24 7-6-6Z',21,84,{
   face:'M102 33l37-12 11 9-41 11Z',
   crust:'M146 30l7 2q-6 25-40 44l-26 8-11-10 13 3q33-10 57-47Z',
   pores:[[129,39,5.7],[108,62,4.4],[92,74,3.3]],shine:'M110 32l23-7',
  });
  piece('M94 53q16 17 59 23l-5 13q-36-2-61-26Z',theme.tray,53,89,()=>{
   line('M98 58q22 17 50 20','#f6cc9d',2.1);
  });
  const cheeseWindow='M90 97l43-5 18 8-1 27q-1 12-13 15l-43 4-13-7-1-29Z M98 109l35-4 5 4-1 15-4 5-34 4-5-4Z';
  cheeseCut(cheeseWindow,92,146,{
   face:'M83 109l7-10 43-6 12 6-47 8-6 29-9 1Z',
   crust:'M145 101l6 0-1 26q-1 12-13 15l-43 4-13-7 13-1 43-4q6-3 6-7Z',
   pores:[[89,115,4.8],[143,117,4.3],[112,137,4.7],[129,99,3.5]],
   shine:'M92 102l27-4m-22 41 33-4',
   ring:true,
  });
 });

 // 大：厨房木条沿着横画展开，骰子卡在交汇处，下面是伸出去的鼠爪与垂下的桌布。
 glyph(2,()=>{
  piece('M81 53q24 48 71 71l-11 16q-47-13-74-78Z',theme.cloth,53,141,()=>{
   line('M84 61q24 47 60 64','#ffe1bb',2.5);
   if(!small)line('M106 100l-6 7 16-2m4 12-3 8 16-2','#ffd4a9',1.55);
  });
  piece('M68 34l19 5q-6 51-58 91-8 5-15 2l2-7-10 3 1-7-6 1 2-9 17-5q29-20 37-44Z','mouse',34,132,()=>{
   fill('M16 123l11-14 12-3-8 13-10 9Z','#fadcbb');
   line('M72 43q-6 39-44 70','#fbe0b7',2.5);
   if(!small)paw(22,121,.56,'#aa6359');
  });
  const plank=theme.ornament==='tablecloth'
   ?'M16 49q33 1 64-4l59-6 12 8-2 13-131 9-10-7Z'
   :'M16 48l122-12 14 7-2 14-131 12-12-9Z';
  piece(plank,theme.tray,36,69,()=>{
   line('M20 52l118-11m-114 22 111-11','#edbc82',2.1);
   if(!small){paw(42,55,.55,'#875445');paw(123,48,.47,'#875445');}
  });
  sleepingMouse();
  die(77,38);
 });

 // 盗：两块碎奶酪落在一边，鼠影抱走一角，下方留下开口的托盘。
 glyph(3,()=>{
  piece('M16 30l12-6 13 7-6 10-14 0Z',theme.cheese,24,41,()=>{
   holes([[28,33,2.1]]);
  });
  piece('M9 58l23-10 9 6-4 9-21 8-8-5Z',theme.cheese,48,71);
  piece('M83 62q24 27 59 34l-5 13q-23 1-60-36Z',theme.cloth,62,109,()=>{
   line('M88 69q22 21 48 31','#f8d3b3',2);
  });
  piece('M81 55l14 7q-15 35-49 45l-11-8q31-12 46-44Z','mouse',55,109,()=>{
   line('M81 65q-15 23-36 33','#ffe3b5',2.0);
   if(!small)paw(52,96,.48,'#b57060');
  });
  piece('M69 54l16-31 19 10-1 15-16 10Z',theme.cheese,23,57,()=>{
   holes([[86,38,3.8],[95,43,2.6]]);
  });
  piece('M99 33q12-13 27-7 9 3 14 10l7 4-9 10q-12 2-21-4l-12 9-8-8Z','mouse',23,56,()=>{
   ellipse(120,34,2.6,2.5,'#41343c');
   ellipse(121,33,1.0,1.0,'#fff5d4');
   if(!small)line('M133 42l10 1m-10 2 8 3','#f8ddbb',1.2);
  });
  ellipse(108,26,7.7,8.5,'#d69d78');
  ellipse(108,26,4.7,5.7,'#de9494');
  ellipse(143,41,3.5,2.2,'#a45a64');
  if(theme.ornament==='moon'){
   piece('M104 21l8-10 16 9 10 2-4 5-35 4-6-4Z','plum',11,31);
   line('M111 20l13 3','#ffe0ac',1.3);
  }else if(!small){
   line('M105 45l14 3-10 4','#a65263',2.35);
  }
  tricksterMouse();
  piece('M29 109l104-4 12 8-4 22-11 7-99 4-11-9 3-21Z M38 119l16-1-1 17-15 0-4-5Z M67 118l16 0-1 17-16 1Z M97 116l29-1 4 4-3 14-31 1Z',
   theme.tray,105,146,()=>{
    line('M28 116l105-5 7 4M26 138l105-5','#f4ca88',2.05);
    if(!small)line('M29 143l99-4','#754940',1.35);
   },true);
  piece('M15 139l132-8 4 8-5 8-131 5-6-7Z',theme.trim,131,152,()=>{
   line('M16 140l129-7','#ffdda2',2.4);
  });
 });
}