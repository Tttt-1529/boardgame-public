const landmarks: Record<string, Record<string, [name:string, silhouette:string]>> = {
 germany:{
  CU:['库克斯港海标','M2 18q4-2 8 0t8 0 8 0m-23 3q4-2 8 0t8 0 8 0M9 16 21 4m-1 12L10 4m2 0h6m-3-4v16M12 6h6'],
  WH:['威廉皇帝桥','M1 17h30M4 15h24M6 17V4m20 13V4M7 5l5 7h8l5-7M4 4h5m14 0h5M9 21q4-3 8 0t8 0'],
  KA:['卡塞尔大力神纪念碑','M2 20h28M6 18v-5h20v5m-17-5V9h14v4M12 9l4-6 4 6m-4-7V0m-9 16h2m4 0h2m4 0h2m4 0h2'],
  KN:['康斯坦茨会议大楼','M2 20h28M5 19V10h22v9M3 10l6-6h15l5 6H3m5 2h16m-13 1v4m5-4v4m5-4v4M10 7h12'],
  PA:['帕绍圣斯德望主教座堂','M2 20h28M4 19V9l4-4 4 4v10m8 0V9l4-4 4 4v10M8 5V1m16 4V1M12 11l4-5 4 5m-7 8v-3q3-4 6 0v3'],
  SC:['什未林城堡','M1 20h30M3 19v-7l4-5 4 5v7m10 0v-8l4-5 4 5v8M11 19V8l5-6 5 6v11m-8-8h6m-3 1v5m0-15V0'],
  TO:['乌克拉嫩兰露天博物馆','M2 20h28M3 18v-6l6-5 6 5v6m4 0V9h9v9M17 9l6-6 7 6M5 14h8m-7 0v4m17-5v5m-8-6h4'],
  FO:['奥得塔','M2 20h28M9 19V6h14v13M11 6V2h10v4m-5-4V0M12 8h8m-8 3h8m-8 3h8m-8 3h8'],
  BE:['勃兰登堡门','M2 20h28M4 18h24V7H4zM3 6h26M11 6V3h10v3M8 8v10m5-10v10m6-10v10m5-10v10'],
  HA:['易北爱乐音乐厅','M2 20h28M4 18V8q4 1 8-5 4 6 8 4t8-3v14zM4 13h24m-20 0v5m6-5v5m6-5v5m5-5v5'],
  KO:['科隆大教堂','M2 20h28M4 19v-8l4-9 4 9v8m8 0v-8l4-9 4 9v8M12 11l4-5 4 5m-6 8v-4l2-3 2 3v4M8 12v4m16-4v4'],
  MN:['安联球场','M2 15C2 7 30 7 30 15l-2 4H4zM4 16h24m-20-5 3 5 3-6 4 6 4-6 3 6'],
  DR:['德累斯顿圣母教堂','M2 20h28M4 19v-7h5m14 0h5v7M9 19V9q0-4 7-6 7 2 7 6v10M16 0v3m-4 9h8m-7 7v-3h6v3'],
  FR:['美因河畔天际线','M2 20h28M4 19V9h5v10m4 0V3h6v16m6 0V7h4v12M15 8h2m-2 4h2m-2 4h2']
 },
 china:{
  XJ:['新疆国际大巴扎','M2 20h28M5 19V9l3-4 3 4v10m10 0V7l3-5 3 5v12M11 12q5-6 10 0m-8 7v-4q3-3 6 0v4M24 2V0'],
  KL:['乌尔禾世界魔鬼城','M1 20h30M3 18l2-3 2-7 5-3 3 2-3 5 2 3m1 3 2-2 2-8 4-4 2 2 1 6 4 6M6 13h6m7-1h7'],
  HM:['哈密瓜','M4 16c4-9 13-13 22-10 4 2 2 7-2 11-6 5-19 4-20-1Zm5 1c2-4 8-8 15-9m-10 10 4-4 4-1M24 6q4-6 7-3'],
  JQ:['酒泉鼓楼','M2 20h28M6 19v-5h20v5M5 14l6-5h10l6 5H5m5-5 4-5h4l4 5m-6-5V1m-3 17h6m-4 1v-4m4 4v-4'],
  XN:['东关清真大寺','M2 20h28M4 19V6h3v13m18 0V6h3v13M3 6l2-3 3 3m16 0 2-3 3 3M8 19v-7h16v7m-14-7q6-8 12 0m-8 7v-4q2-3 4 0v4'],
  LZ:['黄河中山桥','M1 15h30M3 14q3-11 8 0 5-11 10 0 4-11 8 0M6 15v2m10-2v2m10-2v2M2 21q3-3 6 0t6 0 6 0 6 0 5-1'],
  YC:['承天寺塔','M2 20h28M11 19h10m-9-4h8m-7-4h6m-5-4h4m-2-6v18m-5-1 2-5 1-5 2-5 2 5 1 5 2 5'],
  BT:['五当召','M2 20h28M3 19v-6h7V9h6V5h10v14M9 18h5m2-9h12m-9 4h7m-23 1h5m10 4h6'],
  HH:['呼和浩特大召寺','M2 20h28M5 18h22M8 18v-6m16 6v-6M4 12q5-1 8-6h8q3 5 8 6H4m10-6 2-4 2 4m-6 12v-4m8 4v-4'],
  ZJK:['大境门','M2 20h28M4 19V8h4v3h4V8h8v3h4V8h4v11m-15 0v-4q3-4 6 0v4M6 13h20'],
  SJZ:['赵州桥','M1 12 7 8 16 7l9 1 6 4M3 16q3-6 6-3m2 7q5-14 10 0m2-7q3-3 6 3M1 20h7m16 0h7'],
  TY:['晋祠圣母殿','M1 20h30M5 19v-6m22 6v-6M2 13q6-1 9-6h10q3 5 9 6H2m9-6 4-4h2l4 4m-9 8v4m8-4v4'],
  QQ:['扎龙丹顶鹤','M2 22h28m-9-2-3-6M12 20l2-6M4 11q7-2 9-1 5 0 7-4 3-5 6-3l4 2-5 1-3 6q-3 4-11 2L4 11Z M11 12l-3-3'],
  CC:['长春电影制片厂','M2 20h28M6 19V7h20v12M8 8l17-5-1-3-18 4M10 7l2-4m5 2 2-4m-7 16 8-4-8-3v7'],
  JL:['吉林雾凇','M2 21h28M16 20V2m0 11L8 5m8 11 8-10M9 7H5m5 1V4m12 6h5m-6 2V7m-5 11-9-4m9 2 8-1'],
  DD:['鸭绿江断桥','M1 13h21m-20-2h21M3 10l6-6 7 6 6-6m-13 0v7m7 0 6-5M5 13v5m13-5v5m-17 3q4-2 8 0t8 0 8 0'],
  LY:['龙门石窟','M2 20h28M3 19V6l4-2 4 2 4-4 5 4 4-2 5 3v12M10 19v-7q6-10 12 0v7m-9-6q3-6 6 0-1 4-3 4t-3-4'],
  YC2:['三峡大坝','M2 19h28M4 14V5h23v9M4 9h23m-18 0v6m5-6v6m5-6v6m5-6v6M2 21q4-2 8 0t8 0 8 0'],
  CS:['岳麓书院','M2 20h28M4 18h24M7 18v-7m18 0v7M4 11q5-1 8-6h8q2 5 8 6H4m7 1v5m10-5v5m-8-5h6v6h-6Z'],
  NC:['滕王阁','M2 20h28M8 18h16m-14 0v-3m12 3v-3M5 15l6-4h10l6 4H5m4-4 4-4h6l4 4M13 7l3-5 3 5m-3 8v3'],
  HF:['合肥包公祠','M2 20h28M6 18V11m20 0v7M3 11q6-1 9-6h8q3 5 9 6H3m9 1v5h8v-5m-4-7V3m-14 17h28'],
  NJ:['南京中山陵','M2 20h28M5 18h22M8 15h16m-13-3h10m-9-1V7h8v4M8 7l8-5 8 5H8m6 1v3m4-3v3'],
  HZ:['杭州雷峰塔','M2 20h28M9 19h14m-15-4h16m-13-4h10m-8-4h6m-5-4h4m-2 0v-2m-5 18 1-4 1-4 1-4 1-4m6 16-1-4-1-4-1-4-1-4'],
  NB:['天一阁','M2 20h28M5 18V10h22v8M3 10l6-5h14l6 5H3m5 4h16m-9-4v8m3-8v8m-6-2v2m8-2v2'],
  KM:['昆明金马碧鸡坊','M2 20h28M5 18V9m22 0v9M11 18V8m10 0v10M3 9l4-4 4 4m10 0 4-4 4 4M8 8l8-6 8 6H8m5 2h6'],
  GY:['甲秀楼','M2 17h28M8 16v-5m16 0v5M6 11q5-1 7-5h6q2 4 7 5H6m7-5 3-4 3 4M2 21q3-3 6 0t6 0 6 0 6 0 5-1'],
  NN:['青秀山龙象塔','M2 20h28M5 18l3-4m17 4 3-4M10 19h12m-11-3h10m-9-3h8m-7-3h6m-5-3h4m-3-3h2m-1-3v18'],
  BJ:['天坛祈年殿','M2 20h28M5 18h22m-17 0v-4m12 0v4M6 14q5-1 7-4h6q2 3 7 4H6m3-4q4-1 5-4h4q1 3 5 4H9m4-4 3-4 3 4'],
  SH:['东方明珠','M2 20h28M8 19l6-7m10 7-6-7m-2 7V2m-1 3h2M12 13a4 3 0 1 1 8 0 4 3 0 1 1-8 0m2-6a2 2 0 1 1 4 0 2 2 0 1 1-4 0'],
  XA:['西安城墙','M2 20h28M3 19V13h4v3h3v-3h4v3h4v-3h4v3h3v-3h4v6M9 13V8h14v5M7 8q6-1 9-5 3 4 9 5H7'],
  GZ:['广州塔','M3 20h26M12 20q5-6 1-13l-1-3h8l-1 3q-4 7 1 13M16 1v3m-3 4 6 3-5 4 5 2m0-9-6 3 5 4-5 2'],
  WH:['黄鹤楼','M2 20h28M7 18h18m-15 0v-5m12 0v5M5 13q5-1 7-4h8q2 3 7 4H5m4-4q5-2 7-6 2 4 7 6H9'],
  HEB:['圣索菲亚教堂','M2 20h28M4 19v-7h4m16 0h4v7M8 19v-9q2-3 8-6 6 3 8 6v9M16 1v3m-5 7h10m-7 8v-4h4v4']
 },
 'north-america':{
  BOI:['爱达荷州议会大厦','M2 20h28M3 18v-5h8m10 0h8v5M10 18V9h12v9M12 9q0-4 4-6 4 2 4 6m-4-6V1m-4 10v6m4-6v6m4-6v6'],
  BIL:['比灵斯砂岩断崖','M2 20h28M2 17l4-5 6-1 3-7h15M14 7h16m-18 4h13m-20 3h13m-13 3h25m-7 0 3-3 3 3'],
  CYS:['怀俄明州议会大厦','M2 20h28M4 19V11h24v8M11 11V8h10v3m-8-3V6q3-4 6 0v2m-3-4V1M8 13v4m4-4v4m4-4v4m4-4v4m4-4v4'],
  SEA:['西雅图太空针塔','M4 20h24m-16-1 3-11m5 11-3-11M8 6q8-3 16 0l-3 2H11zM16 0v4'],
  SFO:['金门大桥','M1 19h30M1 15h30M7 18V3h3v15m12 0V3h3v15M1 14l7-9q8 16 16 0l7 9'],
  TOR:['加拿大国家电视塔','M4 20h24m-15 0 2-11m4 11-2-11M16 0v5M11 7q5-2 10 0l-2 2h-6z'],
  STL:['圣路易斯拱门','M3 20h26M6 19q2-16 10-17 8 1 10 17m-17 0q2-13 7-14 5 1 7 14'],
  NYC:['自由女神像','M3 20h26M10 18h14m-11 0 2-8m6 8-2-8M14 8l-4-5m0 0V1m5 6-2-2m4 1V3m2 4 2-2m-2 4 4 3M15 10h4'],
  WDC:['美国国会大厦','M2 20h28M3 18v-7h26v7M11 11V9q0-5 5-6 5 1 5 6v2m-5-10v2M7 13v4m5-4v4m4-4v4m4-4v4m5-4v4']
 }
};
export function cityLandmark(map:string,id:string){
 return landmarks[map]?.[id];
}

export function CitySeal({map,id,color='#56786e'}:{map:string;id:string;color?:string}){
 const landmark=cityLandmark(map,id);
 if(!landmark)return null;
 const [name,silhouette]=landmark;
 return <g aria-hidden="true" className="pg-city-seal" data-landmark={name} data-city-sticker={id}>
  <rect x="-3" y="-4" width="38" height="32" rx="8" fill="#173741"/>
  <rect x="-2" y="-3" width="36" height="30" rx="7" fill={color} fillOpacity=".73"/>
  <rect x="-2" y="-3" width="36" height="30" rx="7" fill="none" stroke="#ebcf95" strokeWidth=".8" strokeOpacity=".86"/>
  <path d={silhouette} fill="none" stroke="#fff0c5" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" transform="translate(2 2) scale(.88)"/>
 </g>;
}
