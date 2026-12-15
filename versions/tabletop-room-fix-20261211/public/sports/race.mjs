export const CAST = [
  { name:'跳跳', animal:'兔子', color:0xff695b, fur:0xffeee1 },
  { name:'栗栗', animal:'狐狸', color:0xf8bb49, fur:0xdb784d },
  { name:'墨墨', animal:'熊猫', color:0x8a7df0, fur:0xf7f2e6 },
  { name:'咕咕', animal:'青蛙', color:0x2dbfac, fur:0x86cb72 },
];

export const EVENTS = [
  { name:'阳光冲刺', short:'冲刺', description:'切进金色加速带，抢先冲线。', finish:108, track:0xda795f, edge:0xfcc779, grass:0x79ba77, sky:0xbde9ed, theme:'stadium',
    features:[{kind:'boost',at:22,lane:0},{kind:'boost',at:39,lane:3},{kind:'boost',at:61,lane:1},{kind:'boost',at:82,lane:2}] },
  { name:'花园跨栏', short:'跨栏', description:'在栏杆前起跳，越过障碍保持速度。', finish:105, track:0xb780c3, edge:0xf1b6a0, grass:0x8fbc72, sky:0xf3d9ec, theme:'garden',
    features:[18,33,49,66,82,94].flatMap(at=>[0,1,2,3].map(lane=>({kind:'hurdle',at,lane}))) },
  { name:'海湾绕障', short:'绕障', description:'左右换道躲开软桩，抓住加速机会。', finish:113, track:0x62a5c3, edge:0xffcc92, grass:0x99ce98, sky:0xb7e9f2, theme:'coast',
    features:[{kind:'cone',at:17,lane:0},{kind:'cone',at:17,lane:1},{kind:'boost',at:24,lane:2},
      {kind:'cone',at:35,lane:2},{kind:'cone',at:35,lane:3},{kind:'boost',at:42,lane:0},
      {kind:'cone',at:54,lane:0},{kind:'cone',at:54,lane:1},{kind:'boost',at:61,lane:3},
      {kind:'cone',at:73,lane:1},{kind:'cone',at:73,lane:3},{kind:'boost',at:80,lane:2},
      {kind:'cone',at:92,lane:2},{kind:'cone',at:92,lane:3},{kind:'boost',at:100,lane:1}] },
];

export const laneX = lane => (lane - 1.5) * 2.02;
export const points = [5,3,2,1];
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

export function racerOrder(racers) {
  return [...racers].sort((a,b) => (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity) || b.z-a.z || a.id-b.id);
}

export function createRace(eventIndex, playerId) {
  const event = EVENTS[eventIndex];
  return {
    event, eventIndex, playerId, time:0, done:false, signals:[],
    racers:CAST.map((_,id) => ({
      id, lane:id, x:laneX(id), z:0, height:0, vertical:0, speed:0, stride:0,
      boost:0, stumble:0, finishTime:null, nextMove:0,
    })),
  };
}

function jump(racer, race) {
  if (racer.height > 0 || racer.stumble > 0) return;
  racer.vertical = 6.4;
  racer.height = 0.001;
  race.signals.push({kind:'jump',id:racer.id});
}

function guideRival(racer,race) {
  if (race.time < racer.nextMove) return;
  const next = race.event.features.find(mark=>mark.lane===racer.lane && mark.kind!=='boost' && mark.at-racer.z>0 && mark.at-racer.z<6);
  if (!next) return;
  if (next.kind==='hurdle') {
    const distance = 2.55 + Math.sin(racer.id*3.4 + next.at)*0.56;
    if (next.at-racer.z<distance) {
      jump(racer,race);
      racer.nextMove=race.time+.7;
    }
    return;
  }
  const available = [0,1,2,3].filter(lane=>!race.event.features.some(mark=>mark.kind==='cone' && mark.at===next.at && mark.lane===lane));
  racer.lane = available.sort((a,b)=>Math.abs(a-racer.lane)-Math.abs(b-racer.lane))[0];
  racer.nextMove = race.time+.85;
}

export function advanceRace(race,dt,action) {
  if (race.done || !Number.isFinite(dt) || dt<=0) return;
  dt = Math.min(dt,.05);
  race.time += dt;
  race.signals.length = 0;
  for (const racer of race.racers) {
    if (racer.finishTime !== null) continue;
    const own = racer.id===race.playerId;
    if (own) {
      if(action?.shift) racer.lane=clamp(racer.lane+Math.sign(action.shift),0,3);
      if(action?.jump) jump(racer,race);
    } else guideRival(racer,race);
    racer.x += (laneX(racer.lane)-racer.x) * Math.min(1,dt*9);
    if (racer.height > 0) {
      racer.vertical -= 16*dt;
      racer.height += racer.vertical*dt;
      if(racer.height<=0){racer.height=0;racer.vertical=0;}
    }
    racer.boost = Math.max(0,racer.boost-dt);
    racer.stumble = Math.max(0,racer.stumble-dt);
    const base = own ? 7.05 : 6.73 + racer.id*.105 + Math.sin(race.time*1.7+racer.id*2)*.25;
    const speed = racer.stumble ? base*.42 : base + (racer.boost ? 3.6 : 0);
    racer.speed += (speed-racer.speed)*Math.min(1,dt*4.7);
    const oldZ = racer.z;
    const newZ = oldZ+racer.speed*dt;
    racer.z = Math.min(race.event.finish+1.1,newZ);
    racer.stride += racer.speed*dt*1.95;
    for (const mark of race.event.features) {
      if (mark.at<=oldZ || mark.at>newZ || Math.abs(laneX(mark.lane)-racer.x)>.86) continue;
      if (mark.kind==='boost') {
        if(racer.height>.35) continue;
        racer.boost=1.45;
        race.signals.push({kind:'boost',id:racer.id});
      } else if (racer.height < (mark.kind==='hurdle'?.72:.85)) {
        racer.stumble=.86;
        racer.speed*=.45;
        race.signals.push({kind:'bump',id:racer.id});
      } else race.signals.push({kind:'clear',id:racer.id});
    }
    if (newZ>=race.event.finish) {
      racer.finishTime=race.time-dt+dt*(race.event.finish-oldZ)/(newZ-oldZ);
      race.signals.push({kind:'finish',id:racer.id});
    }
  }
  race.done = race.racers.every(racer=>racer.finishTime!==null);
}

