import{EmployeePortrait}from'./fcm-life/employee-art';
'use client';
import { useId, useState } from 'react';
import { Banknote } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CARDS, promotions, MILESTONES } from '../engine/catalog.mjs';
import { EMPLOYEE_EFFECTS, MILESTONE_RULES } from '../engine/reference.mjs';
const C=CARDS as any,E=EMPLOYEE_EFFECTS as any,M=MILESTONE_RULES as any;
export function EmployeeNote({kind}: {kind:string}){return <p className="employee-effect">{E[kind]}</p>;}
export function SalaryBadge({kind,player}:{kind:string,player:any}){
 const card=C[kind];
 if(!card.salary||(card.group==='marketing'&&player.milestones?.billboard!==undefined))return null;
 const label=`每轮工资 $${card.salary}；在岗、沙滩及营销 busy 员工均需计薪，公司工资折扣在发薪时统一结算。`;
 return <span className="salary-badge" aria-label={label} title={label}><span className="salary-banknotes" aria-hidden="true"><Banknote className="salary-note-back" size={23}/><Banknote className="salary-note-front" size={23}/></span><span>${card.salary}</span></span>;
}
export function MilestoneList({game}:any){return <><p className="reference-hint">某里程碑在同一轮可由多人取得；该轮结束后，移除剩余同名里程碑。效果通常立即生效，延迟生效见下方说明。</p><div className="rules-grid">{Object.entries(MILESTONES).map(([k,label])=>{const owners=game?.players.filter((p:any)=>p.milestones[k]!==undefined);return <div className="rule-card" key={k}><b>{label}</b><p className="milestone-trigger">条件：{M[k].trigger}</p><p>{M[k].effect}</p>{game&&<span className={`milestone-status ${owners?.length?'claimed':''}`}>{owners?.map((p:any)=>p.name).join('、')||(game.closed[k]?'已关闭':'仍可获得')}</span>}</div>;})}</div></>;}
// Same row/column arrangement as the official base rulebook p.5.
const officialLayout:any={
 waitress:[0,0],new_business_developer:[230,0],local_manager:[460,0],regional_manager:[690,0],cfo:[920,0],
 management_trainee:[0,154],junior_vp:[230,154],vice_president:[460,154],senior_vp:[690,154],executive_vp:[920,154],
 pricing_manager:[0,308],luxuries_manager:[230,308],discount_manager:[460,308],
 recruiting_girl:[0,462],recruiting_manager:[460,462],hr_director:[920,462],
 trainer:[0,616],coach:[460,616],guru:[690,616],
 errand_boy:[0,770],cart_operator:[230,770],truck_driver:[460,770],zeppelin_pilot:[690,770],
 marketing_trainee:[0,924],campaign_manager:[230,924],brand_manager:[460,924],brand_director:[690,924],
 kitchen_trainee:[0,1155],burger_cook:[230,1078],burger_chef:[460,1078],pizza_cook:[230,1232],pizza_chef:[460,1232],
};
const groups=[{title:'基础版员工晋升表',nodes:officialLayout}];
const cardColor=(kind:string)=>({management:'#292724',price:'#f39a87',people:'#c1b5b0',buyer:'#a5d575',marketing:'#8fc8cd',kitchen:'#8eae53',service:'#b38acc',expansion:kind==='new_business_developer'?'#b38acc':'#cf3540'} as any)[C[kind].group];
const short=(k:string)=>{const c=C[k];if(c.slots)return `${c.slots} 个下属槽`;if(c.train)return `${c.train} 点培训`;if(c.recruit)return `招聘 ${c.recruit} 人${c.salaryCredit?' / 抵工资':''}`;if(c.produce)return `生产 ${c.produce} ${c.product==='burger'?'个汉堡':c.product==='pizza'?'个披萨':'件食物'}`;if(c.marketing)return `${['','广告牌','邮箱及以下','飞机及以下','广播及以下'][c.marketing]} · ${c.duration} 轮`;if(k==='errand_boy')return '任选 1 份饮料';if(c.drinks)return `每来源 ${c.drinks} 份饮料`;if(c.price)return `单价 ${c.price>0?'+':'−'}$${Math.abs(c.price)}`;return ({waitress:'$3 小费 / 同价择店',new_business_developer:'建住宅 / 花园',local_manager:'开店 · 下轮营业',regional_manager:'开店 / 搬店 · 立即营业',cfo:'晚餐收入 +50%'} as any)[k];};
function CareerContent({stock}:any){
 const [selected,setSelected]=useState('management_trainee'),marker=`career-arrow-${useId().replaceAll(':','')}`;
 return <div className="career-content"><p className="reference-hint">采用官方规则书第 5 页的行列排布。默认完整显示所有晋升分支。每条箭头代表 1 级培训；点击员工查看完整效果，或打开放大图。</p><div className="career-detail" aria-live="polite"><EmployeePortrait kind={selected} size={42}/><b>{C[selected].name}</b><EmployeeNote kind={selected}/><span>{C[selected].entry?'可直接招聘':'须经培训获得'} · {C[selected].salary?`每轮工资 $${C[selected].salary}`:'免工资'}{C[selected].unique?' · x1：每位玩家最多持有 1 张':''}{stock?` · 公共库存 ${stock[selected]}`:''}</span></div>
 {groups.map(group=>{const nodes=group.nodes as any,width=Math.max(...Object.values(nodes).map((v:any)=>v[0]))+192,height=Math.max(...Object.values(nodes).map((v:any)=>v[1]*.85))+120;return <section className="career-group" key={group.title}><h3>{group.title}</h3><div className="career-scroll" tabIndex={0} role="region" aria-label={`${group.title}晋升流程图，自适应宽度`}><div className="career-canvas" style={{width:'100%',height}}><svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true"><defs><marker id={`${marker}-${group.title}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#567a66"/></marker></defs>{Object.entries(nodes).flatMap(([k,v]:any)=>(promotions as any)[k].filter((to:string)=>nodes[to]).map((to:string)=>{const [x,y]=v,[tx,ty]=nodes[to],start=x+188,end=tx-5,middle=(start+end)/2;return <path key={`${k}-${to}`} d={`M ${start} ${y*.85+55} H ${middle} V ${ty*.85+55} H ${end}`} stroke="#567a66" fill="none" strokeWidth="2" markerEnd={`url(#${marker}-${group.title})`}/>;}))}</svg>{Object.entries(nodes).map(([k,[x,y]]:any)=><button key={k} className={`career-node ${selected===k?'selected':''}`} style={{left:`${x/width*100}%`,top:y*.85,width:`${188/width*100}%`,background:cardColor(k)}} onClick={()=>setSelected(k)} aria-pressed={selected===k} title={E[k]}><EmployeePortrait kind={k} size={25}/><b>{C[k].name}</b>{C[k].slots?<strong className="career-slots">{C[k].slots}</strong>:<small>{short(k)}</small>}<span className="career-node-top"><span>{C[k].entry?'可招聘 · 免薪':`工资 $${C[k].salary}`}</span>{C[k].unique&&<i>x1</i>}</span>{stock&&<span className="career-stock">余 {stock[k]}</span>}</button>)}</div></div></section>;})}
 <div className="reference-hint"><b>CEO</b><EmployeeNote kind="ceo"/><p>x1 不是全场永远只有一张：2／3 人局共 1 张，4 人局 2 张，5 人局 3 张；每位玩家最多持有 1 张。新招或刚培训的员工本轮留在沙滩。</p></div></div>;
}
export function CareerMap({stock}:any){return <><div className="reference-toolbar"><span>员工晋升与能力</span><a className="official-chart-link" href="https://boardgamehelpers.com/FoodChainMagnate/Images/FCM_Rules_EN_v3.pdf#page=6" target="_blank" rel="noreferrer">查看官方原图 ↗</a><Dialog><DialogTrigger asChild><button className="mini-button">放大晋升图</button></DialogTrigger><DialogContent className="career-dialog"><DialogTitle>员工晋升流程图</DialogTitle><DialogDescription>基础版 · 官方排布 · 中文交互版 · 直角分支箭头。</DialogDescription><CareerContent stock={stock}/></DialogContent></Dialog></div><CareerContent stock={stock}/></>;}
export function MultiplayerHelp(){return <details className="multiplayer-help"><summary>如何与朋友联机？</summary><ol><li>所有人打开同一个公网网址，无需安装客户端或登录 ChatGPT。</li><li>房主创建房间，将邀请链接或 8 位房间码发给朋友。</li><li>朋友填写餐厅名并加入；到齐后由房主开始。</li></ol><p>房间凭据保存在当前浏览器；刷新可以恢复。网站打不开时，需要检查网络是否能访问这个域名，房间码不能解决网络连接问题。</p></details>;}
