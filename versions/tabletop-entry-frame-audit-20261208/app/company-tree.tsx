import{EmployeePortrait}from'./fcm-life/employee-art';
'use client';
import { useState } from 'react';
import { CARDS } from '../engine/catalog.mjs';
import { moveStaff, quickStaff, slottedOrg } from '../engine/interaction.mjs';
import { EmployeeNote } from './rule-reference';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import {sortEmployeeCards} from '../engine/staff-display.mjs';
const C:any=CARDS;

function CompactTree({p,org}:any){
 const label=(id:string)=>{const e=p.employees.find((e:any)=>e.id===id);return <span className="compact-person" title={C[e.kind].name}><EmployeePortrait kind={e.kind} size={22}/><span>{C[e.kind].name}</span></span>;};
 const branches=org.filter((a:any)=>a.parent==='ceo').sort((a:any,b:any)=>a.slot-b.slot);
 return <div className="compact-org" aria-label="公开管理树：从左到右 CEO、直属员工、经理下属"><span className="compact-ceo">CEO</span><div className="compact-branches">{branches.length?branches.map((a:any)=><div className="compact-branch" key={a.id}>{label(a.id)}{org.some((r:any)=>r.parent===a.id)&&<div className="compact-leaves">{org.filter((r:any)=>r.parent===a.id).sort((a:any,b:any)=>a.slot-b.slot).map((r:any)=><div className="compact-leaf" key={r.id}>{label(r.id)}</div>)}</div>}</div>):<p className="muted">暂无在岗员工</p>}</div></div>;
}

