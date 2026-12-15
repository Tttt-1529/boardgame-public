
export const dimensions=[528,188];

const themes={
 loading:{fur:'moon',cloth:'violet',iron:'moon',wood:'slate',glow:'#c0a0ff',angle:[-.025,.025,-.025],lift:[0,0,1]},
 entry:{fur:'iron',cloth:'wine',iron:'bronze',wood:'walnut',glow:'#f4b0cd',angle:[.016,-.022,.024],lift:[0,3,0]},
 waiting:{fur:'moon',cloth:'indigo',iron:'bronze',wood:'oaken',glow:'#a9b9ff',angle:[.012,.013,-.015],lift:[2,-1,-2]},
 table:{fur:'iron',cloth:'violet',iron:'iron',wood:'walnut',glow:'#d1a7f6',angle:[0,-.005,.009],lift:[0,1,0]},
};

const materials={
 moon:['#edf2ec','#a4b9ce','#5d6d89','#252e49'],
 iron:['#e7dad8','#acabb9','#6b6b83','#302a3c'],
 violet:['#c9acf5','#8265b3','#49336c','#292039'],
 wine:['#eac1bd','#a76177','#642f51','#391e33'],
 indigo:['#c5d1f5','#798dbc','#3c5788','#27304a'],
 slate:['#c6c6df','#66748a','#465367','#252e42'],
 walnut:['#d6b0aa','#a67772','#664d60','#392635'],
 oaken:['#f0d5a2','#bc976c','#785a56','#473140'],
 bronze:['#ffe1aa','#c9a174','#946550','#4f3541'],
 claw:['#fccac0','#da7481','#963b5a','#491f36'],
 green:['#e7f5bb','#9cce79','#468363','#253c48'],
 glass:['#e6ceff','#ba7bd8','#74458d','#422d5d'],
 stone:['#d7dedb','#979fac','#586477','#303346'],
 fool:['#f4e2b6','#aab495','#65796c','#3f4350'],
 plume:['#ffd1b1','#d87275','#92384e','#48253a'],
 ember:['#fff5d9','#f1ba7a','#b66b5f','#683c48'],
};

