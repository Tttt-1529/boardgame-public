export const dimensions=[554,176];

const materials={
 stone:['#fff0cb','#c9ad83','#826d59','#3a3942'],
 frost:['#f3f2e4','#b8c4d2','#687d94','#29374c'],
 silver:['#fff8e8','#c7d8dd','#7192aa','#2b435d'],
 gold:['#fff6cb','#e7bd78','#a2663d','#553b34'],
 bronze:['#f7d49c','#c08754','#784839','#472d30'],
 oak:['#ecc18e','#b88354','#724834','#482c28'],
 royal:['#c4d8fa','#6a91c5','#3c527d','#23324d'],
 wine:['#f6c4a1','#bd6461','#7f3d50','#472736'],
 slate:['#e6dbc8','#a6a0b2','#615e7d','#302b49'],
 ivy:['#e5e6ab','#8c9d70','#516148','#26372f'],
 crystal:['#f4f4da','#a6c4b1','#5d8b80','#324b4a'],
 iron:['#c1ccd1','#717d88','#424a56','#292938'],
 leather:['#ad947d','#765a50','#463332','#291f24'],
 amethyst:['#f5d7ff','#ae81cd','#623d91','#37274f'],
};

const scenes={
 loading:{stone:'stone',metal:'gold',shield:'royal',banner:'wine',oak:'oak',spire:'slate',lean:[-.048,.026,-.023],lift:[0,-3,2],mode:'arch'},
 entry:{stone:'frost',metal:'bronze',shield:'royal',banner:'royal',oak:'bronze',spire:'frost',lean:[-.019,-.033,.02],lift:[2,1,-2],mode:'shield'},
 waiting:{stone:'stone',metal:'gold',shield:'wine',banner:'wine',oak:'oak',spire:'stone',lean:[-.028,.036,-.012],lift:[0,-2,1],mode:'banner'},
 table:{stone:'frost',metal:'gold',shield:'royal',banner:'wine',oak:'bronze',spire:'slate',lean:[-.014,.019,-.01],lift:[0,0,1],mode:'mark'},
};

