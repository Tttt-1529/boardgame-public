
export const dimensions=[566,187];

const stages={
 loading:{fur:'tabby',trim:'cream',deck:'blue',flare:'red',smoke:'violet',angle:[-.035,.032,-.014],lift:[1,-2,0]},
 entry:{fur:'tabby',trim:'cream',deck:'sage',flare:'rose',smoke:'cocoa',angle:[-.024,-.028,.018],lift:[0,1,-1]},
 waiting:{fur:'honey',trim:'cream',deck:'blue',flare:'rose',smoke:'violet',angle:[.008,-.016,-.028],lift:[-1,2,0]},
 table:{fur:'tabby',trim:'cream',deck:'blue',flare:'red',smoke:'cocoa',angle:[0,0,0],lift:[0,0,0]},
};
const colors={
 tabby:['#ffe7a6','#efa660','#c16f55','#633743'],
 honey:['#ffeec0','#e9aa71','#bb7866','#63394b'],
 cream:['#fff8dc','#ecd5ac','#b98879','#684356'],
 blue:['#b4dfdb','#60a6ad','#36637b','#28374c'],
 sage:['#dceabd','#91bba1','#4f837f','#344858'],
 rose:['#ffe1cc','#e68c91','#a64465','#5b2949'],
 red:['#ffd1a3','#ea7563','#a63855','#54243e'],
 bronze:['#ffe8a9','#dda577','#af655b','#693747'],
 cocoa:['#d3a5a1','#946776','#694254','#403043'],
 violet:['#f0ccd8','#ae829d','#73536d','#382b43'],
 steel:['#fff2d7','#bec5c7','#758398','#473954'],
 iron:['#e4c6bb','#7c6778','#514455','#2f263d'],
 lime:['#f3eea5','#a6bf77','#5c896f','#384f53'],
};

