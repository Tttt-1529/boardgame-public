import {gameRoomCode,validRoomCode} from '../public/room-entry-code.mjs';
import{useGameAwards}from'./game-awards';
import{EmployeePortrait}from'./fcm-life/employee-art';
import RoomMembership,{TableReplayControls} from './room-membership';
import {WaitingRoom} from "./room-waiting";
import {FCMPlayerBar,FCMMarket} from './fcm-players';
'use client';
import {usePlayerProfile} from './player-profile';
import {FCM12_TRIAL_CHOICE} from '../shared/fcm-trial-choice.mjs';
import DinnerAudit from './dinner-audit';
import { useEffect, useMemo, useState, useRef } from 'react';
import { Store, BookOpen, Undo2, ArrowRight, Copy, RefreshCw, Flag, Check, Wallet, Package, Radio } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { CARDS, PRODUCTS, PRODUCT_NAMES, MILESTONES, LEVELS, PHASE_NAMES, WORK_STEPS, STEP_NAMES } from '../engine/catalog.mjs';
import { restaurantOptions } from '../engine/board.mjs';
import { price, wages, validateOrg } from '../engine/game.mjs';
import { canDismissBusy, planPayday, wageBeforeDiscounts } from '../engine/rules/payroll.mjs';
import { autoOrg } from '../engine/ai.mjs';
import Board from './board-view';
import {ProductIcon} from './fcm-life/product-art';
import {skipEmptyWork} from './fcm-life/skip-empty-work.mjs';
import {retryPrivateSetupSubmission} from './fcm-life/private-setup-retry.mjs';
import {useAutomaticPhases} from './fcm-life/use-automatic-phases';
import {useCityLife,CityLifeControls} from './fcm-life/use-city-life';
import { useAIJobs, newerRoom } from './ai-thinking';
import CompanyTree from './company-tree';
import {sortEmployeeCards} from '../engine/staff-display.mjs';
import BuyerRoute from './buyer-route';
import { defaultKeep, nextDevelopmentHouseId, campaignDuration, campaignPermanence, availableTrainers, trainingPanelState, trainingAssignmentValid } from '../engine/interaction.mjs';
import { placementPreview } from '../engine/placement.mjs';
import { EmployeeNote, SalaryBadge, MilestoneList, CareerMap, MultiplayerHelp } from './rule-reference';

type Any=any;
const C=CARDS as Any,P=PRODUCT_NAMES as Any,PH=PHASE_NAMES as Any,MS=MILESTONES as Any,L={...LEVELS,[FCM12_TRIAL_CHOICE.id]:FCM12_TRIAL_CHOICE} as Any;
const colors=['#c74331','#2d7891','#b58b2d','#7661a1','#3b8562'];
// LAN HTTP does not expose randomUUID in every browser; getRandomValues works there.
const requestId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function Pick({value,onChange,options,label}:Any){return <Select value={String(value??'')} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue placeholder="请选择"/></SelectTrigger><SelectContent>{options.map((o:Any)=><SelectItem key={o.value} value={String(o.value)} disabled={o.disabled}>{o.label}</SelectItem>)}</SelectContent></Select>;}
const opts=(items:Any[],label:(i:Any)=>string,value:(i:Any)=>string=(i=>i.id))=>items.map(i=>({value:value(i),label:label(i)}));
const entries=Object.entries(C).filter(([,c]:Any)=>c.entry).map(([value,c]:Any)=>({value,label:c.name}));
function RuleNotice(){return <div className="rule-notice"><BookOpen size={20}/><p><b>正式规则，逐项验证</b><br/>地图已按基础版板块照片转录。广告尺寸已校正；板块与部分牌堆数量仍待实体复核，正式模式暂未开放。</p></div>;}

