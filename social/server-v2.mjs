import {nextComputerNumber} from '../server/computer-numbers.mjs';
import {roleList as oldRoleList} from './engine-v20.mjs';
import{createVoiceSession}from'./voice-session.mjs';
import{prepareNewSeating}from'../server/room-membership.mjs';import{DatabaseSync}from'node:sqlite';import{randomBytes,createHash,timingSafeEqual}from'node:crypto';import{join}from'node:path';import{CATALOG,ROLE_NAMES,ROLE_OPTIONS,TEST_BOTS_ENABLED,isWordTable,create,advance,tick,view,canSpeak,voiceChannel,roleList,validatePreset,botAction,fastForward,recommendedRoles,upgradeWordsPreset,CUSTOM_COUNT_GAMES}from'./engine.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}}),check=(ok,text,status=400)=>{if(!ok)throw Object.assign(Error(text),{status});},hash=t=>createHash('sha256').update(t).digest('hex'),secret=()=>randomBytes(32).toString('hex'),name=n=>{check(typeof n==='string'&&n.trim().length>0&&n.trim().length<=24,'昵称需为1–24字');return n.trim();};
export function createSocialRouter(dataDir){const db=new DatabaseSync(join(dataDir,'social.sqlite'));db.exec('PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS social_rooms(code TEXT PRIMARY KEY, body TEXT NOT NULL,updated INTEGER NOT NULL)');const get=db.prepare('SELECT body FROM social_rooms WHERE code=?'),put=db.prepare('INSERT OR REPLACE INTO social_rooms(code,body,updated) VALUES(?,?,?)'),voices=new Map(),voiceState=createVoiceSession();const save=r=>put.run(r.code,JSON.stringify(r),Date.now());
 const defaultPreset=kind=>({count:0,variant:kind==='werewolf'?'standard12':'classic',teamVote:'named',sheriff:true,roles:null,testMode:false,mayorCanSpeak:false});
 const required=(kind,variant)=>CATALOG[kind].variantMinimums?.[variant]??CATALOG[kind].min;
 const previewCount=(kind,preset,seats)=>preset.count||(preset.variant==='custom'&&Object.values(preset.roles??{}).reduce((sum,n)=>sum+n,0))||Math.max(required(kind,preset.variant),seats);
 function roomView(r,id){
  const n=previewCount(r.kind,r.preset,r.seats.length);
  const game=r.game?view(r.game,id):null;
  const historical=r.kind==='werewords'&&r.game&&!r.game.wordsVersion;
  const preset=r.kind==='werewords'&&!r.game?upgradeWordsPreset(r.preset,n):r.preset;
  if(game){
   game.voiceChannel=voiceChannel(r.game,id);
   // Some legacy social projections omit this public per-match timestamp.
   // Replays need the same identity for every seat to safely set readiness.
   if(Number.isSafeInteger(r.game.createdAt))game.createdAt=r.game.createdAt;
  }
  const ownTestRole=!game&&preset.testMode?r.seats.find(p=>p.id===id)?.testRole??null:null;
  return{code:r.code,kind:r.kind,host:r.host,myId:id,version:r.version,preset:{...defaultPreset(r.kind),...preset},
    seats:r.seats.map(({id,name,ai})=>({id,name,ai:!!ai})),testRole:ownTestRole,game,messages:(r.messages??[]).filter(m=>m.channel!=='wolves'||game?.wolfChat),
    catalog:{...CATALOG[r.kind],roleOptions:historical?ROLE_OPTIONS[r.kind].filter(role=>role!=='mayor'):ROLE_OPTIONS[r.kind],roleNames:ROLE_NAMES,testBotsAvailable:TEST_BOTS_ENABLED,
      ...(!game?{recommendedRoles:recommendedRoles(r.kind)}:{})},
    roles:r.game?.wordsVersion?r.game.players.map(p=>p.role).sort():(historical?oldRoleList:roleList)(r.kind,preset.count||n,preset.variant,preset.roles),
    annotationKey:r.code+':'+(r.game?.createdAt??'lobby'),voice:voiceState.view(r,id)};
 }
 function bots(r,now,force=false){let changed=false;if(r.game&&tick(r.game,now))changed=true;if(!r.preset.testMode||!r.game||r.game.phase==='finished')return changed;if(!force&&now<(r.nextTestBotAt??0))return changed;let remaining=force?24:3;
  while(remaining--){let moved=false;for(const s of r.seats.filter(s=>s.ai&&!s.tokenHash)){const v=view(r.game,s.id),action=botAction(v,s.id);if(!action||!force&&action.type==='end-speech')continue;advance(r.game,s.id,action,r.host,now);moved=changed=true;if(action.type==='end-speech'){r.messages.push({id:s.id,name:s.name,text:'【界面测试】我会结合公开发言和投票继续判断。',at:now});r.messages=r.messages.slice(-80);}break;}if(!moved)break;}
  r.nextTestBotAt=now+600;return changed;
 }
 async function handle(request){try{const u=new URL(request.url),parts=u.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3];if(!code&&request.method==='GET')return json(CATALOG);let b={};if(request.method==='POST'){check((request.headers.get('content-type')??'').startsWith('application/json'),'需要JSON请求',415);check(!request.headers.get('origin')||request.headers.get('origin')===u.origin,'不接受跨站写入',403);const text=await request.text();check(text.length<=70000,'请求过大',413);try{b=JSON.parse(text);}catch{check(false,'JSON格式无效');}check(b&&typeof b==='object'&&!Array.isArray(b),'无效请求');}
  if(!code&&request.method==='POST'){check(CATALOG[b.kind],'没有这款游戏');const token=secret(),id=randomBytes(12).toString('hex'),r={code:'SO'+randomBytes(3).toString('hex').toUpperCase(),kind:b.kind,host:id,version:0,preset:defaultPreset(b.kind),seats:[{id,name:name(b.name),tokenHash:hash(token)}],messages:[],game:null};check(!get.get(r.code),'请重新创建房间',409);save(r);return json({...roomView(r,id),token},201);}
  check(/^SO[A-F0-9]{6}$/.test(code??''),'请输入有效的房间号');const row=get.get(code);check(row,'房间不存在',404);const r=JSON.parse(row.body);check(!r.closed,'房间已解散',404);
  if(op==='join'&&request.method==='POST'){check(!r.game,'开局后不能加入新席位',409);check(r.seats.length<CATALOG[r.kind].max,'本桌已满',409);const token=secret(),s={id:randomBytes(12).toString('hex'),name:name(b.name),tokenHash:hash(token)};r.seats.push(s);r.version++;save(r);return json({...roomView(r,s.id),token});}
  const raw=request.headers.get('authorization')??'';check(/^Bearer (?:[a-f0-9]{48}|[a-f0-9]{64})$/.test(raw),'请使用原席位加入',401);const h=Buffer.from(hash(raw.slice(7)),'hex'),s=r.seats.find(s=>typeof s.tokenHash==='string'&&s.tokenHash.length===64&&timingSafeEqual(h,Buffer.from(s.tokenHash,'hex')));check(s,'席位凭据无效',403);const id=s.id;
  if((request.method==='POST'||op==='voice')&&r.game&&tick(r.game,Date.now())){r.version++;save(r);}
  if(op==='voice-state'&&request.method==='POST')return json(voiceState.update(r,id,b));
  if(op==='voice-remind'&&request.method==='POST')return json(voiceState.reminder(r,id,b));
  if(op==='voice'){const channel=voiceState.channel(r,id);if(request.method==='POST'){check(voiceState.allowed(r,id)&&channel!=='silent','本阶段不能开麦',403);check(!r.game?.rulesVersion&&r.game||b.channel===channel,'语音阶段已改变，未发送旧片段',403);check(typeof b.audio==='string'&&b.audio.length<=45000&&/^[A-Za-z0-9+/=]+$/.test(b.audio)&&['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].includes(b.mime),'无效语音片段');voiceState.packet(r,id,b);const room=voices.get(code)??new Map(),v=room.get(channel)??{seq:0,chunks:[],last:{}};check(Date.now()-(v.last[id]??0)>=500,'发送过快',429);v.last[id]=Date.now();v.chunks.push({seq:++v.seq,id,audio:b.audio,mime:b.mime,at:Date.now()});v.chunks=v.chunks.filter(c=>Date.now()-c.at<15000).slice(-80);room.set(channel,v);voices.set(code,room);return json({seq:v.seq,channel});}const v=voices.get(code)?.get(channel),cursor=u.searchParams.get('channel')===channel?Number(u.searchParams.get('after'))||0:0;return json({channel,seq:v?.seq??0,chunks:channel==='silent'?[]:(v?.chunks??[]).filter(c=>c.seq>cursor&&c.id!==id&&Date.now()-c.at<10000)});}
  if(request.method==='GET'){if(bots(r,Date.now())){r.version++;save(r);}return json(roomView(r,id));}check(request.method==='POST','不支持的方法',405);const parallelWords=isWordTable(r.game)&&op==='action'&&b.actionEpoch===view(r.game,id).actionEpoch&&['volunteer-mayor','ack','select-target','clear-target','confirm-target','target'].includes(b.action?.type);const parallelCheese=r.game?.cheeseFlowVersion===33&&op==='action'&&b.actionEpoch===view(r.game,id).actionEpoch&&['roll-dice','choose-wake'].includes(b.action?.type);const parallelVote=parallelWords||parallelCheese||r.game?.ballotVersion===10&&r.game?.sharedBallot&&op==='action'&&b.actionEpoch===view(r.game,id).actionEpoch&&['select-target','clear-target','confirm-target','target','vote','quest','signup','withdraw'].includes(b.action?.type)||r.game?.interactionVersion===9&&op==='action'&&b.actionEpoch===view(r.game,id).actionEpoch&&['arm-skill','cancel-skill','select-target','confirm-target','clear-target','witch-heal','witch-poison-select','witch-poison-confirm'].includes(b.action?.type)||r.game?.presentationVersion===3&&op==='action'&&b.actionEpoch===view(r.game,id).actionEpoch&&['team-vote','quest-vote','day-vote','election-vote','election-signup','accuse','word-vote','reveal','word-reveal'].includes(r.game.phase)&&['vote','quest','target','signup','ack'].includes(b.action?.type);check(Number.isSafeInteger(b.version)&&b.version>=0&&(b.version===r.version||b.version<r.version&&parallelVote),'房间已更新，请同步后重试',409);
  if(op==='configure'){check(r.host===id&&!r.game,'仅房主可在开局前配置',403);const preset={...defaultPreset(r.kind),...r.preset,...b};delete preset.version;delete preset.requestId;check(Number.isInteger(preset.count)&&(preset.count===0||preset.count>=CATALOG[r.kind].min&&preset.count<=CATALOG[r.kind].max),'版型人数无效');check(typeof preset.testMode==='boolean'&&(!preset.testMode||TEST_BOTS_ENABLED),'测试模式未开放');validatePreset(r.kind,preset,previewCount(r.kind,preset,r.seats.length));r.preset={count:preset.count,variant:preset.variant,teamVote:preset.teamVote,sheriff:preset.sheriff!==false,roles:preset.variant==='custom'?preset.roles:null,testMode:preset.testMode,mayorCanSpeak:r.kind==='werewords'&&preset.mayorCanSpeak===true};if(!preset.testMode)r.seats=r.seats.filter(s=>s.tokenHash);const deck=preset.testMode?roleList(r.kind,previewCount(r.kind,preset,r.seats.length),preset.variant,preset.roles):[];r.seats.forEach(s=>{if(!deck.includes(s.testRole))delete s.testRole;if(s.id!==r.host)s.ready=false;});}
  else if(op==='test-role'){
   check(!r.game&&r.preset.testMode&&TEST_BOTS_ENABLED,'只能在测试房开局前指定身份',403);
   if(b.role===null)delete s.testRole;
   else{
    const n=previewCount(r.kind,r.preset,r.seats.length);
    const preset=r.kind==='werewords'?upgradeWordsPreset(r.preset,n):r.preset;
    const deck=roleList(r.kind,n,preset.variant,preset.roles);
    check(typeof b.role==='string'&&deck.includes(b.role),'本版型没有这个身份');
    check(r.seats.filter(p=>p.id!==id&&p.testRole===b.role).length<deck.filter(role=>role===b.role).length,'该测试身份已选满',409);
    s.testRole=b.role;
   }
  }
  else if(op==='test-bot'){check(r.host===id&&!r.game,'只有房主可在开局前添加',403);check(TEST_BOTS_ENABLED&&r.preset.testMode,'请先开启临时界面测试模式',403);check(r.seats.length<CATALOG[r.kind].max,'座位已满');r.seats.push({id:randomBytes(12).toString('hex'),name:'测试人机 '+nextComputerNumber(r.seats),ai:true,ready:true});}
  else if(op==='start'){check(r.host===id&&!r.game,'仅房主可开局',403);const n=r.seats.length,c=CATALOG[r.kind];const min=required(r.kind,r.preset.variant);check(n>=min&&n<=c.max,`当前版型至少${min}人才能开局`);if(r.kind==='werewords')r.preset=upgradeWordsPreset(r.preset,r.preset.count||n);if(r.preset.count&&r.preset.count!==n){if(b.adapt!==true)return json({error:`版型为${r.preset.count}人，实到${n}人，请更换版型或补齐座位。`,code:'PRESET_MISMATCH'},409);r.preset.count=n;}validatePreset(r.kind,r.preset,n);prepareNewSeating(r);r.game=create(r.kind,r.seats,r.preset.variant,Date.now(),r.preset);bots(r,Date.now(),true);}
  else if(op==='test-step'){check(r.host===id&&r.preset.testMode&&TEST_BOTS_ENABLED,'仅限临时测试房主',403);check(r.game,'尚未开局');bots(r,Date.now(),true);if(r.game.presentationVersion===3){fastForward(r.game,Date.now());}else if(r.game.deadline){const at=r.game.deadline;tick(r.game,at);if(r.game.deadline>at)r.game.deadline=Date.now()+Math.min(r.game.deadline-at,5000);}bots(r,Date.now(),true);}
  else if(op==='action'){check(r.game,'尚未开局');advance(r.game,id,b.action,r.host);}
  else if(op==='message'){check(false,'语音房间不支持文字交流',403);check(typeof b.text==='string'&&b.text.trim().length>0&&b.text.trim().length<=240,'消息需为1–240字');const wolfChat=r.game&&view(r.game,id).wolfChat;check(!r.game||canSpeak(r.game,id)||wolfChat,'当前请保持安静',403);r.messages.push({id,name:s.name,text:b.text.trim(),at:Date.now(),...(wolfChat?{channel:'wolves'}:{})});r.messages=r.messages.slice(-80);}
  else if(op==='again'){check(r.host===id&&r.game?.phase==='finished','本局结束后由房主再开一局',403);r.game=null;r.messages=[];voices.delete(code);voiceState.clear(code);}
  else if(op==='close'){check(r.host===id,'仅房主可以解散',403);r.closed=true;voices.delete(code);voiceState.clear(code);}else check(false,'没有此操作',404);r.version++;save(r);return json(r.closed?{closed:true,code}:roomView(r,id));
 }catch(e){return json({error:e.message},e.status??400);}}
 function audienceVoice(code,mode,after){
  const channels=voices.get(code),now=Date.now();
  if(!channels)return [];
  return [...channels.entries()].flatMap(([channel,group])=>
   (mode==='god'||['public','lobby'].includes(channel))?
    group.chunks.filter(c=>c.at>=after&&now-c.at<6500).map(c=>({...c,key:channel+':'+c.seq})):[])
   .sort((a,b)=>a.at-b.at).slice(-25);
 }
 return{handle,store:{audienceVoice,async read(code){const row=get.get(code);return row?JSON.parse(row.body):null;},async save(r,expected){const row=get.get(r.code);if(!row||JSON.parse(row.body).version!==expected)return false;save(r);return true;}},close:()=>db.close()};
}
