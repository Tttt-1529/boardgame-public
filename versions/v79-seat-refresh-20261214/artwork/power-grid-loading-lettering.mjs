export const size = [862, 237];

const materials = {
  steel: ['#e1f0f3','#adc7cf','#4b7281','#243943'],
  enamel: ['#c5f4ed','#70bac4','#296478','#183847'],
  copper: ['#fff2bd','#e9af6e','#9d5536','#53392f'],
  cream: ['#fff3d3','#e8d2a7','#a2825c','#4c5149'],
  bronze: ['#f7df9a','#d49e56','#86502e','#45392d'],
  jade: ['#e2f9dd','#9bd5b9','#397e72','#21514b'],
  lightning: ['#fff7d2','#ffd474','#e49b49','#784824'],
};
const traceColor = '#fff0b5';

export function paintPowerGrid(canvas,fuels) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / size[0];
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,...size);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  function fill(path,color) {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }
  function line(path,color,width=1.3) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke(new Path2D(path));
  }
  function shape(d,material,top,bottom,detail,rule='nonzero') {
    const [high,mid,low,edge]=materials[material];
    const contour=new Path2D(d);
    ctx.save();
    ctx.shadowBlur=scale*4.2;
    ctx.shadowColor='#091322c4';
    ctx.translate(1.5,5);
    ctx.strokeStyle='#0f2634';
    ctx.lineWidth=3;
    ctx.stroke(contour);
    ctx.fillStyle=edge;
    ctx.fill(contour,rule);
    ctx.restore();
    ctx.save();
    ctx.translate(.6,2.4);
    ctx.fillStyle=low;
    ctx.fill(contour,rule);
    ctx.restore();
    const ramp=ctx.createLinearGradient(0,top,0,bottom);
    ramp.addColorStop(0,high);
    ramp.addColorStop(.26,mid);
    ramp.addColorStop(.58,mid);
    ramp.addColorStop(1,low);
    ctx.fillStyle=ramp;
    ctx.fill(contour,rule);
    ctx.save();
    ctx.clip(contour,rule);
    if(detail)detail();
    ctx.strokeStyle=high+'cc';
    ctx.lineWidth=2.6;
    ctx.stroke(contour);
    ctx.restore();
    ctx.strokeStyle=edge;
    ctx.lineWidth=1.1;
    ctx.stroke(contour);
  }
  function beacon(x,y,r=3.2) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle='#394e54';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x,y,r*.61,0,Math.PI*2);
    ctx.fillStyle='#ffcc70';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x-.5,y-.5,r*.24,0,Math.PI*2);
    ctx.fillStyle='#fff4c7';
    ctx.fill();
  }
  function litCable(d,width=2.7) {
    line(d,'#394338',width+3);
    line(d,'#bd773f',width+1.4);
    line(d,traceColor,width);
  }
  function houseNode(x,y,scale,wall,roof) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    // 把房屋地台接入管线上已有的端子，窗户沿用送电线的颜色。
    fill('M-13 0 -8 -5 10 -5 16 -1 11 5 -9 5Z','#203b47');
    line('M-10 2H11L14 0','#d59b61',1.7);
    fill('M-9 -13 8 -13 8 0 -9 0Z',wall);
    fill('M8 -13 14 -18 14 -5 8 0Z','#385457');
    fill('M-13 -12 -2 -24 4 -27 16 -17 8 -11 -2 -20 -10 -11Z',roof);
    line('M-13 -12 -2 -24 4 -27 16 -17 8 -11 -2 -20 -10 -11Z','#27424b',1);
    line('M-2 -23 4 -26 14 -18','#ffe6b6',1.3);
    fill('M-6 -10H-1V-5H-6ZM2 -10H6V-5H2ZM10 -11l2 -2v5l-2 2Z','#ffd87b');
    line('M-3.5 -9v3M4 -9v3','#8b6540',.8);
    fill('M-1 -4H3V0H-1Z','#30444a');
    ctx.restore();
  }
  function place(x,y,lean,draw) {
    ctx.save();
    ctx.translate(x+96,y+92);
    ctx.rotate(lean);
    ctx.translate(-96,-92);
    draw();
    ctx.restore();
  }

  // 电只在左下进料口保留煤炭，露出闪电轮廓和柜体内部的留白。
  place(23,18,-.065,()=>{
    const housing='M16 31 25 22 172 22 182 31 179 129 169 138 20 139 10 127Z'
      +' M27 42 167 42 165 120 26 120Z';
    shape(housing,'enamel',22,139,()=>{
      fill('M18 29 170 25 176 34 16 40Z','#c0e5e0');
      fill('M13 122 178 122 170 136 20 139Z','#426f7c');
      line('M22 40V119M173 42V120','#3c6774',2);
    },'evenodd');
    shape('M16 68 178 65 179 84 14 86Z','copper',64,86,()=>{
      fill('M16 71 178 66 177 71 16 77Z','#ffe2a8');
      line('M18 80 177 77','#9d6242',1.2);
    });
    const bolt='M103 5 130 4 96 70 120 66 89 140 Q83 152 99 154 L170 152 Q181 151 179 137 L192 135 Q198 168 174 174 L95 176 Q66 175 70 153 L87 94 63 99Z';
    shape(bolt,'lightning',4,176,()=>{
      fill('M104 6 113 5 74 88 97 83 81 148 Q73 162 97 165 L174 161 175 170 95 172 Q71 171 74 153 L88 93 64 98Z','#ffe9a9');
      fill('M123 5 132 4 97 70 119 67 88 141 Q83 151 101 154 L168 152 165 160 99 163 Q80 162 82 147 L106 80 85 85Z','#d1974d');
      line('M111 13 75 89 101 83 81 148Q75 164 99 164H174','#fff7d5',2.5);
    });
    litCable('M30 34H81M126 33H168M122 75H170',2);
    for(const [x,y] of [[32,34],[169,33],[171,126],[157,75]])beacon(x,y);
    shape('M21 113 27 101 67 100 73 109 68 129 22 132 17 124Z','enamel',100,132,()=>{
      fill('M24 111 66 107 70 112 65 120 22 123Z','#203846');
      line('M25 128 65 126','#d4aa71',2);
    });
    ctx.drawImage(fuels.coal,22,85,48,43);
    houseNode(155,161,1.09,'#ecc695','#ae6049');
  });

  // 力的横折钩是输电管道，油桶固定在横折下方的检修支架上。
  place(227,21,.033,()=>{
    shape('M27 51 171 48 187 61 182 134 Q180 173 155 178 L130 179 121 160 148 157 Q160 154 162 136 L167 71 27 72 19 63Z','enamel',48,179,()=>{
      fill('M24 52H170L184 61 182 67H32Z','#a4d5d6');
      fill('M178 63 188 60 181 138 Q179 168 156 178 L131 179 127 170 151 169 Q174 161 175 135Z','#396c83');
    });
    litCable('M37 62 169 59Q177 57 175 69L171 130Q170 164 144 167L133 169',2.5);
    for(const [x,y] of [[30,62],[178,76],[175,117],[149,167]])beacon(x,y);
    const pylon='M102 10 124 16 Q115 112 36 181 L13 174 Q64 128 86 72 Q98 44 102 10Z'
      +' M108 30 118 31 109 62 104 54Z M102 59 107 73 96 96 87 91Z'
      +' M86 96 91 110 77 128 67 121Z M68 124 73 136 55 157 48 149Z'
      +' M46 149 52 161 32 175 25 173Z';
    shape(pylon,'steel',10,181,()=>{
      line('M108 18 Q97 115 24 173','#e8f3ef',3);
      line('M122 18 Q114 103 40 173','#345265',2.6);
      line('M95 59l18 8M86 91l20 9M70 119l22 9M52 141l20 12','#dfb274',2.3);
    },'evenodd');
    shape('M93 31 125 31 129 38 92 41Z','bronze',31,41);
    for(const [x,y] of [[103,36],[118,35],[93,72],[68,115],[44,151]])beacon(x,y,2.5);
    shape('M173 101 160 101 155 110 154 124 128 125 117 130 120 137 156 135 165 128 166 112 174 112Z','steel',101,137,()=>{
      litCable('M174 106H163L159 114 158 126 151 131H124',1.8);
    });
    ctx.drawImage(fuels.oil,118,81,42,50);
    beacon(174,106,3);
    houseNode(152,166,1.02,'#a7c4bd','#54858c');
  });

  // 公的两撇组成无燃料电厂，左边是光伏阵列，右边是风机。
  place(437,22,-.034,()=>{
    const solar='M65 22 94 26 99 33 66 77 40 98 17 85 33 71 58 30Z';
    shape(solar,'steel',22,98,()=>{
      fill('M64 28 91 31 65 70 39 92 25 84 42 67Z','#163f67');
      fill('M63 30 84 32 64 61 54 66 46 65Z','#467fa0');
      fill('M53 66 66 64 56 75 39 89 28 85Z','#2b6387');
      line('M75 29 57 56 42 76 33 88M86 31 68 59 54 77 44 84','#8fcbd0',1.8);
      line('M58 41 82 45M50 54 73 59M42 67 64 70M34 77 54 80','#8fcbd0',2);
      line('M65 31 90 33 67 68 39 91','#dbf8d4',2);
    });
    shape('M123 32 145 28 Q147 50 163 65 L188 82 178 97 Q151 87 137 71 126 55 123 32Z','jade',28,98,()=>{
      fill('M129 35 137 33 Q141 66 182 88L178 93Q144 79 129 35Z','#e5f5d2');
      line('M142 54 Q151 71 176 86','#388074',2.4);
    });
    shape('M133 35 Q116 30 109 13 Q108 7 112 10L143 26 Q157 12 177 16 Q181 17 176 22L148 36 Q149 49 142 60 Q138 68 135 58L132 37Z','cream',8,61,()=>{
      line('M113 14 138 32 172 20M140 33 139 56','#fff9df',2.8);
    });
    beacon(139,33,5.6);
    shape('M96 92 116 103 Q103 133 65 153 L160 147 173 159 166 172 54 177 39 164 43 150 Q82 126 96 92Z','enamel',92,176,()=>{
      fill('M47 152Q84 137 98 98L106 101Q94 133 55 158L52 172 43 163Z','#c1e0d7');
      fill('M55 166 166 161 166 172 53 178Z','#30586a');
    });
    shape('M136 121 153 110 Q178 130 189 168 L169 178 Q158 145 136 132Z','copper',110,179);
    litCable('M102 104 93 123 71 145 51 160 77 166 120 162 164 158',2.65);
    litCable('M148 122 165 141 177 167',2.5);
    for(const [x,y] of [[101,105],[88,129],[51,160],[84,165],[119,162],[164,158],[176,166]])beacon(x,y,3.25);
    // 街区左端的小支路作为垃圾收集点，桶盖和亮窗错开。
    shape('M46 150 67 147 78 154 73 162 44 164 39 158Z','jade',147,164,()=>{
      line('M44 158 73 155','#bddec2',1.8);
    });
    ctx.drawImage(fuels.garbage,42,117,34,39);
    houseNode(102,164,.92,'#d9be85','#a46c42');
    houseNode(134,160,1.02,'#edd2ac','#a85446');
  });

  // 司的中横是核燃料转运平台，右侧供电线路通向底部小屋。
  place(637,22,.04,()=>{
    shape('M23 22 173 18 191 33 186 139 Q184 174 168 180 L140 182 131 161 153 160 Q165 159 165 140 L168 44 22 45 15 33Z',
      'enamel',18,182,()=>{
        fill('M19 28 174 22 187 32 178 38 21 39Z','#d2efdf');
        fill('M180 35 190 34 184 145Q181 173 170 178L140 181 137 173 164 168Q175 157 176 142Z','#356c78');
      });
    litCable('M35 34 173 30 180 37 174 137 Q173 165 151 170',2.7);
    for(const [x,y] of [[32,34],[174,32],[178,57],[174,125],[150,169]])beacon(x,y);
    shape('M34 65 91 63 98 70 145 65 153 72 146 84 37 90 28 78Z','copper',63,90,()=>{
      fill('M33 69 90 67 96 73 144 69 147 74 39 83 32 77Z','#ffdfa5');
      line('M40 81 143 76','#9f663e',1.9);
    });
    shape('M94 72 142 69 149 74 145 82 95 86 90 80Z','steel',69,86,()=>{
      fill('M96 73 144 72 144 77 93 81Z','#324858');
      line('M96 83 141 80','#e5bc70',1.8);
    });
    ctx.drawImage(fuels.uranium,91,43,53,43);
    for(const x of [48,65,82])line('M'+x+' 72v8','#805338',2);
    beacon(147,76,3);
    const unit='M49 102 62 96 136 94 149 107 145 152 138 161 56 166 43 156 43 117Z'
      +' M62 119 130 115 130 141 62 146Z';
    shape(unit,'steel',94,165,()=>{
      fill('M48 112 62 100 136 98 145 106 60 113Z','#dcedec');
      fill('M43 150 143 146 138 161 55 166Z','#607d87');
      line('M51 122V152M141 111V151','#43616b',2.2);
    },'evenodd');
    // 口的下沿是泄洪道，外框保留中间的留白。
    shape('M63 146 131 141 137 148 129 157 62 163 55 156Z','jade',140,164,()=>{
      line('M61 151 Q67 147 74 150T91 149T109 148T129 146','#c5faff',2.4);
      line('M63 157 Q68 153 77 155T92 154T110 152T126 151','#69d3d8',1.6);
    });
    for(const [x,y] of [[58,151],[135,146]])beacon(x,y,2.7);
    houseNode(156,169,1.02,'#ecd1a0','#5b897c');
  });
}
