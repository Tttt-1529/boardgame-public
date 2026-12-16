'use client';
import {useEffect,useState} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import {savedSessions,sessionKey,roomEndpoint,forgetSession} from './player-profile';
import {isTableGame,tableRoomSummary} from '../public/table-entry.mjs';
const titles:Record<string,string>={'power-grid':'电力公司',holdem:'德州扑克','island-trade':'群岛商路',splendor:'璀璨宝石','exploding-kittens':'拆弹猫'};
export function RoomHistory({game,onClose}:{game:string;onClose:()=>void}){
 const table=isTableGame(game);
 const [rows,setRows]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[confirm,setConfirm]=useState<any>(null),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let alive=true;setLoading(true);setError('');void Promise.all(savedSessions(game).map(async s=>{try{
  const res=await fetch(roomEndpoint(game)+'/'+s.code,{headers:{Authorization:'Bearer '+s.token},cache:'no-store',signal:AbortSignal.timeout(3500)});
  if([403,404].includes(res.status)){
   if(table)return null;
   const publicRes=await fetch('/api/replays/'+s.code,{cache:'no-store',signal:AbortSignal.timeout(3500)});
   if([403,404].includes(publicRes.status))return null;
   if(!publicRes.ok)throw new Error();
   const publicRow:any=await publicRes.json();return {...publicRow,publicOnly:true,session:s};
  }
  if(!res.ok)throw new Error();const r:any=await res.json();return {...r,session:s};
 }catch{return {code:s.code,unavailable:true,session:s};}})).then(items=>{if(alive){setRows(items.filter(Boolean));setLoading(false);}});return()=>{alive=false;};},[game,retry,table]);
 function enter(row:any){if(!table)localStorage.setItem(sessionKey(game)+'-session',JSON.stringify(row.session));location.assign('/'+game+'?room='+encodeURIComponent(row.code));}
 async function closeRoom(){const row=confirm;setBusy(true);setError('');try{const res=await fetch(roomEndpoint(game)+'/'+row.code+'/close',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+row.session.token},body:JSON.stringify({version:row.version,requestId:crypto.randomUUID()})}),data:any=await res.json();if(!res.ok)throw new Error(data.error??'解散失败');forgetSession(game,row.code);setRows(old=>old.filter(r=>r.code!==row.code));setConfirm(null);}catch(e:any){setError(e.message);setConfirm(null);setRetry(n=>n+1);}finally{setBusy(false);}}
 return <><Dialog open onOpenChange={v=>{if(!v&&!busy)onClose();}}><DialogContent className="history-dialog"><DialogTitle>{titles[game]??'快餐连锁大亨'} · {table?'历史对局':'历史对局与复盘'}</DialogTitle><DialogDescription>{table?'显示持有有效凭据的好友房；7天无活动后过期。可继续原席位，结束后可查看结算；本机存档仍在游戏内单独保留。':'显示持有有效凭据的对局。结束后保留一天；进入复盘后可保存，保存后不自动过期。'}</DialogDescription>{loading?<p>正在核对历史对局…</p>:<div className="history-list">{!rows.length&&<p>暂时没有可恢复的对局。</p>}{rows.map(row=><article key={row.code}><div><b>房间 {row.roomHub?.number??row.session?.number??row.code}</b><p>{row.unavailable?'暂时无法读取，请重试':table?tableRoomSummary(game,row):`${row.game?(game==='holdem'?'第 '+row.game.hand+' 手':'第 '+row.game.round+' 轮'):'等待开局'} · ${row.seats.length} 位玩家 · ${!row.publicOnly&&row.host===row.myId?'你是房主':'玩家'}`}</p></div><button disabled={busy||row.unavailable} onClick={()=>!table&&(row.publicOnly||row.game?.phase==='finished')?location.assign('/replay?room='+row.code):enter(row)}>{table?(row.game?.phase==='finished'?'查看结算 / 再来一局':'继续对局'):row.publicOnly?'查看已保存复盘':row.game?.phase==='finished'?'查看复盘 / 保存':'继续对局'}</button>{!row.publicOnly&&row.host===row.myId&&<button disabled={busy} onClick={()=>setConfirm(row)}>解散房间</button>}</article>)}</div>}{error&&<p role="alert">{error}</p>}<div className="history-actions"><button onClick={()=>setRetry(n=>n+1)} disabled={loading||busy}>刷新历史</button><a href={'/'+game+'?new=1'}>创建／加入其他房间</a>{table&&<a href={'/'+game+'?local=1'}>本机人机 / 本机存档</a>}</div></DialogContent></Dialog><AlertDialog open={!!confirm} onOpenChange={v=>{if(!v&&!busy)setConfirm(null);}}><AlertDialogContent><AlertDialogTitle>解散房间 {confirm?.roomHub?.number??confirm?.code}？</AlertDialogTitle><AlertDialogDescription>{table?'房间将对所有玩家关闭，之后不能恢复这间房的对局或结算。本机存档不受影响。':'房间将对所有玩家关闭，其他人也不能继续。未保存的房间会关闭。已保存的公开复盘仍会保留；若尚未保存，请先取消并进入复盘保存。'}</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel disabled={busy}>取消</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e=>{e.preventDefault();void closeRoom();}}>确认解散</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>;
}
