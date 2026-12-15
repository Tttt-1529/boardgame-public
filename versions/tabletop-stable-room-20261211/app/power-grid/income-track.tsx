'use client';
import {PAYMENT} from '../../engine/power-grid/data.mjs';
export function IncomeTrack({player}:{player:any}){const count=Math.min(20,player.powered??0);return <section className="pg-income-track" aria-label="发电城市与收入对照">
 <div className="pg-income-heading"><h3>发电收入</h3><span>供电城市 → 收入</span>{player.powered>0&&<small>上次结算：{player.powered} 城 · {PAYMENT[count]} Elektro</small>}</div>
 <div className="pg-income-cells">{PAYMENT.map((money:number,n:number)=><div key={n} data-income-cities={n} className={player.powered>0&&count===n?'last-income':''} title={`${n===20?'20座及以上':n+'座'}城市供电，收入 ${money} Elektro`}><span>{n}{n===20?'+':''}<small>城</small></span><strong>{money}</strong></div>)}</div>
 </section>;}
