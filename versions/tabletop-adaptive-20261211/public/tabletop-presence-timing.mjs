// One public clock for engine gates, visible ownership and CSS motion.
// Old saved events keep their original timings; only newly-created cues use this profile.
export const MOTION_PROFILE='topdown-20261029';
export const PRESENTATION_VERSION='presence-v3.9';
export const POKER_SHOWDOWN=Object.freeze({flip:450,compare:300,duration:750,winnerHold:700});
export const POKER_DEAL=Object.freeze({lead:2800,step:331,flight:331,rest:162,flip:331,tail:115,blindDuration:1650,blindStep:260,shuffleStart:1930,shuffleEnd:2630});
const V34_POKER_DEAL=Object.freeze({lead:2800,step:430,flight:430,rest:210,flip:430,tail:150,blindDuration:1650,blindStep:260,shuffleStart:1930,shuffleEnd:2630});
const V33_POKER_DEAL=Object.freeze({lead:2950,step:480,flight:480,rest:240,flip:460,tail:170,blindDuration:1650,blindStep:260,shuffleStart:1930,shuffleEnd:2780});
const V32_POKER_DEAL=Object.freeze({lead:3200,step:560,flight:560,rest:280,flip:520,tail:200,blindDuration:1650,blindStep:260,shuffleStart:1930,shuffleEnd:2970});
export const POKER_STREET=Object.freeze({lead:462,step:492,flight:431,rest:54,flip:354,tail:54});
const V34_POKER_STREET=Object.freeze({lead:600,step:640,flight:560,rest:70,flip:460,tail:70});
const V32_POKER_STREET=Object.freeze({lead:650,step:700,flight:620,rest:80,flip:500,tail:80});
export const POKER_ACTION=Object.freeze({bet:1900,call:1900,check:1200,fold:1300,burn:750,winner:700,allin:2200,timebank:0});
const OLD_POKER_DEAL={lead:3800,step:760,flight:760,rest:360,flip:700,tail:300,blindDuration:2000,blindStep:350,shuffleStart:1800,shuffleEnd:3500};
const OLD_POKER_STREET={lead:800,step:850,flight:750,rest:100,flip:650,tail:100};
export const CAT_DEAL=Object.freeze({lead:900,step:110,flight:500,tail:750,revealLead:200});
export const CAT_ACTION=Object.freeze({deal:2600,play:1050,nope:950,draw:1250,shuffle:1800,swap:1900,steal:1500,give:1400,insert:1250,defuse:1250,explode:1250});
export const MAHJONG_DEAL=Object.freeze({lead:450,step:50,flight:520,revealAt:3650,flip:450,duration:4200});
export const MAHJONG_ACTION=Object.freeze({discard:1050,exchange:1450,receive:1450,missing:450,claim:1250,draw:820});
export const isBalanced=e=>[MOTION_PROFILE,'clean-table-20261029','right-hand-20261029','polished-20261029','balanced-20261029'].includes(e?.motionProfile);
export const pokerDealTiming=e=>[MOTION_PROFILE,'clean-table-20261029'].includes(e?.motionProfile)?POKER_DEAL:e?.motionProfile==='right-hand-20261029'?V34_POKER_DEAL:e?.motionProfile==='polished-20261029'?V33_POKER_DEAL:e?.motionProfile==='balanced-20261029'?V32_POKER_DEAL:OLD_POKER_DEAL;
export const pokerStreetTiming=e=>[MOTION_PROFILE,'clean-table-20261029'].includes(e?.motionProfile)?POKER_STREET:e?.motionProfile==='right-hand-20261029'?V34_POKER_STREET:isBalanced(e)?V32_POKER_STREET:OLD_POKER_STREET;
export const catDealTiming=e=>isBalanced(e)?CAT_DEAL:{lead:1100,step:140,flight:620,tail:900,revealLead:250};
export const mahjongDealTiming=e=>isBalanced(e)?MAHJONG_DEAL:{lead:600,step:70,flight:680,revealAt:5100,flip:450,duration:5600};

