export const size = [610,156];

const palettes = {
  panel: ['#f6e2b9','#c2a078','#775e54'],
  teal: ['#cfede0','#5d9692','#2a4f58'],
  brass: ['#fff2c3','#e8ad63','#a76a42'],
  glass: ['#b1e5eb','#48788f','#203e62'],
  ivory: ['#fff9df','#e8d7b1','#a69b86'],
};

function drawing(canvas,lowContrast){
  const ctx=canvas.getContext('2d');
  const factor=canvas.width/size[0];
  ctx.setTransform(factor,0,0,factor,0,0);
  ctx.clearRect(0,0,...size);
  ctx.lineJoin='round';
  ctx.lineCap='round';

  function fill(d,color){
    ctx.fillStyle=color;
    ctx.fill(new Path2D(d));
  }
  function line(d,color,width=1.6){
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke(new Path2D(d));
  }
  function part(d,palette,top,bottom,rule='nonzero'){
    const [light,mid,dark]=palettes[palette];
    const path=new Path2D(d);
    ctx.save();
    ctx.translate(1.1,lowContrast?2.2:3.6);
    ctx.fillStyle='#14252f';
    ctx.strokeStyle='#14252f';
    ctx.lineWidth=lowContrast?3.2:2.8;
    ctx.stroke(path);
    ctx.fill(path,rule);
    ctx.restore();
    const gradient=ctx.createLinearGradient(0,top,0,bottom);
    gradient.addColorStop(0,light);
    gradient.addColorStop(.38,mid);
    gradient.addColorStop(1,dark);
    ctx.fillStyle=gradient;
    ctx.fill(path,rule);
    ctx.strokeStyle=light;
    ctx.lineWidth=lowContrast?1.9:1.05;
    ctx.stroke(path);
  }
  function dial(x,y,r){
    ctx.fillStyle='#243d45';
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle='#ffdb8d';
    ctx.beginPath();
    ctx.arc(x,y,r*.65,0,Math.PI*2);
    ctx.fill();
  }
  function wire(d){
    line(d,'#273a44',5.8);
    line(d,'#cc945a',3.1);
    line(d,'#fff0b6',1.35);
  }
  function at(x,y,paint){
    ctx.save();
    ctx.translate(x,y);
    paint();
    ctx.restore();
  }
  function home(x,y,color){
    at(x,y,()=>{
      fill('M-12 1H11l5-5-22 1Z','#183c43');
      part('M-8 -11 1 -20 9 -13V1H-8ZM9 -13l5 -4V-3L9 1Z',color,-20,1);
      fill('M-12 -11 0 -22 5 -24 16 -16 9 -11 0 -18 -9 -10Z','#7d463f');
      line('M-11 -12 0 -22 5 -24 16 -16','#f8d7a2',1.3);
      fill('M-5 -10h5v5h-5ZM3 -10h4v5H3Z','#ffe1a0');
      fill('M-1 -3h4v4h-4Z','#324950');
    });
  }
  return {ctx,fill,line,part,dial,wire,at,home};
}

