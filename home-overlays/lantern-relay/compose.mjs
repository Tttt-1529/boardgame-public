// Only entry / waiting / platform adapter changes. The signed-off original engine stays byte-identical.
export async function composeLantern(source,{add,sub,readFile,join,fixture}){
 const id='lantern-relay', web='web/'+id+'/', api='runtime/home-addons/'+id+'/server/';
 let ui='import {renderMistbanksWaiting as roomWaiting} from "./home-seat.mjs";\n'+source['public/'+id+'/app.mjs'].toString();
 ui=sub(ui,"roomPrefix='lantern-relay/v2/room/', tabKey='lantern-relay/v2/selected'",
  "roomPrefix='lantern-relay/v2/home/'+encodeURIComponent(window.mistbanksHomeProfile)+'/room/', tabKey=roomPrefix+'selected'");
 // Standalone unverified local credentials are not migrated by this overlay, only server-held original account seats.
 ui=sub(ui,'migrate();\nconst list=rooms(),current=',`const initialInvite=(new URLSearchParams(location.search).get('room')??'').toUpperCase();
 const savedInvite=window.mistbanksHomeSeat;
 if(valid(savedInvite)&&savedInvite.code===initialInvite&&!stored(initialInvite)){
  if(rooms().length<LIMIT)remember(savedInvite);
  else memory.set(initialInvite,savedInvite);
 }
 const list=rooms(),current=`);
 ui=sub(ui,'if(list.every(t=>stored(t.code)))finishMigration();','');
 ui=sub(ui,"(current===null?list[0]:list.find(t=>t.code===current))","(initialInvite?list.find(t=>t.code===initialInvite):current===null?list[0]:list.find(t=>t.code===current))");
 const input='<input name="name" type="text" maxlength="18" required autocomplete="nickname">';
 if(ui.split(input).length!==3)throw Error('灯信昵称锚点不符');
 ui=ui.replaceAll(input,()=>'<input name="name" type="text" maxlength="24" readonly value="\'+e(window.mistbanksHomeProfile)+\'">');
 ui=sub(ui,'六位房号<input name="code" minlength="6" maxlength="6" required autocomplete="off" autocapitalize="characters"', '数字房号或旧 LR- 邀请码<input name="code" minlength="6" maxlength="9" required autocomplete="off" autocapitalize="characters" value="\'+e(/^[A-Z2-9]{6}$/.test(initialInvite)?initialInvite:"")+\'"');
 ui=sub(ui,"   const old=rooms(),same=old.find(r=>join&&r.code===code);",`   let actual=code;
   if(join&&/^\\d{6,9}$/.test(code)){
    const response=await fetch('/api/room-hub/resolve?code='+encodeURIComponent(code),{cache:'no-store'}),match=await response.json();
    if(!response.ok||match.game!=='lantern-relay')throw Error('请输入灯信归港的房号。');
    actual=match.code;
   }else if(join&&/^LR-[A-Z2-9]{6}$/.test(code))actual=code.slice(3);
   const old=rooms(),same=old.find(r=>join&&r.code===actual);`);
 ui=sub(ui,"join?'/'+code+'/join'","join?'/'+actual+'/join'");
 const from=ui.indexOf('function waiting(){'),to=ui.indexOf('const glyph=',from);
 if(from<0||to<=from)throw Error('灯信等候界面锚点不符');
 ui=ui.slice(0,from)+"function waiting(){return hero+roomWaiting(snapshot,e,{places:['主湾','外塔'],heading:'灯信等候室',legacy:'LR'});}\n"+ui.slice(to);
 ui=sub(ui,"if(hit.dataset.resume){",`if(hit.dataset.copyInvite!==undefined&&snapshot){
  const code=snapshot.roomHub.number;
  navigator.clipboard?.writeText(code).then(()=>set('已复制邀请房号 '+code),()=>set('请复制房号 '+code));
  if(!navigator.clipboard)set('请复制房号 '+code);
  return;
 }
 if(hit.dataset.resume){`);
 ui=sub(ui,"if(!r.ok)throw Object.assign",`if(r.status===401&&r.headers.get('X-LanternRelay-Api')!=='1')location.assign('/player-login.html?next='+encodeURIComponent(location.pathname+location.search));
 if(!r.ok)throw Object.assign`);
 ui=sub(ui,"+snapshot.code+", "+snapshot.roomHub.number+");
 const retryStart=ui.indexOf('  let v;\n  try{v=await call(withRoom'),retryEnd=ui.indexOf('  if(stamp===epoch){preview',retryStart);
 if(retryStart<0||retryEnd<=retryStart)throw Error('灯信再开重试锚点不符');
 ui=ui.slice(0,retryStart)+"  const v=await call(withRoom('/'+op),p);\n"+ui.slice(retryEnd);
 add(web+'app.mjs',ui);
 let html=source['public/'+id+'/index.html'].toString();
 html=sub(html,'<html lang="zh-CN">','<html lang="zh-CN" data-home-addon="'+id+'">');
 html=sub(html,'href="/lantern-relay/">灯信归港','href="/" aria-label="返回桌游大全大厅">桌游大全 · 灯信归港');
 html=sub(html,'</head>','<link rel="stylesheet" href="/lantern-relay/home-seat.css"></head>');
 html=sub(html,'<div id="stage"></div>', '<section class="card" id="loading-gate" aria-label="资源加载"><img src="/lantern-relay/cover.svg" alt="" width="800" height="360" style="width:100%;height:auto"><h1>灯信归港</h1><p role="status">正在点亮港口的灯塔……</p><progress max="7" value="0" aria-label="主题资源加载进度"></progress><button type="button" hidden>重试加载</button></section><div id="stage"></div>');
 html=sub(html,'/lantern-relay/app.mjs','/lantern-relay/home-entry.mjs');
 add(web+'index.html',html);
 for(const f of ['engine.mjs','mark.svg','style.css'])add(web+f,source['public/'+id+'/'+f]);
 for(const f of ['home-entry.mjs','home-seat.mjs'])add(web+f,await readFile(join(fixture,f)));
 add(web+'home-seat.css',(await readFile(join(fixture,'home-seat.css'))).toString()+`
:root{--p0:#f4c87b;--p1:#85d3d7}.mb-waiting{background:linear-gradient(140deg,#142e3b,#18373d)}.mb-seat{background:#203d47;border-color:#578083}
`);
 add(web+'cover.svg',await readFile(new URL('./cover.svg',import.meta.url)));
 let server=sub(source['server/'+id+'-api.mjs'].toString(),".slice(0,18)",".slice(0,24)");
 server=sub(server,"d.rev>0&&d.rev<old","d.rev>0&&d.rev<old&&d.rev>=(r.players[i].lastAgainRev??0)");
 server=sub(server,'r.players[i].again=d.ready;','r.players[i].again=d.ready;r.players[i].lastAgainRev=old+1;');
 add(api+id+'-api.mjs',server);
 add(api+id+'-local.mjs',source['server/'+id+'-local.mjs']);
 add('runtime/home-addons/'+id+'/public/'+id+'/engine.mjs',source['public/'+id+'/engine.mjs']);
}
