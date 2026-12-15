import {useState} from 'react';
import {TableHand} from '../app/holdem/dealer-art';
import {HeldChips,Card} from '../app/holdem/table-art';
import {ChipGripMask} from '../app/holdem/reference-grip';

// Local-only inspection of the exact layered hand/chips used by PresenceTable.
export function GripInspector({amount=110,gesture='carry'}:{amount?:number;gesture?:'carry'|'fold'|'knock'|'shuffle'}){
 const [angle,setAngle]=useState(gesture==='carry'?-55:gesture==='fold'?-90:0);
 const props={fold:gesture==='fold',knock:gesture==='knock',shuffle:gesture==='shuffle'};
 const pose={left:'40%',top:115,transform:'translate(-50%,-38%) rotate('+angle+'deg)'};
 return <section className="reference-grip-inspector" aria-label="参考手势放大检查">
  <header><h2>{({carry:'握筹码 · 修复拇指接缝',fold:'食指在上、中指在下 · 夹牌待飞',knock:'右手手背 · 弯指敲桌',shuffle:'右手手背 · 扶住牌包'})[gesture]}</h2><p>实际牌桌手势放大3倍检查；握筹码时，用手型裁出被挡住的筹码区域。</p></header>
  <div className="reference-grip-controls"><button aria-pressed={angle===-55} onClick={()=>setAngle(-55)}>参考照片方向</button><button aria-pressed={angle===0} onClick={()=>setAngle(0)}>自己座位方向</button><button aria-pressed={angle===90} onClick={()=>setAngle(90)}>侧席方向</button></div>
  <div className="reference-grip-stage">
   <div className="presence-gripping-hand" style={pose}><TableHand layer="back" {...props}/></div>
   {gesture==='carry'&&<div className="presence-carried-chips" style={{left:'40%',top:115,transform:'translate(-50%,-50%) scale(var(--grip-scale))'}}><ChipGripMask angle={angle}><HeldChips amount={amount}/></ChipGripMask></div>}
   {['fold','shuffle'].includes(gesture)&&<div className={'reference-clamped-cards '+(gesture==='shuffle'?'shuffle-inspector-packet':'')} style={{left:'40%',top:gesture==='shuffle'?109:115,transform:'translate(-50%,-50%) rotate('+angle+'deg) scale(var(--grip-scale))'}}>{gesture==='fold'&&<><Card back/><Card back/></>}</div>}
   {gesture!=='carry'&&<div className="presence-gripping-hand grip-fingers" style={pose}><TableHand layer="front" {...props}/></div>}
  </div>
  <small>这是实际牌桌使用的矢量组件，不是另一套演示手型；下方保留完整牌桌关键帧。</small>
 </section>;
}
