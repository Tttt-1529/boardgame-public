// Grid facts transcribed from photographs of the 20 base-game tiles, A–T.
// Letter labels belong to BoardGameHelpers' reference key, not the printed game.
// https://boardgamehelpers.com/FoodChainMagnate/MapTileKey.aspx
// No scans/artwork are shipped. Independent physical-component review is pending.
const cross=['..#..','..#..','#####','..#..','..#..'];
const tee=['..#..','..#..','#####','.....','.....'];
const arch=['#####','#...#','#...#','.....','.....'];
const ring=['#####','#...#','#...#','#...#','#####'];
const bendsNW=['###..','#....','#...#','....#','..###'];
const bendsNE=['..###','....#','#...#','#....','###..'];
const t=(id,rows,house=null,drinks=[],bridge=false)=>({id,rows,house,drinks,bridge});
// house = [printed number, x, y], drinks = [product, x, y].
export const BASE_MAP_TILES=[
 t('A',cross,[2,0,3]), t('B',cross,[4,3,0]),
 t('C',ring,[5,2,1]), t('D',arch,[7,1,1]),
 t('E',bendsNW,[8,2,2],[['beer',1,1]]), t('F',tee,[10,0,0]),
 t('G',cross,[12,0,0],[],true), t('H',tee,[13,1,3]),
 t('I',tee,[15,3,3]), t('J',bendsNE,[16,1,1]),
 t('K',arch,[18,2,1]), t('L',tee,null,[['lemonade',3,3]]),
 t('M',bendsNE,null,[['lemonade',3,1],['soda',1,3]]),
 t('N',tee,null,[['beer',1,1]]), t('O',cross,null,[['beer',1,0]]),
 t('P',cross,null,[['lemonade',0,1],['beer',3,4]],true),
 t('Q',tee,null,[['soda',1,3]]), t('R',cross,null,[['soda',1,1]]),
 t('S',cross,null,[['soda',3,0],['beer',0,3]]),
 t('T',cross,null,[['lemonade',1,1]]),
];
export const rotateCell=([x,y],turns)=>{for(let i=0;i<(turns%4+4)%4;i++)[x,y]=[4-y,x];return [x,y];};
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const k=([x,y])=>`${x},${y}`;
const rng=seed=>{let z=(seed>>>0)||0x9e3779b9;return()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return(z>>>0)/4294967296;};};

export function assembleTiles(tiles,cols,rows,seed=0){
 const board={width:cols*5,height:rows*5,source:'base-tiles-photo-transcription-v1',verified:false,seed,roads:[],roadPorts:{},bridges:[],bridgeOver:{},drinks:[],houses:[],tiles:[]};
 tiles.forEach(({id,rotation=0},i)=>{
  const t=BASE_MAP_TILES.find(t=>t.id===id);if(!t)throw new Error('Unknown base tile');
  const ox=(i%cols)*5,oy=Math.floor(i/cols)*5,point=p=>{const [x,y]=rotateCell(p,rotation);return[x+ox,y+oy];};
  board.tiles.push({id,rotation,x:ox,y:oy});
  for(let y=0;y<5;y++)for(let x=0;x<5;x++)if(t.rows[y][x]==='#'){
   const p=point([x,y]),ports=[];
   directions.forEach(([dx,dy],dir)=>{const nx=x+dx,ny=y+dy;
    // Printed roads only leave a tile at an edge's middle square.
    if(t.rows[ny]?.[nx]==='#'||((nx<0||nx>4||ny<0||ny>4)&&(x===2||y===2)))ports.push((dir+rotation)%4);
   });board.roads.push(k(p));board.roadPorts[k(p)]=ports;
  }
  if(t.bridge){const center=k(point([2,2]));board.bridges.push(center);board.bridgeOver[center]=rotation%2?'ns':'ew';}
  if(t.house){const [id,x,y]=t.house;board.houses.push({id,cells:[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].map(point),garden:false,demand:[]});}
  t.drinks.forEach(([product,x,y],j)=>{const p=point([x,y]);board.drinks.push({id:`${id}-${j}`,product,x:p[0],y:p[1]});});
 });return board;
}

export function randomBoard(n=2,seed=1){
 const dims=({2:[3,3],3:[4,3],4:[4,4],5:[5,4]})[n];if(!dims)throw new Error('Map requires 2–5 players');
 const random=rng(seed),pool=BASE_MAP_TILES.map(t=>t.id);
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 const [cols,rows]=dims;
 return assembleTiles(pool.slice(0,cols*rows).map(id=>({id,rotation:Math.floor(random()*4)})),cols,rows,seed);
}