export default function CompanyTree({g,p,org=[],onChange,hidden=false,expanded=false,sharedUI,controls}:any){
 const localUI=useState<any>({selected:'',error:'',notice:'',overflow:[],query:''});
 const [ui,setUI]=sharedUI??localUI,{selected,error,notice,overflow,query}=ui;
 const setField=(key:string,value:any)=>setUI((old:any)=>({...old,[key]:value}));
 const setSelected=(v:string)=>setField('selected',v),setError=(v:string)=>setField('error',v),setNotice=(v:string)=>setField('notice',v),setOverflow=(v:string[])=>setField('overflow',v),setQuery=(v:string)=>setField('query',v);
 const editable=!!onChange&&!hidden;
 const visible=hidden?[]:slottedOrg(org).filter((a:any)=>p.employees.some((e:any)=>e.id===a.id&&(editable||g.phase==='restructure'||e.status==='work')));
 const selectedEmployee=p.employees.find((e:any)=>e.id===selected);
 const names=(ids:string[])=>ids.map(id=>{const e=p.employees.find((e:any)=>e.id===id);return C[e.kind].name;}).join('、');
 const change=(operation:()=>any)=>{
  if(!editable)return;
  try{const result=operation();onChange(result.org);setSelected('');setError('');
   const waiting=overflow.filter((id:string)=>!result.org.some((a:any)=>a.id===id));setOverflow([...new Set([...result.overflow,...waiting])]);
   if(result.overflow.length)setQuery('');
   setNotice(result.overflow.length?`空位不足：${names(result.overflow)} 已置顶待安排。${result.reassigned.length?`其余 ${result.reassigned.length} 位已自动补位。`:''}`:result.reassigned.length?`已将 ${result.reassigned.length} 位员工自动分配到空位。`:'');
  }catch(e:any){setError(e.message);setNotice('');}
 };
 const move=(id:string,parent:string,slot=0)=>{if(id)change(()=>moveStaff(g,p,visible,id,parent,slot));};
 const quick=(id:string)=>change(()=>quickStaff(g,p,visible,id));
 const drop=(event:any,parent:string,slot=0)=>{event.preventDefault();event.stopPropagation();move(event.dataTransfer.getData('text/fcm-employee'),parent,slot);};
 const card=(e:any)=>{
  const assigned=visible.some((a:any)=>a.id===e.id),disabled=editable&&(e.status==='busy'||e.virtual);
  return <button key={e.id} type="button" className={`org-card ${selected===e.id?'chosen':''} ${overflow.includes(e.id)&&!assigned?'overflow-card':''}`} draggable={editable&&!disabled} disabled={disabled}
   onDragStart={event=>{event.dataTransfer.setData('text/fcm-employee',e.id);event.dataTransfer.effectAllowed='move';setSelected(e.id);}}
   onClick={()=>editable&&setSelected(e.id===selected?'':e.id)} onDoubleClick={()=>quick(e.id)}
   onContextMenu={event=>{if(editable){event.preventDefault();quick(e.id);}}}
   title={`${C[e.kind].name}${editable?` · 双击或右键${assigned?'下岗':'自动上岗'}`:''}`}>
   <EmployeePortrait kind={e.kind} size={25}/><b>{C[e.kind].name}</b>{editable&&(C[e.kind].slots||overflow.includes(e.id)&&!assigned)&&<small>{C[e.kind].slots?`可带 ${C[e.kind].slots} 人`:''}{overflow.includes(e.id)&&!assigned?' · 待安排':''}</small>}
  </button>;
 };
 const slot=(parent:string,index:number)=>{
  const a=visible.find((a:any)=>a.parent===parent&&a.slot===index),e=p.employees.find((e:any)=>e.id===a?.id);
 return <div className={`org-slot ${e?'filled':'vacant'}`} key={`${parent}-${index}`} aria-label={`${parent==='ceo'?'直属':'下属'}槽 ${index+1}${e?`，${C[e.kind].name}`:'，空槽'}`} onDragOver={ev=>{if(editable){ev.preventDefault();ev.stopPropagation();}}} onDrop={ev=>drop(ev,parent,index)}>
   <span className="org-slot-label">{parent==='ceo'?'直属':'下属'} {index+1}</span>
   {e?card(e):<button type="button" className="org-empty-slot" disabled={!selected} onClick={()=>move(selected,parent,index)} title="先选择员工，再点击此槽；也可以拖放员工">＋ 安排员工</button>}
   {e&&parent==='ceo'&&C[e.kind].slots>0&&<section className="org-manager-children" aria-label={`${C[e.kind].name}的下属槽`}><h4 className="org-manager-heading"><span>下属</span><small>{visible.filter((a:any)=>a.parent===e.id).length} / {C[e.kind].slots}</small></h4><div className="org-report-list">{Array.from({length:C[e.kind].slots},(_,i)=>slot(e.id,i))}</div></section>}
  </div>;
 };
 const pool=sortEmployeeCards(p.employees.filter((e:any)=>e.status!=='busy'&&!visible.some((a:any)=>a.id===e.id)),overflow)
  .filter((e:any)=>`${C[e.kind].name} ${e.id}`.toLowerCase().includes(query.toLowerCase()));
 return <section className={`company-tree ${editable?'editable':'readonly'} ${controls?'with-controls':''}`} aria-label={`${p.name}的公司结构`} style={{'--org-slots':g.ceoSlots} as any}>
  <div className="org-toolbar"><b>{p.name} · 公司结构</b>{!expanded&&<Dialog><DialogTrigger asChild><button type="button" className="mini-button">放大结构树</button></DialogTrigger><DialogContent className={`org-dialog ${editable?'org-dialog-editable':'org-dialog-readonly'}`}><DialogTitle>{p.name} · 公司结构</DialogTitle><DialogDescription>{editable?'双击或右键卡牌快速上下岗；修改后仍需密封提交。':'从左到右为 CEO、直属员工及经理下属。'}</DialogDescription><CompanyTree g={g} p={p} org={org} onChange={onChange} hidden={hidden} expanded sharedUI={[ui,setUI]}/></DialogContent></Dialog>}
   <span>{hidden?'本轮安排保密，全部提交后公开':editable?`已安排 ${visible.length} / ${p.employees.filter((e:any)=>e.status!=='busy').length} 位可安排员工 · 拖放或点击安排，双击 / 右键快速上下岗`:g.phase==='restructure'?'本轮组织草稿 · 仅自己可见':'已公开的在岗结构'}</span>
  </div>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="org-feedback" role="status">{notice}</p>}
  {hidden?<p className="notice">对手本轮的上级关系尚未公开。</p>:editable?<div className={`org-layout ${controls?'has-controls':''}`}>
   <aside className="org-pool" aria-label="沙滩待安排员工" onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,'beach')}><div className="org-pool-tools"><h3>沙滩 · 待安排</h3><small>按职业归类 · 同名相邻</small><input aria-label="查找待安排员工" placeholder="搜索员工姓名" value={query} onChange={e=>setQuery(e.target.value)}/><button type="button" disabled={!selected} onClick={()=>move(selected,'beach')}>移回沙滩</button></div><div className="org-pool-cards">{pool.map(card)}</div>{!pool.length&&<p className="muted">{query?'没有匹配的员工':'已全部安排'}</p>}</aside>
   <section className="org-ceo-stage" aria-label="CEO 与在岗结构"><div className="org-stage-heading"><b>CEO 与在岗结构</b></div><div className="org-scroll"><div className="org-canvas" style={{minWidth:g.ceoSlots*116+24}}><h3 className="org-root"><span>CEO 直属员工</span><small>{g.ceoSlots} 个槽位</small></h3><div className="org-branches" style={{gridTemplateColumns:`repeat(${g.ceoSlots},minmax(110px,154px))`}}>{Array.from({length:g.ceoSlots},(_,i)=>slot('ceo',i))}</div></div></div></section>
   {controls&&<aside className="org-controls">{controls}{selectedEmployee&&<div className="org-selected-detail"><b>{C[selectedEmployee.kind].name}</b><EmployeeNote kind={selectedEmployee.kind}/></div>}</aside>}
  </div>:null}
  {editable&&!controls&&<div className="org-selected-detail">{selectedEmployee?<><b>{C[selectedEmployee.kind].name}</b><EmployeeNote kind={selectedEmployee.kind}/></>:<span className="muted">单击卡牌查看技能；双击或右键快速上下岗。已占用槽可拖放替换。</span>}</div>}
  {!editable&&!hidden&&<section className="org-ceo-stage org-ceo-readonly" aria-label="CEO 与在岗结构"><div className="org-stage-heading"><b>CEO 与在岗结构</b></div><CompactTree p={p} org={visible}/></section>}
  {!editable&&controls&&<aside className="org-controls">{controls}</aside>}
  {!editable&&<div className={`org-roster ${hidden?'':'org-roster-beach'}`}><b>{hidden?'持有员工（当前安排保密）':'沙滩 · 待安排员工'}</b>{sortEmployeeCards(p.employees.filter((e:any)=>e.status!=='busy'&&(hidden||!visible.some((a:any)=>a.id===e.id)))).map(card)}</div>}
  {p.employees.some((e:any)=>e.status==='busy')&&<div className="org-roster"><b>营销 busy（不能安排）</b>{sortEmployeeCards(p.employees.filter((e:any)=>e.status==='busy')).map(card)}</div>}
 </section>;
}