export function paintWerewolfWordmark(canvas,stage){
 const ctx=canvas.getContext('2d');
 const theme=themes[stage],compact=stage==='table';
 const ratio=canvas.width/dimensions[0];
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineCap='round';
 ctx.lineJoin='round';

 function fill(shape,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(shape));
 }
 function stroke(shape,color,width=1.2){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(shape));
 }
 function ellipse(x,y,rx,ry,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  ctx.fill();
 }
 function body(shape,material,top,bottom,detail,cutout=false){
  const [light,mid,shade,edge]=materials[material],path=new Path2D(shape);
  const rule=cutout?'evenodd':'nonzero';
  ctx.save();
  ctx.translate(1.4,3.2);
  ctx.strokeStyle=edge;
  ctx.lineWidth=compact?4:3;
  ctx.stroke(path);
  ctx.fillStyle=edge;
  ctx.fill(path,rule);
  ctx.restore();

  const gradient=ctx.createLinearGradient(0,top,0,bottom);
  gradient.addColorStop(0,light);
  gradient.addColorStop(.31,mid);
  gradient.addColorStop(.68,mid);
  gradient.addColorStop(1,shade);
  ctx.fillStyle=gradient;
  ctx.fill(path,rule);
  ctx.strokeStyle=edge;
  ctx.lineWidth=compact?1.8:1.2;
  ctx.stroke(path);

  ctx.save();
  ctx.clip(path,rule);
  if(detail)detail();
  ctx.strokeStyle=light+'bf';
  ctx.lineWidth=2;
  ctx.stroke(path);
  ctx.restore();
 }
 function glyph(index,draw){
  ctx.save();
  ctx.translate([11,186,355][index],9+theme.lift[index]);
  ctx.translate(79,80);
  ctx.rotate(theme.angle[index]);
  ctx.translate(-79,-80);
  draw();
  ctx.restore();
 }
 function spark(x,y,r,color){
  fill('M'+x+' '+(y-r)+'q.9 '+(r-1)+' '+r+' '+r+'q'+(-r+1)+' 1 '+(-r)+' '+r+'q-1 '+(-r+1)+' '+(-r)+' '+(-r)+'q'+(r-1)+' -1 '+r+' '+(-r)+'Z',color);
 }
 function shard(x,y,r,angle,material){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  body('M0 '+(-r)+'l'+(r*.54)+' '+r+' '+(-r*.54)+' '+r+' '+(-r*.54)+' '+(-r)+'Z',material,-r,r);
  ctx.restore();
 }


 function hunterStock(){
  body('M75 55l10-4 15-2 9-6 31-3 4 8-9 9-21 2-10 3-9-2-13 11-8-2Z',
   'walnut',40,70,()=>{
    fill('M75 58l14-3 14-1 8-7 28-5-3 7-24 5-9 5-11-1-12 8Z','#b58770');
    stroke('M79 59l12-3 9 1m12-9 22-4','#f2c9a3',1.8);
    fill('M74 64l6-1 5 5-4 4-6-2Z','#644458');
   });
  body('M101 45l65-10 6 2-1 7-66 12-7-2Z','moon',34,56,()=>{
   stroke('M105 46l64-10','#edf1eb',1.9);
   fill('M108 51l62-12-1 5-64 11Z','#657393');
  });
  body('M164 36l7-2 4 2 0 8-8 2-2-3Z','iron',34,46,()=>{
   fill('M170 36l4 1v6l-4 1Z','#3c3650');
  });
  if(!compact)stroke('M104 57q3 8 10 5l4-6','#bd9274',1.8);
 }

 function gargoyleSweep(){
  body('M104 103q13 5 24 20l6 8q6-16 30-23l6 3q-7 9-9 25l-4 7 13 5-4 12-19 1-15-6-8-12q-16-9-25-30Z',
   'stone',103,162,()=>{
    fill('M103 108q14 12 22 21l7 15-14-10 4-1-10-6Z M142 133q8-18 26-23-8 10-11 22l-6-4Z','#607185');
    fill('M115 128l10 6 8 15 14 8 18-1-6-7-16-6-9-9-5 4Z','#a7b3b3');
    stroke('M104 110q15 10 23 23m37-22q-13 9-17 19m-29-7 8 13-2 5m16 2 8 5-1 5','#d1d5d8',2);
    if(!compact)stroke('M112 116l1 8 8 4m32 22 2 4 7 2','#4a586f',1.5);
   });
  body('M127 135q-2-8 6-12l-3-5 0-7 4 6 6 2 7-1 6-5 0 8 4 6-2 7-5 3-5 7 11 1 4 6-10 2-10-4-6-8-8 1Z',
   'stone',111,153,()=>{
    fill('M132 126l5-5 11-1 8 7-4 7-6 2-6-4-5 2Z','#afb8bd');
    fill('M136 127l6 1 3-1 8-3-1 4-5 2-5 0-3 1Z','#48566d');
    fill('M139 127l3 1-2 1Z M149 126l4-1-2 2Z','#ffe2ad');
    fill('M145 126l3 3 0 3-4-1Z','#dde0db');
    stroke('M142 134l5 1 4-2m-4 15 8 1','#414a60',1.6);
    if(!compact)stroke('M132 120l5 3-2 2m3 14 8 2','#607083',1.35);
   });
 }

 function foolHem(){
  ctx.save();
  ctx.translate(32,130);
  ctx.rotate(-.43);
  body('M-15 3q1-11-10-12 5-10 14-9 6 0 12 8 1-15 10-18l8 2q-8 4-9 14 14-7 18 7l-3 5q-3-8-10-3l1 11q-2 8-13 10l-21-5Z',
   'fool',-28,18,()=>{
    fill('M-25-9q7-12 17-8l10 10-8 14-8-2q4-10-11-14Z','#efdcaa');
    fill('M1-11q1-14 10-17l8 2q-8 4-9 14l-2 16-13 1Z','#6a8e77');
    fill('M-2-10l5 6-5 7-5-6Z M8-9l5 5-4 7-5-5Z M-10-6l5 5-6 7-5-5Z','#f5e3b5');
    fill('M-15 4q13 10 31 2l-1 7q-14 10-31-1Z','#ad6474');
    stroke('M-15 6q14 8 30 1','#ffe2ac',1.7);
   });
  for(const [x,y] of [[-25,-9],[20,-26],[28,-4]]){
   ellipse(x,y,3.85,3.9,'#634459');
   ellipse(x-.6,y-.8,2.95,2.9,'#efd19c');
   if(!compact)stroke('M'+(x-1)+' '+(y+1)+'h2','#966657',1.15);
  }
  ctx.restore();
 }

 function guardShield(){
  ctx.save();
  ctx.translate(132,132);
  ctx.rotate(-.68);
  body('M-19-18Q0-25 19-18l-1 17Q15 12 0 23-15 14-18 1Z','bronze',-23,23,()=>{
   fill('M-15-15Q0-20 15-15l-1 14Q11 11 0 18-11 12-14 0Z','#415d8b');
   fill('M-14-15Q-2-19 3-17l-1 26-2 9Q-11 12-14 0Z','#566f9a');
   fill('M0-12l1.8 10 8 2-8 2L0 13-1.8 2-10 0l8.2-2Z','#ffe1a2');
   if(!compact)stroke('M-11 5l3 4m19-4-3 4','#ddb883',1.65);
   stroke('M-15-15Q0-20 15-15m-28 19q3 8 13 15','#ffe3b1',1.6);
  });
  ctx.restore();
 }

 // 「狼」以狼首作犭的撇画，猎枪作「良」的横画，石像鬼收住末笔。
 glyph(0,()=>{
  body('M33 46q14 12 19 32 10 30-1 65-6 16-21 24l-17-7 3-10 16-1q13-17 8-38-1-30-21-47Z',theme.fur,44,169,()=>{
   fill('M24 57q26 36 16 79l-6 10 13-7q12-43-14-80Z','#617292');
   stroke('M26 61q32 48 10 85','#d2d9de',2);
   if(!compact)stroke('M35 83l8 7m-5 15 9 7m-11 20 7 4','#53617d',1.65);
  });
  body('M40 79q-9 12-23 16L5 97l3 10 10-2-6 10 9-1 9-13 10-8-5 14 8-4 7-15Z','claw',79,116,()=>{
   stroke('M7 101l11-3 18-12m-13 19 7-4','#ffd5bd',1.75);
  });
  body('M13 20l12 8 7-4 7-12 8 11 10 4 6 12 12 5 1 7-7 6-10-2-8 9-12-1-11 12-3-9-12 6 5-13-8 4 3-15-9-4 12-7 0-10Z',theme.fur,12,75,()=>{
   fill('M14 22l10 8-5 4Z M39 16l5 9-8 1Z','#ac7784');
   fill('M14 51q16-10 32-14l10 6-17 7-14 15-1-8-9 5Z','#798a9e');
   fill('M64 41l11 3 1 7-8 3-5-3Z','#423144');
   fill('M48 39l8-2 4 4-8 2Z','#f6be72');
   stroke('M52 38l1 4','#5b303a',1.85);
   stroke('M54 51l7 3 9 0','#46364c',2.2);
   fill('M58 53l5 1-3 5Z M65 54h4l-3 4Z','#ffdfc3');
   if(!compact)stroke('M17 44l14-9m-3 19 10-6m-2 9 12-7','#c0cbd2',1.55);
  });
  const crescent='M105 9q-10 9-6 19 5 11 19 7-9 11-21 6-14-5-13-17 0-11 13-16Z';
  body(crescent,stage==='entry'?'ember':'moon',8,44,()=>{
   stroke('M94 14q-9 16 5 23','#fff2c9',1.8);
  });
  if(!compact)spark(119,17,4.5,'#f2dbc7');

  body('M83 48l52-9 15 8 2 49-11 9-59-2-1-14 54-1 0-10-53 3-1-11 55-4-2-11-51 9Z',theme.wood,40,105,()=>{
   fill('M84 53l49-9 9 3-59 13Z','#c3a4ad');
   stroke('M144 51l1 40-8 7m-43-3 28-3','#e4bc9c',1.75);
   if(!compact)stroke('M92 73l17-1m-13 28 17-3','#4b364e',1.35);
  });
  body('M71 50l12-6 9 10-2 88 23-5-3 12-41 15-6-12 9-13Z',theme.iron,44,164,()=>{
   stroke('M79 58l-1 83-7 13 30-10','#f3d4b1',2);
   if(!compact)stroke('M77 86l7-9m-7 38 8-12','#5a4b5b',1.6);
  });
  body('M143 105l13 9q-14 15-38 18l-11-9q23-6 36-18Z','claw',105,132,()=>{
   stroke('M146 111q-12 11-29 13','#f6a8a8',2.1);
  });
  hunterStock();
  gargoyleSweep();
 });

 // 预言家的水晶球压住两笔交点，帽铃和盾牌分别接在袍摆上。
 glyph(1,()=>{
  body('M79 45q10 37 35 63 25 31 55 44l-14 12-13-2-8-8-12-1q-39-31-61-93Z',theme.cloth,45,164,()=>{
   fill('M83 52q13 44 49 77l28 21-9 4q-58-31-79-93Z','#5b4d86');
   fill('M98 92q18 28 53 59l-16-7q-25-19-39-42Z','#a28bc0');
   stroke('M98 106q24 31 53 45','#d4b5d8',2.2);
   if(!compact)stroke('M137 141l-1 6m-7-11-1 6m-7-12-1 5','#e5c59f',1.55);
  });
  body('M67 37l20 5q-4 40-31 75-21 27-45 42l-10-12 12-12-2-4 10-8 1-10q24-25 34-49Z',theme.cloth,37,160,()=>{
   fill('M65 49q-10 55-54 100l9-1q34-31 52-65l8-37Z','#c2a6c9');
   fill('M19 142q35-28 54-62-13 42-49 66Z','#5f426a');
   stroke('M67 71q-15 41-51 71','#e0bdd1',2.2);
   if(!compact)stroke('M53 104l-6 1-2 8m-2 1-6 1-2 7','#eed1a7',1.85);
  });
  foolHem();
  guardShield();
  body('M57 59q18 12 40-1l-5 13-16 6-14-6Z','bronze',56,77,()=>{
   stroke('M68 64q12 7 20-2','#fbe2be',1.5);
  });
  const orb='M76 23a23 22 0 1 1 0 44 23 22 0 1 1 0-44Z';
  body(orb,'glass',23,67,()=>{
   const haze=ctx.createRadialGradient(70,39,1,76,47,24);
   haze.addColorStop(0,'#fae8ff');
   haze.addColorStop(.48,theme.glow);
   haze.addColorStop(1,'#503d83');
   fill(orb,haze);
   fill('M57 47q14-15 33-8l7 5q-21 18-40 3Z','#dac6ff');
   ellipse(76,45.5,6.8,7.6,'#684c99');
   ellipse(77,45,3.1,5.1,'#3e2c63');
   ellipse(75,42.7,2.2,2,'#fff2fe');
   stroke('M58 43q2-10 10-14','#fcf1ff',2.55);
   stroke('M68 60q13 6 22-3','#c9a8ee',2);
  });
  if(!compact){
   spark(44,23,5,'#f4d4e0');
   if(stage==='loading')spark(102,31,5.5,'#ccd2ff');
   if(stage==='waiting')shard(108,26,5,.16,'moon');
  }
 });

 function potion(x,y,angle,material){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  const bottle='M-7-28h14v16q0 5 7 9l5 10-4 17q-15 7-30 0l-4-15 4-11q7-5 8-10Z';
  body(bottle,material,-28,28,()=>{
   const purple=material==='glass';
   fill('M-18 4q8-4 18-1t19 1l-4 19q-15 7-30 0Z',purple?'#7d449c':'#458b60');
   stroke('M-15 4q7-3 16-1t14 2',purple?'#f3b3ee':'#deffa7',2.2);
   ellipse(-3,12,2.8,3,purple?'#cf97dd':'#b0d681');
   ellipse(5,17,3.4,3.1,purple?'#bb7bc6':'#98c271');
   if(!compact)ellipse(6,-5,2.2,2.55,purple?'#ffe1ee':'#ecf8c5');
   stroke('M-10-4q-7 8-4 16',purple?'#fbdaf5':'#edf5c4',2.4);
  });
  body('M-9-33l18 0 1 8-19 0Z','bronze',-33,-24,()=>stroke('M-7-30h14','#ffe0ae',1.2));
  ctx.restore();
 }

 // 骑士的剑与盔上红羽写出交叉笔，下段留给女巫的药架。
 glyph(2,()=>{

  body('M26 23l10-12q9 19 33 28l-6 2q13 7 28 11l-6 3 28 11-8 3q16 9 39 8l-2 9-12 3q-18 0-35-9l4 6-21-8-9-9 0 5-21-13q-14-12-22-28Z','plume',11,89,()=>{
   fill('M31 20q13 20 54 40t57 21l-3 4Q94 78 50 48Z','#f28d8d');
   stroke('M38 29q48 42 97 52','#f9b0a5',1.85);
   if(!compact)stroke('M51 41l3 11m15 2 3 11m13-4 5 11m14-3 6 9','#882c50',1.6);
  });
  body('M36 63L124 12l21-2-13 17-88 49Z',theme.iron,10,76,()=>{
   fill('M40 64L126 14l17-3-13 11-88 48Z','#eff0ed');
   stroke('M43 68l97-56','#b9c7dc',2.15);
   if(!compact)stroke('M86 47l7-3m1-2 8-4','#fff2d5',1.55);
  });
  body('M16 76l20-12 8 10-23 13-7-4Z','walnut',64,87,()=>{
   stroke('M22 75l4 6m3-10 4 6m3-10 4 6','#cf9a81',2);
  });
  body('M31 61l7-4q4 10 15 17l-6 6q-10-6-16-19Z','bronze',57,80,()=>{
   stroke('M36 60q5 8 13 14','#ffe3af',1.85);
  });
  body('M12 79l8-1 4 8-6 5-7-5Z','bronze',78,91);

  body('M18 90l128-5 9 8-6 13-129 5-9-8Z',theme.wood,85,111,()=>{
   fill('M15 94l132-7 5 6-134 9Z','#d4a99a');
   for(const x of [28,135])ellipse(x,99,2.65,2.55,'#5d4558');
   if(!compact)stroke('M47 102l14-1m40-4 18-1','#674b5b',1.5);
  });
  body('M66 81l14-2 9 7-1 58q-1 17-15 22l-22-2-4-12 16-1 4-9Z',theme.iron,79,166,()=>{
   stroke('M74 91l0 50q-2 13-13 16','#f0d4b2',2.45);
   if(!compact)stroke('M74 113l9-3m-9 9 8-3m-8 10 7-4','#6a4c61',1.45);
  });
  potion(36,135,.67,'green');
  potion(122,135,-.61,'glass');
  if(!compact&&stage==='loading')spark(149,122,5,'#edc1ec');
  if(!compact&&stage==='waiting')shard(10,129,4,.35,'ember');
 });
}