function PlacementSubmit({g,p,action,label,send,busy,disabled,setPlacement}:Any){
 const signature=JSON.stringify(action);
 const preview=useMemo(()=>placementPreview(g,p,JSON.parse(signature)),[g,p,signature]);
 useEffect(()=>{setPlacement(preview);return ()=>setPlacement(null);},[preview,setPlacement]);
 return <><p className={`placement-status ${preview?.valid?'valid':'invalid'}`} role="status">{preview?.label} · {preview?.valid?'可以放置':preview?.error??'请选择广告片'}</p><button className="primary" disabled={busy||disabled||!preview?.valid} onClick={()=>send(action)}>{label}<ArrowRight size={16}/></button></>;
}
function ActionPanel({g,p,send,autoError,undo,onUndo,busy,selected,setSelected,setPlacement,mapClick,org,setOrg}:Any){
 const [f,setF]=useState<Any>({}),[fire,setFire]=useState<string[]>([]),[keep,setKeep]=useState<Any>(()=>defaultKeep(g,p));
 const update=(k:string,v:Any)=>setF((o:Any)=>({...o,[k]:v}));
 const work=sortEmployeeCards(p.employees.filter((e:Any)=>e.status==='work')),step=WORK_STEPS[g.workStep],mine=g.pendingPlayers.includes(p.id),stock=g.stock;
 const select=(key:string,choices:Any[],fallback?:string)=>{const value=choices.some(o=>String(o.value)===String(f[key]))?f[key]:fallback??choices[0]?.value;return {value,ui:<Pick label={key} value={value} options={choices} onChange={(v:string)=>update(key,v)}/>};};
 const btn=(text:string,action:Any,disabled=false)=>['placeRestaurant','campaign','develop','expand'].includes(action.type)?<PlacementSubmit g={g} p={p} action={action} label={text} send={send} busy={busy} disabled={disabled} setPlacement={setPlacement}/>:<button className="primary" disabled={busy||disabled} onClick={()=>send(action)}>{text}<ArrowRight size={16}/></button>;
 if(!mine&&g.phase==='restructure'&&g.submitted?.includes(p.id))return <div className="action-panel restructure-wait"><h3>重组已密封提交</h3><p>还有 {g.pendingPlayers.length} 位玩家未提交，现在仍可撤回并重新安排。</p><button disabled={busy} onClick={()=>send({type:'withdrawRestructure'})}>撤回重组，继续修改</button><small>最后一位提交后立即公开，届时无法撤回。</small></div>;
 if(!mine&&g.phase!=='finished')return <div className="action-panel"><h3>等待其他餐厅</h3><p className="empty-text">{g.players.filter((o:Any)=>g.pendingPlayers.includes(o.id)).map((o:Any)=>o.name).join('、')} 正在决策。页面会自动同步。</p></div>;
 if(g.phase==='finished')return <div className="action-panel"><Flag/><h2>{g.players.find((o:Any)=>o.id===g.winner)?.name} 获胜</h2><p className="muted">终局结算完成。</p></div>;
 if(g.phase==='setup'){
  const door=select('入口角',[{value:'0',label:'左上'},{value:'1',label:'右上'},{value:'2',label:'左下'},{value:'3',label:'右下'}],'1');
  return <div className="action-panel"><h3>为首家餐厅选址</h3><p className="muted">点击棋盘选择餐厅的左上格，餐厅占 2×2 格。坐标从 0 开始。</p><div className="form-grid"><label>X<input type="number" min="0" max={g.board.width-2} value={selected?.x??0} onChange={e=>setSelected({...selected,x:Number(e.target.value)})}/></label><label>Y<input type="number" min="0" max={g.board.height-2} value={selected?.y??0} onChange={e=>setSelected({...selected,y:Number(e.target.value)})}/></label></div><label>印刷入口{door.ui}</label><button className="mini-button" onClick={()=>{const r=restaurantOptions(g,p,true)[0];if(r){setSelected({x:r.x,y:r.y});update('入口角',String(r.door));}}}>选择一个合法位置</button>{btn('在这里开店',{type:'placeRestaurant',x:selected?.x??0,y:selected?.y??0,door:Number(door.value)})}{!g.setupSecond&&<button className="mini-button" onClick={()=>send({type:'pass'})} disabled={busy}>首轮跳过，稍后选址</button>}</div>;
 }
 if(g.phase==='reserve'){const r=select('储备',[100,200,300].map(v=>({value:String(v),label:`$${v} · 票选 CEO ${v/100+1} 槽`})),'200');return <div className="action-panel"><h3>秘密选择银行储备</h3><p className="muted">第一次银行不足时揭开。其他玩家现在看不到你的选择。</p><label>储备卡{r.ui}</label>{btn('确认储备',{type:'reserve',value:Number(r.value)})}</div>;}
 if(g.phase==='restructure'){
  const valid=validateOrg(g,p,org);
  return <div className="action-panel"><h3>安排本轮公司结构</h3><p className="muted">在上方选择员工，再点目标槽位；也可拖放或双击安排。</p><button className="mini-button" onClick={()=>setOrg(autoOrg(g,p))}>自动安排岗位</button><button className="mini-button" onClick={()=>setOrg([])}>全部移回沙滩</button><p className={valid.valid?'muted':'error'}>{valid.valid?`还有 ${valid.open} 个空槽`:valid.reason}</p>{btn('密封提交组织',{type:'restructure',org},!valid.valid)}</div>;
 }
 if(g.phase==='order')return <div className="action-panel"><h3>选择行动顺位</h3><p className="muted">空槽决定选择优先权，你可以选任意剩余顺位。</p><div className="row">{g.chosenOrder.map((id:string|null,i:number)=><button disabled={!!id||busy} key={i} onClick={()=>send({type:'order',position:i})}>{i+1} {id?'已选':''}</button>)}</div></div>;
 if(['dinner','marketing'].includes(g.phase))return <div className="action-panel" aria-live="polite"><h3>{PH[g.phase]}</h3><p className="muted">正在自动结算…</p>{autoError&&btn('重试结算',{type:'resolve'})}</div>;
 if(g.phase==='payday'){
   const simulated={...p,employees:p.employees.filter((e:Any)=>!fire.includes(e.id))};
   let paydayError='';
   try{planPayday(g,p,fire);}catch(e){paydayError=(e as Error).message;}
   return <div className="action-panel">
     <h3>发薪前调整员工</h3>
     <p className="muted">现金 ${p.cash}，预计支付 ${wages(g,simulated)}。折扣自动使用。</p>
     <p className="muted fcm-payroll-policy">基础版：有工资标记的员工无论在岗或在沙滩都要付薪。在播的带薪人员，只有先解雇其他带薪员工仍付不起时才可解雇，广告照常继续。</p>
     {sortEmployeeCards(p.employees).map((e:Any)=>{
       const selected=fire.includes(e.id),lock=e.status==='busy'&&!selected&&!canDismissBusy(g,simulated,e);
       const due=wageBeforeDiscounts(p,e);
       const wageText=due?'基础工资 $'+due:C[e.kind].salary?'里程碑免薪':'无基础工资';
       return <label className="employee-row" key={e.id} style={{flexDirection:'row'}}>
         <span>{C[e.kind].name}<small> {e.status==='busy'?'营销中':e.status==='work'?'在岗':'沙滩'} · {wageText}</small></span>
         <span className="horizontal"><Checkbox aria-label={'解雇'+C[e.kind].name+' '+e.id} disabled={lock} checked={selected} onCheckedChange={(v:Any)=>setFire(v?[...fire,e.id]:fire.filter(i=>i!==e.id))}/>{lock?'不可解雇':'解雇'}</span>
       </label>;
     })}
     {paydayError&&<p className="error" role="status">{paydayError}</p>}
     {btn('确认解雇并支付工资',{type:'pay',fire},!!paydayError)}
   </div>;
 }
 if(g.phase==='cleanup'){const freezer=p.milestones.freezer!==undefined&&p.milestones.freezer<g.round,total=PRODUCTS.reduce((n,k)=>n+Number(keep[k]??0),0),invalid=total>10||PRODUCTS.some(k=>!Number.isInteger(keep[k]??0)||(keep[k]??0)<0||(keep[k]??0)>p.inventory[k]);return <div className="action-panel"><h3>保留库存</h3><p className="muted">{freezer?'已默认保留全部剩余库存；冰箱最多存 10 件。':'本轮无可用冰箱，库存全部丢弃；首次丢弃可取得冰箱。'}</p>{freezer&&<><p className={total>10?'error':'notice'}>已选择 {total} / 10 件{total>10?`，请删减 ${total-10} 件`:''}</p>{PRODUCTS.map(k=><label key={k}><ProductIcon kind={k} size={25}/> / 持有 {p.inventory[k]}<input type="number" min="0" max={p.inventory[k]} value={keep[k]??0} onChange={e=>setKeep({...keep,[k]:Number(e.target.value)})}/></label>)}</>}{btn('完成清理，进入下轮',{type:'cleanup',keep:freezer?keep:{}},freezer&&invalid)}</div>;}
 if(g.phase!=='work')return null;
 let fields;
 if(step==='recruit'){
  const recruits=[{id:'ceo',name:'CEO',cap:1},...work.filter((e:Any)=>C[e.kind].recruit).map((e:Any)=>({...e,name:C[e.kind].name,cap:C[e.kind].recruit}))].filter((e:Any)=>(p.usage[e.id]??0)<e.cap);
  const recruiter=select('招聘人',opts(recruits,e=>`${e.name} · 剩 ${e.cap-(p.usage[e.id]??0)} 次`)),kind=select('招聘职位',entries.map(o=>({...o,label:`${o.label} · 库存 ${stock[o.value]}`})));
  fields=recruits.length?<><label>招聘人{recruiter.ui}</label><label>入门职位{kind.ui}</label><EmployeeNote kind={String(kind.value)}/>{btn('招聘员工',{type:'recruit',recruiter:recruiter.value,kind:kind.value})}</>:<p className="empty-text">本轮招聘次数已用完。</p>;
 }else if(step==='train'){
  const training=trainingPanelState(g,p,f['受训员工']),{trainees,trainable,employee,plans}=training;
  const trainee={value:employee?.id,ui:<Pick label="受训员工" value={employee?.id} options={trainees.map((e:Any)=>({value:e.id,label:`${C[e.kind].name} ${e.id}${trainable.some((candidate:Any)=>candidate.id===e.id)?'':' · 本轮不可培训'}`,disabled:!trainable.some((candidate:Any)=>candidate.id===e.id)}))} onChange={(id:string)=>update('受训员工',id)}/>};
  const trainers=availableTrainers(p,employee);
  const path=select('晋升路径',plans.map(({path}:Any)=>({value:path.join('|'),label:path.map((k:string)=>C[k].name).join(' → ')})));
  const plan=plans.find(({path:steps}:Any)=>steps.join('|')===path.value),chosen=plan?.path??[],selectionKey=`${employee?.id??''}:${path.value??''}`;
  const saved=f.trainingSelection?.key===selectionKey?f.trainingSelection.ids:null;
  const teacherIds=trainingAssignmentValid(p,employee,chosen,saved)?saved:plan?.trainers??[];
  const teachers=chosen.map((_:string,i:number)=>{
   const options=trainers.filter((e:Any)=>p.milestones.salary20!==undefined?teacherIds.filter((id:string,j:number)=>j!==i&&id===e.id).length<e.remaining:e.remaining>=chosen.length)
    .map((e:Any)=>({value:e.id,label:`${C[e.kind].name} ${e.id} · 余 ${e.remaining} 点`}));
   return <label key={i}>第 {i+1} 级培训者<Pick label={`第 ${i+1} 级培训者`} value={teacherIds[i]} options={options} onChange={(id:string)=>update('trainingSelection',{key:selectionKey,ids:p.milestones.salary20!==undefined?teacherIds.map((old:string,j:number)=>j===i?id:old):Array(chosen.length).fill(id)})}/></label>;
  });
  const trainingEmpty:Any={'no-trainers':'没有在岗培训者，请在重组时安排培训人员。',exhausted:'本轮培训点数已全部用完。','no-trainees':'没有沙滩受训员工。','no-paths':'仍有培训点数，但当前沙滩员工均没有本轮可完成、且目标卡仍有库存的晋升路线。'};
  fields=<><p className="muted">{training.trainers.length} 位可用培训者 · 剩余 {training.remaining} 点</p>{trainees.length>0&&<label>受训员工{trainee.ui}</label>}{plans.length?<>{employee&&<EmployeeNote kind={employee.kind}/>}<label>晋升路径{path.ui}</label>{teachers}{btn('执行培训',{type:'train',employee:trainee.value,path:chosen,trainers:teacherIds},!trainingAssignmentValid(p,employee,chosen,teacherIds))}</>:<p className="empty-text">{trainingEmpty[training.status]}</p>}</>;
 }else if(step==='campaign'){
  const marketers=work.filter((e:Any)=>C[e.kind].marketing),employeeChoices=opts(marketers,e=>`${C[e.kind].name} ${e.id}`);
  const employeeId=employeeChoices.some((o:Any)=>o.value===f['营销人员'])?f['营销人员']:employeeChoices[0]?.value;
  const employee={value:employeeId,ui:<Pick label="营销人员" value={employeeId} options={employeeChoices} onChange={(v:string)=>setF((old:Any)=>({...old,'营销人员':v,duration:undefined,durationEmployee:undefined}))}/>},e=marketers.find((e:Any)=>e.id===employee.value);
  const media=g.marketingSupply.filter((m:Any)=>!g.campaigns.some((c:Any)=>c.id===m.id)&&({billboard:1,mailbox:2,airplane:3,radio:4} as Any)[m.kind]<=(e?C[e.kind].marketing:0));
  const kindNames:Any={billboard:'广告牌',mailbox:'邮箱',airplane:'飞机',radio:'广播'},medium=select('广告片',media.map((m:Any)=>({value:String(m.id),label:`${m.id} 号 ${kindNames[m.kind]} · ${m.kind==='airplane'?`覆盖 ${m.w} 行/列`:`${m.w}×${m.h}`}`}))),m=media.find((m:Any)=>String(m.id)===medium.value),product=select('宣传商品',PRODUCTS.map(k=>({value:k,label:<span title={P[k]}><ProductIcon kind={k} size={25}/><span className="sr-only">{P[k]}</span></span>}))),axis=select('飞行方向',[{value:'row',label:'覆盖横行'},{value:'column',label:'覆盖竖列'}]);
  const permanence=campaignPermanence(g,p,m),permanent=permanence!=='finite',duration=campaignDuration(e?C[e.kind]:null,f.duration,f.durationEmployee,employee.value,permanent);
  const durationNote=permanence==='owned'?'你已获得首次广告牌里程碑，广告永久生效。':permanence==='on-placement'?'你尚未拥有该里程碑；本次广告牌成功放置后立即获得，这块广告也永久生效。':m?.kind==='billboard'&&g.closed.billboard?'首次广告牌里程碑已关闭；这块广告按所选轮数结束。':`轮数上限由${e?C[e.kind].name:'营销人员'}决定，邮箱等广告片不另限制轮数。`;
  fields=marketers.length?<><label>营销人员{employee.ui}</label>{e&&<EmployeeNote kind={e.kind}/>}<label>广告片{medium.ui}</label><label>宣传商品{product.ui}</label><label>持续轮数{permanent?<input type="text" aria-label="持续轮数：永久生效" value="∞" disabled style={{background:'#e8ece7',color:'#68776c',cursor:'not-allowed'}}/>:<input type="number" min="1" max={e?C[e.kind].duration:1} value={duration} onChange={ev=>setF((old:Any)=>({...old,duration:Number(ev.target.value),durationEmployee:employee.value}))}/>}</label><p className="muted">{durationNote}</p>{m?.kind==='airplane'?<><label>方向{axis.ui}</label><label>起始行 / 列<input type="number" min="0" max={(axis.value==='row'?g.board.height:g.board.width)-(m?.w??1)} value={axis.value==='row'?selected.y:selected.x} onChange={ev=>setSelected({...selected,[axis.value==='row'?'y':'x']:Number(ev.target.value)})}/></label><p className="muted">点击棋盘选择起始行 / 列。飞机位于棋盘外，色带显示飞越区域。</p></>:<><p className="muted">点击棋盘选择左上角：{selected?.x??0}, {selected?.y??0} · 占 {f.rotate?m?.h:m?.w}×{f.rotate?m?.w:m?.h} 格</p>{m&&m.w!==m.h&&<label className="horizontal"><Checkbox checked={!!f.rotate} onCheckedChange={v=>update('rotate',v)}/>旋转广告片 90°</label>}</>}{btn('发起营销',{type:'campaign',employee:employee.value,tileId:Number(medium.value),product:product.value,duration,x:selected?.x??0,y:selected?.y??0,axis:axis.value,start:axis.value==='row'?selected.y:selected.x,rotate:!!f.rotate},!m)}</>:<p className="empty-text">没有在岗营销人员。</p>;
 }else if(step==='produce'){
  const producers=work.filter((e:Any)=>(C[e.kind].produce||C[e.kind].drinks)&&!p.usage[e.id]),employee=select('生产员工',opts(producers,e=>`${C[e.kind].name} ${e.id}`)),e=producers.find((e:Any)=>e.id===employee.value),c=e?C[e.kind]:{},products=c.product?[c.product]:c.produce?['burger','pizza']:['soda','beer','lemonade'],product=select('商品',products.map(k=>({value:k,label:P[k]}))),restaurant=select('出发餐厅',opts(p.restaurants.filter((r:Any)=>r.open),r=>`餐厅 ${r.id}`));
  const routeBuyer=c.drinks&&e?.kind!=='errand_boy';
  fields=producers.length?<><label>生产 / 采购员工{employee.ui}</label>{e&&<EmployeeNote kind={e.kind}/>} {!routeBuyer?<><label>商品{product.ui}</label>{btn('执行生产',{type:'produce',employee:employee.value,product:product.value})}</>:<><label>出发餐厅{restaurant.ui}</label><BuyerRoute key={`${employee.value}:${restaurant.value}`} g={g} p={p} employee={employee.value} restaurant={restaurant.value} flight={c.flight} mapClick={mapClick} setPlacement={setPlacement} send={send} busy={busy}/></>}</>:<p className="empty-text">没有尚未行动的生产 / 采购员工。</p>;
 }else if(step==='develop'){
  const developers=work.filter((e:Any)=>C[e.kind].develop&&!p.usage[e.id]),employee=select('业务开发员',opts(developers,e=>`${C[e.kind].name} ${e.id}`)),mode=select('开发类型',[{value:'house',label:'建新住宅（自带花园）'},{value:'garden',label:'为现有住宅加花园'}]),house=select('现有住宅',g.board.houses.filter((h:Any)=>!h.garden).map((h:Any)=>({value:String(h.id),label:`住宅 ${h.id}`}))),side=select('花园方向',[{value:'north',label:'北侧'},{value:'south',label:'南侧'},{value:'west',label:'西侧'},{value:'east',label:'东侧'}]);
  const availableHouseId=nextDevelopmentHouseId(g.board.houses),houseId=Number.isInteger(f.houseId)&&f.houseId>=21&&f.houseId<=28&&!g.board.houses.some((h:Any)=>h.id===f.houseId)?f.houseId:availableHouseId;
  fields=developers.length?<><label>开发员{employee.ui}</label><label>开发类型{mode.ui}</label>{mode.value==='garden'?<><label>住宅{house.ui}</label><label>花园方向{side.ui}</label></>:<><label>新住宅编号<input type="number" min="21" max="28" value={houseId??''} disabled={houseId===null} onChange={ev=>update('houseId',Number(ev.target.value))}/></label><p className="muted">{houseId===null?'21–28 号住宅已全部使用。':`棋盘所选左上角 ${selected?.x??0}, ${selected?.y??0}，占 ${f.rotate?'3×2':'2×3'} 格。`}</p></>}{btn('执行建设',mode.value==='garden'?{type:'develop',employee:employee.value,houseId:Number(house.value),side:side.value}:{type:'develop',employee:employee.value,x:selected?.x??0,y:selected?.y??0,id:houseId,rotate:!!f.rotate},mode.value==='house'&&houseId===null)}<label className="horizontal"><Checkbox checked={!!f.rotate} onCheckedChange={v=>update('rotate',v)}/>新住宅旋转为 3×2</label></>:<p className="empty-text">没有可用的业务开发员。</p>;
 }else if(step==='restaurant'){
  const managers=work.filter((e:Any)=>C[e.kind].restaurant&&!p.usage[e.id]),employee=select('开店经理',opts(managers,e=>`${C[e.kind].name} ${e.id}`)),door=select('新店入口',[{value:'0',label:'左上'},{value:'1',label:'右上'},{value:'2',label:'左下'},{value:'3',label:'右下'}]),move=select('新增或移动',[{value:'new',label:'新增餐厅'},...p.restaurants.map((r:Any)=>({value:r.id,label:`移动 ${r.id}（需区域经理）`}))]);
  fields=managers.length?<><label>经理{employee.ui}</label><label>新增 / 移动{move.ui}</label><label>印刷入口{door.ui}</label><p className="muted">棋盘所选左上角 {selected?.x??0}, {selected?.y??0}，占 2×2 格。</p>{btn('执行开店 / 移动',{type:'expand',employee:employee.value,x:selected?.x??0,y:selected?.y??0,door:Number(door.value),move:move.value==='new'?undefined:move.value})}</>:<p className="empty-text">没有可用的餐厅经理。</p>;
 }
 return <div className="action-panel"><div className="eyebrow">{g.workStep+1} / 6 · WORKING 9–5</div><h3>{(STEP_NAMES as Any)[step]}</h3><div className="work-undo"><button className="mini-button" disabled={busy||!undo?.available} onClick={onUndo} title={undo?.available?`撤回：${undo.label}`:'当前没有可撤回的操作'}><Undo2 size={16}/>撤回上一步</button>{undo?.available&&<small>上一步：{undo.label}</small>}<p>可连续回退本次营业行动；结束营业后不可撤回。</p></div>{fields}<button className={g.workStep===5?'fcm-end-turn':''} style={{width:'100%',marginTop:15}} disabled={busy} onClick={()=>send({type:'next'})}>{g.workStep===5?'结束回合':`完成此步 → ${(STEP_NAMES as Any)[WORK_STEPS[g.workStep+1]]}`}</button></div>;
}

