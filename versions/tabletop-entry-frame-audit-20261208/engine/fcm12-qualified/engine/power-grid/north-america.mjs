// An original North American city network, not a transcription of a
// published Power Grid map. It uses the site's classic plant/refill rules.
export const NA_REGIONS=[
 {id:'pacific',name:'太平洋沿岸',color:'#31828a'},
 {id:'mountain',name:'落基山',color:'#b68b3e'},
 {id:'plains',name:'大平原',color:'#b9684c'},
 {id:'lakes',name:'五大湖',color:'#5882b0'},
 {id:'northeast',name:'东北走廊',color:'#8a68a8'},
 {id:'southeast',name:'东南沿岸',color:'#579365'}
];
export const NA_CITIES=[
 ['SEA','西雅图','pacific',100,90],['PDX','波特兰','pacific',90,190],['GEG','斯波坎','pacific',230,140],['SAC','萨克拉门托','pacific',100,315],['SFO','旧金山','pacific',70,405],['LAX','洛杉矶','pacific',110,540],['SAN','圣迭戈','pacific',130,640],
 ['BOI','博伊西','mountain',295,285],['SLC','盐湖城','mountain',340,395],['LAS','拉斯维加斯','mountain',265,545],['PHX','凤凰城','mountain',350,665],['DEN','丹佛','mountain',500,405],['ABQ','阿尔伯克基','mountain',480,590],['COS','科罗拉多泉','mountain',530,480],
 ['BIL','比灵斯','plains',430,120],['CYS','夏延','plains',515,275],['OMA','奥马哈','plains',650,295],['KCY','堪萨斯城','plains',665,405],['ICT','威奇塔','plains',630,510],['OKC','俄克拉荷马城','plains',655,620],['DAL','达拉斯','plains',725,720],
 ['MSP','明尼阿波利斯','lakes',665,135],['MKE','密尔沃基','lakes',785,195],['CHI','芝加哥','lakes',785,300],['DET','底特律','lakes',930,210],['CLE','克利夫兰','lakes',950,320],['IND','印第安纳波利斯','lakes',850,405],['STL','圣路易斯','lakes',780,490],
 ['TOR','多伦多','northeast',1030,125],['BUF','布法罗','northeast',1030,245],['PIT','匹兹堡','northeast',1055,365],['NYC','纽约','northeast',1160,300],['BOS','波士顿','northeast',1225,185],['PHL','费城','northeast',1170,395],['WDC','华盛顿','northeast',1145,470],
 ['BNA','纳什维尔','southeast',930,530],['ATL','亚特兰大','southeast',985,620],['CLT','夏洛特','southeast',1080,555],['RIC','里士满','southeast',1225,550],['JAX','杰克逊维尔','southeast',1090,705],['MCO','奥兰多','southeast',1130,800],['MIA','迈阿密','southeast',1150,900]
].map(([id,name,region,x,y])=>({id,name,region,x,y}));

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const crosses=(a,b,c,d)=>orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0;
const nearOtherCity=(a,b)=>NA_CITIES.some(c=>{
 if(c===a||c===b)return false;
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy)));
 return Math.abs(c.x-a.x-t*dx)<48&&Math.abs(c.y-a.y-t*dy)<34;
});
function makeRoutes(){
 const candidates=NA_CITIES.flatMap((a,i)=>NA_CITIES.slice(i+1).map(b=>({a,b,d:distance(a,b)}))).filter(e=>e.d<=310&&!nearOtherCity(e.a,e.b)).sort((a,b)=>a.d-b.d||a.a.id.localeCompare(b.a.id)||a.b.id.localeCompare(b.b.id));
 const parent=new Map(NA_CITIES.map(c=>[c.id,c.id])),degree=new Map(NA_CITIES.map(c=>[c.id,0])),selected=[];
 const root=id=>{while(parent.get(id)!==id)id=parent.get(id);return id;};
 const clear=e=>!selected.some(s=>![s.a.id,s.b.id].includes(e.a.id)&&![s.a.id,s.b.id].includes(e.b.id)&&crosses(e.a,e.b,s.a,s.b));
 const add=e=>{selected.push(e);degree.set(e.a.id,degree.get(e.a.id)+1);degree.set(e.b.id,degree.get(e.b.id)+1);};
 for(const e of candidates){const a=root(e.a.id),b=root(e.b.id);if(a!==b&&clear(e)){add(e);parent.set(a,b);}}
 for(const e of candidates){if(e.d>225||degree.get(e.a.id)>=5||degree.get(e.b.id)>=5||selected.includes(e)||!clear(e))continue;add(e);}
 return selected.map(({a,b,d})=>[a.id,b.id,Math.max(0,Math.round(d/12)-5+(a.region===b.region?0:2))]);
}
export const NA_EDGES=makeRoutes();
