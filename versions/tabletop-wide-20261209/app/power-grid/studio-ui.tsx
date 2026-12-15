'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';

const phases=[['auction','竞拍电厂'],['resources','采购燃料'],['building','接入城市'],['bureaucracy','发电结算']];

export function DispatchStrip({round,phase,animating,skip}:{
  round:number;phase:string;animating:boolean;skip:()=>void;
}){
  return <section className="pg-dispatch-strip" aria-label="本轮进度">
    <strong>第 {round} 轮</strong>
    <ol>{phases.map(([key,label])=><li key={key} aria-current={key===phase?'step':undefined}>{label}</li>)}</ol>
    <div className="pg-dispatch-settings">
      {animating&&<button type="button" onClick={skip}>略过演出</button>}

    </div>
  </section>;
}

type Ranking={id:string;powered:number;cities:number;cash:number};
export function GridSettlement({game,complete,children}:{game:{ranking?:Ranking[];winners?:string[];players:{id:string;name:string}[]};complete:boolean;children?:ReactNode}){
  const [dismissed,setDismissed]=useState(false);
  useEffect(()=>{if(!complete)setDismissed(false);},[complete]);
  if(!complete||!game.ranking?.length)return null;
  if(dismissed)return <div className="pg-grid-settlement-entry">{children}</div>;
  return <div className="pg-grid-settlement-entry">
    <section className="pg-grid-settlement pg-grid-settlement-inline" aria-labelledby="pg-settlement-heading">
      <header><h2 id="pg-settlement-heading">终局结算</h2><button type="button" onClick={()=>setDismissed(true)} aria-label="关闭颁奖">×</button></header>
      <table>
        <thead><tr><th scope="col">公司</th><th scope="col">供电</th><th scope="col">已接入</th><th scope="col">现金</th></tr></thead>
        <tbody>{game.ranking.map(row=>{
          const won=game.winners?.includes(row.id);
          return <tr key={row.id} className={won?'grid-winner':undefined} data-result-grid-seat={row.id}>
            <th scope="row">{game.players.find(p=>p.id===row.id)?.name}{won&&<small> ⚡ 获胜</small>}</th>
            <td><strong>{row.powered}</strong></td><td>{row.cities}</td><td>{row.cash}</td>
          </tr>;
        })}</tbody>
      </table>
    </section>
  </div>;
}
