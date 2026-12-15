// Original China-themed schematic. These city links and prices are not a
// transcription of the licensed China/Korea expansion board.
export const CHINA_REGIONS=[
 {id:'northwest',name:'西北',color:'#c17b37'},
 {id:'north',name:'华北',color:'#4b80aa'},
 {id:'northeast',name:'东北',color:'#8168ad'},
 {id:'central',name:'华中',color:'#c65770'},
 {id:'east',name:'华东',color:'#318b8b'},
 {id:'south',name:'西南／华南',color:'#6b9539'}
];
export const CHINA_CITIES=[
 ['XJ','乌鲁木齐','northwest',90,200],['KL','克拉玛依','northwest',110,110],['HM','哈密','northwest',240,170],['JQ','酒泉','northwest',320,240],['XN','西宁','northwest',310,370],['LZ','兰州','northwest',420,330],['YC','银川','northwest',490,230],
 ['BT','包头','north',570,130],['HH','呼和浩特','north',660,150],['ZJK','张家口','north',730,90],['BJ','北京','north',800,180],['TJ','天津','north',885,205],['SJZ','石家庄','north',755,285],['TY','太原','north',630,285],
 ['QQ','齐齐哈尔','northeast',875,45],['HEB','哈尔滨','northeast',1010,80],['CC','长春','northeast',1010,170],['JL','吉林','northeast',1100,160],['SY','沈阳','northeast',1000,270],['DL','大连','northeast',1055,355],['DD','丹东','northeast',1115,300],
 ['XA','西安','central',505,420],['LY','洛阳','central',625,400],['ZZ','郑州','central',730,425],['YC2','宜昌','central',570,555],['WH','武汉','central',705,560],['CS','长沙','central',680,685],['NC','南昌','central',800,660],
 ['JN','济南','east',850,370],['QD','青岛','east',995,440],['HF','合肥','east',825,500],['NJ','南京','east',920,555],['SH','上海','east',1090,585],['HZ','杭州','east',1010,665],['NB','宁波','east',1120,700],
 ['CD','成都','south',400,570],['CQ','重庆','south',480,660],['KM','昆明','south',335,795],['GY','贵阳','south',520,785],['NN','南宁','south',650,855],['GZ','广州','south',840,840],['SZ','深圳','south',940,900]
].map(([id,name,region,x,y])=>({id,name,region,x,y}));
export const CHINA_EDGES=[
 ['KL','XJ',7],['XJ','HM',21],['KL','HM',20],['HM','JQ',18],['JQ','XN',16],['JQ','LZ',15],['XN','LZ',9],['LZ','YC',13],['YC','BT',15],['YC','TY',18],
 ['BT','HH',5],['BT','TY',15],['HH','ZJK',9],['ZJK','BJ',8],['HH','BJ',14],['BJ','TJ',0],['BJ','SJZ',10],['TJ','SJZ',11],['SJZ','TY',10],['TY','ZZ',16],
 ['ZJK','QQ',23],['QQ','HEB',16],['HEB','CC',8],['CC','JL',6],['CC','SY',12],['JL','SY',14],['SY','DD',10],['SY','DL',12],['DD','DL',13],['TJ','DL',20],
 ['LZ','XA',14],['XN','CD',23],['XA','LY',12],['XA','YC2',16],['LY','ZZ',8],['LY','WH',17],['ZZ','WH',15],['YC2','WH',10],['YC2','CS',18],['WH','CS',11],['WH','NC',14],['CS','NC',13],
 ['SJZ','JN',15],['ZZ','JN',17],['JN','QD',11],['JN','HF',14],['QD','NJ',17],['HF','NJ',8],['HF','WH',12],['NJ','SH',12],['NJ','HZ',13],['SH','HZ',8],['SH','NB',11],['HZ','NB',7],['NC','HZ',16],
 ['XA','CD',18],['CD','CQ',9],['CD','KM',24],['CQ','GY',14],['CQ','YC2',13],['KM','GY',17],['KM','NN',23],['GY','NN',13],['GY','CS',18],['NN','GZ',20],['CS','GZ',17],['NC','GZ',19],['GZ','SZ',7],['HZ','GZ',25]
];
// China/Korea expansion refill card: coal, oil, garbage, uranium by stage.
export const CHINA_REFILL={
 2:[[4,2,2,1],[4,2,2,1],[3,4,1,1]],
 3:[[5,3,2,1],[5,3,2,1],[3,4,1,1]],
 4:[[6,4,3,2],[6,4,3,2],[4,5,2,2]],
 5:[[7,5,3,3],[7,5,3,3],[5,6,3,2]],
 6:[[9,6,5,3],[9,6,5,3],[6,7,3,3]]
};
export const CHINA_REMOVE={
 2:[3,4,9,11,16,18,20,24,30,33,46],
 3:[3,4,9,11,16,18,20,24,30,33,46],
 4:[3,4,11,18,24,33,46],
 5:[3,4,33],
 6:[3,4,33]
};
