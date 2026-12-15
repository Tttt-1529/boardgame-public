'use client';
import {chipBreakdown,chipStacks} from '../../engine/holdem/chips.mjs';
import {cardFaceLayout} from '../../engine/holdem/card-art.mjs';
type Any=any;
const suitNames: Record<string, string> = { '♠': '黑桃', '♥': '红桃', '♣': '梅花', '♦': '方块' };
const suitPaths: Record<string, string> = {
    '♠': 'M0-12C-4-7-11-3-11 3C-11 10-3 12 0 6C3 12 11 10 11 3C11-3 4-7 0-12ZM-2 5H2L4 13H-4Z',
    '♥': 'M0 12C-3 8-12 2-12-5C-12-14-3-15 0-8C3-15 12-14 12-5C12 2 3 8 0 12Z',
    '♦': 'M0-14L10 0L0 14L-10 0Z',
    '♣': 'M0-13A6 6 0 1 1-4-3A6 6 0 1 1-2 7H2A6 6 0 1 1 4-3A6 6 0 0 1 0-13ZM-2 5H2L4 13H-4Z',
};
function CardSuit({ suit, x, y, size = 20, flip = false }: {
    suit: string;
    x: number;
    y: number;
    size?: number;
    flip?: boolean;
}) {
    return <g transform={`translate(${x} ${y}) rotate(${flip ? 180 : 0}) scale(${size / 28})`}>{suit === '♣' ? <><circle cx="0" cy="-6" r="6.5"/><circle cx="-6" cy="3" r="6.5"/><circle cx="6" cy="3" r="6.5"/><path d="M-2 4H2L4 13H-4Z"/></> : <path d={suitPaths[suit]}/>}</g>;
}
function CourtPortrait({ rank, suit, red }: {
    rank: string;
    suit: string;
    red: boolean;
}) {
    const ink = red ? '#b82635' : '#172b39', robe = red ? '#ac3447' : '#21475e';
    return <g strokeLinejoin="round" strokeLinecap="round">
  <rect x="32" y="34" width="56" height="100" rx="4" fill="#f8f1df" stroke="#d7c7a7" strokeWidth="1.5"/>
  <path d="M34 113 86 55M34 124 86 66M34 102 86 44" stroke="#d7c7a7" strokeWidth="1" opacity=".65"/>
  <path d={rank==='Q'?'M37 125V100Q40 85 52 84H68Q80 85 83 100V125Z':'M37 125V97Q39 86 51 84H69Q81 86 83 97V125Z'} fill={robe}/>
  <path d={rank==='Q'?'M40 97Q60 111 80 97M44 112H76':rank==='K'?'M47 85 55 100 60 94 65 100 73 85M60 98V123':'M47 89 73 119M43 96 68 125'} fill="none" stroke="#ead6a2" strokeWidth="2.3"/>
  <path d="M45 65Q42 42 60 43Q78 42 75 65L72 83H48Z" fill={ink}/>
  <path d="M48 55H72V71Q70 82 60 83Q50 82 48 71Z" fill="#f4d5b4" stroke={ink} strokeWidth="1.5"/>
  <path d="M52 63H55M65 63H68M60 65V70L63 71M56 76H64" fill="none" stroke={ink} strokeWidth="1.8"/>
  {rank === 'K' && <path d="M49 73 55 78 60 75 65 78 71 73 68 87 60 91 52 87Z" fill={ink}/>}
  {rank === 'J' ? <path d="M45 52 49 42 64 40 75 49 72 54Z" fill={robe} stroke="#b78f43" strokeWidth="2"/> : <path d="M45 51 43 39 53 44 60 35 67 44 77 39 75 51Z" fill="#d7ae54" stroke="#a48139" strokeWidth="1.8"/>}
  <path d={rank==='Q'?'M73 104Q79 94 85 101L75 117Z':rank==='K'?'M76 114 85 85M83 85 87 83 89 87 85 91Z':'M36 104 44 111 36 117 39 110Z'} fill="#ecd6a0" stroke="#b48b4d" strokeWidth="1.5"/>
  <g fill="#fcdf9d"><CardSuit suit={suit} x={60} y={111} size={rank==='J'?17:20}/></g>
 </g>;
}
export function Card({ value, back = false }: {
    value?: string;
    back?: boolean;
}) {
    if (back)
        return <span className="th-card back" role="img" aria-label="一张未翻开的扑克牌"><svg className="th-card-svg" viewBox="0 0 120 168" aria-hidden="true" focusable="false">
  <rect width="120" height="168" rx="7" fill="#fff9ea"/>
  <rect x="6" y="6" width="108" height="156" rx="5" fill="#173a4d"/>
  <rect x="13" y="13" width="94" height="142" rx="4" fill="none" stroke="#dfc590" strokeWidth="2"/>
  <path d="M18 37 42 18M18 49 58 18M18 60 72 18M102 131 78 150M102 119 62 150M102 108 48 150" fill="none" stroke="#6f939c" strokeWidth="1.3"/>
  <path d="M18 112 66 150M18 125 50 150M102 56 54 18M102 43 70 18" fill="none" stroke="#6f939c" strokeWidth="1.3"/>
  <path d="M60 27 98 84 60 141 22 84Z" fill="#234f60" stroke="#dfc590" strokeWidth="2"/>
  <path d="M60 38 89 84 60 130 31 84Z" fill="none" stroke="#c3a577" strokeWidth="1.3"/>
  <path d="M42 84 60 64 78 84 60 104Z" fill="#173a4d" stroke="#dfc590" strokeWidth="2"/>
  <g fill="#efdbac"><CardSuit suit="♠" x={60} y={84} size={24}/><circle cx="60" cy="49" r="2"/><circle cx="60" cy="119" r="2"/></g>
 </svg></span>;
    if (!value)
        return <span className="th-card empty" role="img" aria-label="尚未发出的公共牌"/>;
    const { suit, rank, red, court, pips } = cardFaceLayout(value), ink = red ? '#c02635' : '#15252d';
    const index = <g fill={ink}><text x="15" y="28" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontSize={rank === '10' ? 24 : 27} fontWeight="700" letterSpacing={rank === '10' ? -2 : 0}>{rank}</text><CardSuit suit={suit} x={15} y={42} size={20}/></g>;
    return <span className="th-card face" role="img" aria-label={`${suitNames[suit] ?? suit} ${rank}`}><svg className="th-card-svg" viewBox="0 0 120 168" aria-hidden="true" focusable="false"><rect width="120" height="168" rx="7" fill="#fffdf7"/>{index}<g transform="rotate(180 60 84)">{index}</g>{court ? <CourtPortrait rank={rank} suit={suit} red={red}/> : <g fill={ink}>{pips.map(([x, y]: number[], i: number) => <CardSuit key={i} suit={suit} x={x} y={y} size={rank === 'A' ? 46 : 25} flip={y > 84}/>)}</g>}</svg></span>;
}
export function Chips({ amount, compact = false }: {
    amount: number;
    compact?: boolean;
}) {
    const stacks = chipStacks(amount), count = chipBreakdown(amount).length;
    return <div className={'th-chips ' + (compact ? 'compact' : '')} role="img" aria-label={`${amount} 游戏筹码，共 ${count} 枚实物面额筹码`}>{stacks.length ? stacks.map(({ value, count }: Any) => {
            const visible = Math.min(4, count);
            return <span key={value} className="th-chip-stack" title={`${value} 面额 × ${count}，合计 ${value * count}`} aria-hidden="true">{Array.from({ length: visible }, (_, i) => <span key={i} className={'th-chip th-chip-' + value} style={{ bottom: `${2 + i * 2.4}px` }}>{i === visible - 1 ? value : ''}</span>)}<span className="th-chip-count">×{count}</span></span>;
        }) : <span className="th-no-chips">0</span>}</div>;
}
// A carried bet is one pinched stack, not a spread of bank columns on an open palm.
export function HeldChips({amount}:{amount:number}){
 const chips=chipBreakdown(amount),visible=chips.slice(0,6);
 return <div className="presence-held-stack" data-grip-stack-anchor="center" style={{transform:'translateY('+((visible.length-1)*1.35)+'px)'}} role="img" aria-label={`手中一叠筹码，合计 ${amount}`} title={`${chips.length}枚筹码，合计${amount}`}>
 {visible.map((value:number,i:number)=><span key={i} className={'th-chip th-chip-'+value} style={{bottom:3+i*2.7}}>{i===visible.length-1?value:''}</span>)}
 {chips.length>6&&<small>×{chips.length}</small>}
 </div>;
}
