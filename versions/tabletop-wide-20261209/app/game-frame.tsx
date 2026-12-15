'use client';
import {forwardRef,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react';
type Props={src:string;title:string;className?:string};
export default forwardRef<HTMLIFrameElement,Props>(function GameFrame({src,title,className},ref){
 const frame=useRef<HTMLIFrameElement>(null),cleanup=useRef(()=>{}),[height,setHeight]=useState(640),[ready,setReady]=useState(false);
 useImperativeHandle(ref,()=>frame.current!);
 useEffect(()=>()=>cleanup.current(),[]);
 const loaded=useCallback(()=>{
  cleanup.current();const node=frame.current,doc=node?.contentDocument,child=node?.contentWindow;if(!node||!doc?.body||!child)return;
  let stopped=false,raf=0;doc.documentElement.classList.add('embedded');doc.documentElement.dataset.gameFrame='flow';
  const style=doc.createElement('style');style.textContent=`
   html[data-game-frame=flow],html[data-game-frame=flow] body{height:auto!important;min-height:0!important;overflow-y:hidden!important;scroll-padding:0!important}
   html[data-game-frame=flow] body{display:flow-root}
   .embedded>.topbar,.embedded body>.topbar,.embedded .site-footer{display:none!important}
   .embedded .friend-bar{margin:0 0 12px!important;padding:6px 10px!important}
   .embedded .friend-bar>div:first-child>b{display:block!important}
   .embedded #room-copy,.embedded #room-leave{display:inline-flex!important}
   .embedded #connection-status:empty{display:none}
   .embedded .friend-bar>div:last-child{width:auto;justify-content:flex-end}
   .embedded .control-stack{position:static!important}
   .embedded #app.game-app{padding-bottom:20px!important}
  `;doc.head.appendChild(style);
  const placeDialogs=()=>{const bounds=node.getBoundingClientRect(),top=Math.max(0,-bounds.top)+12,bottom=Math.min(node.clientHeight,window.innerHeight-bounds.top)-12;for(const d of doc.querySelectorAll<HTMLDialogElement>('dialog[open]')){Object.assign(d.style,{position:'fixed',top:top+'px',bottom:'auto',margin:'0 auto',maxHeight:Math.max(140,bottom-top)+'px',overflowY:'auto'});}};
  const measure=()=>{raf=0;if(stopped)return;const next=Math.ceil(doc.body.getBoundingClientRect().height);if(next>0)setHeight(h=>Math.abs(h-next)>1?next:h);placeDialogs();};
  const queue=()=>{if(!raf&&!stopped)raf=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(queue);observer.observe(doc.body);const mutations=new MutationObserver(queue);mutations.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','class']});
  doc.addEventListener('load',queue,true);window.addEventListener('resize',queue);window.addEventListener('scroll',placeDialogs,{passive:true});void doc.fonts?.ready.then(queue);queue();setReady(true);
  cleanup.current=()=>{stopped=true;cancelAnimationFrame(raf);observer.disconnect();mutations.disconnect();doc.removeEventListener('load',queue,true);window.removeEventListener('resize',queue);window.removeEventListener('scroll',placeDialogs);style.remove();};
 },[]);
 function click(id:string){frame.current?.contentDocument?.getElementById(id)?.click();}
 return <section className="game-frame-layout"><header className="game-frame-toolbar"><h1>{title.replace(/牌桌$/,'')}</h1><div><button type="button" disabled={!ready} onClick={()=>click('rules')}>玩法</button><button type="button" disabled={!ready} onClick={()=>click('new')}>新局</button></div></header><iframe ref={frame} onLoad={loaded} className={className} title={title} src={src} scrolling="no" data-auto-height="true" style={{height,minHeight:0,width:'100%',border:0,display:'block'}}/></section>;
});