export function paintAvalonWordmark(canvas,stage){
 const ctx=canvas.getContext('2d');
 const theme=scenes[stage],compact=stage==='table';
 const density=canvas.width/dimensions[0];
 ctx.setTransform(density,0,0,density,0,0);
 ctx.clearRect(0,0,...dimensions);
 ctx.lineJoin='round';
 ctx.lineCap='round';

 function fill(d,color){
  ctx.fillStyle=color;
  ctx.fill(new Path2D(d));
 }
 function line(d,color,width=1.4){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(d));
 }
 function cast(d,material,top,bottom,detail,ring=false){
  const [light,midtone,dark,edge]=materials[material];
  const contour=new Path2D(d),rule=ring?'evenodd':'nonzero';
  ctx.save();
  ctx.translate(1.5,compact?3.0:4.6);
  ctx.strokeStyle=edge;
  ctx.lineWidth=compact?3:2.6;
  ctx.stroke(contour);
  ctx.fillStyle=edge;
  ctx.fill(contour,rule);
  ctx.restore();
  const front=ctx.createLinearGradient(0,top,0,bottom);
  front.addColorStop(0,light);
  front.addColorStop(.28,midtone);
  front.addColorStop(.68,midtone);
  front.addColorStop(1,dark);
  ctx.fillStyle=front;
  ctx.fill(contour,rule);
  ctx.strokeStyle=edge;
  ctx.lineWidth=compact?1.45:1.1;
  ctx.stroke(contour);
  ctx.save();
  ctx.clip(contour,rule);
  if(detail)detail();
  ctx.strokeStyle=light+'c7';
  ctx.lineWidth=compact?2.3:1.7;
  ctx.stroke(contour);
  ctx.restore();
 }
 function spot(x,y,r,material){
  ctx.save();
  ctx.translate(x,y);
  cast('M0 '+(-r)+'L'+r+' 0 0 '+r+' '+(-r)+' 0Z',material,-r,r);
  ctx.restore();
 }
 function glyph(index,draw){
  ctx.save();
  ctx.translate(13+index*177,11+theme.lift[index]);
  ctx.translate(83,72);
  ctx.rotate(theme.lean[index]);
  ctx.translate(-83,-72);
  draw();
  ctx.restore();
 }
 function threshold(material,pennant){
  cast('M12 34l13-4 5 6-3 108-9 9-9-7Z',material,30,153,()=>{
   line('M15 37V134M13 139h12','#f8e1b1',1.6);
   if(!compact)line('M16 56l10 1M15 83h10M13 116h12','#7a6b5a',1.15);
  });
  cast('M10 29l38-3 10 9-13 20q18 13 14 28-6 15-25 9l-1-13q11 4 14-3 3-9-12-18l-3-6 12-13-34 2Z',pennant,26,94,()=>{
   line('M15 34l33-3 4 5-14 17m1 32q14 4 15-10','#ffdea3',1.9);
   if(!compact)line('M23 36h16M43 61q7 5 7 10','#523b45',1.35);
  });
 }
 function eyePatch(x,y){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.22);
  cast('M-15-2l31-1 2 5-34 2Z','leather',-3,5);
  cast('M-9-8l16-1 5 5-2 8-7 5-10-2-4-7Z','iron',-9,9,()=>{
   line('M-8-5 7-6 9-3M-7 4l8 3','#dabb8b',1.3);
   fill('M-2-4l7 1 1 4-8-1Z','#333641');
  });
  ctx.restore();
 }

 function seal(x,y,scale,material,bordered=true){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  if(bordered)cast('M-11-10 10-10 11 2q-2 8-11 12-9-4-11-12Z','gold',-10,14);
  cast('M-8-8 8-8 8 0q-1 9-8 12-7-3-8-12Z',material,-8,12);
  fill('M0-6 2-1 6 1 2 3 0 7-2 3-6 1-2-1Z','#fff0c1');
  ctx.restore();
 }

 // 阿的左边是城门石柱和拐折旌旗，右边横画是横放的誓剑。
 glyph(0,()=>{
  threshold(theme.stone,theme.banner);
  eyePatch(40,60);
  const hook=theme.mode==='arch'
   ?'M138 39 153 39 151 125Q150 148 130 151l-16-1-7-13 20-2q9 0 9-12Z'
   :'M134 40 150 40 149 126Q145 146 132 150l-21 0-6-13 18-2q11 0 12-13Z';
  cast(hook,theme.stone,39,151,()=>{
   line('M144 45l-1 80q-4 16-15 18l-13 1','#f6dfa5',2);
   if(!compact)line('M139 77h11m-12 28h11m-14 29 9 4','#785c4e',1.45);
  });
  cast('M67 34l18-10 62-3 21 10-19 11-66 1Z','silver',21,43,()=>{
   fill('M91 29l55-4 18 6-73 5Z','#f8efce');
   line('M96 33l63-1','#62788b',1.45);
  });
  cast('M61 30l23-2 0 12-23 3-7-6Z',theme.shield,28,43,()=>{
   line('M63 32l17 0M65 36l16-1M65 39l16-1','#e0b281',1.2);
  });
  cast('M84 20l9-1 0 29-9 1-2-7 2-8Z',theme.metal,19,49);
  spot(57,36,compact?6:7,'gold');
  // 派西维尔的盾沿用角色银甲和青绿披风的颜色，盾缘映出两道线索。
  const opening=compact
   ?'M67 65l42-3 11 9-1 30-12 12-39 3-9-9 2-32Z M78 76l25-2 6 6-1 17-6 6-25 2-5-6 2-17Z'
   :'M67 67l41-4 13 9-2 25q-5 13-24 22-21-8-27-21Z M80 77l24-2 6 4-2 16q-3 7-14 13-12-5-14-14Z';
  cast(opening,stage==='waiting'?'crystal':'royal',63,119,()=>{
   line('M70 72l37-4 8 8m-48 32 37-4','#e3e9ce',2.4);
   fill('M66 70l10 4-2 26-10 7ZM110 65l10 9-2 27-8 2Z','#b7d5ce');
   if(!compact)line('M69 76v20M114 78l-1 17','#f6dfae',1.4);
  },true);
  spot(92,68,compact?5.8:7.3,'crystal');
  if(!compact){
   spot(72,89,3.5,'royal');
   spot(114,87,3.5,'amethyst');
  }
 });

 // 瓦的首横就是圆桌桌沿。桌腿和围桌的旗帛折出剩余笔画。
 glyph(1,()=>{
  // 披肩托住爪牙的曲柄金杖，杖尾顺着瓦字的提画折起。
  cast('M64 40l18 3-19 65 26-9 5 12-42 23-14-6Z','ivy',40,134,()=>{
   line('M52 117 68 61m-10 39 7-17','#ad9d68',2);
   if(!compact)line('M64 70l8 2-3 7m-13 20 8 3-3 6','#d5c391',1.4);
  });
  const fold=theme.mode==='banner'
   ?'M57 62q30-5 64-3l9 8-9 49q-1 13 11 15l18-2q8-1 10-14l12 1q-1 22-15 27l-28 1q-26-2-25-22l10-48-60 4-7-8Z'
   :'M60 60l64-4 10 9-12 53q-1 12 11 12l17-2q8-1 9-13l12-1q1 24-14 29l-31 2q-25-3-22-25l10-48-60 4-6-7Z';
  cast(fold,theme.banner,57,145,()=>{
   line('M57 67l66-5-12 59q-2 16 17 17l22-2','#f5cc86',2.3);
   if(!compact){
    fill('M125 64l9 1-12 55q-1 11 10 11h17l-3 7-18 1q-19-4-16-17Z','#65384e');
    line('M70 73l35-3M129 141l20-2','#bc7a69',1.3);
   }
  });
  cast('M61 60q6-10 15-5 12 7 3 15-5 4-10 1l2-5q5 3 6-1 0-6-6-6-7 1-8 8l-13 53 28-13 5 6-36 20-7-7Z',
   'gold',46,133,()=>{
    line('M63 64 46 123l30-14','#ffdf98',2.1);
   });
  cast('M15 32q17-15 66-16 50-1 74 12l4 8-5 7Q132 57 81 57 31 57 12 42Z','bronze',16,57,()=>{
   line('M17 40q22 13 65 13 48-1 73-13','#f2cf89',2.8);
  });
  const tabletop=theme.mode==='shield'
   ?'M16 31Q34 18 79 16 133 16 155 27l1 6Q136 47 79 47 34 47 13 36Z'
   :'M14 32Q35 17 81 16 128 16 154 27l3 6Q138 47 82 48 38 49 13 37Z';
  cast(tabletop,theme.oak,16,48,()=>{
   line('M22 34q22-12 60-12 41 0 62 9-20 11-65 11-43 0-57-8Z','#f4dba5',1.8);
   if(!compact){
    line('M36 27l25 13m-5-17 12 16m40-16-16 17m39-14-23 12','#875f45',1.4);
    line('M23 38q29 10 61 8 44-1 72-13','#f1c686',1.45);
   }
  });
  spot(82,32,compact?6:7,'gold');
  // 莫德雷德的尖顶黑铁王冠取代瓦字中间的点。
  cast('M80 85l8 5 4-12 7 10 9-11 2 13 8-3-4 15-8 5-24-3Z','iron',77,107,()=>{
   fill('M81 88l9 6 3-12 7 11 8-13v14l7-4-2 7-29 4Z','#9eacb2');
   line('M83 101l29-1','#e1d3b1',1.55);
   if(!compact)line('M87 95l2 3m15-4v3','#4c4145',1.4);
  });
  spot(98,98,3.25,'wine');
 });

 function fortressEar(){
  cast('M8 26h8v8h7v-8h9v8h8v-8h9v11l-5 11q15 10 13 24-3 14-20 17l-6-9 4-7q9 2 11-6 1-7-10-15l-3-6 4-8-9 1-3 108-10 7-9-8Z',
   theme.spire,26,154,()=>{
    line('M13 39 11 142l7 6M15 43h12l-1 106','#ead4ab',1.8);
    if(!compact)line('M12 57l15 0M11 78h14m-14 52h14M39 49q13 10 13 20','#b49f85',1.55);
   });
  cast('M12 121V98q1-7 7-12 5 5 6 12v26Z','iron',86,124,()=>{
   line('M15 119V99q1-5 4-8 3 3 3 8v21','#e8d1a2',1.4);
   if(!compact)line('M17 99v21M21 99v21','#899499',1.0);
  });
  if(!compact)spot(46,64,3.3,'gold');
 }

 function votingStone(x,y,accepted){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(accepted?-.075:.075);
  const material=accepted?'ivy':'wine';
  cast('M-15-7l25-2 6 4-1 10-6 4-24 1-5-5 2-8Z',material,-9,10,()=>{
   line('M-14-4l25-2M-13 7l23-2','#eac89a',1.4);
   line(accepted?'M-5 0l4 4 8-8':'M-5-3l10 7M5-3l-10 7','#fff1c3',compact?2.2:2.4);
  });
  ctx.restore();
 }

 function merlinStaff(){
  cast('M96 91l9-3 4 9-4 44-13 3-3-7 3-34Z','bronze',88,144,()=>{
   line('M100 99l-5 38','#ffdd97',2.35);
   line('M94 126l11-4m-12 10 10-3','#6e4945',1.35);
  });
  cast('M96 96q-10-6-8-15 1-6 8-8l-3 8 4 6 5 0q7-4 6-13 7 4 6 12-3 9-14 11Z','gold',73,97);
  cast('M102 74l7 5 0 8-9 5-9-7 2-7Z','royal',74,92,()=>{
   fill('M102 75l-8 5 0 6 8-3 5-5Z','#bde9f7');
   fill('M103 84l6-1-1 4-7 4Z','#405397');
   if(!compact)line('M96 79l4-2','#fff3c8',1.5);
  });
 }

 // 隆的左耳旁是城堡门塔，右侧是骑士从出发到任务表决的画面。
 glyph(2,()=>{
  fortressEar();
  // 刺客的短刃收在第一撇，莫甘娜的紫焰沿折画盘上挑角。
  cast('M65 43q36-1 70-18l13 7-3 11q-9 21-40 42l-12-5 3-9q23-14 34-30-30 10-69 13Z','amethyst',25,85,()=>{
   line('M68 47q37-1 74-16-7 27-39 43','#efd0fb',2.35);
   if(!compact){
    line('M73 49q25-2 38-8 16-7 27-8M102 74q12-5 23-20','#d3a7ed',1.35);
    fill('M127 38l-9 8 15-3-4 8 8-7 4-10Z','#f9d9f9');
   }
  });
  cast('M139 25l5-11 3 9 9-3-3 9 7 4-9 4-2 9-5-8-9 0 4-7-5-6Z','amethyst',14,46);
  spot(146,30,4.8,'crystal');
  cast('M79 33l13 8-14 16-18 12-13 4 6-16Z','silver',33,73,()=>{
   fill('M77 38l5 5-13 15-17 11 9-14Z','#f6eee0');
   line('M84 42 52 69','#9d5661',1.9);
  });
  cast('M87 11l11 3 4 7-12 16-9-6 6-12Z','leather',11,38,()=>{
   if(!compact)line('M88 19l8 3m-10 1 8 3m-11 1 9 4','#d6957f',1.25);
  });
  cast('M76 27l20 10 1 6-6 1-19-12Z','wine',27,44);
  spot(95,15,4.3,'wine');
  cast('M72 52l12-4q16 16 62 28l12 2-5 12-12 0q-48-12-70-30Z',theme.metal,48,90,()=>{
   line('M79 56q29 20 73 26','#fff0bf',2);
  });
  // 隆的下半部是城堡中的任务桌。横画分别托住名单、表决牌、路线和五枚任务盾。
  cast('M61 81q37-3 69-9l13 4 2 7-6 7-76 5-8-6Z','gold',72,95,()=>{
   fill('M62 82l70-6 8 3-5 6-72 5-5-4Z','#eccfa2');
   if(!compact)line('M67 85l11-1m6 0 8-1m25-2 15-1','#996744',1.45);
  });
  cast('M58 103l72-8 10 5-2 10-72 7-11-5Z',theme.stone,95,117,()=>{
   line('M61 109l74-7','#f6e3ba',1.4);
  });
  votingStone(72,104,true);
  votingStone(129,102,false);
  cast('M62 119l70-5 9 5-3 10-76 4-6-6Z','royal',114,133,()=>{
   line('M62 126l17-4 14 3 20-6 20 2','#e7cc92',2.4);
   if(!compact){spot(79,122,2.3,'gold');spot(114,120,2.3,'gold');}
  });
  merlinStaff();
  cast('M49 137l97-6 12 8-4 12-105 4-9-8Z',theme.stone,131,155,()=>{
   fill('M48 141l99-5 6 5-5 7-98 4-6-5Z','#506984');
   line('M49 140l98-5 5 5M49 151l100-4','#ffe1a3',1.85);
  });
  for(const x of [59,79,99,119,139])seal(x,145-(x-59)*.049,compact?.45:.59,'bronze',false);
 });
}
