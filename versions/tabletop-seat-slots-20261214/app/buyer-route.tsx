'use client';
import { useEffect, useMemo, useState, useRef } from 'react';
import { buyerPreview, extendBuyerRoute } from '../engine/interaction.mjs';
import { PRODUCT_NAMES } from '../engine/catalog.mjs';
import{ProductIcon}from'./fcm-life/product-art';
const P:any=PRODUCT_NAMES;
export default function BuyerRoute({g,p,employee,restaurant,flight,mapClick,setPlacement,send,busy}:any){
 const [route,setRoute]=useState<number[][]>([]),[error,setError]=useState(''),seen=useRef(mapClick?.seq);
 const action=useMemo(()=>({type:'produce',employee,restaurant,route}),[employee,restaurant,route]);
 const preview=useMemo(()=>buyerPreview(g,p,action),[g,p,action]);
 useEffect(()=>{setPlacement(preview);return ()=>setPlacement(null);},[preview,setPlacement]);
 useEffect(()=>{if(!mapClick||seen.current===mapClick.seq)return;seen.current=mapClick.seq;try{setRoute(extendBuyerRoute(g,p,action,[mapClick.x,mapClick.y]));setError('');}catch(e:any){setError(e.message);}},[mapClick?.seq]);
 return <div className="route-editor"><p className="muted">{flight?'点击地图板块选择飞行目的地，自动连接相邻板块；不能重复经过。':'点击道路目的地，自动沿可达公路连接；可继续点击延长路线。'} 箭头表示行进方向；起点板块为 0，跨入下一板块才加 1。</p><div className="row"><button type="button" disabled={!route.length} onClick={()=>{setRoute(route.slice(0,-1));setError('');}}>撤销一步</button><button type="button" disabled={!route.length} onClick={()=>{setRoute([]);setError('');}}>清空路线</button></div><p className="muted">已跨 {preview.steps.at(-1)??0} / {preview.limit} 个板块 · 已选 {route.length} {flight?'个板块':'个道路格'}</p>{error&&<p className="error" role="alert">{error}</p>}{route.length>0&&<p className={preview.valid?'placement-status valid':'placement-status invalid'}>{preview.valid?<span className="fcm-product-line">{Object.entries(preview.gain??{}).filter(([,v]:any)=>v>0).map(([k,v]:any)=><span key={k} title={P[k]}><ProductIcon kind={k} size={26}/> ×{v}</span>)}{!Object.values(preview.gain??{}).some((v:any)=>v>0)&&'无饮料'}</span>:preview.error}</p>}<button className="primary" disabled={busy||!preview.valid} onClick={()=>send(action)}>确认采购路线</button></div>;
}
