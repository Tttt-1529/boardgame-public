// Deterministic walkthrough for exercising physical collisions and an early finish.
// Fixed board reflection is intentional. This is not an exposed opponent AI.
const plan=[
 [['N','E','S'],['S','W','N']],
 [['S','E','N'],['N','W','S']],
 [['N','H','H'],['S','H','H']],
 [['W','S','H'],['H','E','N']]
];
export function pilot(g,seat,tie=false){
 const p=tie&&g.round===3&&seat===1?['E','N','H']:plan[Math.min(g.round,plan.length-1)][seat];
 return {kind:'program',stage:g.stage??('G'+g.round),cmds:p.map(x=>g.layout===1?(x==='E'?'W':x==='W'?'E':x):x)};
}
