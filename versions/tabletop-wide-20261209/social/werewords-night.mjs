export const WORD_NIGHT_LEAD_MS = 2000;
const DAWN_MS = 2000;
const roleWindows = [
  {id:'seer', role:'先知', roles:['wordseer','fortune','apprentice'], duration:10000},
  {id:'observer', role:'观察者', roles:['beholder'], duration:7000},
  {id:'wolves', role:'狼人', roles:['wolf'], duration:10000},
  {id:'minion', role:'爪牙', roles:['wordminion'], duration:7000},
];

export const isWordsNight = phase => ['night-wordfall','night-words','night-copy','night-touch'].includes(phase);

export function wordNightWindows(players,now) {
  const roles = new Set(players.map(player=>player.role));
  const windows = [];
  let start = now;
  for (const {id,role,roles:cards,duration} of roleWindows) {
    if (!cards.some(card=>roles.has(card))) continue;
    const opens = start + 1000, closes = opens + duration;
    windows.push({id,role,opens,closes,until:closes+1000});
    start = closes + 1000;
  }
  return {windows,ends:start+DAWN_MS};
}

export function wordNightStep(windows,now) {
  const window = windows.find(stage=>now<stage.until);
  if (!window) return {step:'dawn'};
  const step = now<window.opens?'open':now<window.closes?'act':'close';
  return {...window,step};
}