export default function Play(){
 const {name:profileName}=usePlayerProfile();
 const inviteCode=typeof location==='undefined'?'':new URLSearchParams(location.search).get('room')?.toUpperCase()??'';
 const [joinOpen,setJoinOpen]=useState(()=>validRoomCode(inviteCode));
 const [name,setName]=useState(profileName||'我的餐厅'),[code,setCode]=useState(()=>validRoomCode(inviteCode)?inviteCode:''),[difficulty,setDifficulty]=useState('normal'),[liveRoom,setRoom]=useState<Any>(null),[session,setSession]=useState<Any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false),[selected,setSelected]=useState({x:0,y:0}),[placement,setPlacement]=useState<Any>(null),[mapClick,setMapClick]=useState<Any>(null),[org,setOrg]=useState<Any[]>([]);
 const [transitionRoom,setTransitionRoom]=useState<Any>(null);const room=transitionRoom??liveRoom;
 const selectMapCell=(cell:Any)=>{setSelected(cell);setMapClick((old:Any)=>({...cell,seq:(old?.seq??0)+1}));};
 const inFlight=useRef(false),autoHold=useRef('');
 const liveSession=useRef(session);liveSession.current=session;
 const life=useCityLife(room,session?.token),display=life.game;
 const g=room?.game,p=g?.players.find((p:Any)=>p.id===room.myId),host=room?.host===room?.myId;
 useEffect(()=>{if(g&&p&&g.phase==='restructure')setOrg(g.mySubmission??autoOrg(g,p));},[g?.round,g?.phase,p?.id]);
 useEffect(()=>{const params=new URLSearchParams(location.search),join=params.get('room')?.toUpperCase();if(join)setCode(join);if(params.has('new'))return;try{const saved=join?JSON.parse(localStorage.getItem('fcm-sessions')??'{}')[join]:null;if(saved?.code&&saved?.token)setSession(saved);}catch{}},[]);
 async function load(s=session){if(!s)return;const res=await fetch(`/api/rooms/${s.code}`,{headers:{Authorization:`Bearer ${s.token}`}});const data:Any=await res.json();if(!res.ok)throw new Error(data.error);if(liveSession.current?.token===s.token)setRoom((old:Any)=>newerRoom(old,data));return data;}
 useEffect(()=>{if(!session)return;let alive=true;const poll=async()=>{try{await load(session);}catch(e:Any){if(alive)setError(e.message);}};void poll();const id=setInterval(poll,2500);window.addEventListener('board-room-seat-refresh',poll);return ()=>{alive=false;window.removeEventListener('board-room-seat-refresh',poll);clearInterval(id);};},[session]);
 async function api(op:string,body:Any={},newRoom=false,automatic=false){if(inFlight.current)return null;if(room?.membership?.away&&['action','tick','next','undo','rebuy','message'].includes(op))return;
  inFlight.current=true;setBusy(true);setError('');try{
   const target=newRoom&&op==='join'?await gameRoomCode(code,'food-chain'):'';if(newRoom&&op==='join'){const saved=JSON.parse(localStorage.getItem('fcm-sessions')??'{}')[target];if(saved){setSession(saved);localStorage.setItem('fcm-session',JSON.stringify(saved));await load(saved);return;}}
   const path=newRoom?(op==='join'?`/${target}/join`:''):`/${session.code}/${op}`;
   const id=requestId();
   const post=(version?:number)=>fetch('/api/rooms'+path,{method:'POST',headers:{'Content-Type':'application/json',...(session&&!newRoom?{Authorization:`Bearer ${session.token}`}:{})},body:JSON.stringify(newRoom?body:{...body,version,requestId:id})});
   let res=await post(room?.version),data:Any=await res.json();
   if(res.status===409&&session){
    const latest=await load(session);
    if(!newRoom&&op==='action'&&liveSession.current?.token===session.token&&retryPrivateSetupSubmission(room,latest,body.action)){
     res=await post(latest.version);data=await res.json();
    }
    if(!res.ok&&(op==='tick'||automatic))return null;
   }
   if(!res.ok)throw new Error(data.error??'请求失败');
   if(newRoom){history.replaceState(null,'','/food-chain?room='+data.code);const s={code:data.code,token:data.token};localStorage.setItem('fcm-session',JSON.stringify(s));const saved=JSON.parse(localStorage.getItem('fcm-sessions')??'{}');saved[s.code]=s;localStorage.setItem('fcm-sessions',JSON.stringify(saved));setSession(s);}setRoom((old:Any)=>newerRoom(old,data));return data;
  }catch(e:Any){setError(e.message);return null;}finally{inFlight.current=false;setBusy(false);}
 }
 useAIJobs(liveRoom,session,setRoom,setError);
 useEffect(()=>{const context=(document as Any).modelContext;if(!context?.registerTool)return;const lifecycle=new AbortController();try{void Promise.resolve(context.registerTool({name:'read_food_chain_room',title:'读取我的快餐连锁房间',description:'读取当前玩家有权查看的房间及游戏阶段，不包含对手隐藏信息。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:async(input:Any)=>{if(!input||Object.keys(input).length)throw new Error('此工具不接受参数');if(!session)throw new Error('尚未进入房间');const r=await load();return {code:r.code,version:r.version,phase:r.game?.phase??'lobby',round:r.game?.round,seats:r.seats};}},{signal:lifecycle.signal})).catch(()=>{});}catch{}return ()=>lifecycle.abort();},[session]);
 useGameAwards('food-chain',display,room?.code,!life.playing&&!life.catchingUp);
 const shownPlayer=display?.players.find((x:Any)=>x.id===room?.myId)??p;
 const turnKey=g?`${g.round}:${g.workPlayer}`:'';
 async function advanceEmptyWork(forceFirst=false){
  if(inFlight.current||!session||room?.membership?.away)return;const token=session.token,initial=room;
  inFlight.current=true;setBusy(true);setError('');setTransitionRoom(initial);
  try{const result=await skipEmptyWork(initial,async(current:Any,action:Any)=>{
   const headers={'Content-Type':'application/json',Authorization:'Bearer '+token};const res=await fetch('/api/rooms/'+initial.code+'/action',{method:'POST',headers,body:JSON.stringify({action,version:current.version,requestId:requestId()})});const data:Any=await res.json();
   if(res.status===409){const refresh=await fetch('/api/rooms/'+initial.code,{headers:{Authorization:'Bearer '+token},cache:'no-store'});const updated:Any=await refresh.json();if(!refresh.ok)throw Error(updated.error??'阶段同步失败');return{room:updated,conflict:true};}
   if(!res.ok)throw Error(data.error??'阶段同步失败');return{room:data};
  },{forceFirst,isCurrent:()=>liveSession.current?.token===token,onRoom:(data:Any)=>setRoom((old:Any)=>newerRoom(old,data))});if(liveSession.current?.token===token)setRoom((old:Any)=>newerRoom(old,result.room));
  }catch(e:Any){autoHold.current=turnKey;setError(e.message);}finally{setTransitionRoom(null);inFlight.current=false;setBusy(false);}
 }
 const send=(action:Any)=>{autoHold.current='';return action.type==='next'&&g?.phase==='work'&&g.workStep<5?advanceEmptyWork(true):api('action',{action});};
 const undoAction=()=>{autoHold.current=turnKey;return api('undo');};
 useAutomaticPhases({room,life,busy,paused:autoHold.current===turnKey,act:(action:Any)=>action.type==='next'?advanceEmptyWork(false):api('action',{action},false,true)});
 async function copy(){try{await navigator.clipboard.writeText(`${location.origin}/?room=${room.roomHub?.number??room.code}`);setCopied(true);setTimeout(()=>setCopied(false),2000);}catch{setError(`房间码：${room.roomHub?.number??room.code}。请手动复制。`);}}
 const leave=()=>{localStorage.removeItem('fcm-session');setSession(null);setRoom(null);setError('');};
 const actionKey=g?`${g.round}-${g.phase}-${g.workPlayer}-${g.workStep}`:'';
 return <div className="game-shell"><header className="masthead"><div className="brand"><span className="brand-mark"><Store size={27}/></span><div><span>快餐连锁 · 规则实验室</span></div></div><div className="edition">基础版 / WEB MVP <span>开发场景</span></div></header><RoomMembership room={room} session={session} endpoint="/api/rooms" onRoom={setRoom} onLeave={()=>{liveSession.current=null;localStorage.removeItem('fcm-session');setSession(null);setRoom(null);setError('');}}/>{g?.phase==='finished'&&<TableReplayControls room={room} session={session} endpoint="/api/rooms" onRoom={setRoom} onStart={()=>void api('rematch')} starting={busy}/>} {g&&<FCMPlayerBar g={display} myId={room.myId} org={org}/>}<main data-waiting-workspace={room&&!g?"true":undefined} className={`workspace ${g?.phase==='restructure'&&!life.playing&&!life.catchingUp?'fcm-restructuring':''}`}><aside className="control-panel">{error&&<div className="error" role="alert">{error}</div>}{!room?<><label>你的餐厅<input value={name} onChange={e=>setName(e.target.value)} maxLength={24}/></label><button className="primary" onClick={()=>api('create',{name},true)} disabled={busy}>创建房间<ArrowRight size={18}/></button><details className="room-join" open={joinOpen} onToggle={e=>setJoinOpen(e.currentTarget.open)}><summary>加入房间</summary><form className="join-row" onSubmit={e=>{e.preventDefault();void api('join',{name},true);}}><input aria-label="房间码" placeholder="六位数字房号" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={10}/><button disabled={busy||!validRoomCode(code)}>确认加入</button></form></details><MultiplayerHelp/></>:<><div className="eyebrow">{g?`ROUND ${String(g.round).padStart(2,'0')}`:'INVITE YOUR COMPETITION'}</div><div className="row room-inline-summary" style={{justifyContent:'space-between',margin:'10px 0'}}><h2>房间 {room.roomHub?.number??room.code}</h2><button className="mini-button" aria-label="复制邀请链接" onClick={copy}>{copied?<Check size={16}/>:<Copy size={16}/>}</button></div>{!g?<WaitingRoom game="food-chain" room={room} session={session} endpoint="/api/rooms" onRoom={setRoom} busy={busy} detail={seat=>seat.ai?L[seat.ai]?.name??"电脑":""}>{host&&<><label>电脑难度<Pick value={difficulty} onChange={setDifficulty} options={Object.entries(L).filter(([value])=>value!=='professional12'||room.aiTrialAvailable).map(([value,l]:Any)=>({value,label:`${l.name}${l.available?'':' · 开发中'}`,disabled:!l.available}))}/></label><button disabled={busy||room.seats.length>=5} onClick={()=>api('configure',{addAI:difficulty})}>+ 添加电脑</button><button className="primary" disabled={busy||room.membership?.canStart===false||room.seats.length<2} onClick={()=>api('start')}>开始 <ArrowRight size={16}/></button></>}</WaitingRoom>:<><span className="phase-chip">{PH[display.phase]}</span><div className="stats"><div className="stat"><b>${shownPlayer.cash}</b><span>我的现金</span></div><div className="stat"><b>${price(shownPlayer)}</b><span>当前单价</span></div><div className="stat"><b>${display.bank}</b><span>银行余额</span></div></div>{life.playing||life.catchingUp?<div className="life-action-wait"><span className="life-wait-mark">✦</span><h3>{life.scene?.title??'同步街区…'}</h3></div>:g.phase==='restructure'?null:<ActionPanel key={actionKey} g={g} p={p} send={send} autoError={!!error} undo={room.undo} onUndo={undoAction} busy={busy} selected={selected} setSelected={setSelected} setPlacement={setPlacement} mapClick={mapClick} org={org} setOrg={setOrg}/>}</>}</>}</aside><section className="board-panel">{g?.phase==='restructure'&&error&&<div className="error" role="alert">{error}</div>}{g?.phase==='restructure'&&!life.playing&&!life.catchingUp&&<CompanyTree g={g} p={p} org={org} onChange={g.pendingPlayers.includes(p.id)?setOrg:undefined} controls={<ActionPanel key={actionKey} g={g} p={p} send={send} autoError={!!error} undo={room.undo} onUndo={undoAction} busy={busy} selected={selected} setSelected={setSelected} setPlacement={setPlacement} mapClick={mapClick} org={org} setOrg={setOrg}/>}/>}<div className="board-heading"><div><h2>{g?'城市街区':'下一家餐厅，就在这里'}</h2></div><span className="small-tag">{g?`${g.players.length} 位玩家`:'2–5 位玩家'}</span></div>{g&&<div className="phase-strip">{['restructure','order','work','dinner','payday','marketing','cleanup'].map((s,i)=><span className={display.phase===s?'current':''} key={s}>{i+1} {PH[s]}</span>)}</div>}{g&&<CityLifeControls life={life}/>}<Board game={display} selected={selected} onCell={g&&!life.playing&&!life.catchingUp?selectMapCell:null} placement={life.playing||life.catchingUp?null:placement} scene={life.scene} progress={life.progress}/> {g&&g.marketingGeometryVersion!==2&&<p className="notice">此对局保留旧广告尺寸。新建房间可使用校正后的实体组件尺寸。</p>}{g&&<Tabs defaultValue="company" className="tab-area"><TabsList><TabsTrigger value="company">我的公司</TabsTrigger><TabsTrigger value="demand">市场需求</TabsTrigger><TabsTrigger value="milestones">里程碑</TabsTrigger><TabsTrigger value="careers">晋升图</TabsTrigger></TabsList><TabsContent value="company"><div className="stats">{PRODUCTS.map(k=><div className="stat" key={k}><b style={{fontSize:21}}>{shownPlayer.inventory[k]}</b><span title={P[k]}><ProductIcon kind={k} size={28}/></span></div>)}</div>{shownPlayer.employees.length?sortEmployeeCards(shownPlayer.employees).map((e:Any)=><div className="employee-row" key={e.id}><div className="company-employee-info"><div className="company-employee-heading"><EmployeePortrait kind={e.kind} size={29}/><b>{C[e.kind].name}</b><small>{e.id} {C[e.kind].unique?'x1':''}</small><SalaryBadge kind={e.kind} player={shownPlayer}/></div><EmployeeNote kind={e.kind}/></div><span className="badge">{{work:'在岗',beach:'沙滩',busy:'营销中',available:'待安排'}[e.status as string]??e.status}</span></div>):<p className="empty-text">目前只有 CEO。通过招聘建立你的团队。</p>}<p className="muted">点击顶部玩家卡，查看已公开的工作中与沙滩员工。</p></TabsContent><TabsContent value="demand"><div className="table-scroll"><table><thead><tr><th>住宅</th><th>需求</th><th>花园</th></tr></thead><tbody>{display.board.houses.map((h:Any)=><tr key={h.id}><td>#{h.id}</td><td>{h.demand.length?h.demand.map((k:string,i:number)=><ProductIcon key={i} kind={k} size={25}/>):'—'}</td><td>{h.garden?'有 · 容量5':'无 · 容量3'}</td></tr>)}</tbody></table></div><h3 className="log-title">正在运行的广告</h3>{display.campaigns.map((m:Any)=><div className="card" key={m.id}>#{m.id} <ProductIcon kind={m.product} size={27}/> · {m.eternal?'永久':`剩 ${m.remaining} 轮`}<p>{g.players.find((p:Any)=>p.id===m.owner).name} · {m.kind}</p></div>)}</TabsContent><TabsContent value="milestones"><MilestoneList game={g}/></TabsContent><TabsContent value="careers"><CareerMap stock={g.stock}/></TabsContent></Tabs>}{!g&&<details className="landing-reference"><summary>查看员工晋升与里程碑</summary><Tabs defaultValue="careers"><TabsList><TabsTrigger value="careers">晋升流程图</TabsTrigger><TabsTrigger value="milestones">里程碑效果</TabsTrigger></TabsList><TabsContent value="careers"><CareerMap/></TabsContent><TabsContent value="milestones"><MilestoneList/></TabsContent></Tabs></details>}</section><aside className="info-panel">{g?<><div className="fcm-rivals-title"><Store size={21}/><h2>同城餐厅</h2></div><FCMMarket g={display} myId={room.myId}/><DinnerAudit game={life.playing||life.catchingUp?display:g}/></>:<><div className="eyebrow">FROM THE RULEBOOK</div><h2>经营的七个阶段</h2>{['重组公司','选择顺位','营业行动','晚餐结算','发放工资','营销执行','库存清理'].map((s,i)=><div className="phase-row" key={s}><span>{String(i+1).padStart(2,'0')}</span>{s}</div>)}<div className="mini-note"><Wallet size={21}/><p>银行第二次不足时，<br/>完成晚餐后比现金决胜。</p></div></>}<a href="https://boardgamehelpers.com/FoodChainMagnate/Images/FCM_Rules_EN_v3.pdf" target="_blank" rel="noreferrer">正式规则书 ↗</a></aside>{g&&<details className="game-history fcm-bottom-history"><summary>经营记录</summary><div className="log" aria-live="polite">{[...g.log].reverse().slice(0,35).map((l:Any,i:number)=><div key={i}><span className="badge">T{l.round}</span> {l.text}</div>)}</div></details>}</main></div>;
}