export function paintKittensWordmark(canvas,stage){
 const ctx=canvas.getContext('2d');
 const theme=stages[stage],small=stage==='table';
 const ratio=canvas.width/dimensions[0];
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineCap='round';
 ctx.lineJoin='round';

 function fill(shape,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(shape));
 }
 function stroke(shape,color,width=1.35){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(shape));
 }
 function oval(x,y,rx,ry,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  ctx.fill();
 }
 function piece(shape,material,top,bottom,detail,ring=false){
  const edge=new Path2D(shape),rule=ring?'evenodd':'nonzero';
  const [light,mid,dark,outline]=colors[material];
  ctx.save();
  ctx.translate(1.7,small?3.2:4);
  ctx.strokeStyle=outline;
  ctx.lineWidth=small?4:3;
  ctx.stroke(edge);
  ctx.fillStyle=outline;
  ctx.fill(edge,rule);
  ctx.restore();
  const body=ctx.createLinearGradient(0,top,0,bottom);
  body.addColorStop(0,light);
  body.addColorStop(.32,mid);
  body.addColorStop(.68,mid);
  body.addColorStop(1,dark);
  ctx.fillStyle=body;
  ctx.fill(edge,rule);
  ctx.strokeStyle=outline;
  ctx.lineWidth=small?1.65:1.08;
  ctx.stroke(edge);
  ctx.save();
  ctx.clip(edge,rule);
  if(detail)detail();
  ctx.lineWidth=2;
  ctx.strokeStyle=light+'b8';
  ctx.stroke(edge);
  ctx.restore();
 }
 function glyph(index,draw){
  ctx.save();
  ctx.translate([11,188,363][index],9+theme.lift[index]);
  ctx.translate(87,78);
  ctx.rotate(theme.angle[index]);
  ctx.translate(-87,-78);
  draw();
  ctx.restore();
 }
 function star(x,y,r,color){
  fill('M'+x+' '+(y-r)+'l'+(r*.31)+' '+(r*.69)+' '+(r*.69)+' '+(r*.31)+' '+(-r*.69)+' '+(r*.31)+' '+(-r*.31)+' '+(r*.69)+' '+(-r*.31)+' '+(-r*.69)+' '+(-r*.69)+' '+(-r*.31)+' '+(r*.69)+' '+(-r*.31)+'Z',color);
 }
 function card(x,y,angle,s,shield=false){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(s,s);
  piece('M-15-24l29 0 4 5v39l-5 4h-27l-4-5v-39Z',shield?'sage':theme.deck,-24,24,()=>{
   stroke('M-12-20h24l2 2v35l-3 3h-22l-3-2v-36Z','#f4d89c',1.75);
   if(shield){
    fill('M0-12q5 4 10 4l-1 9Q7 8 0 12-7 7-9 1l-1-9q6-1 10-4Z','#f9e5b3');
    stroke('M-4 1l3 3 6-7','#557d75',2.2);
   }else{
    fill('M0-16L13 0 0 16-13 0Z','#325e73');
    stroke('M0-13L10 0 0 13-10 0Z','#d8c99a',1.1);
    fill('M-6-1l-1-6 5 3q2-1 4 0l5-3-1 6q4 7-6 8-10-1-6-8Z','#f2d6a2');
    stroke('M-3 1h1m4 0h1m-4 2 1 1 1-1','#3f5668',1.15);
   }
  });
  ctx.restore();
 }
 function sparks(x,y,active){
  if(active){
   star(x,y,12,'#ffbf77');
   star(x,y,7.8,'#fff5ca');
   stroke('M'+(x-16)+' '+(y-5)+'l-6-3m22-9 1-6m15 15 6-3m-10 15 5 4','#ffd592',2.1);
  }else{
   star(x,y,7,'#fbd292');
   star(x+1,y,3.5,'#fff2cf');
  }
 }


 function defuseScissors(){
  // 银色开刃沿着「斤」左侧的撇折下去，两个绿柄接住笔尾。
  piece('M77 133l-5-8 23-37q21-28 49-47l7-3-2 9q-28 29-43 55l-17 32Z',
   'steel',38,134,()=>{
    fill('M84 125l16-32q19-27 49-52-22 25-44 60l-16 30Z','#e7e6d4');
    stroke('M91 119l10-24q19-25 38-44','#f9f1cf',1.8);
   });
  piece('M95 48l8-13 5 12q1 31 5 57l8 28-9 5-11-22q-9-28-6-67Z',
   'steel',35,137,()=>{
    fill('M101 41l5 8q-1 37 11 80l-5 3q-12-40-12-77Z','#e8eddf');
    stroke('M100 53q-1 25 5 50','#fff5da',1.8);
   });
  const grips='M83 119q13 5 13 16-3 12-12 17-12 6-21-2-8-8-1-20 7-10 21-11Z M81 127q-7-1-12 7-4 7 1 10 8 4 14-3 5-6 3-11Z M111 125q7-9 19-4 12 5 9 17-4 11-17 15-11 0-17-8-3-10 6-20Z M117 130q-6 6-4 11 4 5 11 3 8-4 8-11-2-6-8-6Z';
  piece(grips,'sage',118,154,()=>{
   stroke('M66 132q7-11 18-11m27 7q6-9 18-5','#d8edc7',2.3);
  },true);
  oval(104,95,5.8,5.6,'#624354');
  oval(103.7,94.4,4,3.9,'#f0ce8a');
  oval(102.5,93.3,1.45,1.4,'#fff2c1');
 }

 function panHook(){
  // 尾钩勾住甩起的锅沿，木柄伸进弓和单之间。
  piece('M55 127l12-2 29 12 4 6-5 7-10-1-30-14Z','iron',125,150,()=>{
   fill('M68 131l22 8 7 3-3 5-6-1-22-10Z','#9f726b');
   stroke('M68 131l25 10','#eed4aa',2);
   oval(93,144,2.5,1.8,'#514055');
  });
  piece('M12 131q10-9 31-11 20-2 26 6l-2 13q-3 11-21 15-22 7-35-6l-4-8Z','iron',120,157,()=>{
   fill('M8 140q16 11 42 4l15-8 0 8q-9 9-19 11-24 8-36-6Z','#524c65');
   stroke('M12 144q16 11 42 0','#d5a7a1',2);
  });
  piece('M8 135q3-11 28-15 26-5 34 5 2 8-19 16-30 9-43-3Z','steel',118,147,()=>{
   fill('M13 135q7-8 24-11 23-5 28 2-1 6-20 13-20 6-29 1Z','#4d485d');
   fill('M18 134q11-6 24-7l18 0q-7 4-23 6-12 2-19 1Z','#81778a');
   stroke('M11 134q5-7 25-11m-20 18q19 6 43-6','#fbe0be',1.7);
   if(!small)oval(60,129,2.4,1.9,'#edd1ad');
  });
  if(!small)stroke('M5 126q-4-7 2-14m1 3 0-5 5 2','#eb957b',2.05);
 }

 function attackLoop(){
  ctx.save();
  ctx.translate(28,103);
  ctx.rotate(-.44);
  const loop='M-23 1q-1-15 23-17 25-1 27 12 2 12-20 17-28 5-30-12Z M-15 0q1 8 20 5 16-4 14-8-2-6-19-5-15 2-15 8Z';
  piece(loop,'bronze',-16,15,()=>{
   stroke('M-19-3q6-10 24-10 15 0 18 7m-35 14q13 7 32-3','#fff0ad',1.9);
   if(!small)stroke('M-16-7l3 6m8-11 3 5m14-5 2 5m6 9 3 3m-16 3 1 4m-17-4-1 4','#a76358',1.3);
  },true);
  piece('M17-4l10-9 10 0-5 9-11 7Z',theme.flare,-13,3,()=>stroke('M24-5l9-6','#ffe2a7',1.4));
  ctx.restore();
  // 攻击牌上的闪电留作圈套的识别标记。
  piece('M26 80l12-6-1 8 7 0-12 13 2-8-7 1Z','bronze',74,95,()=>{
   fill('M30 81l5-4-1 7 5 0-7 8 1-6-4 1Z','#ffe7a2');
  });
 }

 // 拆：爪子把暗牌扣在横笔上，右半的撇折由拆弹剪刀接住。
 glyph(0,()=>{
  piece('M36 29l14-5 12 8-4 103q-2 23-20 28l-22-5-3-14 17 0q8-2 7-15Z',theme.fur,24,163,()=>{
   fill('M35 103l24-7-2 10-20 5Z M37 124l19-5-2 10-18 5Z','#ac5d53');
   stroke('M43 36l-1 91q-2 20-13 24','#ffe5b8',2.25);
  });
  piece('M11 60l63-7 8 8-4 13-61 8-11-8Z',theme.fur,53,82,()=>{
   fill('M14 64l55-7 8 5-61 10Z','#ffdcaa');
   stroke('M24 70l-1 7m9-8-1 7','#bc7061',2.6);
  });
  piece('M13 109q17-6 58-24l6 8-5 10-51 21-11-4Z',theme.flare,85,124,()=>{
   stroke('M19 112l49-21','#ffcfac',2);
  });
  if(stage==='waiting')card(23,64,-1.14,.67);
  card(15,64,-1.27,.72);
  card(27,59,-1.50,.72);
  piece('M41 47q11-7 23-4 9 0 11 8 3 10-8 16l-18 4-4-5-6-2-2-8Z',theme.fur,42,71,()=>{
   fill('M51 50q12-9 20-3 4 8-8 13l-10 2Z','#ffdcad');
   stroke('M64 47q7 4 4 11m-14-9q6 6 4 12','#a76360',1.6);
  });

  piece('M91 51q36-9 61-29l16 7-3 11q-30 24-78 31l-6-12Z',theme.deck,22,71,()=>{
   fill('M91 53q35-9 61-28l12 6q-30 25-75 33Z','#a2c6be');
   stroke('M98 58q30-7 58-25','#fae2b5',2.1);
  });

  piece('M94 84l71-10 8 7-3 13-72 12-12-8Z',theme.deck,74,106,()=>{
   stroke('M94 89l71-11','#e7dcae',2);
   if(!small)stroke('M100 99l40-6','#4d6e7e',1.4);
  });
  piece('M131 86l15-2 8 10-4 58-8 11-11-5Z',theme.flare,84,163,()=>{
   stroke('M138 92l-1 62','#ffcda8',2.1);
  });
  defuseScissors();
  card(151,114,-.33,small?.61:.64,true);
 });

 // 弹：虎斑尾巴甩出锅沿，爆炸猫牌压在「单」的横竖交点。
 glyph(1,()=>{
  piece('M12 41l50-6 12 8-2 39-12 7-37 5-2 13 44-8 11 7-4 30q-5 19-22 24l-16-7 1-13 13-1 5-20-46 6-8-9 6-33 13-7 30-6 2-16-45 7-10-7Z',theme.fur,35,160,()=>{
   fill('M53 37l11-1 8 6-1 13-13 1-1-10Z M54 69l15-5v10l-12 7Z M21 86l9-4-3 9-9 5-6 9-6 1 2-20Z M56 101l8-3 9 7-3 9-14-1Z M52 136l15-7v9l-9 10-10 0Z','#b36d63');
   stroke('M12 45l51-6m0 13-2 26-43 8-8 27m19 4 31-8-6 28-11 11','#ffe3b0',2.2);
  });
  panHook();
  piece('M84 27l11-10 16 19-6 12-10-3Z',theme.flare,17,48,()=>stroke('M91 23l13 15','#ffcc9e',1.95));
  piece('M139 29l12-17 11 6-9 24-10 4Z',theme.flare,12,46,()=>stroke('M151 17l-9 17','#ffcda9',1.8));

  piece('M82 72l71-17 13 12-3 50-77 10-12-9Z',theme.deck,55,127,()=>{
   fill('M81 76l73-15 8 7-78 17Z','#a6c5b2');
   stroke('M81 78l70-16m11 5-4 43-75 12','#efd8a9',2);
  });
  piece('M83 115l85-11 9 8-5 11-88 11-9-8Z',theme.trim,104,134,()=>{
   stroke('M85 119l85-11','#fff2c4',2.05);
  });
  piece('M116 96l16-3 6 7-2 47-6 15-16-3Z',theme.flare,93,163,()=>{
   stroke('M123 105l-1 45','#ffd4b8',2.2);
  });
  const round='M118 50q25-6 40 11 16 19 2 38-14 19-40 18-27-1-33-23-5-27 31-44Z';
  piece(round,'iron',50,117,()=>{
   const sheen=ctx.createRadialGradient(115,67,3,125,83,37);
   sheen.addColorStop(0,'#a08087');
   sheen.addColorStop(.48,'#746076');
   sheen.addColorStop(1,'#3d344e');
   fill(round,sheen);
   stroke('M97 87q-3-16 16-26','#e3a69d',2.55);
   const badge='M126 62l5 6 6-4 4 7 8 1-3 7 7 6-6 4 0 8-8 1-5 6-6-4-8 3-4-7-8-2 2-7-6-6 6-4 1-7 8 1Z';
   fill(badge,'#f1cc94');
   fill('M114 80l-1-8 8 5 10-1 8-5-1 8q7 11-9 16-18 0-15-15Z','#55384f');
   oval(122,83,2.5,2.8,'#ffe6b4');
   oval(132,82,2.65,2.75,'#ffe6b4');
   oval(127,89,2.55,2.8,'#fce0af');
  });
  piece('M111 49l4-9 16-3 9 6 0 11-24 5Z','bronze',37,59,()=>stroke('M116 44l15-4','#fde2af',1.8));
  const fuse=stage==='waiting'?'M125 45q-3-12 5-17 6-4 19-2':'M124 45q4-21 24-23l10-6';
  stroke(fuse,'#573f55',7.3);
  stroke(fuse,'#e3ad86',4.5);
  if(!small)sparks(stage==='waiting'?153:159,stage==='waiting'?25:14,stage==='loading');
  else star(159,16,7,'#ffce85');
 });

 // 猫：爪子前的圈套形成犭的提笔，猫脸与红领巾组成下方的田。
 glyph(2,()=>{
  piece('M29 32q20 11 28 35 13 30 5 69-7 22-24 26l-19-6-1-14 17 3q13-9 11-36-2-31-24-57Z',theme.fur,32,162,()=>{
   fill('M34 50l11 2 8 13-12 2Z M44 87l15-1 2 12-14 5Z M43 119l20-4-1 11-18 7Z M23 146l10 4-4 9-11-6Z','#b16859');
   stroke('M31 42q14 13 20 49 8 35-9 58','#ffdbad',2.15);
  });
  attackLoop();
  piece('M13 37q1-11 9-13 10-8 24 0 9 3 9 12-5 13-22 16l-17-3-4-7Z',theme.trim,20,52,()=>{
   fill('M17 36q11-8 28-6 4 2 4 6-6 8-22 9-9 0-10-9Z','#e7979c');
   stroke('M27 24q3 3 3 7m7-9q3 2 3 6m6-2q2 2 2 5','#b36f73',1.55);
  });

  piece('M66 39l109-7 10 7-3 11-110 10-11-8Z',theme.deck,32,60,()=>{
   stroke('M67 43l109-7','#d7e4ae',2);
   if(!small)stroke('M80 52l67-6','#497481',1.6);
  });
  piece('M88 18q10-10 23-5 2 13-1 38l-11 11-12-7 3-15q-8-8-2-22Z','lime',13,62,()=>{
   stroke('M100 18q-3 15-1 35','#edf6b8',2);
   if(!small)stroke('M102 23l-7-3m5 16 7-4','#679270',1.5);
  });
  const melon='M138 46q-6-15 9-31 13 1 22 9-6 15-20 28Z';
  piece(melon,'lime',15,53,()=>{
   fill('M141 44q-4-11 7-26 9 1 18 8-8 13-17 20Z','#ea9391');
   stroke('M141 43q5 8 12-1l13-17','#dfeaa0',2.15);
   for(const [x,y] of [[148,28],[154,25],[153,36]])oval(x,y,.95,1.7,'#723d58');
  });
  const cat='M78 82l-8-20q1-10 8-6l21 12q23-5 42-3l20-13q8-4 8 4l-5 25q16 17 11 38-3 20-18 26l-59 5q-26-3-31-20-7-26 11-48Z';
  piece(cat,theme.fur,52,150,()=>{
   fill('M75 61l20 11-12 7Z M145 70l18-12-6 19Z','#ed9291');
   fill('M107 69l7 20 6-19 10 0-6 12 11-14Z M72 99l20 5-16 4Z M172 96l-15 6 17 3Z','#ad6257');
   fill('M76 120q9-14 29-13l17 12 18-14q23-2 32 12-6 27-42 28-40 5-54-25Z','#fbe1b6');
   stroke('M86 97q11-6 21 2m35-4q12-9 21-4','#5f3a51',2.65);
   oval(99,101,5.2,6.9,'#52364a');
   oval(150,98,5.2,6.9,'#52364a');
   oval(98,98.4,1.7,1.9,'#fff4d9');
   oval(149,95.4,1.7,1.9,'#fff4d9');
   fill('M115 109q9-6 17-2l-5 8-4 1Z','#ad6075');
   stroke('M123 113q-2 11-13 8m15-7q8 11 17 1','#784355',2.2);
   if(!small)stroke('M80 109l-9-1m11 7-9 3m90-13 9-2m-8 9 8 1','#935a6a',1.55);
  });
  piece('M84 142q26 10 63-5l20-8 8 7-5 10-22 10-55 9-12-7Z',theme.flare,129,165,()=>{
   fill('M97 146q28 5 61-10l9 1-4 7q-26 13-65 13Z','#f29492');
   stroke('M91 151q38 9 73-12','#ffc7aa',1.85);
  });
  if(stage==='entry'||stage==='waiting')piece('M150 146l12-4 10 8 0 8-11-1-3 9-8-7Z',theme.flare,142,166);
 });
}
