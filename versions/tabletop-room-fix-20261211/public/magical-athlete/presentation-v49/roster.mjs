// Stable base-set identities. Chinese presentation; original artwork provenance
// and English reference identifiers are recorded in the release evidence.
const entries=[
 ['alchemist','炼金术士','alchemist','主要移动掷出1或2时，可以改为移动4格。'],
 ['baba','芭芭雅嘎','baba-yaga','其他选手停在我所在格，或我停在其他选手所在格时，绊倒对方。'],
 ['banana','香蕉','banana','绊倒超越我的选手。'],
 ['blimp','飞艇','blimp','回合开始时，在第二个弯角前，主要移动加3格；在弯角上或之后，减1格。'],
 ['centaur','半人马','centaur','我超越一名选手时，该选手后退2格，最远退到起点。'],
 ['cheerleader','啦啦队长','cheerleader','回合开始时，可以让所有末位选手前进2格，然后我再前进1格。'],
 ['coach','教练','coach','与我同格的所有选手，包括我自己，主要移动加1格。'],
 ['copycat','模仿猫','copycat','我拥有当前领先选手的能力；并列时选择一位。不复制赛前能力，单次行动中不更换能力。'],
 ['dicemonger','骰子商人','dicemonger','所有选手每回合都可以重掷主要移动骰一次。其他选手这样重掷时，我先前进1格。'],
 ['duelist','决斗家','duelist','与其他选手同格时，可以发起决斗。双方掷骰，点数高者前进2格；平点时我获胜。'],
 ['egg','蛋蛋','egg','赛前从牌堆抽3张选手牌，选择一张并获得其能力，包括赛前能力。变身后保留蛋蛋的配色。'],
 ['flipflop','人字拖','flip-flop','可以不掷主要移动骰，改为与另一名选手同时交换位置。这是传送，不算移动。'],
 ['genius','天才','genius','主要移动掷骰前，可以预测点数。最终点数猜中时，我获得一次额外回合。'],
 ['gunk','黏液怪','gunk','其他选手的主要移动减1格，骰子点数不变。'],
 ['hare','野兔','hare','主要移动加2格。回合开始时若独自领先，则跳过主要移动。'],
 ['heckler','起哄者','heckler','任意选手回合结束时，若与该回合起点相距不超过1格，我前进2格。'],
 ['hugebaby','巨婴','huge-baby','起点以外，其他选手不能与我同格；将其放在我身后一格。这次放置不算移动。'],
 ['hypnotist','催眠师','hypnotist','回合开始时，可以将一名选手传送到我所在格，然后照常主要移动。'],
 ['inchworm','尺蠖','inchworm','其他选手主要移动掷出1点时，取消该次主要移动，我前进1格。'],
 ['lackey','跟班','lackey','其他选手主要移动掷出6点时，我先前进2格。'],
 ['leaptoad','跳跳蟾蜍','leaptoad','移动时跳过有其他选手的格子，这些格子不计步。后退时也适用。'],
 ['legs','大长腿','legs','可以不掷主要移动骰，改为主要移动5格，照常结算主要移动的加减效果。'],
 ['loser','可爱的倒霉蛋','lovable-loser','回合开始时，若独自末位，获得1分。'],
 ['magician','魔术师','magician','每次主要移动最多可以重掷两次，必须采用最后一次点数。'],
 ['mastermind','幕后军师','mastermind','本场首个回合开始时，预测冠军。猜中时比赛立即结束，我获得亚军。可以预测自己并兼得金银奖分。'],
 ['mouth','大嘴怪','mouth','我停到恰好只有一名其他选手的格子时，将该选手淘汰。'],
 ['party','派对动物','party-animal','回合开始时，其他选手向我移动1格。与我同格的每名其他选手，使我的主要移动加1格。'],
 ['rocket','火箭科学家','rocket-scientist','看到主要移动骰点后，可以将点数翻倍；使用后我绊倒。'],
 ['romantic','浪漫家','romantic','任意选手停到恰好只有一名其他选手的格子时，我前进2格。一起到达不触发。'],
 ['scoocher','蹭蹭怪','scoocher','其他选手的能力每发生一次，我前进1格。'],
 ['sisyphus','西西弗斯','sisyphus','赛前获得4分。主要移动掷出6点时，改为传送回起点并失去1分，不再进行该次主要移动。'],
 ['skipper','船长','skipper','任意选手主要移动掷出1点时，由我接着行动，之后从我的下家继续。'],
 ['stickler','较真怪','stickler','其他选手必须恰好走到终点才能冲线。超过终点则整段移动取消，额外移动也适用。'],
 ['suckerfish','吸盘鱼','suckerfish','同格选手开始移动时，可以跟随其整段移动。不能中途停下，抵达后对方先结算。'],
 ['thirdwheel','电灯泡','third-wheel','回合开始时，可以传送到恰好有两名选手的格子，然后照常主要移动。'],
 ['twin','双胞胎','twin','赛前可复制一名往届冠军的能力，包括赛前能力。变身后保留双胞胎的配色。'],
];
const copyColors={copycat:'#649bd2',twin:'#cb6e9f',egg:'#ee9239'};
export const RACERS=entries.map(([id,name,slug,text],i)=>({id,name,slug,text,icon:name[0],image:`/magical-athlete/classic-v37/portraits/${slug}.png`,color:copyColors[id]??['#f9b743','#64cbb5','#f48c9b','#a69aeb','#77b5e8','#ced66e'][i%6]}));
export const BY_ID=Object.fromEntries(RACERS.map(r=>[r.id,r]));
export const RULES_URL='https://johnnlds.github.io/Magical-Athlete-Racers/officialrules.pdf';
const aliases=[['可爱输家','可爱的倒霉蛋'],['巨大婴儿','巨婴'],['翻转蛙','人字拖'],['蠕虫','尺蠖'],['跳蛙','跳跳蟾蜍'],['谋划家','幕后军师'],['鸡蛋','蛋蛋'],['主移动','主要移动']];
// Old saved logs and unchanged room servers can contain the former labels.
// Translate only presentation strings; player names, identities and saves stay intact.
export function chineseLabel(value){let s=String(value??'');for(const [old,label]of aliases)s=s.replaceAll(old,label);return s.replace(/(?<!大)长腿/g,'大长腿');}
export const MAPS=[
 {name:'温和赛道',description:'没有特殊格，按骰点与选手能力移动。'},
 {name:'狂野赛道',description:'星星格得1分；绊倒格跳过下次主要移动；箭头格按标记额外移动。'},
];
