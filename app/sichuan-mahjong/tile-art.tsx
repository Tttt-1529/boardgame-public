import { TILE_PATTERNS, WAN_NUMERALS } from '../../engine/mahjong/tile-art.mjs';
const suitNames: Record<string, string> = { m: '万', s: '条', p: '筒' };
export function MahjongTile({ value, back = false, small = false, selected = false, disabled = false, onClick, className = '' }: {
    value?: string;
    back?: boolean;
    small?: boolean;
    selected?: boolean;
    disabled?: boolean;
    onClick?: () => void;
    className?: string;
}) {
    const suit = value?.[0] ?? 'm', rank = Number(value?.[1] ?? 1), positions = (TILE_PATTERNS as any)[rank] ?? [], label = back ? '未公开麻将牌' : `${rank}${suitNames[suit]}`;
    const content = back ? <svg viewBox="0 0 60 82" aria-hidden="true"><rect x="5" y="5" width="50" height="72" rx="4" fill="#25896e"/><rect x="10" y="10" width="40" height="62" rx="3" fill="none" stroke="#c4dac1" strokeOpacity=".55"/><path d="M30 23 44 41 30 59 16 41Z" fill="none" stroke="#a9cfb7" strokeWidth="2"/><path d="M20 41H40M30 30V52" stroke="#d3e5c4" strokeWidth="2"/></svg> : <svg viewBox="0 0 60 82" aria-hidden="true">
  {suit === 'm' ? <><text x="30" y="37" textAnchor="middle" fill="#233f40" fontSize="36" fontFamily="KaiTi,STKaiti,serif" fontWeight="800">{WAN_NUMERALS[rank - 1]}</text><text x="30" y="70" textAnchor="middle" fill="#b43f37" fontSize="31" fontFamily="KaiTi,STKaiti,serif" fontWeight="800">萬</text></> : suit === 'p' ? positions.map(([x, y]: number[], i: number) => <g key={i}><circle cx={x} cy={y} r={rank === 1 ? 23 : rank <= 4 ? 10 : 7.1} fill={rank === 1 ? '#316aa1' : i % 3 === 1 ? '#b94942' : '#2c705a'}/><circle cx={x} cy={y} r={rank === 1 ? 17 : rank <= 4 ? 7 : 4.8} fill="#f9f5df"/><circle cx={x} cy={y} r={rank === 1 ? 11 : rank <= 4 ? 3.7 : 2.5} fill={rank === 1 ? '#bd4b42' : '#315b85'}/>{rank === 1 && <path d="M30 26V54M16 40H44M20 30 40 50M20 50 40 30" stroke="#e8d6a3" strokeWidth="1.7"/>}</g>) : rank === 1 ? <g><path d="M16 64Q12 42 31 30Q49 40 45 62L32 74Z" fill="#278266"/><path d="M29 35Q24 18 31 12Q40 12 39 23L36 38Z" fill="#315678"/><path d="M37 17 47 21 37 23" fill="#b44d3e"/><circle cx="34" cy="17" r="1.4" fill="white"/><path d="M19 53 31 40 42 55M20 60 31 48 40 64M27 67 31 56 35 68" fill="none" stroke="#e6d8a0" strokeWidth="2"/></g> : positions.map(([x, y]: number[], i: number) => <g key={i} transform={`translate(${x} ${y})`}><path d="M-4-7Q0-10 4-7L3 7Q0 10-3 7Z" fill={rank >= 5 && i === Math.floor(rank / 2) ? '#b94639' : '#236f51'}/><path d="M-5-6H5M-5 5H5M0-4V3" stroke={rank >= 5 && i === Math.floor(rank / 2) ? '#a03930' : '#1e684b'} strokeWidth="2.5"/></g>)}
 </svg>;
    const classes = ['mj-tile', back ? 'tile-back' : 'tile-face', small ? 'tile-small' : '', selected ? 'tile-selected' : '', className].filter(Boolean).join(' ');
    return onClick ? <button type="button" className={classes} disabled={disabled} aria-label={label} aria-pressed={selected} title={label} onClick={onClick}>{content}</button> : <span className={classes} role="img" aria-label={label}>{content}</span>;
}