export function paintWaitingWordmark(canvas,fuels){
  const {ctx,fill,line,part,dial,wire,at,home}=drawing(canvas,false);
  // 矩形是进料站，闪电向右挑起，接通码头上的小屋。
  at(11,11,()=>{
    part('M20 25 28 20 119 22 126 28 123 99 115 106 21 103 16 97Z M31 37 111 38 109 89 31 87Z','panel',20,106,'evenodd');
    part('M19 55 124 55 122 70 17 68Z','brass',55,70);
    wire('M31 28H72M94 30 118 32M93 63 116 63');
    part('M70 10H97L70 55l21-1-18 45Q70 111 84 112L118 111Q127 110 127 98l12-1q4 26-20 28H83Q54 124 57 105l10-34-19 1Z','brass',10,125);
    line('M77 14 56 68 76 66 65 103Q61 119 83 120h32','#fff4c4',2.8);
    part('M20 92 49 90 55 96 51 105 21 107 17 101Z','teal',89,107);
    ctx.drawImage(fuels.coal,19,74,33,29);
    home(109,113,'ivory');
    for(const [x,y] of [[30,28],[114,33],[117,65],[125,112]])dial(x,y,2.5);
  });
  // 力的撇是钢塔桁架，油桶固定在横折钩转弯后的第一段。
  at(162,12,()=>{
    part('M12 41 116 39 129 47 129 94Q127 121 109 125l-26-1-5-14 26-1Q113 109 114 92l1-38-102 1-6-7Z','teal',39,125);
    wire('M17 48 116 47 122 53v38q-2 23-16 26H88');
    part('M76 10 96 14Q86 85 29 124l-20-3Q61 79 76 10Z M79 31l8 3-7 21-6-6Z M70 57l6 7-11 17-6-7Z M54 82l5 6-15 16-8-5Z','panel',10,124,'evenodd');
    line('M77 27l12 5M69 51l12 6M57 74l13 6M40 94l12 6','#b77947',1.9);
    part('M91 74H120v8H90l-3-4Z','panel',74,82);
    ctx.drawImage(fuels.oil,91,46,29,33);
    dial(122,78,2.8);
    home(105,114,'panel');
  });
  // 左撇用光伏阵列，右捺用风力叶片，城镇沿下方的送电线排开。
  at(309,11,()=>{
    part('M51 18 77 25 50 56 21 66l-10-9 22-17Z','glass',18,66);
    line('M47 25l22 6M39 35l22 5M32 44l19 5M24 51l17 5M57 24 24 59','#a4ded9',1.9);
    part('M92 29 104 25q9 20 28 30l-7 12q-25-10-33-38Z','ivory',25,67);
    part('M95 28 84 14q-2-9 3-5l14 12 17-7q7-1 3 4l-17 10-2 17q-4 7-5-1Z','teal',9,45);
    dial(101,26,3.6);
    part('M65 65 80 72 54 104l55-3-7-12 12-5 22 31-14 11-8-10-73 6-15-10 15-14Z','teal',65,126);
    wire('M72 74 60 95 36 112 52 114 108 110 123 114');
    part('M37 109 57 106l3 5-19 7-8-4Z','panel',106,118);
    ctx.drawImage(fuels.garbage,36,89,20,24);
    home(78,111,'ivory');
    home(103,110,'panel');
  });
  // 外框像变电站的门架，核燃料在中横左端，水电窗压在下方。
  at(461,11,()=>{
    part('M15 21 129 19l12 11-2 71q-1 23-17 25h-23l-8-14 23-1q10 0 11-11l1-64-111 3-7-9Z','teal',19,126);
    wire('M19 30 129 27 134 32 132 99q-1 18-17 19');
    part('M21 56 112 53l5 7-4 12-88 4-9-9Z','brass',53,76);
    part('M26 65 61 63l5 6-8 7-35 1-4-6Z','panel',63,77);
    ctx.drawImage(fuels.uranium,25,42,36,32);
    line('M64 64 105 61','#fff2ba',2);
    part('M33 85 41 79 108 78l8 8-2 23-7 8-66 4-10-7Z M47 91l54-3v15l-54 3Z','panel',78,120,'evenodd');
    fill('M47 104 Q57 99 67 102T91 101l10-2v7l-54 4Z','#70b9b0');
    line('M47 103Q58 99 71 102t28-3','#cdf6e7',1.7);
    home(116,115,'ivory');
    dial(132,78,2.7);
  });
}

