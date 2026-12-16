// Fully reproducible ordinary UI playback from a controlled deal (test seed=18).
// This script is never imported by the running game or sent to players.
import {initial} from '../public/frostprint-ledger/engine.mjs';
const o=initial({seed:18}).deck;
[o[0],o[1]]=[o[1],o[0]];[o[1],o[6]]=[o[6],o[1]];
export const steps=[
 [0,{kind:'shift',a:0,b:1}],[0,{kind:'lift',at:0}],[0,{kind:'lift',at:1}],[1,{kind:'fold'}],
 [1,{kind:'shift',a:1,b:6}],[1,{kind:'lift',at:6}],[1,{kind:'lift',at:7}],
 [1,{kind:'lift',at:2}],[1,{kind:'lift',at:3}],[1,{kind:'lift',at:0}],[1,{kind:'lift',at:4}],[0,{kind:'fold'}],
 ...[0,1,2,3,4,6,7,9].flatMap(id=>o.flatMap((v,at)=>v===id?[[0,{kind:'lift',at}]]:[]))
];
