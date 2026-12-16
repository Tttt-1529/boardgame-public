import test from 'node:test';import assert from 'node:assert/strict';import {once} from 'node:events';
import{COLORS,FACTORIES,PENALTIES,MARKER,createGame,fixedColor,fillFactories,legalActions,preview,apply,adjScore,settleRound,goals,publicGame,pickBot}from'../public/glaze-studio/engine.mjs';
import{createServer}from'../server.mjs';
const make=(n=2,seed=162,first=0)=>createGame(Array.from({length:n},(_,i)=>'席'+i),seed,first);
const pick=(source,color,row)=>({kind:'draft',source,color,row});
const l=()=>['blue','yellow','red','dark','cyan'];
const pool=s=>[...s.bag,...s.discard,...s.factories.flat(),...s.center,...s.seats.flatMap(p=>[...p.wall.flat().filter(x=>x!==null),...p.patterns.flat(),...p.floor.filter(x=>x!==MARKER)])];
test('GLZ01–02: 2/3/4人使用5/7/9盘、每盘4片、总共各色20片及斜移墙',()=>{for(const n of [2,3,4]){const s=make(n,2,n-1);assert.equal(s.turn,n-1);assert.equal(s.factories.length,FACTORIES[n]);assert.ok(s.factories.every(f=>f.length===4));assert.equal(pool(s).length,100);for(const color of l())assert.equal(pool(s).filter(x=>x===color).length,20);assert.equal(s.bag.length,100-FACTORIES[n]*4);assert.equal(s.seats.length,n);assert.ok(s.seats.every(p=>p.points===0));}assert.deepEqual(l().map((_,c)=>fixedColor(0,c)),l());assert.deepEqual(l().map((_,c)=>fixedColor(1,c)),['cyan','blue','yellow','red','dark']);});
test('GLZ03–04: 从一个盘整色拿、其它入中央、严格禁止拆分且预览没有副作用',()=>{const s=make();s.factories[0]=['red','blue','red','cyan'];const a=pick(0,'red',0),before=JSON.stringify(s);assert.equal(preview(s,0,a).takes,2);assert.equal(preview(s,0,a).floor,1);assert.equal(JSON.stringify(s),before);assert.equal(preview(s,0,{...a,extra:1}),null);assert.equal(preview(s,1,a),null);apply(s,0,a);assert.deepEqual(s.factories[0],[]);assert.deepEqual(s.center,['blue','cyan']);assert.deepEqual(s.seats[0].patterns[0],['red']);assert.deepEqual(s.seats[0].floor,['red']);});
test('GLZ05–06: 中央先手标记占下一地板格，满时不增加惩罚仍获先手',()=>{const s=make();s.center=['red','red','cyan'];const p=s.seats[0];p.floor=['blue','blue','yellow','dark','cyan','blue'];const d=preview(s,0,pick('center','red',null));assert.equal(d.markerOccupies,true);assert.equal(d.outside,2);assert.equal(d.extraPenalty,3);apply(s,0,pick('center','red',null));assert.equal(p.floor.at(-1),MARKER);assert.equal(s.markerOwner,0);assert.deepEqual(s.center,['cyan']);assert.equal(preview(s,1,pick('center','cyan',3)).marker,false);
 const t=make(),q=t.seats[0];q.floor=Array(7).fill('blue');t.center=['red'];const b=preview(t,0,pick('center','red',1));assert.equal(b.markerOccupies,false);assert.equal(b.extraPenalty,0);apply(t,0,pick('center','red',1));assert.equal(t.markerOwner,0);assert.equal(q.floor.length,7);
});
test('GLZ07: 行不能混色、不能给墙面对应行已有色或满行，可主动整捆落地',()=>{const s=make(),p=s.seats[0];s.factories[0]=['red','red','yellow','dark'];p.wall[4][(2+4)%5]='red';p.patterns[1]=['blue'];p.patterns[0]=['cyan'];for(const r of [0,1,4])assert.equal(preview(s,0,pick(0,'red',r)),null);assert.ok(preview(s,0,pick(0,'red',null)));assert.ok(preview(s,0,pick(0,'red',2)));});
test('GLZ08–10: 铺墙从上到下，下方接到新铺砖；余砖弃置、不满不动；地板后扣，最低0',()=>{const s=make(),p=s.seats[0];s.factories.forEach(f=>f.splice(0));p.patterns[0]=['blue'];p.patterns[1]=['cyan','cyan'];p.patterns[2]=['yellow'];p.floor=['dark','yellow',MARKER];s.markerOwner=0;settleRound(s);assert.equal(p.wall[0][0],'blue');assert.equal(p.wall[1][0],'cyan');assert.deepEqual(p.patterns[2],['yellow']);assert.equal(s.roundResult.seats[0].placed[0].gain,1);assert.equal(s.roundResult.seats[0].placed[1].gain,2);assert.equal(s.roundResult.seats[0].penalty,4);assert.equal(p.points,0);assert.ok(s.discard.includes('cyan'));assert.ok(!s.discard.includes(MARKER));});
test('GLZ10: 交叉连续臂各自含新砖，断开的同列不算',()=>{const w=Array.from({length:5},()=>Array(5).fill(null));w[2][2]='blue';assert.equal(adjScore(w,2,2),1);w[2][0]='dark';assert.equal(adjScore(w,2,2),1);w[2][1]='cyan';w[2][3]='red';w[1][2]='yellow';w[3][2]='cyan';assert.equal(adjScore(w,2,2),7);});
test('GLZ11: 袋耗尽时只重新洗弃堆，库存不足允许半满或空盘',()=>{const s=make();s.factories.forEach(f=>f.splice(0));s.bag=['red'];s.discard=['blue','yellow','blue','dark'];fillFactories(s);assert.equal(s.factories[0].length,4);assert.equal(s.factories[1].length,1);assert.ok(s.factories.slice(2).every(x=>!x.length));assert.equal(s.factories[0][0],'red');assert.equal(s.discard.length,0);});
test('GLZ12–13: 只有完成墙面横行才终局；仍完整算完所有人；横/竖/同色为2/7/10',()=>{const s=make(),p=s.seats[0],q=s.seats[1];s.factories.forEach(f=>f.splice(0));p.wall[0]=[null,'yellow','red','dark','cyan'];p.patterns[0]=['blue'];q.patterns[0]=['cyan'];settleRound(s);assert.equal(s.phase,'finished');assert.equal(s.endReason,'wall-row');assert.equal(q.wall[0][4],'cyan');assert.equal(s.ranking[0].rows,1);assert.deepEqual(goals({wall:l().map((_,r)=>l().map((_,c)=>fixedColor(r,c)))}),{rows:5,cols:5,colors:5,bonus:95});});
test('GLZ14: 同分先比完整横行，仍同分并列',()=>{const s=make();s.factories.forEach(f=>f.splice(0));s.seats[0].wall[0]=l();s.seats[1].points=2;settleRound(s);assert.equal(s.ranking[0].total,s.ranking[1].total);assert.deepEqual(s.ranking.map(x=>x.winner),[true,false]);const t=make();t.factories.forEach(f=>f.splice(0));t.seats.forEach(p=>p.wall[0]=l());settleRound(t);assert.ok(t.ranking.every(x=>x.winner));});
test('GLZ15: 60局可复现完整比赛，逐步原100砖守恒且未来牌序不外发',()=>{for(const n of [2,3,4])for(let seed=0;seed<20;seed++){const s=make(n,seed);while(s.phase==='playing'&&s.sequence<700){const a=pickBot(s,'planner');assert.ok(a);apply(s,s.turn,a);const all=pool(s);assert.equal(all.length,100);for(const id of l())assert.equal(all.filter(x=>x===id).length,20);}assert.equal(s.endReason,'wall-row');assert.ok(!('rng'in publicGame(s))&&!('bag'in publicGame(s)));}});
test('GLZ16 房间：主机选第2席开局，授权第一步，另一端查看且重载版本不会混用',async()=>{
 const server=await createServer({botDelay:1000});server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const base='http://127.0.0.1:'+server.address().port;
 const q=async(url,body,key)=>fetch(base+url,{headers:{...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 assert.match(await(await q('/')).text(),/五彩釉坊/);
 const host=await(await q('/api/glaze-studio/rooms',{name:'庄严蓝',mode:'friends',capacity:2})).json(),url='/api/glaze-studio/rooms/'+host.code;
 const guest=await(await q(url+'/join',{name:'无花青'})).json();
 const ready=await(await q(url+'/ready',{revision:guest.revision,ready:true},guest.token)).json();
 const game=await(await q(url+'/start',{revision:ready.revision,firstSeat:1},host.token)).json();
 assert.equal(game.game.turn,1);assert.equal(game.legal.length,0);
 const gv=await(await q(url,null,guest.token)).json();
 const act=await(await q(url+'/act',{revision:gv.revision,action:gv.legal[0]},guest.token)).json();
 assert.equal(act.game.sequence,1);assert.equal((await(await q(url,null,host.token)).json()).game.sequence,1);
 }finally{await new Promise(r=>server.close(r));}
});

test('GLZ17a: 灰墙只能在对应满行从上往下，拒绝同行或同列重复色',async()=>{
 const {graySlots}=await import('../public/glaze-studio/engine.mjs');
 const s=createGame(['A','B'],18,0,'gray'),p=s.seats[0];
 s.factories.forEach(f=>f.splice(0));p.wall[3][0]='blue';p.patterns[0]=['blue'];p.patterns[1]=['red','red'];p.wall[1][3]='dark';
 settleRound(s);assert.equal(s.stage,'tiling');
 assert.ok(!graySlots(p,0).includes(0));assert.equal(preview(s,0,{kind:'wall',row:1,col:0}),null);
 assert.equal(preview(s,0,{kind:'wall',row:0,col:0}),null);
 apply(s,0,{kind:'wall',row:0,col:2});assert.equal(p.wall[0][2],'blue');
 assert.equal(preview(s,0,{kind:'wall',row:1,col:3}),null);
 apply(s,0,{kind:'wall',row:1,col:2});assert.equal(p.wall[1][2],'red');
 assert.equal(s.stage,'draft');assert.equal(s.round,2);assert.equal(s.roundResult.seats[0].placed.length,2);
});
test('GLZ17b: 灰墙没有合法空列就整行按地板容量落地，墙面不产生新砖或分',()=>{
 const s=createGame(['A','B'],18,0,'gray'),p=s.seats[0];
 s.factories.forEach(f=>f.splice(0));p.wall[0][1]='blue';p.wall[1][2]='blue';p.wall[3][3]='blue';p.wall[2][0]='red';p.wall[2][4]='dark';
 p.patterns[2]=['blue','blue','blue'];p.points=20;p.floor=['cyan','cyan','yellow','red','dark','dark'];
 settleRound(s);assert.equal(s.roundResult.seats[0].blocked.length,1);
 assert.deepEqual(s.roundResult.seats[0].blocked[0],{row:2,color:'blue',floor:1,outside:2});
 assert.equal(s.roundResult.seats[0].placed.length,0);assert.equal(p.points,6);assert.deepEqual(p.patterns[2],[]);
});
test('GLZ17c: 灰墙允许独立异步处理，最后一席结束后才补盘，次序不影响分值',()=>{
 const s=createGame(['A','B'],18,0,'gray');s.factories.forEach(f=>f.splice(0));s.seats[0].patterns[0]=['blue'];s.seats[1].patterns[0]=['cyan'];
 settleRound(s);const a={kind:'wall',row:0,col:1},t=structuredClone(s);
 assert.ok(legalActions(s,0).length&&legalActions(s,1).length);
 apply(s,1,a);assert.equal(s.stage,'tiling');assert.ok(!legalActions(s,1).length);assert.equal(s.factories.flat().length,0);
 apply(s,0,a);apply(t,0,a);apply(t,1,a);assert.deepEqual(s.seats,t.seats);assert.deepEqual(s.roundResult,t.roundResult);assert.equal(s.stage,'draft');assert.equal(s.factories.flat().length,20);
});
test('GLZ17d: 灰墙 36 局100砖守恒并逐轮无任何墙行、墙列重色',()=>{
 for(const n of [2,3,4])for(let seed=0;seed<12;seed++){
  const s=createGame(Array.from({length:n},(_,i)=>'P'+i),seed,0,'gray');
  while(s.phase==='playing'&&s.sequence<900){
   const seat=s.turn;const a=pickBot(s,'planner',seat);assert.ok(a);apply(s,seat,a);
   assert.equal(pool(s).length,100);
   for(const p of s.seats)for(let i=0;i<5;i++){
    const row=p.wall[i].filter(Boolean),col=p.wall.map(r=>r[i]).filter(Boolean);
    assert.equal(row.length,new Set(row).size);assert.equal(col.length,new Set(col).size);
   }
  }
  assert.equal(s.endReason,'wall-row');
 }
});

test('GLZ19: 独立计分核对器只读取最终记录和零墙，重放每轮铺墙、得分和扣分',()=>{
 const directions=[[1,0],[-1,0],[0,1],[0,-1]];
 for(const variant of ['color','gray'])for(let seed=0;seed<18;seed++){
  const s=createGame(['蓝','黄','红'],seed,0,variant);
  while(s.phase==='playing'&&s.sequence<700){const a=pickBot(s,'planner');assert.ok(a);apply(s,s.turn,a);}
  assert.equal(s.endReason,'wall-row');assert.equal(s.trimmedRounds,0);
  const derived=s.seats.map(()=>({wall:Array.from({length:5},()=>Array(5).fill(null)),points:0}));
  for(const r of s.rounds)for(const [i,p] of r.seats.entries()){
   const check=derived[i];assert.equal(check.points,p.before);
   for(const k of p.placed){
    assert.equal(check.wall[k.row][k.col],null);check.wall[k.row][k.col]=k.color;
    const v=directions.map(([dy,dx])=>{let y=k.row+dy,x=k.col+dx,count=0;while(check.wall[y]?.[x]){y+=dy;x+=dx;count++;}return count;});
    const horiz=v[2]+v[3],vert=v[0]+v[1],score=horiz+vert+Number(horiz>0)+Number(vert>0)+Number(horiz+vert===0);
    assert.equal(k.gain,score);check.points+=score;
   }
   const expected=p.floor.reduce((acc,_,i)=>acc+[1,1,2,2,2,3,3][i],0);
   assert.equal(p.penalty,expected);assert.equal(Math.min(check.points,expected),p.deducted);
   check.points=Math.max(0,check.points-expected);assert.equal(check.points,p.after);
  }
  for(let i=0;i<s.seats.length;i++){assert.deepEqual(derived[i].wall,s.seats[i].wall);assert.equal(derived[i].points,s.seats[i].points);}
 }
});
test('GLZ20: 无可抽也无弃砖的极端保护不宣告原版赢家',()=>{
 const s=make();s.factories.forEach(f=>f.splice(0));s.bag=[];s.discard=[];
 settleRound(s);assert.equal(s.endReason,'no-draw-possible');assert.ok(s.ranking.every(r=>!r.winner));
});