export function paintTableWordmark(canvas){
  const {fill,line,part,dial,wire,at}=drawing(canvas,true);
  // 运行台空间较小，用加粗的导轨、钢塔和电站轮廓构成笔画。
  at(12,13,()=>{
    part('M21 29H120v67H21Z M34 42h73v40H34Z','teal',29,96,'evenodd');
    part('M22 54h99v13H22Z','ivory',54,67);
    part('M71 11h25L77 51l32-5-34 57q-5 10 8 10h35q7 0 7-11h13q3 25-19 26H80q-28 0-20-22l13-36-22 4Z','brass',11,128);
    line('M77 17 58 67l24-5-15 44q-5 16 16 16h34','#fff5d7',3.4);
    dial(36,35,4.4);
    dial(119,119,4.1);
  });
  at(162,13,()=>{
    part('M13 41H118l13 11-4 46q-2 25-20 28H83l-8-14h24q12-1 13-18l3-37H13l-7-8Z','teal',41,127);
    wire('M20 49H120l2 8-4 39q-2 22-19 23H90');
    part('M69 16 88 20Q82 82 26 124l-18-1Q60 77 69 16Z M73 40l8 3-9 18-5-7Z M62 64l6 7-17 21-7-5Z','ivory',16,124,'evenodd');
    line('M68 50l12 6M51 79l12 7','#966956',3);
    dial(122,63,4.6);
  });
  at(310,13,()=>{
    part('M52 21 70 27 45 59 23 68 12 57l19-14Z','glass',21,68);
    line('M42 31l17 7M35 41l17 6M27 50l16 4','#dbf4eb',3);
    part('M89 25 102 22Q111 44 135 54l-10 14Q99 59 89 25Z','ivory',22,68);
    dial(96,25,4.4);
    part('M63 65 80 74l-27 35 56-4-8-15 14-5 22 32-15 10-7-9-74 6-14-9Z','teal',65,127);
    wire('M71 75 52 103l-13 13 76-4');
    part('M79 108V95l10-9 11 9v13Z','ivory',87,108);
    fill('M86 97h7v7h-7Z','#a26949');
  });
  at(462,13,()=>{
    part('M15 21h110l14 12v66q0 24-17 27H95l-8-16h25q12 0 12-15V37H15l-8-8Z','teal',21,126);
    wire('M19 29h107l5 6v59q0 20-14 24');
    part('M23 54h91l6 7-6 9H23l-7-8Z','brass',54,70);
    part('M34 82H107l10 9v15l-9 10H35l-8-10V91Z M44 93h57v12H44Z','ivory',82,116,'evenodd');
    fill('M46 102q12-5 24 0t29-1v4H46Z','#81c9c8');
    dial(131,63,4.7);
  });
}
export function paintEntryWordmark(canvas,fuels){
  const {ctx,part,line,fill,wire,dial,at,home}=drawing(canvas,false);

  // 电做成开放的进料柜。煤斗接在左边，右下的铜线接入小屋。
  at(12,12,()=>{
    part('M21 24 116 25 126 35l-3 58-11 10-95-1-7-10 4-60Z M30 38l79 1-2 49-79-1Z','ivory',24,103,'evenodd');
    part('M16 57 122 55l2 12-109 3-6-6Z','glass',55,70);
    wire('M27 31 59 32M102 33 114 35M77 61H116');
    part('M23 55 54 54l5 6-4 11-31 2-6-7Z','teal',54,73);
    ctx.drawImage(fuels.coal,20,30,33,33);
    part('M76 8 98 11 75 52 104 49 76 99Q70 110 84 111h32q8 0 10-12l12-1q3 23-17 27H83Q53 125 60 103l13-35-21 2Z','brass',8,126);
    line('M83 14 61 64 81 61 68 102q-7 18 16 18h34','#fff4bf',2.7);
    dial(115,34,2.7);
    home(113,112,'panel');
  });

  // 横折管线用裸铜，钢塔用浅色珐琅凸显撇画。
  at(161,12,()=>{
    part('M16 37 117 37l13 10-3 60q-1 16-19 19H84l-6-13h22q10-2 11-13l3-50H17l-8-7Z','brass',37,126);
    wire('M21 43H117l6 7-2 55q-1 13-17 15H90');
    part('M78 15 94 19Q75 91 26 125l-16-5Q59 77 78 15Z M78 34l7 2-10 24-5-5Z M65 63l5 5-16 20-5-6Z M43 87l5 4-16 17-6-2Z','ivory',15,125,'evenodd');
    line('M71 51l10 4M58 73l10 5M42 94l11 4','#52777a',2);
    part('M112 81h13v11l-25 5-10-5 5-6 14 1Z','teal',81,97);
    ctx.drawImage(fuels.oil,88,59,28,32);
    home(105,113,'ivory');
  });

  // 环保电厂的两撇接入下方的街区，垃圾站在街道边。
  at(308,12,()=>{
    part('M43 24 69 18 76 27 47 55 22 66l-11-9 19-17Z','glass',18,67);
    line('M39 29l24-2M32 38l22-2M25 46l20-2M51 24 25 58','#bde2dd',1.8);
    part('M89 24 102 22q8 24 32 35l-7 11q-26-8-38-44Z','teal',22,68);
    part('M95 27 82 13l4-5 16 13 19-3 2 5-18 6-4 14-5 2-2-15Z','ivory',8,45);
    dial(100,27,3.7);
    part('M63 69 79 74l-23 28 51-3-7-11 14-7 23 35-14 11-12-13-78 7-9-10 10-14Z','ivory',69,127);
    wire('M71 77 62 89 38 110 67 113 107 108 119 112');
    part('M43 107 58 105l5 6-8 6-17-3Z','teal',105,117);
    ctx.drawImage(fuels.garbage,39,88,20,22);
    home(89,109,'panel');
    dial(113,111,3.4);
  });

  // 司是总控站，蓝色水闸与核燃料转运线各占一画。
  at(461,12,()=>{
    part('M14 20 126 20l13 11-2 69q0 26-20 27H95l-7-14h25q9-2 9-14l1-63H16l-9-8Z','glass',20,127);
    wire('M19 28h107l5 7v65q-1 17-17 19');
    part('M22 53 111 53l7 7-5 12-89 3-8-8Z','ivory',53,75);
    part('M77 63 113 61l6 7-10 8-31 2-7-8Z','teal',61,78);
    ctx.drawImage(fuels.uranium,78,44,36,30);
    part('M29 90 40 80l68-1 9 9-2 20-11 12-64 1-11-9Z M45 93l54-2 1 15-55 1Z','glass',79,121,'evenodd');
    fill('M45 104q11-6 22-2t32-1v6l-54 2Z','#7acacd');
    line('M47 103q11-5 21-2t29-2','#d2fcf3',2);
    home(115,116,'ivory');
    dial(130,77,2.8);
  });
}
