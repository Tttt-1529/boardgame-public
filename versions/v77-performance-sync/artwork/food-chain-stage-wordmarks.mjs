
export const dimensions=[850,166];

const palettes={
 loading:{red:'cherry',blue:'neon',light:'chrome',dark:'road',angle:[-.038,.018,-.028,.023,-.032,.015],lift:[0,2,-2,2,1,-1]},
 entry:{red:'tomato',blue:'jade',light:'ivory',dark:'coffee',angle:[-.018,-.015,.021,-.018,.014,-.012],lift:[1,0,1,-2,1,-1]},
 waiting:{red:'tomato',blue:'turquoise',light:'chrome',dark:'road',angle:[.012,.01,-.018,.018,-.016,.009],lift:[0,-1,2,0,1,-1]},
 table:{red:'cherry',blue:'jade',light:'ivory',dark:'coffee',angle:[0,0,0,0,0,0],lift:[0,0,0,0,0,0]},
};

const material={
 cherry:['#ffc4a3','#ed6b65','#a92f4f','#53253f'],
 tomato:['#ffe0a1','#e9754e','#aa3d39','#572a38'],
 neon:['#cbfcf5','#73d9c8','#367e89','#264754'],
 jade:['#daf3d6','#87c3a5','#347974','#244c52'],
 turquoise:['#e3ffed','#7bd4b5','#438e80','#244f58'],
 chrome:['#fffbeb','#e0ecdf','#869fa4','#3b5262'],
 ivory:['#fffbe1','#efdcab','#b99078','#5c454d'],
 coffee:['#e3b69a','#a9776e','#664758','#41313f'],
 road:['#b8bdc2','#657781','#3d4c60','#273549'],
 gold:['#fff1ae','#edbb65','#b77847','#6f453e'],
 bread:['#fff0ad','#efba6a','#bc753d','#6b3b3a'],
 patty:['#e6ac77','#a66455','#73444c','#522e39'],
 leaf:['#e2f6af','#86b676','#477968','#334e50'],
};

