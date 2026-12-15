export const dimensions=[646,164];

const materials={
 moon:['#f4f0d3','#c6d3c3','#759997','#28474a'],
 gold:['#fff4cd','#e4c088','#a66d44','#4a3026'],
 bronze:['#f9deab','#c19058','#87513d','#4e3024'],
 vellum:['#fff4cc','#e7cf9e','#a67c58','#573c2e'],
 moss:['#daefb0','#84a274','#456447','#203c32'],
 leather:['#d4c991','#9a9264','#5d5d3e','#333c2b'],
 steel:['#ecf7e9','#acbfbc','#597c7a','#2b4649'],
 wine:['#f3b799','#a45d55','#703941','#412636'],
};

const variants={
 loading:{wolf:'moon',claw:'steel',page:'vellum',metal:'gold',spine:'moss',book:'open',feather:'moon',x:[13,164,326,483],y:[-1,3,-4,0],lean:[-.062,.057,-.043,.037],depth:4.4},
 entry:{wolf:'gold',claw:'bronze',page:'vellum',metal:'bronze',spine:'leather',book:'strap',feather:'moss',x:[14,162,324,482],y:[1,-2,2,-3],lean:[-.046,.026,.032,-.036],depth:3.5},
 waiting:{wolf:'vellum',claw:'gold',page:'vellum',metal:'gold',spine:'moss',book:'lined',feather:'gold',x:[12,167,324,484],y:[0,3,-2,0],lean:[-.027,.043,-.022,.023],depth:3.1},
 table:{wolf:'moon',claw:'gold',page:'vellum',metal:'bronze',spine:'moss',book:'mark',feather:'moon',x:[13,165,327,485],y:[0,1,-1,0],lean:[-.013,.02,-.01,.011],depth:2.8},
};

