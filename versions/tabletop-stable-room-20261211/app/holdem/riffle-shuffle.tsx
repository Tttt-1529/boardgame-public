'use client';
import type {CSSProperties} from 'react';
import {TableHand} from './dealer-art';
import {Card} from './table-art';
const cardBack = <Card back/>;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const p=clamp(x);return p*p*(3-2*p);};
// A single riffle: split, tilt the inner corners, release alternating leaves,
// push the interleaved halves together, then square. No looping loose packets.
export function RiffleShuffle({elapsed,duration,x,y,width=42,height=58}:{elapsed:number;duration:number;x:number;y:number;width?:number;height?:number}){
 const f=clamp(elapsed/duration),split=ease(f/.22),join=ease((f-.56)/.34),spread=width*.6*split*(1-join),tilt=14*Math.sin(Math.PI*clamp((f-.17)/.7)),release=ease((f-.28)/.44),squared=f>.9;
 return <div className="natural-riffle" data-shuffle-phase={f<.22?'split':f<.72?'riffle':f<.9?'square':'ready'} style={{left:x,top:y,'--riffle-card-width':width+'px','--riffle-card-height':height+'px'} as CSSProperties}>
  {[-1,1].map((side,i)=><div key={side} className="riffle-half" data-packet={i} style={{transform:`translate(${side*spread}px,${-Math.sin(f*Math.PI)*5}px) rotate(${side*tilt}deg)`}}>
   <div className="riffle-hand back" style={{transform:`translate(${side===1?15:-15}px,-7px) rotate(${side===1?-35:35}deg) scaleX(${side===1?1:-1})`}}><TableHand layer="back"/></div>
   <div className="riffle-packet">{Array.from({length:9},(_,j)=>{const p=ease((release-j/20-i/40)*3),inward=side*(1-p)*2;return <i key={j} style={{transform:`translate(${inward}px,${-j*.6+p*(j%2*.45)}px) rotateX(${(1-p)*Math.sin(f*Math.PI)*18}deg)`,zIndex:j*2+i}}>{cardBack}</i>;})}</div>
   <div className="riffle-hand front" style={{transform:`translate(${side===1?15:-15}px,-7px) rotate(${side===1?-35:35}deg) scaleX(${side===1?1:-1})`}}><TableHand layer="front"/></div>
  </div>)}
  {squared&&<div className="riffle-squared">{cardBack}</div>}
 </div>;
}
