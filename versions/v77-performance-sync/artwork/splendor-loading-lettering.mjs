export const dimensions = [874, 258];

const metals = {
  gold: ['#fff1bf', '#f8cf8c', '#b4743f', '#60422f'],
  warmGold: ['#fff3bd', '#ebba61', '#b57a38', '#634124'],
  silver: ['#fffbeb', '#c0d2e6', '#607e9a', '#344457'],
  jade: ['#d7fff0', '#6ad6af', '#267959', '#214b42'],
  emerald: ['#c3ffe8', '#35c491', '#105554', '#153d3c'],
  ruby: ['#ffe0ca', '#d66b73', '#813e58', '#452f42'],
  sapphire: ['#d8eaff', '#779fdf', '#31577d', '#263950'],
  amethyst: ['#f8e3ff', '#af94db', '#69539c', '#433c63'],
};
const cutCrown='M66 39 78 54 96 53 99 32 118 13 137 31 140 52 155 52 173 34 184 41 175 69 Q128 78 71 73Z';

export function paintSplendorTitle(canvas, gems) {
  const ctx=canvas.getContext('2d');
  const density=canvas.width/dimensions[0];
  ctx.setTransform(density,0,0,density,0,0);
  ctx.clearRect(0,0,...dimensions);
  ctx.lineJoin='round';
  ctx.lineCap='round';

  function fill(d, color, rule='nonzero') {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(d),rule);
  }

  function trace(d,color,width=1.3) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke(new Path2D(d));
  }

  function cast(d,material,y,height,facets=[],rule='nonzero') {
    const [light,mid,dark,edge]=metals[material];
    const path=new Path2D(d);
    ctx.save();
    ctx.translate(1,5);
    ctx.shadowColor='#061518b0';
    ctx.shadowBlur=5*density;
    ctx.strokeStyle='#111d23';
    ctx.lineWidth=3.6;
    ctx.stroke(path);
    ctx.fillStyle=edge;
    ctx.fill(path,rule);
    ctx.restore();
    ctx.save();
    ctx.translate(.3,2.3);
    ctx.fillStyle=dark;
    ctx.fill(path,rule);
    ctx.restore();
    const front=ctx.createLinearGradient(0,y,0,y+height);
    front.addColorStop(0,light);
    front.addColorStop(.29,mid);
    front.addColorStop(.72,mid);
    front.addColorStop(1,dark);
    ctx.fillStyle=front;
    ctx.fill(path,rule);
    ctx.save();
    ctx.clip(path,rule);
    for(const [face,color] of facets)fill(face,color);
    ctx.strokeStyle=light+'ac';
    ctx.lineWidth=2;
    ctx.stroke(path);
    ctx.restore();
    ctx.strokeStyle=edge;
    ctx.lineWidth=.95;
    ctx.stroke(path);
  }

  function gem(name,x,y,width,height=width) {
    const image=gems[name];
    const ratio=Math.min(width/image.width,height/image.height);
    const w=ratio*image.width,h=ratio*image.height;
    ctx.save();
    ctx.shadowColor='#1025279a';
    ctx.shadowBlur=2.5*density;
    ctx.shadowOffsetY=1.6*density;
    ctx.drawImage(image,x+(width-w)/2,y+(height-h)/2,w,h);
    ctx.restore();
  }

  function diamond(x,y,r,material) {
    const [light,mid,dark]=metals[material];
    const top=[x,y-r], right=[x+r,y], bottom=[x,y+r], left=[x-r,y];
    const xy=point=>point.join(' ');
    cast('M'+[top,right,bottom,left].map(xy).join('L')+'Z',material,y-r,2*r,[
      ['M'+[top,right,[x-1,y+1]].map(xy).join('L')+'Z',mid],
      ['M'+[right,bottom,[x-1,y+1]].map(xy).join('L')+'Z',dark],
      ['M'+[left,top,[x-1,y+1]].map(xy).join('L')+'Z',light],
    ]);
  }

  function makerScrew(x,y,material='gold') {
    const [light,mid,dark]=metals[material];
    ctx.beginPath();
    ctx.ellipse(x,y,2.6,2.3,0,0,2*Math.PI);
    ctx.fillStyle=light;
    ctx.fill();
    ctx.lineWidth=.85;
    ctx.strokeStyle=dark;
    ctx.stroke();
    trace('M'+(x-1.3)+' '+(y+.7)+' l2.6 -1.4',mid,1.1);
  }

  // These pieces make up the radicals and remain readable at the scale of the loading title.
  function gemSetting(x,y,w,slant,metal,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(slant);
    const surround='M1 5 7 0 H'+(w-7)+' L'+w+' 5 '+(w-5)+' 17 6 18 0 13Z';
    cast(surround,metal,0,18);
    const inlay='M8 4 H'+(w-7)+' L'+(w-6)+' 9 '+(w-10)+' 13 8 14 5 9Z';
    cast(inlay,color,4,10,[
      ['M5 8 17 2 24 5 16 15 6 15Z',metals[color][0]+'80'],
      ['M23 13 '+(w-5)+' 8 '+(w-7)+' 16 20 15Z',metals[color][2]+'8a'],
    ]);
    trace('M8 13 H'+(w-12),metals[color][0]+'ab',1);
    ctx.restore();
  }

  function goldIngot(x,y,w,angle) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    const front='M8 0 H'+(w-9)+' L'+w+' 7 '+(w-3)+' 19 '+(w-8)+' 23 3 22 0 16 2 6Z';
    cast(front,'warmGold',0,23,[
      ['M9 1 H'+(w-10)+' L'+(w-15)+' 8 12 9 6 7Z','#fff3bf'],
      ['M12 9 '+(w-15)+' 8 '+(w-6)+' 19 5 20Z','#edb368'],
      ['M'+(w-10)+' 1 '+w+' 7 '+(w-2)+' 19 '+(w-15)+' 9Z','#ba7d3b'],
      ['M6 20 '+(w-4)+' 18 '+(w-5)+' 24 6 24Z','#92502e'],
    ]);
    trace('M14 11 H'+(w-17),'#ffdf8a',1.1);
    ctx.restore();
  }

  function arrange(x,y,angle,draw) {
    ctx.save();
    ctx.translate(x,y);
    ctx.translate(95,99);
    ctx.rotate(angle);
    ctx.translate(-95,-99);
    draw();
    ctx.restore();
  }

  // 璀. The gold settings form 王. The display crown and four stone shelves form 崔.
  arrange(43,24,-.072,()=>{
    cast('M20 31 35 28 40 39 37 147 25 158 17 147 20 56Z','gold',28,130,[
      ['M19 35 28 35 29 150 19 150Z','#ffe1a3'],
    ]);
    gemSetting(1,38,58,-.043,'gold','jade');
    gemSetting(6,84,48,-.08,'gold','jade');
    gemSetting(0,142,61,-.17,'gold','emerald');
    gem('green',22,73,20,22);
    cast(cutCrown,'emerald',13,62,[
      ['M67 39 78 54 78 69 70 72Z','#b9f4ce'],
      ['M99 31 118 13 122 40 100 56Z','#b0f6d7'],
      ['M122 40 137 31 140 52 163 63 137 70Z','#1b8063'],
      ['M155 52 173 34 171 57 165 64Z','#94eed5'],
      ['M72 65 175 59 177 71 70 78Z','#41675c'],
    ]);
    trace('M74 65 Q128 69 171 61','#d5edbe',1.7);
    gem('green',103,25,33,27);
    cast('M83 65 96 70 Q84 100 59 124 L49 114 Q69 88 83 65Z','gold',65,59);
    cast('M70 105 85 92 83 187 70 192 65 183Z','gold',96,96,[
      ['M70 110 75 103 74 180 69 183Z','#ffe7a8'],
    ]);
    diamond(130,77,8,'jade');
    cast('M119 86 138 81 136 175 119 182 116 169Z','gold',84,98);
    gemSetting(99,88,85,-.038,'gold','emerald');
    gemSetting(101,111,72,-.038,'gold','jade');
    gemSetting(100,133,74,-.042,'gold','jade');
    gemSetting(97,160,92,-.04,'gold','emerald');
    makerScrew(130,169);
  });

  // 璨. Sapphire inlays make the left radical. The right is the cutting jig above an open gem.
  arrange(240,28,.05,()=>{
    cast('M24 25 37 30 36 147 22 156 18 142 22 64Z','silver',25,131);
    gemSetting(2,37,58,-.033,'silver','sapphire');
    gemSetting(7,80,48,-.045,'silver','amethyst');
    gemSetting(0,143,60,-.112,'silver','sapphire');
    gem('blue',20,65,25,27);
    cast('M99 18 112 14 115 38 140 32 142 44 113 51 105 69 91 66 96 47 74 50 70 40 97 34Z',
      'silver',14,55,[['M97 33 110 34 140 33 140 39 111 44 76 48 74 43Z','#e7ebf8']]);
    cast('M102 47 126 44 136 52 Q128 78 103 96 L88 87 Q107 72 116 57L99 59 84 73 77 64Z',
      'sapphire',44,52,[['M99 63 115 52 127 48 117 64 95 85Z','#afc9ed']]);
    cast('M104 62 118 70 111 79 97 73Z','silver',62,17);
    cast('M145 27 Q161 31 182 26 L190 34 Q186 68 155 91 L139 89 Q166 59 170 42 143 42Z',
      'amethyst',26,65,[['M148 32 180 31 180 37 149 39Z','#f0d1f1']]);
    cast('M144 53 Q162 69 192 82 L184 95 Q153 81 136 64Z','silver',53,42);
    cast('M131 100 153 99 149 192 132 192 127 178Z','silver',98,94);
    cast('M83 114 Q127 109 193 109 L195 121 Q146 131 79 128Z','silver',108,20,[
      ['M89 117 Q138 113 188 113 L188 116 Q141 121 85 122Z','#d9e8f4'],
    ]);
    gem('white',101,87,23,25);
    gem('blue',156,85,23,24);
    cast('M123 123 144 122 Q123 163 89 181 L73 171 Q112 146 123 123Z','sapphire',122,60,[
      ['M126 130 Q112 155 83 172 L87 175 Q115 162 132 137Z','#aad4f0'],
    ]);
    cast('M143 126 Q161 152 196 172 L182 184 Q157 169 136 140Z','amethyst',126,58,[
      ['M145 133 Q165 158 186 173 L179 175 Q161 162 142 140Z','#e0cbf5'],
    ]);
    diamond(139,120,11,'sapphire');
  });

  // 宝. The roof is a velvet display case. Its 玉 is three real ingot silhouettes and a loose ruby.
  arrange(452,26,-.041,()=>{
    cast('M93 14 106 6 121 16 123 32 111 39 91 26Z','gold',5,34);
    gem('red',92,5,31,32);
    cast('M22 37 43 31 Q94 39 153 28 L173 41 166 72 148 76 147 51 Q101 61 43 54 L39 73 20 71 13 61Z',
      'gold',28,48,[
        ['M23 42 Q112 49 158 35 L168 41 Q114 57 22 49Z','#fff0b6'],
        ['M42 53 Q99 58 145 48 L144 66 Q92 69 46 63Z','#6e4551'],
        ['M21 58 30 55 28 70 20 68Z','#d18754'],
      ]);
    trace('M43 50 Q99 57 148 45','#9b6648',2.4);
    for(const [x,y] of [[28,59],[155,56]])makerScrew(x,y);
    cast('M91 79 113 77 117 164 108 179 90 174 88 137Z','warmGold',75,103,[
      ['M94 80 100 80 101 171 95 170Z','#ffe6a6'],
    ]);
    goldIngot(37,68,133,-.024);
    goldIngot(48,108,106,-.04);
    goldIngot(26,158,156,-.08);
    cast('M137 131 151 119 168 125 174 143 157 152 139 144Z','gold',117,35);
    gem('red',140,118,34,34);
  });

  // 石. The stone itself is the open 口. Its head and falling stroke are a cutting straightedge and chisel.
  arrange(652,27,.025,()=>{
    cast('M75 49 102 50 Q80 105 21 156 L9 143 Q60 95 71 65Z','silver',49,107,[
      ['M80 52 90 53 Q74 107 23 149 L15 146 Q66 100 80 52Z','#f3e4c9'],
      ['M20 137 39 123 46 129 21 155 10 145Z','#617a88'],
    ]);
    cast('M24 30 42 24 173 19 190 29 181 47 27 57 14 44Z','gold',19,38,[
      ['M25 32 174 21 185 29 31 42Z','#ffefbc'],
      ['M25 47 183 35 183 46 28 54Z','#bc8151'],
      ['M42 31 71 28 65 36 35 39Z','#fff4d0'],
    ]);
    for(let x=71;x<164;x+=13)trace('M'+x+' '+(40-(x-71)*.053)+' v5','#735b4e',1.1);
    makerScrew(31,43);
    const ringPath='M76 89 165 83 185 102 184 157 162 178 76 184 55 166 55 112Z M89 111 155 107 161 116 161 148 151 155 93 159 81 150 81 121Z';
    cast(ringPath,'emerald',82,103,[
      ['M76 89 166 83 158 101 89 111 72 109Z','#b7edce'],
      ['M166 83 185 102 174 121 158 101Z','#77d8ad'],
      ['M185 104 184 157 169 150 174 122Z','#278c78'],
      ['M184 158 162 178 151 173 169 149Z','#78c79a'],
      ['M162 178 76 184 87 167 150 160Z','#17604f'],
      ['M76 184 55 166 68 149 87 165Z','#68ba91'],
      ['M55 165 55 112 72 109 69 148Z','#27795f'],
      ['M55 112 76 89 89 110 67 121Z','#9de7c1'],
      ['M72 109 89 111 81 126 81 149 68 149Z','#51bf95'],
      ['M162 116 174 121 169 149 151 156 161 144Z','#a2ebbb'],
    ],'evenodd');
    trace('M76 95 166 89 178 105 177 153 160 170 79 177 62 162 62 114Z','#eed19e',2.25);
    trace('M89 111 155 107 161 116 161 148 151 155 93 159 81 150 81 121Z','#f5e2b2',2.2);
    // Guider facets remain thin enough that the central counter stays open at phone size.
    trace('M72 109 89 111M158 101 154 107M68 149 81 150M151 155 163 169','#e2f6d4be',1.4);
  });
}