export function paintWerewordsTitle(canvas,stage){
 const theme=variants[stage];
 const small=stage==='table';
 const ctx=canvas.getContext('2d');
 const scale=canvas.width/dimensions[0];
 ctx.setTransform(scale,0,0,scale,0,0);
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
 function piece(d,material,top,bottom,detail,ring=false){
  const [light,mid,dark,edge]=materials[material];
  const shape=new Path2D(d),rule=ring?'evenodd':'nonzero';
  ctx.save();
  ctx.translate(1.1,theme.depth);
  ctx.strokeStyle='#1b2921';
  ctx.lineWidth=small?2.8:2.6;
  ctx.stroke(shape);
  ctx.fillStyle=edge;
  ctx.fill(shape,rule);
  ctx.restore();
  const gradient=ctx.createLinearGradient(0,top,0,bottom);
  gradient.addColorStop(0,light);
  gradient.addColorStop(.33,mid);
  gradient.addColorStop(.71,mid);
  gradient.addColorStop(1,dark);
  ctx.fillStyle=gradient;
  ctx.fill(shape,rule);
  if(detail){
   ctx.save();
   ctx.clip(shape,rule);
   detail();
   ctx.restore();
  }
  ctx.lineWidth=small?1.5:1.1;
  ctx.strokeStyle=small?edge:light+'ce';
  ctx.stroke(shape);
 }

 function jewel(x,y,r){
  piece('M'+x+' '+(y-r)+'l'+r+' '+r+'-'+r+' '+r+'-'+r+' -'+r+'Z','gold',y-r,y+r);
  if(!small)fill('M'+x+' '+(y-r+1)+'v'+(r-1)+'h-'+(r-1)+'Z','#fff4be');
 }

 function longPage(x,y,w,bow,material=theme.page){
  const end=x+w;
  piece('M'+x+' '+y+'Q'+(x+w*.55)+' '+(y+bow)+' '+end+' '+(y-3)
   +'l5 6-4 9 Q'+(x+w*.52)+' '+(y+19+bow)+' '+x+' '+(y+13)+' l-5-5Z',material,y-4,y+18+Math.max(0,bow),()=>{
    line('M'+(x+6)+' '+(y+9)+'Q'+(x+w*.52)+' '+(y+14+bow)+' '+(end-3)+' '+(y+8),'#795f42',1.25);
    if(!small)line('M'+(x+4)+' '+(y+4)+'Q'+(x+w*.54)+' '+(y+9+bow)+' '+(end-4)+' '+(y+3),'#f5e3b4',1.55);
   });
 }
 function boundBook(x,y,w,angle,hide){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  const end=w-5;
  piece('M4 2 Q'+(w*.55)+' -3 '+end+' 0l5 5-4 12 Q'+(w*.5)+' 15 5 18L0 14 0 5Z',
   hide,-3,18,()=>{
    line('M5 4Q'+(w*.48)+' 0 '+end+' 3','#d5ba86',1.25);
   });
  piece('M12 5Q'+(w*.53)+' 1 '+(w-6)+' 5l-2 8Q'+(w*.51)+' 11 12 15Z',
   'vellum',1,15,()=>{
    if(!small)line('M16 8Q'+(w*.54)+' 5 '+(w-9)+' 8M17 11Q'+(w*.5)+' 8 '+(w-10)+' 11','#98734e',.7);
   });
  line('M9 5Q5 9 9 14','#392f29',small?2.1:1.5);
  if(!small)line('M4 7l4-1M5 12l4-1','#ffdf9d',1.4);
  ctx.restore();
 }

 function lens(x,y){
  ctx.save();
  ctx.translate(x,y);
  if(small)ctx.scale(.88,.88);
  // 镜柄顺着真字的点势落下，透镜内只放大手稿纹理。
  piece('M11 9l9 1 24 23-4 9-8-1-23-25Z','bronze',9,42,()=>{
   line('M16 13l22 22','#f5d9a3',2.1);
  });
  piece('M18 17l8 6-5 6-7-6Z','gold',16,30);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0,0,17.7,16.1,-.22,0,Math.PI*2);
  ctx.clip();
  const glass=ctx.createLinearGradient(-11,-15,12,17);
  glass.addColorStop(0,'#e1f5d6');
  glass.addColorStop(.42,'#acd6bf');
  glass.addColorStop(1,'#467774');
  ctx.fillStyle=glass;
  ctx.fillRect(-20,-20,40,40);
  fill('M-19 5q16-7 38-6v17l-38 2Z','#e9d3a3');
  line('M-18 9Q-6 2 13 5M-17 14Q-1 8 16 10','#8c7050',small?1.25:1.75);
  line('M-11 -9Q-5 -15 2 -13','#ffffe1',2.6);
  if(!small)line('M8 -11l5 3M-6 2l9-2','#f1ffd7',1.7);
  ctx.restore();
  piece('M-23 -3a23 21 -.2 1 1 46 3 23 21 -.2 1 1 -46-3Z M-17.6 -2a17.7 16.1 -.2 1 1 35.4 2 17.7 16.1 -.2 1 1 -35.4-2Z',
   'gold',-23,22,()=>{
    line('M-19 -11Q-10 -23 6 -20','#fff2bc',2.3);
   },true);
  ctx.restore();
 }

 function glyph(index,draw){
  ctx.save();
  ctx.translate(theme.x[index],10+theme.y[index]);
  ctx.translate(72,68);
  ctx.rotate(theme.lean[index]);
  ctx.translate(-72,-68);
  draw();
  ctx.restore();
 }

 // 狼首构成犭的第一撇，下面的爪钩和右侧獠牙对应狼人和爪牙。
 glyph(0,()=>{
  piece('M14 35q30 5 40 36 11 34-4 52-11 15-28 7l-4-14q16 8 23-4 10-22-5-45-10-12-25-19Z',
   theme.wolf,35,134,()=>{
    line('M17 39q30 10 36 48 5 25-8 35','#f6ebba',2);
   });
  piece('M5 87q26-16 38-40l6 13q-5 15-17 25l-12 17-1-8-12 10 2-10-8 6Z',
   theme.claw,47,105,()=>{
    line('M11 89q17-10 28-27M16 93l9-10','#ffe8ae',1.75);
   });
  const head='M14 46l5-12 9-8 1-16 10 11 10-9 1 14 11 5-2 7-9 3-7-2q-8 11-23 12Z';
  piece(head,theme.claw,10,51,()=>{
   fill('M21 42l13-9 13-6-8 10-8 7-12 4Z','#e9d8ac');
   fill('M30 14l7 9-7 6ZM44 17l5-3v11Z','#405b58');
   fill('M43 27l8 2-6 4-4-2Z','#172c2b');
   fill('M46 29l3 1-3 2Z','#fbc06f');
   fill('M55 32l6-1-2 6-6 0Z','#314340');
   line('M38 37l9-2 9 2','#634835',1.45);
  });
  fill('M49 38l6 1-4 7Z','#fff5d1');
  jewel(95,18,small?8:7);
  piece('M62 34l62-3 9 9-2 44-10 8-58 2-5-8Z M73 47l44-1 2 10-46 2Z M72 67l48-2-1 12-47 3Z',
   theme.spine,31,94,()=>{
    line('M66 40l55-3 7 6M67 85l54-4','#e3cb82',2);
    if(!small)line('M64 45v39M125 49v29','#6c5539',1.6);
   },true);
  piece('M62 40l13 1-2 75 30-14 5 10-39 20-12-5Z',theme.wolf,40,132);
  piece('M91 83q17 19 53 36l-9 14q-30-11-54-41Z',theme.page,83,133,()=>{
   line('M94 92q16 17 44 29','#ffedb3',2);
  });
  piece('M116 93q18-8 25-25l7 6q-3 11-13 23l-12 5Z','wine',68,102);
  piece('M122 94q13-8 19-22 2 17-10 25l-9 3Z','vellum',72,100,()=>{
   line('M127 94q9-8 13-15','#fff8dd',1.4);
  });
 });

 // 人的撇是羽毛笔，捺是落下的卷页，两笔的交叉像正在写词。
 glyph(1,()=>{
  const curl=stage==='waiting'
   ?'M74 54q23 48 70 65l-13 14q-26-8-43-29L63 65Z'
   :'M74 57q25 41 70 64l-13 14q-19-5-29-17Q78 95 62 67Z';
  piece(curl,theme.page,54,135,()=>{
   line('M80 64q26 40 56 57','#fff0c0',2.4);
   line('M126 119l-5 7 11 6','#916747',1.75);
  });
  const feather=stage==='waiting'
   ?'M84 10q4 36-26 66l-8 3-3 9-15 9-13 25-9-5 21-33 5-21q10-34 48-53Z'
   :'M87 9q1 29-18 51l-12 7-5 12-11 6-21 39-11-7 24-44 3-18Q48 24 87 9Z';
  piece(feather,theme.feather,9,125,()=>{
   line('M78 19Q44 52 30 88l-12 24','#f8ecc5',small?3.2:2.2);
   if(!small){
    line('M51 42l0 16 18-7M43 52l0 17 17-6M35 65l2 13 12-4','#6f7457',1.45);
    line('M76 25l-12 19 7-2','#fff4ca',1.35);
   }
  });
  piece('M19 105l12 6-12 18-12 4 1-13Z',theme.metal,104,133);
  if(!small)line('M18 111l-7 18','#68503c',1.55);
 });

 // 真像摊开的调查笔记，最后一笔是查验纸页的放大镜。
 glyph(2,()=>{
  piece('M68 9l13-3 5 6-5 34-14 4-4-10Z',theme.metal,6,50);
  longPage(32,25,82,-2,theme.spine);
  const cover='M35 47q40-10 69-6l12 6 1 52-11 8-73 3-9-8V58Z M40 57q31-6 59-4l3 5v35l-60 6-6-5V64Z';
  piece(cover,theme.spine,41,110,()=>{
   line('M33 51q38-10 71-6l9 4M32 101l73-5','#f5d9a1',2);
  },true);
  for(const [index,y] of [55,69,85].entries()){
   longPage([38,42,39][index],y,[65,60,63][index],[2,-2,1][index],theme.page);
  }
  if(theme.book==='open'||theme.book==='lined'){
   line('M68 53q-2 19 1 46','#99734b',1.8);
   line('M46 60q12-5 21 0 15-7 27-6M45 73q10-4 17-2m10-1 14-5','#fff0ca',1.4);
  }
  if(theme.book==='strap'){
   piece('M77 49l7-1-1 47-8 2Z','bronze',48,97);
   piece('M68 67l12-6 8 5-2 10-12 4-7-6Z','wine',61,80);
  }
  if(theme.book==='mark')jewel(70,75,5.8);
  longPage(11,105,117,-3,theme.metal);
  piece('M45 115l17 1-18 16-22 6-9-8Z',theme.page,115,138);
  lens(103,101);
 });

 // 言的点是一滴墨，三横是先知的书，最后一口是一方开口墨匣。
 glyph(3,()=>{
  const ink=stage==='entry'?'wine':stage==='waiting'?'moss':'steel';
  piece('M82 7q0 8 10 14 9 9-2 15-13 6-23-5-5-7 3-13l9-7Z',ink,7,38,()=>{
   fill('M83 14q0 6 6 9 5 7-4 10-7 2-10-2 9-3 6-9Z','#ead5a2');
   if(!small)line('M70 27q4 5 8 6','#eff7ce',1.6);
  });
  boundBook(13,45,124,stage==='table'?-.012:-.051,theme.spine);
  boundBook(31,65,88,stage==='waiting'?-.035:.022,theme.metal);
  boundBook(26,84,91,stage==='loading'?.041:-.016,stage==='entry'?'leather':'moss');
  const inkBox='M37 104l78-3 12 8-3 22-9 10-78 2-12-8 2-21Z M42 115l64-3 7 4-2 12-65 2-6-6Z';
  piece(inkBox,stage==='entry'?'leather':'bronze',101,143,()=>{
   line('M35 110l80-4 6 4M36 137l78-3','#ebd6a1',2);
   if(!small)fill('M30 115l9-4 0 22-7 5Z','#d4ac78');
  },true);
  fill('M42 129q20-5 31-4 18 2 39-2l-2 6-64 2Z','#396862');
  line('M48 128q14-5 28-3 16 2 31-2','#b1cbc0',small?1.5:1.2);
 });
}
