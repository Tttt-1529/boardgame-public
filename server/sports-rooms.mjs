import {nextComputerNumber} from './computer-numbers.mjs';
import {closeVacantRoom,needsImmediateClose} from './room-close.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash, randomBytes, randomInt, timingSafeEqual} from 'node:crypto';
import {COURSES, newCup, draftSeat, draftChoices, draft, dispatchSeat, reserveChoices,
  dispatch, resolveTurn, choosesSkill, nextCourse, canForecast, canReroll, validGuess, revisedTiming, needsRecovery, recoverTurn, automaticManeuver, swapPositions
} from '../public/sports/rally-v33/board-rules.mjs';

const validCode=code=>/^DS[A-F0-9]{8}$/.test(code);
const digest=value=>createHash('sha256').update(value).digest('hex');
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const requireThat=(condition,message,status=400)=>{
  if(!condition)throw Object.assign(new Error(message),{status});
};
const nameOf=value=>(typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,20):'')||'玩家';
const teamIndex=cup=>cup.phase==='draft'?draftSeat(cup):cup.phase==='dispatch'?dispatchSeat(cup):cup.turn;
const TURN_MS=60_000;
const BOT_MS=480;

function shuffled(seats){
  const order=[...seats];
  for(let i=order.length-1;i>0;i--){
    const j=randomInt(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}
function resetClock(game,now){
  game.deadline=now+TURN_MS;
  game.autoAt=now+BOT_MS;
}
function actor(room){
  if(room.game.cup.phase==='result')return room.seats.find(seat=>seat.id===room.host);
  return room.seats[teamIndex(room.game.cup)];
}
function available(cup){
  return cup.phase==='draft'?draftChoices(cup):
    reserveChoices(cup,cup.teams[dispatchSeat(cup)]);
}
function motionTime(events){
  return 450+events.reduce((total,event)=>total+(event.kind==='fx'?310:event.kind==='swap'?620:
    event.style==='walk'?Math.abs(event.to-event.from)*140:Math.max(340,Math.abs(event.to-event.from)*80)),0);
}

export async function createSportsRouter(dataDir,{locked, now=Date.now, die=()=>randomInt(1,7)}){
  const directory=path.join(dataDir,'dice-rally'),rooms=new Map(),broken=new Set();
  const roomFile=code=>path.join(directory,code+'.json');
  try{
    for(const file of await fs.readdir(directory)){
      const code=file.slice(0,-5);
      if(!file.endsWith('.json')||!validCode(code))continue;
      try{
        const bytes=await fs.readFile(roomFile(code));
        const room=JSON.parse(bytes);
        requireThat(room.schema===1&&room.code===code&&room.kind==='sports'&&Array.isArray(room.seats)&&Array.isArray(room.receipts),'存档不完整');
        if(room.game)requireThat(room.game.cup.teams.length===4&&room.seats.length===4,'队伍存档不完整');
        rooms.set(code,room);
      }catch(error){
        broken.add(code);
        console.error('[骰子运动会存档] '+code+' 无法载入，已保留原文件',error.code??error.message);
      }
    }
  }catch(error){if(error.code!=='ENOENT')throw error;}

  async function save(room){
    requireThat(validCode(room.code),'无效房间号');
    await fs.mkdir(directory,{recursive:true});
    const to=roomFile(room.code),temp=to+'.'+randomBytes(6).toString('hex')+'.tmp';
    await fs.writeFile(temp,JSON.stringify(room),{flag:'wx'});
    try{await fs.rename(temp,to);}catch(error){
      await fs.unlink(temp).catch(()=>{});
      throw error;
    }
    rooms.set(room.code,room);
  }
  function human(name,ready){
    const token=randomBytes(24).toString('hex');
    return {token,seat:{id:randomBytes(12).toString('hex'),name:nameOf(name),ai:false,ready,away:false,tokenHash:digest(token)}};
  }
  function computer(room){
    const number=nextComputerNumber(room.seats);
    return {id:randomBytes(12).toString('hex'),name:'电脑 '+number,ai:true,ready:true,away:false};
  }
  function auth(room,request){
    const token=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{48,64})$/)?.[1];
    requireThat(token,'请恢复房间席位',403);
    const hash=Buffer.from(digest(token),'hex');
    const seat=room.seats.find(entry=>entry.tokenHash&&timingSafeEqual(Buffer.from(entry.tokenHash,'hex'),hash));
    requireThat(seat,'请使用原浏览器恢复席位',403);
    return seat;
  }
  function view(room,myId,extra={}){
    const me=room.seats.find(seat=>seat.id===myId);
    const {game}=room;
    return {
      code:room.code,host:room.host,myId,version:room.version,status:room.status,serverTime:now(),game,
      seats:room.seats.map(({tokenHash,...seat})=>seat),
      membership:{lobby:room.status==='lobby',away:me?.away??false,takeover:me?.away?'computer':null},
      ...extra,
    };
  }
  function stageMove(room,result,time,skill=false){
    const game=room.game,cup=game.cup;
    game.motion={
      kind:'move',id:room.version+1,start:time,end:time+motionTime(result.events),
      from:cup,events:result.events,
    };
    game.cup=result.next;
    game.lastMove={
      id:room.version+1,team:result.team,role:cup.teams[result.team].racer,die:game.die,
      skill,rollPower:game.rollPower??null,position:result.position,...(result.maneuver?{maneuver:result.maneuver}:{}),...(result.recovered?{recovered:true}:{}),
    };
    game.die=null;
    game.rollPower=null;
    game.rerolls=0;
  }
  function perform(room,cmd,input,time){
    const game=room.game, cup=game.cup;
    requireThat(game.phase==='playing'&&!game.motion,'上一段动作还在结算',409);
    if(cup.phase==='draft'||cup.phase==='dispatch'){
      requireThat(cmd===(cup.phase==='draft'?'draft':'dispatch')&&available(cup).includes(input.role),'角色已被选走或本场不能上场',409);
      game.cup=cup.phase==='draft'?draft(cup,input.role):dispatch(cup,input.role);
    }else if(cup.phase==='result'){
      requireThat(cmd==='next'&&cup.course+1<COURSES.length,'当前没有下一场',409);
      game.cup=nextCourse(cup);
    }else if(game.action==='roll'){
      requireThat(!needsRecovery(cup),'当前正在起身',409);
      if(cmd==='fixed'||cmd==='swap'){
        let result;
        try{result=cmd==='fixed'?resolveTurn(cup,null):swapPositions(cup,input.target);}catch(error){
          throw Object.assign(new Error(error.message),{status:409});
        }
        stageMove(room,result,time);
        return;
      }
      requireThat(cmd==='roll','当前不能掷骰',409);
      const guess=input.guess??null;
      requireThat(guess===null||validGuess(cup,guess),'当前不能猜骰',409);
      game.rollPower=guess;
      game.rerolls=0;
      game.die=die();
      game.motion={kind:'dice',id:room.version+1,start:time,end:time+820};
      return;
    }else if(cmd==='reroll'){
      requireThat(canReroll(cup,game.die,game.rollPower,game.rerolls??0),'当前不能重掷',409);
      game.rollPower='reroll';
      game.rerolls=(game.rerolls??0)+1;
      game.die=die();
      game.motion={kind:'dice',id:room.version+1,start:time,end:time+820};
      return;
    }else{
      requireThat(cmd==='move'&&typeof input.skill==='boolean','请选择走棋或技能',409);
      let result;
      try{result=resolveTurn(cup,game.die,input.skill,game.rollPower??null);}catch(error){
        throw Object.assign(new Error(error.message),{status:409});
      }
      stageMove(room,result,time,input.skill);
      return;
    }
    game.action='roll';
    game.die=null;
    game.rollPower=null;
    game.rerolls=0;
    resetClock(game,time);
  }
  async function advance(code){
    const current=rooms.get(code);
    if(current?.status!=='playing'||current.game?.phase!=='playing')return;
    const time=now(),old=current.game,seat=actor(current);
    const due=old.motion?time>=old.motion.end:needsRecovery(old.cup)||time>=old.deadline||((seat?.ai||seat?.away||seat?.offline)&&time>=old.autoAt);
    if(!due)return;
    const room=structuredClone(current),game=room.game,cup=game.cup;
    if(game.motion){
      game.action=game.motion.kind==='dice'?'choose':'roll';
      game.motion=null;
      if(cup.over&&cup.course===COURSES.length-1){game.phase='finished';room.status='finished';}
      else resetClock(game,time);
    }else if(cup.phase==='draft'||cup.phase==='dispatch'){
      const ids=available(cup);
      perform(room,cup.phase,{role:ids[randomInt(ids.length)]},time);
    }else if(cup.phase==='result')perform(room,'next',{},time);

    else if(needsRecovery(cup))stageMove(room,recoverTurn(cup),time);
    else if(game.action==='roll'){
      const maneuver=automaticManeuver(cup);
      if(maneuver)perform(room,maneuver.action,maneuver,time);
      else{
        const guess=canForecast(cup)?(revisedTiming(cup)?die():
          cup.teams[cup.turn].position>=7?(randomInt(2)?'odd':'even'):null):null;
        perform(room,'roll',{guess},time);
      }
    }else if(canReroll(cup,game.die,game.rollPower,game.rerolls??0)&&game.die<=2)perform(room,'reroll',{},time);
    else perform(room,'move',{skill:choosesSkill(cup,game.die)},time);
    room.version++;
    await save(room);
  }

  async function parse(request,url){
    if(request.method==='GET')return {};
    requireThat(request.method==='POST','操作方式无效',405);
    const origin=request.headers.get('origin');
    requireThat(!origin||origin===url.origin,'不接受跨站提交',403);
    requireThat(request.headers.get('content-type')?.startsWith('application/json'),'需要 JSON 请求',415);
    const raw=await request.text();
    requireThat(Buffer.byteLength(raw)<8192,'请求过大',413);
    let body;
    try{body=JSON.parse(raw);}catch{requireThat(false,'请求格式无效');}
    requireThat(body&&typeof body==='object'&&!Array.isArray(body),'请求格式无效');
    return body;
  }
  async function handle(request){
    try{
      const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean);
      const [api,kind,code,op]=parts;
      requireThat(api==='api'&&kind==='sports'&&parts.length<=4&&(!code||validCode(code)),'房间或操作不存在',404);
      const body=await parse(request,url);
      return await locked(code??'sports-create',async()=>{
        if(!code){
          requireThat(request.method==='POST','请选择创建房间',405);
          requireThat([...rooms.values()].filter(r=>r.status!=='closed').length<1000,'房间已满，请稍后再试',503);
          const {seat,token}=human(body.name,true);
          let key;
          do{key='DS'+randomBytes(4).toString('hex').toUpperCase();}while(rooms.has(key)||broken.has(key));
          const room={schema:1,kind:'sports',code:key,version:1,status:'lobby',host:seat.id,seats:[seat],game:null,receipts:[]};
          await save(room);
          return reply(view(room,seat.id,{token}),201);
        }
        requireThat(!broken.has(code),'此房间存档暂时无法读取，原存档已保留',503);
        const current=rooms.get(code);
        requireThat(current&&current.status!=='closed','房间不存在或已解散',404);
        const room=structuredClone(current);
        if(op==='join'){
          requireThat(request.method==='POST','操作方式无效',405);
          requireThat(room.status==='lobby'&&room.seats.length<4,'房间已开局或已满',409);
          const {seat,token}=human(body.name,false);
          room.seats.push(seat);room.version++;
          await save(room);
          return reply(view(room,seat.id,{token}));
        }
        const me=auth(room,request);
        if(request.method==='GET'){
          requireThat(!op,'操作不存在',404);
          return reply(view(room,me.id));
        }
        requireThat(/^[\w-]{8,80}$/.test(body.requestId??''),'缺少操作标识');
        const key=digest(JSON.stringify([op,body]));
        const prior=room.receipts.find(row=>row.id===body.requestId&&row.seat===me.id);
        if(prior){
          requireThat(prior.key===key,'操作标识已被使用',409);
          return reply(view(room,me.id));
        }
        const own=['ready','leave','resume'].includes(op)&&Number.isSafeInteger(body.version)&&body.version>0&&body.version<=room.version;
        requireThat(body.version===room.version||own,'房间刚更新，请同步后再试',409);
        const host=room.host===me.id;
        const hostOnly=()=>requireThat(host&&!me.away,'只有房主可以操作',403);
        const lobby=()=>requireThat(room.status==='lobby','本局已开始',409);
        if(op==='add-ai'){
          hostOnly();lobby();
          requireThat(room.seats.length<4,'房间已满',409);
          room.seats.push(computer(room));
        }else if(op==='kick'){
          hostOnly();lobby();
          requireThat(body.target!==me.id&&room.seats.some(s=>s.id===body.target),'请选择要移除的玩家');
          room.seats=room.seats.filter(s=>s.id!==body.target);
        }else if(op==='ready'){
          requireThat(['lobby','finished'].includes(room.status)&&!me.away&&!host,'只有非房主玩家需要准备',409);
          requireThat(typeof body.ready==='boolean','请选择准备状态');
          me.ready=body.ready;
        }else if(op==='start'||op==='rematch'){
          hostOnly();if(op==='start')lobby();else{requireThat(room.status==='finished','请先完成本局',409);room.seats=room.seats.filter(s=>!s.away);}
          requireThat(room.seats.length>=2&&room.seats.every(s=>s.ai||s.id===room.host||s.ready),'等其他玩家准备。也可以添加电脑。',409);
          while(room.seats.length<4)room.seats.push(computer(room));
          room.seats=shuffled(room.seats);
          const cup=newCup(4,body.expandedRoster===true,[2,3,4,5,6].includes(body.skillTiming)?body.skillTiming:0);
          for(const team of cup.teams)team.human=!room.seats[team.id].ai;
          room.game={phase:'playing',cup,die:null,action:'roll',motion:null,lastMove:null};
          resetClock(room.game,now());
          for(const seat of room.seats)seat.ready=!!seat.ai||seat.id===room.host;
          room.status='playing';
        }else if(op==='action'){
          requireThat(room.status==='playing'&&!me.away&&actor(room)?.id===me.id,'还没轮到你的席位',409);
          requireThat(now()<room.game.deadline,'行动时间已到，等待电脑托管',409);
          perform(room,body.action,body,now());
        }else if(op==='leave'){
          if(room.status==='lobby')room.seats=room.seats.filter(s=>s.id!==me.id);
          else me.away=true;
          const present=room.seats.filter(s=>s.tokenHash&&!s.away);
          if(needsImmediateClose(room))closeVacantRoom(room);
          else if(host)room.host=present[0]?.id??null;
        }else if(op==='resume'){
          requireThat(room.status==='playing'||room.status==='finished','当前没有可接回的席位',409);
          me.away=false;
          if(!room.host)room.host=me.id;
        }else requireThat(false,'操作不存在',404);
        room.version++;
        room.receipts=[...room.receipts,{id:body.requestId,seat:me.id,key}].slice(-64);
        await save(room);
        return reply(view(room,me.id,op==='leave'?{left:true}:{}));
      });
    }catch(error){
      if(error.status)return reply({error:error.message},error.status);
      console.error('[骰子运动会房间]',error.code??error.message);
      return reply({error:'房间暂时不可用，请稍后重试'},503);
    }
  }
  return {
    handle, advance,
    activeCodes:()=>[...rooms.values()].filter(r=>r.status==='playing').map(r=>r.code),
    store:{
      async read(code){const room=rooms.get(code);return room?structuredClone(room):null;},
      async save(room,version){
        if(rooms.get(room.code)?.version!==version)return false;
        await save(room);
        return true;
      },
      async remove(code,version){
        if(rooms.get(code)?.version!==version)return false;
        await fs.rm(roomFile(code),{force:true});
        rooms.delete(code);
        return true;
      },
    }
  };
}


