import * as Previous from './engine-v20.mjs';
import {req} from './config-v6.mjs';

const variantMinimums = {deluxe:5,masonic:5,minion:5};
const wordVariants = Previous.CATALOG.werewords.variants.map(([id,label])=>[
  id,
  id==='minion'?'观察者＋爪牙':label.replace(/^进阶 · /,'').replace('（英文词库）',''),
]);
export const CATALOG = {
  ...Previous.CATALOG,
  werewolf:{...Previous.CATALOG.werewolf,variantMinimums:{standard12:12,wolfking12:12,whitewolf12:12}},
  werewords:{...Previous.CATALOG.werewords, variants:wordVariants, variantMinimums},
};
export const ROLE_NAMES = {...Previous.ROLE_NAMES, mayor:'市长（上帝）', beholder:'观察者'};
export const ROLE_OPTIONS = {...Previous.ROLE_OPTIONS, werewords:['mayor', ...Previous.ROLE_OPTIONS.werewords]};
export const CUSTOM_COUNT_GAMES = ['avalon', 'cheese-thief', 'werewords'];

export function wordsRoleList(n, variant, custom) {
  if (variant==='minion') {
    req(Number.isInteger(n)&&n>=variantMinimums.minion&&n<=CATALOG.werewords.max,'观察者＋爪牙版需要5–10人');
    const wolves = n>=7?2:1;
    const roles = ['mayor','wordseer','beholder','wordminion',...Array(wolves).fill('wolf')];
    return [...roles,...Array(n-roles.length).fill('villager')];
  }
  if (variant === 'custom') {
    req(custom && !Array.isArray(custom) && custom.mayor === 1, '必须恰好有1张市长身份牌');
    const {mayor, ...other} = custom;
    const roles = Previous.roleList('werewords', n, variant, {...other, villager:(other.villager ?? 0) + 1});
    roles[roles.indexOf('villager')] = 'mayor';
    return roles;
  }
  const roles = Previous.roleList('werewords', n, variant);
  const mayorSeat = roles.lastIndexOf('villager');
  req(mayorSeat >= 0, '此版型需要多一个席位给市长，请增加人数或更换版型');
  roles[mayorSeat] = 'mayor';
  if (variant === 'classic' && n >= 5 && roles.filter(role => role === 'wolf').length === 1) {
    roles[roles.lastIndexOf('villager')] = 'wolf';
  }
  return roles;
}

export function roleList(kind,n,variant='classic',custom) {
  return kind === 'werewords' ? wordsRoleList(n,variant,custom) : Previous.roleList(kind,n,variant,custom);
}

export function recommendedRoles(kind) {
  const {min,max} = CATALOG[kind];
  const recommended = Object.fromEntries(Array.from({length:max-min+1}, (_,index) => {
    const count = min + index;
    return [count, roleList(kind,count,'classic')];
  }));
  if (kind==='avalon') recommended[4] = recommended[5].filter(role=>role!=='loyal');
  return recommended;
}

export function upgradeWordsPreset(preset,n) {
  if (preset.variant==='minion') {
    return n>=variantMinimums.minion?preset:{...preset,count:variantMinimums.minion};
  }
  if (preset.variant !== 'custom') {
    const old = Previous.roleList('werewords',n,preset.variant);
    return old.includes('villager')?preset:{...preset,variant:'classic'};
  }
  if (Object.hasOwn(preset.roles ?? {},'mayor')) return preset;
  const oldRoles = Previous.roleList('werewords',n,'custom',preset.roles);
  const replaceable = ['villager','beholder','apprentice','mason','thing','doppel','wordminion'];
  const role = replaceable.find(role => oldRoles.includes(role));
  req(role, '请为旧版型配置一张市长身份牌');
  const roles = {...preset.roles, mayor:1};
  if (--roles[role] === 0) delete roles[role];
  return {...preset, roles};
}

export function validatePreset(kind,preset,n) {
  roleList(kind,preset.count || n,preset.variant,preset.roles);
  req(['named','anonymous'].includes(preset.teamVote ?? 'named'),'组队投票方式无效');
  req(typeof (preset.mayorCanSpeak ?? false) === 'boolean','市长语音设置无效');
  return true;
}
