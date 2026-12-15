import {sculptMastermind} from './last-mastermind.mjs';
import {sculptMouth} from './last-mouth.mjs';
import {sculptParty} from './last-party.mjs';
import {sculptRocket} from './last-rocket.mjs';
import {sculptRomantic} from './last-romantic.mjs';
import {sculptScoocher} from './last-scoocher.mjs';
import {sculptSisyphus} from './last-sisyphus.mjs';
import {sculptSkipper} from './last-skipper.mjs';
import {sculptStickler} from './last-stickler.mjs';
import {sculptSuckerfish} from './last-suckerfish.mjs';
import {sculptThirdwheel} from './last-thirdwheel.mjs';
import {sculptTwin} from './last-twin.mjs';
import {adaptLast} from './last-group-board.mjs';import {refineLines} from './group3-line-polish.mjs';
const last={mastermind:sculptMastermind,mouth:sculptMouth,party:sculptParty,rocket:sculptRocket,romantic:sculptRomantic,scoocher:sculptScoocher,sisyphus:sculptSisyphus,skipper:sculptSkipper,stickler:sculptStickler,suckerfish:sculptSuckerfish,thirdwheel:sculptThirdwheel,twin:sculptTwin};
import {buildCreature as first} from './approved-group1/creatures.mjs';import {buildCreature as second} from './approved-group2/creatures.mjs';import {buildCreature as third} from './approved-group3/creatures.mjs';import {buildCreature as baseline} from './baseline-all36/creatures.mjs';import {RACERS} from './roster.mjs';import {adaptFirst} from './first-two-board.mjs';
export function buildCreature(id,revision=25){const role=typeof id==='number'?RACERS[id]:RACERS.find(r=>r.id===id),i=RACERS.findIndex(r=>r.id===role.id);if(i<8){const m=first(role.id,13);return revision>=24?adaptFirst(m):m;}if(i<16){const m=second(role.id,18);return revision>=24?adaptFirst(m):m;}if(i<24)return third(role.id,22);if(revision<=23)return baseline(role.id,8);const m=last[role.id](role);return adaptLast(revision>=25?refineLines(m):m);}
