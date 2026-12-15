// Original nautical trade game: ships, winds, island contracts and port control.
export const GOODS=['timber','ore','spice','cloth'];
export const LABELS={timber:'木材',ore:'矿石',spice:'香料',cloth:'织布'};
export const PORTS=[
 ['A','鹭羽港','timber',['spice','cloth'],10,15],
 ['B','风岬','spice',['timber','ore'],36,8],
 ['C','流沙湾','cloth',['ore','spice'],65,12],
 ['D','赤潮埠','ore',['timber','cloth'],89,20],
 ['E','海门','timber',['ore','spice'],91,52],
 ['F','星礁','spice',['cloth','timber'],75,82],
 ['G','云帆岛','cloth',['spice','ore'],49,89],
 ['H','沉钟港','ore',['timber','spice'],23,82],
 ['I','苔绿湾','spice',['cloth','ore'],7,54],
 ['J','银湾','timber',['cloth','spice'],38,37],
 ['K','琥珀礁','ore',['timber','spice'],64,45],
 ['L','兰珊港','cloth',['ore','timber'],39,64],
].map(([id,name,good,wants,x,y])=>({id,name,good,wants,x,y}));
export const LINKS=[['A','B'],['B','C'],['C','D'],['D','E'],['E','F'],['F','G'],['G','H'],['H','I'],['I','A'],['A','J'],['B','J'],['C','J'],['C','K'],['D','K'],['E','K'],['F','K'],['F','L'],['G','L'],['H','L'],['I','L'],['J','K'],['J','L'],['K','L']];