export function paintFoodChainWordmark(canvas,stage){
 const ctx=canvas.getContext('2d');
 const theme=palettes[stage],compact=stage==='table';
 const scale=canvas.width/dimensions[0];
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineJoin='round';
 ctx.lineCap='round';

 function fill(shape,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(shape));
 }
 function line(shape,color,width=1.45){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(shape));
 }
 function ellipse(x,y,rx,ry,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fill();
 }
 function sign(shape,style,top,bottom,detail,cutout=false){
  const trace=new Path2D(shape),rule=cutout?'evenodd':'nonzero';
  const [edgeLight,mid,shade,outline]=material[style];
  ctx.save();
  ctx.translate(1.6,compact?2.8:3.7);
  ctx.strokeStyle=outline;
  ctx.lineWidth=compact?4.1:2.8;
  ctx.stroke(trace);
  ctx.fillStyle=outline;
  ctx.fill(trace,rule);
  ctx.restore();
  const color=ctx.createLinearGradient(0,top,0,bottom);
  color.addColorStop(0,edgeLight);
  color.addColorStop(.29,mid);
  color.addColorStop(.65,mid);
  color.addColorStop(1,shade);
  ctx.fillStyle=color;
  ctx.fill(trace,rule);
  ctx.strokeStyle=outline;
  ctx.lineWidth=compact?1.65:1.05;
  ctx.stroke(trace);
  ctx.save();
  ctx.clip(trace,rule);
  if(detail)detail();
  ctx.lineWidth=2;
  ctx.strokeStyle=edgeLight+'ba';
  ctx.stroke(trace);
  ctx.restore();
 }
 function glyph(index,draw){
  ctx.save();
  ctx.translate(10+139*index,8+theme.lift[index]);
  ctx.translate(66,66);
  ctx.rotate(theme.angle[index]);
  ctx.translate(-66,-66);
  draw();
  ctx.restore();
 }
 function rivets(points,color='#fce9bd'){
  for(const [x,y,r=1.7] of points)ellipse(x,y,r,r,color);
 }
 function bun(){
  sign('M53 62q6-17 29-17 27-2 36 15l-3 8-55 4-7-3Z','bread',44,72,()=>{
   fill('M54 62q20 6 63-1l-2 7-55 4Z','#d29255');
   rivets([[66,60,1.65],[74,55,1.55],[89,51,1.5],[98,54,1.55],[107,58,1.5]]);
  });
  sign('M47 72q20 2 35-3 16 4 41-4l3 7-10 8-64 5-7-6Z','leaf',66,85);
  sign('M49 76l29-1 13-4 15 4 18-7-1 6-16 9-14-3-13 5-31 0Z','gold',68,86);
  sign('M48 81q31 4 72-8l6 7-10 6-61 8-10-5Z','patty',73,94);
  sign('M48 88q41 0 76-9l4 6-5 7q-42 12-72 7l-5-5Z','bread',80,101,()=>{
   line('M54 93q28 1 66-9','#fff0bb',2.3);
  });
 }
 function drink(x,y,angle,kind){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  const content={soda:['cherry','#eea081','#fff3cb'],beer:['gold','#e0a355','#fff9e0'],lemon:['leaf','#dbcc60','#fbecaa']}[kind];
  if(kind!=='beer')sign('M-2-23h6l5-6 6 3-9 10-8 0Z',theme.light,-29,-15,()=>line('M3-20l6-6','#d6696b',1.9));
  sign('M-12-16h24l-3 33-5 3H-5l-4-3Z',content[0],-16,20,()=>{
   fill('M-12-10q10 5 24-2l-2 8q-14 8-20 2Z',content[1]);
   fill('M-8-5h4v22l-4-2Z','#fff3cf7a');
   if(kind==='lemon'){
    ellipse(2,4,4.7,5.2,'#f9ead0');
    ellipse(3,4,3.2,3.6,'#b78f4c');
    line('M0 4l6-1m-3-2v6','#f9ead0',1);
   }else if(kind==='soda')line('M-3 13q8-3 9-13','#ffe9c8',1.8);
   else rivets([[-1,3,1.2],[4,7,1.1],[2,12,1]],'#ffedac');
  });
  if(kind==='beer')sign('M-13-15q0-5 5-5l4 1q4-6 9 0 7-2 8 4l-2 6-6 2-5-2-5 2-7-3Z','ivory',-23,-7);
  else sign('M-13-16h25l3 3-3 3h-26l-1-3Z',theme.light,-16,-10);
  ctx.restore();
 }

 // 「快」的左点是汽水杯，右半是店檐下的汉堡与外卖纸袋折角。
 glyph(0,()=>{
  sign('M24 24l11-3 8 5-4 107-9 12-11-4Z',theme.blue,21,145,()=>{
   line('M29 31l-6 106','#d4f8d1',2.4);
   if(!compact)line('M32 28l-4 56m-1 11-2 26','#fbf0bd',1.2);
  });
  drink(13,74,.18,'soda');
  sign('M36 52l9-12 12 10 1 11-11 3Z',theme.red,40,64,()=>line('M44 46l9 10','#ffd8a5',1.85));
  sign('M83 23l12-4 9 5q-3 58-22 84-13 22-33 36l-12-7 14-16q28-26 32-98Z',theme.red,19,145,()=>{
   fill('M87 94q-13 24-40 46l8-1 10-7 7-1q11-13 18-30Z','#f39771');
   line('M93 25q-4 68-26 93','#ffc59b',1.9);
  });
  sign('M91 82q16 29 44 46l-4 13-11 0q-27-17-39-51Z',theme.blue,82,141,()=>{
   line('M93 91q13 28 36 39','#d8f4cf',2.2);
  });
  sign('M54 36l59-8 16 7-3 27-13 5 2-23-58 9-5-8Z',theme.light,28,67,()=>{
   fill('M54 36l62-8 12 7-4 13-13-6-5 5-5-4-6 7-6-4-6 6-7-3-5 6-8-3-6 3-6-9Z','#e67865');
   fill('M66 35l9-1-3 15-9 1Z M86 32l9-1-3 14-10 2Z M108 29l8 0-3 14-10 0Z','#fff3da');
   line('M56 39l58-8','#ffe5b3',1.7);
  });
  bun();
 });

 // 「餐」的一撇是披萨切片，两条菜单刻线接成下半的「食」。
 glyph(1,()=>{
  sign('M2 24l54-6 11 8-6 8-56 5-6-7Z',theme.red,18,39,()=>{
   for(let x=11;x<58;x+=12)line('M'+x+' 28l-2 5','#ffe2b1',2);
  });
  sign('M39 32q12-1 26 13l-5 10-36 21-10-5 14-33Z','bread',32,76,()=>{
   fill('M33 39q14-2 24 11L19 70Z','#f7ca66');
   fill('M31 34q20-3 33 13l-5 7q-13-13-29-12Z','#cf8648');
   for(const [x,y,r] of [[42,49,3.6],[32,58,3.5],[49,55,2.4]])ellipse(x,y,r,r*.8,'#bf5251');
   rivets([[37,53,1.25],[29,61,1.2],[47,46,1.1]],'#fff1b6');
  });
  sign('M6 47l9-10 28 22-6 10Z',theme.red,37,69,()=>line('M12 44l23 17','#ffdcb3',1.8));
  sign('M73 28l44-7 11 8q-17 31-47 44l-13-3-2-7q27-14 40-31l-33 8Z',theme.blue,21,73,()=>{
   line('M76 31l45-7m-10 13q-12 18-32 26','#e1f4d3',2);
  });
  sign('M83 40q17 17 50 23l-2 11-13 2q-24-4-45-25Z',theme.red,40,76,()=>{
   line('M85 44q17 17 43 23','#ffd1aa',2.15);
  });
  sign('M57 68l12-7 9 4q16 15 51 20l-3 11-13 2q-28-4-45-20-24 17-54 24L5 92q36-10 52-24Z',theme.light,61,102,()=>{
   line('M14 92q35-10 55-26 17 17 52 23','#fcd9a4',2);
  });
  sign('M38 94l50-7 12 6-1 27-10 3-39-2-3 11 14 0 1 11-30 6-7-6 9-12Z',theme.light,87,149,()=>{
   fill('M41 98l48-7 6 4-3 20-52 2Z','#644d54');
   line('M44 103l41-5m-41 12 39-4','#ffe7b5',2.8);
   if(!compact)rivets([[48,102,2.25],[49,109,2.25]],'#e38661');
  });
  sign('M58 116l12-4q20 19 47 24l-2 11-14 0q-22-6-43-25Z',theme.blue,112,147,()=>{
   line('M69 118q18 17 42 21','#ddf5ce',2);
  });
  sign('M95 115l14-3 2 7-19 12-8-6Z',theme.red,112,131);
 });

 function roadStroke(){
  sign('M7 87l24-6 13 6 0 12-11 16q31 19 100 15l-3 14-12 5q-62 3-96-20l-12 7-9-10 23-25-14 0Z',
   theme.dark,81,149,()=>{
    line('M11 92l21-6 7 6-14 23q31 21 102 20','#8eabb0',2.45);
    line('M12 125l15-8q35 23 99 20','#e5c784',2.8);
    const breaks='M36 120l10 5m9 4 12 4m8 1 12 2m8 2 12 0m8 0h9';
    line(breaks,'#fff0c8',compact?3.3:2);
   });
 }
 function car(){
  sign('M53 108l8-5 14-1 8-9 15-2 15 6 7 0 5 8-5 9-58 3-11-4Z',theme.red,91,117,()=>{
   fill('M83 97l15-3 10 5-14 4-16 0Z','#8ab8b8');
   fill('M93 94l5-1 5 2-2 6-6 1Z','#c0ded4');
   line('M56 111l65-5','#fff9dc',2);
   ellipse(117,103,3,2.5,'#ffeea7');
  });
  for(const [x,y] of [[65,114],[112,110]]){
   ellipse(x,y,5.3,5.15,'#463b4b');
   ellipse(x,y,2.5,2.35,'#dac5ad');
  }
 }

 // 「连」把招牌搭在「车」上，走之底直接铺成棋盘道路。
 glyph(2,()=>{
  sign('M13 48l8-11 18 15-4 10-10 1Z',theme.red,37,63,()=>{
   ellipse(23,49,3.6,3.6,'#fff2b0');
   line('M15 46l8-6 12 13','#ffc7a0',1.8);
  });
  roadStroke();
  sign('M42 22l77-7 9 4-2 13-81 8-7-7Z',theme.light,15,40,()=>{
   fill('M43 25l77-7 3 3-2 8-75 6Z','#b95755');
   line('M53 28l53-5','#ffe0ac',1.55);
   rivets([[49,29,2.15],[115,23,2.15]]);
  });
  sign('M66 26l13 1-21 39 55-5 10 7-5 8-66 6-10-9Z',theme.blue,26,82,()=>{
   line('M71 30L50 72l67-6','#d6facf',1.8);
  });
  sign('M86 44l11-2 7 5-1 67-11 4-11-5Z',theme.red,42,118,()=>{
   line('M90 52l-4 60','#ffcf99',1.7);
  });
  sign('M41 88l82-8 10 6-4 9-82 8-9-5Z',theme.light,80,103,()=>{
   line('M46 91l78-7','#ffedc7',2.1);
  });
  car();
 });

 function coin(x,y,angle,r){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(r/10,r/10);
  sign('M-10-1a10 7 0 1 1 20 0v3a10 7 0 1 1-20 0Z','gold',-8,10,()=>{
   ellipse(-.2,-1.4,8.15,5.1,'#f7cf7a');
   line('M-6-2q6-6 12 0m-4-2-4 6','#fff1ad',1.6);
  });
  ctx.restore();
 }

 // 「锁」左侧是收银硬币，右侧是三种饮料和分层库存柜。
 glyph(3,()=>{
  sign('M26 24l11-5 8 6q-13 24-32 35l-10-4 3-9q12-6 20-23Z','gold',19,60,()=>line('M33 25q-9 18-23 25','#fff4bb',1.8));
  sign('M22 47l32-5 8 8-4 8-39 6-5-5Z','bread',42,64,()=>line('M23 50l30-5','#fff4b5',1.8));
  sign('M10 73l46-7 9 7-4 9-49 7-8-7Z','gold',66,89,()=>{
   line('M13 76l43-6m-34 12 24-3','#fff1bb',2);
  });
  sign('M13 96l45-7 7 5-4 9-49 8-7-6Z','bread',89,111,()=>line('M16 99l42-6','#fff1bb',1.8));
  sign('M29 55l13-2 6 7-3 68 17-6 4 9-29 15-14-6 5-12Z','gold',53,146,()=>{
   line('M36 62l-4 68 3 7 23-10','#fff4c3',2);
  });
  coin(27,123,-.22,9.2);
  coin(44,118,.21,9.3);
  if(!compact)coin(30,112,-.42,7.2);
  drink(75,48,.25,'lemon');
  drink(99,40,-.02,'soda');
  drink(123,46,-.27,'beer');
  const cabinet='M73 66l51-4 10 7-1 57-10 11-18 4-5-9 18-7 1-43-36 4-3 49-11 8-9-5 7-62Z M84 84l34-3 0 9-35 5Z M83 103l35-4-1 8-34 6Z';
  sign(cabinet,theme.blue,62,145,()=>{
   fill('M70 73l54-8 7 5-6 5-49 8Z','#b6dec4');
   line('M75 75l50-8m-54 63 4-43m54-3-2 38','#e6f6d1',1.65);
   if(!compact)rivets([[77,76,1.9],[120,70,1.9],[124,119,1.9]]);
  },true);
  sign('M76 96l46-5 2 9-49 7Z',theme.light,91,107);
  sign('M76 113l44-6 1 10-45 7Z',theme.light,107,124,()=>{
   fill('M85 114l11-2-2 7-9 2Z M103 112l11-2-2 7-10 2Z','#b75a57');
  });
 });

 // 「大」立在厨师帽下，两笔垂出围裙与锅铲。
 glyph(4,()=>{
  sign('M66 58l13-5q9 33 52 71l-6 15-13-1Q80 112 60 69Z',theme.light,53,139,()=>{
   fill('M72 64q17 37 58 61l-3 8q-40-23-61-65Z','#91aaa7');
   line('M77 77q20 40 49 52','#f5f4d9',2.1);
   if(!compact)line('M102 112l0 3m7 5 0 3m7 4v3','#50626a',1.6);
  });
  sign('M60 53l16 5q-3 40-49 80l-17 3-9-10q44-37 59-78Z',theme.red,53,141,()=>{
   fill('M65 61q-9 38-55 74l10 0q33-23 54-73Z','#f1a08b');
   line('M65 69Q49 109 14 135','#ffe1ae',2);
   if(!compact)line('M25 122l7 6m2-13 6 5m4-15 5 4','#7e4559',1.4);
  });
  sign('M10 62l110-9 11 7-6 15-107 5-10-7Z',theme.blue,53,80,()=>{
   fill('M13 65l108-9 6 5-111 12Z','#aedccc');
   line('M16 70l105-9','#edf5d3',2.25);
   rivets([[22,69,1.8],[113,61,1.8]],'#fff0bc');
  });
  sign('M46 52l-2-12q-14-2-15-12-1-12 16-15 10-9 21-4 15-5 23 4 18-1 19 14 1 11-16 14l-3 16-40 3Z',
   theme.light,6,60,()=>{
    fill('M46 43q18 4 47-5l-3 16-43 3Z','#ead2ab');
    line('M38 24q4-9 14-8m3 20q-4-13 2-20m10 19 1-16m12 19q8-7 7-17','#c6b296',2.05);
    line('M49 48l41-3','#fffae3',2);
   });
 });

 // 「亨」从领带和门牌起笔，收银窗下是一张从柜台送出来的小票。
 glyph(5,()=>{
  sign('M58 17l15-4 9 7-8 9 2 10-13 3-6-11 4-6Z',theme.red,13,42,()=>{
   line('M63 20l12-3m-11 10 6 9','#ffdca8',1.85);
  });
  sign('M10 43l108-9 12 8-5 11-113 9-10-8Z',theme.blue,34,62,()=>{
   fill('M12 44l108-9 7 6-113 10Z','#b7e0c4');
   line('M17 47l104-9','#fff0bf',2);
   if(!compact)rivets([[24,49,2.05],[37,48,2.05],[50,47,2.05],[61,46,2.05],[73,45,2.05],[85,44,2.05],[97,43,2.05],[109,42,2.05]]);
  });
  sign('M27 65l77-8 14 7-4 23-11 6-77 2-11-10 3-13Z M36 73l64-5 4 4-2 10-69 4-4-4Z',
   theme.red,57,95,()=>{
    fill('M23 69l79-10 12 5-82 9Z','#ffb28a');
    line('M31 68l71-8m-76 32 78-2','#ffe1ad',1.7);
   },true);
  sign('M35 80l18-3 7 7-6 6-20-1Z M77 77l15-1 7 6-4 6-17 0-6-5Z','bread',76,90);
  sign('M25 105l81-6 12 8-5 11-42 8 0 15-12 10-21-2-6-8 8-6 15 2 1-17 17-7-46 7-8-6Z',theme.light,99,151,()=>{
   fill('M53 116l20-4-8 15-3 14-11 5-13-2 4-4 12 2 6-7 0-12Z','#dac4a6');
   line('M28 109l81-7m-50 20 8-3m-9 10 8-2m-15 13 10 1','#9c665b',1.9);
  });
 });
}
