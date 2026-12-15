export const dimensions=[626,154];

const materials={
 gold:['#fff3c1','#e9b76d','#a16b43','#524136'],
 silver:['#fff5e0','#c9d8db','#657e90','#2c4351'],
 mint:['#d6ffee','#7fd4bd','#3d7e70','#244d4c'],
 emerald:['#bff8be','#38ab81','#146652','#173e37'],
 blue:['#c6e7ff','#6a9ed3','#335e99','#263956'],
 red:['#ffe0cb','#d98488','#914052','#59303e'],
 purple:['#e9d9ff','#ab94cd','#695294','#443450'],
};

const scenes={
 entry:{metal:'gold',left:['emerald','blue'],lower:['emerald','blue'],crown:'crown',box:'case',stone:'emerald',lean:[-.044,.029,-.026,.035],depth:3.9},
 waiting:{metal:'silver',left:['mint','purple'],lower:['blue','purple'],crown:'prongs',box:'velvet',stone:'blue',lean:[-.021,.012,.009,-.018],depth:3.2},
 table:{metal:'gold',left:['emerald','emerald'],lower:['emerald','blue'],crown:'band',box:'bar',stone:'emerald',lean:[0,0,0,0],depth:2.6},
};

export function paintStageWordmark(canvas,stage,gems){
 const theme=scenes[stage],compact=stage==='table';
 const ctx=canvas.getContext('2d'),scale=canvas.width/dimensions[0];
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineJoin='round';
 ctx.lineCap='round';

 function fill(d,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(d));
 }

 function trace(d,color,width=1.4){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(d));
 }

 function setting(d,material,y,height,{ring=false,detail}={}){
  const [light,mid,dark,edge]=materials[material];
  const shape=new Path2D(d),rule=ring?'evenodd':'nonzero';
  ctx.save();
  ctx.translate(.9,theme.depth);
  ctx.fillStyle=edge;
  ctx.strokeStyle='#1a2d32';
  ctx.lineWidth=compact?2.9:2.3;
  ctx.stroke(shape);
  ctx.fill(shape,rule);
  ctx.restore();
  const front=ctx.createLinearGradient(0,y,0,y+height);
  front.addColorStop(0,light);
  front.addColorStop(.35,mid);
  front.addColorStop(.77,mid);
  front.addColorStop(1,dark);
  ctx.fillStyle=front;
  ctx.fill(shape,rule);
  if(detail){
   ctx.save();
   ctx.clip(shape,rule);
   detail();
   ctx.restore();
  }
  ctx.strokeStyle=compact?edge:light;
  ctx.lineWidth=compact?1.35:.88;
  ctx.stroke(shape);
 }

 function inset(x,y,w,h,material){
  const d='M'+x+' '+(y+3)+'l5 -3h'+(w-10)+'l5 3-4 '+(h-3)+'h-'+(w-8)+'Z';
  setting(d,material,y,h,{detail:()=>{
   const [light,,dark]=materials[material];
   fill('M'+(x+2)+' '+(y+3)+'h'+(w-3)+'l-6 3h-'+(w-11)+'Z',light+'b9');
   trace('M'+(x+6)+' '+(y+h-1)+'h'+(w-12),dark,1.35);
  }});
 }

 function cut(x,y,r,material){
  const [light,,dark]=materials[material];
  const shape='M'+x+' '+(y-r)+'l'+r+' '+r+'-'+r+' '+r+'-'+r+' -'+r+'Z';
  setting(shape,material,y-r,2*r,{detail:()=>{
   fill('M'+x+' '+(y-r)+'v'+r+'h-'+r+'Z',light);
   fill('M'+x+' '+(y+r)+'v-'+r+'h'+r+'Z',dark);
  }});
 }

 function gem(name,x,y,w,h){
  const image=gems[name],fit=Math.min(w/image.width,h/image.height);
  const iw=image.width*fit,ih=image.height*fit;
  ctx.drawImage(image,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
 }

 function glyph(i,draw){
  ctx.save();
  ctx.translate(13+i*153,9);
  ctx.translate(72,67);
  ctx.rotate(theme.lean[i]);
  ctx.translate(-72,-67);
  draw();
  ctx.restore();
 }

 function king(material,alternate){
  setting('M21 26l11 2-1 90-13 3-3-5Z',theme.metal,26,95);
  if(compact){
   inset(4,31,42,10,material);
   inset(8,68,35,10,material);
   inset(1,109,49,12,material);
   return;
  }
  inset(4,31,42,9,theme.metal);
  inset(9,68,34,9,theme.metal);
  inset(1,111,47,10,theme.metal);
  if(alternate){
   inset(8,32,33,7,material);
   inset(6,111,34,7,material);
   cut(25,72,7,material);
  }else{
   inset(9,32,33,7,material);
   inset(10,69,29,6,material);
   inset(2,111,42,8,material);
  }
 }

 // 璀。山三峰做成冠尖／镶爪，王与隹的横画各是一道嵌石槽。
 glyph(0,()=>{
  king(theme.left[0],stage==='waiting');
  if(theme.crown==='crown'){
   setting('M56 20l17 14 14-6 10-21 13 16 5 10 19-11-5 24-67 1Z','emerald',7,40,{detail:()=>{
    fill('M56 20l17 14-2 12-9 1Z','#b7efb8');
    fill('M97 7l5 26-15-5Z','#cdf9cf');
    trace('M65 41l60-1','#c5f5c6',2);
   }});
  }else if(theme.crown==='prongs'){
   setting('M60 18l11 2 1 19H86V13L94 5l8 9v24h13V19l11-3 2 28-9 6-60-2Z','silver',5,45);
   cut(94,22,8,'blue');
   trace('M65 42h54','#9bdae2',2.2);
  }else{
   setting('M57 19h11v20h14V9h13v30h18V19h13v31H57Z','mint',9,41);
  }
  setting('M76 49l12 4-15 25 0 51-11 4-2-6 1-47-9 5-4-9Z',theme.metal,49,84);
  setting('M96 63l12-2-1 57-11 5Z',theme.metal,61,62);
  cut(99,53,compact?6:5,theme.lower[0]);
  for(const [y,w] of [[64,57],[82,52],[100,52],[119,64]])inset(78,y,w,compact?10:8,theme.lower[0]);
 });

 // 璨。开合的银钳组成粲的上部，米的四撇用发散的切割面。
 glyph(1,()=>{
  king(theme.left[1],stage==='waiting');
  setting('M74 14l11-2 1 15 18-1 1 9-22 3-7 11-10-6 5-9-14 1-1-9 15-2Z',theme.metal,12,37);
  setting('M78 41l21-5 6 6-13 23-15 7-8-7 15-11 5-9-14 3Z',theme.lower[1],35,37);
  setting('M96 54l-5 6-15-6 4-6Z',theme.metal,48,12);
  setting('M109 25l31-3 4 9-12 20 14 13-7 8-15-13-14 12-8-8 14-12-11-12 8-5 11 9 8-11-23 2Z',stage==='waiting'?'purple':theme.metal,22,50);
  setting('M96 69h12l-1 63H95Z',theme.metal,69,63);
  inset(57,88,90,compact?11:9,theme.metal);
  setting('M71 71l15 4 6 11-11 1-13-10Z',theme.lower[1],71,16);
  setting('M118 79l13-12 7 8-13 12-11-1Z',theme.lower[1],67,20);
  setting('M90 97l9 4-16 19-20 9-9-8 22-11Z',theme.lower[1],97,32);
  setting('M107 96l13 15 24 9-6 10-23-10-14-16Z',theme.lower[1],96,34);
  if(compact)cut(101,93,7,'mint');
  else gem(stage==='waiting'?'white':'blue',88,81,26,26);
 });

 // 宝。珠宝盒盖和横排金条构成宀与玉，红宝石嵌在玉点处。
 glyph(2,()=>{
  if(theme.box==='velvet'){
   setting('M10 33q55-18 112-7l17 9-5 23-14-1-3-15q-46-10-91 3l-3 13-13-1Z','gold',25,33,{detail:()=>{
    fill('M22 45q52-13 100-4l-3 9q-51-10-98 4Z','#734957');
   }});
   gem('red',62,6,24,23);
  }else{
   const roof=compact?'M13 29h118l9 10-5 21h-13V44H25v16H12l-4-7Z':'M16 27l109-3 14 11-5 24-15 1 1-15-94 5-3 13-12-3-5-12Z';
   setting(roof,theme.metal,compact?29:24,37);
   cut(73,17,compact?9:10,'red');
   if(!compact)trace('M22 33l105-4','#fff4d0',2);
  }
  setting('M64 55l14-1 2 70H64Z',theme.metal,54,70);
  inset(28,59,93,compact?11:10,'gold');
  inset(33,86,82,compact?10:8,stage==='waiting'?'mint':'gold');
  inset(20,117,110,compact?12:11,'gold');
  if(compact)cut(108,104,8,'red');
  else{
   setting('M100 98l10-7 12 5 4 10-10 9-12-4Z','gold',91,24);
   gem('red',101,92,23,22);
  }
 });

 // 石。上横是工匠的导尺，撇画是切石刀，口字由一整颗镂空宝石组成。
 glyph(3,()=>{
  setting('M49 42l18-2-13 29-35 38-12-8 33-38Z','silver',40,67,{detail:()=>{
   trace('M55 47 35 79 15 99','#fff2d6',2);
  }});
  setting('M12 26l121-5 8 9-5 14-121 3-9-8Z',theme.metal,21,26);
  if(!compact){
   for(const x of [34,55,76,97,118])trace('M'+x+' 36v5','#78604a',1.4);
  }
  const ring=stage==='waiting'
   ?'M58 63q33-6 65-2l15 10v48l-13 13-66 2-18-12V79Z M66 78l46-2 10 7v27l-9 8-47 1-9-8V87Z'
   :'M60 65l63-3 15 13-2 47-13 11-64 2-18-14 1-41Z M66 80l47-2 9 8-1 24-9 9-45 1-10-8V89Z';
  setting(ring,theme.stone,61,74,{ring:true,detail:()=>{
   const light=materials[theme.stone][0];
   fill('M61 65l62-4-10 17-47 2-13-4Z',light+'bd');
   fill('M42 81l12-4 5 15-4 23-13 8Z',light+'79');
   fill('M125 74l14-1-2 48-15-2 1-15Z',light+'64');
   trace('M56 77l7 6M116 78l8-8M53 120l9-7M119 114l9 12',light,1.4);
  }});
  if(stage==='entry')trace('M60 70l62-4 11 11-1 43-10 9-62 2-15-11 1-38Z','#f4d79a',1.85);
  if(stage==='waiting'){
   cut(133,69,6,'gold');
   cut(49,125,6,'gold');
  }
 });
}