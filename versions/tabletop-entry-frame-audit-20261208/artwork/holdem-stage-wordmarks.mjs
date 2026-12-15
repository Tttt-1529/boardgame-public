
export const dimensions=[670,181];

const palettes={
 entry:{gold:'brass',felt:'emerald',red:'oxblood',back:'oxblood',paper:'ivory',angle:[-.022,.03,-.023,.017],lift:[0,1,-1,0]},
 waiting:{gold:'honey',felt:'jade',red:'ruby',back:'rust',paper:'parchment',angle:[.015,-.014,.02,-.018],lift:[1,-1,0,2]},
 table:{gold:'brass',felt:'jade',red:'oxblood',back:'oxblood',paper:'ivory',angle:[0,0,0,0],lift:[0,0,0,0]},
};

const materials={
 brass:['#fff2be','#e6be75','#a66b4f','#554048'],
 honey:['#fff4cc','#e9c78b','#aa7c60','#59434c'],
 emerald:['#bae1c1','#65a588','#3f7368','#28454d'],
 jade:['#d1eac8','#80b894','#4b7a69','#2d494c'],
 oxblood:['#edb28d','#b66066','#7e4056','#4a2d42'],
 ruby:['#f2c398','#ca7975','#924657','#573345'],
 rust:['#ecd7af','#b38573','#734e5c','#513749'],
 ivory:['#ffffe7','#eee2c2','#b6a3a0','#635360'],
 parchment:['#fff9e2','#eed7ab','#ba9c82','#62505b'],
 wood:['#e8b89a','#ad796d','#724956','#463545'],
};

