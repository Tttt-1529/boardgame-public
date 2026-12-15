// Position is fixed for the whole hand, including folds and all-ins. Public
// stack + contribution identifies dealt seats without reading hidden cards.
const position=(code,label,tone,description)=>({code,label,tone,description});
const button=position('BTN','庄家/按钮','button','庄家／按钮位（Button）：发牌与行动顺序的基准；三人以上时，翻牌后最后行动。');
const small=position('SB','小盲','small','小盲位（Small Blind）：庄家顺时针下一席；翻牌后通常最先行动。');
const big=position('BB','大盲','big','大盲位（Big Blind）：小盲顺时针下一席；无人加注时，底牌轮最后行动。');
const gun=position('UTG','枪口','early','枪口位（Under the Gun）：大盲顺时针下一席；底牌轮首先行动。');
const gunOne=position('UTG+1','枪口+1','early','枪口后第一席（UTG+1），属于前位。');
const middle=position('MP','中位','middle','中位（Middle Position）：位于前位与后位之间。');
const hijack=position('HJ','劫位','late','劫位（Hijack）：庄家前两席，位于截止位之前。');
const cutoff=position('CO','截止位','late','截止位（Cutoff）：庄家前一席，属于后位。');
const headsUp=position('BTN/SB','庄家/小盲','button','两人桌：庄家／按钮位同时下小盲，底牌轮先行动，翻牌后后行动。');
const afterBlinds={3:[],4:[gun],5:[gun,cutoff],6:[gun,hijack,cutoff],7:[gun,middle,hijack,cutoff],8:[gun,gunOne,middle,hijack,cutoff]};

export function holdemPositions(game){
 if(!game||!Array.isArray(game.players)||!Number.isInteger(game.button)||game.button<0||game.button>=game.players.length)return {};
 const inThisHand=p=>p.stack>0||p.contribution>0;
 const ordered=Array.from({length:game.players.length},(_,offset)=>game.players[(game.button+offset)%game.players.length]).filter(inThisHand);
 if(ordered.length<2||ordered.length>8||ordered[0]!==game.players[game.button])return {};
 const labels=ordered.length===2?[headsUp,big]:[button,small,big,...afterBlinds[ordered.length]];
 return Object.fromEntries(ordered.map((p,index)=>[p.id,labels[index]]));
}
