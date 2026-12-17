// The two independently approved add-ons use the same standalone app contract.
export async function composePaired(spec,source,{add,sub,readFile}){
 const {id,tag,header}=spec;
 const folder='public/'+id+'/',web='web/'+id+'/',runtime='runtime/home-addons/'+id+'/';
 const uiName='<input name="name" maxlength="18" required autocomplete="nickname">';
 const nameField='<input name="name" maxlength="24" readonly value="\'+e(window.v79HomeAddon.name)+\'">';
 let ui=source[folder+'app.mjs'].toString();
 if(ui.split(uiName).length!==3)throw Error(id+' 昵称位置不符');
 ui=ui.replaceAll(uiName,()=>nameField);
 ui=sub(ui,"roomPrefix='"+id+"/v2/room/', tabKey='"+id+"/v2/selected'", "roomPrefix='"+id+"/home/v1/'+encodeURIComponent(window.v79HomeAddon.name)+'/room/', tabKey=roomPrefix+'selected'");
 ui=sub(ui,"'"+id+"/v2-seat-writes'","roomPrefix+'seat-writes'");
 ui=ui.replaceAll("'"+id+"/entered'",()=>"(roomPrefix+'entered')");
 ui=sub(ui,'六位房号<input name="code" maxlength="6"','数字房号或旧 '+tag+'- 邀请码<input name="code" maxlength="9"');
 ui=sub(ui,'   const old=rooms(),same=old.find(r=>join&&r.code===code);',`   let actual=code;
   if(join&&/^\\d{6,9}$/.test(code)){
    const response=await fetch('/api/room-hub/resolve?code='+encodeURIComponent(code),{cache:'no-store'});
    const result=await response.json();
    if(!response.ok||result.game!=='${id}')throw Error('请输入本游戏的房号。');
    actual=result.code;
   }else if(join&&/^${tag}-[A-Z2-9]{6}$/.test(code))actual=code.slice(3);
   const old=rooms(),same=old.find(r=>join&&r.code===actual);`);
 ui=sub(ui,"join?'/'+code+'/join'","join?'/'+actual+'/join'");
 ui=sub(ui,"if(!r.ok)throw Object.assign",`if(r.status===401&&r.headers.get('${header}')!=='1')location.assign('/player-login.html?next='+encodeURIComponent(location.pathname+location.search));
 if(!r.ok)throw Object.assign`);
 ui=sub(ui,'migrate();if(rooms().every(t=>stored(t.code)))finishMigration();',`const freshSeat=window.v79HomeAddon.current;
 if(valid(freshSeat)&&freshSeat.code===inviteCode&&!stored(freshSeat.code)){
  if(rooms().length<LIMIT)remember(freshSeat);
  else memory.set(freshSeat.code,freshSeat);
 }`);
 const begin=ui.indexOf("  let v;\n  try{v=await call(withRoom('/'+op),p);"),end=ui.indexOf('  if(stamp===epoch){preview',begin);
 if(begin<0||end<=begin)throw Error(id+' 再开处理锚点不符');
 ui=ui.slice(0,begin)+"  const v=await call(withRoom('/'+op),p);\n"+ui.slice(end);
 ui=sub(ui,"'+snapshot.code+'</span> · '","'+snapshot.roomHub.number+'</span> · '");
 ui=sub(ui,"  const u=new URL(location.origin+folder);u.searchParams.set('room',snapshot.code);", "  const u=new URL('/?room='+snapshot.roomHub.number,location.origin);");
 ui=sub(ui,"catch{set('房号 '+snapshot.code+' · '+u.href);}","catch{set('房号 '+snapshot.roomHub.number+' · '+u.href);}");
 // A valid account seat arriving directly still passes through the existing three-image gate.
 ui=sub(ui,"draw();\nif(get('sessionStorage',","draw();\nif(freshSeat?.code===inviteCode&&inviteCode)loadTheme();\nelse if(get('sessionStorage',");
 add(web+'app.mjs',ui);
 let html=source[folder+'index.html'].toString();
 html=sub(html,'<html lang="zh-CN">','<html lang="zh-CN" data-home-addon="'+id+'">');
 html=sub(html,'<a href="/'+id+'/">','<a href="/" aria-label="返回桌游大全大厅">');
 html=sub(html,'<small>独立玩法</small>','<small>桌游大全联席</small>');
 html=sub(html,'/'+id+'/app.mjs','/'+id+'/home-entry.mjs');
 add(web+'index.html',html);
 add(web+'home-entry.mjs',await readFile(new URL('./home-entry.mjs',import.meta.url)));
 for(const filename of Object.keys(source)){
  if(filename.startsWith(folder)&&!/[\/](app\.mjs|index\.html)$/.test(filename))add(web+filename.slice(folder.length),source[filename]);
 }
 let api=sub(source['server/'+id+'-api.mjs'].toString(),".slice(0,18)",".slice(0,24)");
 api=sub(api,"d.rev>0&&d.rev<old","d.rev>0&&d.rev<old&&d.rev>=(r.players[i].lastAgainRev??0)");
 api=sub(api,'r.players[i].again=d.ready;','r.players[i].again=d.ready;r.players[i].lastAgainRev=old+1;');
 add(runtime+'server/'+id+'-api.mjs',api);
 add(runtime+'server/'+id+'-local.mjs',source['server/'+id+'-local.mjs']);
 add(runtime+folder+'engine.mjs',source[folder+'engine.mjs']);
}