export function paintHoldemWordmark(canvas,stage){
 const ctx=canvas.getContext('2d');
 const theme=palettes[stage],compact=stage==='table';
 const scale=canvas.width/dimensions[0];
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineCap='round';
 ctx.lineJoin='round';

 function fill(shape,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(shape));
 }
 function line(shape,color,width=1.35){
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
 function metal(shape,style,top,bottom,detail,ring=false){
  const path=new Path2D(shape),rule=ring?'evenodd':'nonzero';
  const [edge,ink,shade,outline]=materials[style];
  ctx.save();
  ctx.translate(1.4,compact?2.7:3.8);
  ctx.fillStyle=outline;
  ctx.strokeStyle=outline;
  ctx.lineWidth=compact?3.7:3;
  ctx.fill(path,rule);
  ctx.stroke(path);
  ctx.restore();

  const color=ctx.createLinearGradient(0,top,0,bottom);
  color.addColorStop(0,edge);
  color.addColorStop(.38,ink);
  color.addColorStop(.72,ink);
  color.addColorStop(1,shade);
  ctx.fillStyle=color;
  ctx.fill(path,rule);
  ctx.strokeStyle=outline;
  ctx.lineWidth=compact?1.55:1.05;
  ctx.stroke(path);
  ctx.save();
  ctx.clip(path,rule);
  detail?.();
  ctx.strokeStyle=edge+'b8';
  ctx.lineWidth=1.9;
  ctx.stroke(path);
  ctx.restore();
 }
 function glyph(index,draw){
  ctx.save();
  ctx.translate([13,178,343,508][index],10+theme.lift[index]);
  ctx.translate(78,76);
  ctx.rotate(theme.angle[index]);
  ctx.translate(-78,-76);
  draw();
  ctx.restore();
 }

 const pips={
  diamond:'M0-9L6 0 0 9-6 0Z',
  heart:'M0-4q-5-8-8-1-2 5 8 13 10-8 8-13-3-7-8 1Z',
  spade:'M0-9q-8 7-8 11 1 5 6 3l-2 4h8L2 5q5 2 6-3 0-4-8-11Z',
  club:'M0-4a4 4 0 1 1 2 6q4-4 7 0 3 6-6 4l1 3h-8l1-3q-9 2-6-4 3-4 7 0-1-4 2-6Z',
 };
 function suit(name,x,y,size,color){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  fill(pips[name],color);
  ctx.restore();
 }
 function rank(text,x,y,size,color){
  ctx.fillStyle=color;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='800 '+size+'px Georgia,serif';
  ctx.fillText(text,x,y);
 }

 function card(x,y,angle,size,face){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size,size);
  metal('M-14-21h28l4 4v34l-4 4h-28l-4-4v-34Z',face?theme.paper:theme.back,-21,21,()=>{
   line('M-14-18h28l1 2v32l-2 2h-26l-2-2v-32Z',face?'#bb9d79':'#ffd9a1',1.4);
   if(face){
    const [value,name]=face, ink=['heart','diamond'].includes(name)?'#ad5258':'#384d53';
    suit(name,1,3,1.02,ink);
    rank(value,-9,-12,10,ink);
   }else{
    fill('M0-14l11 14-11 14L-11 0Z','#713f55');
    line('M-9 7Q0-2 9 7M-9 4Q0-9 9 4M0-14l11 14-11 14L-11 0Z','#e8bd88',1.15);
    if(!compact)line('M0-8v16m-7-8h14','#c88f76',.9);
   }
  });
  ctx.restore();
 }
 function chip(x,y,rx,style,label=''){
  const [light,mid,shade,outline]=materials[style],ry=rx*.34;
  oval(x+1.4,y+ry*.95,rx+.3,ry*1.18,outline);
  oval(x,y+ry*.58,rx,ry*1.10,shade);
  oval(x,y,rx,ry,mid);
  oval(x-.3,y-.55,rx*.89,ry*.88,light);
  oval(x,y+.35,rx*.76,ry*.70,mid);
  const inlay=rx*.19;
  for(const side of [-1,1]){
   fill('M'+(x+side*rx*.97)+' '+(y+ry*.12)+'l'+(-side*inlay)+' '+(-ry*.22)+'v'+(ry*.69)+'l'+(side*inlay)+' '+(-ry*.2)+'Z',light);
  }
  if(label)rank(label,x,y+.15,rx*.53,outline);
 }
 function rail(shape,start,end,trim){
  metal(shape,'wood',start,end,()=>line(trim,'#f4c38f',2.15));
 }

 // 「德」的双人旁用两张底牌起笔，五张公共牌沿着右边的横框排开。
 glyph(0,()=>{
  rail('M39 58l12-1 5 9-9 72-8 17-12-3-1-14 9-14Z',57,155,'M44 68l-9 62-5 9');
  card(24,33,.86,compact?.76:.83);
  card(23,59,.92,compact?.75:.84);
  metal('M93 18l12-4 10 4-4 36-12 7-8-8Z',theme.gold,14,61,()=>{
   line('M101 20l-4 32','#fff2c9',1.8);
  });
  metal('M66 35l78-7 12 7-4 12-85 8-7-9Z',theme.gold,28,55,()=>{
   line('M68 39l79-8','#fff0c6',2.1);
   if(!compact)suit('club',134,37,.51,'#ae7463');
  });
  rail('M68 56l76-7 12 7-1 30-9 9-85 5-6-11 4-26Z',49,100,'M62 63l83-10 7 4m-91 38 85-6');
  fill('M67 63l77-8 7 5-2 23-84 9Z','#4a796d');
  const board=[['10','diamond'],['J','spade'],['Q','heart'],null,null];
  for(let i=0;i<5;i++)card(72+i*17,73-i*1.3,(i-2)*.035,.43,stage==='waiting'?null:board[i]);
  metal('M59 103l91-9 9 7-4 11-94 9-6-8Z',theme.gold,94,121,()=>{
   line('M63 105l85-8','#fff1bf',2);
  });
  metal('M75 121l17-1q7 21 23 21l21-3 6 9-8 11-17 4q-27-2-42-28Z',theme.felt,120,162,()=>{
   line('M84 126q10 29 48 21','#d3e9bc',2.15);
  });
  for(const [s,x,y,r] of [['club',63,139,.92],['heart',103,126,1.27],['diamond',129,128,.77],['spade',151,124,.87]]){
   suit(s,x+.8,y+2.45,r,'#4b3949');
   suit(s,x,y,r,s==='heart'||s==='diamond'?'#e39a88':'#baa37c');
  }
 });

 // 「州」由三叠不同高度的筹码组成，点画是落在绒面上的散筹码。
 glyph(1,()=>{
  metal('M27 49l15-10 13 6-3 59q-6 29-29 48l-15 2-6-11 12-8q16-14 17-39Z',theme.felt,39,154,()=>{
   line('M35 44q8 70-24 99','#d4e6b9',2.1);
  });
  metal('M75 34l15-4 10 7-5 81-8 24-12-2-5-13Z',theme.red,30,143,()=>{
   line('M81 44l-3 85','#f0c29e',2.1);
  });
  metal('M125 20l17-4 13 7-3 118-9 19-16 0-7-11Z',theme.gold,16,160,()=>{
   line('M134 25l-5 123','#fff1be',2.3);
  });
  for(const y of [114,105,96,87,78,69,60,51])chip(42,y,13.8,theme.felt);
  for(const y of [127,119,111,103,95,87,79,71,63,55,47,39])chip(84,y,13.8,theme.red);
  for(const y of [143,134,125,116,107,98,89,80,71,62,53,44,35,26])chip(138,y,15.5,theme.gold);
  ctx.save();
  ctx.translate(12,89);
  ctx.rotate(-.28);
  chip(0,0,11,theme.gold);
  ctx.restore();
  chip(63,83,9,theme.red);
  chip(111,77,9,theme.felt);
 });

 // 「扑」左手推出一小叠暗牌，右边的卜字由摊开的 A 与一枚独立的方片成形。
 glyph(2,()=>{
  rail('M30 22l11-4 10 6-5 106q-5 23-20 31l-12-2-6-11 12-7 7-16Z',18,161,'M38 27l-4 98q-1 19-14 27');
  metal('M5 67l67-8 10 6-6 11-66 11-7-10Z',theme.gold,59,87,()=>{
   line('M8 72l66-9','#fff2c5',2);
  });
  metal('M2 105q29-13 67-27l8 7-5 10-61 29-9-6Z',theme.red,78,124,()=>{
   line('M10 110l58-27','#ffd7ae',2);
  });
  card(18,65,-1.14,.85);
  card(34,59,-1.39,.89);
  metal('M90 32l12-7 14 8-5 105-8 22-15 0-8-11Z',theme.gold,25,160,()=>{
   line('M96 34l-8 115','#f7dbaa',2);
  });
  card(101,78,-.115,1.64,stage==='waiting'?['A','heart']:['A','spade']);
  const drop='M126 76l22 6 11 18-12 13-10-5-9-18Z';
  metal(drop,theme.red,76,114,()=>{
   fill('M129 78l19 5 9 13-13 1Z','#e79881');
   suit('diamond',145,96,.56,'#ffecb8');
   line('M127 78l19 6','#ffe0ae',1.75);
  });
  if(!compact&&stage==='entry'){
   line('M138 64l8-7m5 12 10-2','#f0cb8e',1.8);
  }
 });

 // 「克」把越过底池的桌沿做进十字，两个脚收在庄家标记与筹码上。
 glyph(3,()=>{
  rail('M66 15l13-4 11 7-6 46-9 9-12-6Z',11,73,'M75 16l-5 45');
  metal('M69 17l11-3 5 8-4 39-9 6-5-8Z',theme.gold,14,67,()=>{
   line('M76 22l-4 35','#fff0c2',1.9);
  });
  metal('M16 42l125-11 11 7-4 12-128 9-11-8Z',theme.gold,31,59,()=>{
   fill('M18 42l121-10 9 6-126 11Z','#f0d093');
   line('M22 45l116-10','#fff5d2',1.8);
  });
  const pot='M38 69q35-17 74-10l19 12-2 20q-8 15-54 19-39 3-55-15l0-12Z M43 77q37-12 67-9l11 6-1 11q-11 14-51 17-26 0-39-12 1-7 13-13Z';
  metal(pot,theme.felt,58,111,()=>{
   fill('M10 88q24 18 64 16 41-4 57-19l-5 11q-16 10-51 16-43 2-56-16Z','#628781');
   line('M30 80q31-16 75-17m-75 28q15 15 47 14','#d4e4bc',2.1);
  },true);
  const pile=stage==='waiting'?[['felt',55,84],['red',78,88],['gold',97,82]]:[['gold',51,84],['felt',82,88],['red',103,82]];
  for(const [key,x,y] of pile)for(const offset of [4,0,-4])chip(x,y+offset,9.2,theme[key]);
  rail('M53 99l14 0 8 9q-4 27-30 43l-22 7-12-10 10-8q26-11 32-41Z',99,158,'M62 107q-10 35-43 44');
  rail('M94 101l14-5 9 7-5 31 8 7 24-4 10 6-5 12-34 5q-24-1-26-22Z',96,160,'M102 105l-5 30q1 19 22 16l28-7');
  ctx.save();
  ctx.translate(124,144);
  ctx.rotate(-.16);
  chip(0,0,22,theme.gold,'D');
  ctx.restore();
 });
}
