import {createMagicalAthleteRouter} from './magical-athlete-rooms.mjs';
import{createRoomHub}from'./room-hub.mjs';
import {createSportsRouter} from './sports-rooms.mjs';
import {createRichmanRouter} from './richman.mjs';
import {withRoomMembership} from './room-membership.mjs';
import {handleHoldemRequest as tabletopHoldem,handleTableRequest as tabletopTables,advanceHoldemClock,advanceTableClock} from './tabletop-rooms.mjs';
import {createSocialRouter} from './social/server.mjs';
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// private-server/server.mjs
import { createServer } from "node:http";
import { randomBytes, scrypt, timingSafeEqual, createHmac } from "node:crypto";
import { promisify } from "node:util";
import { existsSync, mkdirSync as mkdirSync2, readFileSync, writeFileSync, createReadStream, statSync, realpathSync } from "node:fs";
import { resolve, join, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

// engine/catalog.mjs
var c = (name, group, options = {}) => ({ name, group, salary: 5, entry: false, unique: false, slots: 0, ...options });
var CARDS = {
  waitress: c("\u670D\u52A1\u5458", "service", { entry: true, salary: 0, tips: 3 }),
  management_trainee: c("\u7BA1\u7406\u57F9\u8BAD\u751F", "management", { entry: true, salary: 0, slots: 2 }),
  junior_vp: c("\u521D\u7EA7\u526F\u603B\u88C1", "management", { slots: 3 }),
  vice_president: c("\u526F\u603B\u88C1", "management", { slots: 4 }),
  senior_vp: c("\u9AD8\u7EA7\u526F\u603B\u88C1", "management", { slots: 5 }),
  executive_vp: c("\u6267\u884C\u526F\u603B\u88C1", "management", { slots: 10, unique: true }),
  pricing_manager: c("\u5B9A\u4EF7\u7ECF\u7406", "price", { entry: true, salary: 0, price: -1 }),
  luxuries_manager: c("\u5962\u4F88\u54C1\u7ECF\u7406", "price", { price: 10, unique: true }),
  discount_manager: c("\u6298\u6263\u7ECF\u7406", "price", { price: -3 }),
  recruiting_girl: c("\u62DB\u8058\u4E13\u5458", "people", { entry: true, salary: 0, recruit: 1 }),
  recruiting_manager: c("\u62DB\u8058\u7ECF\u7406", "people", { recruit: 2, salaryCredit: true }),
  hr_director: c("\u4EBA\u529B\u8D44\u6E90\u603B\u76D1", "people", { recruit: 4, salaryCredit: true, unique: true }),
  trainer: c("\u57F9\u8BAD\u8BB2\u5E08", "people", { entry: true, salary: 0, train: 1 }),
  coach: c("\u57F9\u8BAD\u6307\u5BFC\u5458", "people", { train: 2 }),
  guru: c("\u57F9\u8BAD\u4E13\u5BB6", "people", { train: 3, unique: true }),
  new_business_developer: c("\u4E1A\u52A1\u5F00\u53D1\u5458", "expansion", { develop: true }),
  local_manager: c("\u5730\u533A\u7ECF\u7406", "expansion", { restaurant: true, range: 3 }),
  regional_manager: c("\u533A\u57DF\u7ECF\u7406", "expansion", { restaurant: true, range: Infinity, unique: true }),
  cfo: c("\u8D22\u52A1\u603B\u76D1", "service", { unique: true }),
  errand_boy: c("\u8DD1\u817F\u4F19\u8BA1", "buyer", { entry: true, salary: 0, drinks: 1 }),
  cart_operator: c("\u624B\u63A8\u8F66\u64CD\u4F5C\u5458", "buyer", { drinks: 2, range: 2 }),
  truck_driver: c("\u5361\u8F66\u53F8\u673A", "buyer", { drinks: 3, range: 3 }),
  zeppelin_pilot: c("\u98DE\u8247\u9A7E\u9A76\u5458", "buyer", { drinks: 2, range: 4, flight: true, unique: true }),
  marketing_trainee: c("\u8425\u9500\u5B9E\u4E60\u751F", "marketing", { entry: true, salary: 0, marketing: 1, duration: 2, range: 2 }),
  campaign_manager: c("\u8425\u9500\u7ECF\u7406", "marketing", { marketing: 2, duration: 3, range: 3 }),
  brand_manager: c("\u54C1\u724C\u7ECF\u7406", "marketing", { marketing: 3, duration: 4, range: Infinity }),
  brand_director: c("\u54C1\u724C\u603B\u76D1", "marketing", { marketing: 4, duration: 5, range: Infinity, unique: true }),
  kitchen_trainee: c("\u53A8\u623F\u5B66\u5F92", "kitchen", { entry: true, salary: 0, produce: 1 }),
  burger_cook: c("\u6C49\u5821\u53A8\u5E08", "kitchen", { produce: 3, product: "burger" }),
  burger_chef: c("\u6C49\u5821\u4E3B\u53A8", "kitchen", { produce: 8, product: "burger", unique: true }),
  pizza_cook: c("\u62AB\u8428\u53A8\u5E08", "kitchen", { produce: 3, product: "pizza" }),
  pizza_chef: c("\u62AB\u8428\u4E3B\u53A8", "kitchen", { produce: 8, product: "pizza", unique: true })
};
var promotions = Object.fromEntries(Object.keys(CARDS).map((k2) => [k2, []]));
Object.assign(promotions, {
  management_trainee: ["new_business_developer", "junior_vp", "luxuries_manager"],
  junior_vp: ["local_manager", "vice_president", "discount_manager", "recruiting_manager", "coach"],
  vice_president: ["regional_manager", "senior_vp", "guru"],
  senior_vp: ["cfo", "executive_vp", "hr_director"],
  errand_boy: ["cart_operator"],
  cart_operator: ["truck_driver"],
  truck_driver: ["zeppelin_pilot"],
  marketing_trainee: ["campaign_manager"],
  campaign_manager: ["brand_manager"],
  brand_manager: ["brand_director"],
  kitchen_trainee: ["burger_cook", "pizza_cook"],
  burger_cook: ["burger_chef"],
  pizza_cook: ["pizza_chef"]
});
var PRODUCTS = ["burger", "pizza", "soda", "beer", "lemonade"];
var PRODUCT_NAMES = { burger: "\u6C49\u5821", pizza: "\u62AB\u8428", soda: "\u6C7D\u6C34", beer: "\u5564\u9152", lemonade: "\u67E0\u6AAC\u6C34" };
var MILESTONES = { train: "\u9996\u6B21\u57F9\u8BAD", hire3: "\u5355\u8F6E\u62DB\u8058\u4E09\u4EBA", burger_marketed: "\u9996\u6B21\u8425\u9500\u6C49\u5821", pizza_marketed: "\u9996\u6B21\u8425\u9500\u62AB\u8428", drink_marketed: "\u9996\u6B21\u8425\u9500\u996E\u6599", billboard: "\u9996\u6B21\u653E\u7F6E\u5E7F\u544A\u724C", errand: "\u9996\u6B21\u6253\u51FA\u8DD1\u817F\u4F19\u8BA1", cart: "\u9996\u6B21\u6253\u51FA\u624B\u63A8\u8F66", burger_produced: "\u9996\u6B21\u751F\u4EA7\u6C49\u5821", pizza_produced: "\u9996\u6B21\u751F\u4EA7\u62AB\u8428", waitress: "\u9996\u6B21\u6253\u51FA\u670D\u52A1\u5458", lower: "\u9996\u6B21\u964D\u4EF7", airplane: "\u9996\u6B21\u98DE\u673A\u5E7F\u544A", radio: "\u9996\u6B21\u5E7F\u64AD\u5E7F\u544A", freezer: "\u9996\u6B21\u4E22\u5F03\u98DF\u7269", cash20: "\u9996\u6B21\u6301\u6709 $20", cash100: "\u9996\u6B21\u6301\u6709 $100", salary20: "\u9996\u6B21\u5B9E\u4ED8 $20 \u5DE5\u8D44" };
var WORK_STEPS = ["recruit", "train", "campaign", "produce", "develop", "restaurant"];
var STEP_NAMES = { recruit: "\u62DB\u8058", train: "\u57F9\u8BAD", campaign: "\u53D1\u8D77\u8425\u9500", produce: "\u751F\u4EA7 / \u91C7\u8D2D", develop: "\u4F4F\u5B85 / \u82B1\u56ED", restaurant: "\u9910\u5385\u6269\u5F20" };
var emptyInventory = () => Object.fromEntries(PRODUCTS.map((p) => [p, 0]));
var stockFor = (n) => Object.fromEntries(Object.entries(CARDS).map(([k2, c3]) => [k2, c3.unique ? Math.max(1, n - 2) : c3.entry ? ["waitress", "management_trainee"].includes(k2) ? 18 : 12 : 6]));
var LEVELS = {
  easy: { name: "\u7B80\u5355", available: true, nodes: 1, description: "\u57FA\u7840\u7ECF\u8425\u7B56\u7565\uFF0C\u4E0D\u4E3B\u52A8\u57F9\u8BAD" },
  normal: { name: "\u4E00\u822C", available: true, nodes: 160, description: "\u5355\u6B65\u8BC4\u4F30\u4EA7\u80FD\u3001\u8425\u9500\u548C\u73B0\u91D1" },
  expert: { name: "\u4E13\u5BB6", available: true, nodes: 600, description: "\u7CBE\u7B80\u8FD1\u671F\u7ECF\u8425\u63A8\u6F14\uFF0C\u4F18\u5148\u5FEB\u901F\u51B3\u7B56" },
  master: { name: "\u5927\u5E08", available: true, nodes: 1800, description: "\u7B5B\u9009\u8F83\u5F3A\u5019\u9009\uFF0C\u6A21\u62DF\u5BF9\u624B\u4E0E\u9690\u85CF\u4FE1\u606F" },
  professional: { name: "\u804C\u4E1A", available: true, nodes: 3500, description: "\u96C6\u4E2D\u8BC4\u4F30\u5173\u952E\u51B3\u7B56\uFF0C\u6574\u56DE\u5408\u9650\u65F6\u540E\u7EE7\u7EED\u6309\u6218\u672F\u8BC4\u5206\u884C\u52A8" }
};

// engine/rules/support.mjs
var RuleError = class extends Error {
  constructor(message, code = "ILLEGAL_ACTION") {
    super(message);
    this.code = code;
  }
};
var requireRule = (ok, message) => {
  if (!ok) throw new RuleError(message);
};
var int = (x, min = 0, max = 1e6) => Number.isSafeInteger(x) && x >= min && x <= max;
var sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
var has = (p, k2) => p.milestones[k2] !== void 0;
var working = (p) => p.employees.filter((e) => e.status === "work");
var active = (p, id) => {
  const e = p.employees.find((e2) => e2.id === id);
  requireRule(e && e.status === "work", "\u8BE5\u5458\u5DE5\u672C\u8F6E\u4E0D\u5728\u5C97");
  return e;
};
var log = (g, text) => {
  g.log.push({ round: g.round, phase: g.phase, text });
  if (g.log.length > 200) g.log.shift();
};

// engine/rules/milestones.mjs
function award(g, p, m) {
  if (has(p, m) || g.closed[m]) return false;
  p.milestones[m] = g.round;
  log(g, `${p.name} \u83B7\u5F97\u300C${MILESTONES[m]}\u300D`);
  const rewards = { hire3: ["management_trainee", "management_trainee"], burger_produced: ["burger_cook"], pizza_produced: ["pizza_cook"] };
  for (const k2 of rewards[m] ?? []) if (g.stock[k2] > 0) grant(g, p, k2);
  return true;
}

// engine/rules/employees.mjs
function grant(g, p, kind, { virtual = false } = {}) {
  requireRule(CARDS[kind], "\u672A\u77E5\u5458\u5DE5");
  requireRule(!CARDS[kind].unique || !p.employees.some((e2) => e2.kind === kind), "\u6BCF\u4EBA\u53EA\u80FD\u6301\u6709\u4E00\u5F20\u6B64 x1 \u5458\u5DE5");
  requireRule(virtual || g.stock[kind] > 0, "\u516C\u5171\u724C\u5806\u5DF2\u65E0\u8BE5\u5458\u5DE5");
  if (!virtual) g.stock[kind]--;
  const e = { id: `e${g.nextId++}`, kind, status: "beach", virtual };
  p.employees.push(e);
  return e;
}
function removeEmployee(g, p, e) {
  if (!e.virtual) g.stock[e.kind]++;
  p.employees = p.employees.filter((x) => x.id !== e.id);
  for (const m of g.campaigns) if (m.employee === e.id) m.employee = null;
}
function validateOrg(g, p, org) {
  if (!Array.isArray(org)) return { valid: false, reason: "\u7EC4\u7EC7\u5217\u8868\u683C\u5F0F\u9519\u8BEF", open: 0 };
  const ids = new Set(org.map((a) => a.id));
  if (ids.size !== org.length) return { valid: false, reason: "\u5458\u5DE5\u4E0D\u80FD\u91CD\u590D\u5B89\u6392", open: 0 };
  const byId = new Map(p.employees.map((e) => [e.id, e]));
  let ceo = 0, capacity5 = g.ceoSlots;
  for (const a of org) {
    const e = byId.get(a.id);
    if (!e || e.status === "busy" || e.virtual) return { valid: false, reason: "\u5458\u5DE5\u4E0D\u5B58\u5728\u6216\u6B63\u5FD9\u4E8E\u8425\u9500", open: 0 };
    const c3 = CARDS[e.kind];
    if (a.parent === "ceo") {
      ceo++;
      capacity5 += c3.slots;
    } else {
      const parent = byId.get(a.parent), pa = org.find((x) => x.id === a.parent);
      if (c3.slots || !pa || pa.parent !== "ceo" || !CARDS[parent?.kind]?.slots) return { valid: false, reason: "\u7ECF\u7406\u53EA\u80FD\u5411 CEO \u6C47\u62A5\uFF0C\u666E\u901A\u5458\u5DE5\u987B\u6709\u6709\u6548\u4E0A\u7EA7", open: 0 };
    }
  }
  if (ceo > g.ceoSlots) return { valid: false, reason: "CEO \u6C47\u62A5\u69FD\u8D85\u8F7D", open: 0 };
  for (const a of org) {
    const c3 = CARDS[byId.get(a.id).kind];
    if (c3.slots && org.filter((b) => b.parent === a.id).length > c3.slots) return { valid: false, reason: "\u7ECF\u7406\u69FD\u4F4D\u8D85\u8F7D", open: 0 };
  }
  return { valid: true, open: capacity5 - org.length };
}
function trainEmployee(g, p, a) {
  const e = p.employees.find((e2) => e2.id === a.employee);
  requireRule(e && e.status === "beach", "\u53EA\u80FD\u57F9\u8BAD\u6C99\u6EE9\u5458\u5DE5\uFF1B\u5728\u5C97\u6216 busy \u5458\u5DE5\u4E0D\u53EF\u57F9\u8BAD");
  requireRule(Array.isArray(a.path) && a.path.length > 0 && a.path.length <= 8, "\u8BF7\u9009\u62E9\u6709\u6548\u664B\u5347\u8DEF\u7EBF");
  requireRule(Array.isArray(a.trainers) && a.trainers.length === a.path.length, "\u6BCF\u4E00\u7EA7\u5FC5\u987B\u6307\u5B9A\u4E00\u4E2A\u57F9\u8BAD\u8005");
  let kind = e.kind;
  for (const next2 of a.path) {
    requireRule(promotions[kind]?.includes(next2), `\u4E0D\u5408\u6CD5\u7684\u664B\u5347\u8DEF\u5F84\uFF1A${CARDS[kind]?.name} \u2192 ${CARDS[next2]?.name ?? next2}`);
    kind = next2;
  }
  requireRule(g.stock[kind] > 0, "\u664B\u5347\u7EC8\u70B9\u724C\u5806\u4E3A\u7A7A");
  requireRule(!CARDS[kind].unique || !p.employees.some((x) => x.id !== e.id && x.kind === kind), "\u4E0D\u80FD\u91CD\u590D\u6301\u6709 x1 \u5458\u5DE5");
  requireRule(kind !== "cfo" || !has(p, "cash100"), "\u5DF2\u6709\u9996\u6B21 $100 \u91CC\u7A0B\u7891\uFF0C\u4E0D\u80FD\u518D\u57F9\u8BAD CFO");
  const previous = p.trained[e.id] ?? [], all = /* @__PURE__ */ new Set([...previous, ...a.trainers]);
  requireRule(has(p, "salary20") || all.size === 1, "\u4E0D\u540C\u57F9\u8BAD\u8005\u53E0\u52A0\u9700\u8981\u9996\u6B21\u5B9E\u4ED8 $20 \u5DE5\u8D44\u91CC\u7A0B\u7891");
  const counts = {};
  for (const id of a.trainers) {
    const t3 = active(p, id), cap3 = CARDS[t3.kind].train ?? 0;
    counts[id] = (counts[id] ?? 0) + 1;
    requireRule((p.usage[id] ?? 0) + counts[id] <= cap3, "\u57F9\u8BAD\u70B9\u6570\u4E0D\u8DB3");
  }
  for (const [id, n] of Object.entries(counts)) p.usage[id] = (p.usage[id] ?? 0) + n;
  if (!e.virtual) g.stock[e.kind]++;
  g.stock[kind]--;
  e.kind = kind;
  e.virtual = false;
  p.trained[e.id] = [...previous, ...a.trainers];
  award(g, p, "train");
  log(g, `${p.name} \u57F9\u8BAD\u5F97\u5230 ${CARDS[kind].name}\uFF08\u4E0B\u8F6E\u53EF\u5DE5\u4F5C\uFF09`);
}
function virtualTrainingFeasible(g, p) {
  const pending = p.employees.filter((e) => e.virtual);
  if (!pending.length) return true;
  const capacities = p.employees.filter((e) => e.status === "work" && CARDS[e.kind].train).map((e) => CARDS[e.kind].train - (p.usage[e.id] ?? 0));
  const stock = { ...g.stock }, owned = new Set(p.employees.map((e) => e.kind));
  const choices = (kind, max, depth = 0) => {
    const out = [];
    if (depth >= max) return out;
    for (const next2 of promotions[kind]) {
      out.push({ kind: next2, steps: depth + 1 }, ...choices(next2, max, depth + 1));
    }
    return out;
  };
  function visit(index, caps) {
    if (index === pending.length) return true;
    const max = has(p, "salary20") ? caps.reduce((n, v) => n + v, 0) : Math.max(0, ...caps);
    for (const choice of choices(pending[index].kind, Math.min(max, 8))) {
      if (stock[choice.kind] <= 0 || CARDS[choice.kind].unique && owned.has(choice.kind) || choice.kind === "cfo" && has(p, "cash100")) continue;
      const allocations = [];
      if (has(p, "salary20")) {
        const remaining = [...caps];
        let needed3 = choice.steps;
        for (let i = 0; i < remaining.length; i++) {
          const used = Math.min(remaining[i], needed3);
          remaining[i] -= used;
          needed3 -= used;
        }
        if (!needed3) allocations.push(remaining);
      } else for (let i = 0; i < caps.length; i++) if (caps[i] >= choice.steps) {
        const remaining = [...caps];
        remaining[i] -= choice.steps;
        allocations.push(remaining);
      }
      for (const remaining of allocations) {
        stock[choice.kind]--;
        const newlyOwned = !owned.has(choice.kind);
        owned.add(choice.kind);
        const ok = visit(index + 1, remaining);
        stock[choice.kind]++;
        if (newlyOwned) owned.delete(choice.kind);
        if (ok) return true;
      }
    }
    return false;
  }
  return visit(0, capacities);
}

// engine/marketing-tiles.mjs
var MARKETING_TILES = [
  [1, "radio", 1, 1],
  [2, "radio", 1, 1],
  [3, "radio", 1, 1],
  [4, "airplane", 1, 2],
  [5, "airplane", 3, 2],
  [6, "airplane", 5, 2],
  [7, "mailbox", 2, 2],
  [8, "mailbox", 2, 2],
  [9, "mailbox", 1, 1],
  [10, "mailbox", 1, 1],
  [11, "billboard", 3, 2],
  [12, "billboard", 2, 2],
  [13, "billboard", 3, 1],
  [14, "billboard", 2, 1],
  [15, "billboard", 1, 1],
  [16, "billboard", 1, 1]
].map(([id, kind, w, h]) => Object.freeze({ id, kind, w, h }));
Object.freeze(MARKETING_TILES);

// engine/map-tiles.mjs
var cross = ["..#..", "..#..", "#####", "..#..", "..#.."];
var tee = ["..#..", "..#..", "#####", ".....", "....."];
var arch = ["#####", "#...#", "#...#", ".....", "....."];
var ring = ["#####", "#...#", "#...#", "#...#", "#####"];
var bendsNW = ["###..", "#....", "#...#", "....#", "..###"];
var bendsNE = ["..###", "....#", "#...#", "#....", "###.."];
var t = (id, rows2, house = null, drinks = [], bridge = false) => ({ id, rows: rows2, house, drinks, bridge });
var BASE_MAP_TILES = [
  t("A", cross, [2, 0, 3]),
  t("B", cross, [4, 3, 0]),
  t("C", ring, [5, 2, 1]),
  t("D", arch, [7, 1, 1]),
  t("E", bendsNW, [8, 2, 2], [["beer", 1, 1]]),
  t("F", tee, [10, 0, 0]),
  t("G", cross, [12, 0, 0], [], true),
  t("H", tee, [13, 1, 3]),
  t("I", tee, [15, 3, 3]),
  t("J", bendsNE, [16, 1, 1]),
  t("K", arch, [18, 2, 1]),
  t("L", tee, null, [["lemonade", 3, 3]]),
  t("M", bendsNE, null, [["lemonade", 3, 1], ["soda", 1, 3]]),
  t("N", tee, null, [["beer", 1, 1]]),
  t("O", cross, null, [["beer", 1, 0]]),
  t("P", cross, null, [["lemonade", 0, 1], ["beer", 3, 4]], true),
  t("Q", tee, null, [["soda", 1, 3]]),
  t("R", cross, null, [["soda", 1, 1]]),
  t("S", cross, null, [["soda", 3, 0], ["beer", 0, 3]]),
  t("T", cross, null, [["lemonade", 1, 1]])
];
var rotateCell = ([x, y], turns) => {
  for (let i = 0; i < (turns % 4 + 4) % 4; i++) [x, y] = [4 - y, x];
  return [x, y];
};
var directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
var k = ([x, y]) => `${x},${y}`;
var rng = (seed2) => {
  let z = seed2 >>> 0 || 2654435769;
  return () => {
    z ^= z << 13;
    z ^= z >>> 17;
    z ^= z << 5;
    return (z >>> 0) / 4294967296;
  };
};
function assembleTiles(tiles, cols, rows2, seed2 = 0) {
  const board = { width: cols * 5, height: rows2 * 5, source: "base-tiles-photo-transcription-v1", verified: false, seed: seed2, roads: [], roadPorts: {}, bridges: [], bridgeOver: {}, drinks: [], houses: [], tiles: [] };
  tiles.forEach(({ id, rotation = 0 }, i) => {
    const t3 = BASE_MAP_TILES.find((t4) => t4.id === id);
    if (!t3) throw new Error("Unknown base tile");
    const ox = i % cols * 5, oy = Math.floor(i / cols) * 5, point = (p) => {
      const [x, y] = rotateCell(p, rotation);
      return [x + ox, y + oy];
    };
    board.tiles.push({ id, rotation, x: ox, y: oy });
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (t3.rows[y][x] === "#") {
      const p = point([x, y]), ports = [];
      directions.forEach(([dx, dy], dir) => {
        const nx = x + dx, ny = y + dy;
        if (t3.rows[ny]?.[nx] === "#" || (nx < 0 || nx > 4 || ny < 0 || ny > 4) && (x === 2 || y === 2)) ports.push((dir + rotation) % 4);
      });
      board.roads.push(k(p));
      board.roadPorts[k(p)] = ports;
    }
    if (t3.bridge) {
      const center = k(point([2, 2]));
      board.bridges.push(center);
      board.bridgeOver[center] = rotation % 2 ? "ns" : "ew";
    }
    if (t3.house) {
      const [id2, x, y] = t3.house;
      board.houses.push({ id: id2, cells: [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(point), garden: false, demand: [] });
    }
    t3.drinks.forEach(([product, x, y], j) => {
      const p = point([x, y]);
      board.drinks.push({ id: `${id}-${j}`, product, x: p[0], y: p[1] });
    });
  });
  return board;
}
function randomBoard(n = 2, seed2 = 1) {
  const dims = { 2: [3, 3], 3: [4, 3], 4: [4, 4], 5: [5, 4] }[n];
  if (!dims) throw new Error("Map requires 2\u20135 players");
  const random11 = rng(seed2), pool = BASE_MAP_TILES.map((t3) => t3.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random11() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const [cols, rows2] = dims;
  return assembleTiles(pool.slice(0, cols * rows2).map((id) => ({ id, rotation: Math.floor(random11() * 4) })), cols, rows2, seed2);
}

// engine/board.mjs
var key = ([x, y]) => `${x},${y}`;
var tile = ([x, y]) => [Math.floor(x / 5), Math.floor(y / 5)];
var adjacent = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
var same = (a, b) => a[0] === b[0] && a[1] === b[1];
var crossing = (a, b) => same(tile(a), tile(b)) ? 0 : 1;
var rect = (x, y, w, h) => Array.from({ length: w * h }, (_, i) => [x + i % w, y + Math.floor(i / w)]);
var inside = (b, [x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < b.width && y < b.height;
var road = (b, p) => inside(b, p) && b.roads.includes(key(p));
var compass = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function roadNeighbors(b, p) {
  if (!b.roadPorts) return adjacent(p).filter((q) => road(b, q));
  return (b.roadPorts[key(p)] ?? []).flatMap((dir) => {
    const [dx, dy] = compass[dir], q = [p[0] + dx, p[1] + dy];
    return b.roadPorts[key(q)]?.includes((dir + 2) % 4) ? [q] : [];
  });
}
var roadTurnAllowed = (b, previous, at, next2) => !previous || !b.bridges?.includes(key(at)) || (previous[0] === next2[0] || previous[1] === next2[1]);
var restaurantCells = (r) => rect(r.x, r.y, 2, 2);
function entrances(p, r) {
  const cells = restaurantCells(r), drive = p.employees.some((e) => e.status === "work" && CARDS[e.kind].restaurant);
  return drive ? cells : [cells[r.door ?? 0]];
}
function occupied(g, ignoreRestaurant) {
  const b = g.board, out = new Set(b.roads);
  for (const d of b.drinks) out.add(key([d.x, d.y]));
  for (const h of b.houses) for (const p of h.cells) out.add(key(p));
  for (const p of g.players) for (const r of p.restaurants) if (r.id !== ignoreRestaurant) for (const c3 of restaurantCells(r)) out.add(key(c3));
  for (const m of g.campaigns) if (m.kind !== "airplane") for (const c3 of m.cells) out.add(key(c3));
  return out;
}
function emptyArea(g, cells, ignore) {
  const taken = occupied(g, ignore);
  return cells.every((c3) => inside(g.board, c3) && !taken.has(key(c3)));
}
function roadDistance(b, from, to) {
  if (!from?.length || !to?.length) return Infinity;
  const targets = /* @__PURE__ */ new Map();
  for (const t3 of to) for (const r of adjacent(t3)) if (road(b, r)) {
    const k2 = key(r), cost = crossing(r, t3);
    targets.set(k2, Math.min(targets.get(k2) ?? Infinity, cost));
  }
  const dist = /* @__PURE__ */ new Map(), queue = [];
  const stateKey = (p, prev) => key(p) + (b.bridges?.includes(key(p)) ? `:${prev[0] === p[0] ? "ns" : "ew"}` : "");
  for (const s of from) for (const r of adjacent(s)) if (road(b, r)) {
    const cost = crossing(s, r), k2 = stateKey(r, s);
    if (cost < (dist.get(k2) ?? Infinity)) {
      dist.set(k2, cost);
      queue.push([cost, r, s]);
    }
  }
  let best = Infinity;
  while (queue.length) {
    queue.sort((a, b2) => a[0] - b2[0]);
    const [d, p, prev] = queue.shift(), k2 = stateKey(p, prev);
    if (d !== dist.get(k2) || d > best) continue;
    if (targets.has(key(p))) best = Math.min(best, d + targets.get(key(p)));
    for (const q of roadNeighbors(b, p)) if (roadTurnAllowed(b, prev, p, q)) {
      const nd = d + crossing(p, q), qk = stateKey(q, p);
      if (nd < (dist.get(qk) ?? Infinity)) {
        dist.set(qk, nd);
        queue.push([nd, q, p]);
      }
    }
  }
  return best;
}
var chainDistance = (g, p, cells) => Math.min(Infinity, ...p.restaurants.filter((r) => r.open).map((r) => roadDistance(g.board, entrances(p, r), cells)));
function restaurantPlacementError(g, p, r, initial = false, ignore) {
  if (![0, 1, 2, 3].includes(r.door)) return "\u8BF7\u9009\u62E9\u9910\u5385\u5165\u53E3\u89D2";
  const cells = restaurantCells(r);
  if (!cells.every((c3) => inside(g.board, c3))) return "\u9910\u5385\u7684 2\xD72 \u5360\u5730\u8D85\u51FA\u5730\u56FE\u8FB9\u754C";
  if (!emptyArea(g, cells, ignore)) return "\u9910\u5385\u7684 2\xD72 \u5360\u5730\u5FC5\u987B\u5168\u90E8\u4E3A\u7A7A\u5730\uFF0C\u4E0D\u80FD\u8986\u76D6\u9053\u8DEF\u3001\u996E\u6599\u6216\u5176\u4ED6\u5EFA\u7B51";
  const door = cells[r.door];
  if (!adjacent(door).some((c3) => road(g.board, c3))) return `\u6240\u9009${["\u5DE6\u4E0A", "\u53F3\u4E0A", "\u5DE6\u4E0B", "\u53F3\u4E0B"][r.door]}\u5165\u53E3\u672A\u7D27\u90BB\u9053\u8DEF\uFF1B\u8BF7\u66F4\u6362\u5165\u53E3\u89D2\uFF08\u5BF9\u89D2\u76F8\u90BB\u4E0D\u7B97\uFF09`;
  if (initial && g.players.some((o) => o.restaurants.some((q) => same(tile(restaurantCells(q)[q.door]), tile(door))))) return "\u5F00\u5C40\u9910\u5385\u7684\u5165\u53E3\u4E0D\u80FD\u4E0E\u5DF2\u6709\u9910\u5385\u5165\u53E3\u4F4D\u4E8E\u540C\u4E00\u5757 5\xD75 \u677F\u5757";
  return "";
}
var validRestaurant = (g, p, r, initial = false, ignore) => !restaurantPlacementError(g, p, r, initial, ignore);
function restaurantOptions(g, p, initial = false) {
  const out = [];
  for (let y = 0; y < g.board.height - 1; y++) for (let x = 0; x < g.board.width - 1; x++) for (let door = 0; door < 4; door++) if (validRestaurant(g, p, { x, y, door }, initial)) out.push({ x, y, door });
  return out;
}
function marketingSupply(n) {
  const removed = { 2: [12, 15, 16], 3: [15, 16], 4: [16], 5: [] }[n];
  return MARKETING_TILES.filter((m) => !removed.includes(m.id)).map((m) => ({ ...m }));
}
function campaignShape(m, a) {
  return m.kind === "airplane" ? { ...m, axis: a.axis, start: a.start, width: m.w } : { ...m, cells: rect(a.x, a.y, a.rotate ? m.h : m.w, a.rotate ? m.w : m.h) };
}
function gardenCells(h, side) {
  const x = Math.min(...h.cells.map((c3) => c3[0])), y = Math.min(...h.cells.map((c3) => c3[1]));
  return { north: rect(x, y - 1, 2, 1), south: rect(x, y + 2, 2, 1), west: rect(x - 1, y, 1, 2), east: rect(x + 2, y, 1, 2) }[side];
}
function campaignHouses(b, m) {
  if (m.kind === "billboard") return b.houses.filter((h) => h.cells.some((c3) => m.cells.some((p) => adjacent(p).some((q2) => same(q2, c3)))));
  if (m.kind === "airplane") return b.houses.filter((h) => h.cells.some((c3) => {
    const z = c3[m.axis === "row" ? 1 : 0];
    return z >= m.start && z < m.start + m.width;
  }));
  if (m.kind === "radio") return b.houses.filter((h) => h.cells.some((c3) => {
    const t3 = tile(c3), u = tile(m.cells[0]);
    return Math.abs(t3[0] - u[0]) <= 1 && Math.abs(t3[1] - u[1]) <= 1;
  }));
  const seen = new Set(m.cells.map(key)), q = [...m.cells];
  while (q.length) {
    for (const p of adjacent(q.shift())) if (inside(b, p) && !road(b, p) && !seen.has(key(p))) {
      seen.add(key(p));
      q.push(p);
    }
  }
  return b.houses.filter((h) => h.cells.some((c3) => seen.has(key(c3))));
}
function campaignOptions(g, p, e, { fast = false } = {}) {
  const c3 = CARDS[e.kind], rank2 = { billboard: 1, mailbox: 2, airplane: 3, radio: 4 }, out = [];
  const taken = fast ? occupied(g) : null, roads = fast ? new Set(g.board.roads) : null;
  for (const m of g.marketingSupply.filter((m2) => rank2[m2.kind] <= c3.marketing && !g.campaigns.some((a) => a.id === m2.id))) {
    if (m.kind === "airplane") {
      for (const axis of ["row", "column"]) for (let start = 0; start <= (axis === "row" ? g.board.height : g.board.width) - m.w; start++) out.push({ tileId: m.id, axis, start });
      continue;
    }
    for (const rotate of m.w === m.h ? [false] : [false, true]) for (let y = 0; y <= g.board.height - (rotate ? m.w : m.h); y++) for (let x = 0; x <= g.board.width - (rotate ? m.h : m.w); x++) {
      const cells = campaignShape(m, { x, y, rotate }).cells;
      const empty = fast ? cells.every((c4) => inside(g.board, c4) && !taken.has(key(c4))) : emptyArea(g, cells);
      const nearRoad = empty && cells.some((a) => adjacent(a).some((b) => fast ? inside(g.board, b) && roads.has(key(b)) : road(g.board, b)));
      if (!empty || !nearRoad) continue;
      if (c3.range !== Infinity && chainDistance(g, p, cells) > c3.range) continue;
      out.push({ tileId: m.id, x, y, rotate });
    }
  }
  return out;
}

// engine/rules/dinner.mjs
function price(p) {
  return 10 + (has(p, "lower") ? -1 : 0) + working(p).reduce((n, e) => n + (CARDS[e.kind].price ?? 0), 0);
}
function payIncome(g, p, amount) {
  p.cash += amount;
  g.bank -= amount;
  if (g.bank < 0 && g.breaks === 0) {
    g.breaks = 1;
    g.bank += g.players.reduce((n, p2) => n + (p2.reserve ?? 100), 0);
    const counts = { 2: 0, 3: 0, 4: 0 };
    for (const p2 of g.players) counts[(p2.reserve ?? 100) / 100 + 1]++;
    g.nextCeoSlots = [2, 3, 4].sort((a, b) => counts[b] - counts[a] || b - a)[0];
    log(g, `\u94F6\u884C\u9996\u6B21\u4E0D\u8DB3\uFF0C\u63ED\u5F00\u50A8\u5907\uFF1B\u4E0B\u4E00\u8F6E CEO ${g.nextCeoSlots} \u69FD`);
  }
  if (g.bank < 0 && g.breaks === 1) {
    g.breaks = 2;
    log(g, "\u94F6\u884C\u7B2C\u4E8C\u6B21\u4E0D\u8DB3\uFF1B\u672C\u6B21\u665A\u9910\u7ED3\u675F\u540E\u7EC8\u5C40");
  }
  if (p.cash >= 20) award(g, p, "cash20");
}
function dinner(g) {
  const earned = Object.fromEntries(g.players.map((p) => [p.id, 0]));
  const audit = { round: g.round, houses: [], players: g.players.map((p) => ({
    id: p.id,
    name: p.name,
    cashBefore: p.cash,
    inventoryBefore: { ...p.inventory },
    sales: 0,
    tips: 0,
    cfo: 0,
    unusedCooks: working(p).filter((e) => CARDS[e.kind].produce && !p.usage?.[e.id]).map((e) => ({ id: e.id, name: CARDS[e.kind].name }))
  })) };
  for (const h of [...g.board.houses].sort((a, b) => a.id - b.id)) {
    if (!h.demand.length) continue;
    const needed3 = emptyInventory();
    for (const k2 of h.demand) needed3[k2]++;
    const offers = g.players.map((p2) => {
      const distance5 = chainDistance(g, p2, h.cells), unitPrice = price(p2);
      return {
        playerId: p2.id,
        name: p2.name,
        unitPrice,
        distance: Number.isFinite(distance5) ? distance5 : null,
        total: Number.isFinite(distance5) ? unitPrice + distance5 : null,
        waitresses: working(p2).filter((e) => e.kind === "waitress").length,
        order: g.order.indexOf(p2.id) + 1,
        inventory: { ...p2.inventory },
        missing: Object.fromEntries(PRODUCTS.filter((k2) => needed3[k2] > p2.inventory[k2]).map((k2) => [k2, needed3[k2] - p2.inventory[k2]]))
      };
    });
    const candidates = offers.filter((o) => !Object.keys(o.missing).length && o.distance !== null).sort((a, b) => a.total - b.total || b.waitresses - a.waitresses || a.order - b.order);
    const receipt = { houseId: h.id, demand: [...h.demand], garden: !!h.garden, offers, winner: candidates[0]?.playerId ?? null, income: 0, reason: "unserved" };
    audit.houses.push(receipt);
    if (!candidates.length) {
      log(g, `\u4F4F\u5B85 ${h.id} \u65E0\u6CD5\u4E70\u9F50\uFF0C\u9700\u6C42\u4FDD\u7559`);
      continue;
    }
    const first = candidates[0], second = candidates[1];
    receipt.reason = !second ? "only" : first.total !== second.total ? "price-distance" : first.waitresses !== second.waitresses ? "waitresses" : "turn-order";
    const p = g.players.find((p2) => p2.id === first.playerId);
    let income3 = 0;
    for (const product of h.demand) {
      p.inventory[product]--;
      income3 += price(p) * (h.garden ? 2 : 1) + (has(p, ["burger", "pizza"].includes(product) ? `${product}_marketed` : "drink_marketed") ? 5 : 0);
    }
    receipt.income = income3;
    audit.players.find((x) => x.id === p.id).sales += income3;
    h.demand = [];
    earned[p.id] += income3;
    payIncome(g, p, income3);
    log(g, `\u4F4F\u5B85 ${h.id} \u5728 ${p.name} \u6D88\u8D39 $${income3}`);
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id), tip = working(p).filter((e) => e.kind === "waitress").length * (has(p, "waitress") ? 5 : 3);
    earned[id] += tip;
    payIncome(g, p, tip);
    audit.players.find((x) => x.id === id).tips = tip;
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id);
    if (working(p).some((e) => e.kind === "cfo") || has(p, "cash100") && p.milestones.cash100 < g.round) {
      const bonus = Math.ceil(earned[id] * 0.5);
      payIncome(g, p, bonus);
      earned[id] += bonus;
      audit.players.find((x) => x.id === id).cfo = bonus;
    }
  }
  for (const p of g.players) {
    p.lastIncome = earned[p.id];
    if (p.cash >= 100) award(g, p, "cash100");
  }
  g.lastDinner = earned;
  for (const row of audit.players) {
    const p = g.players.find((p2) => p2.id === row.id);
    row.total = earned[p.id];
    row.cashAfter = p.cash;
    row.inventoryAfter = { ...p.inventory };
  }
  g.lastDinnerAudit = audit;
  if (g.breaks >= 2) {
    g.phase = "finished";
    g.winner = [...g.players].sort((a, b) => b.cash - a.cash || g.order.indexOf(a.id) - g.order.indexOf(b.id))[0].id;
    log(g, `${g.players.find((p) => p.id === g.winner).name} \u83B7\u80DC`);
  } else {
    g.phase = "payday";
    g.ready = [];
  }
}

// engine/rules/payroll.mjs
function wages(g, p) {
  const total4 = p.employees.reduce((n, e) => n + (CARDS[e.kind].group === "marketing" && has(p, "billboard") ? 0 : CARDS[e.kind].salary), 0);
  return Math.max(0, total4 - (has(p, "train") ? 15 : 0) - (p.salaryCredit ?? 0));
}

// engine/rules/inventory.mjs
function cleanup(g, p, keep = {}) {
  requireRule(keep && typeof keep === "object" && !Array.isArray(keep), "\u5E93\u5B58\u9009\u62E9\u683C\u5F0F\u9519\u8BEF");
  requireRule(Object.keys(keep).every((k2) => PRODUCTS.includes(k2)), "\u672A\u77E5\u5546\u54C1");
  for (const k2 of PRODUCTS) requireRule(int(keep[k2] ?? 0, 0, p.inventory[k2]), "\u4FDD\u7559\u5E93\u5B58\u4E0D\u80FD\u8D85\u8FC7\u73B0\u6709\u5E93\u5B58");
  const oldFreezer = has(p, "freezer") && p.milestones.freezer < g.round;
  requireRule(sum(keep) <= (oldFreezer ? 10 : 0), oldFreezer ? "\u51B0\u7BB1\u53EA\u80FD\u653E 10 \u4EF6" : "\u672C\u8F6E\u6CA1\u6709\u53EF\u7528\u51B0\u7BB1\uFF0C\u5FC5\u987B\u4E22\u5F03\u5168\u90E8\u5E93\u5B58");
  if (sum(p.inventory) > sum(keep)) award(g, p, "freezer");
  p.inventory = { ...emptyInventory(), ...keep };
}

// engine/rules/marketing.mjs
function startCampaign(g, p, a) {
  const e = active(p, a.employee), c3 = CARDS[e.kind], m = g.marketingSupply.find((m2) => m2.id === a.tileId);
  requireRule(m && !g.campaigns.some((x) => x.id === m.id), "\u5E7F\u544A\u7247\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u4F7F\u7528");
  requireRule(c3.marketing >= { billboard: 1, mailbox: 2, airplane: 3, radio: 4 }[m.kind], "\u8425\u9500\u4EBA\u5458\u7B49\u7EA7\u4E0D\u8DB3");
  requireRule(PRODUCTS.includes(a.product), "\u8BF7\u9009\u62E9\u5546\u54C1");
  requireRule(int(a.duration, 1, c3.duration), "\u5E7F\u544A\u65F6\u957F\u8D85\u51FA\u80FD\u529B");
  let campaign = { id: m.id, kind: m.kind, owner: p.id, employee: e.id, product: a.product, remaining: a.duration };
  if (m.kind === "airplane") {
    requireRule(["row", "column"].includes(a.axis) && int(a.start, 0, (a.axis === "row" ? g.board.height : g.board.width) - m.w), "\u98DE\u673A\u5FC5\u987B\u5B8C\u6574\u8986\u76D6\u5730\u56FE\u5185\u884C\u5217");
    Object.assign(campaign, { axis: a.axis, start: a.start, width: m.w });
  } else {
    requireRule(int(a.x) && int(a.y), "\u5E7F\u544A\u5750\u6807\u65E0\u6548");
    const cells = campaignShape(m, a).cells;
    requireRule(emptyArea(g, cells), "\u5E7F\u544A\u987B\u653E\u5728\u7A7A\u5730");
    requireRule(cells.some((x) => adjacent(x).some((y) => road(g.board, y))), "\u5E7F\u544A\u987B\u76F8\u90BB\u9053\u8DEF");
    requireRule(c3.range === Infinity || chainDistance(g, p, cells) <= c3.range, "\u5E7F\u544A\u8D85\u51FA\u6CBF\u9053\u8DEF\u7684\u677F\u5757\u5C04\u7A0B");
    campaign.cells = cells;
  }
  if (m.kind === "billboard") award(g, p, "billboard");
  if (["radio", "airplane"].includes(m.kind)) award(g, p, m.kind);
  award(g, p, ["burger", "pizza"].includes(a.product) ? `${a.product}_marketed` : "drink_marketed");
  campaign.eternal = has(p, "billboard");
  if (campaign.eternal) campaign.remaining = null;
  e.status = "busy";
  g.campaigns.push(campaign);
  log(g, `${p.name} \u53D1\u8D77 ${m.id} \u53F7${campaign.eternal ? "\u6C38\u4E45" : ""}\u5E7F\u544A`);
}
function marketing(g) {
  for (const m of [...g.campaigns].sort((a, b) => a.id - b.id)) {
    const p = g.players.find((p2) => p2.id === m.owner), n = m.kind === "radio" && has(p, "radio") ? 2 : 1;
    for (const h of campaignHouses(g.board, m)) {
      for (let i = 0; i < n && h.demand.length < (h.garden ? 5 : 3); i++) h.demand.push(m.product);
    }
    if (!m.eternal) m.remaining--;
    if (m.remaining === 0 && !m.eternal) {
      g.campaigns = g.campaigns.filter((c3) => c3.id !== m.id);
      const e = p.employees.find((e2) => e2.id === m.employee);
      if (e) e.status = "beach";
      log(g, `\u5E7F\u544A ${m.id} \u7ED3\u675F\uFF0C\u8425\u9500\u4EBA\u5458\u8FD4\u56DE`);
    }
  }
  g.phase = "cleanup";
  g.ready = [];
  log(g, "\u8425\u9500\u6267\u884C\u5B8C\u6BD5\uFF0C\u65B0\u589E\u9700\u6C42\u5C06\u5728\u4EE5\u540E\u665A\u9910\u6D88\u8D39");
}

// engine/rules/production.mjs
function produce(g, p, a) {
  const e = active(p, a.employee), c3 = CARDS[e.kind];
  requireRule(!p.usage[e.id], "\u8BE5\u5458\u5DE5\u672C\u8F6E\u5DF2\u884C\u52A8");
  const before = { ...p.inventory };
  if (c3.produce) {
    const product = c3.product ?? a.product;
    requireRule(["burger", "pizza"].includes(product), "\u53A8\u623F\u5B66\u5F92\u53EA\u80FD\u751F\u4EA7\u6C49\u5821\u6216\u62AB\u8428");
    p.inventory[product] += c3.produce;
    award(g, p, `${product}_produced`);
  } else if (e.kind === "errand_boy") {
    requireRule(["soda", "beer", "lemonade"].includes(a.product), "\u8BF7\u9009\u62E9\u4E00\u79CD\u996E\u6599");
    p.inventory[a.product] += has(p, "errand") ? 2 : 1;
  } else if (c3.drinks) {
    const r = p.restaurants.find((r2) => r2.id === a.restaurant && r2.open);
    requireRule(r, "\u8BF7\u9009\u62E9\u5DF2\u5F00\u4E1A\u9910\u5385");
    const route2 = a.route;
    requireRule(Array.isArray(route2) && route2.length > 0 && route2.length <= g.board.width * g.board.height * 4, "\u8BF7\u9009\u62E9\u6709\u6548\u91C7\u8D2D\u8DEF\u7EBF");
    let sources = [];
    if (c3.flight) {
      const startTiles = entrances(p, r).map(tile);
      requireRule(route2.every((v) => Array.isArray(v) && v.length === 2 && int(v[0], 0, g.board.width / 5 - 1) && int(v[1], 0, g.board.height / 5 - 1)), "\u98DE\u8247\u8DEF\u7EBF\u987B\u4E3A\u5730\u56FE\u677F\u5757\u5750\u6807");
      requireRule(startTiles.some((t3) => same(t3, route2[0])), "\u98DE\u8247\u987B\u4ECE\u9910\u5385\u677F\u5757\u5F00\u59CB");
      requireRule(new Set(route2.map(key)).size === route2.length, "\u98DE\u8247\u4E0D\u80FD\u91CD\u590D\u7ECF\u8FC7\u540C\u4E00\u677F\u5757");
      requireRule(route2.every((v, i) => i === 0 || adjacent(route2[i - 1]).some((q) => same(q, v))), "\u98DE\u8247\u6BCF\u6B65\u987B\u8FDB\u5165\u6B63\u4EA4\u76F8\u90BB\u677F\u5757");
      requireRule(route2.length - 1 <= c3.range + (has(p, "cart") ? 1 : 0), "\u8D85\u51FA\u98DE\u8247\u5C04\u7A0B");
      sources = g.board.drinks.filter((d) => route2.some((t3) => same(t3, tile([d.x, d.y]))));
    } else {
      requireRule(route2.every((v) => Array.isArray(v) && road(g.board, v)), "\u91C7\u8D2D\u8DEF\u7EBF\u5FC5\u987B\u6CBF\u9053\u8DEF");
      const starts = entrances(p, r).filter((s) => adjacent(s).some((q) => same(q, route2[0])));
      requireRule(starts.length, "\u8DEF\u7EBF\u987B\u4ECE\u9910\u5385\u5165\u53E3\u65C1\u7684\u9053\u8DEF\u5F00\u59CB");
      let range = Math.min(...starts.map((s) => crossing(s, route2[0])));
      for (let i = 1; i < route2.length; i++) {
        requireRule(roadNeighbors(g.board, route2[i - 1]).some((q) => same(q, route2[i])), "\u8DEF\u7EBF\u987B\u6CBF\u76F8\u8FDE\u7684\u9053\u8DEF");
        requireRule(i < 2 || roadTurnAllowed(g.board, route2[i - 2], route2[i - 1], route2[i]), "\u7ACB\u4EA4\u6865\u7684\u4E24\u6761\u9053\u8DEF\u4E0D\u76F8\u901A\uFF0C\u4E0D\u80FD\u5728\u6865\u4E0A\u8F6C\u5F2F");
        requireRule(i < 2 || !same(route2[i], route2[i - 2]), "\u91C7\u8D2D\u8DEF\u7EBF\u4E0D\u80FD\u6389\u5934");
        range += crossing(route2[i - 1], route2[i]);
      }
      requireRule(range <= c3.range + (has(p, "cart") ? 1 : 0), "\u8D85\u51FA\u91C7\u8D2D\u5C04\u7A0B");
      sources = g.board.drinks.filter((d) => route2.some((t3) => adjacent(t3).some((q) => same(q, [d.x, d.y]))));
    }
    for (const d of sources) p.inventory[d.product] += c3.drinks + (has(p, "errand") ? 1 : 0);
  } else throw new RuleError("\u8BE5\u5458\u5DE5\u6CA1\u6709\u751F\u4EA7\u80FD\u529B");
  p.usage[e.id] = 1;
  const added = PRODUCTS.filter((k2) => p.inventory[k2] > before[k2]).map((k2) => `${PRODUCT_NAMES[k2]} ${p.inventory[k2] - before[k2]}`).join("\u3001");
  log(g, `${p.name} \u7684${c3.name} ${c3.produce ? "\u751F\u4EA7" : "\u91C7\u8D2D"}${added || "\uFF1A\u672A\u53D6\u5F97\u996E\u6599"}`);
}

// engine/rules/expansion.mjs
function develop(g, p, a) {
  const e = active(p, a.employee);
  requireRule(CARDS[e.kind].develop && !p.usage[e.id], "\u4E1A\u52A1\u5F00\u53D1\u5458\u4E0D\u53EF\u7528");
  if (a.houseId !== void 0) {
    const h = g.board.houses.find((h2) => h2.id === a.houseId);
    requireRule(h && !h.garden, "\u8BE5\u4F4F\u5B85\u4E0D\u80FD\u518D\u5EFA\u82B1\u56ED");
    requireRule(g.gardensUsed < 8 || g.gardensUsed === void 0, "\u82B1\u56ED\u7EC4\u4EF6\u5DF2\u7528\u5B8C");
    const cells = gardenCells(h, a.side);
    requireRule(cells && emptyArea(g, cells), "\u82B1\u56ED\u5FC5\u987B\u5360\u4E24\u683C\u7A7A\u5730\u5E76\u4E0E\u4F4F\u5B85\u5F62\u6210 2\xD73");
    h.cells.push(...cells);
    h.garden = true;
    g.gardensUsed = (g.gardensUsed ?? 0) + 1;
  } else {
    requireRule(int(a.x) && int(a.y), "\u4F4F\u5B85\u5750\u6807\u65E0\u6548");
    const id = a.id;
    requireRule(int(id, 21, 28) && !g.board.houses.some((h) => h.id === id), "\u6F14\u793A\u4F4F\u5B85\u7F16\u53F7\u987B\u4E3A\u53EF\u7528\u7684 21\u201328");
    const cells = rect(a.x, a.y, a.rotate ? 3 : 2, a.rotate ? 2 : 3);
    requireRule(emptyArea(g, cells) && cells.some((c3) => adjacent(c3).some((d) => road(g.board, d))), "\u65B0\u4F4F\u5B85\u987B\u5B8C\u6574\u653E\u5728\u4E34\u8DEF\u7A7A\u5730");
    g.board.houses.push({ id, cells, garden: true, demand: [], built: true });
  }
  p.usage[e.id] = 1;
}
function expand(g, p, a) {
  const e = active(p, a.employee), c3 = CARDS[e.kind];
  requireRule(c3.restaurant && !p.usage[e.id], "\u9910\u5385\u7ECF\u7406\u4E0D\u53EF\u7528");
  const move = a.move ? p.restaurants.find((r2) => r2.id === a.move) : null;
  requireRule(!a.move || e.kind === "regional_manager" && move, "\u53EA\u6709\u533A\u57DF\u7ECF\u7406\u53EF\u4EE5\u79FB\u52A8\u81EA\u5DF1\u7684\u9910\u5385");
  requireRule(move || p.restaurants.length < 3, "\u6700\u591A\u4E09\u5BB6\u9910\u5385");
  const r = { x: a.x, y: a.y, door: a.door };
  const error = restaurantPlacementError(g, p, r, false, move?.id);
  requireRule(!error, error);
  if (e.kind === "local_manager") {
    const t3 = tile(restaurantCells(r)[r.door]), tileCells = rect(t3[0] * 5, t3[1] * 5, 5, 5);
    requireRule(chainDistance(g, p, tileCells) <= 3, "\u5730\u533A\u7ECF\u7406\u53EA\u80FD\u5728\u9053\u8DEF\u5C04\u7A0B 3 \u5185\u5F00\u5E97");
  }
  if (move) Object.assign(move, r, { open: true });
  else p.restaurants.push({ ...r, id: `r${g.nextId++}`, open: e.kind === "regional_manager" });
  p.usage[e.id] = 1;
}

// engine/game.mjs
function shuffled(a, seed2) {
  let z = seed2 >>> 0 || 1;
  const rnd = () => {
    z ^= z << 13;
    z ^= z >>> 17;
    z ^= z << 5;
    return (z >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function createGame(players, { seed: seed2 = 1, mode = "fixture" } = {}) {
  requireRule(mode === "fixture", "\u6B63\u5F0F\u6A21\u5F0F\u5C1A\u672A\u89E3\u9501\uFF1A\u5730\u56FE\u548C\u7EC4\u4EF6\u6E05\u5355\u9700\u5B8C\u6210\u5B9E\u4F53\u6838\u9A8C");
  requireRule(players.length >= 2 && players.length <= 5, "\u9700\u8981 2\u20135 \u540D\u73A9\u5BB6");
  requireRule(new Set(players.map((p) => p.id)).size === players.length, "\u73A9\u5BB6\u8EAB\u4EFD\u4E0D\u80FD\u91CD\u590D");
  const order2 = shuffled(players.map((p) => p.id), seed2);
  return { version: 1, ruleset: "splotter-base-2015-third-print", componentStatus: "fixture-unverified", marketingGeometryVersion: 2, mode, seed: seed2, round: 1, phase: "setup", ceoSlots: 3, nextCeoSlots: 3, bank: players.length * 50, breaks: 0, stock: stockFor(players.length), nextId: 1, board: randomBoard(players.length, seed2), marketingSupply: marketingSupply(players.length), campaigns: [], closed: {}, submissions: {}, ready: [], order: order2, setupQueue: [...order2].reverse(), setupPass: [], setupSecond: false, orderQueue: [], chosenOrder: [], workPlayer: 0, workStep: 0, log: [], players: players.map((p) => ({ id: p.id, name: p.name ?? p.id, ai: p.ai ?? null, cash: 0, inventory: emptyInventory(), employees: [], restaurants: [], milestones: {}, reserve: null, usage: {}, trained: {}, salaryCredit: 0 })) };
}
function reveal(g) {
  for (const p of g.players) {
    const org = g.submissions[p.id], validation = validateOrg(g, p, org);
    p.org = validation.valid ? org : [];
    if (!validation.valid) log(g, `${p.name} \u7EC4\u7EC7\u4E0D\u5408\u6CD5\uFF0C\u6240\u6709\u5458\u5DE5\u56DE\u5230\u6C99\u6EE9`);
    for (const e of p.employees) if (e.status !== "busy") e.status = p.org.some((a) => a.id === e.id) ? "work" : "beach";
    p.openSlots = (validation.valid ? validation.open : g.ceoSlots) + (has(p, "airplane") ? 2 : 0);
    p.usage = {};
    p.trained = {};
    p.salaryCredit = 0;
    for (const e of working(p)) {
      const milestone = { pricing_manager: "lower", discount_manager: "lower", errand_boy: "errand", cart_operator: "cart", waitress: "waitress" }[e.kind];
      if (milestone) award(g, p, milestone);
    }
  }
  g.orderQueue = [...g.order].sort((a, b) => g.players.find((p) => p.id === b).openSlots - g.players.find((p) => p.id === a).openSlots);
  g.chosenOrder = Array(g.players.length).fill(null);
  g.submissions = {};
  g.phase = "order";
  log(g, "\u5168\u90E8\u7EC4\u7EC7\u5DF2\u516C\u5F00\uFF0C\u6309\u7A7A\u69FD\u6570\u9009\u62E9\u884C\u52A8\u987A\u4F4D");
}
function finishRound(g) {
  for (const p of g.players) {
    for (const [m, r] of Object.entries(p.milestones)) if (r === g.round) g.closed[m] = true;
    for (const r of p.restaurants) r.open = true;
    for (const e of p.employees) if (e.status !== "busy") e.status = "beach";
  }
  g.ceoSlots = g.nextCeoSlots;
  g.round++;
  g.phase = "restructure";
  g.ready = [];
  g.submissions = {};
  log(g, `\u7B2C ${g.round} \u8F6E\u5F00\u59CB`);
}
function actorIds(g) {
  if (g.phase === "setup") return [g.setupQueue[0]];
  if (g.phase === "reserve") return g.players.filter((p) => p.reserve === null).map((p) => p.id);
  if (g.phase === "restructure") return g.players.filter((p) => !g.submissions[p.id]).map((p) => p.id);
  if (g.phase === "order") return [g.orderQueue[0]];
  if (g.phase === "work") return [g.order[g.workPlayer]];
  if (["payday", "cleanup"].includes(g.phase)) return g.players.filter((p) => !g.ready.includes(p.id)).map((p) => p.id);
  if (["dinner", "marketing"].includes(g.phase)) return g.players.map((p) => p.id);
  return [];
}
function applyAction(state, playerId, a) {
  const g = structuredClone(state), p = g.players.find((p2) => p2.id === playerId);
  requireRule(p, "\u4E0D\u662F\u672C\u5C40\u73A9\u5BB6");
  if(a?.type==='withdrawRestructure'){requireRule(g.phase==='restructure'&&Object.hasOwn(g.submissions,p.id),'只能在其他人尚未全部提交重组时撤回自己的组织');delete g.submissions[p.id];log(g,`${p.name} 撤回重组，正在重新安排`);return g;}
  requireRule(actorIds(g).includes(playerId), "\u5F53\u524D\u987B\u7B49\u5F85\u5176\u4ED6\u73A9\u5BB6");
  requireRule(a && typeof a.type === "string", "\u65E0\u6548\u64CD\u4F5C");
  if (g.phase === "setup") {
    requireRule(a.type === "placeRestaurant" || a.type === "pass", "\u8BF7\u9009\u62E9\u9910\u5385\u4F4D\u7F6E");
    if (a.type === "pass") {
      requireRule(!g.setupSecond, "\u7B2C\u4E8C\u8F6E\u9009\u5740\u4E0D\u80FD\u518D\u8DF3\u8FC7");
      g.setupPass.push(p.id);
    } else {
      const r = { x: a.x, y: a.y, door: a.door, id: `r${g.nextId++}`, open: true };
      const error = restaurantPlacementError(g, p, r, true);
      requireRule(!error, error);
      p.restaurants.push(r);
      log(g, `${p.name} \u653E\u7F6E\u9996\u5BB6\u9910\u5385`);
    }
    g.setupQueue.shift();
    if (!g.setupQueue.length) {
      if (g.setupPass.length && !g.setupSecond) {
        g.setupSecond = true;
        g.setupQueue = g.order.filter((id) => g.setupPass.includes(id));
      } else g.phase = "reserve";
    }
  } else if (g.phase === "reserve") {
    requireRule(a.type === "reserve" && [100, 200, 300].includes(a.value), "\u50A8\u5907\u8BF7\u9009\u62E9 $100 / $200 / $300");
    p.reserve = a.value;
    if (g.players.every((p2) => p2.reserve !== null)) g.phase = "restructure";
  } else if (g.phase === "restructure") {
    requireRule(a.type === "restructure" && Array.isArray(a.org), "\u8BF7\u63D0\u4EA4\u7EC4\u7EC7\u67B6\u6784");
    requireRule(a.org.length <= p.employees.length && a.org.every((x) => x && typeof x.id === "string" && typeof x.parent === "string"), "\u7EC4\u7EC7\u67B6\u6784\u683C\u5F0F\u9519\u8BEF");
    g.submissions[p.id] = a.org;
    if (g.players.every((p2) => g.submissions[p2.id])) reveal(g);
  } else if (g.phase === "order") {
    requireRule(a.type === "order" && int(a.position, 0, g.players.length - 1) && g.chosenOrder[a.position] === null, "\u987A\u4F4D\u5DF2\u88AB\u9009\u62E9\u6216\u65E0\u6548");
    g.chosenOrder[a.position] = p.id;
    g.orderQueue.shift();
    if (!g.orderQueue.length) {
      g.order = g.chosenOrder;
      g.phase = "work";
      g.workPlayer = 0;
      g.workStep = 0;
    }
  } else if (g.phase === "work") {
    const step = WORK_STEPS[g.workStep];
    if (a.type === "next") {
      if (step === "train") requireRule(!p.employees.some((e) => e.virtual), "\u5E93\u5B58\u4E3A\u7A7A\u65F6\u62DB\u8058\u7684\u5458\u5DE5\u5FC5\u987B\u5728\u672C\u57F9\u8BAD\u9636\u6BB5\u664B\u5347");
      if (++g.workStep >= WORK_STEPS.length) {
        p.salaryCredit = working(p).filter((e) => CARDS[e.kind].salaryCredit).reduce((n, e) => n + (CARDS[e.kind].recruit - (p.usage[e.id] ?? 0)) * 5, 0);
        g.workStep = 0;
        if (++g.workPlayer >= g.order.length) g.phase = "dinner";
      }
    } else if (step === "recruit" && a.type === "recruit") {
      requireRule(CARDS[a.kind]?.entry, "\u53EA\u80FD\u76F4\u63A5\u62DB\u8058\u5165\u95E8\u5458\u5DE5");
      const recruiter = a.recruiter ?? "ceo", cap3 = recruiter === "ceo" ? 1 : CARDS[active(p, recruiter).kind].recruit ?? 0;
      requireRule((p.usage[recruiter] ?? 0) < cap3, "\u62DB\u8058\u6B21\u6570\u5DF2\u7528\u5B8C");
      const virtual = g.stock[a.kind] === 0;
      requireRule(!virtual || working(p).some((e) => CARDS[e.kind].train), "\u8BE5\u724C\u5E93\u5B58\u4E3A\u7A7A\uFF0C\u4E14\u6CA1\u6709\u57F9\u8BAD\u80FD\u529B");
      grant(g, p, a.kind, { virtual });
      p.usage[recruiter] = (p.usage[recruiter] ?? 0) + 1;
      p.hiredRound = (p.hiredRound ?? 0) + 1;
      if (p.hiredRound >= 3) award(g, p, "hire3");
      log(g, `${p.name} \u62DB\u8058 ${CARDS[a.kind].name}`);
    } else if (step === "train" && a.type === "train") trainEmployee(g, p, a);
    else if (step === "campaign" && a.type === "campaign") startCampaign(g, p, a);
    else if (step === "produce" && a.type === "produce") produce(g, p, a);
    else if (step === "develop" && a.type === "develop") develop(g, p, a);
    else if (step === "restaurant" && a.type === "expand") expand(g, p, a);
    else throw new RuleError("\u884C\u52A8\u4E0D\u5C5E\u4E8E\u5F53\u524D\u5B50\u9636\u6BB5");
  } else if (g.phase === "dinner") {
    requireRule(a.type === "resolve", "\u8BF7\u7ED3\u7B97\u665A\u9910");
    dinner(g);
  } else if (g.phase === "payday") {
    requireRule(a.type === "pay" && Array.isArray(a.fire ?? []), "\u8BF7\u63D0\u4EA4\u53D1\u85AA\u9009\u62E9");
    const fire = a.fire ?? [];
    requireRule(new Set(fire).size === fire.length, "\u4E0D\u80FD\u91CD\u590D\u89E3\u96C7");
    for (const id of fire) {
      const e = p.employees.find((e2) => e2.id === id);
      requireRule(e, "\u5458\u5DE5\u4E0D\u5B58\u5728");
      if (e.status === "busy") {
        requireRule(!has(p, "billboard"), "\u6C38\u4E45\u8425\u9500\u4EBA\u5458\u4E0D\u80FD\u89E3\u96C7");
        requireRule(wages(g, p) > p.cash && !p.employees.some((x) => x.status !== "busy" && CARDS[x.kind].salary > 0), "\u53EA\u6709\u5148\u89E3\u96C7\u6240\u6709\u5176\u4ED6\u5E26\u85AA\u5458\u5DE5\u540E\u4ECD\u65E0\u529B\u652F\u4ED8\uFF0C\u624D\u53EF\u5F3A\u5236\u89E3\u96C7 busy \u5458\u5DE5");
      }
      removeEmployee(g, p, e);
    }
    requireRule(!has(p, "cash100") || !p.employees.some((e) => e.kind === "cfo"), "\u9996\u6B21 $100 \u540E\u5FC5\u987B\u89E3\u96C7 CFO");
    const amount = wages(g, p);
    requireRule(p.cash >= amount, "\u73B0\u91D1\u4E0D\u8DB3\uFF0C\u8BF7\u5148\u9009\u62E9\u89E3\u96C7\u5458\u5DE5");
    p.cash -= amount;
    g.bank += amount;
    p.lastSalary = amount;
    if (amount >= 20) award(g, p, "salary20");
    g.ready.push(p.id);
    log(g, `${p.name} \u652F\u4ED8\u5DE5\u8D44 $${amount}`);
    if (g.ready.length === g.players.length) {
      g.phase = "marketing";
      g.ready = [];
    }
  } else if (g.phase === "marketing") {
    requireRule(a.type === "resolve", "\u8BF7\u7ED3\u7B97\u8425\u9500");
    marketing(g);
  } else if (g.phase === "cleanup") {
    requireRule(a.type === "cleanup", "\u8BF7\u9009\u62E9\u4FDD\u7559\u5E93\u5B58");
    cleanup(g, p, a.keep ?? {});
    g.ready.push(p.id);
    if (g.ready.length === g.players.length) {
      for (const p2 of g.players) p2.hiredRound = 0;
      finishRound(g);
    }
  }
  for (const player8 of g.players) requireRule(virtualTrainingFeasible(g, player8), "\u7A7A\u724C\u5806\u62DB\u8058\u5FC5\u987B\u4FDD\u7559\u53EF\u5B8C\u6210\u7684\u5F53\u8F6E\u664B\u5347\u8DEF\u7EBF\u548C\u57F9\u8BAD\u70B9");
  return g;
}
function viewFor(state, id) {
  const g = structuredClone(state), viewer = g.players.find((p) => p.id === id);
  g.pendingPlayers = actorIds(state);
  const seeReserves = state.breaks > 0 || viewer && has(viewer, "cash20");
  for (const p of g.players) {
    if (p.id !== id && !seeReserves) delete p.reserve;
    if (g.phase === "restructure") {
      delete p.org;
      for (const e of p.employees) if (e.status !== "busy") e.status = "available";
    }
    if (p.id !== id) delete p.trained;
  }
  g.mySubmission = state.submissions?.[id] ?? null;
  g.submitted = Object.keys(g.submissions ?? {});
  delete g.submissions;
  return g;
}

// engine/ai-kitchen.mjs
function kitchenActions(g, id) {
  if (g.phase !== "work" || WORK_STEPS[g.workStep] !== "produce") return null;
  const p = g.players.find((p2) => p2.id === id);
  const pending = p.employees.filter((e2) => e2.status === "work" && CARDS[e2.kind].produce && !p.usage?.[e2.id]);
  const e = pending.find((e2) => CARDS[e2.kind].product) ?? pending[0];
  if (!e) return null;
  const product = CARDS[e.kind].product;
  return (product ? [product] : ["burger", "pizza"]).map((product2) => ({ type: "produce", employee: e.id, product: product2 }));
}

// engine/ai-basic.mjs
var has2 = (p, k2) => p.milestones[k2] !== void 0;
var count = (p, k2) => p.employees.filter((e) => e.kind === k2).length;
var active2 = (p) => p.employees.filter((e) => e.status === "work");
function autoOrg(g, p) {
  const available = p.employees.filter((e) => !["busy"].includes(e.status));
  const managers = available.filter((e) => CARDS[e.kind].slots).sort((a, b) => CARDS[b.kind].slots - CARDS[a.kind].slots).slice(0, g.ceoSlots);
  const importance = (e) => ({ trainer: 110, guru: 115, coach: 113, marketing_trainee: 100, campaign_manager: 99, brand_manager: 98, brand_director: 97, burger_cook: 90, pizza_cook: 89, burger_chef: 100, pizza_chef: 99, errand_boy: 75, waitress: 65, recruiting_girl: 60, pricing_manager: 40, discount_manager: 42, luxuries_manager: 10 })[e.kind] ?? 50;
  const rest = available.filter((e) => !CARDS[e.kind].slots).sort((a, b) => importance(b) - importance(a) || a.id.localeCompare(b.id));
  const org = managers.map((e) => ({ id: e.id, parent: "ceo" }));
  let slots = [...Array(g.ceoSlots - managers.length).fill("ceo")];
  for (const e of managers) slots.push(...Array(CARDS[e.kind].slots).fill(e.id));
  for (let i = 0; i < Math.min(slots.length, rest.length); i++) org.push({ id: rest[i].id, parent: slots[i] });
  return org;
}
function promotionPaths(kind, depth = 3, path2 = []) {
  const out = [];
  if (depth === 0) return out;
  for (const k2 of promotions[kind]) {
    const p = [...path2, k2];
    out.push(p, ...promotionPaths(k2, depth - 1, p));
  }
  return out;
}
function candidateActions(g, id) {
  const kitchen = kitchenActions(g, id);
  if (kitchen) return kitchen;
  const p = g.players.find((p2) => p2.id === id), out = [];
  if (g.phase === "setup") return restaurantOptions(g, p, true).map((r) => ({ type: "placeRestaurant", ...r }));
  if (g.phase === "reserve") return [100, 200, 300].map((value2) => ({ type: "reserve", value: value2 }));
  if (g.phase === "restructure") return [{ type: "restructure", org: autoOrg(g, p) }, { type: "restructure", org: [] }];
  if (g.phase === "order") return g.chosenOrder.flatMap((v, position) => v === null ? [{ type: "order", position }] : []);
  if (["dinner", "marketing"].includes(g.phase)) return [{ type: "resolve" }];
  if (g.phase === "cleanup") {
    const keep = {};
    let n = 0;
    if (has2(p, "freezer") && p.milestones.freezer < g.round) for (const k2 of PRODUCTS) {
      keep[k2] = Math.min(p.inventory[k2], 10 - n);
      n += keep[k2];
    }
    return [{ type: "cleanup", keep }];
  }
  if (g.phase === "payday") {
    const copy = structuredClone(p), fire = [];
    for (const e of [...copy.employees].sort((a, b) => CARDS[b.kind].salary - CARDS[a.kind].salary)) {
      if (e.kind === "cfo" && has2(copy, "cash100") || wages(g, copy) > copy.cash && e.status !== "busy" && CARDS[e.kind].salary > 0) {
        fire.push(e.id);
        copy.employees = copy.employees.filter((x) => x.id !== e.id);
      }
    }
    for (const e of [...copy.employees]) if (e.status === "busy" && wages(g, copy) > copy.cash) {
      fire.push(e.id);
      copy.employees = copy.employees.filter((x) => x.id !== e.id);
    }
    return [{ type: "pay", fire }];
  }
  if (g.phase !== "work") return [];
  const step = WORK_STEPS[g.workStep];
  if (step === "recruit") {
    const recruiters = [{ id: "ceo", cap: 1 }, ...active2(p).filter((e) => CARDS[e.kind].recruit).map((e) => ({ id: e.id, cap: CARDS[e.kind].recruit }))];
    const canTrainVirtual = active2(p).some((e) => CARDS[e.kind].train && (p.usage[e.id] ?? 0) < CARDS[e.kind].train);
    for (const r of recruiters) if ((p.usage[r.id] ?? 0) < r.cap) {
      for (const [kind, c3] of Object.entries(CARDS)) if (c3.entry && (g.stock[kind] > 0 || canTrainVirtual)) out.push({ type: "recruit", kind, recruiter: r.id });
    }
  } else if (step === "train") {
    for (const e of p.employees.filter((e2) => e2.status === "beach")) for (const t3 of active2(p).filter((t4) => CARDS[t4.kind].train)) {
      const n = CARDS[t3.kind].train - (p.usage[t3.id] ?? 0);
      for (const path2 of promotionPaths(e.kind, n)) out.push({ type: "train", employee: e.id, path: path2, trainers: Array(path2.length).fill(t3.id) });
    }
  } else if (step === "campaign") {
    for (const e of active2(p).filter((e2) => CARDS[e2.kind].marketing)) {
      const opts = campaignOptions(g, p, e).map((o) => {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId);
        return { o, coverage: campaignHouses(g.board, campaignShape(m, o)).length };
      }).sort((a, b) => b.coverage - a.coverage).slice(0, 12);
      for (const { o } of opts) for (const product of PRODUCTS) out.push({ type: "campaign", employee: e.id, ...o, product, duration: CARDS[e.kind].duration });
    }
  } else if (step === "produce") for (const e of active2(p).filter((e2) => !p.usage[e2.id])) {
    const c3 = CARDS[e.kind];
    if (c3.produce) for (const product of c3.product ? [c3.product] : ["burger", "pizza"]) out.push({ type: "produce", employee: e.id, product });
    else if (e.kind === "errand_boy") for (const product of ["beer", "soda", "lemonade"]) out.push({ type: "produce", employee: e.id, product });
  }
  out.push({ type: "next" });
  return out;
}
function score(g, p, a) {
  if (a.type === "placeRestaurant") return -g.board.houses.reduce((n, h) => n + Math.min(10, chainDistance({ ...g, players: g.players.map((o) => o.id === p.id ? { ...p, restaurants: [{ ...a, open: true }] } : o) }, { ...p, restaurants: [{ ...a, open: true }] }, h.cells)), 0);
  if (a.type === "reserve") return a.value === 200 ? 100 : 0;
  if (a.type === "restructure") return a.org.length * 10;
  if (a.type === "order") return -a.position;
  if (a.type === "recruit") {
    let desired;
    if (!count(p, "trainer") && !has2(p, "train")) desired = "trainer";
    else if (!p.employees.some((e) => CARDS[e.kind].produce)) desired = "kitchen_trainee";
    else if (!p.employees.some((e) => CARDS[e.kind].marketing)) desired = "marketing_trainee";
    else if (p.employees.length > 3 && !p.employees.some((e) => CARDS[e.kind].slots)) desired = "management_trainee";
    else if (!count(p, "errand_boy")) desired = "errand_boy";
    else if (!count(p, "waitress")) desired = "waitress";
    else if (p.employees.filter((e) => CARDS[e.kind].slots).length < 2 && p.employees.length > 5) desired = "management_trainee";
    else if (!count(p, "kitchen_trainee") && !p.employees.some((e) => e.kind === "pizza_cook")) desired = "kitchen_trainee";
    else desired = "waitress";
    return a.kind === desired ? 100 : 5 - count(p, a.kind) * 10;
  }
  if (a.type === "train") {
    const final = a.path.at(-1), source = p.employees.find((e) => e.id === a.employee).kind;
    if (final === "burger_cook" && !count(p, "burger_cook")) return 95;
    if (final === "pizza_cook" && !count(p, "pizza_cook") && p.cash >= 10) return 90;
    if (["junior_vp", "vice_president", "senior_vp"].includes(final) && p.employees.length > 5) return 70;
    if (["burger_chef", "pizza_chef"].includes(final) && p.cash > 30) return 65;
    if (CARDS[final].group === "marketing" && p.cash > 40) return 50;
    if (source === "management_trainee" && final === "new_business_developer") return -20;
    return -10;
  }
  if (a.type === "campaign") {
    const capable = p.employees.reduce((n, e) => n + (CARDS[e.kind].product === a.product ? CARDS[e.kind].produce : e.kind === "kitchen_trainee" && ["burger", "pizza"].includes(a.product) ? 1 : e.kind === "errand_boy" && !["burger", "pizza"].includes(a.product) ? 2 : 0), 0);
    const m = g.marketingSupply.find((m2) => m2.id === a.tileId), cm = campaignShape(m, a), houses = campaignHouses(g.board, cm);
    return capable ? 30 + Math.min(capable, houses.length) * 7 - houses.reduce((n, h) => n + Math.min(8, chainDistance(g, p, h.cells)), 0) : -20;
  }
  if (a.type === "produce") {
    const demand = g.board.houses.reduce((n, h) => n + h.demand.filter((k2) => k2 === a.product).length, 0);
    return 30 + demand * 8 - p.inventory[a.product];
  }
  if (a.type === "next") return 0;
  return 10;
}
function chooseAction(observation, id, level = "normal") {
  const profile = LEVELS[level];
  if (!profile?.available) throw new Error("\u8BE5 AI \u6863\u4F4D\u5C1A\u672A\u5B9E\u73B0");
  const p = observation.players.find((p2) => p2.id === id);
  const g = structuredClone(observation);
  g.submissions = {};
  if (g.phase === "restructure") {
    for (const q of g.players) for (const e of q.employees) if (e.status === "available") e.status = "beach";
  }
  const candidates = candidateActions(g, id), scored = [];
  for (const a of candidates) {
    try {
      applyAction(g, id, a);
      scored.push({ a, value: score(g, p, a) });
    } catch {
    }
  }
  if (!scored.length) throw new Error(`AI \u65E0\u5408\u6CD5\u5019\u9009\uFF1A${g.phase}`);
  if (level === "easy") {
    if (g.phase === "work" && WORK_STEPS[g.workStep] === "train") return scored.find((x) => x.a.type === "next")?.a ?? scored[0].a;
    if (g.phase === "reserve") return scored.find((x) => x.a.value === 100).a;
    if (g.phase === "setup") return scored[(g.round + g.order.indexOf(id) * 7) % scored.length].a;
  }
  scored.sort((a, b) => b.value - a.value);
  return scored[0].a;
}

// engine/ai-market.mjs
var distances = /* @__PURE__ */ new Map();
var geometries = /* @__PURE__ */ new WeakMap();
var markets = /* @__PURE__ */ new WeakMap();
var sceneCache = /* @__PURE__ */ new WeakMap();
function distance(g, p, cells) {
  let geometry = geometries.get(g.board);
  if (!geometry) {
    geometry = [g.board.width, g.board.height, g.board.roads.join(";"), g.board.bridges?.join(";"), JSON.stringify(g.board.tiles ?? [])].join("/");
    geometries.set(g.board, geometry);
  }
  const entry = p.restaurants.filter((r) => r.open).flatMap((r) => entrances(p, r)), key3 = geometry + "|" + JSON.stringify(entry) + "|" + JSON.stringify(cells);
  if (distances.has(key3)) return distances.get(key3);
  const d = chainDistance(g, p, cells);
  if (distances.size > 12e3) distances.clear();
  distances.set(key3, d);
  return d;
}
var zeros = () => Object.fromEntries(PRODUCTS.map((k2) => [k2, 0]));
var has3 = (p, k2) => p.milestones[k2] !== void 0;
function capacity(p, employees) {
  const fixed = zeros();
  let food = 0, drink = 0;
  for (const e of employees) {
    if (e.virtual || e.status === "busy") continue;
    const c3 = CARDS[e.kind];
    if (c3.product) fixed[c3.product] += c3.produce;
    else if (c3.produce) food += c3.produce;
    else if (e.kind === "errand_boy") drink += has3(p, "errand") ? 2 : 1;
    else if (c3.drinks) for (const k2 of ["beer", "soda", "lemonade"]) fixed[k2] += c3.drinks + (has3(p, "errand") ? 1 : 0);
  }
  return { fixed, food, drink };
}
var needs = (h) => {
  const n = zeros();
  for (const k2 of h.demand) n[k2]++;
  return n;
};
function covers(s, n) {
  return Math.max(0, n.burger - s.fixed.burger) + Math.max(0, n.pizza - s.fixed.pizza) <= s.food && ["beer", "soda", "lemonade"].reduce((v, k2) => v + Math.max(0, n[k2] - s.fixed[k2]), 0) <= s.drink;
}
function consume(s, n) {
  for (const k2 of PRODUCTS) {
    const used = Math.min(n[k2], s.fixed[k2]);
    s.fixed[k2] -= used;
    if (k2 === "burger" || k2 === "pizza") s.food -= n[k2] - used;
    else s.drink -= n[k2] - used;
  }
}
function scenes(g) {
  if (sceneCache.has(g)) return sceneCache.get(g);
  const result = [{ houses: g.board.houses, weight: 1 }];
  if (g.campaigns.length && !["cleanup", "finished", "setup", "reserve"].includes(g.phase)) for (const cleared of [false, true]) {
    const copy = structuredClone(g);
    copy.log = [];
    if (cleared) copy.board.houses.forEach((h) => {
      h.demand = [];
    });
    marketing(copy);
    result.push({ houses: copy.board.houses, weight: cleared ? 0.65 : 0.35 });
  }
  sceneCache.set(g, result);
  return result;
}
function saleValue(p, h, unitPrice) {
  return h.demand.reduce((n, k2) => n + unitPrice * (h.garden ? 2 : 1) + (has3(p, ["burger", "pizza"].includes(k2) ? `${k2}_marketed` : "drink_marketed") ? 5 : 0), 0);
}
function rivalCost(g, p, h) {
  const n = needs(h);
  return Math.min(...g.players.filter((o) => o.id !== p.id && covers(capacity(o, o.employees), n)).map((o) => distance(g, o, h.cells) + price(o) + (g.order.indexOf(o.id) < g.order.indexOf(p.id) ? -0.01 : 0)));
}
function campaignRivalCost(g, p, h, product) {
  const demand = h.demand.length < (h.garden ? 5 : 3) ? [...h.demand, product] : h.demand;
  return rivalCost(g, p, { ...h, demand });
}
function foodInvestmentScore(g, p, product) {
  const marketed = `${product}_marketed`, produced = `${product}_produced`;
  const marketers = p.employees.filter((e) => CARDS[e.kind].marketing && e.status !== "busy");
  const ownAds = g.campaigns.some((m) => m.owner === p.id && m.product === product);
  let count3 = 0, competition = 0;
  for (const h of g.board.houses) {
    const d = distance(g, p, h.cells);
    if (!Number.isFinite(d)) continue;
    if (!ownAds && !h.demand.includes(product) && !marketers.some((e) => d <= CARDS[e.kind].range)) continue;
    count3++;
    const menu = { ...h, demand: [...h.demand.slice(0, (h.garden ? 5 : 3) - 1), product] }, n = needs(menu);
    for (const o of g.players.filter((o2) => o2.id !== p.id)) {
      const gap = price(o) + distance(g, o, h.cells) - price(p) - d;
      if (gap > 1 || !covers(capacity(o, o.employees), n)) continue;
      competition += ((gap <= 0 ? 8 : 3) + (has3(o, marketed) && !has3(p, marketed) ? 6 : 0)) / Math.max(1, g.players.length - 1);
    }
  }
  if (!count3) return 0;
  const marketingValue = has3(p, marketed) ? 15 : !g.closed[marketed] && marketers.length ? 10 : 0;
  const productionValue = !has3(p, produced) && !g.closed[produced] && g.stock[`${product}_cook`] > 0 ? 8 : 0;
  return marketingValue + productionValue - Math.min(24, competition / count3);
}
function marketContext(g, id) {
  let byPlayer = markets.get(g);
  if (!byPlayer) {
    byPlayer = /* @__PURE__ */ new Map();
    markets.set(g, byPlayer);
  }
  if (byPlayer.has(id)) return byPlayer.get(id);
  const p = g.players.find((p2) => p2.id === id), supply = capacity(p, p.employees), demand = zeros(), rows2 = [];
  let blockedValue = 0, menuGap = 0;
  for (const scene of scenes(g)) {
    const amounts = zeros(), houses = [];
    for (const h of scene.houses) {
      if (!h.demand.length) continue;
      const d = distance(g, p, h.cells);
      if (!Number.isFinite(d)) continue;
      const rival = rivalCost(g, p, h), gap = price(p) + d - rival;
      if (gap > 3 || saleValue(p, h, price(p)) <= 0) continue;
      const n = needs(h);
      for (const k2 of PRODUCTS) amounts[k2] += n[k2];
      houses.push({ h, n, d, rival });
      if (!covers(supply, n)) menuGap = Math.max(menuGap, h.demand.length);
      else if (gap > 0) blockedValue += saleValue(p, h, price(p)) * scene.weight;
    }
    for (const k2 of PRODUCTS) demand[k2] = Math.max(demand[k2], amounts[k2]);
    rows2.push({ houses, weight: scene.weight });
  }
  const deficits = Object.fromEntries(PRODUCTS.map((k2) => [k2, Math.max(0, demand[k2] - supply.fixed[k2] - (["burger", "pizza"].includes(k2) ? supply.food : supply.drink))]));
  menuGap = Math.max(menuGap, ...Object.values(deficits));
  const context = { demand, deficits, rows: rows2, menuGap, blockedValue };
  byPlayer.set(id, context);
  return context;
}
function opportunity(g, p, employees, ctx, unitPrice = price(p)) {
  let value2 = 0, totalWeight = 0;
  for (const scene of ctx.rows) {
    const s = capacity(p, employees);
    let money = 0;
    for (const row of scene.houses) {
      if (!covers(s, row.n)) continue;
      const gap = unitPrice + row.d - row.rival;
      const chance = gap <= 0 ? 1 : gap <= 3 ? Math.max(0.1, 0.5 - gap * 0.12) : 0;
      if (chance > 0) {
        money += saleValue(p, row.h, unitPrice) * chance;
        consume(s, row.n);
      }
    }
    value2 += money * scene.weight;
    totalWeight += scene.weight;
  }
  return totalWeight ? value2 / totalWeight : 0;
}
function marketAssetValue(g, p) {
  return opportunity(g, p, p.employees, marketContext(g, p.id));
}
function marketActionScore(g, p, a, ctx = marketContext(g, p.id)) {
  if (!ctx.rows.some((r) => r.houses.length)) return 0;
  let after, delta = 0, before = p.employees;
  if (a.type === "recruit") {
    after = [...before, { kind: a.kind, status: "beach" }];
    delta = CARDS[a.kind].price ?? 0;
  } else if (a.type === "train") {
    const from = before.find((e) => e.id === a.employee);
    after = before.map((e) => e.id === a.employee ? { ...e, kind: a.path.at(-1) } : e);
    delta = (CARDS[a.path.at(-1)].price ?? 0) - (CARDS[from.kind].price ?? 0);
  } else if (a.type === "restructure") {
    before = p.employees.filter((e) => e.status === "work");
    const ids = new Set(a.org.map((x) => x.id));
    after = p.employees.filter((e) => ids.has(e.id));
    delta = 10 + (has3(p, "lower") ? -1 : 0) + after.reduce((n, e) => n + (CARDS[e.kind].price ?? 0), 0) - price(p);
  } else return 0;
  const oldCap = capacity(p, before), newCap = capacity(p, after);
  let score4 = (opportunity(g, p, after, ctx, price(p) + delta) - opportunity(g, p, before, ctx)) * 1.6;
  for (const k2 of PRODUCTS) {
    const old = oldCap.fixed[k2] + (["burger", "pizza"].includes(k2) ? oldCap.food : oldCap.drink), now = newCap.fixed[k2] + (["burger", "pizza"].includes(k2) ? newCap.food : newCap.drink);
    score4 += (Math.min(ctx.demand[k2], now) - Math.min(ctx.demand[k2], old)) * 9;
    if (a.type !== "restructure" && ctx.demand[k2] > 0 && old === 0 && now > 0) score4 += 70;
  }
  if (a.type === "restructure" && ctx.menuGap > 0) {
    const teachers = after.filter((e) => CARDS[e.kind].train);
    if (teachers.length) for (const e of p.employees.filter((e2) => !after.includes(e2) && e2.status !== "busy")) {
      if (e.kind === "kitchen_trainee" && (ctx.deficits.pizza || ctx.deficits.burger) || e.kind === "pizza_cook" && ctx.deficits.pizza || e.kind === "burger_cook" && ctx.deficits.burger) score4 += 25;
    }
  }
  if ((a.type === "recruit" || a.type === "train") && ctx.menuGap > 0 && score4 <= 0) score4 -= 30;
  return score4;
}

// engine/ai-sales.mjs
var has4 = (p, k2) => p.milestones[k2] !== void 0;
var active3 = (p) => p.employees.filter((e) => e.status === "work");
var needed = (h) => Object.fromEntries(PRODUCTS.map((k2) => [k2, h.demand.filter((x) => x === k2).length]));
var routeCache = /* @__PURE__ */ new Map();
var stockCache = /* @__PURE__ */ new WeakMap();
function drinkChoices(g, p, e) {
  const signature4 = JSON.stringify([g.board.width, g.board.height, g.board.roads, g.board.bridges, g.board.tiles, g.board.drinks, p.restaurants, p.restaurants.map((r) => entrances(p, r)), e.kind, has4(p, "cart"), has4(p, "errand"), PRODUCTS.map((k2) => g.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0))]);
  if (routeCache.has(signature4)) return routeCache.get(signature4);
  const c3 = CARDS[e.kind], choices = buyerRoutes(g, p, e, 8).map((a) => {
    const sources = g.board.drinks.filter((d) => a.route.some((v) => c3.flight ? key(tile([d.x, d.y])) === key(v) : adjacent(v).some((q) => key(q) === key([d.x, d.y]))));
    return Object.fromEntries(PRODUCTS.map((k2) => [k2, sources.filter((d) => d.product === k2).length * (c3.drinks + (has4(p, "errand") ? 1 : 0))]));
  });
  if (routeCache.size > 600) routeCache.clear();
  routeCache.set(signature4, choices);
  return choices;
}
function menuPotential(menus, stock) {
  let score4 = 0;
  for (const { h, n } of menus) {
    const fraction = PRODUCTS.reduce((v, k2) => v + Math.min(stock[k2], n[k2]), 0) / h.demand.length, complete = PRODUCTS.every((k2) => stock[k2] >= n[k2]);
    score4 += (complete ? 2 : 0.35 * fraction) * h.demand.length * (h.garden ? 2 : 1);
  }
  return score4;
}
function productionStocks(g, p, { width = 12 } = {}) {
  let cache3 = stockCache.get(g.board);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    stockCache.set(g.board, cache3);
  }
  const signature4 = JSON.stringify([g.board.houses, g.board.drinks, p.inventory, p.restaurants, p.restaurants.map((r) => entrances(p, r)), p.employees.filter((e) => e.status === "work").map((e) => [e.id, e.kind, !!p.usage?.[e.id]]), has4(p, "errand"), has4(p, "cart"), width]);
  if (cache3.has(signature4)) return cache3.get(signature4);
  const menus = g.board.houses.filter((h) => h.demand.length && Number.isFinite(distance(g, p, h.cells))).map((h) => ({ h, n: needed(h) }));
  let rows2 = [{ ...p.inventory }];
  const workers = active3(p).filter((e) => !p.usage?.[e.id]);
  workers.sort((a, b) => Number(!!CARDS[b.kind].product) - Number(!!CARDS[a.kind].product));
  for (const e of workers) {
    const c3 = CARDS[e.kind];
    let choices = [];
    if (c3.produce) choices = (c3.product ? [c3.product] : ["burger", "pizza"]).map((k2) => ({ [k2]: c3.produce }));
    else if (e.kind === "errand_boy") choices = ["soda", "beer", "lemonade"].map((k2) => ({ [k2]: has4(p, "errand") ? 2 : 1 }));
    else if (c3.drinks) choices = drinkChoices(g, p, e);
    if (!choices.length) continue;
    const unique3 = /* @__PURE__ */ new Map();
    for (const stock of rows2) for (const added of choices) {
      const next2 = Object.fromEntries(PRODUCTS.map((k2) => [k2, stock[k2] + (added[k2] ?? 0)]));
      unique3.set(PRODUCTS.map((k2) => next2[k2]).join(","), next2);
    }
    rows2 = [...unique3.values()].sort((a, b) => menuPotential(menus, b) - menuPotential(menus, a)).slice(0, width);
  }
  rows2 = Object.freeze(rows2.map((row) => Object.freeze(row)));
  if (cache3.size > 400) cache3.clear();
  cache3.set(signature4, rows2);
  return rows2;
}
function saleScene(g) {
  const players = g.players.map((p) => ({ p, unitPrice: price(p), wait: active3(p).filter((e) => e.kind === "waitress").length, order: g.order.indexOf(p.id) }));
  return [...g.board.houses].sort((a, b) => a.id - b.id).filter((h) => h.demand.length).map((h) => ({ h, n: needed(h), offers: players.map((row) => ({ ...row, d: distance(g, row.p, h.cells) })).filter((x) => Number.isFinite(x.d)).sort((a, b) => a.unitPrice + a.d - b.unitPrice - b.d || b.wait - a.wait || a.order - b.order) }));
}
function salesOutcome(g, input, scene = saleScene(g)) {
  const stocks = Object.fromEntries(g.players.map((p) => [p.id, { ...input[p.id] }])), money = Object.fromEntries(g.players.map((p) => [p.id, 0])), served = [];
  for (const { h, n, offers } of scene) {
    const winner2 = offers.find(({ p }) => PRODUCTS.every((k2) => stocks[p.id][k2] >= n[k2]));
    if (winner2) {
      const { p, unitPrice } = winner2;
      served.push({ houseId: h.id, playerId: p.id });
      for (const k2 of h.demand) {
        stocks[p.id][k2]--;
        money[p.id] += unitPrice * (h.garden ? 2 : 1) + (has4(p, ["burger", "pizza"].includes(k2) ? `${k2}_marketed` : "drink_marketed") ? 5 : 0);
      }
    }
  }
  for (const p of g.players) {
    money[p.id] += active3(p).filter((e) => e.kind === "waitress").length * (has4(p, "waitress") ? 5 : 3);
    if (active3(p).some((e) => e.kind === "cfo") || has4(p, "cash100") && p.milestones.cash100 < g.round) money[p.id] += Math.ceil(money[p.id] * 0.5);
  }
  return { money, stocks, served };
}
function salesFromStocks(g, input, scene = saleScene(g)) {
  return salesOutcome(g, input, scene).money;
}
function forecastOutcome(g, { produce: produce3 = true } = {}) {
  if (!produce3) return salesOutcome(g, Object.fromEntries(g.players.map((p) => [p.id, p.inventory])));
  const choices = Object.fromEntries(g.players.map((p) => [p.id, productionStocks(g, p)])), stocks = Object.fromEntries(g.players.map((p) => [p.id, choices[p.id][0]])), scene = saleScene(g);
  for (const id of g.order) {
    let best = stocks[id], value2 = -Infinity;
    for (const option of choices[id]) {
      const income3 = salesFromStocks(g, { ...stocks, [id]: option }, scene), score4 = income3[id];
      if (score4 > value2) {
        best = option;
        value2 = score4;
      }
    }
    stocks[id] = best;
  }
  return salesOutcome(g, stocks, scene);
}
function forecast(g, options) {
  return forecastOutcome(g, options).money;
}

// engine/ai-schedules.mjs
var has5 = (p, k2) => p.milestones[k2] !== void 0;
function revenueOrganizations(g, p, seeds, { budget = 100, width = 6 } = {}) {
  const available = p.employees.filter((e) => e.status !== "busy" && !e.virtual), staff = available.filter((e) => !CARDS[e.kind].slots), managerSets = /* @__PURE__ */ new Map();
  for (const seed2 of seeds) {
    const ids = seed2.org.filter((x) => available.some((e) => e.id === x.id && CARDS[e.kind].slots)).map((x) => x.id).sort();
    managerSets.set(ids.join(","), ids);
  }
  const layout = (managers, ids) => {
    const org = managers.map((id) => ({ id, parent: "ceo" })), slots = Array(Math.max(0, g.ceoSlots - managers.length)).fill("ceo");
    for (const id of managers) slots.push(...Array(CARDS[p.employees.find((e) => e.id === id).kind].slots).fill(id));
    ids.forEach((id, i) => {
      if (i < slots.length) org.push({ id, parent: slots[i] });
    });
    return org;
  };
  const memo = /* @__PURE__ */ new Map();
  const score4 = (org) => {
    const key3 = JSON.stringify([...org].sort((a, b) => a.id.localeCompare(b.id)));
    if (memo.has(key3)) return memo.get(key3);
    if (memo.size >= budget || !validateOrg(g, p, org).valid) return null;
    const ids = new Set(org.map((x) => x.id)), copy = { ...p, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" })) };
    const income3 = forecast({ ...g, players: g.players.map((o) => o.id === p.id ? copy : o) }), on = copy.employees.filter((e) => e.status === "work");
    let future = 0;
    for (const e of on) {
      const c3 = CARDS[e.kind];
      if (c3.train) {
        const trainees = copy.employees.filter((t3) => t3.status === "beach" && promotions[t3.kind].length);
        future += trainees.length ? (has5(p, "train") ? 3 : 14) + c3.train * 2 : -8;
      }
      if (c3.recruit) future += Math.max(0, 6 - g.round) * c3.recruit * 1.5;
    }
    const row = { type: "restructure", org, score: income3[p.id] + future };
    memo.set(key3, row);
    return row;
  };
  let beam = seeds.map((s) => score4(s.org)).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, width);
  for (const managers of [...managerSets.values()].slice(0, 4)) {
    const capacity5 = g.ceoSlots - managers.length + managers.reduce((n, id) => n + CARDS[p.employees.find((e) => e.id === id).kind].slots, 0);
    const relevant = staff.filter((e) => CARDS[e.kind].produce || CARDS[e.kind].drinks || CARDS[e.kind].price).slice(0, 14);
    for (let i = 0; i < relevant.length; i++) for (let j = i + 1; j < relevant.length; j++) {
      const ids = [relevant[i].id, relevant[j].id];
      for (const e of staff.filter((e2) => e2.kind === "waitress")) if (ids.length < capacity5) ids.push(e.id);
      const row = score4(layout(managers, ids));
      if (row) beam.push(row);
    }
  }
  beam = beam.sort((a, b) => b.score - a.score).slice(0, width);
  for (let depth = 0; depth < 3 && memo.size < budget; depth++) {
    const next2 = [...beam];
    for (const row of beam) {
      const managers = row.org.filter((x) => CARDS[p.employees.find((e) => e.id === x.id).kind].slots).map((x) => x.id), ids = row.org.filter((x) => !managers.includes(x.id)).map((x) => x.id), capacity5 = g.ceoSlots - managers.length + managers.reduce((n, id) => n + CARDS[p.employees.find((e) => e.id === id).kind].slots, 0);
      for (const e of staff.filter((e2) => !ids.includes(e2.id))) {
        const sets = ids.length < capacity5 ? [[...ids, e.id]] : ids.map((id) => ids.map((v) => v === id ? e.id : v));
        for (const chosen of sets) {
          const candidate = score4(layout(managers, chosen));
          if (candidate) next2.push(candidate);
        }
      }
      for (const id of ids) {
        const candidate = score4(layout(managers, ids.filter((v) => v !== id)));
        if (candidate) next2.push(candidate);
      }
    }
    beam = [...new Map(next2.map((r) => [JSON.stringify(r.org), r])).values()].sort((a, b) => b.score - a.score).slice(0, width);
  }
  return [...memo.values()].sort((a, b) => b.score - a.score).slice(0, 8).map(({ score: score5, ...a }) => a);
}

// engine/ai-payroll.mjs
var scenes2 = /* @__PURE__ */ new WeakMap();
var values = /* @__PURE__ */ new WeakMap();
var cashFlowTrouble = (g, p) => g.round >= 8 && wages(g, p) > (p.lastIncome ?? 0);
function payrollIncome(g, p) {
  let future = scenes2.get(g);
  if (!future) {
    future = structuredClone(g);
    future.log = [];
    marketing(future);
    future.phase = "restructure";
    future.round = g.round + 1;
    future.players.forEach((o) => {
      o.usage = {};
      o.inventory = emptyInventory();
    });
    scenes2.set(g, future);
  }
  let cache3 = values.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    values.set(g, cache3);
  }
  const key3 = p.id + ":" + p.employees.map((e) => e.id).sort().join(",");
  if (cache3.has(key3)) return cache3.get(key3);
  const own3 = { ...p, usage: {}, inventory: emptyInventory() }, state = { ...future, players: future.players.map((o) => o.id === p.id ? own3 : o) }, seeds = organizationCandidates(state, own3);
  const candidates = [...seeds, ...revenueOrganizations(state, own3, seeds, { budget: 40, width: 4 })];
  let best = 0;
  for (const a of candidates) {
    const ids = new Set(a.org.map((x) => x.id)), staff = own3.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" }));
    const income3 = forecast({ ...state, players: state.players.map((o) => o.id === p.id ? { ...own3, employees: staff } : o) })[p.id];
    best = Math.max(best, income3);
  }
  cache3.set(key3, best);
  return best;
}
function retrenchmentGroups(g, p) {
  if (!cashFlowTrouble(g, p)) return [];
  const paid = p.employees.filter((e) => e.status !== "busy" && CARDS[e.kind].salary > 0);
  return [paid.filter((e) => e.status === "beach").map((e) => e.id), paid.filter((e) => CARDS[e.kind].train || CARDS[e.kind].recruit).map((e) => e.id), paid.map((e) => e.id)].filter((ids) => ids.length);
}

// engine/ai-economy.mjs
var has6 = (p, k2) => p.milestones[k2] !== void 0;
var beforeDinner = (g) => ["restructure", "order", "work", "dinner"].includes(g.phase);
var worldsCache = /* @__PURE__ */ new WeakMap();
var cycleCache = /* @__PURE__ */ new WeakMap();
var orgCache = /* @__PURE__ */ new WeakMap();
var bonusCache = /* @__PURE__ */ new WeakMap();
var opponentTemplates = /* @__PURE__ */ new Map();
function economicView(g, id) {
  return {
    version: g.version ?? 1,
    round: g.round,
    phase: g.phase,
    seed: g.seed,
    ceoSlots: g.ceoSlots,
    nextCeoSlots: g.nextCeoSlots,
    bank: g.bank,
    breaks: g.breaks,
    stock: { ...g.stock },
    closed: { ...g.closed },
    nextId: g.nextId ?? 1,
    board: structuredClone(g.board),
    marketingSupply: structuredClone(g.marketingSupply),
    campaigns: structuredClone(g.campaigns),
    order: [...g.order],
    workStep: g.workStep,
    workPlayer: g.workPlayer,
    ready: [...g.ready ?? []],
    submissions: {},
    log: [],
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      ai: p.ai,
      cash: p.cash,
      lastIncome: p.lastIncome,
      lastSalary: p.lastSalary,
      employees: p.employees.map((e) => ({ id: e.id, kind: e.kind, status: e.status, virtual: !!e.virtual })),
      restaurants: structuredClone(p.restaurants),
      inventory: { ...p.inventory },
      milestones: { ...p.milestones },
      usage: { ...p.usage ?? {} },
      trained: p.id === id ? structuredClone(p.trained ?? {}) : {},
      salaryCredit: p.salaryCredit ?? 0,
      hiredRound: p.hiredRound ?? 0
    }))
  };
}
function companyWithOrg(g, p, org) {
  const ids = new Set(org.map((x) => x.id)), copy = { ...p, milestones: { ...p.milestones }, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" })) };
  if (g.phase === "restructure") {
    copy.usage = {};
    copy.trained = {};
    copy.salaryCredit = 0;
  }
  for (const e of copy.employees.filter((e2) => e2.status === "work")) {
    const key3 = { pricing_manager: "lower", discount_manager: "lower", errand_boy: "errand", cart_operator: "cart", waitress: "waitress" }[e.kind];
    if (key3 && !has6(copy, key3) && !g.closed[key3]) copy.milestones[key3] = g.round;
  }
  return copy;
}
var replace = (g, p) => ({ ...g, players: g.players.map((o) => o.id === p.id ? p : o) });
var credit = (p) => p.employees.filter((e) => e.status === "work" && CARDS[e.kind].salaryCredit).reduce((n, e) => n + Math.max(0, CARDS[e.kind].recruit - (p.usage[e.id] ?? 0)) * 5, 0);
function paidWages(g, p) {
  return wages(g, beforeDinner(g) ? { ...p, salaryCredit: credit(p) } : p);
}
function publicOpponentWorlds(g, id, { memoizeTemplates = true } = {}) {
  let cache3 = worldsCache.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    worldsCache.set(g, cache3);
  }
  if (memoizeTemplates && cache3.has(id)) return cache3.get(id);
  const base = economicView(g, id);
  if (g.phase !== "restructure") {
    const rows2 = [{ state: base, weight: 1 }];
    cache3.set(id, rows2);
    return rows2;
  }
  const signature4 = JSON.stringify([id, base.round, base.ceoSlots, base.board, base.closed, base.campaigns, base.order, base.players.map((p) => [p.id, p.employees, p.inventory, p.restaurants, p.milestones, p.usage, p.lastIncome])]);
  let templates = memoizeTemplates ? opponentTemplates.get(signature4) : null;
  if (!templates) {
    templates = /* @__PURE__ */ new Map();
    for (const p of base.players.filter((p2) => p2.id !== id)) {
      const opts = organizationCandidates(base, p), rows2 = opts.map((a) => {
        const own3 = companyWithOrg(base, p, a.org), solo = { ...base, players: base.players.map((o) => o.id === p.id ? own3 : o.id === id ? o : { ...o, employees: o.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : "beach" })) }) };
        return { a, income: forecast(solo)[p.id] };
      }).sort((a, b) => b.income - a.income);
      templates.set(p.id, [rows2[0]?.a.org ?? [], opts[0]?.org ?? []]);
    }
    if (memoizeTemplates) {
      if (opponentTemplates.size >= 128) opponentTemplates.clear();
      opponentTemplates.set(signature4, templates);
    }
  }
  const result = [0, 1].map((index) => ({ weight: index === 0 ? 0.75 : 0.25, state: { ...base, players: base.players.map((p) => p.id === id ? p : companyWithOrg(base, p, templates.get(p.id)[index])) } }));
  if (memoizeTemplates) cache3.set(id, result);
  return result;
}
function nextRound(state, outcome, { trackBank = false } = {}) {
  const next2 = economicView(state, "");
  if (trackBank && outcome) next2.bank -= Object.values(outcome.money).reduce((n, x) => n + x, 0);
  if (outcome) {
    const served = new Set(outcome.served.map((row) => row.houseId));
    for (const h of next2.board.houses) if (served.has(h.id)) h.demand = [];
    for (const p of next2.players) {
      p.cash += outcome.money[p.id];
      p.lastIncome = outcome.money[p.id];
      if (p.cash >= 100 && !has6(p, "cash100") && !next2.closed.cash100) p.milestones.cash100 = next2.round;
    }
  }
  if (beforeDinner(state) || state.phase === "payday") for (const p of next2.players) {
    if (state.phase === "payday" && state.ready?.includes(p.id)) continue;
    if (beforeDinner(state)) p.salaryCredit = credit(p);
    const cfo = p.employees.find((e) => e.kind === "cfo");
    if (cfo && has6(p, "cash100")) removeEmployee(next2, p, cfo);
    while (wages(next2, p) > p.cash) {
      const paid = p.employees.filter((e2) => CARDS[e2.kind].salary > 0 && !(CARDS[e2.kind].group === "marketing" && has6(p, "billboard")));
      const free = paid.filter((e2) => e2.status !== "busy").sort((a, b) => Number(a.status === "work") - Number(b.status === "work") || a.id.localeCompare(b.id));
      const e = free[0] ?? (!has6(p, "billboard") ? paid[0] : null);
      if (!e) break;
      removeEmployee(next2, p, e);
    }
    const amount = Math.min(p.cash, wages(next2, p));
    p.cash -= amount;
    if (trackBank) {
      next2.bank += amount;
      p.lastSalary = amount;
      if (amount >= 20 && !has6(p, "salary20") && !next2.closed.salary20) p.milestones.salary20 = next2.round;
    }
  }
  if (state.phase !== "cleanup") marketing(next2);
  for (const p of next2.players) {
    const stock = outcome?.stocks[p.id] ?? p.inventory, inventory = emptyInventory();
    let room = has6(p, "freezer") && p.milestones.freezer < next2.round ? 10 : 0;
    const futureDemand = (k2) => next2.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0);
    for (const k2 of [...PRODUCTS].sort((a, b) => futureDemand(b) - futureDemand(a))) {
      inventory[k2] = Math.min(room, stock[k2]);
      room -= inventory[k2];
    }
    p.inventory = inventory;
    p.usage = {};
    p.trained = {};
    p.salaryCredit = 0;
    p.restaurants = p.restaurants.map((r) => ({ ...r, open: true }));
    if (trackBank) p.hiredRound = 0;
    for (const e of p.employees) if (e.status !== "busy") e.status = "beach";
    for (const [key3, round] of Object.entries(p.milestones)) if (round === next2.round) next2.closed[key3] = true;
  }
  next2.round++;
  next2.ceoSlots = next2.nextCeoSlots ?? next2.ceoSlots;
  next2.phase = "restructure";
  next2.ready = [];
  return next2;
}
function economicHorizon(g, outcome) {
  let bank = g.bank;
  const base = Object.fromEntries(g.players.map((p) => [p.id, 0])), payments = [];
  for (const sale of outcome.served) {
    const p = g.players.find((p2) => p2.id === sale.playerId), h = g.board.houses.find((h2) => h2.id === sale.houseId);
    const value2 = h.demand.reduce((n, k2) => n + price(p) * (h.garden ? 2 : 1) + (has6(p, ["burger", "pizza"].includes(k2) ? k2 + "_marketed" : "drink_marketed") ? 5 : 0), 0);
    base[p.id] += value2;
    payments.push(value2);
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id), tips = p.employees.filter((e) => e.status === "work" && e.kind === "waitress").length * (has6(p, "waitress") ? 5 : 3);
    base[id] += tips;
    payments.push(tips);
  }
  for (const id of g.order) payments.push(outcome.money[id] - base[id]);
  for (const amount of payments) {
    bank -= amount;
    if (bank < 0) return { known: g.breaks >= 1, terminal: g.breaks >= 1, reserveUnknown: g.breaks === 0, bank };
  }
  return { known: true, terminal: false, reserveUnknown: false, bank };
}
function futureIncome(g, id, width = 12) {
  const p = g.players.find((p2) => p2.id === id), worlds = publicOpponentWorlds(g, id);
  let best = { income: -Infinity, org: [], money: {} };
  for (const a of organizationCandidates(g, p).slice(0, width)) {
    const own3 = companyWithOrg(g, p, a.org), money = Object.fromEntries(g.players.map((o) => [o.id, 0]));
    for (const { state, weight } of worlds) {
      const values3 = forecast(replace(state, own3));
      for (const o of g.players) money[o.id] += values3[o.id] * weight;
    }
    if (money[id] > best.income) best = { income: money[id], org: a.org, money };
  }
  return best;
}
function actionAds(g, id) {
  const p = g.players.find((p2) => p2.id === id);
  if (!p.employees.some((e) => e.status === "work" && CARDS[e.kind].marketing) || p.employees.some((e) => e.virtual)) return [];
  const state = { ...g, phase: "work", workStep: 2, workPlayer: g.order.indexOf(id) }, potential = { ...p, usage: {}, inventory: emptyInventory(), employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : "work" })) };
  const stocks = productionStocks(replace(g, potential), potential, { width: 4 });
  const supply = Object.fromEntries(PRODUCTS.map((k2) => [k2, Math.max(0, ...stocks.map((s) => s[k2]))]));
  const rows2 = tacticalCandidates(state, id, { wide: false, economy: true }).filter((a) => a.type === "campaign").map((a) => {
    const tile3 = g.marketingSupply.find((m) => m.id === a.tileId), houses = campaignHouses(g.board, campaignShape(tile3, a));
    const coverage = houses.reduce((n, h) => n + (h.demand.length < (h.garden ? 5 : 3) ? 1 : 0.2) / (1 + distance(g, p, h.cells)), 0);
    return { a, score: coverage * Math.min(5, supply[a.product]) + (tile3.kind === "billboard" && !has6(p, "billboard") && !g.closed.billboard ? 2 : 0) };
  }).sort((a, b) => b.score - a.score);
  const chosen = [], products = /* @__PURE__ */ new Set();
  for (const row of rows2) {
    if (products.has(row.a.product)) continue;
    chosen.push(row.a);
    products.add(row.a.product);
    if (chosen.length >= 3) break;
  }
  if (rows2[0] && !chosen.some((a) => JSON.stringify(a) === JSON.stringify(rows2[0].a))) chosen.unshift(rows2[0].a);
  return chosen.slice(0, 3);
}
function economicCycle(g, id, { advertise = true, competitive = false, futureWidth = 12, futurePlanner = null, horizonAware = false } = {}) {
  if (!Number.isSafeInteger(futureWidth) || futureWidth < 1 || futureWidth > 12) throw Error("Invalid future organization width");
  if (futurePlanner !== null && typeof futurePlanner !== "function") throw Error("Invalid economic continuation planner");
  const aware = !!futurePlanner || horizonAware;
  let cache3 = cycleCache.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    cycleCache.set(g, cache3);
  }
  const key3 = id + ":" + Number(advertise) + ":" + Number(competitive) + ":" + futureWidth + ":" + Number(aware);
  if (!cache3.has(key3)) cache3.set(key3, /* @__PURE__ */ new Map());
  const plans = cache3.get(key3);
  if (plans.has(futurePlanner)) return plans.get(futurePlanner);
  const templates = publicOpponentWorlds(g, id), canAd = advertise && (g.phase === "restructure" || g.phase === "order" || g.phase === "work" && g.workStep <= 2);
  let score4 = 0, current = 0, upcoming = 0, shortfall = 0, payroll = 0, later = 0;
  const continuations = [], choices = [];
  for (const { state, weight } of templates) {
    const options = [null, ...canAd ? actionAds(state, id) : []];
    let best = null;
    for (const action of options) {
      let scene = state;
      if (action) {
        try {
          scene = applyAction({ ...state, phase: "work", workStep: 2, workPlayer: state.order.indexOf(id) }, id, action);
        } catch {
          continue;
        }
      }
      const p = scene.players.find((p2) => p2.id === id), outcome = beforeDinner(g) ? forecastOutcome(scene) : null, income3 = outcome?.money[id] ?? 0;
      const total4 = outcome ? Object.values(outcome.money).reduce((n, x) => n + x, 0) : 0, horizon = aware && outcome ? economicHorizon(scene, outcome) : null;
      const ending = horizon ? horizon.terminal : g.breaks >= 1 && beforeDinner(g) && total4 > g.bank;
      const salary = ending && aware || ["marketing", "cleanup"].includes(g.phase) || g.phase === "payday" && g.ready?.includes(id) ? 0 : paidWages(scene, p), gap = Math.max(0, salary - p.cash - income3);
      const stop = ending || aware && (gap > 0 || horizon?.reserveUnknown);
      const futureState = stop ? null : nextRound(scene, outcome, { trackBank: aware });
      const futurePlan = stop ? { income: 0, money: {}, score: 0, current: 0, upcoming: 0 } : futurePlanner ? futurePlanner(futureState, id, { competitive, futureWidth, source: scene }) : futureIncome(futureState, id, futureWidth), future = futurePlanner ? futurePlan.current : futurePlan.income;
      const rivalNow = outcome ? Math.max(0, ...scene.players.filter((o) => o.id !== id).map((o) => outcome.money[o.id] - (ending && aware ? 0 : paidWages(scene, o)))) : 0;
      const rivalFuture = stop || futurePlanner ? 0 : Math.max(0, ...futureState.players.filter((o) => o.id !== id).map((o) => (futurePlan.money[o.id] ?? 0) - wages(futureState, o)));
      const nextSalary = stop ? 0 : wages(futureState, futureState.players.find((p2) => p2.id === id)), continuation = futurePlanner ? futurePlan.score : future - nextSalary;
      const value2 = income3 - salary + 0.7 * continuation - gap * 10 - (competitive ? 0.9 * (rivalNow + 0.7 * rivalFuture) : 0);
      if (!best || value2 > best.score) best = { score: value2, current: income3, upcoming: future, shortfall: gap, payroll: salary, ad: action, later: futurePlan.upcoming ?? 0, continuation: futurePlan.actions ?? [], futureAdvertising: futurePlan.advertising ?? [], trainingRaceRisk: futurePlan.trainingRaceRisk ?? false, reserveUnknown: !!horizon?.reserveUnknown };
    }
    for (const field of ["score", "current", "upcoming", "shortfall", "payroll"]) {
      if (field === "score") score4 += best[field] * weight;
      else if (field === "current") current += best[field] * weight;
      else if (field === "upcoming") upcoming += best[field] * weight;
      else if (field === "shortfall") shortfall += best[field] * weight;
      else payroll += best[field] * weight;
    }
    if (futurePlanner) {
      later += best.later * weight;
      continuations.push({ weight, currentAd: best.ad, actions: best.continuation, futureAdvertising: best.futureAdvertising, trainingRaceRisk: best.trainingRaceRisk, reserveUnknown: best.reserveUnknown });
    }
    if (aware) choices.push({ weight, ad: best.ad, reserveUnknown: best.reserveUnknown });
  }
  const result = { score: score4, current, upcoming, shortfall, payroll, heuristic: true, ...aware ? { choices } : {}, ...futurePlanner ? { later, continuations } : {} };
  plans.set(futurePlanner, result);
  return result;
}
function economicOrganizationScore(g, p, org) {
  if (!validateOrg(g, p, org).valid) return -1e4;
  let cache3 = orgCache.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    orgCache.set(g, cache3);
  }
  const key3 = p.id + ":" + org.map((x) => x.id).sort().join(",");
  if (cache3.has(key3)) return cache3.get(key3);
  const own3 = companyWithOrg(g, p, org), scene = replace(g, own3), cycle = economicCycle(scene, p.id);
  const trainers = own3.employees.filter((e) => e.status === "work" && CARDS[e.kind].train), targets = own3.employees.filter((e) => e.status === "beach" && promotions[e.kind].length);
  const development = targets.length ? Math.min(12, trainers.reduce((n, e) => n + CARDS[e.kind].train * 2, 0)) * Math.max(0, 1 - (g.round - 1) / 10) : 0;
  const score4 = cycle.score * 2 + development;
  cache3.set(key3, score4);
  return score4;
}
function economicOrganizations(g, p, seeds) {
  const available = p.employees.filter((e) => e.status !== "busy" && !e.virtual), byId = new Map(available.map((e) => [e.id, e]));
  const manager = available.filter((e) => CARDS[e.kind].slots).sort((a, b) => CARDS[b.kind].slots - CARDS[a.kind].slots)[0];
  const layout = (ids) => {
    const managers = ids.length > g.ceoSlots && manager ? [manager] : [], org = managers.map((e) => ({ id: e.id, parent: "ceo" })), slots = Array(g.ceoSlots - managers.length).fill("ceo");
    for (const e of managers) slots.push(...Array(CARDS[e.kind].slots).fill(e.id));
    ids.slice(0, slots.length).forEach((id, i) => org.push({ id, parent: slots[i] }));
    return { type: "restructure", org };
  };
  const out = [...seeds];
  const producers = available.filter((e) => CARDS[e.kind].produce || CARDS[e.kind].drinks).slice(0, 6), marketers = available.filter((e) => CARDS[e.kind].marketing).slice(0, 2), prices = available.filter((e) => CARDS[e.kind].price < 0).slice(0, 1);
  for (const m of marketers) for (const e of producers) {
    out.push(layout([m.id, e.id, ...prices.map((e2) => e2.id)]));
    for (const complement of producers.filter((x) => x.id !== e.id).slice(0, 2)) out.push(layout([m.id, e.id, complement.id, ...prices.map((e2) => e2.id)]));
  }
  const valid = (rows2) => rows2.filter((a) => a.org.every((x) => byId.has(x.id)) && validateOrg(g, p, a.org).valid);
  const distinct3 = (rows2) => [...new Map(valid(rows2).map((a) => [a.org.map((x) => x.id).sort().join(","), a])).values()];
  const base = distinct3(seeds), complements = distinct3(out.slice(seeds.length));
  return distinct3([...base.slice(0, 12), ...complements.slice(0, 12), ...base.slice(12)]).slice(0, 24);
}
function economicActionBonus(g, p, a) {
  if (!["train", "recruit", "campaign", "pay"].includes(a.type)) return 0;
  let cache3 = bonusCache.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    bonusCache.set(g, cache3);
  }
  const key3 = p.id + ":" + JSON.stringify(a);
  if (cache3.has(key3)) return cache3.get(key3);
  const base = economicCycle(g, p.id, { advertise: false });
  let next2;
  try {
    next2 = applyAction(economicView(g, p.id), p.id, a);
  } catch {
    return -1e4;
  }
  const after = economicCycle(next2, p.id, { advertise: a.type === "recruit" || a.type === "train" }), own3 = next2.players.find((o) => o.id === p.id);
  let bonus = (after.score - base.score + (a.type === "pay" ? own3.cash - p.cash : 0)) * 2;
  if (a.type === "train") {
    const from = p.employees.find((e) => e.id === a.employee), to = CARDS[a.path.at(-1)];
    const added = Math.max(0, paidWages(next2, own3) - paidWages(g, p));
    if (after.shortfall > 0 && added > 0) bonus -= 100 + after.shortfall * 8;
    if (to.drinks && (from.kind === "errand_boy" || to.drinks > CARDS[from.kind].drinks)) {
      if (!g.board.drinks.length && a.path.at(-1) !== "errand_boy") bonus -= 70;
    }
    if (after.upcoming <= base.upcoming && after.current <= base.current && added > 0) bonus -= added * 8;
  }
  cache3.set(key3, bonus);
  return bonus;
}

// engine/ai-actions.mjs
var has7 = (p, k2) => p.milestones[k2] !== void 0;
var working2 = (p) => p.employees.filter((e) => e.status === "work");
var owns = (p, k2) => p.employees.filter((e) => e.kind === k2).length;
var demandFor = (g, k2) => g.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0);
var lateIdleCook = (g, e) => g.breaks > 0 && g.bank <= 10 && CARDS[e.kind].produce && (CARDS[e.kind].product ? [CARDS[e.kind].product] : ["burger", "pizza"]).every((k2) => demandFor(g, k2) === 0 && !g.campaigns.some((m) => m.product === k2));
var unique = (items) => [...new Map(items.map((a) => [JSON.stringify(a), a])).values()];
var economicCampaignCache = /* @__PURE__ */ new Map();
function economicCampaignOptions(g, p, e) {
  const b = g.board, signature4 = JSON.stringify([
    b.width,
    b.height,
    b.roads,
    b.bridges,
    b.roadPorts,
    b.drinks.map((d) => [d.x, d.y]),
    b.houses.map((h) => h.cells),
    g.players.map((o) => o.restaurants.map((r) => [r.id, r.x, r.y, r.door, r.open])),
    g.campaigns.map((m) => [m.id, m.kind, m.cells]),
    g.marketingSupply,
    p.restaurants,
    p.employees.some((x) => x.status === "work" && CARDS[x.kind].restaurant),
    e.kind
  ]);
  if (economicCampaignCache.has(signature4)) return economicCampaignCache.get(signature4);
  const rows2 = Object.freeze(campaignOptions(g, p, e, { fast: true }).map((o) => Object.freeze(o)));
  if (economicCampaignCache.size >= 64) economicCampaignCache.clear();
  economicCampaignCache.set(signature4, rows2);
  return rows2;
}
function normalizeObservation(observation) {
  const g = structuredClone(observation);
  g.submissions = {};
  g.log = [];
  delete g.lastDinnerAudit;
  for (const p of g.players) {
    p.trained ??= {};
    p.usage ??= {};
    for (const e of p.employees) if (e.status === "available") e.status = "beach";
  }
  return g;
}
function projectedCapacity(p, { all = false } = {}) {
  const v = Object.fromEntries(PRODUCTS.map((k2) => [k2, 0]));
  for (const e of all ? p.employees : working2(p)) {
    const c3 = CARDS[e.kind];
    if (c3.product) v[c3.product] += c3.produce;
    else if (c3.produce) {
      v.burger += c3.produce;
      v.pizza += c3.produce;
    } else if (c3.drinks) for (const k2 of ["beer", "soda", "lemonade"]) v[k2] += c3.drinks + (has7(p, "errand") ? 1 : 0);
  }
  return v;
}
function staffPriority(g, p, e, style = "balanced", context = null) {
  const c3 = CARDS[e.kind], cap3 = context?.capacity ?? projectedCapacity(p, { all: true }), market = context?.market ?? marketContext(g, p.id);
  const currentDemand = (k2) => context ? context.demandByProduct[k2] : demandFor(g, k2), demand = context?.demand ?? PRODUCTS.reduce((n, k2) => n + Math.max(currentDemand(k2), market.demand[k2]), 0);
  if (c3.slots) return 30 + c3.slots;
  if (c3.train) return (has7(p, "train") ? 25 : 90) + c3.train * 9 + (p.employees.some((x) => x.status !== "busy" && promotionPaths(x.kind, 1).length) ? 15 : -70) + (style === "sales" ? -45 : style === "growth" ? 35 : 0);
  if (c3.recruit) return Math.max(0, 7 - g.round) * 8 + c3.recruit * 8 + (owns(p, "recruiting_girl") >= 2 && !has7(p, "hire3") ? 25 : 0) + (style === "sales" ? -30 : style === "growth" ? 20 : 0);
  if (c3.produce) return 25 + c3.produce * 3 + Math.max(...(c3.product ? [c3.product] : ["burger", "pizza"]).map((k2) => Math.max(currentDemand(k2), market.demand[k2]) * 9));
  if (c3.drinks) return 18 + c3.drinks * 3 + ["beer", "soda", "lemonade"].reduce((n, k2) => n + currentDemand(k2) * 7, 0);
  if (c3.marketing) return (!g.campaigns.some((m) => m.owner === p.id) ? 42 : 15) + (cap3.burger + cap3.pizza > 0 ? 14 : 0) + c3.marketing * 2;
  if (c3.price < 0) return demand ? 30 + (style === "price" ? 30 : 0) : style === "price" ? 8 : -25;
  if (c3.price > 0) return style === "luxury" ? 75 : -25;
  if (e.kind === "waitress") return 32 + (has7(p, "waitress") ? 8 : 0) + (demand === 0 ? 15 : 0);
  if (e.kind === "cfo") return (p.lastIncome ?? 0) > 20 ? 90 : 15;
  if (c3.restaurant) return style === "expansion" ? 85 : 20;
  if (c3.develop) return style === "expansion" ? 60 : 8;
  return 10;
}
function organize(g, p, style = "balanced", excluded = /* @__PURE__ */ new Set(), scores = null, context = null) {
  const priority = (e) => {
    if (!scores) return staffPriority(g, p, e, style);
    if (!scores.has(e.id)) scores.set(e.id, staffPriority(g, p, e, style, context));
    return scores.get(e.id);
  };
  const available = p.employees.filter((e) => e.status !== "busy" && !excluded.has(e.id));
  const managers = available.filter((e) => CARDS[e.kind].slots).sort((a, b) => CARDS[b.kind].slots - CARDS[a.kind].slots);
  const staff = available.filter((e) => !CARDS[e.kind].slots).filter((e) => priority(e) > 0).sort((a, b) => priority(b) - priority(a) || a.id.localeCompare(b.id));
  const selected = [];
  let capacity5 = g.ceoSlots;
  for (const m of managers) {
    if (selected.length >= g.ceoSlots || capacity5 >= staff.length + selected.length) break;
    selected.push(m);
    capacity5 += CARDS[m.kind].slots;
  }
  const org = selected.map((e) => ({ id: e.id, parent: "ceo" })), slots = [...Array(g.ceoSlots - selected.length).fill("ceo")];
  for (const m of selected) slots.push(...Array(CARDS[m.kind].slots).fill(m.id));
  staff.slice(0, slots.length).forEach((e, i) => org.push({ id: e.id, parent: slots[i] }));
  return org;
}
function organizationCandidates(g, p, { memoize = true } = {}) {
  const priorities = /* @__PURE__ */ new Map(), market = marketContext(g, p.id), demandByProduct = Object.fromEntries(PRODUCTS.map((k2) => [k2, demandFor(g, k2)]));
  const context = memoize ? { market, demandByProduct, capacity: projectedCapacity(p, { all: true }), demand: PRODUCTS.reduce((n, k2) => n + Math.max(demandByProduct[k2], market.demand[k2]), 0) } : null;
  const arrange = (style = "balanced", excluded = /* @__PURE__ */ new Set()) => {
    if (memoize && !priorities.has(style)) priorities.set(style, /* @__PURE__ */ new Map());
    return organize(g, p, style, excluded, memoize ? priorities.get(style) : null, context);
  };
  const out = ["balanced", "price", "luxury", "expansion", "sales", "growth"].map((style) => ({ type: "restructure", org: arrange(style) }));
  const targetValue = (e) => e.kind === "kitchen_trainee" ? Math.max(market.deficits.burger, market.deficits.pizza) * 6 : CARDS[e.kind].product ? (market.deficits[CARDS[e.kind].product] ?? 0) * 9 : 0;
  if (p.employees.some((e) => CARDS[e.kind].train)) for (const e of p.employees.filter((e2) => e2.status !== "busy" && promotionPaths(e2.kind, 1).length).sort((a, b) => targetValue(b) - targetValue(a)).slice(0, 10)) out.push({ type: "restructure", org: arrange("balanced", /* @__PURE__ */ new Set([e.id])) });
  const teachers = p.employees.filter((e) => e.status !== "busy" && CARDS[e.kind].train);
  if (teachers.length >= 2) {
    const trainees = p.employees.filter((e) => e.status !== "busy" && !CARDS[e.kind].train && promotionPaths(e.kind, 1).length).sort((a, b) => targetValue(b) - targetValue(a)).slice(0, 6);
    for (let i = 0; i < trainees.length; i++) for (let j = i + 1; j < trainees.length; j++) out.push({ type: "restructure", org: arrange("balanced", /* @__PURE__ */ new Set([trainees[i].id, trainees[j].id])) });
  }
  out.push({ type: "restructure", org: autoOrg(g, p) });
  const priceWorkers = p.employees.filter((e) => CARDS[e.kind].price < 0);
  const base = arrange("balanced", new Set(priceWorkers.map((e) => e.id)));
  out.push({ type: "restructure", org: base });
  for (const e of priceWorkers) {
    const candidate = arrange("price", new Set(priceWorkers.filter((x) => x.id !== e.id).map((x) => x.id)));
    out.push({ type: "restructure", org: candidate });
  }
  return unique(out).filter((a) => validateOrg(g, p, a.org).valid);
}
function buyerRoutes(g, p, e, limit = 24) {
  const c3 = CARDS[e.kind], range = c3.range + (has7(p, "cart") ? 1 : 0), out = [];
  for (const r of p.restaurants.filter((r2) => r2.open)) {
    const starts = c3.flight ? unique(entrances(p, r).map(tile)) : unique(entrances(p, r).flatMap((s) => adjacent(s).filter((q2) => road(g.board, q2))));
    const q = starts.map((pos) => ({ path: [pos], cost: c3.flight ? 0 : Math.min(...entrances(p, r).filter((s) => adjacent(s).some((q2) => key(q2) === key(pos))).map((s) => crossing(s, pos))) }));
    const seen = /* @__PURE__ */ new Set();
    let expansions = 0;
    while (q.length && expansions++ < 1500) {
      const { path: path2, cost } = q.shift(), pos = path2.at(-1), prev = path2.at(-2), sources = g.board.drinks.filter((d) => path2.some((z) => c3.flight ? key(tile([d.x, d.y])) === key(z) : adjacent(z).some((a) => key(a) === key([d.x, d.y]))));
      if (sources.length) {
        const signature4 = sources.map((d) => d.id).sort().join("|");
        if (!seen.has(signature4)) {
          seen.add(signature4);
          out.push({ type: "produce", employee: e.id, restaurant: r.id, route: path2, routeValue: sources.reduce((n, d) => n + 1 + demandFor(g, d.product), 0) });
        }
      }
      if (path2.length > (c3.flight ? range + 1 : 40)) continue;
      for (const next2 of c3.flight ? adjacent(pos).filter(([x, y]) => x >= 0 && y >= 0 && x < g.board.width / 5 && y < g.board.height / 5) : roadNeighbors(g.board, pos)) {
        if (path2.some((z) => key(z) === key(next2))) continue;
        if (!c3.flight && !roadTurnAllowed(g.board, prev, pos, next2)) continue;
        const nd = cost + (c3.flight ? 1 : crossing(pos, next2));
        if (nd <= range) q.push({ path: [...path2, next2], cost: nd });
      }
    }
  }
  return out.sort((a, b) => b.routeValue - a.routeValue || a.route.length - b.route.length).slice(0, limit).map(({ routeValue, ...a }) => a);
}
function training(g, p) {
  const out = [], teachers = working2(p).filter((e) => (CARDS[e.kind].train ?? 0) > (p.usage[e.id] ?? 0));
  for (const e of p.employees.filter((e2) => e2.status === "beach")) {
    for (const t3 of teachers) for (const path2 of promotionPaths(e.kind, CARDS[t3.kind].train - (p.usage[t3.id] ?? 0))) out.push({ type: "train", employee: e.id, path: path2, trainers: path2.map(() => t3.id) });
    if (has7(p, "salary20")) {
      const points = teachers.flatMap((t3) => Array(CARDS[t3.kind].train - (p.usage[t3.id] ?? 0)).fill(t3.id));
      for (const path2 of promotionPaths(e.kind, Math.min(8, points.length))) out.push({ type: "train", employee: e.id, path: path2, trainers: points.slice(0, path2.length) });
    }
  }
  if (price(p) <= 0 || !out.some((a) => a.path.length > 1 && CARDS[a.path.at(-1)].product)) return out;
  const legal = out.filter((a) => isLegal(g, p.id, a)), targets = new Set(legal.map((a) => a.employee));
  if (targets.size !== 1) return out;
  return out.filter((a) => !legal.some((b) => {
    const short = CARDS[a.path.at(-1)], long = CARDS[b.path.at(-1)];
    return a.employee === b.employee && b.path.length > a.path.length && a.path.every((k2, i) => b.path[i] === k2) && short.product && short.product === long.product && long.produce > short.produce && long.salary <= short.salary;
  }));
}
function tacticalCandidates(g, id, { wide = true, revenue = true, economy = false } = {}) {
  const kitchen = kitchenActions(g, id);
  if (kitchen) return kitchen;
  const p = g.players.find((p2) => p2.id === id), out = [];
  if (g.phase === "restructure") {
    const seeds = organizationCandidates(g, p), base = revenue ? unique([...seeds, ...revenueOrganizations(g, p, seeds)]) : seeds;
    return economy ? economicOrganizations(g, p, base) : base;
  }
  if (g.phase === "cleanup") {
    const keep = {};
    let remaining = has7(p, "freezer") && p.milestones.freezer < g.round ? 10 : 0;
    for (const k2 of [...PRODUCTS].sort((a, b) => demandFor(g, b) - demandFor(g, a))) {
      keep[k2] = Math.min(remaining, p.inventory[k2]);
      remaining -= keep[k2];
    }
    return [{ type: "cleanup", keep }];
  }
  if (g.phase === "payday") {
    for (const style of ["balanced", "price", "expansion"]) {
      const copy = structuredClone(p), fire = [];
      const order2 = [...copy.employees].sort((a, b) => (a.kind === "cfo" && has7(p, "cash100") ? -1 : 0) - (b.kind === "cfo" && has7(p, "cash100") ? -1 : 0) || Number(a.status === "busy") - Number(b.status === "busy") || staffPriority(g, p, a, style) - staffPriority(g, p, b, style));
      for (const e of order2) if (e.kind === "cfo" && has7(p, "cash100") || wages(g, copy) > copy.cash && CARDS[e.kind].salary) {
        fire.push(e.id);
        copy.employees = copy.employees.filter((x) => x.id !== e.id);
      }
      out.push({ type: "pay", fire });
    }
    const bases = [...out], paid = p.employees.filter((e) => e.status !== "busy" && CARDS[e.kind].salary > 0).sort((a, b) => Number(lateIdleCook(g, b)) - Number(lateIdleCook(g, a)) || staffPriority(g, p, a) - staffPriority(g, p, b)).slice(0, 24);
    for (const base of bases) {
      for (const e of paid) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, e.id])] });
      const idle = paid.filter((e) => lateIdleCook(g, e));
      if (idle.length) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, ...idle.map((e) => e.id)])] });
      for (const group of retrenchmentGroups(g, p)) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, ...group])] });
    }
    return unique(out);
  }
  if (g.phase !== "work") return candidateActions(g, id);
  const step = WORK_STEPS[g.workStep];
  if (step === "train") out.push(...training(g, p));
  else if (step === "campaign") {
    for (const e of working2(p).filter((e2) => CARDS[e2.kind].marketing)) {
      const options = (economy ? economicCampaignOptions(g, p, e) : campaignOptions(g, p, e)).map((o) => {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId), houses = campaignHouses(g.board, campaignShape(m, o));
        return { o, houses, rank: houses.reduce((n, h) => n + 1 / (1 + (economy ? distance(g, p, h.cells) : chainDistance(g, p, h.cells))), 0) };
      }).filter((o) => o.houses.length).sort((a, b) => b.rank - a.rank);
      const seen = /* @__PURE__ */ new Set();
      let used = 0;
      for (const { o, houses } of options) {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId), sig = m.kind + ":" + houses.map((h) => h.id).sort().join(",");
        if (seen.has(sig)) continue;
        seen.add(sig);
        if (++used > (wide ? 10 : 3)) break;
        for (const product of PRODUCTS) for (const duration of wide && !has7(p, "billboard") ? [1, CARDS[e.kind].duration] : [CARDS[e.kind].duration]) out.push({ type: "campaign", employee: e.id, ...o, product, duration });
      }
    }
  } else if (step === "produce") {
    for (const e of working2(p).filter((e2) => !p.usage[e2.id])) {
      const c3 = CARDS[e.kind];
      if (c3.produce) for (const product of c3.product ? [c3.product] : ["burger", "pizza"]) out.push({ type: "produce", employee: e.id, product });
      else if (e.kind === "errand_boy") for (const product of ["beer", "soda", "lemonade"]) out.push({ type: "produce", employee: e.id, product });
      else if (c3.drinks) out.push(...buyerRoutes(g, p, e, wide ? 16 : 3));
    }
  } else if (step === "develop") {
    for (const e of working2(p).filter((e2) => CARDS[e2.kind].develop && !p.usage[e2.id])) {
      for (const h of g.board.houses.filter((h2) => !h2.garden)) for (const side of ["north", "south", "east", "west"]) out.push({ type: "develop", employee: e.id, houseId: h.id, side });
      const id2 = Array.from({ length: 8 }, (_, i) => 21 + i).find((id3) => !g.board.houses.some((h) => h.id === id3));
      if (id2) for (let y = 0; y < g.board.height - 1; y++) for (let x = 0; x < g.board.width - 1; x++) for (const rotate of [false, true]) {
        const cells = rect(x, y, rotate ? 3 : 2, rotate ? 2 : 3);
        if (emptyArea(g, cells) && cells.some((p2) => adjacent(p2).some((q) => road(g.board, q)))) out.push({ type: "develop", employee: e.id, id: id2, x, y, rotate });
      }
    }
  } else if (step === "restaurant") {
    for (const e of working2(p).filter((e2) => CARDS[e2.kind].restaurant && !p.usage[e2.id])) {
      if (p.restaurants.length < 3) for (const option of restaurantOptions(g, p)) out.push({ type: "expand", employee: e.id, ...option });
      if (wide && e.kind === "regional_manager") for (const r of p.restaurants) for (const option of restaurantOptions({ ...g, players: g.players.map((o) => o.id === id ? { ...p, restaurants: p.restaurants.filter((x) => x.id !== r.id) } : o) }, p)) out.push({ type: "expand", employee: e.id, move: r.id, ...option });
    }
  } else return candidateActions(g, id);
  out.push({ type: "next" });
  return unique(out);
}
function isLegal(g, id, a) {
  try {
    applyAction(g, id, a);
    return true;
  } catch {
    return false;
  }
}

// engine/learning/models.mjs
var VALUE_MODELS = { "fcm": null, "power-grid": null };

// engine/power-grid/data.mjs
var RESOURCES = ["coal", "oil", "garbage", "uranium"];
var NAMES = { coal: "\u7164\u70AD", oil: "\u77F3\u6CB9", garbage: "\u5783\u573E", uranium: "\u94C0", hybrid: "\u7164\uFF0F\u6CB9\u6DF7\u5408", green: "\u73AF\u4FDD\uFF0F\u805A\u53D8" };
var PAYMENT = [10, 22, 33, 44, 54, 64, 73, 82, 90, 98, 105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150];
var CONFIG = { 2: { regions: 3, remove: 8, plants: 4, step2: 10, end: 21 }, 3: { regions: 3, remove: 8, plants: 3, step2: 7, end: 17 }, 4: { regions: 4, remove: 4, plants: 3, step2: 7, end: 17 }, 5: { regions: 5, remove: 0, plants: 3, step2: 7, end: 15 }, 6: { regions: 5, remove: 0, plants: 3, step2: 6, end: 14 } };
var REFILL = { 2: [[3, 2, 1, 1], [4, 2, 2, 1], [3, 4, 3, 1]], 3: [[4, 2, 1, 1], [5, 3, 2, 1], [3, 4, 3, 1]], 4: [[5, 3, 2, 1], [6, 4, 3, 2], [4, 5, 4, 2]], 5: [[5, 4, 3, 2], [7, 5, 3, 3], [5, 6, 5, 2]], 6: [[7, 5, 3, 2], [9, 6, 5, 3], [6, 7, 6, 3]] };
var PLANTS = Object.fromEntries([
  [3, "oil", 2, 1],
  [4, "coal", 2, 1],
  [5, "hybrid", 2, 1],
  [6, "garbage", 1, 1],
  [7, "oil", 3, 2],
  [8, "coal", 3, 2],
  [9, "oil", 1, 1],
  [10, "coal", 2, 2],
  [11, "uranium", 1, 2],
  [12, "hybrid", 2, 2],
  [13, "green", 0, 1],
  [14, "garbage", 2, 2],
  [15, "coal", 2, 3],
  [16, "oil", 2, 3],
  [17, "uranium", 1, 2],
  [18, "green", 0, 2],
  [19, "garbage", 2, 3],
  [20, "coal", 3, 5],
  [21, "hybrid", 2, 4],
  [22, "green", 0, 2],
  [23, "uranium", 1, 3],
  [24, "garbage", 2, 4],
  [25, "coal", 2, 5],
  [26, "oil", 2, 5],
  [27, "green", 0, 3],
  [28, "uranium", 1, 4],
  [29, "hybrid", 1, 4],
  [30, "garbage", 3, 6],
  [31, "coal", 3, 6],
  [32, "oil", 3, 6],
  [33, "green", 0, 4],
  [34, "uranium", 1, 5],
  [35, "oil", 1, 5],
  [36, "coal", 3, 7],
  [37, "green", 0, 4],
  [38, "garbage", 3, 7],
  [39, "uranium", 1, 6],
  [40, "oil", 2, 6],
  [42, "coal", 2, 6],
  [44, "green", 0, 5],
  [46, "hybrid", 3, 7],
  [50, "green", 0, 6]
].map(([id, type2, fuel, power]) => [id, { id, type: type2, fuel, power }]));
var REGIONS = [{ id: "north", name: "\u5317\u90E8", color: "#258b8f" }, { id: "west", name: "\u897F\u90E8", color: "#b84d71" }, { id: "southwest", name: "\u897F\u5357", color: "#327aa8" }, { id: "east", name: "\u4E2D\u4E1C\u90E8", color: "#a78521" }, { id: "south", name: "\u5357\u90E8", color: "#875cb3" }, { id: "northeast", name: "\u4E1C\u5317", color: "#ad7443" }];
var CITIES = [
  ["FL", "\u5F17\u4F26\u65AF\u5821", "north", 310, 35],
  ["KI", "\u57FA\u5C14", "north", 335, 115],
  ["HA", "\u6C49\u5821", "north", 340, 210],
  ["CU", "\u5E93\u514B\u65AF\u6E2F", "north", 215, 160],
  ["BR", "\u4E0D\u6765\u6885", "north", 225, 255],
  ["WH", "\u5A01\u5EC9\u6E2F", "north", 95, 210],
  ["HN", "\u6C49\u8BFA\u5A01", "north", 340, 325],
  ["OS", "\u5965\u65AF\u7EB3\u5E03\u5415\u514B", "west", 185, 330],
  ["MU", "\u660E\u65AF\u7279", "west", 160, 405],
  ["DU", "\u675C\u4F0A\u65AF\u5821", "west", 45, 470],
  ["ES", "\u57C3\u68EE", "west", 150, 490],
  ["DO", "\u591A\u7279\u8499\u5FB7", "west", 245, 450],
  ["DD", "\u675C\u585E\u5C14\u591A\u592B", "west", 70, 550],
  ["KA", "\u5361\u585E\u5C14", "west", 355, 435],
  ["AA", "\u4E9A\u741B", "southwest", 40, 630],
  ["KO", "\u79D1\u9686", "southwest", 160, 605],
  ["TR", "\u7279\u91CC\u5C14", "southwest", 75, 740],
  ["WI", "\u5A01\u65AF\u5DF4\u767B", "southwest", 260, 685],
  ["FR", "\u6CD5\u5170\u514B\u798F", "southwest", 365, 635],
  ["SA", "\u8428\u5C14\u5E03\u5415\u80AF", "southwest", 170, 810],
  ["MA", "\u66FC\u6D77\u59C6", "southwest", 290, 780],
  ["FU", "\u5BCC\u5C14\u8FBE", "east", 450, 555],
  ["ER", "\u57C3\u5C14\u798F\u7279", "east", 480, 440],
  ["HL", "\u54C8\u96F7", "east", 570, 350],
  ["LE", "\u83B1\u6BD4\u9521", "east", 630, 440],
  ["DR", "\u5FB7\u7D2F\u65AF\u987F", "east", 745, 485],
  ["WU", "\u7EF4\u5C14\u8328\u5821", "east", 440, 715],
  ["NU", "\u7EBD\u4F26\u5821", "east", 560, 790],
  ["ST", "\u65AF\u56FE\u52A0\u7279", "south", 320, 890],
  ["FB", "\u5F17\u8D56\u5821", "south", 190, 980],
  ["KN", "\u5EB7\u65AF\u5766\u8328", "south", 320, 1060],
  ["AU", "\u5965\u683C\u65AF\u5821", "south", 455, 965],
  ["RE", "\u96F7\u6839\u65AF\u5821", "south", 610, 890],
  ["MN", "\u6155\u5C3C\u9ED1", "south", 575, 1035],
  ["PA", "\u5E15\u7ECD", "south", 750, 965],
  ["LU", "\u5415\u8D1D\u514B", "northeast", 475, 155],
  ["SC", "\u4EC0\u672A\u6797", "northeast", 575, 235],
  ["RO", "\u7F57\u65AF\u6258\u514B", "northeast", 600, 115],
  ["TO", "\u6258\u5C14\u683C\u6D1B", "northeast", 745, 185],
  ["BE", "\u67CF\u6797", "northeast", 695, 295],
  ["MD", "\u9A6C\u683C\u5FB7\u5821", "northeast", 480, 325],
  ["FO", "\u5965\u5F97\u6CB3\u7554\u6CD5\u5170\u514B\u798F", "northeast", 795, 380]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var EDGES = [
  ["FL", "KI", 4],
  ["KI", "HA", 8],
  ["KI", "LU", 4],
  ["HA", "LU", 6],
  ["HA", "SC", 8],
  ["HA", "CU", 11],
  ["HA", "BR", 11],
  ["HA", "HN", 17],
  ["CU", "BR", 8],
  ["BR", "WH", 11],
  ["WH", "OS", 14],
  ["BR", "OS", 11],
  ["BR", "HN", 10],
  ["OS", "HN", 16],
  ["OS", "MU", 7],
  ["OS", "KA", 20],
  ["MU", "ES", 6],
  ["MU", "DO", 2],
  ["DU", "ES", 0],
  ["ES", "DO", 4],
  ["ES", "DD", 2],
  ["DD", "AA", 9],
  ["DD", "KO", 4],
  ["AA", "KO", 7],
  ["AA", "TR", 19],
  ["KO", "TR", 20],
  ["KO", "WI", 21],
  ["KO", "DO", 10],
  ["DO", "KA", 18],
  ["DO", "FR", 20],
  ["HN", "KA", 15],
  ["HN", "MD", 15],
  ["HN", "ER", 19],
  ["KA", "ER", 15],
  ["KA", "FU", 8],
  ["KA", "FR", 13],
  ["FR", "FU", 8],
  ["FR", "WI", 0],
  ["FR", "WU", 13],
  ["WI", "TR", 18],
  ["WI", "SA", 10],
  ["WI", "MA", 11],
  ["TR", "SA", 11],
  ["SA", "MA", 11],
  ["SA", "ST", 17],
  ["MA", "ST", 6],
  ["MA", "WU", 10],
  ["ST", "WU", 12],
  ["ST", "AU", 15],
  ["ST", "FB", 16],
  ["ST", "KN", 16],
  ["FB", "KN", 14],
  ["KN", "AU", 17],
  ["AU", "WU", 19],
  ["AU", "NU", 18],
  ["AU", "RE", 13],
  ["AU", "MN", 6],
  ["MN", "RE", 10],
  ["MN", "PA", 14],
  ["RE", "PA", 12],
  ["RE", "NU", 12],
  ["WU", "NU", 8],
  ["WU", "FU", 11],
  ["WU", "ER", 20],
  ["NU", "ER", 21],
  ["FU", "ER", 13],
  ["ER", "HL", 6],
  ["ER", "LE", 6],
  ["ER", "DR", 19],
  ["HL", "LE", 0],
  ["HL", "MD", 11],
  ["HL", "BE", 17],
  ["LE", "DR", 13],
  ["LE", "FO", 21],
  ["DR", "FO", 16],
  ["FO", "BE", 6],
  ["BE", "MD", 10],
  ["BE", "TO", 15],
  ["BE", "SC", 18],
  ["MD", "SC", 16],
  ["SC", "TO", 19],
  ["SC", "RO", 6],
  ["SC", "LU", 6],
  ["RO", "TO", 19]
];

// engine/power-grid/china.mjs
var CHINA_REGIONS = [
  { id: "northwest", name: "\u897F\u5317", color: "#c17b37" },
  { id: "north", name: "\u534E\u5317", color: "#4b80aa" },
  { id: "northeast", name: "\u4E1C\u5317", color: "#8168ad" },
  { id: "central", name: "\u534E\u4E2D", color: "#c65770" },
  { id: "east", name: "\u534E\u4E1C", color: "#318b8b" },
  { id: "south", name: "\u897F\u5357\uFF0F\u534E\u5357", color: "#6b9539" }
];
var CHINA_CITIES = [
  ["XJ", "\u4E4C\u9C81\u6728\u9F50", "northwest", 90, 200],
  ["KL", "\u514B\u62C9\u739B\u4F9D", "northwest", 110, 110],
  ["HM", "\u54C8\u5BC6", "northwest", 240, 170],
  ["JQ", "\u9152\u6CC9", "northwest", 320, 240],
  ["XN", "\u897F\u5B81", "northwest", 310, 370],
  ["LZ", "\u5170\u5DDE", "northwest", 420, 330],
  ["YC", "\u94F6\u5DDD", "northwest", 490, 230],
  ["BT", "\u5305\u5934", "north", 570, 130],
  ["HH", "\u547C\u548C\u6D69\u7279", "north", 660, 150],
  ["ZJK", "\u5F20\u5BB6\u53E3", "north", 730, 90],
  ["BJ", "\u5317\u4EAC", "north", 800, 180],
  ["TJ", "\u5929\u6D25", "north", 885, 205],
  ["SJZ", "\u77F3\u5BB6\u5E84", "north", 755, 285],
  ["TY", "\u592A\u539F", "north", 630, 285],
  ["QQ", "\u9F50\u9F50\u54C8\u5C14", "northeast", 875, 45],
  ["HEB", "\u54C8\u5C14\u6EE8", "northeast", 1010, 80],
  ["CC", "\u957F\u6625", "northeast", 1010, 170],
  ["JL", "\u5409\u6797", "northeast", 1100, 160],
  ["SY", "\u6C88\u9633", "northeast", 1e3, 270],
  ["DL", "\u5927\u8FDE", "northeast", 1055, 355],
  ["DD", "\u4E39\u4E1C", "northeast", 1115, 300],
  ["XA", "\u897F\u5B89", "central", 505, 420],
  ["LY", "\u6D1B\u9633", "central", 625, 400],
  ["ZZ", "\u90D1\u5DDE", "central", 730, 425],
  ["YC2", "\u5B9C\u660C", "central", 570, 555],
  ["WH", "\u6B66\u6C49", "central", 705, 560],
  ["CS", "\u957F\u6C99", "central", 680, 685],
  ["NC", "\u5357\u660C", "central", 800, 660],
  ["JN", "\u6D4E\u5357", "east", 850, 370],
  ["QD", "\u9752\u5C9B", "east", 995, 440],
  ["HF", "\u5408\u80A5", "east", 825, 500],
  ["NJ", "\u5357\u4EAC", "east", 920, 555],
  ["SH", "\u4E0A\u6D77", "east", 1090, 585],
  ["HZ", "\u676D\u5DDE", "east", 1010, 665],
  ["NB", "\u5B81\u6CE2", "east", 1120, 700],
  ["CD", "\u6210\u90FD", "south", 400, 570],
  ["CQ", "\u91CD\u5E86", "south", 480, 660],
  ["KM", "\u6606\u660E", "south", 335, 795],
  ["GY", "\u8D35\u9633", "south", 520, 785],
  ["NN", "\u5357\u5B81", "south", 650, 855],
  ["GZ", "\u5E7F\u5DDE", "south", 840, 840],
  ["SZ", "\u6DF1\u5733", "south", 940, 900]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var CHINA_EDGES = [
  ["KL", "XJ", 7],
  ["XJ", "HM", 21],
  ["KL", "HM", 20],
  ["HM", "JQ", 18],
  ["JQ", "XN", 16],
  ["JQ", "LZ", 15],
  ["XN", "LZ", 9],
  ["LZ", "YC", 13],
  ["YC", "BT", 15],
  ["YC", "TY", 18],
  ["BT", "HH", 5],
  ["BT", "TY", 15],
  ["HH", "ZJK", 9],
  ["ZJK", "BJ", 8],
  ["HH", "BJ", 14],
  ["BJ", "TJ", 0],
  ["BJ", "SJZ", 10],
  ["TJ", "SJZ", 11],
  ["SJZ", "TY", 10],
  ["TY", "ZZ", 16],
  ["ZJK", "QQ", 23],
  ["QQ", "HEB", 16],
  ["HEB", "CC", 8],
  ["CC", "JL", 6],
  ["CC", "SY", 12],
  ["JL", "SY", 14],
  ["SY", "DD", 10],
  ["SY", "DL", 12],
  ["DD", "DL", 13],
  ["TJ", "DL", 20],
  ["LZ", "XA", 14],
  ["XN", "CD", 23],
  ["XA", "LY", 12],
  ["XA", "YC2", 16],
  ["LY", "ZZ", 8],
  ["LY", "WH", 17],
  ["ZZ", "WH", 15],
  ["YC2", "WH", 10],
  ["YC2", "CS", 18],
  ["WH", "CS", 11],
  ["WH", "NC", 14],
  ["CS", "NC", 13],
  ["SJZ", "JN", 15],
  ["ZZ", "JN", 17],
  ["JN", "QD", 11],
  ["JN", "HF", 14],
  ["QD", "NJ", 17],
  ["HF", "NJ", 8],
  ["HF", "WH", 12],
  ["NJ", "SH", 12],
  ["NJ", "HZ", 13],
  ["SH", "HZ", 8],
  ["SH", "NB", 11],
  ["HZ", "NB", 7],
  ["NC", "HZ", 16],
  ["XA", "CD", 18],
  ["CD", "CQ", 9],
  ["CD", "KM", 24],
  ["CQ", "GY", 14],
  ["CQ", "YC2", 13],
  ["KM", "GY", 17],
  ["KM", "NN", 23],
  ["GY", "NN", 13],
  ["GY", "CS", 18],
  ["NN", "GZ", 20],
  ["CS", "GZ", 17],
  ["NC", "GZ", 19],
  ["GZ", "SZ", 7],
  ["HZ", "GZ", 25]
];
var CHINA_REFILL = {
  2: [[4, 2, 2, 1], [4, 2, 2, 1], [3, 4, 1, 1]],
  3: [[5, 3, 2, 1], [5, 3, 2, 1], [3, 4, 1, 1]],
  4: [[6, 4, 3, 2], [6, 4, 3, 2], [4, 5, 2, 2]],
  5: [[7, 5, 3, 3], [7, 5, 3, 3], [5, 6, 3, 2]],
  6: [[9, 6, 5, 3], [9, 6, 5, 3], [6, 7, 3, 3]]
};
var CHINA_REMOVE = {
  2: [3, 4, 9, 11, 16, 18, 20, 24, 30, 33, 46],
  3: [3, 4, 9, 11, 16, 18, 20, 24, 30, 33, 46],
  4: [3, 4, 11, 18, 24, 33, 46],
  5: [3, 4, 33],
  6: [3, 4, 33]
};

// engine/power-grid/north-america.mjs
var NA_REGIONS = [
  { id: "pacific", name: "\u592A\u5E73\u6D0B\u6CBF\u5CB8", color: "#31828a" },
  { id: "mountain", name: "\u843D\u57FA\u5C71", color: "#b68b3e" },
  { id: "plains", name: "\u5927\u5E73\u539F", color: "#b9684c" },
  { id: "lakes", name: "\u4E94\u5927\u6E56", color: "#5882b0" },
  { id: "northeast", name: "\u4E1C\u5317\u8D70\u5ECA", color: "#8a68a8" },
  { id: "southeast", name: "\u4E1C\u5357\u6CBF\u5CB8", color: "#579365" }
];
var NA_CITIES = [
  ["SEA", "\u897F\u96C5\u56FE", "pacific", 100, 90],
  ["PDX", "\u6CE2\u7279\u5170", "pacific", 90, 190],
  ["GEG", "\u65AF\u6CE2\u574E", "pacific", 230, 140],
  ["SAC", "\u8428\u514B\u62C9\u95E8\u6258", "pacific", 100, 315],
  ["SFO", "\u65E7\u91D1\u5C71", "pacific", 70, 405],
  ["LAX", "\u6D1B\u6749\u77F6", "pacific", 110, 540],
  ["SAN", "\u5723\u8FED\u6208", "pacific", 130, 640],
  ["BOI", "\u535A\u4F0A\u897F", "mountain", 295, 285],
  ["SLC", "\u76D0\u6E56\u57CE", "mountain", 340, 395],
  ["LAS", "\u62C9\u65AF\u7EF4\u52A0\u65AF", "mountain", 265, 545],
  ["PHX", "\u51E4\u51F0\u57CE", "mountain", 350, 665],
  ["DEN", "\u4E39\u4F5B", "mountain", 500, 405],
  ["ABQ", "\u963F\u5C14\u4F2F\u514B\u57FA", "mountain", 480, 590],
  ["COS", "\u79D1\u7F57\u62C9\u591A\u6CC9", "mountain", 530, 480],
  ["BIL", "\u6BD4\u7075\u65AF", "plains", 430, 120],
  ["CYS", "\u590F\u5EF6", "plains", 515, 275],
  ["OMA", "\u5965\u9A6C\u54C8", "plains", 650, 295],
  ["KCY", "\u582A\u8428\u65AF\u57CE", "plains", 665, 405],
  ["ICT", "\u5A01\u5947\u5854", "plains", 630, 510],
  ["OKC", "\u4FC4\u514B\u62C9\u8377\u9A6C\u57CE", "plains", 655, 620],
  ["DAL", "\u8FBE\u62C9\u65AF", "plains", 725, 720],
  ["MSP", "\u660E\u5C3C\u963F\u6CE2\u5229\u65AF", "lakes", 665, 135],
  ["MKE", "\u5BC6\u5C14\u6C83\u57FA", "lakes", 785, 195],
  ["CHI", "\u829D\u52A0\u54E5", "lakes", 785, 300],
  ["DET", "\u5E95\u7279\u5F8B", "lakes", 930, 210],
  ["CLE", "\u514B\u5229\u592B\u5170", "lakes", 950, 320],
  ["IND", "\u5370\u7B2C\u5B89\u7EB3\u6CE2\u5229\u65AF", "lakes", 850, 405],
  ["STL", "\u5723\u8DEF\u6613\u65AF", "lakes", 780, 490],
  ["TOR", "\u591A\u4F26\u591A", "northeast", 1030, 125],
  ["BUF", "\u5E03\u6CD5\u7F57", "northeast", 1030, 245],
  ["PIT", "\u5339\u5179\u5821", "northeast", 1055, 365],
  ["NYC", "\u7EBD\u7EA6", "northeast", 1160, 300],
  ["BOS", "\u6CE2\u58EB\u987F", "northeast", 1225, 185],
  ["PHL", "\u8D39\u57CE", "northeast", 1170, 395],
  ["WDC", "\u534E\u76DB\u987F", "northeast", 1145, 470],
  ["BNA", "\u7EB3\u4EC0\u7EF4\u5C14", "southeast", 930, 530],
  ["ATL", "\u4E9A\u7279\u5170\u5927", "southeast", 985, 620],
  ["CLT", "\u590F\u6D1B\u7279", "southeast", 1080, 555],
  ["RIC", "\u91CC\u58EB\u6EE1", "southeast", 1225, 550],
  ["JAX", "\u6770\u514B\u900A\u7EF4\u5C14", "southeast", 1090, 705],
  ["MCO", "\u5965\u5170\u591A", "southeast", 1130, 800],
  ["MIA", "\u8FC8\u963F\u5BC6", "southeast", 1150, 900]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var distance2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var orient = (a, b, c3) => (b.x - a.x) * (c3.y - a.y) - (b.y - a.y) * (c3.x - a.x);
var crosses = (a, b, c3, d) => orient(a, b, c3) * orient(a, b, d) < 0 && orient(c3, d, a) * orient(c3, d, b) < 0;
var nearOtherCity = (a, b) => NA_CITIES.some((c3) => {
  if (c3 === a || c3 === b) return false;
  const dx = b.x - a.x, dy = b.y - a.y, t3 = Math.max(0, Math.min(1, ((c3.x - a.x) * dx + (c3.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.abs(c3.x - a.x - t3 * dx) < 48 && Math.abs(c3.y - a.y - t3 * dy) < 34;
});
function makeRoutes() {
  const candidates = NA_CITIES.flatMap((a, i) => NA_CITIES.slice(i + 1).map((b) => ({ a, b, d: distance2(a, b) }))).filter((e) => e.d <= 310 && !nearOtherCity(e.a, e.b)).sort((a, b) => a.d - b.d || a.a.id.localeCompare(b.a.id) || a.b.id.localeCompare(b.b.id));
  const parent = new Map(NA_CITIES.map((c3) => [c3.id, c3.id])), degree = new Map(NA_CITIES.map((c3) => [c3.id, 0])), selected = [];
  const root2 = (id) => {
    while (parent.get(id) !== id) id = parent.get(id);
    return id;
  };
  const clear = (e) => !selected.some((s) => ![s.a.id, s.b.id].includes(e.a.id) && ![s.a.id, s.b.id].includes(e.b.id) && crosses(e.a, e.b, s.a, s.b));
  const add = (e) => {
    selected.push(e);
    degree.set(e.a.id, degree.get(e.a.id) + 1);
    degree.set(e.b.id, degree.get(e.b.id) + 1);
  };
  for (const e of candidates) {
    const a = root2(e.a.id), b = root2(e.b.id);
    if (a !== b && clear(e)) {
      add(e);
      parent.set(a, b);
    }
  }
  for (const e of candidates) {
    if (e.d > 225 || degree.get(e.a.id) >= 5 || degree.get(e.b.id) >= 5 || selected.includes(e) || !clear(e)) continue;
    add(e);
  }
  return selected.map(({ a, b, d }) => [a.id, b.id, Math.max(0, Math.round(d / 12) - 5 + (a.region === b.region ? 0 : 2))]);
}
var NA_EDGES = makeRoutes();

// engine/power-grid/maps.mjs
var mapData = (map) => map === "china" ? { cities: CHINA_CITIES, edges: CHINA_EDGES, regions: CHINA_REGIONS } : map === "north-america" ? { cities: NA_CITIES, edges: NA_EDGES, regions: NA_REGIONS } : { cities: CITIES, edges: EDGES, regions: REGIONS };
var mapRefill = (map) => map === "china" ? CHINA_REFILL : REFILL;

// engine/power-grid/game.mjs
var GridError = class extends Error {
};
var check = (v, m) => {
  if (!v) throw new GridError(m);
};
var emptyFuel = () => Object.fromEntries(RESOURCES.map((r) => [r, 0]));
var total = (o) => RESOURCES.reduce((s, r) => s + o[r], 0);
function random(g) {
  g.rng ^= g.rng << 13;
  g.rng ^= g.rng >>> 17;
  g.rng ^= g.rng << 5;
  return (g.rng >>> 0) / 4294967296;
}
function shuffle(g, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(g) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
var player = (g, id) => g.players.find((p) => p.id === id);
var log2 = (g, text) => {
  g.log.push({ round: g.round, text });
  if (g.log.length > 1200) g.log.shift();
};
var sortMarket = (g) => g.market.sort((a, b) => a - b);
function order(g) {
  g.order.sort((a, b) => player(g, b).cities.length - player(g, a).cities.length || Math.max(0, ...player(g, b).plants) - Math.max(0, ...player(g, a).plants));
}
function validRegions(regions, n, map = "germany") {
  const { cities, edges, regions: options } = mapData(map);
  if (!Array.isArray(regions) || regions.length !== CONFIG[n]?.regions || new Set(regions).size !== regions.length || regions.some((r) => !options.some((x) => x.id === r))) return false;
  const active8 = cities.filter((c3) => regions.includes(c3.region)).map((c3) => c3.id), seen = /* @__PURE__ */ new Set([active8[0]]);
  for (let i = 0; i < active8.length; i++) for (const [a, b] of edges) if (active8.includes(a) && active8.includes(b) && (seen.has(a) || seen.has(b))) {
    seen.add(a);
    seen.add(b);
  }
  return seen.size === active8.length;
}
function createGrid(seats, { seed: seed2 = Date.now(), regions, map = "germany" } = {}) {
  check(CONFIG[seats.length], "\u9700\u8981 2\u20136 \u4F4D\u73A9\u5BB6");
  check(["germany", "china", "north-america"].includes(map), "\u5730\u56FE\u65E0\u6548");
  check(new Set(seats.map((s) => s.id)).size === seats.length, "\u73A9\u5BB6\u7F16\u53F7\u91CD\u590D");
  regions ??= mapData(map).regions.slice(0, CONFIG[seats.length].regions).map((r) => r.id);
  check(validRegions(regions, seats.length, map), "\u8BF7\u9009\u62E9\u89C4\u5B9A\u6570\u91CF\u4E14\u8FDE\u901A\u7684\u533A\u57DF");
  const china = map === "china";
  const g = { rules: china ? "china-adaptation-2008" : "classic-2009", schema: 2, map, rng: seed2 >>> 0 || 1, round: 1, step: 1, phase: "auction", regions, players: seats.map((s) => ({ id: s.id, name: s.name, ai: s.ai ?? null, cash: 50, plants: [], fuel: emptyFuel(), cities: [], powered: 0 })), order: seats.map((s) => s.id), market: china ? [] : [3, 4, 5, 6, 7, 8, 9, 10], resources: china ? { coal: 12, oil: 12, garbage: 6, uranium: 0 } : { coal: 24, oil: 18, garbage: 6, uranium: 2 }, supply: china ? { coal: 12, oil: 12, garbage: 18, uranium: 12 } : { coal: 0, oil: 6, garbage: 18, uranium: 10 }, resourcePurchases: {}, done: [], bought: [], auction: null, pendingDiscard: null, pendingStep3: false, log: [] };
  shuffle(g, g.order);
  if (china) {
    g.removed = CHINA_REMOVE[seats.length].slice();
    const available = Object.keys(PLANTS).map(Number).filter((n) => !g.removed.includes(n));
    const low = available.filter((n) => n <= 30).sort((a, b) => a - b), middle = shuffle(g, [...available.filter((n) => n >= 31 && n <= 35), 99]), high3 = shuffle(g, available.filter((n) => n >= 36));
    g.deck = [...low, ...middle, ...high3];
    g.market = g.deck.splice(0, Math.max(3, seats.length));
    log2(g, "\u4E2D\u56FD\u73A9\u6CD5\u5F00\u5C40\uFF1A\u7535\u5382\u4F9D\u7F16\u53F7\u51FA\u573A\uFF0C\u8D44\u6E90\u4F9B\u5E94\u8F83\u7D27\u3002\u57CE\u5E02\u7F51\u7EDC\u4E3A\u672C\u7AD9\u539F\u521B\u793A\u610F\u56FE\u3002");
  } else {
    g.deck = shuffle(g, Object.keys(PLANTS).map(Number).filter((n) => n > 10 && n !== 13));
    g.removed = g.deck.splice(0, CONFIG[seats.length].remove);
    g.deck.unshift(13);
    g.deck.push(99);
    log2(g, map === "north-america" ? "\u5317\u7F8E\u539F\u521B\u57CE\u5E02\u7F51\u7EDC\u5F00\u5C40\uFF1A\u4F7F\u7528\u7ECF\u5178\u7535\u5382\u4E0E\u8D44\u6E90\u89C4\u5219\uFF0C\u8FDE\u63A5\u8D39\u7528\u4E3A\u672C\u7AD9\u8BBE\u8BA1\u3002" : "\u7ECF\u5178\u7248\u5F00\u5C40\uFF1A\u6BCF\u5BB6\u516C\u53F8\u83B7\u5F97 50 Elektro\u3002");
  }
  return g;
}
function actor(g) {
  if (g.phase === "finished") return null;
  if (g.pendingDiscard) return g.pendingDiscard.id;
  if (g.auction) return g.auction.turn;
  return g.phase === "auction" ? g.order.find((id) => !g.done.includes(id)) ?? null : g.turns[0] ?? null;
}
var actualMarket = (g) => g.market.filter((n) => n !== 99).slice(0, g.map === "china" ? g.market.length : g.step === 3 ? 6 : 4);
function lowLimit(g) {
  return Math.max(...g.players.map((p) => p.cities.length));
}
function draw(g) {
  if (g.map === "china") {
    if (!g.deck.length) return;
    const id = g.deck.shift();
    if (id === 99) {
      g.pendingStep3 = true;
      log2(g, "\u62BD\u5230\u7B2C\u4E09\u9636\u6BB5\u5361\uFF1A\u672C\u8F6E\u7ED3\u7B97\u65F6\u8FDB\u5165\u7B2C\u4E09\u9636\u6BB5\u3002");
      return;
    }
    g.market.push(id);
    sortMarket(g);
    return;
  }
  while (g.deck.length) {
    const id = g.deck.shift();
    if (id === 99) {
      g.pendingStep3 = true;
      shuffle(g, g.deck);
      if (g.phase === "auction") {
        g.market.push(99);
        sortMarket(g);
      } else {
        g.removed.push(g.market.shift());
      }
      log2(g, "\u62BD\u5230\u7B2C\u4E09\u9636\u6BB5\u5361\uFF1A\u4E0B\u4E00\u6E38\u620F\u9636\u6BB5\u5F00\u59CB\u8FDB\u5165\u7B2C\u4E09\u9636\u6BB5\u3002");
      return;
    }
    if (id <= lowLimit(g)) {
      g.removed.push(id);
      continue;
    }
    g.market.push(id);
    sortMarket(g);
    return;
  }
}
function removeLow(g) {
  const id = g.market.shift();
  if (id !== void 0) g.removed.push(id);
  draw(g);
}
function cleanMarket(g) {
  if (g.map === "china") return;
  let guard = 0;
  while (g.market[0] <= lowLimit(g) && guard++ < 50) removeLow(g);
}
function enterStep3(g) {
  if (!g.pendingStep3) return;
  if (g.market.includes(99)) {
    g.market = g.market.filter((n) => n !== 99);
    g.removed.push(g.market.shift());
  }
  g.step = 3;
  g.pendingStep3 = false;
  log2(g, "\u8FDB\u5165\u7B2C\u4E09\u9636\u6BB5\uFF1A\u5168\u90E8\u5E02\u573A\u7535\u5382\u53EF\u7ADE\u62CD\uFF0C\u6BCF\u57CE\u5141\u8BB8\u4E09\u5BB6\u516C\u53F8\u3002");
}
function finishAuction(g) {
  if (g.map === "china" && !g.market.length) {
    for (const id of g.order) if (!g.done.includes(id)) g.done.push(id);
  }
  if (g.done.length < g.players.length) return;
  if (!g.bought.length && g.map !== "china") removeLow(g);
  if (g.round === 1) order(g);
  if (g.map !== "china") enterStep3(g);
  g.phase = "resources";
  g.turns = [...g.order].reverse();
}
function settleAuction(g) {
  const a = g.auction, p = player(g, a.high);
  p.cash -= a.bid;
  p.plants.push(a.plant);
  p.plants.sort((a2, b) => a2 - b);
  g.market = g.market.filter((n) => n !== a.plant);
  g.bought.push(p.id);
  g.done.push(p.id);
  log2(g, `${p.name} \u4EE5 ${a.bid} \u4E70\u4E0B ${a.plant} \u53F7\u7535\u5382\u3002`);
  g.auction = null;
  if (g.map !== "china" || g.step === 3) draw(g);
  cleanMarket(g);
  if (p.plants.length > CONFIG[g.players.length].plants) g.pendingDiscard = { id: p.id, newPlant: a.plant };
  else finishAuction(g);
}
function nextBidder(g, after) {
  const a = g.auction, ids = g.players.map((p) => p.id), start = ids.indexOf(after);
  for (let i = 1; i <= ids.length; i++) {
    const id = ids[(start + i) % ids.length];
    if (a.active.includes(id) && id !== a.high) {
      a.turn = id;
      return;
    }
  }
  settleAuction(g);
}
function capacity2(plants) {
  const cap3 = { ...emptyFuel(), hybrid: 0 };
  for (const id of plants) {
    const c3 = PLANTS[id];
    if (c3.fuel) cap3[c3.type] += c3.fuel * 2;
  }
  return cap3;
}
function fits(plants, fuel) {
  const c3 = capacity2(plants);
  return RESOURCES.every((r) => Number.isSafeInteger(fuel[r]) && fuel[r] >= 0) && fuel.garbage <= c3.garbage && fuel.uranium <= c3.uranium && Math.max(0, fuel.coal - c3.coal) + Math.max(0, fuel.oil - c3.oil) <= c3.hybrid;
}
function retainedFuel(plants, fuel) {
  const f = { ...fuel }, c3 = capacity2(plants);
  f.garbage = Math.min(f.garbage, c3.garbage);
  f.uranium = Math.min(f.uranium, c3.uranium);
  f.coal = Math.min(f.coal, c3.coal + c3.hybrid);
  f.oil = Math.min(f.oil, c3.oil + Math.max(0, c3.hybrid - Math.max(0, f.coal - c3.coal)));
  return f;
}
function resourcePrice(g, r, quantity = 1) {
  if (!RESOURCES.includes(r) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > g.resources[r]) return Infinity;
  const slots = r === "uranium" ? [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16] : Array.from({ length: 24 }, (_, i) => Math.floor(i / 3) + 1);
  let price4 = 0;
  for (let i = 0; i < quantity; i++) price4 += slots[slots.length - g.resources[r] + i];
  return price4;
}
function buildCost(g, p, id) {
  const { cities, edges } = mapData(g.map);
  const c3 = cities.find((c4) => c4.id === id);
  if (!c3 || !g.regions.includes(c3.region) || p.cities.includes(id) || p.cities.length >= 22) return null;
  const occupied3 = g.players.filter((p2) => p2.cities.includes(id)).length;
  if (occupied3 >= g.step) return null;
  const house = 10 + 5 * occupied3;
  if (!p.cities.length) return { total: house, house, connection: 0, path: [id] };
  const active8 = cities.filter((c4) => g.regions.includes(c4.region)).map((c4) => c4.id), dist = Object.fromEntries(active8.map((id2) => [id2, Infinity])), paths = {};
  for (const x of p.cities) {
    dist[x] = 0;
    paths[x] = [x];
  }
  const unseen = new Set(active8);
  while (unseen.size) {
    const u = [...unseen].sort((a, b) => dist[a] - dist[b])[0];
    if (!Number.isFinite(dist[u])) break;
    unseen.delete(u);
    if (u === id) return { total: house + dist[u], house, connection: dist[u], path: paths[u] };
    for (const [a, b, w] of edges) {
      const v = a === u ? b : b === u ? a : null;
      if (v && unseen.has(v) && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        paths[v] = [...paths[u], v];
      }
    }
  }
  return null;
}
function production(p, units) {
  check(Array.isArray(units) && units.length <= p.plants.length, "\u8BF7\u9009\u62E9\u8981\u8FD0\u884C\u7684\u7535\u5382");
  const used = emptyFuel(), seen = /* @__PURE__ */ new Set();
  let power = 0;
  for (const u of units) {
    check(u && p.plants.includes(u.plant) && !seen.has(u.plant), "\u7535\u5382\u4E0D\u5B58\u5728\u6216\u91CD\u590D\u9009\u62E9");
    seen.add(u.plant);
    const c3 = PLANTS[u.plant];
    if (c3.type === "hybrid") {
      check(Number.isSafeInteger(u.coal) && u.coal >= 0 && u.coal <= c3.fuel, "\u6DF7\u5408\u7535\u5382\u7684\u7164\u7528\u91CF\u65E0\u6548");
      used.coal += u.coal;
      used.oil += c3.fuel - u.coal;
    } else if (c3.fuel) used[c3.type] += c3.fuel;
    power += c3.power;
  }
  check(RESOURCES.every((r) => used[r] <= p.fuel[r]), "\u71C3\u6599\u4E0D\u8DB3\uFF0C\u7535\u5382\u5FC5\u987B\u8DB3\u989D\u6D88\u8017\u8D44\u6E90");
  return { used, power, powered: Math.min(power, p.cities.length) };
}
function powerPlans(p) {
  const plans = [];
  function visit(i, units) {
    if (i === p.plants.length) {
      try {
        plans.push({ ...production(p, units), units });
      } catch {
      }
      return;
    }
    visit(i + 1, units);
    const id = p.plants[i], c3 = PLANTS[id];
    for (let k2 = 0; k2 <= (c3.type === "hybrid" ? c3.fuel : 0); k2++) visit(i + 1, [...units, { plant: id, coal: k2 }]);
  }
  visit(0, []);
  return plans.sort((a, b) => b.powered - a.powered || total(a.used) - total(b.used) || a.power - b.power);
}
function finishGame(g) {
  g.phase = "finished";
  g.ranking = g.players.map((p) => ({ id: p.id, powered: powerPlans(p)[0].powered, cash: p.cash, cities: p.cities.length })).sort((a, b) => b.powered - a.powered || b.cash - a.cash || b.cities - a.cities);
  const first = g.ranking[0];
  g.winners = g.ranking.filter((p) => p.powered === first.powered && p.cash === first.cash && p.cities === first.cities).map((p) => p.id);
  log2(g, `\u6E38\u620F\u7ED3\u675F\uFF1A${g.winners.map((id) => player(g, id).name).join("\u3001")}\u83B7\u80DC\u3002`);
}
function nextTurn(g) {
  g.turns.shift();
  if (g.turns.length) return;
  if (g.phase === "resources") {
    g.phase = "building";
    g.turns = [...g.order].reverse();
    return;
  }
  if (g.phase === "building") {
    if (g.players.some((p) => p.cities.length >= CONFIG[g.players.length].end)) {
      finishGame(g);
      return;
    }
    if (g.map !== "china") enterStep3(g);
    if (g.step === 1 && lowLimit(g) >= CONFIG[g.players.length].step2) {
      g.step = 2;
      removeLow(g);
      cleanMarket(g);
      if (g.map !== "china") enterStep3(g);
      log2(g, "\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u6BCF\u57CE\u5141\u8BB8\u4E24\u5BB6\u516C\u53F8\u3002");
    }
    g.phase = "bureaucracy";
    g.turns = [...g.order];
    return;
  }
  if (g.phase === "bureaucracy") {
    const refill = mapRefill(g.map)[g.players.length][g.step - 1];
    RESOURCES.forEach((r, i) => {
      const n = Math.min(refill[i], g.supply[r], (r === "uranium" ? 12 : 24) - g.resources[r]);
      g.supply[r] -= n;
      g.resources[r] += n;
    });
    if (g.map === "china") {
      if (g.step === 3) removeLow(g);
      else {
        const minDraw = g.players.length <= 3 ? 1 : g.players.length <= 5 ? 2 : 3, target = g.players.length === 2 ? 2 : g.players.length - 1;
        for (let i = 0; i < minDraw && !g.pendingStep3; i++) draw(g);
        while (g.market.length < target && g.deck.length && !g.pendingStep3) draw(g);
        if (g.pendingStep3) {
          g.step = 3;
          g.pendingStep3 = false;
          const low = g.market.shift();
          if (low !== void 0) g.removed.push(low);
          while (g.market.length < 4 && g.deck.length) draw(g);
          log2(g, "\u4E2D\u56FD\u73A9\u6CD5\u8FDB\u5165\u7B2C\u4E09\u9636\u6BB5\uFF1A\u5E02\u573A\u4FDD\u6301\u56DB\u5EA7\u7535\u5382\u3002");
        } else while (g.market.length > target) g.removed.push(g.market.shift());
      }
    } else {
      if (g.step === 3) removeLow(g);
      else {
        const high3 = g.market.pop();
        if (high3 !== void 0) g.deck.push(high3);
        draw(g);
      }
      enterStep3(g);
      cleanMarket(g);
    }
    g.round++;
    g.phase = "auction";
    g.done = [];
    g.bought = [];
    g.resourcePurchases = {};
    order(g);
    log2(g, `\u7B2C ${g.round} \u8F6E\u5F00\u59CB\uFF0C\u6309\u57CE\u5E02\u6570\u548C\u6700\u5927\u7535\u5382\u91CD\u6392\u987A\u4F4D\u3002`);
  }
}
function applyGrid(state, id, action) {
  const g = structuredClone(state), p = player(g, id);
  check(p, "\u73A9\u5BB6\u4E0D\u5B58\u5728");
  check(action && typeof action.type === "string", "\u65E0\u6548\u64CD\u4F5C");
  check(g.phase !== "finished", "\u5BF9\u5C40\u5DF2\u7ED3\u675F");
  check(actor(g) === id, "\u8FD8\u6CA1\u6709\u8F6E\u5230\u4F60");
  const a = action;
  if (g.pendingDiscard) {
    check(a.type === "discard", "\u8BF7\u5148\u6DD8\u6C70\u4E00\u5EA7\u65E7\u7535\u5382");
    check(p.plants.includes(a.plant) && a.plant !== g.pendingDiscard.newPlant, "\u5FC5\u987B\u6DD8\u6C70\u6B64\u524D\u6301\u6709\u7684\u7535\u5382");
    const plants = p.plants.filter((n) => n !== a.plant), keep = a.keep ?? retainedFuel(plants, p.fuel);
    check(keep && fits(plants, keep) && RESOURCES.every((r) => keep[r] <= p.fuel[r]), "\u4FDD\u7559\u7684\u71C3\u6599\u8D85\u8FC7\u65B0\u4ED3\u50A8\u5BB9\u91CF\u6216\u73B0\u6709\u6570\u91CF");
    const removed = Object.fromEntries(RESOURCES.map((r) => [r, p.fuel[r] - keep[r]]));
    check(fits([a.plant], removed), "\u53EA\u80FD\u9000\u56DE\u6DD8\u6C70\u7535\u5382\u80FD\u591F\u50A8\u5B58\u7684\u71C3\u6599");
    for (const r of RESOURCES) g.supply[r] += removed[r];
    p.fuel = { ...keep };
    p.plants = plants;
    g.removed.push(a.plant);
    g.pendingDiscard = null;
    log2(g, `${p.name} \u6DD8\u6C70 ${a.plant} \u53F7\u7535\u5382\u3002`);
    finishAuction(g);
    return g;
  }
  if (g.phase === "auction") {
    if (g.auction) {
      const auction = g.auction;
      if (a.type === "bid") {
        check(Number.isSafeInteger(a.amount) && a.amount > auction.bid && a.amount <= p.cash, "\u51FA\u4EF7\u9700\u4E3A\u66F4\u9AD8\u7684\u6574\u6570\u4E14\u4E0D\u80FD\u8D85\u8FC7\u73B0\u91D1");
        auction.bid = a.amount;
        auction.high = id;
        log2(g, `${p.name} \u51FA\u4EF7 ${a.amount}\u3002`);
      } else if (a.type === "pass") {
        auction.active = auction.active.filter((x) => x !== id);
        log2(g, `${p.name} \u9000\u51FA\u672C\u6B21\u7ADE\u62CD\u3002`);
      } else throw new GridError("\u8BF7\u52A0\u4EF7\u6216\u9000\u51FA\u7ADE\u62CD");
      nextBidder(g, id);
    } else if (a.type === "auction") {
      check(actualMarket(g).includes(a.plant), "\u53EA\u80FD\u9009\u62E9\u5F53\u524D\u5E02\u573A\u4E2D\u7684\u7535\u5382");
      const amount = a.amount ?? a.plant;
      check(Number.isSafeInteger(amount) && amount >= a.plant && amount <= p.cash, "\u8D77\u62CD\u4EF7\u4E0D\u80FD\u4F4E\u4E8E\u7535\u5382\u7F16\u53F7\u6216\u8D85\u8FC7\u73B0\u91D1");
      g.auction = { plant: a.plant, bid: amount, high: id, active: g.players.map((p2) => p2.id).filter((x) => !g.done.includes(x)), turn: id };
      log2(g, `${p.name} \u53D1\u8D77 ${a.plant} \u53F7\u7535\u5382\u7ADE\u62CD\uFF0C\u51FA\u4EF7 ${amount}\u3002`);
      nextBidder(g, id);
    } else if (a.type === "pass") {
      check(g.round > 1, "\u7B2C\u4E00\u8F6E\u5FC5\u987B\u8D2D\u4E70\u7535\u5382");
      g.done.push(id);
      log2(g, `${p.name} \u653E\u5F03\u672C\u8F6E\u8D2D\u4E70\u7535\u5382\u3002`);
      finishAuction(g);
    } else throw new GridError("\u8BF7\u53D1\u8D77\u7ADE\u62CD\u6216\u653E\u5F03\u672C\u8F6E");
  } else if (g.phase === "resources") {
    if (a.type === "buy") {
      const cost = resourcePrice(g, a.resource, a.quantity);
      check(Number.isFinite(cost) && cost <= p.cash, "\u8D44\u6E90\u4E0D\u8DB3\u6216\u73B0\u91D1\u4E0D\u8DB3");
      const f = { ...p.fuel, [a.resource]: p.fuel[a.resource] + a.quantity };
      check(fits(p.plants, f), "\u7535\u5382\u4E0D\u80FD\u5B58\u50A8\u8FD9\u4E9B\u8D44\u6E90\uFF08\u6700\u591A\u4E24\u8F6E\u7528\u91CF\uFF09");
      const capacity5 = a.resource === "uranium" ? 12 : 24, start = capacity5 - g.resources[a.resource];
      g.resourcePurchases ??= {};
      g.resourcePurchases[id] ??= [];
      for (let i = 0; i < a.quantity; i++) g.resourcePurchases[id].push({ resource: a.resource, index: start + i });
      p.cash -= cost;
      p.fuel = f;
      g.resources[a.resource] -= a.quantity;
      log2(g, `${p.name} \u82B1\u8D39 ${cost} \u8D2D\u4E70 ${a.quantity} \u4EFD${NAMES[a.resource]}\u3002`);
    } else if (a.type === "pass") nextTurn(g);
    else throw new GridError("\u8BF7\u8D2D\u4E70\u8D44\u6E90\u6216\u7ED3\u675F\u91C7\u8D2D");
  } else if (g.phase === "building") {
    if (a.type === "build") {
      const cost = buildCost(g, p, a.city);
      check(cost, "\u8BE5\u57CE\u5E02\u6682\u4E0D\u53EF\u5EFA\u8BBE");
      check(cost.total <= p.cash, "\u73B0\u91D1\u4E0D\u8DB3");
      p.cash -= cost.total;
      p.cities.push(a.city);
      log2(g, `${p.name} \u63A5\u5165${mapData(g.map).cities.find((c3) => c3.id === a.city).name}\uFF0C\u652F\u4ED8 ${cost.total}\uFF08\u8FDE\u63A5 ${cost.connection}\uFF0B\u5EFA\u623F ${cost.house}\uFF09\u3002`);
      cleanMarket(g);
    } else if (a.type === "pass") nextTurn(g);
    else throw new GridError("\u8BF7\u9009\u62E9\u57CE\u5E02\u6216\u7ED3\u675F\u5EFA\u8BBE");
  } else if (g.phase === "bureaucracy") {
    check(a.type === "power", "\u8BF7\u9009\u62E9\u672C\u8F6E\u53D1\u7535\u7535\u5382");
    const result = production(p, a.units);
    for (const r of RESOURCES) {
      p.fuel[r] -= result.used[r];
      g.supply[r] += result.used[r];
    }
    p.powered = result.powered;
    const income3 = PAYMENT[Math.min(20, result.powered)];
    p.cash += income3;
    log2(g, `${p.name} \u4E3A ${result.powered} \u5EA7\u57CE\u5E02\u4F9B\u7535\uFF0C\u6536\u5165 ${income3}\u3002`);
    nextTurn(g);
  }
  return g;
}
function gridView(g) {
  const { deck: deck2, rng: rng2, removed, ...view5 } = structuredClone(g);
  return { ...view5, deckCount: deck2.length, removedCount: removed.length };
}

// engine/learning/features.mjs
var FEATURE_SCHEMA = "public-value-v2";
var clamp = (n) => Math.max(-2, Math.min(2, Number.isFinite(n) ? n : 0));
var oneHot = (value2, values3) => values3.map((v) => Number(v === value2));
var sum2 = (items, get) => items.reduce((n, x) => n + get(x), 0);
var has8 = (p, key3) => Number(p.milestones?.[key3] !== void 0);
var fcmPhases = ["setup", "reserve", "restructure", "order", "work", "dinner", "payday", "marketing", "cleanup", "finished"];
var fcmKinds = Object.keys(CARDS);
var milestoneKeys = Object.keys(MILESTONES);
function fcmPlayer(g, p) {
  const employees = p.employees.filter((e) => !e.virtual), active8 = employees.filter((e) => e.status === "work"), notBusy = employees.filter((e) => e.status !== "busy");
  const houses = g.board.houses, reachable = houses.filter((h) => Number.isFinite(distance(g, p, h.cells)));
  return [
    p.cash / 150,
    (p.lastIncome ?? 0) / 100,
    wages(g, p) / 30,
    price(p) / 15,
    employees.length / 18,
    active8.length / 12,
    p.restaurants.filter((r) => r.open).length / 3,
    sum2(notBusy, (e) => CARDS[e.kind].slots ?? 0) / 12,
    sum2(active8, (e) => Math.max(0, (CARDS[e.kind].train ?? 0) - (p.usage?.[e.id] ?? 0))) / 5,
    reachable.length / Math.max(1, houses.length),
    sum2(reachable, (h) => 1 / (1 + distance(g, p, h.cells))) / Math.max(1, houses.length),
    ...PRODUCTS.map((k2) => (p.inventory[k2] ?? 0) / 12),
    ...PRODUCTS.map((k2) => sum2(notBusy, (e) => CARDS[e.kind].product === k2 ? CARDS[e.kind].produce ?? 0 : e.kind === "kitchen_trainee" && ["burger", "pizza"].includes(k2) ? 0.5 : CARDS[e.kind].drinks ?? 0) / 12),
    ...fcmKinds.map((kind) => employees.filter((e) => e.kind === kind).length / 3),
    ...milestoneKeys.map((k2) => has8(p, k2))
  ];
}
function encodeFCM(g, id) {
  const own3 = g.players.find((p) => p.id === id);
  if (!own3) throw new Error("Unknown FCM player");
  const rivals = g.players.filter((p) => p.id !== id).map((p) => fcmPlayer(g, p)), self = fcmPlayer(g, own3);
  const enemy = self.map((_, i) => rivals.length ? sum2(rivals, (row) => row[i]) / rivals.length : 0);
  const others = g.players.filter((p) => p.id !== id), ctx = marketContext(g, id), max = (get) => Math.max(0, ...others.map(get));
  return [
    g.players.length / 5,
    g.round / 20,
    g.bank / 400,
    g.breaks / 2,
    g.ceoSlots / 4,
    g.workStep / 5,
    ...oneHot(g.phase, fcmPhases),
    ...PRODUCTS.map((k2) => sum2(g.board.houses, (h) => h.demand.filter((x) => x === k2).length) / 20),
    ...self,
    ...self.map((v, i) => v - enemy[i]),
    g.order.indexOf(id) / Math.max(1, g.players.length - 1),
    ctx.blockedValue / 100,
    ctx.menuGap / 10,
    ...PRODUCTS.map((k2) => ctx.deficits[k2] / 12),
    (own3.cash - max((p) => p.cash)) / 150,
    ((own3.lastIncome ?? 0) - max((p) => p.lastIncome ?? 0)) / 100,
    max((p) => p.restaurants.filter((r) => r.open).length) / 3,
    max((p) => sum2(p.employees, (e) => CARDS[e.kind].slots ?? 0)) / 12,
    max((p) => sum2(p.employees, (e) => CARDS[e.kind].train ?? 0)) / 5,
    Math.min(price(own3), ...others.map(price)) / 15,
    ...PRODUCTS.map((k2) => max((p) => p.inventory[k2] ?? 0) / 12)
  ].map(clamp);
}
function frontier(g, p) {
  const { cities, edges } = mapData(g.map), allowed = new Set(cities.filter((c3) => g.regions.includes(c3.region)).map((c3) => c3.id)), owned = new Set(p.cities), prices = /* @__PURE__ */ new Map();
  for (const [a, b, cost] of edges) {
    const next2 = owned.has(a) ? b : owned.has(b) ? a : null;
    if (next2 && !owned.has(next2) && allowed.has(next2)) prices.set(next2, Math.min(cost, prices.get(next2) ?? Infinity));
  }
  const costs = [...prices.values()].sort((a, b) => a - b);
  return [costs.length / 20, (costs[0] ?? 20) / 30, sum2(costs.slice(0, 4), (x) => x) / (Math.max(1, Math.min(4, costs.length)) * 30)];
}
function gridPlayer(g, p) {
  const plants = p.plants.map((id) => PLANTS[id]), power = sum2(plants, (c3) => c3.power), best = powerPlans(p)[0];
  return [
    p.cash / 150,
    p.cities.length / CONFIG[g.players.length].end,
    power / 22,
    (best?.powered ?? 0) / 22,
    p.powered / 22,
    p.plants.length / 4,
    ...RESOURCES.map((r) => p.fuel[r] / 12),
    ...["coal", "oil", "hybrid", "garbage", "uranium", "green"].map((type2) => plants.filter((c3) => c3.type === type2).length / 4),
    sum2(plants, (c3) => c3.fuel) / 12,
    ...frontier(g, p)
  ];
}
function encodeGrid(g, id) {
  const own3 = g.players.find((p) => p.id === id);
  if (!own3) throw new Error("Unknown Grid player");
  const self = gridPlayer(g, own3), rivals = g.players.filter((p) => p.id !== id).map((p) => gridPlayer(g, p)), enemy = self.map((_, i) => sum2(rivals, (row) => row[i]) / Math.max(1, rivals.length));
  const maxEnemy = self.map((_, i) => Math.max(0, ...rivals.map((row) => row[i]))), others = g.players.filter((p) => p.id !== id);
  const market = Array.from({ length: 8 }, (_, i) => {
    const c3 = PLANTS[g.market[i]];
    return c3 ? [g.market[i] / 50, c3.power / 10, c3.fuel / 4, ...oneHot(c3.type, ["coal", "oil", "hybrid", "garbage", "uranium", "green"])] : Array(9).fill(0);
  }).flat();
  const consuming = (p, r) => sum2(p.plants, (n) => PLANTS[n].type === r ? PLANTS[n].fuel : PLANTS[n].type === "hybrid" && ["coal", "oil"].includes(r) ? PLANTS[n].fuel * 0.5 : 0);
  return [
    g.players.length / 6,
    g.round / 20,
    g.step / 3,
    ...oneHot(g.phase, ["auction", "resources", "building", "bureaucracy", "finished"]),
    ...RESOURCES.flatMap((r) => [g.resources[r] / 24, Math.min(20, resourcePrice(g, r)) / 16]),
    ...mapRefill(g.map)[g.players.length][g.step - 1].map((n) => n / 12),
    ...self,
    ...self.map((v, i) => v - enemy[i]),
    ...self.map((v, i) => v - maxEnemy[i]),
    ...market,
    g.order.indexOf(id) / Math.max(1, g.players.length - 1),
    Number(g.turns?.includes(id)),
    Number(g.auction?.high === id),
    (g.auction?.bid ?? 0) / 150,
    (g.auction?.plant ?? 0) / 50,
    ...RESOURCES.map((r) => sum2(others, (p) => consuming(p, r)) / 12),
    ...RESOURCES.map((r) => consuming(own3, r) / 8)
  ].map(clamp);
}
var encodeValue = (kind, g, id) => kind === "fcm" ? encodeFCM(g, id) : kind === "power-grid" ? encodeGrid(g, id) : (() => {
  throw new Error("Unknown training game");
})();

// engine/learning/network.mjs
function validValueNetwork(net, input = net?.input) {
  return net?.schema === 1 && net.input === input && Number.isInteger(input) && input > 0 && input <= 512 && Number.isInteger(net.hidden) && net.hidden > 0 && net.hidden <= 128 && Array.isArray(net.w1) && Array.isArray(net.b1) && Array.isArray(net.w2) && net.w1.length === input * net.hidden && net.b1.length === net.hidden && net.w2.length === net.hidden && [...net.w1, ...net.b1, ...net.w2, net.b2].every(Number.isFinite);
}
function forward(net, x) {
  if (x.length !== net.input || !x.every(Number.isFinite)) throw new Error("Value-network feature mismatch");
  const h = new Array(net.hidden);
  let sum5 = net.b2;
  for (let j = 0; j < net.hidden; j++) {
    let z = net.b1[j];
    const offset = j * net.input;
    for (let i = 0; i < net.input; i++) z += net.w1[offset + i] * x[i];
    h[j] = Math.tanh(z);
    sum5 += net.w2[j] * h[j];
  }
  return { h, value: Math.tanh(sum5) };
}
function predictValue(net, x) {
  return forward(net, x).value;
}

// engine/learning/gates.mjs
var RELEASE_GATE_SCHEMA = 4;
function checkpointGate(kind, evaluation) {
  const e = evaluation, latency = kind === "fcm" ? 8e3 : 3e3;
  const reasons = [];
  if (e?.schema !== RELEASE_GATE_SCHEMA) reasons.push("evaluation-schema");
  if ((e?.seedFamilies ?? 0) < 30) reasons.push("independent-families");
  if (!e?.frozenBeforeTest || !e?.baselineQualified) reasons.push("frozen-baseline");
  if (!e?.complete || e?.invalid !== 0 || e?.attempts !== e?.completed) reasons.push("complete-legal-games");
  if (!(e?.pairedFamily95Interval?.[0] > 0) || !(e?.candidateCredits > e?.controlCredits)) reasons.push("positive-held-out-improvement");
  const counts = kind === "fcm" ? [2, 3, 4, 5] : [2, 3, 4, 5, 6];
  if (!counts.every((n) => e?.perCount?.[n]?.pairs >= 8 && e.perCount[n].candidateCredits >= e.perCount[n].controlCredits)) reasons.push("player-count-nonregression");
  if (!Number.isFinite(e?.maxActionMs) || e.maxActionMs > latency) reasons.push("online-latency");
  if (kind === "fcm" && e?.execution !== "server-work-turn") reasons.push("production-execution");
  if (kind === "power-grid" && !["germany", "china", "north-america"].every((map) => (e?.perMap?.[map]?.pairs ?? 0) >= 8)) reasons.push("map-coverage");
  return { passed: reasons.length === 0, reasons };
}

// engine/learning/value.mjs
var validated = /* @__PURE__ */ new WeakMap();
function valueModel(kind, requested = true) {
  const model = requested === true ? VALUE_MODELS[kind] : requested;
  if (!model || model.kind !== kind || model.featureSchema !== FEATURE_SCHEMA || requested === true && (!model.approved || !checkpointGate(kind, model.evaluation).passed)) return null;
  if (!model.network || typeof model.network !== "object") return null;
  if (!validated.has(model.network)) validated.set(model.network, validValueNetwork(model.network));
  return validated.get(model.network) ? model : null;
}
function learnedValue(kind, g, id, requested = true) {
  const model = valueModel(kind, requested);
  if (!model) return 0;
  const features = encodeValue(kind, g, id);
  if (features.length !== model.network.input) return 0;
  return predictValue(model.network, features);
}

// engine/ai-development.mjs
var distances2 = { guru: 0 };
var changed = true;
while (changed) {
  changed = false;
  for (const [kind, next2] of Object.entries(promotions)) {
    const known = next2.filter((k2) => distances2[k2] !== void 0);
    if (!known.length) continue;
    const d = 1 + Math.min(...known.map((k2) => distances2[k2]));
    if (distances2[kind] === void 0 || d < distances2[kind]) {
      distances2[kind] = d;
      changed = true;
    }
  }
}
var has9 = (p, k2) => p.milestones?.[k2] !== void 0;
function trainingTrajectoryValue(g, p) {
  if (p.employees.some((e) => e.kind === "guru" && e.status !== "busy")) return 100;
  if (!(g.stock.guru > 0)) return 0;
  const teachers = p.employees.filter((e) => e.status !== "busy" && CARDS[e.kind].train);
  let best = 0;
  for (const e of p.employees) {
    const steps = distances2[e.kind];
    if (!steps || e.status === "busy") continue;
    const previous = p.trained?.[e.id] ?? [], eligible = has9(p, "salary20") ? teachers : teachers.filter((t3) => !previous.length || previous.every((id) => id === t3.id));
    const capacity5 = has9(p, "salary20") ? eligible.reduce((n, t3) => n + CARDS[t3.kind].train, 0) : Math.max(0, ...eligible.map((t3) => CARDS[t3.kind].train));
    if (!capacity5) continue;
    const turns = Math.ceil(steps / capacity5);
    best = Math.max(best, 48 / (1 + turns) + 12 * (3 - steps));
  }
  return best * (g.breaks > 0 && g.bank <= 30 ? 0.25 : 1);
}
function developmentActionBonus(g, p, a) {
  let next2 = p;
  if (a.type === "recruit") next2 = { ...p, employees: [...p.employees, { id: "development-projection", kind: a.kind, status: "beach" }] };
  else if (a.type === "train") next2 = { ...p, employees: p.employees.map((e) => e.id === a.employee ? { ...e, kind: a.path.at(-1) } : e) };
  else if (a.type === "restructure") {
    const active8 = new Set(a.org.map((row) => row.id)), teachers = p.employees.some((e) => active8.has(e.id) && CARDS[e.kind].train);
    const target = p.employees.some((e) => !active8.has(e.id) && e.status !== "busy" && distances2[e.kind] > 0);
    return teachers && target && g.stock.guru > 0 ? 20 : 0;
  } else return 0;
  let score4 = 2 * (trainingTrajectoryValue(g, next2) - trainingTrajectoryValue(g, p));
  if (g.players.some((o) => o.id !== p.id && o.employees.some((e) => e.kind === "guru")) && !p.employees.some((e) => e.kind === "guru") && a.type === "recruit") {
    const food = p.employees.some((e) => CARDS[e.kind].produce), marketing3 = p.employees.some((e) => CARDS[e.kind].marketing) || g.campaigns.some((c3) => c3.owner === p.id);
    if (a.kind === "kitchen_trainee" && !food && (marketing3 || g.board.houses.some((h) => h.demand.length))) score4 += 35;
    if (a.kind === "marketing_trainee" && !marketing3 && food && !g.board.houses.some((h) => h.demand.length)) score4 += 30;
  }
  return score4;
}

// engine/ai-training-plans.mjs
var player2 = (g, id) => g.players.find((p) => p.id === id);
var signature = (g, id) => {
  const p = player2(g, id);
  return JSON.stringify([g.stock, p.employees, p.usage, p.trained, p.hiredRound, p.milestones]);
};
function legalBranches(row, id, actions) {
  const out = [];
  for (const a of actions) try {
    const p = player2(row.state, id), branch = a.type === "recruit" ? ["recruit", a.kind] : a.type === "train" ? ["train", p.employees.find((e) => e.id === a.employee).kind, a.path, a.trainers.map((t3) => p.employees.find((e) => e.id === t3).kind)] : null;
    out.push({ state: applyAction(row.state, id, a), actions: [...row.actions, a], branches: branch ? [...row.branches ?? [], branch] : row.branches ?? [] });
  } catch {
  }
  return out;
}
function distinct(rows2, id) {
  return [...new Map(rows2.map((row) => [signature(row.state, id), row])).values()];
}
function diversePrefix(rows2, width) {
  const groups = /* @__PURE__ */ new Map();
  for (const row of rows2) {
    const last = row.branches.at(-1), source = JSON.stringify(last?.slice(0, 2) ?? []), route2 = JSON.stringify(row.branches);
    if (!groups.has(source)) groups.set(source, /* @__PURE__ */ new Map());
    const routes2 = groups.get(source);
    if (!routes2.has(route2)) routes2.set(route2, []);
    routes2.get(route2).push(row);
  }
  const lanes = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([, routes2]) => {
    const families = [...routes2].sort(([a, ra], [b, rb]) => ra[0].branches.length - rb[0].branches.length || a.localeCompare(b)).map(([, r]) => r), lane = [];
    while (families.some((r) => r.length)) for (const family of families) if (family.length) lane.push(family.shift());
    return lane;
  }), out = [];
  while (out.length < width && lanes.some((l) => l.length)) for (const lane of lanes) {
    if (lane.length) out.push(lane.shift());
    if (out.length === width) break;
  }
  return out;
}
function trainingContinuations(g, id, { org = null, maxHires = 2, maxPromotions = 2, width = 24 } = {}) {
  if (!Number.isSafeInteger(width) || width < 1 || width > 128 || ![maxHires, maxPromotions].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 4)) throw Error("Invalid bounded training-plan budget");
  const own3 = player2(g, id);
  if (!own3) throw Error("Unknown training-plan actor");
  let start = economicView(g, id), truncated = false;
  if (org !== null) {
    if (g.phase !== "restructure" || !validateOrg(g, own3, org).valid) throw Error("Invalid projected organization");
    const arranged = companyWithOrg(g, player2(start, id), org);
    arranged.hiredRound = 0;
    start.players = start.players.map((p) => p.id === id ? arranged : p);
    start.phase = "work";
    start.workStep = 0;
    start.workPlayer = start.order.indexOf(id);
  } else if (g.phase !== "work" || g.order[g.workPlayer] !== id || g.workStep > 1) throw Error("Training plan needs own recruit/train phase");
  const trim = (rows2) => {
    const unique3 = distinct(rows2, id);
    if (unique3.length > width) truncated = true;
    return diversePrefix(unique3, width);
  };
  let frontier3 = [{ state: start, actions: [] }], recruited = [...frontier3];
  if (start.workStep === 0) for (let depth = 0; depth < maxHires; depth++) {
    frontier3 = trim(frontier3.flatMap((row) => legalBranches(row, id, candidateActions(row.state, id).filter((a) => a.type === "recruit" && promotions[a.kind].length))));
    recruited.push(...frontier3);
    if (!frontier3.length) break;
  }
  frontier3 = distinct(recruited.flatMap((row) => row.state.workStep === 1 ? [row] : legalBranches(row, id, [{ type: "next" }])), id);
  const stops = [];
  for (let depth = 0; depth <= maxPromotions; depth++) {
    for (const row of frontier3) stops.push(...legalBranches(row, id, [{ type: "next" }]));
    if (depth === maxPromotions) break;
    frontier3 = trim(frontier3.flatMap((row) => legalBranches(row, id, tacticalCandidates(row.state, id, { wide: false, revenue: false }).filter((a) => a.type === "train"))));
    if (!frontier3.length) break;
  }
  const plans = distinct(stops, id).map(({ branches, ...row }) => {
    const p = player2(row.state, id);
    return { ...row, payrollBeforeDinner: wages(row.state, p), recruits: row.actions.filter((a) => a.type === "recruit").length, promotions: row.actions.filter((a) => a.type === "train").reduce((n, a) => n + a.path.length, 0) };
  });
  return { plans, truncated, budget: { width, maxHires, maxPromotions }, heuristic: true, optimalityCertified: false, orderAssumption: "retain-public-order", settlementEvaluated: false };
}

// engine/ai-joint-economy.mjs
var cache = /* @__PURE__ */ new WeakMap();
var own = (g, id) => g.players.find((p) => p.id === id);
var replace2 = (g, p) => ({ ...g, players: g.players.map((o) => o.id === p.id ? p : o) });
var conversionCache = /* @__PURE__ */ new Map();
function planPotential(row, id, { conversion = false } = {}) {
  const p = own(row.state, id), demand = Object.fromEntries(PRODUCTS.map((k2) => [k2, row.state.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0)]));
  return (conversion ? 0 : trainingTrajectoryValue(row.state, p) * 0.2) + p.employees.reduce((n, e) => {
    const c3 = CARDS[e.kind];
    return n + (c3.product ? Math.min(c3.produce, demand[c3.product]) * 2 : 0) + (c3.slots ? Math.min(c3.slots, p.employees.length) * 0.25 : 0);
  }, 0) - row.payrollBeforeDinner * 2;
}
function firstTrainingRaceRisk(g, id) {
  if (g.closed.train || own(g, id).milestones.train !== void 0 || !["restructure", "order", "work"].includes(g.phase)) return false;
  const publicState = economicView(g, id);
  for (const p of publicState.players.filter((p2) => p2.id !== id)) {
    const index = g.order.indexOf(p.id);
    if (g.phase === "work" && index < g.workPlayer) continue;
    if (!p.employees.some((e) => e.status === "work" && CARDS[e.kind].train > (p.usage[e.id] ?? 0))) continue;
    const state = { ...publicState, phase: "work", workStep: 0, workPlayer: index };
    if (trainingContinuations(state, p.id, { width: 4, maxHires: 1, maxPromotions: 1 }).plans.some((row) => row.actions.some((a) => a.type === "train"))) return true;
  }
  return false;
}
function futureConversionPlan(g, id, { competitive = true, futureWidth = 4, source = null } = {}) {
  const trainingRaceRisk = source ? firstTrainingRaceRisk(source, id) : false;
  if (trainingRaceRisk) g = { ...g, closed: { ...g.closed, train: true } };
  const key3 = JSON.stringify([id, competitive, futureWidth, trainingRaceRisk, economicView(g, id)]);
  if (conversionCache.has(key3)) return conversionCache.get(key3);
  const p = own(g, id), worlds = publicOpponentWorlds(g, id), options = economicOrganizations(g, p, organizationCandidates(g, p));
  const ranked = options.map((a) => {
    const company = companyWithOrg(g, p, a.org), income3 = worlds.reduce((n, w) => n + forecast(replace2(w.state, company))[id] * w.weight, 0);
    return { a, income: income3, teacher: company.employees.some((e) => e.status === "work" && CARDS[e.kind].train), marketer: company.employees.some((e) => e.status === "work" && CARDS[e.kind].marketing) };
  }).sort((a, b) => b.income - a.income || a.a.org.length - b.a.org.length);
  const orgs = [], seen = /* @__PURE__ */ new Set(), addOrg = (row) => {
    if (!row) return;
    const key4 = row.a.org.map((x) => x.id).sort().join(",");
    if (!seen.has(key4)) {
      orgs.push(row);
      seen.add(key4);
    }
  };
  addOrg(ranked[0]);
  addOrg(ranked.find((r) => r.teacher));
  addOrg(ranked.find((r) => r.marketer));
  const rows2 = [];
  for (const row of orgs) {
    const enumeration = trainingContinuations(g, id, { org: row.a.org, width: 6, maxHires: 1, maxPromotions: 1 });
    for (const plan of enumeration.plans) rows2.push({ ...plan, org: row.a.org, income: row.income, marketer: row.marketer, potential: planPotential(plan, id, { conversion: true }) });
  }
  const selected = [], keys = /* @__PURE__ */ new Set(), add = (row) => {
    if (!row || selected.length >= 3) return;
    const key4 = JSON.stringify([row.org, row.actions]);
    if (!keys.has(key4)) {
      selected.push(row);
      keys.add(key4);
    }
  };
  const stops = rows2.filter((r) => !r.actions.some((a) => a.type === "train" || a.type === "recruit")).sort((a, b) => b.income - a.income);
  add(stops[0]);
  add(stops.find((r) => r.marketer));
  const rankedPlans = [...rows2].sort((a, b) => b.potential - a.potential || a.actions.length - b.actions.length);
  add(rankedPlans.find((r) => r.actions.some((a) => a.type === "train")));
  for (const row of rankedPlans) add(row);
  let best = null;
  for (const row of selected) {
    const cycle = { score: 0, current: 0, upcoming: 0, shortfall: 0, payroll: 0 }, advertising = [];
    for (const world of worlds) {
      const state = { ...row.state, players: row.state.players.map((p2) => p2.id === id ? p2 : world.state.players.find((o) => o.id === p2.id)) }, value2 = economicCycle(state, id, { competitive, futureWidth: Math.min(4, futureWidth), horizonAware: true });
      for (const field of Object.keys(cycle)) cycle[field] += value2[field] * world.weight;
      advertising.push(...value2.choices.map((c3) => ({ ...c3, weight: c3.weight * world.weight })));
    }
    if (!best || cycle.score > best.score) best = { ...cycle, actions: [{ type: "restructure", org: row.org }, ...row.actions], advertising };
  }
  const result = { ...best ?? { score: 0, current: 0, upcoming: 0, shortfall: 0, actions: [] }, trainingRaceRisk, enumerated: rows2.length, evaluated: selected.length, truncated: true, heuristic: true, optimalityCertified: false, settlementLabels: false };
  if (conversionCache.size >= 64) conversionCache.clear();
  conversionCache.set(key3, result);
  return result;
}
function jointEconomicPlan(g, id, { org = null, first = null, conversion = false, continuation = true } = {}) {
  let memo = cache.get(g);
  if (!memo) {
    memo = /* @__PURE__ */ new Map();
    cache.set(g, memo);
  }
  const key3 = id + ":" + JSON.stringify([org, first, conversion, continuation]);
  if (memo.has(key3)) return memo.get(key3);
  let state = economicView(g, id), scene = g;
  if (org) {
    scene = replace2(g, companyWithOrg(g, own(state, id), org));
  } else if (first) {
    try {
      state = applyAction(state, id, first);
    } catch {
      return { score: -1e4, legal: false, heuristic: true };
    }
  }
  let enumeration;
  if (org) enumeration = trainingContinuations(g, id, { org, width: 8, maxHires: 2, maxPromotions: 2 });
  else if (state.phase === "work" && state.order[state.workPlayer] === id && state.workStep <= 1) enumeration = trainingContinuations(state, id, { width: 8, maxHires: 2, maxPromotions: 2 });
  else enumeration = { plans: [{ state, actions: [], payrollBeforeDinner: 0 }], truncated: false };
  const ranked = enumeration.plans.map((row) => ({ ...row, potential: planPotential(row, id, { conversion }) })).sort((a, b) => b.potential - a.potential), selected = [];
  const stop = enumeration.plans.find((row) => !row.actions.some((a) => a.type === "recruit" || a.type === "train"));
  if (stop) selected.push(stop);
  const roleSignature = (row) => {
    const trained = row.actions.filter((a) => a.type === "train").map((a) => a.path.at(-1)).sort();
    return trained.length ? "train:" + trained.join(",") : "hire:" + row.actions.filter((a) => a.type === "recruit").map((a) => a.kind).sort().join(",");
  };
  const destinations = new Set(selected.map(roleSignature));
  for (const row of ranked) {
    const signature4 = roleSignature(row);
    if (destinations.has(signature4)) continue;
    destinations.add(signature4);
    selected.push(row);
    if (selected.length >= 3) break;
  }
  const worlds = org ? publicOpponentWorlds(scene, id) : [{ state: scene, weight: 1 }];
  let best = null;
  for (const row of selected) {
    let score4 = 0, shortfall = 0, current = 0, upcoming = 0, later = 0;
    const continuations = [];
    for (const world of worlds) {
      const planState = org ? { ...row.state, players: row.state.players.map((p2) => p2.id === id ? p2 : world.state.players.find((o) => o.id === p2.id)) } : row.state;
      const cycle = economicCycle(planState, id, { competitive: true, futureWidth: 4, ...conversion ? { horizonAware: true, ...continuation ? { futurePlanner: futureConversionPlan } : {} } : {} }), p = own(planState, id);
      const career = !conversion && cycle.shortfall === 0 && !(g.breaks > 0 && g.bank <= 30) ? trainingTrajectoryValue(planState, p) * 0.15 : 0;
      score4 += (cycle.score + career) * world.weight;
      shortfall += cycle.shortfall * world.weight;
      current += cycle.current * world.weight;
      upcoming += cycle.upcoming * world.weight;
      if (conversion) {
        later += (cycle.later ?? 0) * world.weight;
        continuations.push(...(cycle.continuations ?? []).map((c3) => ({ ...c3, weight: c3.weight * world.weight })));
      }
    }
    if (!best || score4 > best.score) best = { score: score4, shortfall, current, upcoming, actions: row.actions, legal: true, ...conversion ? { later, continuations } : {} };
  }
  const result = { ...best ?? { score: -1e4, legal: false }, heuristic: true, optimalityCertified: false, enumerated: enumeration.plans.length, evaluated: selected.length, truncated: enumeration.truncated || selected.length < enumeration.plans.length, settlementLabels: false };
  memo.set(key3, result);
  return result;
}
function jointEconomicActionScore(g, p, a, { conversion = false, continuation = true } = {}) {
  if (a.type === "restructure") return jointEconomicPlan(g, p.id, { org: a.org, conversion, continuation }).score * 2;
  if (g.phase !== "work" || g.workStep > 1 || !["recruit", "train", "next"].includes(a.type)) return null;
  const before = jointEconomicPlan(g, p.id, { conversion, continuation }), after = jointEconomicPlan(g, p.id, { first: a, conversion, continuation });
  return after.legal ? (after.score - before.score) * 2 : -1e4;
}

// engine/ai-value.mjs
var finite = (x) => Number.isFinite(x) ? x : 20;
var cap = (x, a, b) => Math.max(a, Math.min(b, x));
function assetValue(g, p, kind) {
  const c3 = CARDS[kind], early = Math.max(0, 7 - g.round), supply = projectedCapacity(p, { all: true });
  if (c3.slots) {
    const staff = p.employees.filter((e) => !CARDS[e.kind].slots && e.status !== "busy").length;
    return Math.min(c3.slots, Math.max(1, staff - 2)) * 2.3;
  }
  if (c3.train) return (kind === "guru" ? 25 : kind === "coach" ? 17 : 11) + (has7(p, "train") ? 0 : 7) + early;
  if (c3.recruit) return Math.max(2, early * 2) + c3.recruit * 3;
  if (c3.produce) {
    const used = Math.min(c3.produce, Math.max(3, demandFor(g, c3.product ?? "burger")));
    return 5 + used * 2 + (c3.produce - used) * 0.7;
  }
  if (c3.marketing) return p.employees.filter((e) => CARDS[e.kind].marketing).length > 2 ? 3 : 9 + c3.marketing * 2;
  if (c3.drinks) return 4 + c3.drinks * 3 + (["beer", "soda", "lemonade"].some((k2) => demandFor(g, k2)) ? 8 : 0);
  if (c3.price < 0) return g.board.houses.some((h) => h.demand.length) ? 7 : 2;
  if (c3.price > 0) return 6;
  if (kind === "waitress") return has7(p, "waitress") ? 11 : 8;
  if (kind === "cfo") return Math.max(3, (p.lastIncome ?? 0) * 0.4);
  if (c3.restaurant) return 9;
  if (c3.develop) return 5;
  return 1;
}
function evaluate(g, id, style = "balanced", valueModel3 = null, { revenueLeaf = false, development: developmentPolicy = false, economy = false, conversion = false } = {}) {
  const p = g.players.find((p2) => p2.id === id), rivals = g.players.filter((p2) => p2.id !== id);
  if (g.phase === "finished") return (g.winner === id ? 1e4 : -1e4) + p.cash - Math.max(...rivals.map((o) => o.cash));
  const projected = revenueLeaf && g.phase === "work" ? forecast(g) : null;
  const roundHorizon = cap((Math.max(0, g.bank) + (g.breaks === 0 ? g.players.length * 180 : 0)) / (g.players.reduce((n, p2) => n + (p2.lastIncome ?? 10), 0) + 15), 0.2, 3);
  const value2 = (o) => {
    const count3 = {};
    let assets = 0;
    const managers = o.employees.filter((e) => CARDS[e.kind].slots).sort((a, b) => CARDS[b.kind].slots - CARDS[a.kind].slots).slice(0, g.ceoSlots);
    const usableSlots = g.ceoSlots + managers.reduce((n, e) => n + CARDS[e.kind].slots - 1, 0);
    const staff = o.employees.filter((e) => !CARDS[e.kind].slots && e.status !== "busy").sort((a, b) => assetValue(g, o, b.kind) - assetValue(g, o, a.kind));
    for (const [index, e] of staff.entries()) {
      const n = count3[e.kind] = (count3[e.kind] ?? 0) + 1;
      assets += assetValue(g, o, e.kind) * (index < usableSlots ? 1 : 0.12) / (n > 2 ? Math.sqrt(n) : 1);
    }
    assets += managers.reduce((n, e) => n + assetValue(g, o, e.kind), 0);
    let milestones = (has7(o, "train") ? 14 : 0) + (has7(o, "cash100") ? 22 : 0) + (has7(o, "freezer") ? 4 : 0) + ["burger_marketed", "pizza_marketed", "drink_marketed"].filter((k2) => has7(o, k2)).length * 10;
    let campaigns = 0;
    const supply = projectedCapacity(o, { all: true });
    for (const m of g.campaigns.filter((m2) => m2.owner === o.id)) if (supply[m.product]) campaigns += campaignHouses(g.board, m).reduce((n, h) => n + 3 / (1 + finite(distance(g, o, h.cells))), 0);
    const income3 = projected ? projected[o.id] : o.lastIncome ?? 0, liability = Math.max(0, wages(g, o) - income3 - o.cash * 0.15);
    const inventory = PRODUCTS.reduce((n, k2) => n + Math.min(o.inventory[k2], demandFor(g, k2)) * 1.2, 0);
    const development = o.id === id && ["training", "recruit_train", "balanced"].includes(style) ? o.employees.reduce((n, e) => n + (CARDS[e.kind].train ? 9 : CARDS[e.kind].slots ? 5 : 0), 0) * Math.max(0, 8 - g.round) / 8 : 0;
    if (economy) return o.cash + economicCycle(g, o.id, { advertise: false, ...conversion ? { horizonAware: true } : {} }).score + (conversion ? 0 : development + (developmentPolicy ? trainingTrajectoryValue(g, o) : 0)) + (assets * 0.12 + milestones * 0.4) * roundHorizon + inventory;
    return o.cash + (projected ? projected[o.id] : 0) + development + (developmentPolicy ? trainingTrajectoryValue(g, o) : 0) + marketAssetValue(g, o) * 0.45 + (assets * 0.55 + milestones + campaigns + Math.max(0, income3 - wages(g, o)) * 0.4 - wages(g, o)) * roundHorizon + inventory - liability * 2.5;
  };
  return value2(p) - Math.max(...rivals.map(value2)) * 0.9 + (valueModel3 ? learnedValue("fcm", g, id, valueModel3) * 24 : 0);
}
function placementScore(g, p, a) {
  const next2 = { ...p, restaurants: [...p.restaurants.filter((r) => r.id !== a.move), { ...a, open: true }] };
  let score4 = 0;
  for (const h of g.board.houses) {
    const d = distance(g, next2, h.cells), old = distance(g, p, h.cells), enemy = Math.min(...g.players.filter((o) => o.id !== p.id).map((o) => distance(g, o, h.cells)));
    if (!Number.isFinite(d)) continue;
    score4 += 6 / (1 + d) + (h.demand.length ? 3 : 1) * cap(finite(enemy) - d, -3, 3);
    if (a.type === "expand") score4 += cap(finite(old) - d, 0, 5) * 2;
  }
  return score4;
}
function actionScore(g, p, a, style = "balanced", { economy = false, jointTraining = false, conversion = false, continuation = true } = {}) {
  if (economy && jointTraining) {
    const score4 = jointEconomicActionScore(g, p, a, { conversion, continuation });
    if (score4 !== null) return score4 + (a.type === "restructure" || conversion ? 0 : actionScore(g, p, a, style) * 0.1);
  }
  if (economy) {
    if (a.type === "restructure") return economicOrganizationScore(g, p, a.org);
    return actionScore(g, p, a, style) * (a.type === "campaign" ? 0.2 : 1) + economicActionBonus(g, p, a);
  }
  const count3 = (k2) => owns(p, k2), supply = projectedCapacity(p, { all: true });
  if (a.type === "placeRestaurant" || a.type === "expand") return placementScore(g, p, a);
  if (a.type === "reserve") return 0;
  if (a.type === "restructure") {
    const copy = { ...p, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : a.org.some((x) => x.id === e.id) ? "work" : "beach" })) };
    const projected = { ...g, players: g.players.map((o) => o.id === p.id ? copy : o) }, income3 = forecast(projected), own3 = income3[p.id], enemy = Math.max(0, ...g.players.filter((o) => o.id !== p.id).map((o) => income3[o.id]));
    const staff = working2(copy).reduce((n, e) => n + staffPriority(g, p, e, style) * 0.17, 0);
    const trainable = copy.employees.some((e) => e.status === "beach" && ["management_trainee", "junior_vp", "vice_president", "kitchen_trainee", "burger_cook", "pizza_cook"].includes(e.kind));
    return own3 - enemy * 0.5 + staff + (trainable && working2(copy).some((e) => CARDS[e.kind].train) ? 22 : 0) - (price(copy) < 0 ? 80 : 0);
  }
  if (a.type === "order") return 8 - a.position * 2;
  if (a.type === "recruit") {
    let v = assetValue(g, p, a.kind) - count3(a.kind) * 4;
    if (a.kind === "recruiting_girl" && !has7(p, "hire3") && count3("recruiting_girl") < 2 && g.round <= 4) v += count3("recruiting_girl") === 0 ? 90 : count3("waitress") ? 95 : 65;
    if (a.kind === "waitress") v += count3("waitress") === 0 ? 75 : Math.max(3, 25 - count3("waitress") * 3);
    if (a.kind === "trainer" && !p.employees.some((e) => CARDS[e.kind].train)) v += p.employees.length >= 3 ? 86 : 45;
    if (a.kind === "kitchen_trainee" && supply.burger + supply.pizza === 0) v += p.employees.some((e) => CARDS[e.kind].marketing) ? 100 : g.round >= 3 ? 77 : 25;
    if (a.kind === "marketing_trainee" && !p.employees.some((e) => CARDS[e.kind].marketing) && !g.campaigns.some((m) => m.owner === p.id)) v += g.round >= 3 ? 92 : 20;
    if (a.kind === "management_trainee" && !p.employees.some((e) => CARDS[e.kind].slots) && p.employees.length >= 4 && !(!has7(p, "hire3") && count3("recruiting_girl") >= 2)) v += 80;
    if (a.kind === "errand_boy" && p.employees.filter((e) => CARDS[e.kind].drinks).length < 2) v += ["beer", "soda", "lemonade"].some((k2) => demandFor(g, k2) > supply[k2]) ? 85 : count3("errand_boy") ? 0 : 12;
    if (a.kind === "pricing_manager" && !count3(a.kind) && g.board.houses.some((h) => h.demand.length) && g.players.some((o) => o.id !== p.id && price(o) <= price(p))) v += 60;
    return v;
  }
  if (a.type === "train") {
    const from = p.employees.find((e) => e.id === a.employee).kind, to = a.path.at(-1), c3 = CARDS[to];
    let v = (assetValue(g, p, to) - assetValue(g, p, from)) * 2 + (has7(p, "train") ? 0 : 35) + a.path.length * 3;
    if (c3.product) {
      if (!p.employees.some((e) => CARDS[e.kind].product === c3.product)) v += 20;
      v += foodInvestmentScore(g, p, c3.product);
    }
    if (c3.slots && p.employees.length > g.ceoSlots + 2) v += c3.slots * 4;
    if (to === "guru" && g.round < 7) v += 25;
    if (to === "coach" && !count3("guru")) v += 8;
    if (c3.price < 0 && g.players.some((o) => o.id !== p.id && price(o) < price(p))) v += 16;
    if (c3.drinks && ["beer", "soda", "lemonade"].some((k2) => demandFor(g, k2) > supply[k2])) v += 25;
    const nextPayroll = wages(g, p) + (CARDS[from].salary ? 0 : 5);
    if (p.cash + (p.lastIncome ?? 0) < nextPayroll && !has7(p, "train") && g.closed.train) v -= 65;
    if (count3(to) && !c3.slots && !c3.produce) v -= 20;
    return v;
  }
  if (a.type === "produce") {
    let next2;
    try {
      next2 = applyAction(g, p.id, a);
    } catch {
      return -1e4;
    }
    const before = forecast(g, { produce: false }), after = forecast(next2, { produce: false }), other = g.players.filter((o) => o.id !== p.id);
    let score4 = 8 + 3 * (after[p.id] - before[p.id]) + other.reduce((n, o) => n + before[o.id] - after[o.id], 0);
    const own3 = next2.players.find((o) => o.id === p.id);
    if (has7(p, "freezer") && p.milestones.freezer < g.round) for (const k2 of PRODUCTS) score4 += Math.min(2, Math.max(0, own3.inventory[k2] - p.inventory[k2])) * g.campaigns.filter((m) => m.product === k2).length;
    return score4;
  }
  if (a.type === "campaign") {
    const medium = g.marketingSupply.find((m2) => m2.id === a.tileId), m = campaignShape(medium, a), houses = campaignHouses(g.board, m);
    const milestone = ["burger", "pizza"].includes(a.product) ? `${a.product}_marketed` : "drink_marketed";
    let score4 = has7(p, milestone) ? 8 : g.closed[milestone] ? 0 : 12;
    const stock = supply[a.product];
    if (!stock) return -40;
    for (const h of houses) {
      const d = distance(g, p, h.cells), other = campaignRivalCost(g, p, h, a.product);
      if (!Number.isFinite(d)) continue;
      const missing = h.demand.filter((k2) => supply[k2] === 0).length;
      score4 += Math.min(3, stock) * 3 / (1 + d) + (price(p) + d <= other ? 8 : -12) - missing * 8 - (h.demand.length >= (h.garden ? 5 : 3) ? 8 : 0);
    }
    if (medium.kind === "billboard" && !has7(p, "billboard")) score4 += 8;
    if (houses.length > stock * 2) score4 -= houses.length - stock * 2;
    return score4;
  }
  if (a.type === "develop") {
    const h = a.houseId ? g.board.houses.find((h2) => h2.id === a.houseId) : { cells: rect(a.x, a.y, a.rotate ? 3 : 2, a.rotate ? 2 : 3), demand: [] };
    const d = distance(g, p, h.cells), enemy = Math.min(...g.players.filter((o) => o.id !== p.id).map((o) => distance(g, o, h.cells)));
    return Number.isFinite(d) ? 12 + (finite(enemy) - d) * 5 + h.demand.length * 2 : -30;
  }
  if (a.type === "pay") {
    const remaining = { ...p, employees: p.employees.filter((e) => !a.fire.includes(e.id)) }, saving = wages(g, p) - wages(g, remaining);
    if (cashFlowTrouble(g, p)) {
      const lostIncome = Math.max(0, payrollIncome(g, p) - payrollIncome(g, remaining));
      const assets = a.fire.reduce((n, id) => n + assetValue(g, p, p.employees.find((e) => e.id === id).kind) * 0.25, 0);
      return (saving - lostIncome) * 3 - assets;
    }
    const lost = a.fire.reduce((n, id) => {
      const e = p.employees.find((e2) => e2.id === id);
      return n + (lateIdleCook(g, e) ? 0 : assetValue(g, p, e.kind) * (g.breaks > 0 && g.bank <= 10 ? 1 : 1.8));
    }, 0);
    return saving - lost;
  }
  if (a.type === "next") return 0;
  return 1;
}

// engine/learning/policy-profiles.mjs
var FCM_POLICY_PROFILE = null;
var GRID_POLICY_PROFILE = null;

// engine/ai-strategy.mjs
var STRATEGIES = ["rush", "training", "recruit_train", "recruit_price", "balanced"];
var STRATEGY_NAMES = { rush: "\u5FEB\u901F\u8425\u4E1A", training: "\u57F9\u8BAD\u53D1\u5C55", recruit_train: "\u62DB\u8058\u4E0E\u57F9\u8BAD", recruit_price: "\u62DB\u8058\u4E0E\u964D\u4EF7", balanced: "\u62DB\u8058\u3001\u57F9\u8BAD\u4E0E\u964D\u4EF7", counter_menu: "\u5E94\u5BF9\u9700\u6C42 \xB7 \u8865\u9F50\u83DC\u5355", counter_price: "\u5E94\u5BF9\u7ADE\u4E89 \xB7 \u8C03\u6574\u5B9A\u4EF7" };
var hash = (s) => {
  let h = 2166136261;
  for (const c3 of s) h = Math.imul(h ^ c3.charCodeAt(0), 16777619);
  return h >>> 0;
};
function strategyFor(g, id, { opening } = {}) {
  const p = g.players.find((p2) => p2.id === id), kinds2 = p.employees.map((e) => e.kind), bots = g.players.filter((p2) => ["expert", "master", "professional"].includes(p2.ai));
  const chosen = opening ?? (p.ai === "professional" ? FCM_POLICY_PROFILE?.opening : void 0);
  let base = chosen ?? STRATEGIES[hash(`${g.seed}:${id}`) % STRATEGIES.length];
  if (!chosen && bots.length >= 2 && bots.some((p2) => p2.id === id)) {
    const trainingSeat = hash(`${g.seed}:training-seat`) % bots.length, index = (bots.findIndex((p2) => p2.id === id) - trainingSeat + bots.length) % bots.length;
    const others = ["rush", "recruit_train", "recruit_price", "balanced"], offset = hash(`${g.seed}:opening-mix`) % others.length;
    base = index === 0 ? "training" : others[(offset + index - 1) % others.length];
  }
  const market = marketContext(g, id);
  if (g.round >= 3 && market.menuGap > 0) return "counter_menu";
  if (g.round >= 3 && market.blockedValue > 5) return "counter_price";
  if (g.round > 5 && g.bank < 70 && g.board.houses.some((h) => h.demand.length)) return "rush";
  if (kinds2.includes("guru")) return base === "balanced" ? "balanced" : "training";
  return base;
}
function strategyBias(g, p, a, style) {
  const early = Math.max(0, 1 - (g.round - 1) / 9), owns3 = (k2) => p.employees.some((e) => e.kind === k2), train = ["training", "recruit_train", "balanced"].includes(style), price4 = ["recruit_price", "balanced"].includes(style);
  if (a.type === "reserve") {
    const desired = { rush: 100, training: 300, recruit_train: 300, recruit_price: 200, balanced: 300 }[style] ?? 200;
    const houses = g.board.houses.length, spacing = p.restaurants.length ? g.players.filter((o) => o.id !== p.id).flatMap((o) => o.restaurants).reduce((n, r) => n + Math.abs(r.x - p.restaurants[0].x) + Math.abs(r.y - p.restaurants[0].y), 0) : 0;
    return 25 - Math.abs(a.value - desired) / 4 + (a.value / 100 - 1) * (houses < 4 ? 3 : 0) + (spacing < 8 && style === "rush" && a.value === 100 ? 6 : 0);
  }
  if (a.type === "recruit") {
    if (style === "counter_price" && a.kind === "pricing_manager" && marketContext(g, p.id).blockedValue > 5) return 60;
    if (["counter_menu", "counter_price"].includes(style) && ["recruiting_girl", "waitress", "management_trainee", "trainer"].includes(a.kind)) return -25;
    if (a.kind === "trainer" && ["recruit_train", "balanced"].includes(style) && owns3("recruiting_girl") && !p.employees.some((e) => CARDS[e.kind].train)) return early * 125;
    if (a.kind === "recruiting_girl" && train && owns3("recruiting_girl") && !p.employees.some((e) => CARDS[e.kind].train)) return early * -60;
    if (a.kind === "trainer" && !p.employees.some((e) => CARDS[e.kind].train)) return early * (style === "training" ? 100 : train ? 65 : -35);
    if (a.kind === "recruiting_girl") return early * (style === "training" ? -85 : style === "rush" ? -25 : 35);
    if (a.kind === "management_trainee" && train && owns3("trainer") && !p.employees.some((e) => CARDS[e.kind].slots)) return early * 110;
    if (a.kind === "pricing_manager" && price4 && !owns3("pricing_manager")) return early * (g.round >= 3 ? 90 : 10);
    if (a.kind === "waitress" && train) return early * -40;
    if (["marketing_trainee", "kitchen_trainee"].includes(a.kind) && style === "rush") return early * 40;
  }
  if (a.type === "restructure" && train) {
    const active8 = new Set(a.org.map((x) => x.id)), teachers = p.employees.filter((e) => active8.has(e.id) && CARDS[e.kind].train);
    const target = p.employees.find((e) => !active8.has(e.id) && e.status !== "busy" && ["management_trainee", "junior_vp", "vice_president"].includes(e.kind));
    if (teachers.length && target && !owns3("guru") && g.stock.guru > 0) return early * (style === "training" ? 65 : 30);
  }
  if (a.type === "train" && train) {
    const to = a.path.at(-1);
    if (["junior_vp", "vice_president", "guru", "coach"].includes(to)) return early * (style === "training" ? 70 : 40);
    if (price4 && to === "discount_manager") return early * 40;
  }
  return 0;
}

// engine/ai-search.mjs
var SEARCH_SCHEMA = 23;
var SEARCH_PROFILES = {
  expert: { nodes: 600, rollouts: 12, width: 5, horizon: 36, rounds: 1, thinkMs: 700, risk: 0, explore: 0.9 },
  master: { nodes: 1800, rollouts: 24, width: 7, horizon: 60, rounds: 2, thinkMs: 1500, risk: 0.15, explore: 1.1 },
  professional: { nodes: 3500, rollouts: 40, width: 9, horizon: 80, rounds: 2, thinkMs: 2400, risk: 0.25, explore: 1.25 }
};
var hash2 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
var random2 = (seed2) => {
  let x = seed2 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
};
var clamp2 = (n, l, h) => Math.max(l, Math.min(h, n));
var policyCache = /* @__PURE__ */ new Map();
var networkKeys = /* @__PURE__ */ new WeakMap();
var networkSequence = 0;
var networkKey = (model) => {
  if (!model) return "baseline";
  if (!networkKeys.has(model.network)) networkKeys.set(model.network, ++networkSequence);
  return model.id + ":" + networkKeys.get(model.network);
};
function observationKey(observation, id) {
  const g = normalizeObservation(observation);
  delete g.log;
  delete g.version;
  delete g.pendingPlayers;
  delete g.submitted;
  return hash2(JSON.stringify([id, g])).toString(16);
}
function rootPrior(g, p, a, style, { development = false, economy = false, jointTraining = false, conversion = false, continuation = false } = {}) {
  return actionScore(g, p, a, style, { economy, jointTraining, conversion, continuation }) + strategyBias(g, p, a, style) * (economy ? jointTraining ? conversion ? 0 : 0.1 : 0.35 : 1) + (economy && a.type === "restructure" ? 0 : marketActionScore(g, p, a, marketContext(g, p.id)) * (economy ? 0.25 : 1)) + (development && !jointTraining ? developmentActionBonus(g, p, a) : 0);
}
function rankedActions(g, id, { wide = true, limit = 16, style = strategyFor(g, id), valueModel: valueModel3 = null, development = false, economy = false, jointTraining = false, conversion = false, conversionBudget = 3 } = {}) {
  const p = g.players.find((p2) => p2.id === id), market = marketContext(g, id);
  const candidates = tacticalCandidates(g, id, { wide, economy }).map((a) => ({ a, prior: rootPrior(g, p, a, style, { development, economy, jointTraining, conversion }) })).sort((a, b) => b.prior - a.prior);
  if (economy && jointTraining && conversion && conversionBudget > 0) {
    const selected = [], add = (row) => {
      if (row && selected.length < Math.min(3, conversionBudget) && !selected.includes(row) && isLegal(g, id, row.a)) selected.push(row);
    };
    add(candidates[0]);
    if (g.phase === "work" && g.workStep === 0) {
      if (!p.employees.some((e) => CARDS[e.kind].marketing)) add(candidates.find((r) => r.a.type === "recruit" && r.a.kind === "marketing_trainee"));
      if (!p.employees.some((e) => CARDS[e.kind].train)) add(candidates.find((r) => r.a.type === "recruit" && r.a.kind === "trainer"));
    } else if (g.phase === "restructure") {
      add(candidates.find((r) => r.a.org?.some((x) => p.employees.some((e) => e.id === x.id && CARDS[e.kind].train))));
      add(candidates.find((r) => r.a.org?.some((x) => p.employees.some((e) => e.id === x.id && CARDS[e.kind].marketing))));
    }
    for (const row of candidates) add(row);
    const refined = selected.map((row) => ({ row, prior: rootPrior(g, p, row.a, style, { development, economy, jointTraining, conversion, continuation: true }) }));
    if (g.phase === "restructure" && refined.length) {
      const common = refined[0].prior - refined[0].row.prior;
      for (const row of candidates) row.prior += common;
    }
    for (const { row, prior } of refined) row.prior = prior;
    candidates.sort((a, b) => b.prior - a.prior);
  }
  const learned = valueModel("fcm", valueModel3), poolLimit = learned ? Math.min(32, Math.max(12, limit * 2)) : limit;
  const out = [];
  for (const row of candidates) {
    if (isLegal(g, id, row.a)) out.push(row);
    if (out.length >= poolLimit) break;
  }
  if (learned) {
    const before = learnedValue("fcm", g, id, learned);
    for (const row of out) row.prior += (learnedValue("fcm", applyAction(g, id, row.a), id, learned) - before) * 18;
    out.sort((a, b) => b.prior - a.prior);
    out.splice(limit);
  }
  if (g.phase === "work" && !kitchenActions(g, id) && !out.some((x) => x.a.type === "next") && isLegal(g, id, { type: "next" })) out.push({ a: { type: "next" }, prior: 0 });
  if (!out.length) throw new Error(`\u641C\u7D22\u672A\u627E\u5230\u5408\u6CD5\u884C\u52A8\uFF1A${g.phase}/${WORK_STEPS[g.workStep] ?? ""}`);
  return out;
}
function sampleWorld(observation, id, seed2) {
  const g = normalizeObservation(observation), rnd = random2(seed2);
  for (const p of g.players) {
    if (p.reserve === void 0) p.reserve = [100, 200, 300][Math.floor(rnd() * 3)];
    if (g.phase === "restructure" && g.submitted?.includes(p.id) && p.id !== id) {
      const opts = organizationCandidates(g, p);
      g.submissions[p.id] = opts[Math.floor(rnd() * Math.min(opts.length, 4))]?.org ?? [];
    }
  }
  return g;
}
function policyAction(g, id, style, seed2, valueModel3 = null, { development = false, economy = false, jointTraining = false, conversion = false } = {}) {
  const cacheKey = observationKey(g, id) + style + networkKey(valueModel("fcm", valueModel3)) + ":dev" + Number(development) + ":eco" + Number(economy) + ":joint" + Number(jointTraining) + ":convert" + Number(conversion);
  let rows2 = policyCache.get(cacheKey);
  if (!rows2) {
    rows2 = rankedActions(g, id, { wide: false, limit: 3, style, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget: 0 });
    if (policyCache.size > 2500) policyCache.clear();
    policyCache.set(cacheKey, rows2);
  }
  const r = random2(seed2)();
  return rows2[r < 0.85 ? 0 : Math.min(rows2.length - 1, r < 0.96 ? 1 : 2)].a;
}
function responseStyle(g, id, seed2, mode = "league") {
  if (mode === "legacy") return ["balanced", "price", "growth", "expansion"][(seed2 + g.players.findIndex((p2) => p2.id === id)) % 4];
  const p = g.players.find((p2) => p2.id === id), rnd = random2(hash2(id + ":" + seed2));
  if (["expert", "master", "professional"].includes(p?.ai) && rnd() < 0.75) return strategyFor(g, id);
  return strategyFor(g, id, { opening: STRATEGIES[Math.floor(rnd() * STRATEGIES.length)] });
}
function searchRoots(g, id, { width, style, valueModel: valueModel3 = null, diverse = true, development = false, economy = false, jointTraining = false, conversion = false, conversionBudget = 3 }) {
  const primary = rankedActions(g, id, { limit: width, style, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget });
  if (economy && jointTraining && conversion) return primary;
  if (!diverse || width < 4 || g.phase !== "work" || !["recruit", "train"].includes(WORK_STEPS[g.workStep])) return primary;
  const selected = [], keys = /* @__PURE__ */ new Set(), add = (row) => {
    const key3 = JSON.stringify(row.a);
    if (!keys.has(key3) && selected.length < width) {
      selected.push(row);
      keys.add(key3);
    }
  };
  add(primary[0]);
  const p = g.players.find((p2) => p2.id === id), biasScale = economy ? jointTraining ? 0.1 : 0.35 : 1, pool = tacticalCandidates(g, id, { wide: false, economy }).map((a) => ({ a, base: rootPrior(g, p, a, style, { development, economy, jointTraining, conversion }) - strategyBias(g, p, a, style) * biasScale })).filter((row) => isLegal(g, id, row.a));
  const model = valueModel("fcm", valueModel3), before = model ? learnedValue("fcm", g, id, model) : 0;
  for (const alternative of STRATEGIES) {
    const row = [...pool].sort((a, b) => b.base + strategyBias(g, p, b.a, alternative) * biasScale - (a.base + strategyBias(g, p, a.a, alternative) * biasScale))[0];
    if (!row) continue;
    const prior = row.base + strategyBias(g, p, row.a, style) * biasScale + (model ? (learnedValue("fcm", applyAction(g, id, row.a), id, model) - before) * 18 : 0);
    add({ a: row.a, prior });
  }
  for (const row of primary) add(row);
  return selected;
}
function beginSearch(observation, id, level = "expert", overrides = {}) {
  const started = Date.now(), { valueModel: valueModel3 = level === "professional" ? true : null, opening, ...budgetOverrides } = overrides, profile = { ...SEARCH_PROFILES[level], ...level === "professional" ? FCM_POLICY_PROFILE?.search ?? {} : {}, ...budgetOverrides };
  if (!SEARCH_PROFILES[level]) throw new Error("\u672A\u77E5\u9AD8\u9636 AI \u6863\u4F4D");
  const key3 = observationKey(observation, id), seed2 = hash2(key3 + level), g = sampleWorld(observation, id, seed2);
  const style = strategyFor(g, id, { opening }), ranked = searchRoots(g, id, { width: profile.width, style, valueModel: valueModel3, development: profile.development, economy: profile.economy, jointTraining: profile.jointTraining, conversion: profile.conversion, conversionBudget: profile.conversionBudget, diverse: level === "professional" && profile.diverse !== false });
  const important = g.phase === "restructure" || g.phase === "work" && ["recruit", "train", "campaign", "develop", "restaurant"].includes(WORK_STEPS[g.workStep]);
  const direct = !important || ranked.length === 1;
  const job = { schema: SEARCH_SCHEMA, style, opening, continuations: {}, key: key3, id, level, seed: seed2, profile, valueModel: valueModel3, round: g.round, arms: ranked.map(({ a, prior }) => ({ a, prior, visits: 0, sum: 0, worst: null, samples: [] })), nodes: 0, rollouts: 0, elapsedMs: Date.now() - started, active: null, done: direct, reason: direct ? "direct" : null, baseValue: evaluate(g, id, style, valueModel3, profile) };
  return job;
}
function selectArm(job) {
  const unseen = job.arms.findIndex((a) => a.visits === 0);
  if (unseen >= 0) return unseen;
  let best = 0, value2 = -Infinity;
  for (let i = 0; i < job.arms.length; i++) {
    const a = job.arms[i], mean = a.sum / a.visits, ucb = mean + job.profile.explore * Math.sqrt(Math.log(job.rollouts + 1) / a.visits);
    if (ucb > value2) {
      value2 = ucb;
      best = i;
    }
  }
  return best;
}
function finishRollout(job) {
  const cursor = job.active, arm = job.arms[cursor.arm];
  const reward = clamp2((evaluate(cursor.state, job.id, job.style, job.valueModel, job.profile) - job.baseValue) / 60, -200, 200);
  for (const node of cursor.path ?? []) {
    if (Object.keys(job.continuations ?? {}).length >= 24 && !job.continuations[node.key]) continue;
    const rows2 = (job.continuations ??= {})[node.key] ??= [];
    let row = rows2.find((r) => JSON.stringify(r.a) === JSON.stringify(node.a));
    if (!row) {
      if (rows2.length >= 5) continue;
      row = { a: node.a, visits: 0, sum: 0, worst: null };
      rows2.push(row);
    }
    row.visits++;
    row.sum += reward;
    row.worst = row.worst === null ? reward : Math.min(row.worst, reward);
  }
  (arm.samples ??= []).push(reward);
  arm.visits++;
  arm.sum += reward;
  arm.worst = arm.worst === null ? reward : Math.min(arm.worst, reward);
  job.rollouts++;
  job.active = null;
}
function bestAction(job) {
  const visited = job.arms.filter((a) => a.visits);
  if (!visited.length) return job.arms[0].a;
  const scale = Math.max(1, ...job.arms.map((a) => Math.abs(a.prior)));
  const priorWeight = Number.isFinite(job.profile.priorWeight) ? clamp2(job.profile.priorWeight, 0, 3) : 1.5;
  const value2 = (a) => {
    const mean = a.sum / a.visits, tail = [...a.samples ?? [a.worst]].sort((a2, b) => a2 - b).slice(0, Math.max(1, Math.ceil(a.visits * 0.25))), downside = tail.reduce((n, v) => n + v, 0) / tail.length;
    return mean - job.profile.risk * (mean - downside) + a.prior / scale * priorWeight;
  };
  return [...visited].sort((a, b) => value2(b) - value2(a) || b.prior - a.prior)[0].a;
}
function searchProgress(job) {
  return { playerId: job.id, level: job.level, strategy: STRATEGY_NAMES[job.style] ?? "\u7EFC\u5408\u8BC4\u4F30", nodes: job.nodes, nodeBudget: job.profile.nodes, rollouts: job.rollouts, computeMs: job.elapsedMs, percent: job.done ? 100 : Math.min(99, Math.floor(Math.max(job.nodes / job.profile.nodes, job.rollouts / job.profile.rollouts, job.elapsedMs / job.profile.thinkMs) * 100)) };
}
function advanceSearch(observation, job, { maxMs = 90, maxNodes = 180, signal, clock = Date.now } = {}) {
  if (signal?.aborted) throw new Error("\u641C\u7D22\u5DF2\u53D6\u6D88");
  if (job.schema !== SEARCH_SCHEMA || job.key !== observationKey(observation, job.id)) job = beginSearch(observation, job.id, job.level, { ...job.profile, opening: job.opening, ...Object.hasOwn(job, "valueModel") ? { valueModel: job.valueModel } : {} });
  if (job.done) return { job, action: bestAction(job), progress: searchProgress(job) };
  const started = clock(), wallStarted = Date.now(), startNodes = job.nodes;
  while (Date.now() - wallStarted < maxMs && job.nodes - startNodes < maxNodes) {
    if (signal?.aborted) throw new Error("\u641C\u7D22\u5DF2\u53D6\u6D88");
    if (!job.active) {
      const arm = selectArm(job), seed2 = job.seed + Math.imul(job.rollouts + 1, 2654435761) >>> 0;
      let g2 = sampleWorld(observation, job.id, seed2);
      try {
        g2 = applyAction(g2, job.id, job.arms[arm].a);
      } catch {
        (job.arms[arm].samples ??= []).push(-100);
        job.arms[arm].visits++;
        job.arms[arm].sum -= 100;
        job.arms[arm].worst = -100;
        job.rollouts++;
        continue;
      }
      g2.log = [];
      job.nodes++;
      job.active = { arm, state: g2, steps: 1, seed: seed2, path: [], ownTurn: g2.phase === "work" && g2.order[g2.workPlayer] === job.id };
    }
    const cursor = job.active, g = cursor.state;
    if (g.phase === "finished" || g.round >= job.round + job.profile.rounds || cursor.steps >= job.profile.horizon) {
      finishRollout(job);
    } else {
      const id = actorIds(g)[0];
      if (!id) {
        finishRollout(job);
        continue;
      }
      const style = id === job.id ? strategyFor(g, id, { opening: job.opening }) : responseStyle(g, id, cursor.seed, job.profile.opponentMode);
      try {
        const a = policyAction(g, id, style, cursor.seed + cursor.steps * 17, id === job.id ? job.valueModel : null, id === job.id ? job.profile : {});
        if (cursor.ownTurn && id === job.id && g.phase === "work" && g.round === job.round) (cursor.path ??= []).push({ key: observationKey(viewFor(g, id), id), a });
        else cursor.ownTurn = false;
        cursor.state = applyAction(g, id, a);
        cursor.state.log = [];
        cursor.steps++;
        job.nodes++;
      } catch {
        finishRollout(job);
      }
    }
    const visited = job.arms.filter((a) => a.visits >= 2), stable = visited.length === job.arms.length && job.rollouts >= job.arms.length * 3 && job.rollouts >= 24 && (() => {
      const values3 = visited.map((a) => a.sum / a.visits).sort((a, b) => b - a);
      return values3[0] - values3[1] > 2;
    })();
    if (stable || job.nodes >= job.profile.nodes || job.rollouts >= job.profile.rollouts || job.elapsedMs + clock() - started >= job.profile.thinkMs) {
      if (job.active) finishRollout(job);
      job.done = true;
      job.reason = stable ? "stable" : job.nodes >= job.profile.nodes ? "nodes" : job.rollouts >= job.profile.rollouts ? "rollouts" : "time";
      break;
    }
  }
  job.elapsedMs += clock() - started;
  return { job, action: job.done ? bestAction(job) : null, progress: searchProgress(job) };
}
function continuationMemory(job) {
  return { schema: SEARCH_SCHEMA, id: job.id, level: job.level, round: job.round, entries: job.continuations ?? {} };
}
function reusableAction(observation, id, level, memory, { economy = level === "professional" && FCM_POLICY_PROFILE?.search?.economy } = {}) {
  if (!memory || memory.schema !== SEARCH_SCHEMA || memory.id !== id || memory.level !== level || memory.round !== observation.round || observation.phase !== "work") return null;
  if (WORK_STEPS[observation.workStep] === "produce") return null;
  if (economy && ["recruit", "train", "campaign"].includes(WORK_STEPS[observation.workStep])) return null;
  const g = normalizeObservation(observation);
  const rows2 = memory.entries?.[observationKey(g, id)]?.filter((r) => r.visits >= 2 && isLegal(g, id, r.a));
  if (!rows2?.length) return null;
  return [...rows2].sort((a, b) => b.sum / b.visits - a.sum / a.visits)[0].a;
}

// engine/ai-observation.mjs
function decisionObservation(g, id) {
  const observation = normalizeObservation(viewFor(g, id));
  delete observation.pendingPlayers;
  delete observation.version;
  delete observation.log;
  if (["reserve", "restructure"].includes(g.phase)) {
    observation.submitted = [];
    observation.ready = [];
  } else delete observation.submitted;
  return observation;
}
var decisionKey = (observation) => JSON.stringify(observation);

// engine/ai-work-plan.mjs
var ownsTurn = (g, id, round) => g.phase === "work" && g.round === round && g.order[g.workPlayer] === id;
var totals = () => ({ nodes: 0, rollouts: 0, computeMs: 0, searches: 0, reused: 0 });
function computeWorkPlan(task, options, decide) {
  const { id, level, observation, version } = task, key3 = decisionKey(observation), old = task.record ?? {};
  const valid = old.key === key3 && old.workPlan?.schema === SEARCH_SCHEMA && old.workPlan?.level === level;
  const plan = valid ? old.workPlan : {
    schema: SEARCH_SCHEMA,
    level,
    round: observation.round,
    startStep: observation.workStep,
    state: normalizeObservation(observation),
    actions: [],
    stepActions: 0,
    stats: totals(),
    percent: 0,
    child: null,
    memory: null,
    startedAt: Date.now()
  };
  plan.startedAt ??= Date.now();
  const { maxMs = 180, maxNodes = Math.max(180, Math.round(maxMs * 6)) } = options;
  const start = Date.now(), startNodes = plan.stats.nodes + (plan.child?.progress?.nodes ?? 0);
  const turnBudget = { expert: 4e3, master: 6e3, professional: 8e3 }[level] ?? 8e3;
  const searchBudget = options.searchOptions?.economy && options.searchOptions?.jointTraining && options.searchOptions?.conversion ? Math.max(0, turnBudget - 2e3) : turnBudget;
  let first = true;
  while (ownsTurn(plan.state, id, plan.round)) {
    const usedNodes = plan.stats.nodes + (plan.child?.progress?.nodes ?? 0) - startNodes;
    if (!first && (Date.now() - start >= maxMs || usedNodes >= maxNodes)) break;
    first = false;
    const step = plan.state.workStep, obs = decisionObservation(plan.state, id);
    const child = decide(
      {
        ...task,
        wholeTurn: false,
        observation: obs,
        record: plan.child,
        memory: plan.memory,
        // An older single-action checkpoint is safe only for the unchanged first step.
        legacySearch: plan.actions.length === 0 ? task.legacySearch : null
      },
      { ...options, maxMs: Math.max(0, maxMs - (Date.now() - start)), maxNodes: Math.max(0, maxNodes - usedNodes), forceBasic: Date.now() - plan.startedAt > searchBudget }
    );
    plan.child = child;
    if (!child.action) break;
    plan.state = applyAction(plan.state, id, child.action);
    plan.state.log = [];
    plan.actions.push(child.action);
    plan.memory = child.memory ?? plan.memory;
    for (const name of ["nodes", "rollouts", "computeMs"]) plan.stats[name] += child.progress?.[name] ?? 0;
    if ((child.progress?.nodes ?? 0) > 0) plan.stats.searches++;
    if (child.reason === "reused") plan.stats.reused++;
    plan.stepActions = plan.state.workStep === step ? plan.stepActions + 1 : 0;
    plan.child = null;
  }
  const done = !ownsTurn(plan.state, id, plan.round), current = plan.child?.progress ?? {};
  const part = 1 - Math.pow(0.5, plan.stepActions) + (current.percent ?? 0) / 100 * Math.pow(0.5, plan.stepActions + 1);
  const percent = done ? 100 : Math.min(99, Math.floor(100 * (plan.state.workStep - plan.startStep + part) / (WORK_STEPS.length - plan.startStep)));
  plan.percent = Math.max(plan.percent, percent);
  const progress = {
    playerId: id,
    level,
    scope: "work-turn",
    round: plan.round,
    percent: plan.percent,
    stage: done ? "\u5B8C\u6210\u8425\u4E1A\u89C4\u5212" : STEP_NAMES[WORK_STEPS[plan.state.workStep]],
    plannedActions: plan.actions.length,
    ...plan.stats,
    nodes: plan.stats.nodes + (current.nodes ?? 0),
    rollouts: plan.stats.rollouts + (current.rollouts ?? 0),
    computeMs: plan.stats.computeMs + (current.computeMs ?? 0)
  };
  return {
    key: key3,
    sourceKey: key3,
    sourceVersion: version,
    speculative: false,
    done,
    progress,
    reason: "work-plan",
    ...done ? { actions: plan.actions, memory: plan.memory } : { workPlan: plan }
  };
}

// engine/ai-parallel.mjs
var high = (level) => ["expert", "master", "professional"].includes(level);
function planningTargets(g) {
  if (!g || g.phase === "finished") return [];
  const actors = actorIds(g), current = actors.filter((id) => g.players.find((p) => p.id === id)?.ai);
  const ids = g.phase === "restructure" ? current : current.slice(0, 1);
  return ids.map((id) => ({ id, speculative: false }));
}
function computeAITask(task, options = {}) {
  if (task.wholeTurn && !task.speculative && task.observation.phase === "work") return computeWorkPlan(task, options, computeSingleTask);
  return computeSingleTask(task, options);
}
function computeSingleTask(task, { maxMs = 180, maxNodes = Math.max(180, Math.round(maxMs * 6)), clock, forceBasic = false, searchOptions = {} } = {}) {
  const { id, level, speculative, observation, version } = task, sourceKey = decisionKey(observation);
  if (speculative) return { sourceKey, sourceVersion: version, speculative: true, unavailable: true, done: true };
  const old = task.record?.speculative ? {} : task.record ?? {}, obs = observation;
  const key3 = decisionKey(obs), matches = old.key === key3, kitchen = kitchenActions(obs, id);
  if (matches && old.done && old.action && !kitchen) return { ...old, sourceKey, sourceVersion: version, speculative: false };
  const record2 = { key: key3, sourceKey, sourceVersion: version, speculative, done: false, memory: old.memory ?? task.memory ?? null };
  const valueModel3 = Object.hasOwn(searchOptions, "valueModel") ? searchOptions.valueModel : level === "professional" ? true : null;
  const development = searchOptions.development ?? (level === "professional" ? FCM_POLICY_PROFILE?.search?.development ?? false : false);
  const economy = searchOptions.economy ?? (level === "professional" ? FCM_POLICY_PROFILE?.search?.economy ?? false : false);
  const jointTraining = searchOptions.jointTraining ?? (level === "professional" ? FCM_POLICY_PROFILE?.search?.jointTraining ?? false : false);
  const conversion = searchOptions.conversion ?? (level === "professional" ? FCM_POLICY_PROFILE?.search?.conversion ?? false : false);
  if (forceBasic || !high(level)) return { ...record2, done: true, action: forceBasic ? rankedActions(normalizeObservation(obs), id, { wide: false, limit: 6, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget: 0 })[0].a : chooseAction(normalizeObservation(obs), id, level), progress: { playerId: id, level, percent: 100, nodes: 0, rollouts: 0, computeMs: 0 }, reason: forceBasic ? "turn-budget" : "basic" };
  const reused = reusableAction(obs, id, level, record2.memory, { economy });
  if (reused) return { ...record2, done: true, action: reused, progress: { playerId: id, level, percent: 100, nodes: 0, rollouts: 0, computeMs: 0 }, reason: "reused" };
  let search = matches && !kitchen ? old.search : null;
  if (!search && !kitchen && task.legacySearch?.id === id && task.legacySearch.key === observationKey(obs, id)) search = task.legacySearch;
  search ??= beginSearch(obs, id, level, searchOptions);
  const result = advanceSearch(obs, search, { maxMs, maxNodes, clock });
  if (!result.action) return { ...record2, search: result.job, progress: result.progress };
  const memory = continuationMemory(result.job), previous = record2.memory;
  if (previous?.schema === SEARCH_SCHEMA && previous.id === id && previous.level === level && previous.round === obs.round) memory.entries = { ...previous.entries, ...memory.entries };
  memory.entries = Object.fromEntries(Object.entries(memory.entries).slice(-48));
  return { ...record2, done: true, action: result.action, progress: result.progress, reason: result.job.reason, memory };
}

// engine/holdem/settlement.mjs
function uncalledRefund(players = []) {
  const ordered = [...players].sort((a, b) => (b.contribution ?? 0) - (a.contribution ?? 0));
  if (!ordered.length) return [];
  const amount = (ordered[0].contribution ?? 0) - (ordered[1]?.contribution ?? 0);
  return amount > 0 ? [{ id: ordered[0].id, amount }] : [];
}
function holdemSettlement(game) {
  const total4 = (game?.players ?? []).reduce((sum5, p) => sum5 + (p.contribution ?? 0), 0);
  if (!game || !["between", "finished"].includes(game.phase)) return { winners: [], refunds: [], pot: total4 };
  const received = game.lastWinners ?? [], legacy = !Array.isArray(game.lastRefunds);
  const refunds = (legacy ? uncalledRefund(game.players).filter((r) => received.some((w) => w.id === r.id && w.amount >= r.amount)) : game.lastRefunds).map((r) => ({ ...r }));
  const refunded = new Map(refunds.map((r) => [r.id, r.amount]));
  const winners = received.map((w) => ({ ...w, amount: w.amount - (legacy ? refunded.get(w.id) ?? 0 : 0) })).filter((w) => w.amount > 0);
  return { winners, refunds, pot: total4 - refunds.reduce((sum5, r) => sum5 + r.amount, 0) };
}
function settlementText(game) {
  const { winners, refunds } = holdemSettlement(game), name = (id) => game.players.find((p) => p.id === id)?.name ?? "\u73A9\u5BB6";
  return `\u672C\u624B\u7ED3\u7B97\uFF1A${[...winners.map((w) => `${name(w.id)} \u8D62\u5F97\u5E95\u6C60 ${w.amount}`), ...refunds.map((r) => `${name(r.id)} \u9000\u56DE\u672A\u8DDF\u6CE8\u7B79\u7801 ${r.amount}`)].join("\uFF0C")}\u3002`;
}

// engine/holdem/game.mjs
var HoldemError = class extends Error {
};
var need = (ok, message) => {
  if (!ok) throw new HoldemError(message);
};
var R = "23456789TJQKA";
var S = "\u2660\u2665\u2666\u2663";
var deck = () => [...S].flatMap((s) => [...R].map((r) => r + s));
var player3 = (g, id) => g.players.find((p) => p.id === id);
var log3 = (g, text) => {
  g.log.push({ hand: g.hand, text });
  if (g.log.length > 250) g.log.shift();
};
var rank = (c3) => R.indexOf(c3[0]) + 2;
var compare = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
};
function scoreFive(cards2) {
  need(cards2.length === 5, "\u9700\u8981\u4E94\u5F20\u724C");
  const ranks = cards2.map(rank).sort((a, b) => b - a), counts = /* @__PURE__ */ new Map();
  for (const n of ranks) counts.set(n, (counts.get(n) ?? 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]), flush = cards2.every((c3) => c3[1] === cards2[0][1]), unique3 = [...new Set(ranks)], straight = unique3.length === 5 ? unique3[0] - unique3[4] === 4 ? unique3[0] : unique3.join(",") === "14,5,4,3,2" ? 5 : 0 : 0;
  if (flush && straight) return [8, straight];
  if (groups[0][1] === 4) return [7, groups[0][0], groups[1][0]];
  if (groups[0][1] === 3 && groups[1][1] === 2) return [6, groups[0][0], groups[1][0]];
  if (flush) return [5, ...ranks];
  if (straight) return [4, straight];
  if (groups[0][1] === 3) return [3, groups[0][0], ...groups.slice(1).map((x) => x[0]).sort((a, b) => b - a)];
  if (groups[0][1] === 2 && groups[1][1] === 2) return [2, Math.max(groups[0][0], groups[1][0]), Math.min(groups[0][0], groups[1][0]), groups[2][0]];
  if (groups[0][1] === 2) return [1, groups[0][0], ...groups.slice(1).map((x) => x[0]).sort((a, b) => b - a)];
  return [0, ...ranks];
}
function bestFive(cards2) {
  need(cards2.length === 7, "\u9700\u8981\u4E03\u5F20\u724C");
  let best = null;
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 4; b++) for (let c3 = b + 1; c3 < 5; c3++) for (let d = c3 + 1; d < 6; d++) for (let e = d + 1; e < 7; e++) {
    const hand = [cards2[a], cards2[b], cards2[c3], cards2[d], cards2[e]], score4 = scoreFive(hand);
    if (!best || compare(score4, best.score) > 0) best = { cards: hand, score: score4 };
  }
  return best;
}
function bestSeven(cards2) {
  return bestFive(cards2).score;
}
var next = (g, after, predicate) => {
  for (let i = 1; i <= g.players.length; i++) {
    const at = (after + i) % g.players.length;
    if (predicate(g.players[at])) return at;
  }
  return -1;
};
var inHand = (p) => p.hole?.length === 2 && !p.folded;
var canAct = (p) => inHand(p) && p.stack > 0;
function pay(p, n) {
  const amount = Math.min(p.stack, n);
  p.stack -= amount;
  p.streetBet += amount;
  p.contribution += amount;
  return amount;
}
function shuffle2(cards2) {
  for (let i = cards2.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [cards2[i], cards2[j]] = [cards2[j], cards2[i]];
  }
  return cards2;
}
function createHoldem(seats) {
  need(seats.length >= 2 && seats.length <= 8, "\u9700\u8981 2\u20138 \u4F4D\u73A9\u5BB6");
  const g = { kind: "holdem", phase: "between", hand: 0, button: -1, smallBlind: 5, bigBlind: 10, players: seats.map((s) => ({ id: s.id, name: s.name, ai: s.ai ?? null, stack: 1e3, hole: [], folded: false, streetBet: 0, contribution: 0 })), deck: [], board: [], turn: null, currentBet: 0, minRaise: 10, acted: [], raiseLocked: [], log: [], lastWinners: [], lastRefunds: [], lastShowdown: false };
  return startHand(g);
}
function startHand(state) {
  const g = structuredClone(state), alive2 = g.players.filter((p) => p.stack > 0);
  need(alive2.length >= 2, "\u5BF9\u5C40\u5DF2\u7ECF\u7ED3\u675F");
  need(g.phase === "between" || g.hand === 0, "\u672C\u624B\u5C1A\u672A\u7ED3\u675F");
  g.hand++;
  g.button = next(g, g.button, (p) => p.stack > 0);
  g.deck = shuffle2(deck());
  g.board = [];
  g.phase = "preflop";
  g.acted = [];
  g.raiseLocked = [];
  g.minRaise = g.bigBlind;
  g.lastWinners = [];
  g.lastRefunds = [];
  for (const p of g.players) {
    p.hole = p.stack > 0 ? [g.deck.pop(), g.deck.pop()] : [];
    p.folded = p.stack <= 0;
    p.streetBet = 0;
    p.contribution = 0;
  }
  const sb = alive2.length === 2 ? g.button : next(g, g.button, (p) => p.stack > 0), bb = next(g, sb, (p) => p.stack > 0);
  pay(g.players[sb], g.smallBlind);
  pay(g.players[bb], g.bigBlind);
  g.currentBet = g.bigBlind;
  g.turn = next(g, bb, canAct);
  g.lastShowdown = false;
  log3(g, `\u7B2C ${g.hand} \u624B\u5F00\u59CB\uFF1B${g.players[sb].name} \u4E0B\u5C0F\u76F2\uFF0C${g.players[bb].name} \u4E0B\u5927\u76F2\u3002`);
  if (g.turn < 0) advance(g);
  return g;
}
function award2(g) {
  g.lastShowdown = g.phase === "showdown";
  g.lastRefunds = uncalledRefund(g.players);
  for (const refund of g.lastRefunds) player3(g, refund.id).stack += refund.amount;
  const levels = [...new Set(g.players.map((p) => p.contribution).filter(Boolean))].sort((a, b) => a - b);
  let prior = 0;
  const awards = Object.fromEntries(g.players.map((p) => [p.id, 0]));
  for (const level of levels) {
    const contributed = g.players.filter((p) => p.contribution >= level), pot = (level - prior) * contributed.length, eligible = contributed.filter(inHand);
    prior = level;
    if (contributed.length === 1 || !eligible.length) continue;
    let winners;
    if (eligible.length === 1) winners = eligible;
    else {
      const scores = eligible.map((p) => ({ p, score: bestSeven([...p.hole, ...g.board]) })), top = scores.reduce((best, x) => compare(x.score, best) > 0 ? x.score : best, scores[0].score);
      winners = scores.filter((x) => compare(x.score, top) === 0).map((x) => x.p);
    }
    const share = Math.floor(pot / winners.length);
    for (const p of winners) {
      p.stack += share;
      awards[p.id] += share;
    }
    let extra = pot % winners.length;
    for (let i = 1; extra && i <= g.players.length; i++) {
      const p = g.players[(g.button + i) % g.players.length];
      if (winners.includes(p)) {
        p.stack++;
        awards[p.id]++;
        extra--;
      }
    }
  }
  g.lastWinners = Object.entries(awards).filter(([, n]) => n > 0).map(([id, amount]) => ({ id, amount }));
  g.phase = g.players.filter((p) => p.stack > 0).length < 2 ? "finished" : "between";
  g.turn = null;
  log3(g, settlementText(g));
}
function advance(g) {
  if (g.players.filter(inHand).length === 1) {
    award2(g);
    return;
  }
  const active8 = g.players.filter(canAct);
  if (active8.length <= 1) {
    while (g.board.length < 5) g.board.push(g.deck.pop());
    g.phase = "showdown";
    award2(g);
    return;
  }
  if (g.phase === "river") {
    g.phase = "showdown";
    award2(g);
    return;
  }
  g.phase = g.phase === "preflop" ? "flop" : g.phase === "flop" ? "turn" : "river";
  for (let i = 0; i < (g.phase === "flop" ? 3 : 1); i++) g.board.push(g.deck.pop());
  for (const p of g.players) p.streetBet = 0;
  g.currentBet = 0;
  g.minRaise = g.bigBlind;
  g.acted = [];
  g.raiseLocked = [];
  g.turn = next(g, g.button, canAct);
  log3(g, `${g.phase === "flop" ? "\u7FFB\u724C" : g.phase === "turn" ? "\u8F6C\u724C" : "\u6CB3\u724C"}\u53D1\u51FA\u3002`);
}
function applyHoldem(state, id, action) {
  const g = structuredClone(state), p = player3(g, id), index = g.players.indexOf(p);
  need(p && g.turn === index, "\u8FD8\u6CA1\u6709\u8F6E\u5230\u4F60");
  need(action && typeof action.type === "string", "\u64CD\u4F5C\u65E0\u6548");
  const toCall = Math.max(0, g.currentBet - p.streetBet);
  let fullRaise = false, shortRaise = false;
  if (action.type === "fold") {
    p.folded = true;
    log3(g, `${p.name} \u5F03\u724C\u3002`);
  } else if (action.type === "check") {
    need(toCall === 0, "\u9700\u8981\u8DDF\u6CE8\u6216\u5F03\u724C");
    log3(g, `${p.name} \u8FC7\u724C\u3002`);
  } else if (action.type === "call") {
    need(toCall > 0, "\u5F53\u524D\u65E0\u9700\u8DDF\u6CE8");
    const amount = pay(p, toCall);
    log3(g, `${p.name} \u8DDF\u6CE8 ${amount}${amount < toCall ? "\uFF08\u5168\u4E0B\uFF09" : ""}\u3002`);
  } else if (action.type === "raise") {
    const to = action.to, maximum = p.streetBet + p.stack;
    need(Number.isSafeInteger(to) && to > g.currentBet && to <= maximum, "\u52A0\u6CE8\u91D1\u989D\u65E0\u6548");
    need(!g.raiseLocked.includes(id), "\u672A\u8FBE\u5230\u5B8C\u6574\u52A0\u6CE8\u989D\uFF0C\u4E0D\u80FD\u518D\u6B21\u52A0\u6CE8");
    const delta = to - g.currentBet;
    need(delta >= g.minRaise || to === maximum, "\u4F4E\u4E8E\u6700\u5C0F\u52A0\u6CE8\u989D");
    pay(p, to - p.streetBet);
    g.currentBet = to;
    if (delta >= g.minRaise) {
      g.minRaise = delta;
      fullRaise = true;
    } else shortRaise = true;
    log3(g, `${p.name} \u52A0\u6CE8\u81F3 ${to}${shortRaise ? "\uFF08\u77ED\u989D\u5168\u4E0B\uFF09" : ""}\u3002`);
  } else throw new HoldemError("\u8BF7\u9009\u62E9\u8FC7\u724C\u3001\u8DDF\u6CE8\u3001\u52A0\u6CE8\u6216\u5F03\u724C");
  if (fullRaise) {
    g.acted = [id];
    g.raiseLocked = [];
  } else {
    if (shortRaise) g.raiseLocked = [.../* @__PURE__ */ new Set([...g.raiseLocked, ...g.acted])];
    g.acted.push(id);
  }
  if (g.players.filter(inHand).length === 1) {
    award2(g);
    return g;
  }
  const pending = g.players.some((o) => canAct(o) && (!g.acted.includes(o.id) || o.streetBet < g.currentBet));
  if (!pending) advance(g);
  else g.turn = next(g, index, canAct);
  return g;
}
function holdemView(g, id) {
  const v = structuredClone(g);
  delete v.deck;
  if (["between", "finished"].includes(v.phase)) {
    const { winners, refunds } = holdemSettlement(v);
    v.lastWinners = winners;
    v.lastRefunds = refunds;
    const endLog = [...v.log].reverse().find((row) => row.hand === v.hand && row.text.startsWith("\u672C\u624B\u7ED3\u7B97\uFF1A"));
    if (endLog) endLog.text = settlementText(v);
  }
  for (const p of v.players) if (p.id !== id && (!v.lastShowdown || !["between", "finished"].includes(v.phase) || p.folded)) p.hole = [];
  return v;
}

// engine/island/data.mjs
var GOODS = ["timber", "ore", "spice", "cloth"];
var LABELS = { timber: "\u6728\u6750", ore: "\u77FF\u77F3", spice: "\u9999\u6599", cloth: "\u7EC7\u5E03" };
var PORTS = [
  ["A", "\u9E6D\u7FBD\u6E2F", "timber", ["spice", "cloth"], 10, 15],
  ["B", "\u98CE\u5CAC", "spice", ["timber", "ore"], 36, 8],
  ["C", "\u6D41\u6C99\u6E7E", "cloth", ["ore", "spice"], 65, 12],
  ["D", "\u8D64\u6F6E\u57E0", "ore", ["timber", "cloth"], 89, 20],
  ["E", "\u6D77\u95E8", "timber", ["ore", "spice"], 91, 52],
  ["F", "\u661F\u7901", "spice", ["cloth", "timber"], 75, 82],
  ["G", "\u4E91\u5E06\u5C9B", "cloth", ["spice", "ore"], 49, 89],
  ["H", "\u6C89\u949F\u6E2F", "ore", ["timber", "spice"], 23, 82],
  ["I", "\u82D4\u7EFF\u6E7E", "spice", ["cloth", "ore"], 7, 54],
  ["J", "\u94F6\u6E7E", "timber", ["cloth", "spice"], 38, 37],
  ["K", "\u7425\u73C0\u7901", "ore", ["timber", "spice"], 64, 45],
  ["L", "\u5170\u73CA\u6E2F", "cloth", ["ore", "timber"], 39, 64]
].map(([id, name, good, wants, x, y]) => ({ id, name, good, wants, x, y }));
var LINKS = [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["E", "F"], ["F", "G"], ["G", "H"], ["H", "I"], ["I", "A"], ["A", "J"], ["B", "J"], ["C", "J"], ["C", "K"], ["D", "K"], ["E", "K"], ["F", "K"], ["F", "L"], ["G", "L"], ["H", "L"], ["I", "L"], ["J", "K"], ["J", "L"], ["K", "L"]];

// engine/island/game.mjs
var IslandError = class extends Error {
};
var check2 = (ok, message) => {
  if (!ok) throw new IslandError(message);
};
var port = (id) => PORTS.find((p) => p.id === id);
var player4 = (g, id) => g.players.find((p) => p.id === id);
var record = (g, text) => {
  g.log.push({ round: g.round, text });
  if (g.log.length > 350) g.log.shift();
};
var islandActor = (g) => g.phase === "playing" ? g.order[g.turn] : null;
var home = ["A", "D", "G", "I"];
function createIsland(seats) {
  check2(seats.length >= 2 && seats.length <= 4, "\u9700\u8981 2\u20134 \u4F4D\u73A9\u5BB6");
  check2(new Set(seats.map((s) => s.id)).size === seats.length, "\u73A9\u5BB6\u7F16\u53F7\u91CD\u590D");
  const g = { kind: "island-trade", phase: "playing", round: 1, maxRounds: 12, target: 14, wind: GOODS[0], order: seats.map((s) => s.id), turn: 0, actions: 2, players: seats.map((s, i) => ({ id: s.id, name: s.name, ship: home[i], coins: 8, goods: { timber: 2, ore: 1, spice: 1, cloth: 1 }, posts: [], beacons: [], delivered: [], renown: 0 })), posts: {}, beacons: [], log: [], ranking: [] };
  record(g, "\u7FA4\u5C9B\u5546\u8DEF\u5F00\u5C40\u3002\u6BCF\u4F4D\u8239\u957F\u6709\u4E24\u6B21\u884C\u52A8\uFF0C\u4FE1\u98CE\u6BCF\u8F6E\u6539\u53D8\u3002");
  return g;
}
function finish(g) {
  g.phase = "finished";
  g.actions = 0;
  g.ranking = g.players.map((p) => ({ id: p.id, renown: p.renown, coins: p.coins, ports: p.posts.length })).sort((a, b) => b.renown - a.renown || b.coins - a.coins || b.ports - a.ports);
  record(g, `\u822A\u5B63\u7ED3\u675F\uFF1A${player4(g, g.ranking[0].id).name} \u83B7\u80DC\u3002`);
}
function nextTurn2(g) {
  g.turn++;
  if (g.turn >= g.order.length) {
    g.turn = 0;
    g.round++;
    if (g.round > g.maxRounds) {
      g.round = g.maxRounds;
      finish(g);
      return;
    }
    g.wind = GOODS[(g.round - 1) % GOODS.length];
    record(g, `\u7B2C ${g.round} \u8F6E\u5F00\u59CB\uFF1B\u4FE1\u98CE\u504F\u7231${LABELS[g.wind]}\u3002`);
  }
  g.actions = 2;
  const p = player4(g, islandActor(g));
  p.coins += p.posts.length;
  if (p.posts.length) record(g, `${p.name} \u7684\u5546\u7AD9\u5E26\u6765 ${p.posts.length} \u679A\u6D77\u5E01\u3002`);
}
function islandOptions(g, id) {
  if (islandActor(g) !== id) return [];
  const p = player4(g, id), here = port(p.ship), options = [{ type: "end", label: "\u7ED3\u675F\u672C\u56DE\u5408" }];
  for (const [a, b] of LINKS) {
    const to = a === p.ship ? b : b === p.ship ? a : null;
    if (to) options.push({ type: "sail", to, label: `\u822A\u884C\u81F3${port(to).name}` });
  }
  options.push({ type: "gather", label: `\u91C7\u96C6${LABELS[here.good]}${g.wind === here.good ? " \xD72" : ""}` });
  for (const r of GOODS) {
    if (p.coins >= 3) options.push({ type: "buy", resource: r, label: `\u4E70\u5165${LABELS[r]} \xB7 3 \u6D77\u5E01` });
    if (p.goods[r] > 0) options.push({ type: "sell", resource: r, label: `\u5356\u51FA${LABELS[r]} \xB7 ${here.wants.includes(r) ? 3 : 2} \u6D77\u5E01` });
  }
  if (!g.posts[here.id] && p.goods.timber >= 2 && p.goods.ore >= 1 && p.coins >= 4) options.push({ type: "post", label: "\u5EFA\u7ACB\u5546\u7AD9 \xB7 \u6728\u6750\xD72 \u77FF\u77F3\xD71 \u6D77\u5E01\xD74" });
  if (g.posts[here.id] === id && !g.beacons.includes(here.id) && p.goods.ore >= 1 && p.goods.cloth >= 1 && p.coins >= 4) options.push({ type: "beacon", label: "\u70B9\u4EAE\u706F\u5854 \xB7 \u77FF\u77F3\xD71 \u7EC7\u5E03\xD71 \u6D77\u5E01\xD74" });
  if (!p.delivered.includes(here.id) && here.wants.every((r) => p.goods[r] > 0)) options.push({ type: "deliver", label: `\u5C65\u884C${here.name}\u8BA2\u5355 \xB7 ${here.wants.map((r) => LABELS[r]).join("\uFF0B")}` });
  return options;
}
function applyIsland(state, id, action) {
  const g = structuredClone(state), p = player4(g, id);
  check2(p && islandActor(g) === id, "\u8FD8\u6CA1\u6709\u8F6E\u5230\u4F60");
  check2(action && typeof action.type === "string", "\u64CD\u4F5C\u65E0\u6548");
  const option = islandOptions(g, id).find((o) => o.type === action.type && (o.to ?? null) === (action.to ?? null) && (o.resource ?? null) === (action.resource ?? null));
  check2(option, "\u5F53\u524D\u4E0D\u80FD\u6267\u884C\u6B64\u64CD\u4F5C");
  if (action.type === "end") {
    record(g, `${p.name} \u7ED3\u675F\u56DE\u5408\u3002`);
    nextTurn2(g);
    return g;
  }
  const here = port(p.ship);
  if (action.type === "sail") {
    p.ship = action.to;
    record(g, `${p.name} \u822A\u5411${port(p.ship).name}\u3002`);
  } else if (action.type === "gather") {
    const n = g.wind === here.good ? 2 : 1;
    p.goods[here.good] += n;
    record(g, `${p.name} \u5728${here.name}\u53D6\u5F97${LABELS[here.good]} \xD7${n}\u3002`);
  } else if (action.type === "buy") {
    p.coins -= 3;
    p.goods[action.resource]++;
    record(g, `${p.name} \u4E70\u5165\u4E00\u4EFD${LABELS[action.resource]}\u3002`);
  } else if (action.type === "sell") {
    p.goods[action.resource]--;
    const n = here.wants.includes(action.resource) ? 3 : 2;
    p.coins += n;
    record(g, `${p.name} \u5356\u51FA\u4E00\u4EFD${LABELS[action.resource]}\uFF0C\u6536\u5165 ${n} \u6D77\u5E01\u3002`);
  } else if (action.type === "post") {
    p.goods.timber -= 2;
    p.goods.ore--;
    p.coins -= 4;
    p.posts.push(here.id);
    p.renown += 2;
    g.posts[here.id] = id;
    record(g, `${p.name} \u5728${here.name}\u5EFA\u7ACB\u5546\u7AD9\uFF0C\u58F0\u671B +2\u3002`);
  } else if (action.type === "beacon") {
    p.goods.ore--;
    p.goods.cloth--;
    p.coins -= 4;
    p.beacons.push(here.id);
    g.beacons.push(here.id);
    p.renown += 3;
    record(g, `${p.name} \u70B9\u4EAE${here.name}\u706F\u5854\uFF0C\u58F0\u671B +3\u3002`);
  } else if (action.type === "deliver") {
    for (const r of here.wants) p.goods[r]--;
    p.delivered.push(here.id);
    p.coins += 5;
    p.renown += 2;
    record(g, `${p.name} \u5B8C\u6210${here.name}\u8BA2\u5355\uFF0C\u6D77\u5E01 +5\u3001\u58F0\u671B +2\u3002`);
  }
  g.actions--;
  if (p.renown >= g.target) finish(g);
  else if (g.actions === 0) nextTurn2(g);
  return g;
}
function islandView(g, id) {
  return { ...structuredClone(g), options: islandOptions(g, id) };
}

// shared/replay-data.mjs
function replayChanges(before, after, path2 = []) {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  if (!before || !after || typeof before !== "object" || typeof after !== "object" || Array.isArray(before) || Array.isArray(after)) return [{ path: path2, value: structuredClone(after) }];
  const rows2 = [];
  for (const key3 of /* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!(key3 in after)) rows2.push({ path: [...path2, key3], remove: true });
    else rows2.push(...replayChanges(before[key3], after[key3], [...path2, key3]));
  }
  return rows2;
}
function applyReplayChanges(before, changes) {
  let result = structuredClone(before);
  for (const change of changes) {
    if (!Array.isArray(change.path) || change.path.some((k2) => typeof k2 !== "string" || ["__proto__", "prototype", "constructor"].includes(k2))) throw Error("Invalid replay path");
    if (!change.path.length) {
      result = structuredClone(change.value);
      continue;
    }
    let parent = result;
    for (const key4 of change.path.slice(0, -1)) {
      if (!parent || typeof parent !== "object") throw Error("Invalid replay state");
      parent = parent[key4];
    }
    const key3 = change.path.at(-1);
    if (!parent || typeof parent !== "object") throw Error("Invalid replay state");
    if (change.remove) delete parent[key3];
    else parent[key3] = structuredClone(change.value);
  }
  return result;
}

// server/replay.mjs
var REPLAY_DAY = 24 * 60 * 60 * 1e3;
var roomKind = (room) => room.kind ?? "food-chain";
var scrub = (value2) => Array.isArray(value2) ? value2.map(scrub) : value2 && typeof value2 === "object" ? Object.fromEntries(Object.entries(value2).filter(([key3]) => !["deck", "rng", "token", "tokenHash", "receipts", "aiJobs", "submissions", "options"].includes(key3)).map(([key3, v]) => [key3, scrub(v)])) : value2;
function publicReplayGame(room) {
  if (!room.game) return null;
  const kind = roomKind(room), game = kind === "power-grid" ? gridView(room.game) : kind === "holdem" ? holdemView(room.game, "") : kind === "island-trade" ? islandView(room.game, "") : viewFor(room.game, "");
  delete game.log;
  return scrub(game);
}
function replayRetention(room, now = Date.now()) {
  const finishedAt = room.replay?.finishedAt ?? room.finishedAt ?? null, savedAt = room.replay?.savedAt ?? null;
  return { saved: savedAt !== null, savedAt, finishedAt, expiresAt: finishedAt !== null && savedAt === null ? finishedAt + REPLAY_DAY : null, expired: finishedAt !== null && savedAt === null && now >= finishedAt + REPLAY_DAY, recordedActions: room.replay?.seq ?? 0, partial: room.replay?.partial ?? !!room.game };
}
var roomExpired = (room, now = Date.now()) => !!room && replayRetention(room, now).expired;
var labels = { start: "\u5BF9\u5C40\u5F00\u59CB", next: "\u5B8C\u6210\u5B50\u9636\u6BB5", reserve: "\u63D0\u4EA4\u50A8\u5907\uFF08\u516C\u5F00\u524D\u9690\u85CF\u6570\u989D\uFF09", restructure: "\u63D0\u4EA4\u516C\u53F8\u7ED3\u6784\uFF08\u5168\u90E8\u63D0\u4EA4\u540E\u516C\u5F00\uFF09", order: "\u9009\u62E9\u884C\u52A8\u987A\u4F4D", recruit: "\u62DB\u8058\u5458\u5DE5", train: "\u57F9\u8BAD\u5458\u5DE5", campaign: "\u53D1\u8D77\u8425\u9500", produce: "\u751F\u4EA7\u6216\u91C7\u8D2D", develop: "\u5EFA\u8BBE\u4F4F\u5B85\u6216\u82B1\u56ED", expand: "\u6269\u5F20\u9910\u5385", resolve: "\u9636\u6BB5\u7ED3\u7B97", pay: "\u53D1\u653E\u5DE5\u8D44", cleanup: "\u6E05\u7406\u5E93\u5B58", auction: "\u53D1\u8D77\u7ADE\u62CD", bid: "\u52A0\u4EF7", pass: "\u7ED3\u675F\u884C\u52A8\u6216\u9000\u51FA\u7ADE\u62CD", buy: "\u91C7\u8D2D\u8D44\u6E90", build: "\u5EFA\u8BBE\u57CE\u5E02", power: "\u53D1\u7535\u7ED3\u7B97", discard: "\u6DD8\u6C70\u7535\u5382", undo: "\u64A4\u56DE\u4E0A\u4E00\u6B65", fold: "\u5F03\u724C", check: "\u8FC7\u724C", call: "\u8DDF\u6CE8", raise: "\u52A0\u6CE8", end: "\u7ED3\u675F\u56DE\u5408", sail: "\u822A\u884C", gather: "\u91C7\u96C6\u8D44\u6E90", sell: "\u5356\u51FA\u8D44\u6E90", post: "\u5EFA\u7ACB\u5546\u7AD9", beacon: "\u70B9\u4EAE\u706F\u5854", deliver: "\u5C65\u884C\u8BA2\u5355", close: "\u623F\u4E3B\u7ED3\u675F\u623F\u95F4", update: "\u5C40\u9762\u66F4\u65B0" };
function publicAction(kind, action) {
  if (kind === "food-chain" && ["reserve", "restructure"].includes(action?.type)) return { type: action.type };
  const allowed = ["type", "plant", "amount", "resource", "quantity", "city", "kind", "employee", "path", "trainers", "product", "duration", "tileId", "x", "y", "door", "units", "fire", "keep", "restaurant", "route", "houseId", "side", "id", "rotate", "position", "to"];
  return Object.fromEntries(Object.entries(action ?? { type: "update" }).filter(([key3]) => allowed.includes(key3)));
}
function replayFrame(room, before, after, id, action) {
  const a = publicAction(roomKind(room), action), oldLog = before?.log ?? [], newLog = after?.log ?? [];
  let common = 0;
  while (common < Math.min(oldLog.length, newLog.length) && JSON.stringify(oldLog[common]) === JSON.stringify(newLog[common])) common++;
  if (common < Math.min(oldLog.length, newLog.length)) for (let offset = 0; offset < oldLog.length; offset++) {
    const overlap = oldLog.length - offset;
    if (overlap <= newLog.length && JSON.stringify(oldLog.slice(offset)) === JSON.stringify(newLog.slice(0, overlap))) {
      common = overlap;
      break;
    }
  }
  const logs = newLog.slice(common).map((row) => row.text).filter(Boolean), summary = ["reserve", "restructure", "undo"].includes(a.type) ? labels[a.type] : logs.join(" ") || (a.type === "next" && before?.phase === "work" ? `\u5B8C\u6210${STEP_NAMES[WORK_STEPS[before.workStep]]}` : labels[a.type] || a.type);
  return { at: Date.now(), actor: id ?? null, actorName: room.seats?.find((p) => p.id === id)?.name ?? "\u7CFB\u7EDF", round: before?.round ?? after?.round ?? null, hand: before?.hand ?? after?.hand ?? null, phase: before?.phase ?? after?.phase ?? "lobby", action: a, summary, changes: replayChanges(publicReplayGame({ ...room, game: before }), publicReplayGame({ ...room, game: after })) };
}
function captureReplayAction(room, before, id, action) {
  (room.replayPending ??= []).push(replayFrame(room, before, room.game, id, action));
}
function prepareRoomReplay(previous, next2, now = Date.now()) {
  const room = { ...next2 }, events = [], pending = room.replayPending ?? [];
  delete room.replayPending;
  if (!room.game) return { room, events };
  const prior = previous?.replay;
  room.replay = { schema: 1, seq: prior?.seq ?? 0, partial: prior?.partial ?? !!previous?.game, startedAt: prior?.startedAt ?? now, savedAt: room.replay?.savedAt ?? prior?.savedAt ?? null, finishedAt: room.game.phase === "finished" ? prior?.finishedAt ?? previous?.finishedAt ?? now : null, writeId: crypto.randomUUID() };
  delete room.finishedAt;
  let state = previous?.game ? publicReplayGame(previous) : null;
  const add = (frame) => {
    room.replay.seq++;
    state = applyReplayChanges(state, frame.changes);
    const event = { ...frame, seq: room.replay.seq };
    if (room.replay.seq === 1 || room.replay.seq % 25 === 0) event.checkpoint = structuredClone(state);
    events.push(event);
  };
  if (!prior && previous?.game) add({ at: now, actor: null, actorName: "\u7CFB\u7EDF", round: previous.game.round ?? null, hand: previous.game.hand ?? null, phase: previous.game.phase, action: { type: "legacy" }, summary: "\u4ECE\u73B0\u6709\u5C40\u9762\u5F00\u59CB\u8BB0\u5F55\uFF1B\u66F4\u65B0\u524D\u4EC5\u4FDD\u7559\u539F\u6709\u65E5\u5FD7\uFF0C\u4E0D\u662F\u5B8C\u6574\u9010\u6B65\u590D\u76D8", changes: replayChanges(null, state) });
  if (pending.length) for (const frame of pending) add(frame);
  else if (JSON.stringify(previous?.game) !== JSON.stringify(room.game) || room.replayOperation?.type === "close") add(replayFrame(room, previous?.game ?? null, room.game, room.replayOperation?.actor ?? null, { type: room.replayOperation?.type ?? (!previous?.game ? "start" : "update") }));
  delete room.replayOperation;
  next2.replay = structuredClone(room.replay);
  delete next2.replayPending;
  delete next2.replayOperation;
  return { room, events };
}
function replayPublicView(room) {
  return { code: room.code, kind: roomKind(room), version: room.version, seats: room.seats.map(({ id, name, ai }) => ({ id, name, ai: ai ?? null })), game: publicReplayGame(room), retention: replayRetention(room), closed: !!room.closed };
}
var json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
async function handleReplayRequest(request, store) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), code = parts[2], op = parts[3];
    if (!code || !/^(?:[A-F0-9]{8}|PG[A-F0-9]{6}|TH[A-F0-9]{6}|IS[A-F0-9]{6})$/.test(code)) return json({ error: "\u8BF7\u8F93\u5165\u6709\u6548\u7684 8 \u4F4D\u623F\u95F4\u7801" }, 400);
    const room = await store.read(code);
    if (!room || roomExpired(room) || room.closed && !replayRetention(room).saved) return json({ error: "\u623F\u95F4\u4E0D\u5B58\u5728\u3001\u5DF2\u89E3\u6563\uFF0C\u6216\u672A\u4FDD\u5B58\u7684\u590D\u76D8\u5DF2\u8D85\u8FC7\u4E00\u5929" }, 404);
    if (request.method === "GET" && !op) {
      const after = Number(url.searchParams.get("after") ?? 0), limit = Number(url.searchParams.get("limit") ?? 60);
      if (!Number.isSafeInteger(after) || after < 0 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) return json({ error: "\u590D\u76D8\u5206\u9875\u65E0\u6548" }, 400);
      const events = await store.readReplayEvents(code, after, limit, room.replay?.seq ?? 0);
      return json({ ...replayPublicView(room), events, hasMore: events.length > 0 && events.at(-1).seq < (room.replay?.seq ?? 0), legacyLogs: room.replay?.partial !== false ? (room.game?.log ?? []).map(({ round, hand, text }) => ({ round, hand, text })) : [] });
    }
    if (request.method !== "POST" || op !== "save") return json({ error: "\u89C2\u6218\u53EA\u80FD\u8BFB\u53D6\uFF1B\u4FDD\u5B58\u987B\u539F\u73A9\u5BB6\u6743\u9650" }, 405);
    if (request.headers.get("origin") && request.headers.get("origin") !== url.origin) return json({ error: "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165" }, 403);
    if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) return json({ error: "\u9700\u8981 JSON \u8BF7\u6C42" }, 415);
    const raw = await request.text();
    if (raw.length > 1e3) return json({ error: "\u8BF7\u6C42\u8FC7\u5927" }, 413);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF" }, 400);
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    if (token.length < 32 || token.length > 199) return json({ error: "\u53EA\u6709\u6301\u6709\u672C\u5C40\u73A9\u5BB6\u51ED\u636E\u7684\u4EBA\u53EF\u4EE5\u4FDD\u5B58" }, 401);
    const hash6 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const seat = room.seats.find((p) => p.tokenHash === hash6);
    if (!seat) return json({ error: "\u6CA1\u6709\u672C\u5C40\u73A9\u5BB6\u6743\u9650" }, 403);
    if (replayRetention(room).saved) return json(replayPublicView(room));
    if (!body || body.version !== room.version) return json({ error: "\u5C40\u9762\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u5237\u65B0\u540E\u4FDD\u5B58" }, 409);
    room.replay = { ...room.replay, savedAt: Date.now() };
    room.replayOperation = { actor: seat.id, type: "save" };
    const old = room.version++;
    if (!await store.save(room, old)) return json({ error: "\u5176\u4ED6\u73A9\u5BB6\u521A\u521A\u64CD\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u4FDD\u5B58" }, 409);
    return json(replayPublicView(await store.read(code)));
  } catch (error) {
    console.error("Public replay service", error);
    return json({ error: "\u590D\u76D8\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u8BD5" }, 503);
  }
}

// engine/fcm12-qualified/engine/catalog.mjs
var c2 = (name, group, options = {}) => ({ name, group, salary: 5, entry: false, unique: false, slots: 0, ...options });
var CARDS2 = {
  waitress: c2("\u670D\u52A1\u5458", "service", { entry: true, salary: 0, tips: 3 }),
  management_trainee: c2("\u7BA1\u7406\u57F9\u8BAD\u751F", "management", { entry: true, salary: 0, slots: 2 }),
  junior_vp: c2("\u521D\u7EA7\u526F\u603B\u88C1", "management", { slots: 3 }),
  vice_president: c2("\u526F\u603B\u88C1", "management", { slots: 4 }),
  senior_vp: c2("\u9AD8\u7EA7\u526F\u603B\u88C1", "management", { slots: 5 }),
  executive_vp: c2("\u6267\u884C\u526F\u603B\u88C1", "management", { slots: 10, unique: true }),
  pricing_manager: c2("\u5B9A\u4EF7\u7ECF\u7406", "price", { entry: true, salary: 0, price: -1 }),
  luxuries_manager: c2("\u5962\u4F88\u54C1\u7ECF\u7406", "price", { price: 10, unique: true }),
  discount_manager: c2("\u6298\u6263\u7ECF\u7406", "price", { price: -3 }),
  recruiting_girl: c2("\u62DB\u8058\u4E13\u5458", "people", { entry: true, salary: 0, recruit: 1 }),
  recruiting_manager: c2("\u62DB\u8058\u7ECF\u7406", "people", { recruit: 2, salaryCredit: true }),
  hr_director: c2("\u4EBA\u529B\u8D44\u6E90\u603B\u76D1", "people", { recruit: 4, salaryCredit: true, unique: true }),
  trainer: c2("\u57F9\u8BAD\u8BB2\u5E08", "people", { entry: true, salary: 0, train: 1 }),
  coach: c2("\u57F9\u8BAD\u6307\u5BFC\u5458", "people", { train: 2 }),
  guru: c2("\u57F9\u8BAD\u4E13\u5BB6", "people", { train: 3, unique: true }),
  new_business_developer: c2("\u4E1A\u52A1\u5F00\u53D1\u5458", "expansion", { develop: true }),
  local_manager: c2("\u5730\u533A\u7ECF\u7406", "expansion", { restaurant: true, range: 3 }),
  regional_manager: c2("\u533A\u57DF\u7ECF\u7406", "expansion", { restaurant: true, range: Infinity, unique: true }),
  cfo: c2("\u8D22\u52A1\u603B\u76D1", "service", { unique: true }),
  errand_boy: c2("\u8DD1\u817F\u4F19\u8BA1", "buyer", { entry: true, salary: 0, drinks: 1 }),
  cart_operator: c2("\u624B\u63A8\u8F66\u64CD\u4F5C\u5458", "buyer", { drinks: 2, range: 2 }),
  truck_driver: c2("\u5361\u8F66\u53F8\u673A", "buyer", { drinks: 3, range: 3 }),
  zeppelin_pilot: c2("\u98DE\u8247\u9A7E\u9A76\u5458", "buyer", { drinks: 2, range: 4, flight: true, unique: true }),
  marketing_trainee: c2("\u8425\u9500\u5B9E\u4E60\u751F", "marketing", { entry: true, salary: 0, marketing: 1, duration: 2, range: 2 }),
  campaign_manager: c2("\u8425\u9500\u7ECF\u7406", "marketing", { marketing: 2, duration: 3, range: 3 }),
  brand_manager: c2("\u54C1\u724C\u7ECF\u7406", "marketing", { marketing: 3, duration: 4, range: Infinity }),
  brand_director: c2("\u54C1\u724C\u603B\u76D1", "marketing", { marketing: 4, duration: 5, range: Infinity, unique: true }),
  kitchen_trainee: c2("\u53A8\u623F\u5B66\u5F92", "kitchen", { entry: true, salary: 0, produce: 1 }),
  burger_cook: c2("\u6C49\u5821\u53A8\u5E08", "kitchen", { produce: 3, product: "burger" }),
  burger_chef: c2("\u6C49\u5821\u4E3B\u53A8", "kitchen", { produce: 8, product: "burger", unique: true }),
  pizza_cook: c2("\u62AB\u8428\u53A8\u5E08", "kitchen", { produce: 3, product: "pizza" }),
  pizza_chef: c2("\u62AB\u8428\u4E3B\u53A8", "kitchen", { produce: 8, product: "pizza", unique: true })
};
var promotions2 = Object.fromEntries(Object.keys(CARDS2).map((k2) => [k2, []]));
Object.assign(promotions2, {
  management_trainee: ["new_business_developer", "junior_vp", "luxuries_manager"],
  junior_vp: ["local_manager", "vice_president", "discount_manager", "recruiting_manager", "coach"],
  vice_president: ["regional_manager", "senior_vp", "guru"],
  senior_vp: ["cfo", "executive_vp", "hr_director"],
  errand_boy: ["cart_operator"],
  cart_operator: ["truck_driver"],
  truck_driver: ["zeppelin_pilot"],
  marketing_trainee: ["campaign_manager"],
  campaign_manager: ["brand_manager"],
  brand_manager: ["brand_director"],
  kitchen_trainee: ["burger_cook", "pizza_cook"],
  burger_cook: ["burger_chef"],
  pizza_cook: ["pizza_chef"]
});
var PRODUCTS2 = ["burger", "pizza", "soda", "beer", "lemonade"];
var PRODUCT_NAMES2 = { burger: "\u6C49\u5821", pizza: "\u62AB\u8428", soda: "\u6C7D\u6C34", beer: "\u5564\u9152", lemonade: "\u67E0\u6AAC\u6C34" };
var MILESTONES2 = { train: "\u9996\u6B21\u57F9\u8BAD", hire3: "\u5355\u8F6E\u62DB\u8058\u4E09\u4EBA", burger_marketed: "\u9996\u6B21\u8425\u9500\u6C49\u5821", pizza_marketed: "\u9996\u6B21\u8425\u9500\u62AB\u8428", drink_marketed: "\u9996\u6B21\u8425\u9500\u996E\u6599", billboard: "\u9996\u6B21\u653E\u7F6E\u5E7F\u544A\u724C", errand: "\u9996\u6B21\u6253\u51FA\u8DD1\u817F\u4F19\u8BA1", cart: "\u9996\u6B21\u6253\u51FA\u624B\u63A8\u8F66", burger_produced: "\u9996\u6B21\u751F\u4EA7\u6C49\u5821", pizza_produced: "\u9996\u6B21\u751F\u4EA7\u62AB\u8428", waitress: "\u9996\u6B21\u6253\u51FA\u670D\u52A1\u5458", lower: "\u9996\u6B21\u964D\u4EF7", airplane: "\u9996\u6B21\u98DE\u673A\u5E7F\u544A", radio: "\u9996\u6B21\u5E7F\u64AD\u5E7F\u544A", freezer: "\u9996\u6B21\u4E22\u5F03\u98DF\u7269", cash20: "\u9996\u6B21\u6301\u6709 $20", cash100: "\u9996\u6B21\u6301\u6709 $100", salary20: "\u9996\u6B21\u5B9E\u4ED8 $20 \u5DE5\u8D44" };
var WORK_STEPS2 = ["recruit", "train", "campaign", "produce", "develop", "restaurant"];
var STEP_NAMES2 = { recruit: "\u62DB\u8058", train: "\u57F9\u8BAD", campaign: "\u53D1\u8D77\u8425\u9500", produce: "\u751F\u4EA7 / \u91C7\u8D2D", develop: "\u4F4F\u5B85 / \u82B1\u56ED", restaurant: "\u9910\u5385\u6269\u5F20" };
var emptyInventory2 = () => Object.fromEntries(PRODUCTS2.map((p) => [p, 0]));
var LEVELS2 = {
  easy: { name: "\u7B80\u5355", available: true, nodes: 1, description: "\u57FA\u7840\u7ECF\u8425\u7B56\u7565\uFF0C\u4E0D\u4E3B\u52A8\u57F9\u8BAD" },
  normal: { name: "\u4E00\u822C", available: true, nodes: 160, description: "\u5355\u6B65\u8BC4\u4F30\u4EA7\u80FD\u3001\u8425\u9500\u548C\u73B0\u91D1" },
  expert: { name: "\u4E13\u5BB6", available: true, nodes: 600, description: "\u7CBE\u7B80\u8FD1\u671F\u7ECF\u8425\u63A8\u6F14\uFF0C\u4F18\u5148\u5FEB\u901F\u51B3\u7B56" },
  master: { name: "\u5927\u5E08", available: true, nodes: 1800, description: "\u7B5B\u9009\u8F83\u5F3A\u5019\u9009\uFF0C\u6A21\u62DF\u5BF9\u624B\u4E0E\u9690\u85CF\u4FE1\u606F" },
  professional: { name: "\u804C\u4E1A", available: true, nodes: 3500, description: "\u96C6\u4E2D\u8BC4\u4F30\u5173\u952E\u51B3\u7B56\uFF0C\u6574\u56DE\u5408\u9650\u65F6\u540E\u7EE7\u7EED\u6309\u6218\u672F\u8BC4\u5206\u884C\u52A8" }
};

// engine/fcm12-qualified/engine/rules/support.mjs
var RuleError2 = class extends Error {
  constructor(message, code = "ILLEGAL_ACTION") {
    super(message);
    this.code = code;
  }
};
var requireRule2 = (ok, message) => {
  if (!ok) throw new RuleError2(message);
};
var int2 = (x, min = 0, max = 1e6) => Number.isSafeInteger(x) && x >= min && x <= max;
var sum3 = (o) => Object.values(o).reduce((a, b) => a + b, 0);
var has10 = (p, k2) => p.milestones[k2] !== void 0;
var working3 = (p) => p.employees.filter((e) => e.status === "work");
var active4 = (p, id) => {
  const e = p.employees.find((e2) => e2.id === id);
  requireRule2(e && e.status === "work", "\u8BE5\u5458\u5DE5\u672C\u8F6E\u4E0D\u5728\u5C97");
  return e;
};
var log4 = (g, text) => {
  g.log.push({ round: g.round, phase: g.phase, text });
  if (g.log.length > 200) g.log.shift();
};

// engine/fcm12-qualified/engine/rules/milestones.mjs
function award3(g, p, m) {
  if (has10(p, m) || g.closed[m]) return false;
  p.milestones[m] = g.round;
  log4(g, `${p.name} \u83B7\u5F97\u300C${MILESTONES2[m]}\u300D`);
  const rewards = { hire3: ["management_trainee", "management_trainee"], burger_produced: ["burger_cook"], pizza_produced: ["pizza_cook"] };
  for (const k2 of rewards[m] ?? []) if (g.stock[k2] > 0) grant2(g, p, k2);
  return true;
}

// engine/fcm12-qualified/engine/rules/employees.mjs
function grant2(g, p, kind, { virtual = false } = {}) {
  requireRule2(CARDS2[kind], "\u672A\u77E5\u5458\u5DE5");
  requireRule2(!CARDS2[kind].unique || !p.employees.some((e2) => e2.kind === kind), "\u6BCF\u4EBA\u53EA\u80FD\u6301\u6709\u4E00\u5F20\u6B64 x1 \u5458\u5DE5");
  requireRule2(virtual || g.stock[kind] > 0, "\u516C\u5171\u724C\u5806\u5DF2\u65E0\u8BE5\u5458\u5DE5");
  if (!virtual) g.stock[kind]--;
  const e = { id: `e${g.nextId++}`, kind, status: "beach", virtual };
  p.employees.push(e);
  return e;
}
function removeEmployee2(g, p, e) {
  if (!e.virtual) g.stock[e.kind]++;
  p.employees = p.employees.filter((x) => x.id !== e.id);
  for (const m of g.campaigns) if (m.employee === e.id) m.employee = null;
}
function validateOrg2(g, p, org) {
  if (!Array.isArray(org)) return { valid: false, reason: "\u7EC4\u7EC7\u5217\u8868\u683C\u5F0F\u9519\u8BEF", open: 0 };
  const ids = new Set(org.map((a) => a.id));
  if (ids.size !== org.length) return { valid: false, reason: "\u5458\u5DE5\u4E0D\u80FD\u91CD\u590D\u5B89\u6392", open: 0 };
  const byId = new Map(p.employees.map((e) => [e.id, e]));
  let ceo = 0, capacity5 = g.ceoSlots;
  for (const a of org) {
    const e = byId.get(a.id);
    if (!e || e.status === "busy" || e.virtual) return { valid: false, reason: "\u5458\u5DE5\u4E0D\u5B58\u5728\u6216\u6B63\u5FD9\u4E8E\u8425\u9500", open: 0 };
    const c3 = CARDS2[e.kind];
    if (a.parent === "ceo") {
      ceo++;
      capacity5 += c3.slots;
    } else {
      const parent = byId.get(a.parent), pa = org.find((x) => x.id === a.parent);
      if (c3.slots || !pa || pa.parent !== "ceo" || !CARDS2[parent?.kind]?.slots) return { valid: false, reason: "\u7ECF\u7406\u53EA\u80FD\u5411 CEO \u6C47\u62A5\uFF0C\u666E\u901A\u5458\u5DE5\u987B\u6709\u6709\u6548\u4E0A\u7EA7", open: 0 };
    }
  }
  if (ceo > g.ceoSlots) return { valid: false, reason: "CEO \u6C47\u62A5\u69FD\u8D85\u8F7D", open: 0 };
  for (const a of org) {
    const c3 = CARDS2[byId.get(a.id).kind];
    if (c3.slots && org.filter((b) => b.parent === a.id).length > c3.slots) return { valid: false, reason: "\u7ECF\u7406\u69FD\u4F4D\u8D85\u8F7D", open: 0 };
  }
  return { valid: true, open: capacity5 - org.length };
}
function trainEmployee2(g, p, a) {
  const e = p.employees.find((e2) => e2.id === a.employee);
  requireRule2(e && e.status === "beach", "\u53EA\u80FD\u57F9\u8BAD\u6C99\u6EE9\u5458\u5DE5\uFF1B\u5728\u5C97\u6216 busy \u5458\u5DE5\u4E0D\u53EF\u57F9\u8BAD");
  requireRule2(Array.isArray(a.path) && a.path.length > 0 && a.path.length <= 8, "\u8BF7\u9009\u62E9\u6709\u6548\u664B\u5347\u8DEF\u7EBF");
  requireRule2(Array.isArray(a.trainers) && a.trainers.length === a.path.length, "\u6BCF\u4E00\u7EA7\u5FC5\u987B\u6307\u5B9A\u4E00\u4E2A\u57F9\u8BAD\u8005");
  let kind = e.kind;
  for (const next2 of a.path) {
    requireRule2(promotions2[kind]?.includes(next2), `\u4E0D\u5408\u6CD5\u7684\u664B\u5347\u8DEF\u5F84\uFF1A${CARDS2[kind]?.name} \u2192 ${CARDS2[next2]?.name ?? next2}`);
    kind = next2;
  }
  requireRule2(g.stock[kind] > 0, "\u664B\u5347\u7EC8\u70B9\u724C\u5806\u4E3A\u7A7A");
  requireRule2(!CARDS2[kind].unique || !p.employees.some((x) => x.id !== e.id && x.kind === kind), "\u4E0D\u80FD\u91CD\u590D\u6301\u6709 x1 \u5458\u5DE5");
  requireRule2(kind !== "cfo" || !has10(p, "cash100"), "\u5DF2\u6709\u9996\u6B21 $100 \u91CC\u7A0B\u7891\uFF0C\u4E0D\u80FD\u518D\u57F9\u8BAD CFO");
  const previous = p.trained[e.id] ?? [], all = /* @__PURE__ */ new Set([...previous, ...a.trainers]);
  requireRule2(has10(p, "salary20") || all.size === 1, "\u4E0D\u540C\u57F9\u8BAD\u8005\u53E0\u52A0\u9700\u8981\u9996\u6B21\u5B9E\u4ED8 $20 \u5DE5\u8D44\u91CC\u7A0B\u7891");
  const counts = {};
  for (const id of a.trainers) {
    const t3 = active4(p, id), cap3 = CARDS2[t3.kind].train ?? 0;
    counts[id] = (counts[id] ?? 0) + 1;
    requireRule2((p.usage[id] ?? 0) + counts[id] <= cap3, "\u57F9\u8BAD\u70B9\u6570\u4E0D\u8DB3");
  }
  for (const [id, n] of Object.entries(counts)) p.usage[id] = (p.usage[id] ?? 0) + n;
  if (!e.virtual) g.stock[e.kind]++;
  g.stock[kind]--;
  e.kind = kind;
  e.virtual = false;
  p.trained[e.id] = [...previous, ...a.trainers];
  award3(g, p, "train");
  log4(g, `${p.name} \u57F9\u8BAD\u5F97\u5230 ${CARDS2[kind].name}\uFF08\u4E0B\u8F6E\u53EF\u5DE5\u4F5C\uFF09`);
}
function virtualTrainingFeasible2(g, p) {
  const pending = p.employees.filter((e) => e.virtual);
  if (!pending.length) return true;
  const capacities = p.employees.filter((e) => e.status === "work" && CARDS2[e.kind].train).map((e) => CARDS2[e.kind].train - (p.usage[e.id] ?? 0));
  const stock = { ...g.stock }, owned = new Set(p.employees.map((e) => e.kind));
  const choices = (kind, max, depth = 0) => {
    const out = [];
    if (depth >= max) return out;
    for (const next2 of promotions2[kind]) {
      out.push({ kind: next2, steps: depth + 1 }, ...choices(next2, max, depth + 1));
    }
    return out;
  };
  function visit(index, caps) {
    if (index === pending.length) return true;
    const max = has10(p, "salary20") ? caps.reduce((n, v) => n + v, 0) : Math.max(0, ...caps);
    for (const choice of choices(pending[index].kind, Math.min(max, 8))) {
      if (stock[choice.kind] <= 0 || CARDS2[choice.kind].unique && owned.has(choice.kind) || choice.kind === "cfo" && has10(p, "cash100")) continue;
      const allocations = [];
      if (has10(p, "salary20")) {
        const remaining = [...caps];
        let needed3 = choice.steps;
        for (let i = 0; i < remaining.length; i++) {
          const used = Math.min(remaining[i], needed3);
          remaining[i] -= used;
          needed3 -= used;
        }
        if (!needed3) allocations.push(remaining);
      } else for (let i = 0; i < caps.length; i++) if (caps[i] >= choice.steps) {
        const remaining = [...caps];
        remaining[i] -= choice.steps;
        allocations.push(remaining);
      }
      for (const remaining of allocations) {
        stock[choice.kind]--;
        const newlyOwned = !owned.has(choice.kind);
        owned.add(choice.kind);
        const ok = visit(index + 1, remaining);
        stock[choice.kind]++;
        if (newlyOwned) owned.delete(choice.kind);
        if (ok) return true;
      }
    }
    return false;
  }
  return visit(0, capacities);
}

// engine/fcm12-qualified/engine/marketing-tiles.mjs
var MARKETING_TILES2 = [
  [1, "radio", 1, 1],
  [2, "radio", 1, 1],
  [3, "radio", 1, 1],
  [4, "airplane", 1, 2],
  [5, "airplane", 3, 2],
  [6, "airplane", 5, 2],
  [7, "mailbox", 2, 2],
  [8, "mailbox", 2, 2],
  [9, "mailbox", 1, 1],
  [10, "mailbox", 1, 1],
  [11, "billboard", 3, 2],
  [12, "billboard", 2, 2],
  [13, "billboard", 3, 1],
  [14, "billboard", 2, 1],
  [15, "billboard", 1, 1],
  [16, "billboard", 1, 1]
].map(([id, kind, w, h]) => Object.freeze({ id, kind, w, h }));
Object.freeze(MARKETING_TILES2);

// engine/fcm12-qualified/engine/map-tiles.mjs
var cross2 = ["..#..", "..#..", "#####", "..#..", "..#.."];
var tee2 = ["..#..", "..#..", "#####", ".....", "....."];
var arch2 = ["#####", "#...#", "#...#", ".....", "....."];
var ring2 = ["#####", "#...#", "#...#", "#...#", "#####"];
var bendsNW2 = ["###..", "#....", "#...#", "....#", "..###"];
var bendsNE2 = ["..###", "....#", "#...#", "#....", "###.."];
var t2 = (id, rows2, house = null, drinks = [], bridge = false) => ({ id, rows: rows2, house, drinks, bridge });
var BASE_MAP_TILES2 = [
  t2("A", cross2, [2, 0, 3]),
  t2("B", cross2, [4, 3, 0]),
  t2("C", ring2, [5, 2, 1]),
  t2("D", arch2, [7, 1, 1]),
  t2("E", bendsNW2, [8, 2, 2], [["beer", 1, 1]]),
  t2("F", tee2, [10, 0, 0]),
  t2("G", cross2, [12, 0, 0], [], true),
  t2("H", tee2, [13, 1, 3]),
  t2("I", tee2, [15, 3, 3]),
  t2("J", bendsNE2, [16, 1, 1]),
  t2("K", arch2, [18, 2, 1]),
  t2("L", tee2, null, [["lemonade", 3, 3]]),
  t2("M", bendsNE2, null, [["lemonade", 3, 1], ["soda", 1, 3]]),
  t2("N", tee2, null, [["beer", 1, 1]]),
  t2("O", cross2, null, [["beer", 1, 0]]),
  t2("P", cross2, null, [["lemonade", 0, 1], ["beer", 3, 4]], true),
  t2("Q", tee2, null, [["soda", 1, 3]]),
  t2("R", cross2, null, [["soda", 1, 1]]),
  t2("S", cross2, null, [["soda", 3, 0], ["beer", 0, 3]]),
  t2("T", cross2, null, [["lemonade", 1, 1]])
];

// engine/fcm12-qualified/engine/board.mjs
var key2 = ([x, y]) => `${x},${y}`;
var tile2 = ([x, y]) => [Math.floor(x / 5), Math.floor(y / 5)];
var adjacent2 = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
var same2 = (a, b) => a[0] === b[0] && a[1] === b[1];
var crossing2 = (a, b) => same2(tile2(a), tile2(b)) ? 0 : 1;
var rect2 = (x, y, w, h) => Array.from({ length: w * h }, (_, i) => [x + i % w, y + Math.floor(i / w)]);
var inside2 = (b, [x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < b.width && y < b.height;
var road2 = (b, p) => inside2(b, p) && b.roads.includes(key2(p));
var compass2 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function roadNeighbors2(b, p) {
  if (!b.roadPorts) return adjacent2(p).filter((q) => road2(b, q));
  return (b.roadPorts[key2(p)] ?? []).flatMap((dir) => {
    const [dx, dy] = compass2[dir], q = [p[0] + dx, p[1] + dy];
    return b.roadPorts[key2(q)]?.includes((dir + 2) % 4) ? [q] : [];
  });
}
var roadTurnAllowed2 = (b, previous, at, next2) => !previous || !b.bridges?.includes(key2(at)) || (previous[0] === next2[0] || previous[1] === next2[1]);
var restaurantCells2 = (r) => rect2(r.x, r.y, 2, 2);
function entrances2(p, r) {
  const cells = restaurantCells2(r), drive = p.employees.some((e) => e.status === "work" && CARDS2[e.kind].restaurant);
  return drive ? cells : [cells[r.door ?? 0]];
}
function occupied2(g, ignoreRestaurant) {
  const b = g.board, out = new Set(b.roads);
  for (const d of b.drinks) out.add(key2([d.x, d.y]));
  for (const h of b.houses) for (const p of h.cells) out.add(key2(p));
  for (const p of g.players) for (const r of p.restaurants) if (r.id !== ignoreRestaurant) for (const c3 of restaurantCells2(r)) out.add(key2(c3));
  for (const m of g.campaigns) if (m.kind !== "airplane") for (const c3 of m.cells) out.add(key2(c3));
  return out;
}
function emptyArea2(g, cells, ignore) {
  const taken = occupied2(g, ignore);
  return cells.every((c3) => inside2(g.board, c3) && !taken.has(key2(c3)));
}
function roadDistance2(b, from, to) {
  if (!from?.length || !to?.length) return Infinity;
  const targets = /* @__PURE__ */ new Map();
  for (const t3 of to) for (const r of adjacent2(t3)) if (road2(b, r)) {
    const k2 = key2(r), cost = crossing2(r, t3);
    targets.set(k2, Math.min(targets.get(k2) ?? Infinity, cost));
  }
  const dist = /* @__PURE__ */ new Map(), queue = [];
  const stateKey = (p, prev) => key2(p) + (b.bridges?.includes(key2(p)) ? `:${prev[0] === p[0] ? "ns" : "ew"}` : "");
  for (const s of from) for (const r of adjacent2(s)) if (road2(b, r)) {
    const cost = crossing2(s, r), k2 = stateKey(r, s);
    if (cost < (dist.get(k2) ?? Infinity)) {
      dist.set(k2, cost);
      queue.push([cost, r, s]);
    }
  }
  let best = Infinity;
  while (queue.length) {
    queue.sort((a, b2) => a[0] - b2[0]);
    const [d, p, prev] = queue.shift(), k2 = stateKey(p, prev);
    if (d !== dist.get(k2) || d > best) continue;
    if (targets.has(key2(p))) best = Math.min(best, d + targets.get(key2(p)));
    for (const q of roadNeighbors2(b, p)) if (roadTurnAllowed2(b, prev, p, q)) {
      const nd = d + crossing2(p, q), qk = stateKey(q, p);
      if (nd < (dist.get(qk) ?? Infinity)) {
        dist.set(qk, nd);
        queue.push([nd, q, p]);
      }
    }
  }
  return best;
}
var chainDistance2 = (g, p, cells) => Math.min(Infinity, ...p.restaurants.filter((r) => r.open).map((r) => roadDistance2(g.board, entrances2(p, r), cells)));
function restaurantPlacementError2(g, p, r, initial = false, ignore) {
  if (![0, 1, 2, 3].includes(r.door)) return "\u8BF7\u9009\u62E9\u9910\u5385\u5165\u53E3\u89D2";
  const cells = restaurantCells2(r);
  if (!cells.every((c3) => inside2(g.board, c3))) return "\u9910\u5385\u7684 2\xD72 \u5360\u5730\u8D85\u51FA\u5730\u56FE\u8FB9\u754C";
  if (!emptyArea2(g, cells, ignore)) return "\u9910\u5385\u7684 2\xD72 \u5360\u5730\u5FC5\u987B\u5168\u90E8\u4E3A\u7A7A\u5730\uFF0C\u4E0D\u80FD\u8986\u76D6\u9053\u8DEF\u3001\u996E\u6599\u6216\u5176\u4ED6\u5EFA\u7B51";
  const door = cells[r.door];
  if (!adjacent2(door).some((c3) => road2(g.board, c3))) return `\u6240\u9009${["\u5DE6\u4E0A", "\u53F3\u4E0A", "\u5DE6\u4E0B", "\u53F3\u4E0B"][r.door]}\u5165\u53E3\u672A\u7D27\u90BB\u9053\u8DEF\uFF1B\u8BF7\u66F4\u6362\u5165\u53E3\u89D2\uFF08\u5BF9\u89D2\u76F8\u90BB\u4E0D\u7B97\uFF09`;
  if (initial && g.players.some((o) => o.restaurants.some((q) => same2(tile2(restaurantCells2(q)[q.door]), tile2(door))))) return "\u5F00\u5C40\u9910\u5385\u7684\u5165\u53E3\u4E0D\u80FD\u4E0E\u5DF2\u6709\u9910\u5385\u5165\u53E3\u4F4D\u4E8E\u540C\u4E00\u5757 5\xD75 \u677F\u5757";
  return "";
}
var validRestaurant2 = (g, p, r, initial = false, ignore) => !restaurantPlacementError2(g, p, r, initial, ignore);
function restaurantOptions2(g, p, initial = false) {
  const out = [];
  for (let y = 0; y < g.board.height - 1; y++) for (let x = 0; x < g.board.width - 1; x++) for (let door = 0; door < 4; door++) if (validRestaurant2(g, p, { x, y, door }, initial)) out.push({ x, y, door });
  return out;
}
function campaignShape2(m, a) {
  return m.kind === "airplane" ? { ...m, axis: a.axis, start: a.start, width: m.w } : { ...m, cells: rect2(a.x, a.y, a.rotate ? m.h : m.w, a.rotate ? m.w : m.h) };
}
function gardenCells2(h, side) {
  const x = Math.min(...h.cells.map((c3) => c3[0])), y = Math.min(...h.cells.map((c3) => c3[1]));
  return { north: rect2(x, y - 1, 2, 1), south: rect2(x, y + 2, 2, 1), west: rect2(x - 1, y, 1, 2), east: rect2(x + 2, y, 1, 2) }[side];
}
function campaignHouses2(b, m) {
  if (m.kind === "billboard") return b.houses.filter((h) => h.cells.some((c3) => m.cells.some((p) => adjacent2(p).some((q2) => same2(q2, c3)))));
  if (m.kind === "airplane") return b.houses.filter((h) => h.cells.some((c3) => {
    const z = c3[m.axis === "row" ? 1 : 0];
    return z >= m.start && z < m.start + m.width;
  }));
  if (m.kind === "radio") return b.houses.filter((h) => h.cells.some((c3) => {
    const t3 = tile2(c3), u = tile2(m.cells[0]);
    return Math.abs(t3[0] - u[0]) <= 1 && Math.abs(t3[1] - u[1]) <= 1;
  }));
  const seen = new Set(m.cells.map(key2)), q = [...m.cells];
  while (q.length) {
    for (const p of adjacent2(q.shift())) if (inside2(b, p) && !road2(b, p) && !seen.has(key2(p))) {
      seen.add(key2(p));
      q.push(p);
    }
  }
  return b.houses.filter((h) => h.cells.some((c3) => seen.has(key2(c3))));
}
function campaignOptions2(g, p, e, { fast = false } = {}) {
  const c3 = CARDS2[e.kind], rank2 = { billboard: 1, mailbox: 2, airplane: 3, radio: 4 }, out = [];
  const taken = fast ? occupied2(g) : null, roads = fast ? new Set(g.board.roads) : null;
  for (const m of g.marketingSupply.filter((m2) => rank2[m2.kind] <= c3.marketing && !g.campaigns.some((a) => a.id === m2.id))) {
    if (m.kind === "airplane") {
      for (const axis of ["row", "column"]) for (let start = 0; start <= (axis === "row" ? g.board.height : g.board.width) - m.w; start++) out.push({ tileId: m.id, axis, start });
      continue;
    }
    for (const rotate of m.w === m.h ? [false] : [false, true]) for (let y = 0; y <= g.board.height - (rotate ? m.w : m.h); y++) for (let x = 0; x <= g.board.width - (rotate ? m.h : m.w); x++) {
      const cells = campaignShape2(m, { x, y, rotate }).cells;
      const empty = fast ? cells.every((c4) => inside2(g.board, c4) && !taken.has(key2(c4))) : emptyArea2(g, cells);
      const nearRoad = empty && cells.some((a) => adjacent2(a).some((b) => fast ? inside2(g.board, b) && roads.has(key2(b)) : road2(g.board, b)));
      if (!empty || !nearRoad) continue;
      if (c3.range !== Infinity && chainDistance2(g, p, cells) > c3.range) continue;
      out.push({ tileId: m.id, x, y, rotate });
    }
  }
  return out;
}

// engine/fcm12-qualified/engine/rules/dinner.mjs
function price2(p) {
  return 10 + (has10(p, "lower") ? -1 : 0) + working3(p).reduce((n, e) => n + (CARDS2[e.kind].price ?? 0), 0);
}
function payIncome2(g, p, amount) {
  p.cash += amount;
  g.bank -= amount;
  if (g.bank < 0 && g.breaks === 0) {
    g.breaks = 1;
    g.bank += g.players.reduce((n, p2) => n + (p2.reserve ?? 100), 0);
    const counts = { 2: 0, 3: 0, 4: 0 };
    for (const p2 of g.players) counts[(p2.reserve ?? 100) / 100 + 1]++;
    g.nextCeoSlots = [2, 3, 4].sort((a, b) => counts[b] - counts[a] || b - a)[0];
    log4(g, `\u94F6\u884C\u9996\u6B21\u4E0D\u8DB3\uFF0C\u63ED\u5F00\u50A8\u5907\uFF1B\u4E0B\u4E00\u8F6E CEO ${g.nextCeoSlots} \u69FD`);
  }
  if (g.bank < 0 && g.breaks === 1) {
    g.breaks = 2;
    log4(g, "\u94F6\u884C\u7B2C\u4E8C\u6B21\u4E0D\u8DB3\uFF1B\u672C\u6B21\u665A\u9910\u7ED3\u675F\u540E\u7EC8\u5C40");
  }
  if (p.cash >= 20) award3(g, p, "cash20");
}
function dinner2(g) {
  const earned = Object.fromEntries(g.players.map((p) => [p.id, 0]));
  const audit = { round: g.round, houses: [], players: g.players.map((p) => ({
    id: p.id,
    name: p.name,
    cashBefore: p.cash,
    inventoryBefore: { ...p.inventory },
    sales: 0,
    tips: 0,
    cfo: 0,
    unusedCooks: working3(p).filter((e) => CARDS2[e.kind].produce && !p.usage?.[e.id]).map((e) => ({ id: e.id, name: CARDS2[e.kind].name }))
  })) };
  for (const h of [...g.board.houses].sort((a, b) => a.id - b.id)) {
    if (!h.demand.length) continue;
    const needed3 = emptyInventory2();
    for (const k2 of h.demand) needed3[k2]++;
    const offers = g.players.map((p2) => {
      const distance5 = chainDistance2(g, p2, h.cells), unitPrice = price2(p2);
      return {
        playerId: p2.id,
        name: p2.name,
        unitPrice,
        distance: Number.isFinite(distance5) ? distance5 : null,
        total: Number.isFinite(distance5) ? unitPrice + distance5 : null,
        waitresses: working3(p2).filter((e) => e.kind === "waitress").length,
        order: g.order.indexOf(p2.id) + 1,
        inventory: { ...p2.inventory },
        missing: Object.fromEntries(PRODUCTS2.filter((k2) => needed3[k2] > p2.inventory[k2]).map((k2) => [k2, needed3[k2] - p2.inventory[k2]]))
      };
    });
    const candidates = offers.filter((o) => !Object.keys(o.missing).length && o.distance !== null).sort((a, b) => a.total - b.total || b.waitresses - a.waitresses || a.order - b.order);
    const receipt = { houseId: h.id, demand: [...h.demand], garden: !!h.garden, offers, winner: candidates[0]?.playerId ?? null, income: 0, reason: "unserved" };
    audit.houses.push(receipt);
    if (!candidates.length) {
      log4(g, `\u4F4F\u5B85 ${h.id} \u65E0\u6CD5\u4E70\u9F50\uFF0C\u9700\u6C42\u4FDD\u7559`);
      continue;
    }
    const first = candidates[0], second = candidates[1];
    receipt.reason = !second ? "only" : first.total !== second.total ? "price-distance" : first.waitresses !== second.waitresses ? "waitresses" : "turn-order";
    const p = g.players.find((p2) => p2.id === first.playerId);
    let income3 = 0;
    for (const product of h.demand) {
      p.inventory[product]--;
      income3 += price2(p) * (h.garden ? 2 : 1) + (has10(p, ["burger", "pizza"].includes(product) ? `${product}_marketed` : "drink_marketed") ? 5 : 0);
    }
    receipt.income = income3;
    audit.players.find((x) => x.id === p.id).sales += income3;
    h.demand = [];
    earned[p.id] += income3;
    payIncome2(g, p, income3);
    log4(g, `\u4F4F\u5B85 ${h.id} \u5728 ${p.name} \u6D88\u8D39 $${income3}`);
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id), tip = working3(p).filter((e) => e.kind === "waitress").length * (has10(p, "waitress") ? 5 : 3);
    earned[id] += tip;
    payIncome2(g, p, tip);
    audit.players.find((x) => x.id === id).tips = tip;
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id);
    if (working3(p).some((e) => e.kind === "cfo") || has10(p, "cash100") && p.milestones.cash100 < g.round) {
      const bonus = Math.ceil(earned[id] * 0.5);
      payIncome2(g, p, bonus);
      earned[id] += bonus;
      audit.players.find((x) => x.id === id).cfo = bonus;
    }
  }
  for (const p of g.players) {
    p.lastIncome = earned[p.id];
    if (p.cash >= 100) award3(g, p, "cash100");
  }
  g.lastDinner = earned;
  for (const row of audit.players) {
    const p = g.players.find((p2) => p2.id === row.id);
    row.total = earned[p.id];
    row.cashAfter = p.cash;
    row.inventoryAfter = { ...p.inventory };
  }
  g.lastDinnerAudit = audit;
  if (g.breaks >= 2) {
    g.phase = "finished";
    g.winner = [...g.players].sort((a, b) => b.cash - a.cash || g.order.indexOf(a.id) - g.order.indexOf(b.id))[0].id;
    log4(g, `${g.players.find((p) => p.id === g.winner).name} \u83B7\u80DC`);
  } else {
    g.phase = "payday";
    g.ready = [];
  }
}

// engine/fcm12-qualified/engine/rules/payroll.mjs
function wages2(g, p) {
  const total4 = p.employees.reduce((n, e) => n + (CARDS2[e.kind].group === "marketing" && has10(p, "billboard") ? 0 : CARDS2[e.kind].salary), 0);
  return Math.max(0, total4 - (has10(p, "train") ? 15 : 0) - (p.salaryCredit ?? 0));
}

// engine/fcm12-qualified/engine/rules/inventory.mjs
function cleanup2(g, p, keep = {}) {
  requireRule2(keep && typeof keep === "object" && !Array.isArray(keep), "\u5E93\u5B58\u9009\u62E9\u683C\u5F0F\u9519\u8BEF");
  requireRule2(Object.keys(keep).every((k2) => PRODUCTS2.includes(k2)), "\u672A\u77E5\u5546\u54C1");
  for (const k2 of PRODUCTS2) requireRule2(int2(keep[k2] ?? 0, 0, p.inventory[k2]), "\u4FDD\u7559\u5E93\u5B58\u4E0D\u80FD\u8D85\u8FC7\u73B0\u6709\u5E93\u5B58");
  const oldFreezer = has10(p, "freezer") && p.milestones.freezer < g.round;
  requireRule2(sum3(keep) <= (oldFreezer ? 10 : 0), oldFreezer ? "\u51B0\u7BB1\u53EA\u80FD\u653E 10 \u4EF6" : "\u672C\u8F6E\u6CA1\u6709\u53EF\u7528\u51B0\u7BB1\uFF0C\u5FC5\u987B\u4E22\u5F03\u5168\u90E8\u5E93\u5B58");
  if (sum3(p.inventory) > sum3(keep)) award3(g, p, "freezer");
  p.inventory = { ...emptyInventory2(), ...keep };
}

// engine/fcm12-qualified/engine/rules/marketing.mjs
function startCampaign2(g, p, a) {
  const e = active4(p, a.employee), c3 = CARDS2[e.kind], m = g.marketingSupply.find((m2) => m2.id === a.tileId);
  requireRule2(m && !g.campaigns.some((x) => x.id === m.id), "\u5E7F\u544A\u7247\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u4F7F\u7528");
  requireRule2(c3.marketing >= { billboard: 1, mailbox: 2, airplane: 3, radio: 4 }[m.kind], "\u8425\u9500\u4EBA\u5458\u7B49\u7EA7\u4E0D\u8DB3");
  requireRule2(PRODUCTS2.includes(a.product), "\u8BF7\u9009\u62E9\u5546\u54C1");
  requireRule2(int2(a.duration, 1, c3.duration), "\u5E7F\u544A\u65F6\u957F\u8D85\u51FA\u80FD\u529B");
  let campaign = { id: m.id, kind: m.kind, owner: p.id, employee: e.id, product: a.product, remaining: a.duration };
  if (m.kind === "airplane") {
    requireRule2(["row", "column"].includes(a.axis) && int2(a.start, 0, (a.axis === "row" ? g.board.height : g.board.width) - m.w), "\u98DE\u673A\u5FC5\u987B\u5B8C\u6574\u8986\u76D6\u5730\u56FE\u5185\u884C\u5217");
    Object.assign(campaign, { axis: a.axis, start: a.start, width: m.w });
  } else {
    requireRule2(int2(a.x) && int2(a.y), "\u5E7F\u544A\u5750\u6807\u65E0\u6548");
    const cells = campaignShape2(m, a).cells;
    requireRule2(emptyArea2(g, cells), "\u5E7F\u544A\u987B\u653E\u5728\u7A7A\u5730");
    requireRule2(cells.some((x) => adjacent2(x).some((y) => road2(g.board, y))), "\u5E7F\u544A\u987B\u76F8\u90BB\u9053\u8DEF");
    requireRule2(c3.range === Infinity || chainDistance2(g, p, cells) <= c3.range, "\u5E7F\u544A\u8D85\u51FA\u6CBF\u9053\u8DEF\u7684\u677F\u5757\u5C04\u7A0B");
    campaign.cells = cells;
  }
  if (m.kind === "billboard") award3(g, p, "billboard");
  if (["radio", "airplane"].includes(m.kind)) award3(g, p, m.kind);
  award3(g, p, ["burger", "pizza"].includes(a.product) ? `${a.product}_marketed` : "drink_marketed");
  campaign.eternal = has10(p, "billboard");
  if (campaign.eternal) campaign.remaining = null;
  e.status = "busy";
  g.campaigns.push(campaign);
  log4(g, `${p.name} \u53D1\u8D77 ${m.id} \u53F7${campaign.eternal ? "\u6C38\u4E45" : ""}\u5E7F\u544A`);
}
function marketing2(g) {
  for (const m of [...g.campaigns].sort((a, b) => a.id - b.id)) {
    const p = g.players.find((p2) => p2.id === m.owner), n = m.kind === "radio" && has10(p, "radio") ? 2 : 1;
    for (const h of campaignHouses2(g.board, m)) {
      for (let i = 0; i < n && h.demand.length < (h.garden ? 5 : 3); i++) h.demand.push(m.product);
    }
    if (!m.eternal) m.remaining--;
    if (m.remaining === 0 && !m.eternal) {
      g.campaigns = g.campaigns.filter((c3) => c3.id !== m.id);
      const e = p.employees.find((e2) => e2.id === m.employee);
      if (e) e.status = "beach";
      log4(g, `\u5E7F\u544A ${m.id} \u7ED3\u675F\uFF0C\u8425\u9500\u4EBA\u5458\u8FD4\u56DE`);
    }
  }
  g.phase = "cleanup";
  g.ready = [];
  log4(g, "\u8425\u9500\u6267\u884C\u5B8C\u6BD5\uFF0C\u65B0\u589E\u9700\u6C42\u5C06\u5728\u4EE5\u540E\u665A\u9910\u6D88\u8D39");
}

// engine/fcm12-qualified/engine/rules/production.mjs
function produce2(g, p, a) {
  const e = active4(p, a.employee), c3 = CARDS2[e.kind];
  requireRule2(!p.usage[e.id], "\u8BE5\u5458\u5DE5\u672C\u8F6E\u5DF2\u884C\u52A8");
  const before = { ...p.inventory };
  if (c3.produce) {
    const product = c3.product ?? a.product;
    requireRule2(["burger", "pizza"].includes(product), "\u53A8\u623F\u5B66\u5F92\u53EA\u80FD\u751F\u4EA7\u6C49\u5821\u6216\u62AB\u8428");
    p.inventory[product] += c3.produce;
    award3(g, p, `${product}_produced`);
  } else if (e.kind === "errand_boy") {
    requireRule2(["soda", "beer", "lemonade"].includes(a.product), "\u8BF7\u9009\u62E9\u4E00\u79CD\u996E\u6599");
    p.inventory[a.product] += has10(p, "errand") ? 2 : 1;
  } else if (c3.drinks) {
    const r = p.restaurants.find((r2) => r2.id === a.restaurant && r2.open);
    requireRule2(r, "\u8BF7\u9009\u62E9\u5DF2\u5F00\u4E1A\u9910\u5385");
    const route2 = a.route;
    requireRule2(Array.isArray(route2) && route2.length > 0 && route2.length <= g.board.width * g.board.height * 4, "\u8BF7\u9009\u62E9\u6709\u6548\u91C7\u8D2D\u8DEF\u7EBF");
    let sources = [];
    if (c3.flight) {
      const startTiles = entrances2(p, r).map(tile2);
      requireRule2(route2.every((v) => Array.isArray(v) && v.length === 2 && int2(v[0], 0, g.board.width / 5 - 1) && int2(v[1], 0, g.board.height / 5 - 1)), "\u98DE\u8247\u8DEF\u7EBF\u987B\u4E3A\u5730\u56FE\u677F\u5757\u5750\u6807");
      requireRule2(startTiles.some((t3) => same2(t3, route2[0])), "\u98DE\u8247\u987B\u4ECE\u9910\u5385\u677F\u5757\u5F00\u59CB");
      requireRule2(new Set(route2.map(key2)).size === route2.length, "\u98DE\u8247\u4E0D\u80FD\u91CD\u590D\u7ECF\u8FC7\u540C\u4E00\u677F\u5757");
      requireRule2(route2.every((v, i) => i === 0 || adjacent2(route2[i - 1]).some((q) => same2(q, v))), "\u98DE\u8247\u6BCF\u6B65\u987B\u8FDB\u5165\u6B63\u4EA4\u76F8\u90BB\u677F\u5757");
      requireRule2(route2.length - 1 <= c3.range + (has10(p, "cart") ? 1 : 0), "\u8D85\u51FA\u98DE\u8247\u5C04\u7A0B");
      sources = g.board.drinks.filter((d) => route2.some((t3) => same2(t3, tile2([d.x, d.y]))));
    } else {
      requireRule2(route2.every((v) => Array.isArray(v) && road2(g.board, v)), "\u91C7\u8D2D\u8DEF\u7EBF\u5FC5\u987B\u6CBF\u9053\u8DEF");
      const starts = entrances2(p, r).filter((s) => adjacent2(s).some((q) => same2(q, route2[0])));
      requireRule2(starts.length, "\u8DEF\u7EBF\u987B\u4ECE\u9910\u5385\u5165\u53E3\u65C1\u7684\u9053\u8DEF\u5F00\u59CB");
      let range = Math.min(...starts.map((s) => crossing2(s, route2[0])));
      for (let i = 1; i < route2.length; i++) {
        requireRule2(roadNeighbors2(g.board, route2[i - 1]).some((q) => same2(q, route2[i])), "\u8DEF\u7EBF\u987B\u6CBF\u76F8\u8FDE\u7684\u9053\u8DEF");
        requireRule2(i < 2 || roadTurnAllowed2(g.board, route2[i - 2], route2[i - 1], route2[i]), "\u7ACB\u4EA4\u6865\u7684\u4E24\u6761\u9053\u8DEF\u4E0D\u76F8\u901A\uFF0C\u4E0D\u80FD\u5728\u6865\u4E0A\u8F6C\u5F2F");
        requireRule2(i < 2 || !same2(route2[i], route2[i - 2]), "\u91C7\u8D2D\u8DEF\u7EBF\u4E0D\u80FD\u6389\u5934");
        range += crossing2(route2[i - 1], route2[i]);
      }
      requireRule2(range <= c3.range + (has10(p, "cart") ? 1 : 0), "\u8D85\u51FA\u91C7\u8D2D\u5C04\u7A0B");
      sources = g.board.drinks.filter((d) => route2.some((t3) => adjacent2(t3).some((q) => same2(q, [d.x, d.y]))));
    }
    for (const d of sources) p.inventory[d.product] += c3.drinks + (has10(p, "errand") ? 1 : 0);
  } else throw new RuleError2("\u8BE5\u5458\u5DE5\u6CA1\u6709\u751F\u4EA7\u80FD\u529B");
  p.usage[e.id] = 1;
  const added = PRODUCTS2.filter((k2) => p.inventory[k2] > before[k2]).map((k2) => `${PRODUCT_NAMES2[k2]} ${p.inventory[k2] - before[k2]}`).join("\u3001");
  log4(g, `${p.name} \u7684${c3.name} ${c3.produce ? "\u751F\u4EA7" : "\u91C7\u8D2D"}${added || "\uFF1A\u672A\u53D6\u5F97\u996E\u6599"}`);
}

// engine/fcm12-qualified/engine/rules/expansion.mjs
function develop2(g, p, a) {
  const e = active4(p, a.employee);
  requireRule2(CARDS2[e.kind].develop && !p.usage[e.id], "\u4E1A\u52A1\u5F00\u53D1\u5458\u4E0D\u53EF\u7528");
  if (a.houseId !== void 0) {
    const h = g.board.houses.find((h2) => h2.id === a.houseId);
    requireRule2(h && !h.garden, "\u8BE5\u4F4F\u5B85\u4E0D\u80FD\u518D\u5EFA\u82B1\u56ED");
    requireRule2(g.gardensUsed < 8 || g.gardensUsed === void 0, "\u82B1\u56ED\u7EC4\u4EF6\u5DF2\u7528\u5B8C");
    const cells = gardenCells2(h, a.side);
    requireRule2(cells && emptyArea2(g, cells), "\u82B1\u56ED\u5FC5\u987B\u5360\u4E24\u683C\u7A7A\u5730\u5E76\u4E0E\u4F4F\u5B85\u5F62\u6210 2\xD73");
    h.cells.push(...cells);
    h.garden = true;
    g.gardensUsed = (g.gardensUsed ?? 0) + 1;
  } else {
    requireRule2(int2(a.x) && int2(a.y), "\u4F4F\u5B85\u5750\u6807\u65E0\u6548");
    const id = a.id;
    requireRule2(int2(id, 21, 28) && !g.board.houses.some((h) => h.id === id), "\u6F14\u793A\u4F4F\u5B85\u7F16\u53F7\u987B\u4E3A\u53EF\u7528\u7684 21\u201328");
    const cells = rect2(a.x, a.y, a.rotate ? 3 : 2, a.rotate ? 2 : 3);
    requireRule2(emptyArea2(g, cells) && cells.some((c3) => adjacent2(c3).some((d) => road2(g.board, d))), "\u65B0\u4F4F\u5B85\u987B\u5B8C\u6574\u653E\u5728\u4E34\u8DEF\u7A7A\u5730");
    g.board.houses.push({ id, cells, garden: true, demand: [], built: true });
  }
  p.usage[e.id] = 1;
}
function expand2(g, p, a) {
  const e = active4(p, a.employee), c3 = CARDS2[e.kind];
  requireRule2(c3.restaurant && !p.usage[e.id], "\u9910\u5385\u7ECF\u7406\u4E0D\u53EF\u7528");
  const move = a.move ? p.restaurants.find((r2) => r2.id === a.move) : null;
  requireRule2(!a.move || e.kind === "regional_manager" && move, "\u53EA\u6709\u533A\u57DF\u7ECF\u7406\u53EF\u4EE5\u79FB\u52A8\u81EA\u5DF1\u7684\u9910\u5385");
  requireRule2(move || p.restaurants.length < 3, "\u6700\u591A\u4E09\u5BB6\u9910\u5385");
  const r = { x: a.x, y: a.y, door: a.door };
  const error = restaurantPlacementError2(g, p, r, false, move?.id);
  requireRule2(!error, error);
  if (e.kind === "local_manager") {
    const t3 = tile2(restaurantCells2(r)[r.door]), tileCells = rect2(t3[0] * 5, t3[1] * 5, 5, 5);
    requireRule2(chainDistance2(g, p, tileCells) <= 3, "\u5730\u533A\u7ECF\u7406\u53EA\u80FD\u5728\u9053\u8DEF\u5C04\u7A0B 3 \u5185\u5F00\u5E97");
  }
  if (move) Object.assign(move, r, { open: true });
  else p.restaurants.push({ ...r, id: `r${g.nextId++}`, open: e.kind === "regional_manager" });
  p.usage[e.id] = 1;
}

// engine/fcm12-qualified/engine/game.mjs
function reveal2(g) {
  for (const p of g.players) {
    const org = g.submissions[p.id], validation = validateOrg2(g, p, org);
    p.org = validation.valid ? org : [];
    if (!validation.valid) log4(g, `${p.name} \u7EC4\u7EC7\u4E0D\u5408\u6CD5\uFF0C\u6240\u6709\u5458\u5DE5\u56DE\u5230\u6C99\u6EE9`);
    for (const e of p.employees) if (e.status !== "busy") e.status = p.org.some((a) => a.id === e.id) ? "work" : "beach";
    p.openSlots = (validation.valid ? validation.open : g.ceoSlots) + (has10(p, "airplane") ? 2 : 0);
    p.usage = {};
    p.trained = {};
    p.salaryCredit = 0;
    for (const e of working3(p)) {
      const milestone = { pricing_manager: "lower", discount_manager: "lower", errand_boy: "errand", cart_operator: "cart", waitress: "waitress" }[e.kind];
      if (milestone) award3(g, p, milestone);
    }
  }
  g.orderQueue = [...g.order].sort((a, b) => g.players.find((p) => p.id === b).openSlots - g.players.find((p) => p.id === a).openSlots);
  g.chosenOrder = Array(g.players.length).fill(null);
  g.submissions = {};
  g.phase = "order";
  log4(g, "\u5168\u90E8\u7EC4\u7EC7\u5DF2\u516C\u5F00\uFF0C\u6309\u7A7A\u69FD\u6570\u9009\u62E9\u884C\u52A8\u987A\u4F4D");
}
function finishRound2(g) {
  for (const p of g.players) {
    for (const [m, r] of Object.entries(p.milestones)) if (r === g.round) g.closed[m] = true;
    for (const r of p.restaurants) r.open = true;
    for (const e of p.employees) if (e.status !== "busy") e.status = "beach";
  }
  g.ceoSlots = g.nextCeoSlots;
  g.round++;
  g.phase = "restructure";
  g.ready = [];
  g.submissions = {};
  log4(g, `\u7B2C ${g.round} \u8F6E\u5F00\u59CB`);
}
function actorIds2(g) {
  if (g.phase === "setup") return [g.setupQueue[0]];
  if (g.phase === "reserve") return g.players.filter((p) => p.reserve === null).map((p) => p.id);
  if (g.phase === "restructure") return g.players.filter((p) => !g.submissions[p.id]).map((p) => p.id);
  if (g.phase === "order") return [g.orderQueue[0]];
  if (g.phase === "work") return [g.order[g.workPlayer]];
  if (["payday", "cleanup"].includes(g.phase)) return g.players.filter((p) => !g.ready.includes(p.id)).map((p) => p.id);
  if (["dinner", "marketing"].includes(g.phase)) return g.players.map((p) => p.id);
  return [];
}
function applyAction2(state, playerId, a) {
  const g = structuredClone(state), p = g.players.find((p2) => p2.id === playerId);
  requireRule2(p, "\u4E0D\u662F\u672C\u5C40\u73A9\u5BB6");
  requireRule2(actorIds2(g).includes(playerId), "\u5F53\u524D\u987B\u7B49\u5F85\u5176\u4ED6\u73A9\u5BB6");
  requireRule2(a && typeof a.type === "string", "\u65E0\u6548\u64CD\u4F5C");
  if (g.phase === "setup") {
    requireRule2(a.type === "placeRestaurant" || a.type === "pass", "\u8BF7\u9009\u62E9\u9910\u5385\u4F4D\u7F6E");
    if (a.type === "pass") {
      requireRule2(!g.setupSecond, "\u7B2C\u4E8C\u8F6E\u9009\u5740\u4E0D\u80FD\u518D\u8DF3\u8FC7");
      g.setupPass.push(p.id);
    } else {
      const r = { x: a.x, y: a.y, door: a.door, id: `r${g.nextId++}`, open: true };
      const error = restaurantPlacementError2(g, p, r, true);
      requireRule2(!error, error);
      p.restaurants.push(r);
      log4(g, `${p.name} \u653E\u7F6E\u9996\u5BB6\u9910\u5385`);
    }
    g.setupQueue.shift();
    if (!g.setupQueue.length) {
      if (g.setupPass.length && !g.setupSecond) {
        g.setupSecond = true;
        g.setupQueue = g.order.filter((id) => g.setupPass.includes(id));
      } else g.phase = "reserve";
    }
  } else if (g.phase === "reserve") {
    requireRule2(a.type === "reserve" && [100, 200, 300].includes(a.value), "\u50A8\u5907\u8BF7\u9009\u62E9 $100 / $200 / $300");
    p.reserve = a.value;
    if (g.players.every((p2) => p2.reserve !== null)) g.phase = "restructure";
  } else if (g.phase === "restructure") {
    requireRule2(a.type === "restructure" && Array.isArray(a.org), "\u8BF7\u63D0\u4EA4\u7EC4\u7EC7\u67B6\u6784");
    requireRule2(a.org.length <= p.employees.length && a.org.every((x) => x && typeof x.id === "string" && typeof x.parent === "string"), "\u7EC4\u7EC7\u67B6\u6784\u683C\u5F0F\u9519\u8BEF");
    g.submissions[p.id] = a.org;
    if (g.players.every((p2) => g.submissions[p2.id])) reveal2(g);
  } else if (g.phase === "order") {
    requireRule2(a.type === "order" && int2(a.position, 0, g.players.length - 1) && g.chosenOrder[a.position] === null, "\u987A\u4F4D\u5DF2\u88AB\u9009\u62E9\u6216\u65E0\u6548");
    g.chosenOrder[a.position] = p.id;
    g.orderQueue.shift();
    if (!g.orderQueue.length) {
      g.order = g.chosenOrder;
      g.phase = "work";
      g.workPlayer = 0;
      g.workStep = 0;
    }
  } else if (g.phase === "work") {
    const step = WORK_STEPS2[g.workStep];
    if (a.type === "next") {
      if (step === "train") requireRule2(!p.employees.some((e) => e.virtual), "\u5E93\u5B58\u4E3A\u7A7A\u65F6\u62DB\u8058\u7684\u5458\u5DE5\u5FC5\u987B\u5728\u672C\u57F9\u8BAD\u9636\u6BB5\u664B\u5347");
      if (++g.workStep >= WORK_STEPS2.length) {
        p.salaryCredit = working3(p).filter((e) => CARDS2[e.kind].salaryCredit).reduce((n, e) => n + (CARDS2[e.kind].recruit - (p.usage[e.id] ?? 0)) * 5, 0);
        g.workStep = 0;
        if (++g.workPlayer >= g.order.length) g.phase = "dinner";
      }
    } else if (step === "recruit" && a.type === "recruit") {
      requireRule2(CARDS2[a.kind]?.entry, "\u53EA\u80FD\u76F4\u63A5\u62DB\u8058\u5165\u95E8\u5458\u5DE5");
      const recruiter = a.recruiter ?? "ceo", cap3 = recruiter === "ceo" ? 1 : CARDS2[active4(p, recruiter).kind].recruit ?? 0;
      requireRule2((p.usage[recruiter] ?? 0) < cap3, "\u62DB\u8058\u6B21\u6570\u5DF2\u7528\u5B8C");
      const virtual = g.stock[a.kind] === 0;
      requireRule2(!virtual || working3(p).some((e) => CARDS2[e.kind].train), "\u8BE5\u724C\u5E93\u5B58\u4E3A\u7A7A\uFF0C\u4E14\u6CA1\u6709\u57F9\u8BAD\u80FD\u529B");
      grant2(g, p, a.kind, { virtual });
      p.usage[recruiter] = (p.usage[recruiter] ?? 0) + 1;
      p.hiredRound = (p.hiredRound ?? 0) + 1;
      if (p.hiredRound >= 3) award3(g, p, "hire3");
      log4(g, `${p.name} \u62DB\u8058 ${CARDS2[a.kind].name}`);
    } else if (step === "train" && a.type === "train") trainEmployee2(g, p, a);
    else if (step === "campaign" && a.type === "campaign") startCampaign2(g, p, a);
    else if (step === "produce" && a.type === "produce") produce2(g, p, a);
    else if (step === "develop" && a.type === "develop") develop2(g, p, a);
    else if (step === "restaurant" && a.type === "expand") expand2(g, p, a);
    else throw new RuleError2("\u884C\u52A8\u4E0D\u5C5E\u4E8E\u5F53\u524D\u5B50\u9636\u6BB5");
  } else if (g.phase === "dinner") {
    requireRule2(a.type === "resolve", "\u8BF7\u7ED3\u7B97\u665A\u9910");
    dinner2(g);
  } else if (g.phase === "payday") {
    requireRule2(a.type === "pay" && Array.isArray(a.fire ?? []), "\u8BF7\u63D0\u4EA4\u53D1\u85AA\u9009\u62E9");
    const fire = a.fire ?? [];
    requireRule2(new Set(fire).size === fire.length, "\u4E0D\u80FD\u91CD\u590D\u89E3\u96C7");
    for (const id of fire) {
      const e = p.employees.find((e2) => e2.id === id);
      requireRule2(e, "\u5458\u5DE5\u4E0D\u5B58\u5728");
      if (e.status === "busy") {
        requireRule2(!has10(p, "billboard"), "\u6C38\u4E45\u8425\u9500\u4EBA\u5458\u4E0D\u80FD\u89E3\u96C7");
        requireRule2(wages2(g, p) > p.cash && !p.employees.some((x) => x.status !== "busy" && CARDS2[x.kind].salary > 0), "\u53EA\u6709\u5148\u89E3\u96C7\u6240\u6709\u5176\u4ED6\u5E26\u85AA\u5458\u5DE5\u540E\u4ECD\u65E0\u529B\u652F\u4ED8\uFF0C\u624D\u53EF\u5F3A\u5236\u89E3\u96C7 busy \u5458\u5DE5");
      }
      removeEmployee2(g, p, e);
    }
    requireRule2(!has10(p, "cash100") || !p.employees.some((e) => e.kind === "cfo"), "\u9996\u6B21 $100 \u540E\u5FC5\u987B\u89E3\u96C7 CFO");
    const amount = wages2(g, p);
    requireRule2(p.cash >= amount, "\u73B0\u91D1\u4E0D\u8DB3\uFF0C\u8BF7\u5148\u9009\u62E9\u89E3\u96C7\u5458\u5DE5");
    p.cash -= amount;
    g.bank += amount;
    p.lastSalary = amount;
    if (amount >= 20) award3(g, p, "salary20");
    g.ready.push(p.id);
    log4(g, `${p.name} \u652F\u4ED8\u5DE5\u8D44 $${amount}`);
    if (g.ready.length === g.players.length) {
      g.phase = "marketing";
      g.ready = [];
    }
  } else if (g.phase === "marketing") {
    requireRule2(a.type === "resolve", "\u8BF7\u7ED3\u7B97\u8425\u9500");
    marketing2(g);
  } else if (g.phase === "cleanup") {
    requireRule2(a.type === "cleanup", "\u8BF7\u9009\u62E9\u4FDD\u7559\u5E93\u5B58");
    cleanup2(g, p, a.keep ?? {});
    g.ready.push(p.id);
    if (g.ready.length === g.players.length) {
      for (const p2 of g.players) p2.hiredRound = 0;
      finishRound2(g);
    }
  }
  for (const player8 of g.players) requireRule2(virtualTrainingFeasible2(g, player8), "\u7A7A\u724C\u5806\u62DB\u8058\u5FC5\u987B\u4FDD\u7559\u53EF\u5B8C\u6210\u7684\u5F53\u8F6E\u664B\u5347\u8DEF\u7EBF\u548C\u57F9\u8BAD\u70B9");
  return g;
}
function viewFor2(state, id) {
  const g = structuredClone(state), viewer = g.players.find((p) => p.id === id);
  g.pendingPlayers = actorIds2(state);
  const seeReserves = state.breaks > 0 || viewer && has10(viewer, "cash20");
  for (const p of g.players) {
    if (p.id !== id && !seeReserves) delete p.reserve;
    if (g.phase === "restructure") {
      delete p.org;
      for (const e of p.employees) if (e.status !== "busy") e.status = "available";
    }
    if (p.id !== id) delete p.trained;
  }
  g.submitted = Object.keys(g.submissions ?? {});
  delete g.submissions;
  return g;
}

// engine/fcm12-qualified/engine/ai-planning-budget.mjs
var active5 = null;
var PlanningBudgetExceeded = class extends Error {
  constructor() {
    super("Planning computation budget exhausted");
    this.name = "PlanningBudgetExceeded";
  }
};
var isPlanningBudgetExceeded = (e) => e instanceof PlanningBudgetExceeded;
function rethrowPlanningBudget(e) {
  if (isPlanningBudgetExceeded(e)) throw e;
}
function planningCheckpoint() {
  for (let scope = active5; scope; scope = scope.parent) if (scope.clock() >= scope.deadline) throw new PlanningBudgetExceeded();
}
function withPlanningBudget(scope, compute) {
  const parent = active5, previous = scope.parent;
  scope.parent = parent;
  active5 = scope;
  try {
    return compute();
  } finally {
    active5 = parent;
    scope.parent = previous;
  }
}
function setPlanningRoot(state, id) {
  if (active5) active5.root = { state, id };
}
function noteCompletedCandidate(state, id, action, score4) {
  if (!active5?.root || active5.root.state !== state || active5.root.id !== id || !Number.isFinite(score4)) return;
  if (!active5.best || score4 > active5.best.score) active5.best = { action, score: score4 };
}

// engine/fcm12-qualified/engine/ai-kitchen.mjs
function kitchenActions2(g, id) {
  if (g.phase !== "work" || WORK_STEPS2[g.workStep] !== "produce") return null;
  const p = g.players.find((p2) => p2.id === id);
  const pending = p.employees.filter((e2) => e2.status === "work" && CARDS2[e2.kind].produce && !p.usage?.[e2.id]);
  const e = pending.find((e2) => CARDS2[e2.kind].product) ?? pending[0];
  if (!e) return null;
  const product = CARDS2[e.kind].product;
  return (product ? [product] : ["burger", "pizza"]).map((product2) => ({ type: "produce", employee: e.id, product: product2 }));
}

// engine/fcm12-qualified/engine/ai-basic.mjs
var has11 = (p, k2) => p.milestones[k2] !== void 0;
var count2 = (p, k2) => p.employees.filter((e) => e.kind === k2).length;
var active6 = (p) => p.employees.filter((e) => e.status === "work");
function autoOrg2(g, p) {
  const available = p.employees.filter((e) => !["busy"].includes(e.status));
  const managers = available.filter((e) => CARDS2[e.kind].slots).sort((a, b) => CARDS2[b.kind].slots - CARDS2[a.kind].slots).slice(0, g.ceoSlots);
  const importance = (e) => ({ trainer: 110, guru: 115, coach: 113, marketing_trainee: 100, campaign_manager: 99, brand_manager: 98, brand_director: 97, burger_cook: 90, pizza_cook: 89, burger_chef: 100, pizza_chef: 99, errand_boy: 75, waitress: 65, recruiting_girl: 60, pricing_manager: 40, discount_manager: 42, luxuries_manager: 10 })[e.kind] ?? 50;
  const rest = available.filter((e) => !CARDS2[e.kind].slots).sort((a, b) => importance(b) - importance(a) || a.id.localeCompare(b.id));
  const org = managers.map((e) => ({ id: e.id, parent: "ceo" }));
  let slots = [...Array(g.ceoSlots - managers.length).fill("ceo")];
  for (const e of managers) slots.push(...Array(CARDS2[e.kind].slots).fill(e.id));
  for (let i = 0; i < Math.min(slots.length, rest.length); i++) org.push({ id: rest[i].id, parent: slots[i] });
  return org;
}
function promotionPaths2(kind, depth = 3, path2 = []) {
  const out = [];
  if (depth === 0) return out;
  for (const k2 of promotions2[kind]) {
    const p = [...path2, k2];
    out.push(p, ...promotionPaths2(k2, depth - 1, p));
  }
  return out;
}
function candidateActions2(g, id) {
  const kitchen = kitchenActions2(g, id);
  if (kitchen) return kitchen;
  const p = g.players.find((p2) => p2.id === id), out = [];
  if (g.phase === "setup") return restaurantOptions2(g, p, true).map((r) => ({ type: "placeRestaurant", ...r }));
  if (g.phase === "reserve") return [100, 200, 300].map((value2) => ({ type: "reserve", value: value2 }));
  if (g.phase === "restructure") return [{ type: "restructure", org: autoOrg2(g, p) }, { type: "restructure", org: [] }];
  if (g.phase === "order") return g.chosenOrder.flatMap((v, position) => v === null ? [{ type: "order", position }] : []);
  if (["dinner", "marketing"].includes(g.phase)) return [{ type: "resolve" }];
  if (g.phase === "cleanup") {
    const keep = {};
    let n = 0;
    if (has11(p, "freezer") && p.milestones.freezer < g.round) for (const k2 of PRODUCTS2) {
      keep[k2] = Math.min(p.inventory[k2], 10 - n);
      n += keep[k2];
    }
    return [{ type: "cleanup", keep }];
  }
  if (g.phase === "payday") {
    const copy = structuredClone(p), fire = [];
    for (const e of [...copy.employees].sort((a, b) => CARDS2[b.kind].salary - CARDS2[a.kind].salary)) {
      if (e.kind === "cfo" && has11(copy, "cash100") || wages2(g, copy) > copy.cash && e.status !== "busy" && CARDS2[e.kind].salary > 0) {
        fire.push(e.id);
        copy.employees = copy.employees.filter((x) => x.id !== e.id);
      }
    }
    for (const e of [...copy.employees]) if (e.status === "busy" && wages2(g, copy) > copy.cash) {
      fire.push(e.id);
      copy.employees = copy.employees.filter((x) => x.id !== e.id);
    }
    return [{ type: "pay", fire }];
  }
  if (g.phase !== "work") return [];
  const step = WORK_STEPS2[g.workStep];
  if (step === "recruit") {
    const recruiters = [{ id: "ceo", cap: 1 }, ...active6(p).filter((e) => CARDS2[e.kind].recruit).map((e) => ({ id: e.id, cap: CARDS2[e.kind].recruit }))];
    const canTrainVirtual = active6(p).some((e) => CARDS2[e.kind].train && (p.usage[e.id] ?? 0) < CARDS2[e.kind].train);
    for (const r of recruiters) if ((p.usage[r.id] ?? 0) < r.cap) {
      for (const [kind, c3] of Object.entries(CARDS2)) if (c3.entry && (g.stock[kind] > 0 || canTrainVirtual)) out.push({ type: "recruit", kind, recruiter: r.id });
    }
  } else if (step === "train") {
    for (const e of p.employees.filter((e2) => e2.status === "beach")) for (const t3 of active6(p).filter((t4) => CARDS2[t4.kind].train)) {
      const n = CARDS2[t3.kind].train - (p.usage[t3.id] ?? 0);
      for (const path2 of promotionPaths2(e.kind, n)) out.push({ type: "train", employee: e.id, path: path2, trainers: Array(path2.length).fill(t3.id) });
    }
  } else if (step === "campaign") {
    for (const e of active6(p).filter((e2) => CARDS2[e2.kind].marketing)) {
      const opts = campaignOptions2(g, p, e).map((o) => {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId);
        return { o, coverage: campaignHouses2(g.board, campaignShape2(m, o)).length };
      }).sort((a, b) => b.coverage - a.coverage).slice(0, 12);
      for (const { o } of opts) for (const product of PRODUCTS2) out.push({ type: "campaign", employee: e.id, ...o, product, duration: CARDS2[e.kind].duration });
    }
  } else if (step === "produce") for (const e of active6(p).filter((e2) => !p.usage[e2.id])) {
    const c3 = CARDS2[e.kind];
    if (c3.produce) for (const product of c3.product ? [c3.product] : ["burger", "pizza"]) out.push({ type: "produce", employee: e.id, product });
    else if (e.kind === "errand_boy") for (const product of ["beer", "soda", "lemonade"]) out.push({ type: "produce", employee: e.id, product });
  }
  out.push({ type: "next" });
  return out;
}
function score2(g, p, a) {
  if (a.type === "placeRestaurant") return -g.board.houses.reduce((n, h) => n + Math.min(10, chainDistance2({ ...g, players: g.players.map((o) => o.id === p.id ? { ...p, restaurants: [{ ...a, open: true }] } : o) }, { ...p, restaurants: [{ ...a, open: true }] }, h.cells)), 0);
  if (a.type === "reserve") return a.value === 200 ? 100 : 0;
  if (a.type === "restructure") return a.org.length * 10;
  if (a.type === "order") return -a.position;
  if (a.type === "recruit") {
    let desired;
    if (!count2(p, "trainer") && !has11(p, "train")) desired = "trainer";
    else if (!p.employees.some((e) => CARDS2[e.kind].produce)) desired = "kitchen_trainee";
    else if (!p.employees.some((e) => CARDS2[e.kind].marketing)) desired = "marketing_trainee";
    else if (p.employees.length > 3 && !p.employees.some((e) => CARDS2[e.kind].slots)) desired = "management_trainee";
    else if (!count2(p, "errand_boy")) desired = "errand_boy";
    else if (!count2(p, "waitress")) desired = "waitress";
    else if (p.employees.filter((e) => CARDS2[e.kind].slots).length < 2 && p.employees.length > 5) desired = "management_trainee";
    else if (!count2(p, "kitchen_trainee") && !p.employees.some((e) => e.kind === "pizza_cook")) desired = "kitchen_trainee";
    else desired = "waitress";
    return a.kind === desired ? 100 : 5 - count2(p, a.kind) * 10;
  }
  if (a.type === "train") {
    const final = a.path.at(-1), source = p.employees.find((e) => e.id === a.employee).kind;
    if (final === "burger_cook" && !count2(p, "burger_cook")) return 95;
    if (final === "pizza_cook" && !count2(p, "pizza_cook") && p.cash >= 10) return 90;
    if (["junior_vp", "vice_president", "senior_vp"].includes(final) && p.employees.length > 5) return 70;
    if (["burger_chef", "pizza_chef"].includes(final) && p.cash > 30) return 65;
    if (CARDS2[final].group === "marketing" && p.cash > 40) return 50;
    if (source === "management_trainee" && final === "new_business_developer") return -20;
    return -10;
  }
  if (a.type === "campaign") {
    const capable = p.employees.reduce((n, e) => n + (CARDS2[e.kind].product === a.product ? CARDS2[e.kind].produce : e.kind === "kitchen_trainee" && ["burger", "pizza"].includes(a.product) ? 1 : e.kind === "errand_boy" && !["burger", "pizza"].includes(a.product) ? 2 : 0), 0);
    const m = g.marketingSupply.find((m2) => m2.id === a.tileId), cm = campaignShape2(m, a), houses = campaignHouses2(g.board, cm);
    return capable ? 30 + Math.min(capable, houses.length) * 7 - houses.reduce((n, h) => n + Math.min(8, chainDistance2(g, p, h.cells)), 0) : -20;
  }
  if (a.type === "produce") {
    const demand = g.board.houses.reduce((n, h) => n + h.demand.filter((k2) => k2 === a.product).length, 0);
    return 30 + demand * 8 - p.inventory[a.product];
  }
  if (a.type === "next") return 0;
  return 10;
}
function chooseAction2(observation, id, level = "normal") {
  const profile = LEVELS2[level];
  if (!profile?.available) throw new Error("\u8BE5 AI \u6863\u4F4D\u5C1A\u672A\u5B9E\u73B0");
  const p = observation.players.find((p2) => p2.id === id);
  const g = structuredClone(observation);
  g.submissions = {};
  if (g.phase === "restructure") {
    for (const q of g.players) for (const e of q.employees) if (e.status === "available") e.status = "beach";
  }
  const candidates = candidateActions2(g, id), scored = [];
  for (const a of candidates) {
    try {
      applyAction2(g, id, a);
      scored.push({ a, value: score2(g, p, a) });
    } catch {
    }
  }
  if (!scored.length) throw new Error(`AI \u65E0\u5408\u6CD5\u5019\u9009\uFF1A${g.phase}`);
  if (level === "easy") {
    if (g.phase === "work" && WORK_STEPS2[g.workStep] === "train") return scored.find((x) => x.a.type === "next")?.a ?? scored[0].a;
    if (g.phase === "reserve") return scored.find((x) => x.a.value === 100).a;
    if (g.phase === "setup") return scored[(g.round + g.order.indexOf(id) * 7) % scored.length].a;
  }
  scored.sort((a, b) => b.value - a.value);
  return scored[0].a;
}

// engine/fcm12-qualified/engine/ai-market.mjs
var distances3 = /* @__PURE__ */ new Map();
var geometries2 = /* @__PURE__ */ new WeakMap();
var markets2 = /* @__PURE__ */ new WeakMap();
var sceneCache2 = /* @__PURE__ */ new WeakMap();
function distance3(g, p, cells) {
  planningCheckpoint();
  let geometry = geometries2.get(g.board);
  if (!geometry) {
    geometry = [g.board.width, g.board.height, g.board.roads.join(";"), g.board.bridges?.join(";"), JSON.stringify(g.board.tiles ?? [])].join("/");
    geometries2.set(g.board, geometry);
  }
  const entry = p.restaurants.filter((r) => r.open).flatMap((r) => entrances2(p, r)), key3 = geometry + "|" + JSON.stringify(entry) + "|" + JSON.stringify(cells);
  if (distances3.has(key3)) return distances3.get(key3);
  const d = chainDistance2(g, p, cells);
  if (distances3.size > 12e3) distances3.clear();
  distances3.set(key3, d);
  return d;
}
var zeros2 = () => Object.fromEntries(PRODUCTS2.map((k2) => [k2, 0]));
var has12 = (p, k2) => p.milestones[k2] !== void 0;
function capacity3(p, employees) {
  planningCheckpoint();
  const fixed = zeros2();
  let food = 0, drink = 0;
  for (const e of employees) {
    if (e.virtual || e.status === "busy") continue;
    const c3 = CARDS2[e.kind];
    if (c3.product) fixed[c3.product] += c3.produce;
    else if (c3.produce) food += c3.produce;
    else if (e.kind === "errand_boy") drink += has12(p, "errand") ? 2 : 1;
    else if (c3.drinks) for (const k2 of ["beer", "soda", "lemonade"]) fixed[k2] += c3.drinks + (has12(p, "errand") ? 1 : 0);
  }
  return { fixed, food, drink };
}
var needs2 = (h) => {
  const n = zeros2();
  for (const k2 of h.demand) n[k2]++;
  return n;
};
function covers2(s, n) {
  planningCheckpoint();
  return Math.max(0, n.burger - s.fixed.burger) + Math.max(0, n.pizza - s.fixed.pizza) <= s.food && ["beer", "soda", "lemonade"].reduce((v, k2) => v + Math.max(0, n[k2] - s.fixed[k2]), 0) <= s.drink;
}
function consume2(s, n) {
  planningCheckpoint();
  for (const k2 of PRODUCTS2) {
    const used = Math.min(n[k2], s.fixed[k2]);
    s.fixed[k2] -= used;
    if (k2 === "burger" || k2 === "pizza") s.food -= n[k2] - used;
    else s.drink -= n[k2] - used;
  }
}
function scenes3(g) {
  planningCheckpoint();
  if (sceneCache2.has(g)) return sceneCache2.get(g);
  const result = [{ houses: g.board.houses, weight: 1 }];
  if (g.campaigns.length && !["cleanup", "finished", "setup", "reserve"].includes(g.phase)) for (const cleared of [false, true]) {
    const copy = structuredClone(g);
    copy.log = [];
    if (cleared) copy.board.houses.forEach((h) => {
      h.demand = [];
    });
    marketing2(copy);
    result.push({ houses: copy.board.houses, weight: cleared ? 0.65 : 0.35 });
  }
  sceneCache2.set(g, result);
  return result;
}
function saleValue2(p, h, unitPrice) {
  planningCheckpoint();
  return h.demand.reduce((n, k2) => n + unitPrice * (h.garden ? 2 : 1) + (has12(p, ["burger", "pizza"].includes(k2) ? `${k2}_marketed` : "drink_marketed") ? 5 : 0), 0);
}
function rivalCost2(g, p, h) {
  planningCheckpoint();
  const n = needs2(h);
  return Math.min(...g.players.filter((o) => o.id !== p.id && covers2(capacity3(o, o.employees), n)).map((o) => distance3(g, o, h.cells) + price2(o) + (g.order.indexOf(o.id) < g.order.indexOf(p.id) ? -0.01 : 0)));
}
function campaignRivalCost2(g, p, h, product) {
  planningCheckpoint();
  const demand = h.demand.length < (h.garden ? 5 : 3) ? [...h.demand, product] : h.demand;
  return rivalCost2(g, p, { ...h, demand });
}
function foodInvestmentScore2(g, p, product) {
  planningCheckpoint();
  const marketed = `${product}_marketed`, produced = `${product}_produced`;
  const marketers = p.employees.filter((e) => CARDS2[e.kind].marketing && e.status !== "busy");
  const ownAds = g.campaigns.some((m) => m.owner === p.id && m.product === product);
  let count3 = 0, competition = 0;
  for (const h of g.board.houses) {
    const d = distance3(g, p, h.cells);
    if (!Number.isFinite(d)) continue;
    if (!ownAds && !h.demand.includes(product) && !marketers.some((e) => d <= CARDS2[e.kind].range)) continue;
    count3++;
    const menu = { ...h, demand: [...h.demand.slice(0, (h.garden ? 5 : 3) - 1), product] }, n = needs2(menu);
    for (const o of g.players.filter((o2) => o2.id !== p.id)) {
      const gap = price2(o) + distance3(g, o, h.cells) - price2(p) - d;
      if (gap > 1 || !covers2(capacity3(o, o.employees), n)) continue;
      competition += ((gap <= 0 ? 8 : 3) + (has12(o, marketed) && !has12(p, marketed) ? 6 : 0)) / Math.max(1, g.players.length - 1);
    }
  }
  if (!count3) return 0;
  const marketingValue = has12(p, marketed) ? 15 : !g.closed[marketed] && marketers.length ? 10 : 0;
  const productionValue = !has12(p, produced) && !g.closed[produced] && g.stock[`${product}_cook`] > 0 ? 8 : 0;
  return marketingValue + productionValue - Math.min(24, competition / count3);
}
function marketContext2(g, id) {
  planningCheckpoint();
  let byPlayer = markets2.get(g);
  if (!byPlayer) {
    byPlayer = /* @__PURE__ */ new Map();
    markets2.set(g, byPlayer);
  }
  if (byPlayer.has(id)) return byPlayer.get(id);
  const p = g.players.find((p2) => p2.id === id), supply = capacity3(p, p.employees), demand = zeros2(), rows2 = [];
  let blockedValue = 0, menuGap = 0;
  for (const scene of scenes3(g)) {
    const amounts = zeros2(), houses = [];
    for (const h of scene.houses) {
      if (!h.demand.length) continue;
      const d = distance3(g, p, h.cells);
      if (!Number.isFinite(d)) continue;
      const rival = rivalCost2(g, p, h), gap = price2(p) + d - rival;
      if (gap > 3 || saleValue2(p, h, price2(p)) <= 0) continue;
      const n = needs2(h);
      for (const k2 of PRODUCTS2) amounts[k2] += n[k2];
      houses.push({ h, n, d, rival });
      if (!covers2(supply, n)) menuGap = Math.max(menuGap, h.demand.length);
      else if (gap > 0) blockedValue += saleValue2(p, h, price2(p)) * scene.weight;
    }
    for (const k2 of PRODUCTS2) demand[k2] = Math.max(demand[k2], amounts[k2]);
    rows2.push({ houses, weight: scene.weight });
  }
  const deficits = Object.fromEntries(PRODUCTS2.map((k2) => [k2, Math.max(0, demand[k2] - supply.fixed[k2] - (["burger", "pizza"].includes(k2) ? supply.food : supply.drink))]));
  menuGap = Math.max(menuGap, ...Object.values(deficits));
  const context = { demand, deficits, rows: rows2, menuGap, blockedValue };
  byPlayer.set(id, context);
  return context;
}
function opportunity2(g, p, employees, ctx, unitPrice = price2(p)) {
  planningCheckpoint();
  let value2 = 0, totalWeight = 0;
  for (const scene of ctx.rows) {
    const s = capacity3(p, employees);
    let money = 0;
    for (const row of scene.houses) {
      if (!covers2(s, row.n)) continue;
      const gap = unitPrice + row.d - row.rival;
      const chance = gap <= 0 ? 1 : gap <= 3 ? Math.max(0.1, 0.5 - gap * 0.12) : 0;
      if (chance > 0) {
        money += saleValue2(p, row.h, unitPrice) * chance;
        consume2(s, row.n);
      }
    }
    value2 += money * scene.weight;
    totalWeight += scene.weight;
  }
  return totalWeight ? value2 / totalWeight : 0;
}
function marketAssetValue2(g, p) {
  planningCheckpoint();
  return opportunity2(g, p, p.employees, marketContext2(g, p.id));
}
function marketActionScore2(g, p, a, ctx = marketContext2(g, p.id)) {
  planningCheckpoint();
  if (!ctx.rows.some((r) => r.houses.length)) return 0;
  let after, delta = 0, before = p.employees;
  if (a.type === "recruit") {
    after = [...before, { kind: a.kind, status: "beach" }];
    delta = CARDS2[a.kind].price ?? 0;
  } else if (a.type === "train") {
    const from = before.find((e) => e.id === a.employee);
    after = before.map((e) => e.id === a.employee ? { ...e, kind: a.path.at(-1) } : e);
    delta = (CARDS2[a.path.at(-1)].price ?? 0) - (CARDS2[from.kind].price ?? 0);
  } else if (a.type === "restructure") {
    before = p.employees.filter((e) => e.status === "work");
    const ids = new Set(a.org.map((x) => x.id));
    after = p.employees.filter((e) => ids.has(e.id));
    delta = 10 + (has12(p, "lower") ? -1 : 0) + after.reduce((n, e) => n + (CARDS2[e.kind].price ?? 0), 0) - price2(p);
  } else return 0;
  const oldCap = capacity3(p, before), newCap = capacity3(p, after);
  let score4 = (opportunity2(g, p, after, ctx, price2(p) + delta) - opportunity2(g, p, before, ctx)) * 1.6;
  for (const k2 of PRODUCTS2) {
    const old = oldCap.fixed[k2] + (["burger", "pizza"].includes(k2) ? oldCap.food : oldCap.drink), now = newCap.fixed[k2] + (["burger", "pizza"].includes(k2) ? newCap.food : newCap.drink);
    score4 += (Math.min(ctx.demand[k2], now) - Math.min(ctx.demand[k2], old)) * 9;
    if (a.type !== "restructure" && ctx.demand[k2] > 0 && old === 0 && now > 0) score4 += 70;
  }
  if (a.type === "restructure" && ctx.menuGap > 0) {
    const teachers = after.filter((e) => CARDS2[e.kind].train);
    if (teachers.length) for (const e of p.employees.filter((e2) => !after.includes(e2) && e2.status !== "busy")) {
      if (e.kind === "kitchen_trainee" && (ctx.deficits.pizza || ctx.deficits.burger) || e.kind === "pizza_cook" && ctx.deficits.pizza || e.kind === "burger_cook" && ctx.deficits.burger) score4 += 25;
    }
  }
  if ((a.type === "recruit" || a.type === "train") && ctx.menuGap > 0 && score4 <= 0) score4 -= 30;
  return score4;
}

// engine/fcm12-qualified/engine/ai-sales.mjs
var has13 = (p, k2) => p.milestones[k2] !== void 0;
var active7 = (p) => p.employees.filter((e) => e.status === "work");
var needed2 = (h) => Object.fromEntries(PRODUCTS2.map((k2) => [k2, h.demand.filter((x) => x === k2).length]));
var routeCache2 = /* @__PURE__ */ new Map();
var stockCache2 = /* @__PURE__ */ new WeakMap();
function drinkChoices2(g, p, e) {
  planningCheckpoint();
  const signature4 = JSON.stringify([g.board.width, g.board.height, g.board.roads, g.board.bridges, g.board.tiles, g.board.drinks, p.restaurants, p.restaurants.map((r) => entrances2(p, r)), e.kind, has13(p, "cart"), has13(p, "errand"), PRODUCTS2.map((k2) => g.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0))]);
  if (routeCache2.has(signature4)) return routeCache2.get(signature4);
  const c3 = CARDS2[e.kind], choices = buyerRoutes2(g, p, e, 8).map((a) => {
    const sources = g.board.drinks.filter((d) => a.route.some((v) => c3.flight ? key2(tile2([d.x, d.y])) === key2(v) : adjacent2(v).some((q) => key2(q) === key2([d.x, d.y]))));
    return Object.fromEntries(PRODUCTS2.map((k2) => [k2, sources.filter((d) => d.product === k2).length * (c3.drinks + (has13(p, "errand") ? 1 : 0))]));
  });
  if (routeCache2.size > 600) routeCache2.clear();
  routeCache2.set(signature4, choices);
  return choices;
}
function menuPotential2(menus, stock) {
  planningCheckpoint();
  let score4 = 0;
  for (const { h, n } of menus) {
    const fraction = PRODUCTS2.reduce((v, k2) => v + Math.min(stock[k2], n[k2]), 0) / h.demand.length, complete = PRODUCTS2.every((k2) => stock[k2] >= n[k2]);
    score4 += (complete ? 2 : 0.35 * fraction) * h.demand.length * (h.garden ? 2 : 1);
  }
  return score4;
}
function productionStocks2(g, p, { width = 12 } = {}) {
  planningCheckpoint();
  let cache3 = stockCache2.get(g.board);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    stockCache2.set(g.board, cache3);
  }
  const signature4 = JSON.stringify([g.board.houses, g.board.drinks, p.inventory, p.restaurants, p.restaurants.map((r) => entrances2(p, r)), p.employees.filter((e) => e.status === "work").map((e) => [e.id, e.kind, !!p.usage?.[e.id]]), has13(p, "errand"), has13(p, "cart"), width]);
  if (cache3.has(signature4)) return cache3.get(signature4);
  const menus = g.board.houses.filter((h) => h.demand.length && Number.isFinite(distance3(g, p, h.cells))).map((h) => ({ h, n: needed2(h) }));
  let rows2 = [{ ...p.inventory }];
  const workers = active7(p).filter((e) => !p.usage?.[e.id]);
  workers.sort((a, b) => Number(!!CARDS2[b.kind].product) - Number(!!CARDS2[a.kind].product));
  for (const e of workers) {
    const c3 = CARDS2[e.kind];
    let choices = [];
    if (c3.produce) choices = (c3.product ? [c3.product] : ["burger", "pizza"]).map((k2) => ({ [k2]: c3.produce }));
    else if (e.kind === "errand_boy") choices = ["soda", "beer", "lemonade"].map((k2) => ({ [k2]: has13(p, "errand") ? 2 : 1 }));
    else if (c3.drinks) choices = drinkChoices2(g, p, e);
    if (!choices.length) continue;
    const unique3 = /* @__PURE__ */ new Map();
    for (const stock of rows2) for (const added of choices) {
      const next2 = Object.fromEntries(PRODUCTS2.map((k2) => [k2, stock[k2] + (added[k2] ?? 0)]));
      unique3.set(PRODUCTS2.map((k2) => next2[k2]).join(","), next2);
    }
    rows2 = [...unique3.values()].sort((a, b) => menuPotential2(menus, b) - menuPotential2(menus, a)).slice(0, width);
  }
  rows2 = Object.freeze(rows2.map((row) => Object.freeze(row)));
  if (cache3.size > 400) cache3.clear();
  cache3.set(signature4, rows2);
  return rows2;
}
function saleScene2(g) {
  planningCheckpoint();
  const players = g.players.map((p) => ({ p, unitPrice: price2(p), wait: active7(p).filter((e) => e.kind === "waitress").length, order: g.order.indexOf(p.id) }));
  return [...g.board.houses].sort((a, b) => a.id - b.id).filter((h) => h.demand.length).map((h) => ({ h, n: needed2(h), offers: players.map((row) => ({ ...row, d: distance3(g, row.p, h.cells) })).filter((x) => Number.isFinite(x.d)).sort((a, b) => a.unitPrice + a.d - b.unitPrice - b.d || b.wait - a.wait || a.order - b.order) }));
}
function salesOutcome2(g, input, scene = saleScene2(g)) {
  planningCheckpoint();
  const stocks = Object.fromEntries(g.players.map((p) => [p.id, { ...input[p.id] }])), money = Object.fromEntries(g.players.map((p) => [p.id, 0])), served = [];
  for (const { h, n, offers } of scene) {
    const winner2 = offers.find(({ p }) => PRODUCTS2.every((k2) => stocks[p.id][k2] >= n[k2]));
    if (winner2) {
      const { p, unitPrice } = winner2;
      served.push({ houseId: h.id, playerId: p.id });
      for (const k2 of h.demand) {
        stocks[p.id][k2]--;
        money[p.id] += unitPrice * (h.garden ? 2 : 1) + (has13(p, ["burger", "pizza"].includes(k2) ? `${k2}_marketed` : "drink_marketed") ? 5 : 0);
      }
    }
  }
  for (const p of g.players) {
    money[p.id] += active7(p).filter((e) => e.kind === "waitress").length * (has13(p, "waitress") ? 5 : 3);
    if (active7(p).some((e) => e.kind === "cfo") || has13(p, "cash100") && p.milestones.cash100 < g.round) money[p.id] += Math.ceil(money[p.id] * 0.5);
  }
  return { money, stocks, served };
}
function salesFromStocks2(g, input, scene = saleScene2(g)) {
  planningCheckpoint();
  return salesOutcome2(g, input, scene).money;
}
function forecastOutcome2(g, { produce: produce3 = true } = {}) {
  planningCheckpoint();
  if (!produce3) return salesOutcome2(g, Object.fromEntries(g.players.map((p) => [p.id, p.inventory])));
  const choices = Object.fromEntries(g.players.map((p) => [p.id, productionStocks2(g, p)])), stocks = Object.fromEntries(g.players.map((p) => [p.id, choices[p.id][0]])), scene = saleScene2(g);
  for (const id of g.order) {
    let best = stocks[id], value2 = -Infinity;
    for (const option of choices[id]) {
      const income3 = salesFromStocks2(g, { ...stocks, [id]: option }, scene), score4 = income3[id];
      if (score4 > value2) {
        best = option;
        value2 = score4;
      }
    }
    stocks[id] = best;
  }
  return salesOutcome2(g, stocks, scene);
}
function forecast2(g, options) {
  planningCheckpoint();
  return forecastOutcome2(g, options).money;
}

// engine/fcm12-qualified/engine/ai-schedules.mjs
var has14 = (p, k2) => p.milestones[k2] !== void 0;
function revenueOrganizations2(g, p, seeds, { budget = 100, width = 6 } = {}) {
  const available = p.employees.filter((e) => e.status !== "busy" && !e.virtual), staff = available.filter((e) => !CARDS2[e.kind].slots), managerSets = /* @__PURE__ */ new Map();
  for (const seed2 of seeds) {
    const ids = seed2.org.filter((x) => available.some((e) => e.id === x.id && CARDS2[e.kind].slots)).map((x) => x.id).sort();
    managerSets.set(ids.join(","), ids);
  }
  const layout = (managers, ids) => {
    const org = managers.map((id) => ({ id, parent: "ceo" })), slots = Array(Math.max(0, g.ceoSlots - managers.length)).fill("ceo");
    for (const id of managers) slots.push(...Array(CARDS2[p.employees.find((e) => e.id === id).kind].slots).fill(id));
    ids.forEach((id, i) => {
      if (i < slots.length) org.push({ id, parent: slots[i] });
    });
    return org;
  };
  const memo = /* @__PURE__ */ new Map();
  const score4 = (org) => {
    const key3 = JSON.stringify([...org].sort((a, b) => a.id.localeCompare(b.id)));
    if (memo.has(key3)) return memo.get(key3);
    if (memo.size >= budget || !validateOrg2(g, p, org).valid) return null;
    const ids = new Set(org.map((x) => x.id)), copy = { ...p, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" })) };
    const income3 = forecast2({ ...g, players: g.players.map((o) => o.id === p.id ? copy : o) }), on = copy.employees.filter((e) => e.status === "work");
    let future = 0;
    for (const e of on) {
      const c3 = CARDS2[e.kind];
      if (c3.train) {
        const trainees = copy.employees.filter((t3) => t3.status === "beach" && promotions2[t3.kind].length);
        future += trainees.length ? (has14(p, "train") ? 3 : 14) + c3.train * 2 : -8;
      }
      if (c3.recruit) future += Math.max(0, 6 - g.round) * c3.recruit * 1.5;
    }
    const row = { type: "restructure", org, score: income3[p.id] + future };
    memo.set(key3, row);
    return row;
  };
  let beam = seeds.map((s) => score4(s.org)).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, width);
  for (const managers of [...managerSets.values()].slice(0, 4)) {
    const capacity5 = g.ceoSlots - managers.length + managers.reduce((n, id) => n + CARDS2[p.employees.find((e) => e.id === id).kind].slots, 0);
    const relevant = staff.filter((e) => CARDS2[e.kind].produce || CARDS2[e.kind].drinks || CARDS2[e.kind].price).slice(0, 14);
    for (let i = 0; i < relevant.length; i++) for (let j = i + 1; j < relevant.length; j++) {
      const ids = [relevant[i].id, relevant[j].id];
      for (const e of staff.filter((e2) => e2.kind === "waitress")) if (ids.length < capacity5) ids.push(e.id);
      const row = score4(layout(managers, ids));
      if (row) beam.push(row);
    }
  }
  beam = beam.sort((a, b) => b.score - a.score).slice(0, width);
  for (let depth = 0; depth < 3 && memo.size < budget; depth++) {
    const next2 = [...beam];
    for (const row of beam) {
      const managers = row.org.filter((x) => CARDS2[p.employees.find((e) => e.id === x.id).kind].slots).map((x) => x.id), ids = row.org.filter((x) => !managers.includes(x.id)).map((x) => x.id), capacity5 = g.ceoSlots - managers.length + managers.reduce((n, id) => n + CARDS2[p.employees.find((e) => e.id === id).kind].slots, 0);
      for (const e of staff.filter((e2) => !ids.includes(e2.id))) {
        const sets = ids.length < capacity5 ? [[...ids, e.id]] : ids.map((id) => ids.map((v) => v === id ? e.id : v));
        for (const chosen of sets) {
          const candidate = score4(layout(managers, chosen));
          if (candidate) next2.push(candidate);
        }
      }
      for (const id of ids) {
        const candidate = score4(layout(managers, ids.filter((v) => v !== id)));
        if (candidate) next2.push(candidate);
      }
    }
    beam = [...new Map(next2.map((r) => [JSON.stringify(r.org), r])).values()].sort((a, b) => b.score - a.score).slice(0, width);
  }
  return [...memo.values()].sort((a, b) => b.score - a.score).slice(0, 8).map(({ score: score5, ...a }) => a);
}

// engine/fcm12-qualified/engine/ai-payroll.mjs
var scenes4 = /* @__PURE__ */ new WeakMap();
var values2 = /* @__PURE__ */ new WeakMap();
var cashFlowTrouble2 = (g, p) => g.round >= 8 && wages2(g, p) > (p.lastIncome ?? 0);
function payrollIncome2(g, p) {
  let future = scenes4.get(g);
  if (!future) {
    future = structuredClone(g);
    future.log = [];
    marketing2(future);
    future.phase = "restructure";
    future.round = g.round + 1;
    future.players.forEach((o) => {
      o.usage = {};
      o.inventory = emptyInventory2();
    });
    scenes4.set(g, future);
  }
  let cache3 = values2.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    values2.set(g, cache3);
  }
  const key3 = p.id + ":" + p.employees.map((e) => e.id).sort().join(",");
  if (cache3.has(key3)) return cache3.get(key3);
  const own3 = { ...p, usage: {}, inventory: emptyInventory2() }, state = { ...future, players: future.players.map((o) => o.id === p.id ? own3 : o) }, seeds = organizationCandidates2(state, own3);
  const candidates = [...seeds, ...revenueOrganizations2(state, own3, seeds, { budget: 40, width: 4 })];
  let best = 0;
  for (const a of candidates) {
    const ids = new Set(a.org.map((x) => x.id)), staff = own3.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" }));
    const income3 = forecast2({ ...state, players: state.players.map((o) => o.id === p.id ? { ...own3, employees: staff } : o) })[p.id];
    best = Math.max(best, income3);
  }
  cache3.set(key3, best);
  return best;
}
function retrenchmentGroups2(g, p) {
  if (!cashFlowTrouble2(g, p)) return [];
  const paid = p.employees.filter((e) => e.status !== "busy" && CARDS2[e.kind].salary > 0);
  return [paid.filter((e) => e.status === "beach").map((e) => e.id), paid.filter((e) => CARDS2[e.kind].train || CARDS2[e.kind].recruit).map((e) => e.id), paid.map((e) => e.id)].filter((ids) => ids.length);
}

// engine/fcm12-qualified/engine/ai-economy.mjs
var has15 = (p, k2) => p.milestones[k2] !== void 0;
var beforeDinner2 = (g) => ["restructure", "order", "work", "dinner"].includes(g.phase);
var worldsCache2 = /* @__PURE__ */ new WeakMap();
var cycleCache2 = /* @__PURE__ */ new WeakMap();
var orgCache2 = /* @__PURE__ */ new WeakMap();
var bonusCache2 = /* @__PURE__ */ new WeakMap();
var opponentTemplates2 = /* @__PURE__ */ new Map();
function economicView2(g, id) {
  planningCheckpoint();
  return {
    version: g.version ?? 1,
    round: g.round,
    phase: g.phase,
    seed: g.seed,
    ceoSlots: g.ceoSlots,
    nextCeoSlots: g.nextCeoSlots,
    bank: g.bank,
    breaks: g.breaks,
    stock: { ...g.stock },
    closed: { ...g.closed },
    nextId: g.nextId ?? 1,
    board: structuredClone(g.board),
    marketingSupply: structuredClone(g.marketingSupply),
    campaigns: structuredClone(g.campaigns),
    order: [...g.order],
    workStep: g.workStep,
    workPlayer: g.workPlayer,
    ready: [...g.ready ?? []],
    submissions: {},
    log: [],
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      ai: p.ai,
      cash: p.cash,
      lastIncome: p.lastIncome,
      lastSalary: p.lastSalary,
      employees: p.employees.map((e) => ({ id: e.id, kind: e.kind, status: e.status, virtual: !!e.virtual })),
      restaurants: structuredClone(p.restaurants),
      inventory: { ...p.inventory },
      milestones: { ...p.milestones },
      usage: { ...p.usage ?? {} },
      trained: p.id === id ? structuredClone(p.trained ?? {}) : {},
      salaryCredit: p.salaryCredit ?? 0,
      hiredRound: p.hiredRound ?? 0
    }))
  };
}
function companyWithOrg2(g, p, org) {
  planningCheckpoint();
  const ids = new Set(org.map((x) => x.id)), copy = { ...p, milestones: { ...p.milestones }, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : ids.has(e.id) ? "work" : "beach" })) };
  if (g.phase === "restructure") {
    copy.usage = {};
    copy.trained = {};
    copy.salaryCredit = 0;
  }
  for (const e of copy.employees.filter((e2) => e2.status === "work")) {
    const key3 = { pricing_manager: "lower", discount_manager: "lower", errand_boy: "errand", cart_operator: "cart", waitress: "waitress" }[e.kind];
    if (key3 && !has15(copy, key3) && !g.closed[key3]) copy.milestones[key3] = g.round;
  }
  return copy;
}
var replace3 = (g, p) => ({ ...g, players: g.players.map((o) => o.id === p.id ? p : o) });
var credit2 = (p) => p.employees.filter((e) => e.status === "work" && CARDS2[e.kind].salaryCredit).reduce((n, e) => n + Math.max(0, CARDS2[e.kind].recruit - (p.usage[e.id] ?? 0)) * 5, 0);
function paidWages2(g, p) {
  planningCheckpoint();
  return wages2(g, beforeDinner2(g) ? { ...p, salaryCredit: credit2(p) } : p);
}
function publicOpponentWorlds2(g, id, { memoizeTemplates = true } = {}) {
  planningCheckpoint();
  let cache3 = worldsCache2.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    worldsCache2.set(g, cache3);
  }
  if (memoizeTemplates && cache3.has(id)) return cache3.get(id);
  const base = economicView2(g, id);
  if (g.phase !== "restructure") {
    const rows2 = [{ state: base, weight: 1 }];
    cache3.set(id, rows2);
    return rows2;
  }
  const signature4 = JSON.stringify([id, base.round, base.ceoSlots, base.board, base.closed, base.campaigns, base.order, base.players.map((p) => [p.id, p.employees, p.inventory, p.restaurants, p.milestones, p.usage, p.lastIncome])]);
  let templates = memoizeTemplates ? opponentTemplates2.get(signature4) : null;
  if (!templates) {
    templates = /* @__PURE__ */ new Map();
    for (const p of base.players.filter((p2) => p2.id !== id)) {
      const opts = organizationCandidates2(base, p), rows2 = opts.map((a) => {
        const own3 = companyWithOrg2(base, p, a.org), solo = { ...base, players: base.players.map((o) => o.id === p.id ? own3 : o.id === id ? o : { ...o, employees: o.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : "beach" })) }) };
        return { a, income: forecast2(solo)[p.id] };
      }).sort((a, b) => b.income - a.income);
      templates.set(p.id, [rows2[0]?.a.org ?? [], opts[0]?.org ?? []]);
    }
    if (memoizeTemplates) {
      if (opponentTemplates2.size >= 128) opponentTemplates2.clear();
      opponentTemplates2.set(signature4, templates);
    }
  }
  const result = [0, 1].map((index) => ({ weight: index === 0 ? 0.75 : 0.25, state: { ...base, players: base.players.map((p) => p.id === id ? p : companyWithOrg2(base, p, templates.get(p.id)[index])) } }));
  if (memoizeTemplates) cache3.set(id, result);
  return result;
}
function nextRound2(state, outcome, { trackBank = false } = {}) {
  planningCheckpoint();
  const next2 = economicView2(state, "");
  if (trackBank && outcome) next2.bank -= Object.values(outcome.money).reduce((n, x) => n + x, 0);
  if (outcome) {
    const served = new Set(outcome.served.map((row) => row.houseId));
    for (const h of next2.board.houses) if (served.has(h.id)) h.demand = [];
    for (const p of next2.players) {
      p.cash += outcome.money[p.id];
      p.lastIncome = outcome.money[p.id];
      if (p.cash >= 100 && !has15(p, "cash100") && !next2.closed.cash100) p.milestones.cash100 = next2.round;
    }
  }
  if (beforeDinner2(state) || state.phase === "payday") for (const p of next2.players) {
    if (state.phase === "payday" && state.ready?.includes(p.id)) continue;
    if (beforeDinner2(state)) p.salaryCredit = credit2(p);
    const cfo = p.employees.find((e) => e.kind === "cfo");
    if (cfo && has15(p, "cash100")) removeEmployee2(next2, p, cfo);
    while (wages2(next2, p) > p.cash) {
      const paid = p.employees.filter((e2) => CARDS2[e2.kind].salary > 0 && !(CARDS2[e2.kind].group === "marketing" && has15(p, "billboard")));
      const free = paid.filter((e2) => e2.status !== "busy").sort((a, b) => Number(a.status === "work") - Number(b.status === "work") || a.id.localeCompare(b.id));
      const e = free[0] ?? (!has15(p, "billboard") ? paid[0] : null);
      if (!e) break;
      removeEmployee2(next2, p, e);
    }
    const amount = Math.min(p.cash, wages2(next2, p));
    p.cash -= amount;
    if (trackBank) {
      next2.bank += amount;
      p.lastSalary = amount;
      if (amount >= 20 && !has15(p, "salary20") && !next2.closed.salary20) p.milestones.salary20 = next2.round;
    }
  }
  if (state.phase !== "cleanup") marketing2(next2);
  for (const p of next2.players) {
    const stock = outcome?.stocks[p.id] ?? p.inventory, inventory = emptyInventory2();
    let room = has15(p, "freezer") && p.milestones.freezer < next2.round ? 10 : 0;
    const futureDemand = (k2) => next2.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0);
    for (const k2 of [...PRODUCTS2].sort((a, b) => futureDemand(b) - futureDemand(a))) {
      inventory[k2] = Math.min(room, stock[k2]);
      room -= inventory[k2];
    }
    p.inventory = inventory;
    p.usage = {};
    p.trained = {};
    p.salaryCredit = 0;
    p.restaurants = p.restaurants.map((r) => ({ ...r, open: true }));
    if (trackBank) p.hiredRound = 0;
    for (const e of p.employees) if (e.status !== "busy") e.status = "beach";
    for (const [key3, round] of Object.entries(p.milestones)) if (round === next2.round) next2.closed[key3] = true;
  }
  next2.round++;
  next2.ceoSlots = next2.nextCeoSlots ?? next2.ceoSlots;
  next2.phase = "restructure";
  next2.ready = [];
  return next2;
}
function economicHorizon2(g, outcome) {
  planningCheckpoint();
  let bank = g.bank;
  const base = Object.fromEntries(g.players.map((p) => [p.id, 0])), payments = [];
  for (const sale of outcome.served) {
    const p = g.players.find((p2) => p2.id === sale.playerId), h = g.board.houses.find((h2) => h2.id === sale.houseId);
    const value2 = h.demand.reduce((n, k2) => n + price2(p) * (h.garden ? 2 : 1) + (has15(p, ["burger", "pizza"].includes(k2) ? k2 + "_marketed" : "drink_marketed") ? 5 : 0), 0);
    base[p.id] += value2;
    payments.push(value2);
  }
  for (const id of g.order) {
    const p = g.players.find((p2) => p2.id === id), tips = p.employees.filter((e) => e.status === "work" && e.kind === "waitress").length * (has15(p, "waitress") ? 5 : 3);
    base[id] += tips;
    payments.push(tips);
  }
  for (const id of g.order) payments.push(outcome.money[id] - base[id]);
  for (const amount of payments) {
    bank -= amount;
    if (bank < 0) return { known: g.breaks >= 1, terminal: g.breaks >= 1, reserveUnknown: g.breaks === 0, bank };
  }
  return { known: true, terminal: false, reserveUnknown: false, bank };
}
function futureIncome2(g, id, width = 12) {
  planningCheckpoint();
  const p = g.players.find((p2) => p2.id === id), worlds = publicOpponentWorlds2(g, id);
  let best = { income: -Infinity, org: [], money: {} };
  for (const a of organizationCandidates2(g, p).slice(0, width)) {
    const own3 = companyWithOrg2(g, p, a.org), money = Object.fromEntries(g.players.map((o) => [o.id, 0]));
    for (const { state, weight } of worlds) {
      const values3 = forecast2(replace3(state, own3));
      for (const o of g.players) money[o.id] += values3[o.id] * weight;
    }
    if (money[id] > best.income) best = { income: money[id], org: a.org, money };
  }
  return best;
}
function actionAds2(g, id) {
  planningCheckpoint();
  const p = g.players.find((p2) => p2.id === id);
  if (!p.employees.some((e) => e.status === "work" && CARDS2[e.kind].marketing) || p.employees.some((e) => e.virtual)) return [];
  const state = { ...g, phase: "work", workStep: 2, workPlayer: g.order.indexOf(id) }, potential = { ...p, usage: {}, inventory: emptyInventory2(), employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : "work" })) };
  const stocks = productionStocks2(replace3(g, potential), potential, { width: 4 });
  const supply = Object.fromEntries(PRODUCTS2.map((k2) => [k2, Math.max(0, ...stocks.map((s) => s[k2]))]));
  const rows2 = tacticalCandidates2(state, id, { wide: false, economy: true }).filter((a) => a.type === "campaign").map((a) => {
    const tile3 = g.marketingSupply.find((m) => m.id === a.tileId), houses = campaignHouses2(g.board, campaignShape2(tile3, a));
    const coverage = houses.reduce((n, h) => n + (h.demand.length < (h.garden ? 5 : 3) ? 1 : 0.2) / (1 + distance3(g, p, h.cells)), 0);
    return { a, score: coverage * Math.min(5, supply[a.product]) + (tile3.kind === "billboard" && !has15(p, "billboard") && !g.closed.billboard ? 2 : 0) };
  }).sort((a, b) => b.score - a.score);
  const chosen = [], products = /* @__PURE__ */ new Set();
  for (const row of rows2) {
    if (products.has(row.a.product)) continue;
    chosen.push(row.a);
    products.add(row.a.product);
    if (chosen.length >= 3) break;
  }
  if (rows2[0] && !chosen.some((a) => JSON.stringify(a) === JSON.stringify(rows2[0].a))) chosen.unshift(rows2[0].a);
  return chosen.slice(0, 3);
}
function economicCycle2(g, id, { advertise = true, competitive = false, futureWidth = 12, futurePlanner = null, horizonAware = false } = {}) {
  planningCheckpoint();
  if (!Number.isSafeInteger(futureWidth) || futureWidth < 1 || futureWidth > 12) throw Error("Invalid future organization width");
  if (futurePlanner !== null && typeof futurePlanner !== "function") throw Error("Invalid economic continuation planner");
  const aware = !!futurePlanner || horizonAware;
  let cache3 = cycleCache2.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    cycleCache2.set(g, cache3);
  }
  const key3 = id + ":" + Number(advertise) + ":" + Number(competitive) + ":" + futureWidth + ":" + Number(aware);
  if (!cache3.has(key3)) cache3.set(key3, /* @__PURE__ */ new Map());
  const plans = cache3.get(key3);
  if (plans.has(futurePlanner)) return plans.get(futurePlanner);
  const templates = publicOpponentWorlds2(g, id), canAd = advertise && (g.phase === "restructure" || g.phase === "order" || g.phase === "work" && g.workStep <= 2);
  let score4 = 0, current = 0, upcoming = 0, shortfall = 0, payroll = 0, later = 0;
  const continuations = [], choices = [];
  for (const { state, weight } of templates) {
    const options = [null, ...canAd ? actionAds2(state, id) : []];
    let best = null;
    for (const action of options) {
      let scene = state;
      if (action) {
        try {
          scene = applyAction2({ ...state, phase: "work", workStep: 2, workPlayer: state.order.indexOf(id) }, id, action);
        } catch (error) {
          rethrowPlanningBudget(error);
          continue;
        }
      }
      const p = scene.players.find((p2) => p2.id === id), outcome = beforeDinner2(g) ? forecastOutcome2(scene) : null, income3 = outcome?.money[id] ?? 0;
      const total4 = outcome ? Object.values(outcome.money).reduce((n, x) => n + x, 0) : 0, horizon = aware && outcome ? economicHorizon2(scene, outcome) : null;
      const ending = horizon ? horizon.terminal : g.breaks >= 1 && beforeDinner2(g) && total4 > g.bank;
      const salary = ending && aware || ["marketing", "cleanup"].includes(g.phase) || g.phase === "payday" && g.ready?.includes(id) ? 0 : paidWages2(scene, p), gap = Math.max(0, salary - p.cash - income3);
      const stop = ending || aware && (gap > 0 || horizon?.reserveUnknown);
      const futureState = stop ? null : nextRound2(scene, outcome, { trackBank: aware });
      const futurePlan = stop ? { income: 0, money: {}, score: 0, current: 0, upcoming: 0 } : futurePlanner ? futurePlanner(futureState, id, { competitive, futureWidth, source: scene }) : futureIncome2(futureState, id, futureWidth), future = futurePlanner ? futurePlan.current : futurePlan.income;
      const rivalNow = outcome ? Math.max(0, ...scene.players.filter((o) => o.id !== id).map((o) => outcome.money[o.id] - (ending && aware ? 0 : paidWages2(scene, o)))) : 0;
      const rivalFuture = stop || futurePlanner ? 0 : Math.max(0, ...futureState.players.filter((o) => o.id !== id).map((o) => (futurePlan.money[o.id] ?? 0) - wages2(futureState, o)));
      const nextSalary = stop ? 0 : wages2(futureState, futureState.players.find((p2) => p2.id === id)), continuation = futurePlanner ? futurePlan.score : future - nextSalary;
      const value2 = income3 - salary + 0.7 * continuation - gap * 10 - (competitive ? 0.9 * (rivalNow + 0.7 * rivalFuture) : 0);
      if (!best || value2 > best.score) best = { score: value2, current: income3, upcoming: future, shortfall: gap, payroll: salary, ad: action, later: futurePlan.upcoming ?? 0, continuation: futurePlan.actions ?? [], futureAdvertising: futurePlan.advertising ?? [], trainingRaceRisk: futurePlan.trainingRaceRisk ?? false, reserveUnknown: !!horizon?.reserveUnknown };
    }
    for (const field of ["score", "current", "upcoming", "shortfall", "payroll"]) {
      if (field === "score") score4 += best[field] * weight;
      else if (field === "current") current += best[field] * weight;
      else if (field === "upcoming") upcoming += best[field] * weight;
      else if (field === "shortfall") shortfall += best[field] * weight;
      else payroll += best[field] * weight;
    }
    if (futurePlanner) {
      later += best.later * weight;
      continuations.push({ weight, currentAd: best.ad, actions: best.continuation, futureAdvertising: best.futureAdvertising, trainingRaceRisk: best.trainingRaceRisk, reserveUnknown: best.reserveUnknown });
    }
    if (aware) choices.push({ weight, ad: best.ad, reserveUnknown: best.reserveUnknown });
  }
  const result = { score: score4, current, upcoming, shortfall, payroll, heuristic: true, ...aware ? { choices } : {}, ...futurePlanner ? { later, continuations } : {} };
  plans.set(futurePlanner, result);
  return result;
}
function economicOrganizationScore2(g, p, org) {
  planningCheckpoint();
  if (!validateOrg2(g, p, org).valid) return -1e4;
  let cache3 = orgCache2.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    orgCache2.set(g, cache3);
  }
  const key3 = p.id + ":" + org.map((x) => x.id).sort().join(",");
  if (cache3.has(key3)) return cache3.get(key3);
  const own3 = companyWithOrg2(g, p, org), scene = replace3(g, own3), cycle = economicCycle2(scene, p.id);
  const trainers = own3.employees.filter((e) => e.status === "work" && CARDS2[e.kind].train), targets = own3.employees.filter((e) => e.status === "beach" && promotions2[e.kind].length);
  const development = targets.length ? Math.min(12, trainers.reduce((n, e) => n + CARDS2[e.kind].train * 2, 0)) * Math.max(0, 1 - (g.round - 1) / 10) : 0;
  const score4 = cycle.score * 2 + development;
  cache3.set(key3, score4);
  return score4;
}
function economicOrganizations2(g, p, seeds) {
  planningCheckpoint();
  const available = p.employees.filter((e) => e.status !== "busy" && !e.virtual), byId = new Map(available.map((e) => [e.id, e]));
  const manager = available.filter((e) => CARDS2[e.kind].slots).sort((a, b) => CARDS2[b.kind].slots - CARDS2[a.kind].slots)[0];
  const layout = (ids) => {
    const managers = ids.length > g.ceoSlots && manager ? [manager] : [], org = managers.map((e) => ({ id: e.id, parent: "ceo" })), slots = Array(g.ceoSlots - managers.length).fill("ceo");
    for (const e of managers) slots.push(...Array(CARDS2[e.kind].slots).fill(e.id));
    ids.slice(0, slots.length).forEach((id, i) => org.push({ id, parent: slots[i] }));
    return { type: "restructure", org };
  };
  const out = [...seeds];
  const producers = available.filter((e) => CARDS2[e.kind].produce || CARDS2[e.kind].drinks).slice(0, 6), marketers = available.filter((e) => CARDS2[e.kind].marketing).slice(0, 2), prices = available.filter((e) => CARDS2[e.kind].price < 0).slice(0, 1);
  for (const m of marketers) for (const e of producers) {
    out.push(layout([m.id, e.id, ...prices.map((e2) => e2.id)]));
    for (const complement of producers.filter((x) => x.id !== e.id).slice(0, 2)) out.push(layout([m.id, e.id, complement.id, ...prices.map((e2) => e2.id)]));
  }
  const valid = (rows2) => rows2.filter((a) => a.org.every((x) => byId.has(x.id)) && validateOrg2(g, p, a.org).valid);
  const distinct3 = (rows2) => [...new Map(valid(rows2).map((a) => [a.org.map((x) => x.id).sort().join(","), a])).values()];
  const base = distinct3(seeds), complements = distinct3(out.slice(seeds.length));
  return distinct3([...base.slice(0, 12), ...complements.slice(0, 12), ...base.slice(12)]).slice(0, 24);
}
function economicActionBonus2(g, p, a) {
  planningCheckpoint();
  if (!["train", "recruit", "campaign", "pay"].includes(a.type)) return 0;
  let cache3 = bonusCache2.get(g);
  if (!cache3) {
    cache3 = /* @__PURE__ */ new Map();
    bonusCache2.set(g, cache3);
  }
  const key3 = p.id + ":" + JSON.stringify(a);
  if (cache3.has(key3)) return cache3.get(key3);
  const base = economicCycle2(g, p.id, { advertise: false });
  let next2;
  try {
    next2 = applyAction2(economicView2(g, p.id), p.id, a);
  } catch (error) {
    rethrowPlanningBudget(error);
    return -1e4;
  }
  const after = economicCycle2(next2, p.id, { advertise: a.type === "recruit" || a.type === "train" }), own3 = next2.players.find((o) => o.id === p.id);
  let bonus = (after.score - base.score + (a.type === "pay" ? own3.cash - p.cash : 0)) * 2;
  if (a.type === "train") {
    const from = p.employees.find((e) => e.id === a.employee), to = CARDS2[a.path.at(-1)];
    const added = Math.max(0, paidWages2(next2, own3) - paidWages2(g, p));
    if (after.shortfall > 0 && added > 0) bonus -= 100 + after.shortfall * 8;
    if (to.drinks && (from.kind === "errand_boy" || to.drinks > CARDS2[from.kind].drinks)) {
      if (!g.board.drinks.length && a.path.at(-1) !== "errand_boy") bonus -= 70;
    }
    if (after.upcoming <= base.upcoming && after.current <= base.current && added > 0) bonus -= added * 8;
  }
  cache3.set(key3, bonus);
  return bonus;
}

// engine/fcm12-qualified/engine/ai-actions.mjs
var has16 = (p, k2) => p.milestones[k2] !== void 0;
var working4 = (p) => p.employees.filter((e) => e.status === "work");
var owns2 = (p, k2) => p.employees.filter((e) => e.kind === k2).length;
var demandFor2 = (g, k2) => g.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0);
var lateIdleCook2 = (g, e) => g.breaks > 0 && g.bank <= 10 && CARDS2[e.kind].produce && (CARDS2[e.kind].product ? [CARDS2[e.kind].product] : ["burger", "pizza"]).every((k2) => demandFor2(g, k2) === 0 && !g.campaigns.some((m) => m.product === k2));
var unique2 = (items) => [...new Map(items.map((a) => [JSON.stringify(a), a])).values()];
var economicCampaignCache2 = /* @__PURE__ */ new Map();
function economicCampaignOptions2(g, p, e) {
  planningCheckpoint();
  const b = g.board, signature4 = JSON.stringify([
    b.width,
    b.height,
    b.roads,
    b.bridges,
    b.roadPorts,
    b.drinks.map((d) => [d.x, d.y]),
    b.houses.map((h) => h.cells),
    g.players.map((o) => o.restaurants.map((r) => [r.id, r.x, r.y, r.door, r.open])),
    g.campaigns.map((m) => [m.id, m.kind, m.cells]),
    g.marketingSupply,
    p.restaurants,
    p.employees.some((x) => x.status === "work" && CARDS2[x.kind].restaurant),
    e.kind
  ]);
  if (economicCampaignCache2.has(signature4)) return economicCampaignCache2.get(signature4);
  const rows2 = Object.freeze(campaignOptions2(g, p, e, { fast: true }).map((o) => Object.freeze(o)));
  if (economicCampaignCache2.size >= 64) economicCampaignCache2.clear();
  economicCampaignCache2.set(signature4, rows2);
  return rows2;
}
function normalizeObservation2(observation) {
  planningCheckpoint();
  const g = structuredClone(observation);
  g.submissions = {};
  g.log = [];
  delete g.lastDinnerAudit;
  for (const p of g.players) {
    p.trained ??= {};
    p.usage ??= {};
    for (const e of p.employees) if (e.status === "available") e.status = "beach";
  }
  return g;
}
function projectedCapacity2(p, { all = false } = {}) {
  planningCheckpoint();
  const v = Object.fromEntries(PRODUCTS2.map((k2) => [k2, 0]));
  for (const e of all ? p.employees : working4(p)) {
    const c3 = CARDS2[e.kind];
    if (c3.product) v[c3.product] += c3.produce;
    else if (c3.produce) {
      v.burger += c3.produce;
      v.pizza += c3.produce;
    } else if (c3.drinks) for (const k2 of ["beer", "soda", "lemonade"]) v[k2] += c3.drinks + (has16(p, "errand") ? 1 : 0);
  }
  return v;
}
function staffPriority2(g, p, e, style = "balanced", context = null) {
  planningCheckpoint();
  const c3 = CARDS2[e.kind], cap3 = context?.capacity ?? projectedCapacity2(p, { all: true }), market = context?.market ?? marketContext2(g, p.id);
  const currentDemand = (k2) => context ? context.demandByProduct[k2] : demandFor2(g, k2), demand = context?.demand ?? PRODUCTS2.reduce((n, k2) => n + Math.max(currentDemand(k2), market.demand[k2]), 0);
  if (c3.slots) return 30 + c3.slots;
  if (c3.train) return (has16(p, "train") ? 25 : 90) + c3.train * 9 + (p.employees.some((x) => x.status !== "busy" && promotionPaths2(x.kind, 1).length) ? 15 : -70) + (style === "sales" ? -45 : style === "growth" ? 35 : 0);
  if (c3.recruit) return Math.max(0, 7 - g.round) * 8 + c3.recruit * 8 + (owns2(p, "recruiting_girl") >= 2 && !has16(p, "hire3") ? 25 : 0) + (style === "sales" ? -30 : style === "growth" ? 20 : 0);
  if (c3.produce) return 25 + c3.produce * 3 + Math.max(...(c3.product ? [c3.product] : ["burger", "pizza"]).map((k2) => Math.max(currentDemand(k2), market.demand[k2]) * 9));
  if (c3.drinks) return 18 + c3.drinks * 3 + ["beer", "soda", "lemonade"].reduce((n, k2) => n + currentDemand(k2) * 7, 0);
  if (c3.marketing) return (!g.campaigns.some((m) => m.owner === p.id) ? 42 : 15) + (cap3.burger + cap3.pizza > 0 ? 14 : 0) + c3.marketing * 2;
  if (c3.price < 0) return demand ? 30 + (style === "price" ? 30 : 0) : style === "price" ? 8 : -25;
  if (c3.price > 0) return style === "luxury" ? 75 : -25;
  if (e.kind === "waitress") return 32 + (has16(p, "waitress") ? 8 : 0) + (demand === 0 ? 15 : 0);
  if (e.kind === "cfo") return (p.lastIncome ?? 0) > 20 ? 90 : 15;
  if (c3.restaurant) return style === "expansion" ? 85 : 20;
  if (c3.develop) return style === "expansion" ? 60 : 8;
  return 10;
}
function organize2(g, p, style = "balanced", excluded = /* @__PURE__ */ new Set(), scores = null, context = null) {
  planningCheckpoint();
  const priority = (e) => {
    if (!scores) return staffPriority2(g, p, e, style);
    if (!scores.has(e.id)) scores.set(e.id, staffPriority2(g, p, e, style, context));
    return scores.get(e.id);
  };
  const available = p.employees.filter((e) => e.status !== "busy" && !excluded.has(e.id));
  const managers = available.filter((e) => CARDS2[e.kind].slots).sort((a, b) => CARDS2[b.kind].slots - CARDS2[a.kind].slots);
  const staff = available.filter((e) => !CARDS2[e.kind].slots).filter((e) => priority(e) > 0).sort((a, b) => priority(b) - priority(a) || a.id.localeCompare(b.id));
  const selected = [];
  let capacity5 = g.ceoSlots;
  for (const m of managers) {
    if (selected.length >= g.ceoSlots || capacity5 >= staff.length + selected.length) break;
    selected.push(m);
    capacity5 += CARDS2[m.kind].slots;
  }
  const org = selected.map((e) => ({ id: e.id, parent: "ceo" })), slots = [...Array(g.ceoSlots - selected.length).fill("ceo")];
  for (const m of selected) slots.push(...Array(CARDS2[m.kind].slots).fill(m.id));
  staff.slice(0, slots.length).forEach((e, i) => org.push({ id: e.id, parent: slots[i] }));
  return org;
}
function organizationCandidates2(g, p, { memoize = true } = {}) {
  planningCheckpoint();
  const priorities = /* @__PURE__ */ new Map(), market = marketContext2(g, p.id), demandByProduct = Object.fromEntries(PRODUCTS2.map((k2) => [k2, demandFor2(g, k2)]));
  const context = memoize ? { market, demandByProduct, capacity: projectedCapacity2(p, { all: true }), demand: PRODUCTS2.reduce((n, k2) => n + Math.max(demandByProduct[k2], market.demand[k2]), 0) } : null;
  const arrange = (style = "balanced", excluded = /* @__PURE__ */ new Set()) => {
    if (memoize && !priorities.has(style)) priorities.set(style, /* @__PURE__ */ new Map());
    return organize2(g, p, style, excluded, memoize ? priorities.get(style) : null, context);
  };
  const out = ["balanced", "price", "luxury", "expansion", "sales", "growth"].map((style) => ({ type: "restructure", org: arrange(style) }));
  const targetValue = (e) => e.kind === "kitchen_trainee" ? Math.max(market.deficits.burger, market.deficits.pizza) * 6 : CARDS2[e.kind].product ? (market.deficits[CARDS2[e.kind].product] ?? 0) * 9 : 0;
  if (p.employees.some((e) => CARDS2[e.kind].train)) for (const e of p.employees.filter((e2) => e2.status !== "busy" && promotionPaths2(e2.kind, 1).length).sort((a, b) => targetValue(b) - targetValue(a)).slice(0, 10)) out.push({ type: "restructure", org: arrange("balanced", /* @__PURE__ */ new Set([e.id])) });
  const teachers = p.employees.filter((e) => e.status !== "busy" && CARDS2[e.kind].train);
  if (teachers.length >= 2) {
    const trainees = p.employees.filter((e) => e.status !== "busy" && !CARDS2[e.kind].train && promotionPaths2(e.kind, 1).length).sort((a, b) => targetValue(b) - targetValue(a)).slice(0, 6);
    for (let i = 0; i < trainees.length; i++) for (let j = i + 1; j < trainees.length; j++) out.push({ type: "restructure", org: arrange("balanced", /* @__PURE__ */ new Set([trainees[i].id, trainees[j].id])) });
  }
  out.push({ type: "restructure", org: autoOrg2(g, p) });
  const priceWorkers = p.employees.filter((e) => CARDS2[e.kind].price < 0);
  const base = arrange("balanced", new Set(priceWorkers.map((e) => e.id)));
  out.push({ type: "restructure", org: base });
  for (const e of priceWorkers) {
    const candidate = arrange("price", new Set(priceWorkers.filter((x) => x.id !== e.id).map((x) => x.id)));
    out.push({ type: "restructure", org: candidate });
  }
  return unique2(out).filter((a) => validateOrg2(g, p, a.org).valid);
}
function buyerRoutes2(g, p, e, limit = 24) {
  planningCheckpoint();
  const c3 = CARDS2[e.kind], range = c3.range + (has16(p, "cart") ? 1 : 0), out = [];
  for (const r of p.restaurants.filter((r2) => r2.open)) {
    const starts = c3.flight ? unique2(entrances2(p, r).map(tile2)) : unique2(entrances2(p, r).flatMap((s) => adjacent2(s).filter((q2) => road2(g.board, q2))));
    const q = starts.map((pos) => ({ path: [pos], cost: c3.flight ? 0 : Math.min(...entrances2(p, r).filter((s) => adjacent2(s).some((q2) => key2(q2) === key2(pos))).map((s) => crossing2(s, pos))) }));
    const seen = /* @__PURE__ */ new Set();
    let expansions = 0;
    while (q.length && expansions++ < 1500) {
      const { path: path2, cost } = q.shift(), pos = path2.at(-1), prev = path2.at(-2), sources = g.board.drinks.filter((d) => path2.some((z) => c3.flight ? key2(tile2([d.x, d.y])) === key2(z) : adjacent2(z).some((a) => key2(a) === key2([d.x, d.y]))));
      if (sources.length) {
        const signature4 = sources.map((d) => d.id).sort().join("|");
        if (!seen.has(signature4)) {
          seen.add(signature4);
          out.push({ type: "produce", employee: e.id, restaurant: r.id, route: path2, routeValue: sources.reduce((n, d) => n + 1 + demandFor2(g, d.product), 0) });
        }
      }
      if (path2.length > (c3.flight ? range + 1 : 40)) continue;
      for (const next2 of c3.flight ? adjacent2(pos).filter(([x, y]) => x >= 0 && y >= 0 && x < g.board.width / 5 && y < g.board.height / 5) : roadNeighbors2(g.board, pos)) {
        if (path2.some((z) => key2(z) === key2(next2))) continue;
        if (!c3.flight && !roadTurnAllowed2(g.board, prev, pos, next2)) continue;
        const nd = cost + (c3.flight ? 1 : crossing2(pos, next2));
        if (nd <= range) q.push({ path: [...path2, next2], cost: nd });
      }
    }
  }
  return out.sort((a, b) => b.routeValue - a.routeValue || a.route.length - b.route.length).slice(0, limit).map(({ routeValue, ...a }) => a);
}
function training2(g, p) {
  planningCheckpoint();
  const out = [], teachers = working4(p).filter((e) => (CARDS2[e.kind].train ?? 0) > (p.usage[e.id] ?? 0));
  for (const e of p.employees.filter((e2) => e2.status === "beach")) {
    for (const t3 of teachers) for (const path2 of promotionPaths2(e.kind, CARDS2[t3.kind].train - (p.usage[t3.id] ?? 0))) out.push({ type: "train", employee: e.id, path: path2, trainers: path2.map(() => t3.id) });
    if (has16(p, "salary20")) {
      const points = teachers.flatMap((t3) => Array(CARDS2[t3.kind].train - (p.usage[t3.id] ?? 0)).fill(t3.id));
      for (const path2 of promotionPaths2(e.kind, Math.min(8, points.length))) out.push({ type: "train", employee: e.id, path: path2, trainers: points.slice(0, path2.length) });
    }
  }
  if (price2(p) <= 0 || !out.some((a) => a.path.length > 1 && CARDS2[a.path.at(-1)].product)) return out;
  const legal = out.filter((a) => isLegal2(g, p.id, a)), targets = new Set(legal.map((a) => a.employee));
  if (targets.size !== 1) return out;
  return out.filter((a) => !legal.some((b) => {
    const short = CARDS2[a.path.at(-1)], long = CARDS2[b.path.at(-1)];
    return a.employee === b.employee && b.path.length > a.path.length && a.path.every((k2, i) => b.path[i] === k2) && short.product && short.product === long.product && long.produce > short.produce && long.salary <= short.salary;
  }));
}
function tacticalCandidates2(g, id, { wide = true, revenue = true, economy = false } = {}) {
  planningCheckpoint();
  const kitchen = kitchenActions2(g, id);
  if (kitchen) return kitchen;
  const p = g.players.find((p2) => p2.id === id), out = [];
  if (g.phase === "restructure") {
    const seeds = organizationCandidates2(g, p), base = revenue ? unique2([...seeds, ...revenueOrganizations2(g, p, seeds)]) : seeds;
    return economy ? economicOrganizations2(g, p, base) : base;
  }
  if (g.phase === "cleanup") {
    const keep = {};
    let remaining = has16(p, "freezer") && p.milestones.freezer < g.round ? 10 : 0;
    for (const k2 of [...PRODUCTS2].sort((a, b) => demandFor2(g, b) - demandFor2(g, a))) {
      keep[k2] = Math.min(remaining, p.inventory[k2]);
      remaining -= keep[k2];
    }
    return [{ type: "cleanup", keep }];
  }
  if (g.phase === "payday") {
    for (const style of ["balanced", "price", "expansion"]) {
      const copy = structuredClone(p), fire = [];
      const order2 = [...copy.employees].sort((a, b) => (a.kind === "cfo" && has16(p, "cash100") ? -1 : 0) - (b.kind === "cfo" && has16(p, "cash100") ? -1 : 0) || Number(a.status === "busy") - Number(b.status === "busy") || staffPriority2(g, p, a, style) - staffPriority2(g, p, b, style));
      for (const e of order2) if (e.kind === "cfo" && has16(p, "cash100") || wages2(g, copy) > copy.cash && CARDS2[e.kind].salary) {
        fire.push(e.id);
        copy.employees = copy.employees.filter((x) => x.id !== e.id);
      }
      out.push({ type: "pay", fire });
    }
    const bases = [...out], paid = p.employees.filter((e) => e.status !== "busy" && CARDS2[e.kind].salary > 0).sort((a, b) => Number(lateIdleCook2(g, b)) - Number(lateIdleCook2(g, a)) || staffPriority2(g, p, a) - staffPriority2(g, p, b)).slice(0, 24);
    for (const base of bases) {
      for (const e of paid) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, e.id])] });
      const idle = paid.filter((e) => lateIdleCook2(g, e));
      if (idle.length) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, ...idle.map((e) => e.id)])] });
      for (const group of retrenchmentGroups2(g, p)) out.push({ type: "pay", fire: [.../* @__PURE__ */ new Set([...base.fire, ...group])] });
    }
    return unique2(out);
  }
  if (g.phase !== "work") return candidateActions2(g, id);
  const step = WORK_STEPS2[g.workStep];
  if (step === "train") out.push(...training2(g, p));
  else if (step === "campaign") {
    for (const e of working4(p).filter((e2) => CARDS2[e2.kind].marketing)) {
      const options = (economy ? economicCampaignOptions2(g, p, e) : campaignOptions2(g, p, e)).map((o) => {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId), houses = campaignHouses2(g.board, campaignShape2(m, o));
        return { o, houses, rank: houses.reduce((n, h) => n + 1 / (1 + (economy ? distance3(g, p, h.cells) : chainDistance2(g, p, h.cells))), 0) };
      }).filter((o) => o.houses.length).sort((a, b) => b.rank - a.rank);
      const seen = /* @__PURE__ */ new Set();
      let used = 0;
      for (const { o, houses } of options) {
        const m = g.marketingSupply.find((m2) => m2.id === o.tileId), sig = m.kind + ":" + houses.map((h) => h.id).sort().join(",");
        if (seen.has(sig)) continue;
        seen.add(sig);
        if (++used > (wide ? 10 : 3)) break;
        for (const product of PRODUCTS2) for (const duration of wide && !has16(p, "billboard") ? [1, CARDS2[e.kind].duration] : [CARDS2[e.kind].duration]) out.push({ type: "campaign", employee: e.id, ...o, product, duration });
      }
    }
  } else if (step === "produce") {
    for (const e of working4(p).filter((e2) => !p.usage[e2.id])) {
      const c3 = CARDS2[e.kind];
      if (c3.produce) for (const product of c3.product ? [c3.product] : ["burger", "pizza"]) out.push({ type: "produce", employee: e.id, product });
      else if (e.kind === "errand_boy") for (const product of ["beer", "soda", "lemonade"]) out.push({ type: "produce", employee: e.id, product });
      else if (c3.drinks) out.push(...buyerRoutes2(g, p, e, wide ? 16 : 3));
    }
  } else if (step === "develop") {
    for (const e of working4(p).filter((e2) => CARDS2[e2.kind].develop && !p.usage[e2.id])) {
      for (const h of g.board.houses.filter((h2) => !h2.garden)) for (const side of ["north", "south", "east", "west"]) out.push({ type: "develop", employee: e.id, houseId: h.id, side });
      const id2 = Array.from({ length: 8 }, (_, i) => 21 + i).find((id3) => !g.board.houses.some((h) => h.id === id3));
      if (id2) for (let y = 0; y < g.board.height - 1; y++) for (let x = 0; x < g.board.width - 1; x++) for (const rotate of [false, true]) {
        const cells = rect2(x, y, rotate ? 3 : 2, rotate ? 2 : 3);
        if (emptyArea2(g, cells) && cells.some((p2) => adjacent2(p2).some((q) => road2(g.board, q)))) out.push({ type: "develop", employee: e.id, id: id2, x, y, rotate });
      }
    }
  } else if (step === "restaurant") {
    for (const e of working4(p).filter((e2) => CARDS2[e2.kind].restaurant && !p.usage[e2.id])) {
      if (p.restaurants.length < 3) for (const option of restaurantOptions2(g, p)) out.push({ type: "expand", employee: e.id, ...option });
      if (wide && e.kind === "regional_manager") for (const r of p.restaurants) for (const option of restaurantOptions2({ ...g, players: g.players.map((o) => o.id === id ? { ...p, restaurants: p.restaurants.filter((x) => x.id !== r.id) } : o) }, p)) out.push({ type: "expand", employee: e.id, move: r.id, ...option });
    }
  } else return candidateActions2(g, id);
  out.push({ type: "next" });
  return unique2(out);
}
function isLegal2(g, id, a) {
  planningCheckpoint();
  try {
    applyAction2(g, id, a);
    return true;
  } catch (error) {
    rethrowPlanningBudget(error);
    return false;
  }
}

// engine/fcm12-qualified/engine/learning/models.mjs
var VALUE_MODELS2 = { "fcm": null, "power-grid": null };

// engine/fcm12-qualified/engine/power-grid/data.mjs
var RESOURCES2 = ["coal", "oil", "garbage", "uranium"];
var CONFIG2 = { 2: { regions: 3, remove: 8, plants: 4, step2: 10, end: 21 }, 3: { regions: 3, remove: 8, plants: 3, step2: 7, end: 17 }, 4: { regions: 4, remove: 4, plants: 3, step2: 7, end: 17 }, 5: { regions: 5, remove: 0, plants: 3, step2: 7, end: 15 }, 6: { regions: 5, remove: 0, plants: 3, step2: 6, end: 14 } };
var REFILL2 = { 2: [[3, 2, 1, 1], [4, 2, 2, 1], [3, 4, 3, 1]], 3: [[4, 2, 1, 1], [5, 3, 2, 1], [3, 4, 3, 1]], 4: [[5, 3, 2, 1], [6, 4, 3, 2], [4, 5, 4, 2]], 5: [[5, 4, 3, 2], [7, 5, 3, 3], [5, 6, 5, 2]], 6: [[7, 5, 3, 2], [9, 6, 5, 3], [6, 7, 6, 3]] };
var PLANTS2 = Object.fromEntries([
  [3, "oil", 2, 1],
  [4, "coal", 2, 1],
  [5, "hybrid", 2, 1],
  [6, "garbage", 1, 1],
  [7, "oil", 3, 2],
  [8, "coal", 3, 2],
  [9, "oil", 1, 1],
  [10, "coal", 2, 2],
  [11, "uranium", 1, 2],
  [12, "hybrid", 2, 2],
  [13, "green", 0, 1],
  [14, "garbage", 2, 2],
  [15, "coal", 2, 3],
  [16, "oil", 2, 3],
  [17, "uranium", 1, 2],
  [18, "green", 0, 2],
  [19, "garbage", 2, 3],
  [20, "coal", 3, 5],
  [21, "hybrid", 2, 4],
  [22, "green", 0, 2],
  [23, "uranium", 1, 3],
  [24, "garbage", 2, 4],
  [25, "coal", 2, 5],
  [26, "oil", 2, 5],
  [27, "green", 0, 3],
  [28, "uranium", 1, 4],
  [29, "hybrid", 1, 4],
  [30, "garbage", 3, 6],
  [31, "coal", 3, 6],
  [32, "oil", 3, 6],
  [33, "green", 0, 4],
  [34, "uranium", 1, 5],
  [35, "oil", 1, 5],
  [36, "coal", 3, 7],
  [37, "green", 0, 4],
  [38, "garbage", 3, 7],
  [39, "uranium", 1, 6],
  [40, "oil", 2, 6],
  [42, "coal", 2, 6],
  [44, "green", 0, 5],
  [46, "hybrid", 3, 7],
  [50, "green", 0, 6]
].map(([id, type2, fuel, power]) => [id, { id, type: type2, fuel, power }]));
var REGIONS2 = [{ id: "north", name: "\u5317\u90E8", color: "#258b8f" }, { id: "west", name: "\u897F\u90E8", color: "#b84d71" }, { id: "southwest", name: "\u897F\u5357", color: "#327aa8" }, { id: "east", name: "\u4E2D\u4E1C\u90E8", color: "#a78521" }, { id: "south", name: "\u5357\u90E8", color: "#875cb3" }, { id: "northeast", name: "\u4E1C\u5317", color: "#ad7443" }];
var CITIES2 = [
  ["FL", "\u5F17\u4F26\u65AF\u5821", "north", 310, 35],
  ["KI", "\u57FA\u5C14", "north", 335, 115],
  ["HA", "\u6C49\u5821", "north", 340, 210],
  ["CU", "\u5E93\u514B\u65AF\u6E2F", "north", 215, 160],
  ["BR", "\u4E0D\u6765\u6885", "north", 225, 255],
  ["WH", "\u5A01\u5EC9\u6E2F", "north", 95, 210],
  ["HN", "\u6C49\u8BFA\u5A01", "north", 340, 325],
  ["OS", "\u5965\u65AF\u7EB3\u5E03\u5415\u514B", "west", 185, 330],
  ["MU", "\u660E\u65AF\u7279", "west", 160, 405],
  ["DU", "\u675C\u4F0A\u65AF\u5821", "west", 45, 470],
  ["ES", "\u57C3\u68EE", "west", 150, 490],
  ["DO", "\u591A\u7279\u8499\u5FB7", "west", 245, 450],
  ["DD", "\u675C\u585E\u5C14\u591A\u592B", "west", 70, 550],
  ["KA", "\u5361\u585E\u5C14", "west", 355, 435],
  ["AA", "\u4E9A\u741B", "southwest", 40, 630],
  ["KO", "\u79D1\u9686", "southwest", 160, 605],
  ["TR", "\u7279\u91CC\u5C14", "southwest", 75, 740],
  ["WI", "\u5A01\u65AF\u5DF4\u767B", "southwest", 260, 685],
  ["FR", "\u6CD5\u5170\u514B\u798F", "southwest", 365, 635],
  ["SA", "\u8428\u5C14\u5E03\u5415\u80AF", "southwest", 170, 810],
  ["MA", "\u66FC\u6D77\u59C6", "southwest", 290, 780],
  ["FU", "\u5BCC\u5C14\u8FBE", "east", 450, 555],
  ["ER", "\u57C3\u5C14\u798F\u7279", "east", 480, 440],
  ["HL", "\u54C8\u96F7", "east", 570, 350],
  ["LE", "\u83B1\u6BD4\u9521", "east", 630, 440],
  ["DR", "\u5FB7\u7D2F\u65AF\u987F", "east", 745, 485],
  ["WU", "\u7EF4\u5C14\u8328\u5821", "east", 440, 715],
  ["NU", "\u7EBD\u4F26\u5821", "east", 560, 790],
  ["ST", "\u65AF\u56FE\u52A0\u7279", "south", 320, 890],
  ["FB", "\u5F17\u8D56\u5821", "south", 190, 980],
  ["KN", "\u5EB7\u65AF\u5766\u8328", "south", 320, 1060],
  ["AU", "\u5965\u683C\u65AF\u5821", "south", 455, 965],
  ["RE", "\u96F7\u6839\u65AF\u5821", "south", 610, 890],
  ["MN", "\u6155\u5C3C\u9ED1", "south", 575, 1035],
  ["PA", "\u5E15\u7ECD", "south", 750, 965],
  ["LU", "\u5415\u8D1D\u514B", "northeast", 475, 155],
  ["SC", "\u4EC0\u672A\u6797", "northeast", 575, 235],
  ["RO", "\u7F57\u65AF\u6258\u514B", "northeast", 600, 115],
  ["TO", "\u6258\u5C14\u683C\u6D1B", "northeast", 745, 185],
  ["BE", "\u67CF\u6797", "northeast", 695, 295],
  ["MD", "\u9A6C\u683C\u5FB7\u5821", "northeast", 480, 325],
  ["FO", "\u5965\u5F97\u6CB3\u7554\u6CD5\u5170\u514B\u798F", "northeast", 795, 380]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var EDGES2 = [
  ["FL", "KI", 4],
  ["KI", "HA", 8],
  ["KI", "LU", 4],
  ["HA", "LU", 6],
  ["HA", "SC", 8],
  ["HA", "CU", 11],
  ["HA", "BR", 11],
  ["HA", "HN", 17],
  ["CU", "BR", 8],
  ["BR", "WH", 11],
  ["WH", "OS", 14],
  ["BR", "OS", 11],
  ["BR", "HN", 10],
  ["OS", "HN", 16],
  ["OS", "MU", 7],
  ["OS", "KA", 20],
  ["MU", "ES", 6],
  ["MU", "DO", 2],
  ["DU", "ES", 0],
  ["ES", "DO", 4],
  ["ES", "DD", 2],
  ["DD", "AA", 9],
  ["DD", "KO", 4],
  ["AA", "KO", 7],
  ["AA", "TR", 19],
  ["KO", "TR", 20],
  ["KO", "WI", 21],
  ["KO", "DO", 10],
  ["DO", "KA", 18],
  ["DO", "FR", 20],
  ["HN", "KA", 15],
  ["HN", "MD", 15],
  ["HN", "ER", 19],
  ["KA", "ER", 15],
  ["KA", "FU", 8],
  ["KA", "FR", 13],
  ["FR", "FU", 8],
  ["FR", "WI", 0],
  ["FR", "WU", 13],
  ["WI", "TR", 18],
  ["WI", "SA", 10],
  ["WI", "MA", 11],
  ["TR", "SA", 11],
  ["SA", "MA", 11],
  ["SA", "ST", 17],
  ["MA", "ST", 6],
  ["MA", "WU", 10],
  ["ST", "WU", 12],
  ["ST", "AU", 15],
  ["ST", "FB", 16],
  ["ST", "KN", 16],
  ["FB", "KN", 14],
  ["KN", "AU", 17],
  ["AU", "WU", 19],
  ["AU", "NU", 18],
  ["AU", "RE", 13],
  ["AU", "MN", 6],
  ["MN", "RE", 10],
  ["MN", "PA", 14],
  ["RE", "PA", 12],
  ["RE", "NU", 12],
  ["WU", "NU", 8],
  ["WU", "FU", 11],
  ["WU", "ER", 20],
  ["NU", "ER", 21],
  ["FU", "ER", 13],
  ["ER", "HL", 6],
  ["ER", "LE", 6],
  ["ER", "DR", 19],
  ["HL", "LE", 0],
  ["HL", "MD", 11],
  ["HL", "BE", 17],
  ["LE", "DR", 13],
  ["LE", "FO", 21],
  ["DR", "FO", 16],
  ["FO", "BE", 6],
  ["BE", "MD", 10],
  ["BE", "TO", 15],
  ["BE", "SC", 18],
  ["MD", "SC", 16],
  ["SC", "TO", 19],
  ["SC", "RO", 6],
  ["SC", "LU", 6],
  ["RO", "TO", 19]
];

// engine/fcm12-qualified/engine/power-grid/china.mjs
var CHINA_REGIONS2 = [
  { id: "northwest", name: "\u897F\u5317", color: "#c17b37" },
  { id: "north", name: "\u534E\u5317", color: "#4b80aa" },
  { id: "northeast", name: "\u4E1C\u5317", color: "#8168ad" },
  { id: "central", name: "\u534E\u4E2D", color: "#c65770" },
  { id: "east", name: "\u534E\u4E1C", color: "#318b8b" },
  { id: "south", name: "\u897F\u5357\uFF0F\u534E\u5357", color: "#6b9539" }
];
var CHINA_CITIES2 = [
  ["XJ", "\u4E4C\u9C81\u6728\u9F50", "northwest", 90, 200],
  ["KL", "\u514B\u62C9\u739B\u4F9D", "northwest", 110, 110],
  ["HM", "\u54C8\u5BC6", "northwest", 240, 170],
  ["JQ", "\u9152\u6CC9", "northwest", 320, 240],
  ["XN", "\u897F\u5B81", "northwest", 310, 370],
  ["LZ", "\u5170\u5DDE", "northwest", 420, 330],
  ["YC", "\u94F6\u5DDD", "northwest", 490, 230],
  ["BT", "\u5305\u5934", "north", 570, 130],
  ["HH", "\u547C\u548C\u6D69\u7279", "north", 660, 150],
  ["ZJK", "\u5F20\u5BB6\u53E3", "north", 730, 90],
  ["BJ", "\u5317\u4EAC", "north", 800, 180],
  ["TJ", "\u5929\u6D25", "north", 885, 205],
  ["SJZ", "\u77F3\u5BB6\u5E84", "north", 755, 285],
  ["TY", "\u592A\u539F", "north", 630, 285],
  ["QQ", "\u9F50\u9F50\u54C8\u5C14", "northeast", 875, 45],
  ["HEB", "\u54C8\u5C14\u6EE8", "northeast", 1010, 80],
  ["CC", "\u957F\u6625", "northeast", 1010, 170],
  ["JL", "\u5409\u6797", "northeast", 1100, 160],
  ["SY", "\u6C88\u9633", "northeast", 1e3, 270],
  ["DL", "\u5927\u8FDE", "northeast", 1055, 355],
  ["DD", "\u4E39\u4E1C", "northeast", 1115, 300],
  ["XA", "\u897F\u5B89", "central", 505, 420],
  ["LY", "\u6D1B\u9633", "central", 625, 400],
  ["ZZ", "\u90D1\u5DDE", "central", 730, 425],
  ["YC2", "\u5B9C\u660C", "central", 570, 555],
  ["WH", "\u6B66\u6C49", "central", 705, 560],
  ["CS", "\u957F\u6C99", "central", 680, 685],
  ["NC", "\u5357\u660C", "central", 800, 660],
  ["JN", "\u6D4E\u5357", "east", 850, 370],
  ["QD", "\u9752\u5C9B", "east", 995, 440],
  ["HF", "\u5408\u80A5", "east", 825, 500],
  ["NJ", "\u5357\u4EAC", "east", 920, 555],
  ["SH", "\u4E0A\u6D77", "east", 1090, 585],
  ["HZ", "\u676D\u5DDE", "east", 1010, 665],
  ["NB", "\u5B81\u6CE2", "east", 1120, 700],
  ["CD", "\u6210\u90FD", "south", 400, 570],
  ["CQ", "\u91CD\u5E86", "south", 480, 660],
  ["KM", "\u6606\u660E", "south", 335, 795],
  ["GY", "\u8D35\u9633", "south", 520, 785],
  ["NN", "\u5357\u5B81", "south", 650, 855],
  ["GZ", "\u5E7F\u5DDE", "south", 840, 840],
  ["SZ", "\u6DF1\u5733", "south", 940, 900]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var CHINA_EDGES2 = [
  ["KL", "XJ", 7],
  ["XJ", "HM", 21],
  ["KL", "HM", 20],
  ["HM", "JQ", 18],
  ["JQ", "XN", 16],
  ["JQ", "LZ", 15],
  ["XN", "LZ", 9],
  ["LZ", "YC", 13],
  ["YC", "BT", 15],
  ["YC", "TY", 18],
  ["BT", "HH", 5],
  ["BT", "TY", 15],
  ["HH", "ZJK", 9],
  ["ZJK", "BJ", 8],
  ["HH", "BJ", 14],
  ["BJ", "TJ", 0],
  ["BJ", "SJZ", 10],
  ["TJ", "SJZ", 11],
  ["SJZ", "TY", 10],
  ["TY", "ZZ", 16],
  ["ZJK", "QQ", 23],
  ["QQ", "HEB", 16],
  ["HEB", "CC", 8],
  ["CC", "JL", 6],
  ["CC", "SY", 12],
  ["JL", "SY", 14],
  ["SY", "DD", 10],
  ["SY", "DL", 12],
  ["DD", "DL", 13],
  ["TJ", "DL", 20],
  ["LZ", "XA", 14],
  ["XN", "CD", 23],
  ["XA", "LY", 12],
  ["XA", "YC2", 16],
  ["LY", "ZZ", 8],
  ["LY", "WH", 17],
  ["ZZ", "WH", 15],
  ["YC2", "WH", 10],
  ["YC2", "CS", 18],
  ["WH", "CS", 11],
  ["WH", "NC", 14],
  ["CS", "NC", 13],
  ["SJZ", "JN", 15],
  ["ZZ", "JN", 17],
  ["JN", "QD", 11],
  ["JN", "HF", 14],
  ["QD", "NJ", 17],
  ["HF", "NJ", 8],
  ["HF", "WH", 12],
  ["NJ", "SH", 12],
  ["NJ", "HZ", 13],
  ["SH", "HZ", 8],
  ["SH", "NB", 11],
  ["HZ", "NB", 7],
  ["NC", "HZ", 16],
  ["XA", "CD", 18],
  ["CD", "CQ", 9],
  ["CD", "KM", 24],
  ["CQ", "GY", 14],
  ["CQ", "YC2", 13],
  ["KM", "GY", 17],
  ["KM", "NN", 23],
  ["GY", "NN", 13],
  ["GY", "CS", 18],
  ["NN", "GZ", 20],
  ["CS", "GZ", 17],
  ["NC", "GZ", 19],
  ["GZ", "SZ", 7],
  ["HZ", "GZ", 25]
];
var CHINA_REFILL2 = {
  2: [[4, 2, 2, 1], [4, 2, 2, 1], [3, 4, 1, 1]],
  3: [[5, 3, 2, 1], [5, 3, 2, 1], [3, 4, 1, 1]],
  4: [[6, 4, 3, 2], [6, 4, 3, 2], [4, 5, 2, 2]],
  5: [[7, 5, 3, 3], [7, 5, 3, 3], [5, 6, 3, 2]],
  6: [[9, 6, 5, 3], [9, 6, 5, 3], [6, 7, 3, 3]]
};

// engine/fcm12-qualified/engine/power-grid/north-america.mjs
var NA_REGIONS2 = [
  { id: "pacific", name: "\u592A\u5E73\u6D0B\u6CBF\u5CB8", color: "#31828a" },
  { id: "mountain", name: "\u843D\u57FA\u5C71", color: "#b68b3e" },
  { id: "plains", name: "\u5927\u5E73\u539F", color: "#b9684c" },
  { id: "lakes", name: "\u4E94\u5927\u6E56", color: "#5882b0" },
  { id: "northeast", name: "\u4E1C\u5317\u8D70\u5ECA", color: "#8a68a8" },
  { id: "southeast", name: "\u4E1C\u5357\u6CBF\u5CB8", color: "#579365" }
];
var NA_CITIES2 = [
  ["SEA", "\u897F\u96C5\u56FE", "pacific", 100, 90],
  ["PDX", "\u6CE2\u7279\u5170", "pacific", 90, 190],
  ["GEG", "\u65AF\u6CE2\u574E", "pacific", 230, 140],
  ["SAC", "\u8428\u514B\u62C9\u95E8\u6258", "pacific", 100, 315],
  ["SFO", "\u65E7\u91D1\u5C71", "pacific", 70, 405],
  ["LAX", "\u6D1B\u6749\u77F6", "pacific", 110, 540],
  ["SAN", "\u5723\u8FED\u6208", "pacific", 130, 640],
  ["BOI", "\u535A\u4F0A\u897F", "mountain", 295, 285],
  ["SLC", "\u76D0\u6E56\u57CE", "mountain", 340, 395],
  ["LAS", "\u62C9\u65AF\u7EF4\u52A0\u65AF", "mountain", 265, 545],
  ["PHX", "\u51E4\u51F0\u57CE", "mountain", 350, 665],
  ["DEN", "\u4E39\u4F5B", "mountain", 500, 405],
  ["ABQ", "\u963F\u5C14\u4F2F\u514B\u57FA", "mountain", 480, 590],
  ["COS", "\u79D1\u7F57\u62C9\u591A\u6CC9", "mountain", 530, 480],
  ["BIL", "\u6BD4\u7075\u65AF", "plains", 430, 120],
  ["CYS", "\u590F\u5EF6", "plains", 515, 275],
  ["OMA", "\u5965\u9A6C\u54C8", "plains", 650, 295],
  ["KCY", "\u582A\u8428\u65AF\u57CE", "plains", 665, 405],
  ["ICT", "\u5A01\u5947\u5854", "plains", 630, 510],
  ["OKC", "\u4FC4\u514B\u62C9\u8377\u9A6C\u57CE", "plains", 655, 620],
  ["DAL", "\u8FBE\u62C9\u65AF", "plains", 725, 720],
  ["MSP", "\u660E\u5C3C\u963F\u6CE2\u5229\u65AF", "lakes", 665, 135],
  ["MKE", "\u5BC6\u5C14\u6C83\u57FA", "lakes", 785, 195],
  ["CHI", "\u829D\u52A0\u54E5", "lakes", 785, 300],
  ["DET", "\u5E95\u7279\u5F8B", "lakes", 930, 210],
  ["CLE", "\u514B\u5229\u592B\u5170", "lakes", 950, 320],
  ["IND", "\u5370\u7B2C\u5B89\u7EB3\u6CE2\u5229\u65AF", "lakes", 850, 405],
  ["STL", "\u5723\u8DEF\u6613\u65AF", "lakes", 780, 490],
  ["TOR", "\u591A\u4F26\u591A", "northeast", 1030, 125],
  ["BUF", "\u5E03\u6CD5\u7F57", "northeast", 1030, 245],
  ["PIT", "\u5339\u5179\u5821", "northeast", 1055, 365],
  ["NYC", "\u7EBD\u7EA6", "northeast", 1160, 300],
  ["BOS", "\u6CE2\u58EB\u987F", "northeast", 1225, 185],
  ["PHL", "\u8D39\u57CE", "northeast", 1170, 395],
  ["WDC", "\u534E\u76DB\u987F", "northeast", 1145, 470],
  ["BNA", "\u7EB3\u4EC0\u7EF4\u5C14", "southeast", 930, 530],
  ["ATL", "\u4E9A\u7279\u5170\u5927", "southeast", 985, 620],
  ["CLT", "\u590F\u6D1B\u7279", "southeast", 1080, 555],
  ["RIC", "\u91CC\u58EB\u6EE1", "southeast", 1225, 550],
  ["JAX", "\u6770\u514B\u900A\u7EF4\u5C14", "southeast", 1090, 705],
  ["MCO", "\u5965\u5170\u591A", "southeast", 1130, 800],
  ["MIA", "\u8FC8\u963F\u5BC6", "southeast", 1150, 900]
].map(([id, name, region, x, y]) => ({ id, name, region, x, y }));
var distance4 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var orient2 = (a, b, c3) => (b.x - a.x) * (c3.y - a.y) - (b.y - a.y) * (c3.x - a.x);
var crosses2 = (a, b, c3, d) => orient2(a, b, c3) * orient2(a, b, d) < 0 && orient2(c3, d, a) * orient2(c3, d, b) < 0;
var nearOtherCity2 = (a, b) => NA_CITIES2.some((c3) => {
  if (c3 === a || c3 === b) return false;
  const dx = b.x - a.x, dy = b.y - a.y, t3 = Math.max(0, Math.min(1, ((c3.x - a.x) * dx + (c3.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.abs(c3.x - a.x - t3 * dx) < 48 && Math.abs(c3.y - a.y - t3 * dy) < 34;
});
function makeRoutes2() {
  const candidates = NA_CITIES2.flatMap((a, i) => NA_CITIES2.slice(i + 1).map((b) => ({ a, b, d: distance4(a, b) }))).filter((e) => e.d <= 310 && !nearOtherCity2(e.a, e.b)).sort((a, b) => a.d - b.d || a.a.id.localeCompare(b.a.id) || a.b.id.localeCompare(b.b.id));
  const parent = new Map(NA_CITIES2.map((c3) => [c3.id, c3.id])), degree = new Map(NA_CITIES2.map((c3) => [c3.id, 0])), selected = [];
  const root2 = (id) => {
    while (parent.get(id) !== id) id = parent.get(id);
    return id;
  };
  const clear = (e) => !selected.some((s) => ![s.a.id, s.b.id].includes(e.a.id) && ![s.a.id, s.b.id].includes(e.b.id) && crosses2(e.a, e.b, s.a, s.b));
  const add = (e) => {
    selected.push(e);
    degree.set(e.a.id, degree.get(e.a.id) + 1);
    degree.set(e.b.id, degree.get(e.b.id) + 1);
  };
  for (const e of candidates) {
    const a = root2(e.a.id), b = root2(e.b.id);
    if (a !== b && clear(e)) {
      add(e);
      parent.set(a, b);
    }
  }
  for (const e of candidates) {
    if (e.d > 225 || degree.get(e.a.id) >= 5 || degree.get(e.b.id) >= 5 || selected.includes(e) || !clear(e)) continue;
    add(e);
  }
  return selected.map(({ a, b, d }) => [a.id, b.id, Math.max(0, Math.round(d / 12) - 5 + (a.region === b.region ? 0 : 2))]);
}
var NA_EDGES2 = makeRoutes2();

// engine/fcm12-qualified/engine/power-grid/maps.mjs
var mapData2 = (map) => map === "china" ? { cities: CHINA_CITIES2, edges: CHINA_EDGES2, regions: CHINA_REGIONS2 } : map === "north-america" ? { cities: NA_CITIES2, edges: NA_EDGES2, regions: NA_REGIONS2 } : { cities: CITIES2, edges: EDGES2, regions: REGIONS2 };
var mapRefill2 = (map) => map === "china" ? CHINA_REFILL2 : REFILL2;

// engine/fcm12-qualified/engine/power-grid/game.mjs
var GridError2 = class extends Error {
};
var check3 = (v, m) => {
  if (!v) throw new GridError2(m);
};
var emptyFuel2 = () => Object.fromEntries(RESOURCES2.map((r) => [r, 0]));
var total2 = (o) => RESOURCES2.reduce((s, r) => s + o[r], 0);
function resourcePrice2(g, r, quantity = 1) {
  if (!RESOURCES2.includes(r) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > g.resources[r]) return Infinity;
  const slots = r === "uranium" ? [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16] : Array.from({ length: 24 }, (_, i) => Math.floor(i / 3) + 1);
  let price4 = 0;
  for (let i = 0; i < quantity; i++) price4 += slots[slots.length - g.resources[r] + i];
  return price4;
}
function production2(p, units) {
  check3(Array.isArray(units) && units.length <= p.plants.length, "\u8BF7\u9009\u62E9\u8981\u8FD0\u884C\u7684\u7535\u5382");
  const used = emptyFuel2(), seen = /* @__PURE__ */ new Set();
  let power = 0;
  for (const u of units) {
    check3(u && p.plants.includes(u.plant) && !seen.has(u.plant), "\u7535\u5382\u4E0D\u5B58\u5728\u6216\u91CD\u590D\u9009\u62E9");
    seen.add(u.plant);
    const c3 = PLANTS2[u.plant];
    if (c3.type === "hybrid") {
      check3(Number.isSafeInteger(u.coal) && u.coal >= 0 && u.coal <= c3.fuel, "\u6DF7\u5408\u7535\u5382\u7684\u7164\u7528\u91CF\u65E0\u6548");
      used.coal += u.coal;
      used.oil += c3.fuel - u.coal;
    } else if (c3.fuel) used[c3.type] += c3.fuel;
    power += c3.power;
  }
  check3(RESOURCES2.every((r) => used[r] <= p.fuel[r]), "\u71C3\u6599\u4E0D\u8DB3\uFF0C\u7535\u5382\u5FC5\u987B\u8DB3\u989D\u6D88\u8017\u8D44\u6E90");
  return { used, power, powered: Math.min(power, p.cities.length) };
}
function powerPlans2(p) {
  const plans = [];
  function visit(i, units) {
    if (i === p.plants.length) {
      try {
        plans.push({ ...production2(p, units), units });
      } catch {
      }
      return;
    }
    visit(i + 1, units);
    const id = p.plants[i], c3 = PLANTS2[id];
    for (let k2 = 0; k2 <= (c3.type === "hybrid" ? c3.fuel : 0); k2++) visit(i + 1, [...units, { plant: id, coal: k2 }]);
  }
  visit(0, []);
  return plans.sort((a, b) => b.powered - a.powered || total2(a.used) - total2(b.used) || a.power - b.power);
}

// engine/fcm12-qualified/engine/learning/features.mjs
var FEATURE_SCHEMA2 = "public-value-v2";
var clamp3 = (n) => Math.max(-2, Math.min(2, Number.isFinite(n) ? n : 0));
var oneHot2 = (value2, values3) => values3.map((v) => Number(v === value2));
var sum4 = (items, get) => items.reduce((n, x) => n + get(x), 0);
var has17 = (p, key3) => Number(p.milestones?.[key3] !== void 0);
var fcmPhases2 = ["setup", "reserve", "restructure", "order", "work", "dinner", "payday", "marketing", "cleanup", "finished"];
var fcmKinds2 = Object.keys(CARDS2);
var milestoneKeys2 = Object.keys(MILESTONES2);
function fcmPlayer2(g, p) {
  const employees = p.employees.filter((e) => !e.virtual), active8 = employees.filter((e) => e.status === "work"), notBusy = employees.filter((e) => e.status !== "busy");
  const houses = g.board.houses, reachable = houses.filter((h) => Number.isFinite(distance3(g, p, h.cells)));
  return [
    p.cash / 150,
    (p.lastIncome ?? 0) / 100,
    wages2(g, p) / 30,
    price2(p) / 15,
    employees.length / 18,
    active8.length / 12,
    p.restaurants.filter((r) => r.open).length / 3,
    sum4(notBusy, (e) => CARDS2[e.kind].slots ?? 0) / 12,
    sum4(active8, (e) => Math.max(0, (CARDS2[e.kind].train ?? 0) - (p.usage?.[e.id] ?? 0))) / 5,
    reachable.length / Math.max(1, houses.length),
    sum4(reachable, (h) => 1 / (1 + distance3(g, p, h.cells))) / Math.max(1, houses.length),
    ...PRODUCTS2.map((k2) => (p.inventory[k2] ?? 0) / 12),
    ...PRODUCTS2.map((k2) => sum4(notBusy, (e) => CARDS2[e.kind].product === k2 ? CARDS2[e.kind].produce ?? 0 : e.kind === "kitchen_trainee" && ["burger", "pizza"].includes(k2) ? 0.5 : CARDS2[e.kind].drinks ?? 0) / 12),
    ...fcmKinds2.map((kind) => employees.filter((e) => e.kind === kind).length / 3),
    ...milestoneKeys2.map((k2) => has17(p, k2))
  ];
}
function encodeFCM2(g, id) {
  const own3 = g.players.find((p) => p.id === id);
  if (!own3) throw new Error("Unknown FCM player");
  const rivals = g.players.filter((p) => p.id !== id).map((p) => fcmPlayer2(g, p)), self = fcmPlayer2(g, own3);
  const enemy = self.map((_, i) => rivals.length ? sum4(rivals, (row) => row[i]) / rivals.length : 0);
  const others = g.players.filter((p) => p.id !== id), ctx = marketContext2(g, id), max = (get) => Math.max(0, ...others.map(get));
  return [
    g.players.length / 5,
    g.round / 20,
    g.bank / 400,
    g.breaks / 2,
    g.ceoSlots / 4,
    g.workStep / 5,
    ...oneHot2(g.phase, fcmPhases2),
    ...PRODUCTS2.map((k2) => sum4(g.board.houses, (h) => h.demand.filter((x) => x === k2).length) / 20),
    ...self,
    ...self.map((v, i) => v - enemy[i]),
    g.order.indexOf(id) / Math.max(1, g.players.length - 1),
    ctx.blockedValue / 100,
    ctx.menuGap / 10,
    ...PRODUCTS2.map((k2) => ctx.deficits[k2] / 12),
    (own3.cash - max((p) => p.cash)) / 150,
    ((own3.lastIncome ?? 0) - max((p) => p.lastIncome ?? 0)) / 100,
    max((p) => p.restaurants.filter((r) => r.open).length) / 3,
    max((p) => sum4(p.employees, (e) => CARDS2[e.kind].slots ?? 0)) / 12,
    max((p) => sum4(p.employees, (e) => CARDS2[e.kind].train ?? 0)) / 5,
    Math.min(price2(own3), ...others.map(price2)) / 15,
    ...PRODUCTS2.map((k2) => max((p) => p.inventory[k2] ?? 0) / 12)
  ].map(clamp3);
}
function frontier2(g, p) {
  const { cities, edges } = mapData2(g.map), allowed = new Set(cities.filter((c3) => g.regions.includes(c3.region)).map((c3) => c3.id)), owned = new Set(p.cities), prices = /* @__PURE__ */ new Map();
  for (const [a, b, cost] of edges) {
    const next2 = owned.has(a) ? b : owned.has(b) ? a : null;
    if (next2 && !owned.has(next2) && allowed.has(next2)) prices.set(next2, Math.min(cost, prices.get(next2) ?? Infinity));
  }
  const costs = [...prices.values()].sort((a, b) => a - b);
  return [costs.length / 20, (costs[0] ?? 20) / 30, sum4(costs.slice(0, 4), (x) => x) / (Math.max(1, Math.min(4, costs.length)) * 30)];
}
function gridPlayer2(g, p) {
  const plants = p.plants.map((id) => PLANTS2[id]), power = sum4(plants, (c3) => c3.power), best = powerPlans2(p)[0];
  return [
    p.cash / 150,
    p.cities.length / CONFIG2[g.players.length].end,
    power / 22,
    (best?.powered ?? 0) / 22,
    p.powered / 22,
    p.plants.length / 4,
    ...RESOURCES2.map((r) => p.fuel[r] / 12),
    ...["coal", "oil", "hybrid", "garbage", "uranium", "green"].map((type2) => plants.filter((c3) => c3.type === type2).length / 4),
    sum4(plants, (c3) => c3.fuel) / 12,
    ...frontier2(g, p)
  ];
}
function encodeGrid2(g, id) {
  const own3 = g.players.find((p) => p.id === id);
  if (!own3) throw new Error("Unknown Grid player");
  const self = gridPlayer2(g, own3), rivals = g.players.filter((p) => p.id !== id).map((p) => gridPlayer2(g, p)), enemy = self.map((_, i) => sum4(rivals, (row) => row[i]) / Math.max(1, rivals.length));
  const maxEnemy = self.map((_, i) => Math.max(0, ...rivals.map((row) => row[i]))), others = g.players.filter((p) => p.id !== id);
  const market = Array.from({ length: 8 }, (_, i) => {
    const c3 = PLANTS2[g.market[i]];
    return c3 ? [g.market[i] / 50, c3.power / 10, c3.fuel / 4, ...oneHot2(c3.type, ["coal", "oil", "hybrid", "garbage", "uranium", "green"])] : Array(9).fill(0);
  }).flat();
  const consuming = (p, r) => sum4(p.plants, (n) => PLANTS2[n].type === r ? PLANTS2[n].fuel : PLANTS2[n].type === "hybrid" && ["coal", "oil"].includes(r) ? PLANTS2[n].fuel * 0.5 : 0);
  return [
    g.players.length / 6,
    g.round / 20,
    g.step / 3,
    ...oneHot2(g.phase, ["auction", "resources", "building", "bureaucracy", "finished"]),
    ...RESOURCES2.flatMap((r) => [g.resources[r] / 24, Math.min(20, resourcePrice2(g, r)) / 16]),
    ...mapRefill2(g.map)[g.players.length][g.step - 1].map((n) => n / 12),
    ...self,
    ...self.map((v, i) => v - enemy[i]),
    ...self.map((v, i) => v - maxEnemy[i]),
    ...market,
    g.order.indexOf(id) / Math.max(1, g.players.length - 1),
    Number(g.turns?.includes(id)),
    Number(g.auction?.high === id),
    (g.auction?.bid ?? 0) / 150,
    (g.auction?.plant ?? 0) / 50,
    ...RESOURCES2.map((r) => sum4(others, (p) => consuming(p, r)) / 12),
    ...RESOURCES2.map((r) => consuming(own3, r) / 8)
  ].map(clamp3);
}
var encodeValue2 = (kind, g, id) => kind === "fcm" ? encodeFCM2(g, id) : kind === "power-grid" ? encodeGrid2(g, id) : (() => {
  throw new Error("Unknown training game");
})();

// engine/fcm12-qualified/engine/learning/network.mjs
function validValueNetwork2(net, input = net?.input) {
  return net?.schema === 1 && net.input === input && Number.isInteger(input) && input > 0 && input <= 512 && Number.isInteger(net.hidden) && net.hidden > 0 && net.hidden <= 128 && Array.isArray(net.w1) && Array.isArray(net.b1) && Array.isArray(net.w2) && net.w1.length === input * net.hidden && net.b1.length === net.hidden && net.w2.length === net.hidden && [...net.w1, ...net.b1, ...net.w2, net.b2].every(Number.isFinite);
}
function forward2(net, x) {
  if (x.length !== net.input || !x.every(Number.isFinite)) throw new Error("Value-network feature mismatch");
  const h = new Array(net.hidden);
  let sum5 = net.b2;
  for (let j = 0; j < net.hidden; j++) {
    let z = net.b1[j];
    const offset = j * net.input;
    for (let i = 0; i < net.input; i++) z += net.w1[offset + i] * x[i];
    h[j] = Math.tanh(z);
    sum5 += net.w2[j] * h[j];
  }
  return { h, value: Math.tanh(sum5) };
}
function predictValue2(net, x) {
  return forward2(net, x).value;
}

// engine/fcm12-qualified/engine/learning/gates.mjs
var RELEASE_GATE_SCHEMA2 = 4;
function checkpointGate2(kind, evaluation) {
  const e = evaluation, latency = kind === "fcm" ? 8e3 : 3e3;
  const reasons = [];
  if (e?.schema !== RELEASE_GATE_SCHEMA2) reasons.push("evaluation-schema");
  if ((e?.seedFamilies ?? 0) < 30) reasons.push("independent-families");
  if (!e?.frozenBeforeTest || !e?.baselineQualified) reasons.push("frozen-baseline");
  if (!e?.complete || e?.invalid !== 0 || e?.attempts !== e?.completed) reasons.push("complete-legal-games");
  if (!(e?.pairedFamily95Interval?.[0] > 0) || !(e?.candidateCredits > e?.controlCredits)) reasons.push("positive-held-out-improvement");
  const counts = kind === "fcm" ? [2, 3, 4, 5] : [2, 3, 4, 5, 6];
  if (!counts.every((n) => e?.perCount?.[n]?.pairs >= 8 && e.perCount[n].candidateCredits >= e.perCount[n].controlCredits)) reasons.push("player-count-nonregression");
  if (!Number.isFinite(e?.maxActionMs) || e.maxActionMs > latency) reasons.push("online-latency");
  if (kind === "fcm" && e?.execution !== "server-work-turn") reasons.push("production-execution");
  if (kind === "power-grid" && !["germany", "china", "north-america"].every((map) => (e?.perMap?.[map]?.pairs ?? 0) >= 8)) reasons.push("map-coverage");
  return { passed: reasons.length === 0, reasons };
}

// engine/fcm12-qualified/engine/learning/value.mjs
var validated2 = /* @__PURE__ */ new WeakMap();
function valueModel2(kind, requested = true) {
  const model = requested === true ? VALUE_MODELS2[kind] : requested;
  if (!model || model.kind !== kind || model.featureSchema !== FEATURE_SCHEMA2 || requested === true && (!model.approved || !checkpointGate2(kind, model.evaluation).passed)) return null;
  if (!model.network || typeof model.network !== "object") return null;
  if (!validated2.has(model.network)) validated2.set(model.network, validValueNetwork2(model.network));
  return validated2.get(model.network) ? model : null;
}
function learnedValue2(kind, g, id, requested = true) {
  const model = valueModel2(kind, requested);
  if (!model) return 0;
  const features = encodeValue2(kind, g, id);
  if (features.length !== model.network.input) return 0;
  return predictValue2(model.network, features);
}

// engine/fcm12-qualified/engine/ai-development.mjs
var distances4 = { guru: 0 };
var changed2 = true;
while (changed2) {
  changed2 = false;
  for (const [kind, next2] of Object.entries(promotions2)) {
    const known = next2.filter((k2) => distances4[k2] !== void 0);
    if (!known.length) continue;
    const d = 1 + Math.min(...known.map((k2) => distances4[k2]));
    if (distances4[kind] === void 0 || d < distances4[kind]) {
      distances4[kind] = d;
      changed2 = true;
    }
  }
}
var has18 = (p, k2) => p.milestones?.[k2] !== void 0;
function trainingTrajectoryValue2(g, p) {
  planningCheckpoint();
  if (p.employees.some((e) => e.kind === "guru" && e.status !== "busy")) return 100;
  if (!(g.stock.guru > 0)) return 0;
  const teachers = p.employees.filter((e) => e.status !== "busy" && CARDS2[e.kind].train);
  let best = 0;
  for (const e of p.employees) {
    const steps = distances4[e.kind];
    if (!steps || e.status === "busy") continue;
    const previous = p.trained?.[e.id] ?? [], eligible = has18(p, "salary20") ? teachers : teachers.filter((t3) => !previous.length || previous.every((id) => id === t3.id));
    const capacity5 = has18(p, "salary20") ? eligible.reduce((n, t3) => n + CARDS2[t3.kind].train, 0) : Math.max(0, ...eligible.map((t3) => CARDS2[t3.kind].train));
    if (!capacity5) continue;
    const turns = Math.ceil(steps / capacity5);
    best = Math.max(best, 48 / (1 + turns) + 12 * (3 - steps));
  }
  return best * (g.breaks > 0 && g.bank <= 30 ? 0.25 : 1);
}
function developmentActionBonus2(g, p, a) {
  planningCheckpoint();
  let next2 = p;
  if (a.type === "recruit") next2 = { ...p, employees: [...p.employees, { id: "development-projection", kind: a.kind, status: "beach" }] };
  else if (a.type === "train") next2 = { ...p, employees: p.employees.map((e) => e.id === a.employee ? { ...e, kind: a.path.at(-1) } : e) };
  else if (a.type === "restructure") {
    const active8 = new Set(a.org.map((row) => row.id)), teachers = p.employees.some((e) => active8.has(e.id) && CARDS2[e.kind].train);
    const target = p.employees.some((e) => !active8.has(e.id) && e.status !== "busy" && distances4[e.kind] > 0);
    return teachers && target && g.stock.guru > 0 ? 20 : 0;
  } else return 0;
  let score4 = 2 * (trainingTrajectoryValue2(g, next2) - trainingTrajectoryValue2(g, p));
  if (g.players.some((o) => o.id !== p.id && o.employees.some((e) => e.kind === "guru")) && !p.employees.some((e) => e.kind === "guru") && a.type === "recruit") {
    const food = p.employees.some((e) => CARDS2[e.kind].produce), marketing3 = p.employees.some((e) => CARDS2[e.kind].marketing) || g.campaigns.some((c3) => c3.owner === p.id);
    if (a.kind === "kitchen_trainee" && !food && (marketing3 || g.board.houses.some((h) => h.demand.length))) score4 += 35;
    if (a.kind === "marketing_trainee" && !marketing3 && food && !g.board.houses.some((h) => h.demand.length)) score4 += 30;
  }
  return score4;
}

// engine/fcm12-qualified/engine/ai-training-plans.mjs
var player5 = (g, id) => g.players.find((p) => p.id === id);
var signature2 = (g, id) => {
  const p = player5(g, id);
  return JSON.stringify([g.stock, p.employees, p.usage, p.trained, p.hiredRound, p.milestones]);
};
function legalBranches2(row, id, actions) {
  planningCheckpoint();
  const out = [];
  for (const a of actions) try {
    const p = player5(row.state, id), branch = a.type === "recruit" ? ["recruit", a.kind] : a.type === "train" ? ["train", p.employees.find((e) => e.id === a.employee).kind, a.path, a.trainers.map((t3) => p.employees.find((e) => e.id === t3).kind)] : null;
    out.push({ state: applyAction2(row.state, id, a), actions: [...row.actions, a], branches: branch ? [...row.branches ?? [], branch] : row.branches ?? [] });
  } catch (error) {
    rethrowPlanningBudget(error);
  }
  return out;
}
function distinct2(rows2, id) {
  planningCheckpoint();
  return [...new Map(rows2.map((row) => [signature2(row.state, id), row])).values()];
}
function diversePrefix2(rows2, width) {
  planningCheckpoint();
  const groups = /* @__PURE__ */ new Map();
  for (const row of rows2) {
    const last = row.branches.at(-1), source = JSON.stringify(last?.slice(0, 2) ?? []), route2 = JSON.stringify(row.branches);
    if (!groups.has(source)) groups.set(source, /* @__PURE__ */ new Map());
    const routes2 = groups.get(source);
    if (!routes2.has(route2)) routes2.set(route2, []);
    routes2.get(route2).push(row);
  }
  const lanes = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([, routes2]) => {
    const families = [...routes2].sort(([a, ra], [b, rb]) => ra[0].branches.length - rb[0].branches.length || a.localeCompare(b)).map(([, r]) => r), lane = [];
    while (families.some((r) => r.length)) for (const family of families) if (family.length) lane.push(family.shift());
    return lane;
  }), out = [];
  while (out.length < width && lanes.some((l) => l.length)) for (const lane of lanes) {
    if (lane.length) out.push(lane.shift());
    if (out.length === width) break;
  }
  return out;
}
function trainingContinuations2(g, id, { org = null, maxHires = 2, maxPromotions = 2, width = 24 } = {}) {
  planningCheckpoint();
  if (!Number.isSafeInteger(width) || width < 1 || width > 128 || ![maxHires, maxPromotions].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 4)) throw Error("Invalid bounded training-plan budget");
  const own3 = player5(g, id);
  if (!own3) throw Error("Unknown training-plan actor");
  let start = economicView2(g, id), truncated = false;
  if (org !== null) {
    if (g.phase !== "restructure" || !validateOrg2(g, own3, org).valid) throw Error("Invalid projected organization");
    const arranged = companyWithOrg2(g, player5(start, id), org);
    arranged.hiredRound = 0;
    start.players = start.players.map((p) => p.id === id ? arranged : p);
    start.phase = "work";
    start.workStep = 0;
    start.workPlayer = start.order.indexOf(id);
  } else if (g.phase !== "work" || g.order[g.workPlayer] !== id || g.workStep > 1) throw Error("Training plan needs own recruit/train phase");
  const trim = (rows2) => {
    const unique3 = distinct2(rows2, id);
    if (unique3.length > width) truncated = true;
    return diversePrefix2(unique3, width);
  };
  let frontier3 = [{ state: start, actions: [] }], recruited = [...frontier3];
  if (start.workStep === 0) for (let depth = 0; depth < maxHires; depth++) {
    frontier3 = trim(frontier3.flatMap((row) => legalBranches2(row, id, candidateActions2(row.state, id).filter((a) => a.type === "recruit" && promotions2[a.kind].length))));
    recruited.push(...frontier3);
    if (!frontier3.length) break;
  }
  frontier3 = distinct2(recruited.flatMap((row) => row.state.workStep === 1 ? [row] : legalBranches2(row, id, [{ type: "next" }])), id);
  const stops = [];
  for (let depth = 0; depth <= maxPromotions; depth++) {
    for (const row of frontier3) stops.push(...legalBranches2(row, id, [{ type: "next" }]));
    if (depth === maxPromotions) break;
    frontier3 = trim(frontier3.flatMap((row) => legalBranches2(row, id, tacticalCandidates2(row.state, id, { wide: false, revenue: false }).filter((a) => a.type === "train"))));
    if (!frontier3.length) break;
  }
  const plans = distinct2(stops, id).map(({ branches, ...row }) => {
    const p = player5(row.state, id);
    return { ...row, payrollBeforeDinner: wages2(row.state, p), recruits: row.actions.filter((a) => a.type === "recruit").length, promotions: row.actions.filter((a) => a.type === "train").reduce((n, a) => n + a.path.length, 0) };
  });
  return { plans, truncated, budget: { width, maxHires, maxPromotions }, heuristic: true, optimalityCertified: false, orderAssumption: "retain-public-order", settlementEvaluated: false };
}

// engine/fcm12-qualified/engine/ai-joint-economy.mjs
var cache2 = /* @__PURE__ */ new WeakMap();
var own2 = (g, id) => g.players.find((p) => p.id === id);
var replace4 = (g, p) => ({ ...g, players: g.players.map((o) => o.id === p.id ? p : o) });
var conversionCache2 = /* @__PURE__ */ new Map();
function planPotential2(row, id, { conversion = false } = {}) {
  planningCheckpoint();
  const p = own2(row.state, id), demand = Object.fromEntries(PRODUCTS2.map((k2) => [k2, row.state.board.houses.reduce((n, h) => n + h.demand.filter((x) => x === k2).length, 0)]));
  return (conversion ? 0 : trainingTrajectoryValue2(row.state, p) * 0.2) + p.employees.reduce((n, e) => {
    const c3 = CARDS2[e.kind];
    return n + (c3.product ? Math.min(c3.produce, demand[c3.product]) * 2 : 0) + (c3.slots ? Math.min(c3.slots, p.employees.length) * 0.25 : 0);
  }, 0) - row.payrollBeforeDinner * 2;
}
function firstTrainingRaceRisk2(g, id) {
  planningCheckpoint();
  if (g.closed.train || own2(g, id).milestones.train !== void 0 || !["restructure", "order", "work"].includes(g.phase)) return false;
  const publicState = economicView2(g, id);
  for (const p of publicState.players.filter((p2) => p2.id !== id)) {
    const index = g.order.indexOf(p.id);
    if (g.phase === "work" && index < g.workPlayer) continue;
    if (!p.employees.some((e) => e.status === "work" && CARDS2[e.kind].train > (p.usage[e.id] ?? 0))) continue;
    const state = { ...publicState, phase: "work", workStep: 0, workPlayer: index };
    if (trainingContinuations2(state, p.id, { width: 4, maxHires: 1, maxPromotions: 1 }).plans.some((row) => row.actions.some((a) => a.type === "train"))) return true;
  }
  return false;
}
function futureConversionPlan2(g, id, { competitive = true, futureWidth = 4, source = null } = {}) {
  planningCheckpoint();
  const trainingRaceRisk = source ? firstTrainingRaceRisk2(source, id) : false;
  if (trainingRaceRisk) g = { ...g, closed: { ...g.closed, train: true } };
  const key3 = JSON.stringify([id, competitive, futureWidth, trainingRaceRisk, economicView2(g, id)]);
  if (conversionCache2.has(key3)) return conversionCache2.get(key3);
  const p = own2(g, id), worlds = publicOpponentWorlds2(g, id), options = economicOrganizations2(g, p, organizationCandidates2(g, p));
  const ranked = options.map((a) => {
    const company = companyWithOrg2(g, p, a.org), income3 = worlds.reduce((n, w) => n + forecast2(replace4(w.state, company))[id] * w.weight, 0);
    return { a, income: income3, teacher: company.employees.some((e) => e.status === "work" && CARDS2[e.kind].train), marketer: company.employees.some((e) => e.status === "work" && CARDS2[e.kind].marketing) };
  }).sort((a, b) => b.income - a.income || a.a.org.length - b.a.org.length);
  const orgs = [], seen = /* @__PURE__ */ new Set(), addOrg = (row) => {
    if (!row) return;
    const key4 = row.a.org.map((x) => x.id).sort().join(",");
    if (!seen.has(key4)) {
      orgs.push(row);
      seen.add(key4);
    }
  };
  addOrg(ranked[0]);
  addOrg(ranked.find((r) => r.teacher));
  addOrg(ranked.find((r) => r.marketer));
  const rows2 = [];
  for (const row of orgs) {
    const enumeration = trainingContinuations2(g, id, { org: row.a.org, width: 6, maxHires: 1, maxPromotions: 1 });
    for (const plan of enumeration.plans) rows2.push({ ...plan, org: row.a.org, income: row.income, marketer: row.marketer, potential: planPotential2(plan, id, { conversion: true }) });
  }
  const selected = [], keys = /* @__PURE__ */ new Set(), add = (row) => {
    if (!row || selected.length >= 3) return;
    const key4 = JSON.stringify([row.org, row.actions]);
    if (!keys.has(key4)) {
      selected.push(row);
      keys.add(key4);
    }
  };
  const stops = rows2.filter((r) => !r.actions.some((a) => a.type === "train" || a.type === "recruit")).sort((a, b) => b.income - a.income);
  add(stops[0]);
  add(stops.find((r) => r.marketer));
  const rankedPlans = [...rows2].sort((a, b) => b.potential - a.potential || a.actions.length - b.actions.length);
  add(rankedPlans.find((r) => r.actions.some((a) => a.type === "train")));
  for (const row of rankedPlans) add(row);
  let best = null;
  for (const row of selected) {
    const cycle = { score: 0, current: 0, upcoming: 0, shortfall: 0, payroll: 0 }, advertising = [];
    for (const world of worlds) {
      const state = { ...row.state, players: row.state.players.map((p2) => p2.id === id ? p2 : world.state.players.find((o) => o.id === p2.id)) }, value2 = economicCycle2(state, id, { competitive, futureWidth: Math.min(4, futureWidth), horizonAware: true });
      for (const field of Object.keys(cycle)) cycle[field] += value2[field] * world.weight;
      advertising.push(...value2.choices.map((c3) => ({ ...c3, weight: c3.weight * world.weight })));
    }
    if (!best || cycle.score > best.score) best = { ...cycle, actions: [{ type: "restructure", org: row.org }, ...row.actions], advertising };
  }
  const result = { ...best ?? { score: 0, current: 0, upcoming: 0, shortfall: 0, actions: [] }, trainingRaceRisk, enumerated: rows2.length, evaluated: selected.length, truncated: true, heuristic: true, optimalityCertified: false, settlementLabels: false };
  if (conversionCache2.size >= 64) conversionCache2.clear();
  conversionCache2.set(key3, result);
  return result;
}
function jointEconomicPlan2(g, id, { org = null, first = null, conversion = false, continuation = true } = {}) {
  planningCheckpoint();
  let memo = cache2.get(g);
  if (!memo) {
    memo = /* @__PURE__ */ new Map();
    cache2.set(g, memo);
  }
  const key3 = id + ":" + JSON.stringify([org, first, conversion, continuation]);
  if (memo.has(key3)) return memo.get(key3);
  let state = economicView2(g, id), scene = g;
  if (org) {
    scene = replace4(g, companyWithOrg2(g, own2(state, id), org));
  } else if (first) {
    try {
      state = applyAction2(state, id, first);
    } catch (error) {
      rethrowPlanningBudget(error);
      return { score: -1e4, legal: false, heuristic: true };
    }
  }
  let enumeration;
  if (org) enumeration = trainingContinuations2(g, id, { org, width: 8, maxHires: 2, maxPromotions: 2 });
  else if (state.phase === "work" && state.order[state.workPlayer] === id && state.workStep <= 1) enumeration = trainingContinuations2(state, id, { width: 8, maxHires: 2, maxPromotions: 2 });
  else enumeration = { plans: [{ state, actions: [], payrollBeforeDinner: 0 }], truncated: false };
  const ranked = enumeration.plans.map((row) => ({ ...row, potential: planPotential2(row, id, { conversion }) })).sort((a, b) => b.potential - a.potential), selected = [];
  const stop = enumeration.plans.find((row) => !row.actions.some((a) => a.type === "recruit" || a.type === "train"));
  if (stop) selected.push(stop);
  const roleSignature = (row) => {
    const trained = row.actions.filter((a) => a.type === "train").map((a) => a.path.at(-1)).sort();
    return trained.length ? "train:" + trained.join(",") : "hire:" + row.actions.filter((a) => a.type === "recruit").map((a) => a.kind).sort().join(",");
  };
  const destinations = new Set(selected.map(roleSignature));
  for (const row of ranked) {
    const signature4 = roleSignature(row);
    if (destinations.has(signature4)) continue;
    destinations.add(signature4);
    selected.push(row);
    if (selected.length >= 3) break;
  }
  const worlds = org ? publicOpponentWorlds2(scene, id) : [{ state: scene, weight: 1 }];
  let best = null;
  for (const row of selected) {
    let score4 = 0, shortfall = 0, current = 0, upcoming = 0, later = 0;
    const continuations = [];
    for (const world of worlds) {
      const planState = org ? { ...row.state, players: row.state.players.map((p2) => p2.id === id ? p2 : world.state.players.find((o) => o.id === p2.id)) } : row.state;
      const cycle = economicCycle2(planState, id, { competitive: true, futureWidth: 4, ...conversion ? { horizonAware: true, ...continuation ? { futurePlanner: futureConversionPlan2 } : {} } : {} }), p = own2(planState, id);
      const career = !conversion && cycle.shortfall === 0 && !(g.breaks > 0 && g.bank <= 30) ? trainingTrajectoryValue2(planState, p) * 0.15 : 0;
      score4 += (cycle.score + career) * world.weight;
      shortfall += cycle.shortfall * world.weight;
      current += cycle.current * world.weight;
      upcoming += cycle.upcoming * world.weight;
      if (conversion) {
        later += (cycle.later ?? 0) * world.weight;
        continuations.push(...(cycle.continuations ?? []).map((c3) => ({ ...c3, weight: c3.weight * world.weight })));
      }
    }
    if (!best || score4 > best.score) best = { score: score4, shortfall, current, upcoming, actions: row.actions, legal: true, ...conversion ? { later, continuations } : {} };
  }
  const result = { ...best ?? { score: -1e4, legal: false }, heuristic: true, optimalityCertified: false, enumerated: enumeration.plans.length, evaluated: selected.length, truncated: enumeration.truncated || selected.length < enumeration.plans.length, settlementLabels: false };
  memo.set(key3, result);
  return result;
}
function jointEconomicActionScore2(g, p, a, { conversion = false, continuation = true } = {}) {
  planningCheckpoint();
  if (a.type === "restructure") return jointEconomicPlan2(g, p.id, { org: a.org, conversion, continuation }).score * 2;
  if (g.phase !== "work" || g.workStep > 1 || !["recruit", "train", "next"].includes(a.type)) return null;
  const before = jointEconomicPlan2(g, p.id, { conversion, continuation }), after = jointEconomicPlan2(g, p.id, { first: a, conversion, continuation });
  return after.legal ? (after.score - before.score) * 2 : -1e4;
}

// engine/fcm12-qualified/engine/ai-value.mjs
var finite2 = (x) => Number.isFinite(x) ? x : 20;
var cap2 = (x, a, b) => Math.max(a, Math.min(b, x));
function assetValue2(g, p, kind) {
  planningCheckpoint();
  const c3 = CARDS2[kind], early = Math.max(0, 7 - g.round), supply = projectedCapacity2(p, { all: true });
  if (c3.slots) {
    const staff = p.employees.filter((e) => !CARDS2[e.kind].slots && e.status !== "busy").length;
    return Math.min(c3.slots, Math.max(1, staff - 2)) * 2.3;
  }
  if (c3.train) return (kind === "guru" ? 25 : kind === "coach" ? 17 : 11) + (has16(p, "train") ? 0 : 7) + early;
  if (c3.recruit) return Math.max(2, early * 2) + c3.recruit * 3;
  if (c3.produce) {
    const used = Math.min(c3.produce, Math.max(3, demandFor2(g, c3.product ?? "burger")));
    return 5 + used * 2 + (c3.produce - used) * 0.7;
  }
  if (c3.marketing) return p.employees.filter((e) => CARDS2[e.kind].marketing).length > 2 ? 3 : 9 + c3.marketing * 2;
  if (c3.drinks) return 4 + c3.drinks * 3 + (["beer", "soda", "lemonade"].some((k2) => demandFor2(g, k2)) ? 8 : 0);
  if (c3.price < 0) return g.board.houses.some((h) => h.demand.length) ? 7 : 2;
  if (c3.price > 0) return 6;
  if (kind === "waitress") return has16(p, "waitress") ? 11 : 8;
  if (kind === "cfo") return Math.max(3, (p.lastIncome ?? 0) * 0.4);
  if (c3.restaurant) return 9;
  if (c3.develop) return 5;
  return 1;
}
function evaluate2(g, id, style = "balanced", valueModel3 = null, { revenueLeaf = false, development: developmentPolicy = false, economy = false, conversion = false } = {}) {
  planningCheckpoint();
  const p = g.players.find((p2) => p2.id === id), rivals = g.players.filter((p2) => p2.id !== id);
  if (g.phase === "finished") return (g.winner === id ? 1e4 : -1e4) + p.cash - Math.max(...rivals.map((o) => o.cash));
  const projected = revenueLeaf && g.phase === "work" ? forecast2(g) : null;
  const roundHorizon = cap2((Math.max(0, g.bank) + (g.breaks === 0 ? g.players.length * 180 : 0)) / (g.players.reduce((n, p2) => n + (p2.lastIncome ?? 10), 0) + 15), 0.2, 3);
  const value2 = (o) => {
    const count3 = {};
    let assets = 0;
    const managers = o.employees.filter((e) => CARDS2[e.kind].slots).sort((a, b) => CARDS2[b.kind].slots - CARDS2[a.kind].slots).slice(0, g.ceoSlots);
    const usableSlots = g.ceoSlots + managers.reduce((n, e) => n + CARDS2[e.kind].slots - 1, 0);
    const staff = o.employees.filter((e) => !CARDS2[e.kind].slots && e.status !== "busy").sort((a, b) => assetValue2(g, o, b.kind) - assetValue2(g, o, a.kind));
    for (const [index, e] of staff.entries()) {
      const n = count3[e.kind] = (count3[e.kind] ?? 0) + 1;
      assets += assetValue2(g, o, e.kind) * (index < usableSlots ? 1 : 0.12) / (n > 2 ? Math.sqrt(n) : 1);
    }
    assets += managers.reduce((n, e) => n + assetValue2(g, o, e.kind), 0);
    let milestones = (has16(o, "train") ? 14 : 0) + (has16(o, "cash100") ? 22 : 0) + (has16(o, "freezer") ? 4 : 0) + ["burger_marketed", "pizza_marketed", "drink_marketed"].filter((k2) => has16(o, k2)).length * 10;
    let campaigns = 0;
    const supply = projectedCapacity2(o, { all: true });
    for (const m of g.campaigns.filter((m2) => m2.owner === o.id)) if (supply[m.product]) campaigns += campaignHouses2(g.board, m).reduce((n, h) => n + 3 / (1 + finite2(distance3(g, o, h.cells))), 0);
    const income3 = projected ? projected[o.id] : o.lastIncome ?? 0, liability = Math.max(0, wages2(g, o) - income3 - o.cash * 0.15);
    const inventory = PRODUCTS2.reduce((n, k2) => n + Math.min(o.inventory[k2], demandFor2(g, k2)) * 1.2, 0);
    const development = o.id === id && ["training", "recruit_train", "balanced"].includes(style) ? o.employees.reduce((n, e) => n + (CARDS2[e.kind].train ? 9 : CARDS2[e.kind].slots ? 5 : 0), 0) * Math.max(0, 8 - g.round) / 8 : 0;
    if (economy) return o.cash + economicCycle2(g, o.id, { advertise: false, ...conversion ? { horizonAware: true } : {} }).score + (conversion ? 0 : development + (developmentPolicy ? trainingTrajectoryValue2(g, o) : 0)) + (assets * 0.12 + milestones * 0.4) * roundHorizon + inventory;
    return o.cash + (projected ? projected[o.id] : 0) + development + (developmentPolicy ? trainingTrajectoryValue2(g, o) : 0) + marketAssetValue2(g, o) * 0.45 + (assets * 0.55 + milestones + campaigns + Math.max(0, income3 - wages2(g, o)) * 0.4 - wages2(g, o)) * roundHorizon + inventory - liability * 2.5;
  };
  return value2(p) - Math.max(...rivals.map(value2)) * 0.9 + (valueModel3 ? learnedValue2("fcm", g, id, valueModel3) * 24 : 0);
}
function placementScore2(g, p, a) {
  planningCheckpoint();
  const next2 = { ...p, restaurants: [...p.restaurants.filter((r) => r.id !== a.move), { ...a, open: true }] };
  let score4 = 0;
  for (const h of g.board.houses) {
    const d = distance3(g, next2, h.cells), old = distance3(g, p, h.cells), enemy = Math.min(...g.players.filter((o) => o.id !== p.id).map((o) => distance3(g, o, h.cells)));
    if (!Number.isFinite(d)) continue;
    score4 += 6 / (1 + d) + (h.demand.length ? 3 : 1) * cap2(finite2(enemy) - d, -3, 3);
    if (a.type === "expand") score4 += cap2(finite2(old) - d, 0, 5) * 2;
  }
  return score4;
}
function actionScore2(g, p, a, style = "balanced", { economy = false, jointTraining = false, conversion = false, continuation = true } = {}) {
  planningCheckpoint();
  if (economy && jointTraining) {
    const score4 = jointEconomicActionScore2(g, p, a, { conversion, continuation });
    if (score4 !== null) return score4 + (a.type === "restructure" || conversion ? 0 : actionScore2(g, p, a, style) * 0.1);
  }
  if (economy) {
    if (a.type === "restructure") return economicOrganizationScore2(g, p, a.org);
    return actionScore2(g, p, a, style) * (a.type === "campaign" ? 0.2 : 1) + economicActionBonus2(g, p, a);
  }
  const count3 = (k2) => owns2(p, k2), supply = projectedCapacity2(p, { all: true });
  if (a.type === "placeRestaurant" || a.type === "expand") return placementScore2(g, p, a);
  if (a.type === "reserve") return 0;
  if (a.type === "restructure") {
    const copy = { ...p, employees: p.employees.map((e) => ({ ...e, status: e.status === "busy" ? "busy" : a.org.some((x) => x.id === e.id) ? "work" : "beach" })) };
    const projected = { ...g, players: g.players.map((o) => o.id === p.id ? copy : o) }, income3 = forecast2(projected), own3 = income3[p.id], enemy = Math.max(0, ...g.players.filter((o) => o.id !== p.id).map((o) => income3[o.id]));
    const staff = working4(copy).reduce((n, e) => n + staffPriority2(g, p, e, style) * 0.17, 0);
    const trainable = copy.employees.some((e) => e.status === "beach" && ["management_trainee", "junior_vp", "vice_president", "kitchen_trainee", "burger_cook", "pizza_cook"].includes(e.kind));
    return own3 - enemy * 0.5 + staff + (trainable && working4(copy).some((e) => CARDS2[e.kind].train) ? 22 : 0) - (price2(copy) < 0 ? 80 : 0);
  }
  if (a.type === "order") return 8 - a.position * 2;
  if (a.type === "recruit") {
    let v = assetValue2(g, p, a.kind) - count3(a.kind) * 4;
    if (a.kind === "recruiting_girl" && !has16(p, "hire3") && count3("recruiting_girl") < 2 && g.round <= 4) v += count3("recruiting_girl") === 0 ? 90 : count3("waitress") ? 95 : 65;
    if (a.kind === "waitress") v += count3("waitress") === 0 ? 75 : Math.max(3, 25 - count3("waitress") * 3);
    if (a.kind === "trainer" && !p.employees.some((e) => CARDS2[e.kind].train)) v += p.employees.length >= 3 ? 86 : 45;
    if (a.kind === "kitchen_trainee" && supply.burger + supply.pizza === 0) v += p.employees.some((e) => CARDS2[e.kind].marketing) ? 100 : g.round >= 3 ? 77 : 25;
    if (a.kind === "marketing_trainee" && !p.employees.some((e) => CARDS2[e.kind].marketing) && !g.campaigns.some((m) => m.owner === p.id)) v += g.round >= 3 ? 92 : 20;
    if (a.kind === "management_trainee" && !p.employees.some((e) => CARDS2[e.kind].slots) && p.employees.length >= 4 && !(!has16(p, "hire3") && count3("recruiting_girl") >= 2)) v += 80;
    if (a.kind === "errand_boy" && p.employees.filter((e) => CARDS2[e.kind].drinks).length < 2) v += ["beer", "soda", "lemonade"].some((k2) => demandFor2(g, k2) > supply[k2]) ? 85 : count3("errand_boy") ? 0 : 12;
    if (a.kind === "pricing_manager" && !count3(a.kind) && g.board.houses.some((h) => h.demand.length) && g.players.some((o) => o.id !== p.id && price2(o) <= price2(p))) v += 60;
    return v;
  }
  if (a.type === "train") {
    const from = p.employees.find((e) => e.id === a.employee).kind, to = a.path.at(-1), c3 = CARDS2[to];
    let v = (assetValue2(g, p, to) - assetValue2(g, p, from)) * 2 + (has16(p, "train") ? 0 : 35) + a.path.length * 3;
    if (c3.product) {
      if (!p.employees.some((e) => CARDS2[e.kind].product === c3.product)) v += 20;
      v += foodInvestmentScore2(g, p, c3.product);
    }
    if (c3.slots && p.employees.length > g.ceoSlots + 2) v += c3.slots * 4;
    if (to === "guru" && g.round < 7) v += 25;
    if (to === "coach" && !count3("guru")) v += 8;
    if (c3.price < 0 && g.players.some((o) => o.id !== p.id && price2(o) < price2(p))) v += 16;
    if (c3.drinks && ["beer", "soda", "lemonade"].some((k2) => demandFor2(g, k2) > supply[k2])) v += 25;
    const nextPayroll = wages2(g, p) + (CARDS2[from].salary ? 0 : 5);
    if (p.cash + (p.lastIncome ?? 0) < nextPayroll && !has16(p, "train") && g.closed.train) v -= 65;
    if (count3(to) && !c3.slots && !c3.produce) v -= 20;
    return v;
  }
  if (a.type === "produce") {
    let next2;
    try {
      next2 = applyAction2(g, p.id, a);
    } catch (error) {
      rethrowPlanningBudget(error);
      return -1e4;
    }
    const before = forecast2(g, { produce: false }), after = forecast2(next2, { produce: false }), other = g.players.filter((o) => o.id !== p.id);
    let score4 = 8 + 3 * (after[p.id] - before[p.id]) + other.reduce((n, o) => n + before[o.id] - after[o.id], 0);
    const own3 = next2.players.find((o) => o.id === p.id);
    if (has16(p, "freezer") && p.milestones.freezer < g.round) for (const k2 of PRODUCTS2) score4 += Math.min(2, Math.max(0, own3.inventory[k2] - p.inventory[k2])) * g.campaigns.filter((m) => m.product === k2).length;
    return score4;
  }
  if (a.type === "campaign") {
    const medium = g.marketingSupply.find((m2) => m2.id === a.tileId), m = campaignShape2(medium, a), houses = campaignHouses2(g.board, m);
    const milestone = ["burger", "pizza"].includes(a.product) ? `${a.product}_marketed` : "drink_marketed";
    let score4 = has16(p, milestone) ? 8 : g.closed[milestone] ? 0 : 12;
    const stock = supply[a.product];
    if (!stock) return -40;
    for (const h of houses) {
      const d = distance3(g, p, h.cells), other = campaignRivalCost2(g, p, h, a.product);
      if (!Number.isFinite(d)) continue;
      const missing = h.demand.filter((k2) => supply[k2] === 0).length;
      score4 += Math.min(3, stock) * 3 / (1 + d) + (price2(p) + d <= other ? 8 : -12) - missing * 8 - (h.demand.length >= (h.garden ? 5 : 3) ? 8 : 0);
    }
    if (medium.kind === "billboard" && !has16(p, "billboard")) score4 += 8;
    if (houses.length > stock * 2) score4 -= houses.length - stock * 2;
    return score4;
  }
  if (a.type === "develop") {
    const h = a.houseId ? g.board.houses.find((h2) => h2.id === a.houseId) : { cells: rect2(a.x, a.y, a.rotate ? 3 : 2, a.rotate ? 2 : 3), demand: [] };
    const d = distance3(g, p, h.cells), enemy = Math.min(...g.players.filter((o) => o.id !== p.id).map((o) => distance3(g, o, h.cells)));
    return Number.isFinite(d) ? 12 + (finite2(enemy) - d) * 5 + h.demand.length * 2 : -30;
  }
  if (a.type === "pay") {
    const remaining = { ...p, employees: p.employees.filter((e) => !a.fire.includes(e.id)) }, saving = wages2(g, p) - wages2(g, remaining);
    if (cashFlowTrouble2(g, p)) {
      const lostIncome = Math.max(0, payrollIncome2(g, p) - payrollIncome2(g, remaining));
      const assets = a.fire.reduce((n, id) => n + assetValue2(g, p, p.employees.find((e) => e.id === id).kind) * 0.25, 0);
      return (saving - lostIncome) * 3 - assets;
    }
    const lost = a.fire.reduce((n, id) => {
      const e = p.employees.find((e2) => e2.id === id);
      return n + (lateIdleCook2(g, e) ? 0 : assetValue2(g, p, e.kind) * (g.breaks > 0 && g.bank <= 10 ? 1 : 1.8));
    }, 0);
    return saving - lost;
  }
  if (a.type === "next") return 0;
  return 1;
}

// engine/fcm12-qualified/engine/ai-bounded-fallback.mjs
function boundedFallback(observation, id) {
  const g = normalizeObservation2(observation), p = g.players.find((p2) => p2.id === id);
  const kitchen = kitchenActions2(g, id), step = g.phase === "work" ? WORK_STEPS2[g.workStep] : null;
  let pool;
  if (kitchen) pool = kitchen;
  else if (g.phase === "work" && step !== "recruit") pool = [{ type: "next" }];
  else if (g.phase === "restructure") pool = [{ type: "restructure", org: autoOrg2(g, p) }, { type: "restructure", org: [] }];
  else pool = candidateActions2(g, id);
  let best = pool.find((a) => isLegal2(g, id, a));
  if (!best) throw Error("No legal budget fallback");
  if (g.phase === "work" && (step === "recruit" || kitchen?.length > 1)) {
    const scope = { clock: () => performance.now(), deadline: performance.now() + 25 };
    let score4 = -Infinity;
    try {
      withPlanningBudget(scope, () => {
        for (const a of pool) {
          planningCheckpoint();
          if (!isLegal2(g, id, a)) continue;
          const next2 = actionScore2(g, p, a);
          if (next2 > score4) {
            score4 = next2;
            best = a;
          }
        }
      });
    } catch (e) {
      if (!isPlanningBudgetExceeded(e)) throw e;
    }
  }
  return best;
}

// engine/fcm12-qualified/engine/learning/policy-profiles.mjs
var FCM_POLICY_PROFILE2 = null;

// engine/fcm12-qualified/engine/ai-strategy.mjs
var STRATEGIES2 = ["rush", "training", "recruit_train", "recruit_price", "balanced"];
var STRATEGY_NAMES2 = { rush: "\u5FEB\u901F\u8425\u4E1A", training: "\u57F9\u8BAD\u53D1\u5C55", recruit_train: "\u62DB\u8058\u4E0E\u57F9\u8BAD", recruit_price: "\u62DB\u8058\u4E0E\u964D\u4EF7", balanced: "\u62DB\u8058\u3001\u57F9\u8BAD\u4E0E\u964D\u4EF7", counter_menu: "\u5E94\u5BF9\u9700\u6C42 \xB7 \u8865\u9F50\u83DC\u5355", counter_price: "\u5E94\u5BF9\u7ADE\u4E89 \xB7 \u8C03\u6574\u5B9A\u4EF7" };
var hash3 = (s) => {
  let h = 2166136261;
  for (const c3 of s) h = Math.imul(h ^ c3.charCodeAt(0), 16777619);
  return h >>> 0;
};
function strategyFor2(g, id, { opening } = {}) {
  const p = g.players.find((p2) => p2.id === id), kinds2 = p.employees.map((e) => e.kind), bots = g.players.filter((p2) => ["expert", "master", "professional"].includes(p2.ai));
  const chosen = opening ?? (p.ai === "professional" ? FCM_POLICY_PROFILE2?.opening : void 0);
  let base = chosen ?? STRATEGIES2[hash3(`${g.seed}:${id}`) % STRATEGIES2.length];
  if (!chosen && bots.length >= 2 && bots.some((p2) => p2.id === id)) {
    const trainingSeat = hash3(`${g.seed}:training-seat`) % bots.length, index = (bots.findIndex((p2) => p2.id === id) - trainingSeat + bots.length) % bots.length;
    const others = ["rush", "recruit_train", "recruit_price", "balanced"], offset = hash3(`${g.seed}:opening-mix`) % others.length;
    base = index === 0 ? "training" : others[(offset + index - 1) % others.length];
  }
  const market = marketContext2(g, id);
  if (g.round >= 3 && market.menuGap > 0) return "counter_menu";
  if (g.round >= 3 && market.blockedValue > 5) return "counter_price";
  if (g.round > 5 && g.bank < 70 && g.board.houses.some((h) => h.demand.length)) return "rush";
  if (kinds2.includes("guru")) return base === "balanced" ? "balanced" : "training";
  return base;
}
function strategyBias2(g, p, a, style) {
  const early = Math.max(0, 1 - (g.round - 1) / 9), owns3 = (k2) => p.employees.some((e) => e.kind === k2), train = ["training", "recruit_train", "balanced"].includes(style), price4 = ["recruit_price", "balanced"].includes(style);
  if (a.type === "reserve") {
    const desired = { rush: 100, training: 300, recruit_train: 300, recruit_price: 200, balanced: 300 }[style] ?? 200;
    const houses = g.board.houses.length, spacing = p.restaurants.length ? g.players.filter((o) => o.id !== p.id).flatMap((o) => o.restaurants).reduce((n, r) => n + Math.abs(r.x - p.restaurants[0].x) + Math.abs(r.y - p.restaurants[0].y), 0) : 0;
    return 25 - Math.abs(a.value - desired) / 4 + (a.value / 100 - 1) * (houses < 4 ? 3 : 0) + (spacing < 8 && style === "rush" && a.value === 100 ? 6 : 0);
  }
  if (a.type === "recruit") {
    if (style === "counter_price" && a.kind === "pricing_manager" && marketContext2(g, p.id).blockedValue > 5) return 60;
    if (["counter_menu", "counter_price"].includes(style) && ["recruiting_girl", "waitress", "management_trainee", "trainer"].includes(a.kind)) return -25;
    if (a.kind === "trainer" && ["recruit_train", "balanced"].includes(style) && owns3("recruiting_girl") && !p.employees.some((e) => CARDS2[e.kind].train)) return early * 125;
    if (a.kind === "recruiting_girl" && train && owns3("recruiting_girl") && !p.employees.some((e) => CARDS2[e.kind].train)) return early * -60;
    if (a.kind === "trainer" && !p.employees.some((e) => CARDS2[e.kind].train)) return early * (style === "training" ? 100 : train ? 65 : -35);
    if (a.kind === "recruiting_girl") return early * (style === "training" ? -85 : style === "rush" ? -25 : 35);
    if (a.kind === "management_trainee" && train && owns3("trainer") && !p.employees.some((e) => CARDS2[e.kind].slots)) return early * 110;
    if (a.kind === "pricing_manager" && price4 && !owns3("pricing_manager")) return early * (g.round >= 3 ? 90 : 10);
    if (a.kind === "waitress" && train) return early * -40;
    if (["marketing_trainee", "kitchen_trainee"].includes(a.kind) && style === "rush") return early * 40;
  }
  if (a.type === "restructure" && train) {
    const active8 = new Set(a.org.map((x) => x.id)), teachers = p.employees.filter((e) => active8.has(e.id) && CARDS2[e.kind].train);
    const target = p.employees.find((e) => !active8.has(e.id) && e.status !== "busy" && ["management_trainee", "junior_vp", "vice_president"].includes(e.kind));
    if (teachers.length && target && !owns3("guru") && g.stock.guru > 0) return early * (style === "training" ? 65 : 30);
  }
  if (a.type === "train" && train) {
    const to = a.path.at(-1);
    if (["junior_vp", "vice_president", "guru", "coach"].includes(to)) return early * (style === "training" ? 70 : 40);
    if (price4 && to === "discount_manager") return early * 40;
  }
  return 0;
}

// engine/fcm12-qualified/engine/ai-search.mjs
var SEARCH_SCHEMA2 = 24;
var SEARCH_PROFILES2 = {
  expert: { nodes: 600, rollouts: 12, width: 5, horizon: 36, rounds: 1, thinkMs: 700, risk: 0, explore: 0.9 },
  master: { nodes: 1800, rollouts: 24, width: 7, horizon: 60, rounds: 2, thinkMs: 1500, risk: 0.15, explore: 1.1 },
  professional: { nodes: 3500, rollouts: 40, width: 9, horizon: 80, rounds: 2, thinkMs: 2400, risk: 0.25, explore: 1.25 }
};
var hash4 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
var random3 = (seed2) => {
  let x = seed2 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
};
var clamp4 = (n, l, h) => Math.max(l, Math.min(h, n));
var policyCache2 = /* @__PURE__ */ new Map();
var networkKeys2 = /* @__PURE__ */ new WeakMap();
var networkSequence2 = 0;
var networkKey2 = (model) => {
  if (!model) return "baseline";
  if (!networkKeys2.has(model.network)) networkKeys2.set(model.network, ++networkSequence2);
  return model.id + ":" + networkKeys2.get(model.network);
};
function observationKey2(observation, id) {
  planningCheckpoint();
  const g = normalizeObservation2(observation);
  delete g.log;
  delete g.version;
  delete g.pendingPlayers;
  delete g.submitted;
  return hash4(JSON.stringify([id, g])).toString(16);
}
function rootPrior2(g, p, a, style, { development = false, economy = false, jointTraining = false, conversion = false, continuation = false } = {}) {
  planningCheckpoint();
  return actionScore2(g, p, a, style, { economy, jointTraining, conversion, continuation }) + strategyBias2(g, p, a, style) * (economy ? jointTraining ? conversion ? 0 : 0.1 : 0.35 : 1) + (economy && a.type === "restructure" ? 0 : marketActionScore2(g, p, a, marketContext2(g, p.id)) * (economy ? 0.25 : 1)) + (development && !jointTraining ? developmentActionBonus2(g, p, a) : 0);
}
function rankedActions2(g, id, { wide = true, limit = 16, style = strategyFor2(g, id), valueModel: valueModel3 = null, development = false, economy = false, jointTraining = false, conversion = false, conversionBudget = 3 } = {}) {
  planningCheckpoint();
  const p = g.players.find((p2) => p2.id === id), candidates = [];
  for (const a of tacticalCandidates2(g, id, { wide, economy })) {
    planningCheckpoint();
    const prior = rootPrior2(g, p, a, style, { development, economy, jointTraining, conversion });
    if (isLegal2(g, id, a)) noteCompletedCandidate(g, id, a, prior);
    candidates.push({ a, prior });
  }
  candidates.sort((a, b) => b.prior - a.prior);
  if (economy && jointTraining && conversion && conversionBudget > 0) {
    const selected = [], add = (row) => {
      if (row && selected.length < Math.min(3, conversionBudget) && !selected.includes(row) && isLegal2(g, id, row.a)) selected.push(row);
    };
    add(candidates[0]);
    if (g.phase === "work" && g.workStep === 0) {
      if (!p.employees.some((e) => CARDS2[e.kind].marketing)) add(candidates.find((r) => r.a.type === "recruit" && r.a.kind === "marketing_trainee"));
      if (!p.employees.some((e) => CARDS2[e.kind].train)) add(candidates.find((r) => r.a.type === "recruit" && r.a.kind === "trainer"));
    } else if (g.phase === "restructure") {
      add(candidates.find((r) => r.a.org?.some((x) => p.employees.some((e) => e.id === x.id && CARDS2[e.kind].train))));
      add(candidates.find((r) => r.a.org?.some((x) => p.employees.some((e) => e.id === x.id && CARDS2[e.kind].marketing))));
    }
    for (const row of candidates) add(row);
    const refined = selected.map((row) => ({ row, prior: rootPrior2(g, p, row.a, style, { development, economy, jointTraining, conversion, continuation: true }) }));
    if (g.phase === "restructure" && refined.length) {
      const common = refined[0].prior - refined[0].row.prior;
      for (const row of candidates) row.prior += common;
    }
    for (const { row, prior } of refined) row.prior = prior;
    candidates.sort((a, b) => b.prior - a.prior);
  }
  const learned = valueModel2("fcm", valueModel3), poolLimit = learned ? Math.min(32, Math.max(12, limit * 2)) : limit;
  const out = [];
  for (const row of candidates) {
    if (isLegal2(g, id, row.a)) out.push(row);
    if (out.length >= poolLimit) break;
  }
  if (learned) {
    const before = learnedValue2("fcm", g, id, learned);
    for (const row of out) row.prior += (learnedValue2("fcm", applyAction2(g, id, row.a), id, learned) - before) * 18;
    out.sort((a, b) => b.prior - a.prior);
    out.splice(limit);
  }
  if (g.phase === "work" && !kitchenActions2(g, id) && !out.some((x) => x.a.type === "next") && isLegal2(g, id, { type: "next" })) out.push({ a: { type: "next" }, prior: 0 });
  if (!out.length) throw new Error(`\u641C\u7D22\u672A\u627E\u5230\u5408\u6CD5\u884C\u52A8\uFF1A${g.phase}/${WORK_STEPS2[g.workStep] ?? ""}`);
  return out;
}
function sampleWorld2(observation, id, seed2) {
  planningCheckpoint();
  const g = normalizeObservation2(observation), rnd = random3(seed2);
  for (const p of g.players) {
    if (p.reserve === void 0) p.reserve = [100, 200, 300][Math.floor(rnd() * 3)];
    if (g.phase === "restructure" && g.submitted?.includes(p.id) && p.id !== id) {
      const opts = organizationCandidates2(g, p);
      g.submissions[p.id] = opts[Math.floor(rnd() * Math.min(opts.length, 4))]?.org ?? [];
    }
  }
  return g;
}
function policyAction2(g, id, style, seed2, valueModel3 = null, { development = false, economy = false, jointTraining = false, conversion = false } = {}) {
  planningCheckpoint();
  const cacheKey = observationKey2(g, id) + style + networkKey2(valueModel2("fcm", valueModel3)) + ":dev" + Number(development) + ":eco" + Number(economy) + ":joint" + Number(jointTraining) + ":convert" + Number(conversion);
  let rows2 = policyCache2.get(cacheKey);
  if (!rows2) {
    rows2 = rankedActions2(g, id, { wide: false, limit: 3, style, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget: 0 });
    if (policyCache2.size > 2500) policyCache2.clear();
    policyCache2.set(cacheKey, rows2);
  }
  const r = random3(seed2)();
  return rows2[r < 0.85 ? 0 : Math.min(rows2.length - 1, r < 0.96 ? 1 : 2)].a;
}
function responseStyle2(g, id, seed2, mode = "league") {
  planningCheckpoint();
  if (mode === "legacy") return ["balanced", "price", "growth", "expansion"][(seed2 + g.players.findIndex((p2) => p2.id === id)) % 4];
  const p = g.players.find((p2) => p2.id === id), rnd = random3(hash4(id + ":" + seed2));
  if (["expert", "master", "professional"].includes(p?.ai) && rnd() < 0.75) return strategyFor2(g, id);
  return strategyFor2(g, id, { opening: STRATEGIES2[Math.floor(rnd() * STRATEGIES2.length)] });
}
function searchRoots2(g, id, { width, style, valueModel: valueModel3 = null, diverse = true, development = false, economy = false, jointTraining = false, conversion = false, conversionBudget = 3 }) {
  planningCheckpoint();
  const primary = rankedActions2(g, id, { limit: width, style, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget });
  if (economy && jointTraining && conversion) return primary;
  if (!diverse || width < 4 || g.phase !== "work" || !["recruit", "train"].includes(WORK_STEPS2[g.workStep])) return primary;
  const selected = [], keys = /* @__PURE__ */ new Set(), add = (row) => {
    const key3 = JSON.stringify(row.a);
    if (!keys.has(key3) && selected.length < width) {
      selected.push(row);
      keys.add(key3);
    }
  };
  add(primary[0]);
  const p = g.players.find((p2) => p2.id === id), biasScale = economy ? jointTraining ? 0.1 : 0.35 : 1, pool = tacticalCandidates2(g, id, { wide: false, economy }).map((a) => ({ a, base: rootPrior2(g, p, a, style, { development, economy, jointTraining, conversion }) - strategyBias2(g, p, a, style) * biasScale })).filter((row) => isLegal2(g, id, row.a));
  const model = valueModel2("fcm", valueModel3), before = model ? learnedValue2("fcm", g, id, model) : 0;
  for (const alternative of STRATEGIES2) {
    const row = [...pool].sort((a, b) => b.base + strategyBias2(g, p, b.a, alternative) * biasScale - (a.base + strategyBias2(g, p, a.a, alternative) * biasScale))[0];
    if (!row) continue;
    const prior = row.base + strategyBias2(g, p, row.a, style) * biasScale + (model ? (learnedValue2("fcm", applyAction2(g, id, row.a), id, model) - before) * 18 : 0);
    add({ a: row.a, prior });
  }
  for (const row of primary) add(row);
  return selected;
}
function beginSearch2(observation, id, level = "expert", overrides = {}) {
  planningCheckpoint();
  const started = Date.now(), { valueModel: valueModel3 = level === "professional" ? true : null, opening, ...budgetOverrides } = overrides, profile = { ...SEARCH_PROFILES2[level], ...level === "professional" ? FCM_POLICY_PROFILE2?.search ?? {} : {}, ...budgetOverrides };
  if (!SEARCH_PROFILES2[level]) throw new Error("\u672A\u77E5\u9AD8\u9636 AI \u6863\u4F4D");
  const key3 = observationKey2(observation, id), seed2 = hash4(key3 + level), g = sampleWorld2(observation, id, seed2);
  setPlanningRoot(g, id);
  const style = strategyFor2(g, id, { opening }), ranked = searchRoots2(g, id, { width: profile.width, style, valueModel: valueModel3, development: profile.development, economy: profile.economy, jointTraining: profile.jointTraining, conversion: profile.conversion, conversionBudget: profile.conversionBudget, diverse: level === "professional" && profile.diverse !== false });
  const important = g.phase === "restructure" || g.phase === "work" && ["recruit", "train", "campaign", "develop", "restaurant"].includes(WORK_STEPS2[g.workStep]);
  const direct = !important || ranked.length === 1;
  const job = { schema: SEARCH_SCHEMA2, style, opening, continuations: {}, key: key3, id, level, seed: seed2, profile, valueModel: valueModel3, round: g.round, arms: ranked.map(({ a, prior }) => ({ a, prior, visits: 0, sum: 0, worst: null, samples: [] })), nodes: 0, rollouts: 0, elapsedMs: Date.now() - started, active: null, done: direct, reason: direct ? "direct" : null, baseValue: evaluate2(g, id, style, valueModel3, profile) };
  return job;
}
function selectArm2(job) {
  planningCheckpoint();
  const unseen = job.arms.findIndex((a) => a.visits === 0);
  if (unseen >= 0) return unseen;
  let best = 0, value2 = -Infinity;
  for (let i = 0; i < job.arms.length; i++) {
    const a = job.arms[i], mean = a.sum / a.visits, ucb = mean + job.profile.explore * Math.sqrt(Math.log(job.rollouts + 1) / a.visits);
    if (ucb > value2) {
      value2 = ucb;
      best = i;
    }
  }
  return best;
}
function finishRollout2(job) {
  planningCheckpoint();
  const cursor = job.active, arm = job.arms[cursor.arm];
  const reward = clamp4((evaluate2(cursor.state, job.id, job.style, job.valueModel, job.profile) - job.baseValue) / 60, -200, 200);
  for (const node of cursor.path ?? []) {
    if (Object.keys(job.continuations ?? {}).length >= 24 && !job.continuations[node.key]) continue;
    const rows2 = (job.continuations ??= {})[node.key] ??= [];
    let row = rows2.find((r) => JSON.stringify(r.a) === JSON.stringify(node.a));
    if (!row) {
      if (rows2.length >= 5) continue;
      row = { a: node.a, visits: 0, sum: 0, worst: null };
      rows2.push(row);
    }
    row.visits++;
    row.sum += reward;
    row.worst = row.worst === null ? reward : Math.min(row.worst, reward);
  }
  (arm.samples ??= []).push(reward);
  arm.visits++;
  arm.sum += reward;
  arm.worst = arm.worst === null ? reward : Math.min(arm.worst, reward);
  job.rollouts++;
  job.active = null;
}
function bestAction2(job) {
  planningCheckpoint();
  const visited = job.arms.filter((a) => a.visits);
  if (!visited.length) return job.arms[0].a;
  const scale = Math.max(1, ...job.arms.map((a) => Math.abs(a.prior)));
  const priorWeight = Number.isFinite(job.profile.priorWeight) ? clamp4(job.profile.priorWeight, 0, 3) : 1.5;
  const value2 = (a) => {
    const mean = a.sum / a.visits, tail = [...a.samples ?? [a.worst]].sort((a2, b) => a2 - b).slice(0, Math.max(1, Math.ceil(a.visits * 0.25))), downside = tail.reduce((n, v) => n + v, 0) / tail.length;
    return mean - job.profile.risk * (mean - downside) + a.prior / scale * priorWeight;
  };
  return [...visited].sort((a, b) => value2(b) - value2(a) || b.prior - a.prior)[0].a;
}
function searchProgress2(job) {
  planningCheckpoint();
  return { playerId: job.id, level: job.level, strategy: STRATEGY_NAMES2[job.style] ?? "\u7EFC\u5408\u8BC4\u4F30", nodes: job.nodes, nodeBudget: job.profile.nodes, rollouts: job.rollouts, computeMs: job.elapsedMs, percent: job.done ? 100 : Math.min(99, Math.floor(Math.max(job.nodes / job.profile.nodes, job.rollouts / job.profile.rollouts, job.elapsedMs / job.profile.thinkMs) * 100)) };
}
function advanceSearch2(observation, job, { maxMs = 90, maxNodes = 180, signal, clock = Date.now } = {}) {
  planningCheckpoint();
  if (signal?.aborted) throw new Error("\u641C\u7D22\u5DF2\u53D6\u6D88");
  if (job.schema !== SEARCH_SCHEMA2 || job.key !== observationKey2(observation, job.id)) job = beginSearch2(observation, job.id, job.level, { ...job.profile, opening: job.opening, ...Object.hasOwn(job, "valueModel") ? { valueModel: job.valueModel } : {} });
  if (job.done) return { job, action: bestAction2(job), progress: searchProgress2(job) };
  const started = clock(), wallStarted = Date.now(), startNodes = job.nodes;
  while (Date.now() - wallStarted < maxMs && job.nodes - startNodes < maxNodes) {
    if (signal?.aborted) throw new Error("\u641C\u7D22\u5DF2\u53D6\u6D88");
    if (!job.active) {
      const arm = selectArm2(job), seed2 = job.seed + Math.imul(job.rollouts + 1, 2654435761) >>> 0;
      let g2 = sampleWorld2(observation, job.id, seed2);
      try {
        g2 = applyAction2(g2, job.id, job.arms[arm].a);
      } catch (error) {
        rethrowPlanningBudget(error);
        (job.arms[arm].samples ??= []).push(-100);
        job.arms[arm].visits++;
        job.arms[arm].sum -= 100;
        job.arms[arm].worst = -100;
        job.rollouts++;
        continue;
      }
      g2.log = [];
      job.nodes++;
      job.active = { arm, state: g2, steps: 1, seed: seed2, path: [], ownTurn: g2.phase === "work" && g2.order[g2.workPlayer] === job.id };
    }
    const cursor = job.active, g = cursor.state;
    if (g.phase === "finished" || g.round >= job.round + job.profile.rounds || cursor.steps >= job.profile.horizon) {
      finishRollout2(job);
    } else {
      const id = actorIds2(g)[0];
      if (!id) {
        finishRollout2(job);
        continue;
      }
      const style = id === job.id ? strategyFor2(g, id, { opening: job.opening }) : responseStyle2(g, id, cursor.seed, job.profile.opponentMode);
      try {
        const a = policyAction2(g, id, style, cursor.seed + cursor.steps * 17, id === job.id ? job.valueModel : null, id === job.id ? job.profile : {});
        if (cursor.ownTurn && id === job.id && g.phase === "work" && g.round === job.round) (cursor.path ??= []).push({ key: observationKey2(viewFor2(g, id), id), a });
        else cursor.ownTurn = false;
        cursor.state = applyAction2(g, id, a);
        cursor.state.log = [];
        cursor.steps++;
        job.nodes++;
      } catch (error) {
        rethrowPlanningBudget(error);
        finishRollout2(job);
      }
    }
    const visited = job.arms.filter((a) => a.visits >= 2), stable = visited.length === job.arms.length && job.rollouts >= job.arms.length * 3 && job.rollouts >= 24 && (() => {
      const values3 = visited.map((a) => a.sum / a.visits).sort((a, b) => b - a);
      return values3[0] - values3[1] > 2;
    })();
    if (stable || job.nodes >= job.profile.nodes || job.rollouts >= job.profile.rollouts || job.elapsedMs + clock() - started >= job.profile.thinkMs) {
      if (job.active) finishRollout2(job);
      job.done = true;
      job.reason = stable ? "stable" : job.nodes >= job.profile.nodes ? "nodes" : job.rollouts >= job.profile.rollouts ? "rollouts" : "time";
      break;
    }
  }
  job.elapsedMs += clock() - started;
  return { job, action: job.done ? bestAction2(job) : null, progress: searchProgress2(job) };
}
function continuationMemory2(job) {
  planningCheckpoint();
  return { schema: SEARCH_SCHEMA2, id: job.id, level: job.level, round: job.round, entries: job.continuations ?? {} };
}
function reusableAction2(observation, id, level, memory, { economy = level === "professional" && FCM_POLICY_PROFILE2?.search?.economy } = {}) {
  planningCheckpoint();
  if (!memory || memory.schema !== SEARCH_SCHEMA2 || memory.id !== id || memory.level !== level || memory.round !== observation.round || observation.phase !== "work") return null;
  if (WORK_STEPS2[observation.workStep] === "produce") return null;
  if (economy && ["recruit", "train", "campaign"].includes(WORK_STEPS2[observation.workStep])) return null;
  const g = normalizeObservation2(observation);
  const rows2 = memory.entries?.[observationKey2(g, id)]?.filter((r) => r.visits >= 2 && isLegal2(g, id, r.a));
  if (!rows2?.length) return null;
  return [...rows2].sort((a, b) => b.sum / b.visits - a.sum / a.visits)[0].a;
}

// engine/fcm12-qualified/engine/ai-observation.mjs
function decisionObservation2(g, id) {
  const observation = normalizeObservation2(viewFor2(g, id));
  delete observation.pendingPlayers;
  delete observation.version;
  delete observation.log;
  if (["reserve", "restructure"].includes(g.phase)) {
    observation.submitted = [];
    observation.ready = [];
  } else delete observation.submitted;
  return observation;
}
var decisionKey2 = (observation) => JSON.stringify(observation);

// engine/fcm12-qualified/engine/ai-work-plan.mjs
var ownsTurn2 = (g, id, round) => g.phase === "work" && g.round === round && g.order[g.workPlayer] === id;
var totals2 = () => ({ nodes: 0, rollouts: 0, computeMs: 0, searches: 0, reused: 0, budgetExhaustions: 0 });
function computeWorkPlan2(task, options, decide) {
  const { id, level, observation, version } = task, key3 = decisionKey2(observation), old = task.record ?? {};
  const valid = old.key === key3 && old.workPlan?.schema === SEARCH_SCHEMA2 && old.workPlan?.level === level;
  const plan = valid ? old.workPlan : {
    schema: SEARCH_SCHEMA2,
    level,
    round: observation.round,
    startStep: observation.workStep,
    state: normalizeObservation2(observation),
    actions: [],
    stepActions: 0,
    stats: totals2(),
    percent: 0,
    child: null,
    memory: null,
    startedAt: Date.now()
  };
  plan.startedAt ??= Date.now();
  const { maxMs = 180, maxNodes = Math.max(180, Math.round(maxMs * 6)) } = options;
  const start = Date.now(), startNodes = plan.stats.nodes + (plan.child?.progress?.nodes ?? 0);
  const turnBudget = { expert: 4e3, master: 6e3, professional: 8e3 }[level] ?? 8e3;
  const bounded = !!options.searchOptions?.latencyBounded;
  const searchBudget = bounded || options.searchOptions?.economy && options.searchOptions?.jointTraining && options.searchOptions?.conversion ? Math.max(0, turnBudget - 2e3) : turnBudget;
  let first = true;
  while (ownsTurn2(plan.state, id, plan.round)) {
    const usedNodes = plan.stats.nodes + (plan.child?.progress?.nodes ?? 0) - startNodes;
    if (!first && (Date.now() - start >= maxMs || usedNodes >= maxNodes)) break;
    first = false;
    const step = plan.state.workStep, obs = decisionObservation2(plan.state, id);
    const child = decide(
      {
        ...task,
        wholeTurn: false,
        observation: obs,
        record: plan.child,
        memory: plan.memory,
        // An older single-action checkpoint is safe only for the unchanged first step.
        legacySearch: plan.actions.length === 0 ? task.legacySearch : null
      },
      { ...options, maxMs: Math.max(0, maxMs - (Date.now() - start)), maxNodes: Math.max(0, maxNodes - usedNodes), remainingTurnMs: bounded ? Math.max(0, searchBudget - (Date.now() - plan.startedAt)) : void 0, forceBasic: Date.now() - plan.startedAt > searchBudget }
    );
    plan.child = child;
    if (!child.action) break;
    plan.state = applyAction2(plan.state, id, child.action);
    plan.state.log = [];
    plan.actions.push(child.action);
    plan.memory = child.memory ?? plan.memory;
    for (const name of ["nodes", "rollouts", "computeMs", "budgetExhaustions"]) plan.stats[name] = (plan.stats[name] ?? 0) + (child.progress?.[name] ?? 0);
    if ((child.progress?.nodes ?? 0) > 0) plan.stats.searches++;
    if (child.reason === "reused") plan.stats.reused++;
    plan.stepActions = plan.state.workStep === step ? plan.stepActions + 1 : 0;
    plan.child = null;
  }
  const done = !ownsTurn2(plan.state, id, plan.round), current = plan.child?.progress ?? {};
  const part = 1 - Math.pow(0.5, plan.stepActions) + (current.percent ?? 0) / 100 * Math.pow(0.5, plan.stepActions + 1);
  const percent = done ? 100 : Math.min(99, Math.floor(100 * (plan.state.workStep - plan.startStep + part) / (WORK_STEPS2.length - plan.startStep)));
  plan.percent = Math.max(plan.percent, percent);
  const progress = {
    playerId: id,
    level,
    scope: "work-turn",
    round: plan.round,
    percent: plan.percent,
    stage: done ? "\u5B8C\u6210\u8425\u4E1A\u89C4\u5212" : STEP_NAMES2[WORK_STEPS2[plan.state.workStep]],
    plannedActions: plan.actions.length,
    ...plan.stats,
    nodes: plan.stats.nodes + (current.nodes ?? 0),
    rollouts: plan.stats.rollouts + (current.rollouts ?? 0),
    computeMs: plan.stats.computeMs + (current.computeMs ?? 0)
  };
  return {
    key: key3,
    sourceKey: key3,
    sourceVersion: version,
    speculative: false,
    done,
    progress,
    reason: "work-plan",
    ...done ? { actions: plan.actions, memory: plan.memory } : { workPlan: plan }
  };
}

// engine/fcm12-qualified/engine/ai-parallel.mjs
var high2 = (level) => ["expert", "master", "professional"].includes(level);
function computeAITask2(task, options = {}) {
  if (task.wholeTurn && !task.speculative && task.observation.phase === "work") return computeWorkPlan2(task, options, computeSingleTask2);
  return computeSingleTask2(task, options);
}
function computeSingleTask2(task, options = {}) {
  if (!options.searchOptions?.latencyBounded) return computeUnboundedTask(task, options);
  const started = performance.now(), fallback = () => boundedFallback(task.observation, task.id), limit = Math.max(0, Math.min(750, options.remainingTurnMs ?? 750));
  const scope = { clock: options.budgetClock ?? (() => performance.now()), deadline: 0, best: null };
  scope.deadline = scope.clock() + limit;
  const done = (action, reason) => ({ key: decisionKey2(task.observation), sourceKey: decisionKey2(task.observation), sourceVersion: task.version, speculative: false, done: true, action, reason, progress: { playerId: task.id, level: task.level, percent: 100, nodes: 0, rollouts: 0, computeMs: performance.now() - started, budgetExhaustions: 1 } });
  if (options.forceBasic || limit <= 0) return done(fallback(), "turn-budget-bounded");
  try {
    return withPlanningBudget(scope, () => computeUnboundedTask(task, options));
  } catch (e) {
    if (!isPlanningBudgetExceeded(e)) throw e;
    return done(scope.best?.action ?? fallback(), "decision-budget-bounded");
  }
}
function computeUnboundedTask(task, { maxMs = 180, maxNodes = Math.max(180, Math.round(maxMs * 6)), clock, forceBasic = false, searchOptions = {} } = {}) {
  const { id, level, speculative, observation, version } = task, sourceKey = decisionKey2(observation);
  if (speculative) return { sourceKey, sourceVersion: version, speculative: true, unavailable: true, done: true };
  const old = task.record?.speculative ? {} : task.record ?? {}, obs = observation;
  const key3 = decisionKey2(obs), matches = old.key === key3, kitchen = kitchenActions2(obs, id);
  if (matches && old.done && old.action && !kitchen) return { ...old, sourceKey, sourceVersion: version, speculative: false };
  const record2 = { key: key3, sourceKey, sourceVersion: version, speculative, done: false, memory: old.memory ?? task.memory ?? null };
  const valueModel3 = Object.hasOwn(searchOptions, "valueModel") ? searchOptions.valueModel : level === "professional" ? true : null;
  const development = searchOptions.development ?? (level === "professional" ? FCM_POLICY_PROFILE2?.search?.development ?? false : false);
  const economy = searchOptions.economy ?? (level === "professional" ? FCM_POLICY_PROFILE2?.search?.economy ?? false : false);
  const jointTraining = searchOptions.jointTraining ?? (level === "professional" ? FCM_POLICY_PROFILE2?.search?.jointTraining ?? false : false);
  const conversion = searchOptions.conversion ?? (level === "professional" ? FCM_POLICY_PROFILE2?.search?.conversion ?? false : false);
  if (forceBasic || !high2(level)) return { ...record2, done: true, action: forceBasic ? rankedActions2(normalizeObservation2(obs), id, { wide: false, limit: 6, valueModel: valueModel3, development, economy, jointTraining, conversion, conversionBudget: 0 })[0].a : chooseAction2(normalizeObservation2(obs), id, level), progress: { playerId: id, level, percent: 100, nodes: 0, rollouts: 0, computeMs: 0 }, reason: forceBasic ? "turn-budget" : "basic" };
  const reused = reusableAction2(obs, id, level, record2.memory, { economy });
  if (reused) return { ...record2, done: true, action: reused, progress: { playerId: id, level, percent: 100, nodes: 0, rollouts: 0, computeMs: 0 }, reason: "reused" };
  let search = matches && !kitchen ? old.search : null;
  if (!search && !kitchen && task.legacySearch?.id === id && task.legacySearch.key === observationKey2(obs, id)) search = task.legacySearch;
  search ??= beginSearch2(obs, id, level, searchOptions);
  const result = advanceSearch2(obs, search, { maxMs, maxNodes, clock });
  if (!result.action) return { ...record2, search: result.job, progress: result.progress };
  const memory = continuationMemory2(result.job), previous = record2.memory;
  if (previous?.schema === SEARCH_SCHEMA2 && previous.id === id && previous.level === level && previous.round === obs.round) memory.entries = { ...previous.entries, ...memory.entries };
  memory.entries = Object.fromEntries(Object.entries(memory.entries).slice(-48));
  return { ...record2, done: true, action: result.action, progress: result.progress, reason: result.job.reason, memory };
}

// engine/fcm12-qualified/qualified-model.mjs
var qualified_model_default = { "kind": "fcm-native-first-work-action-pair-credit-v1", "featureSchema": "public-fcm-first-work-action-v1", "targetProtocol": "actual-native-work-action-win-credit-difference-v1", "network": { "schema": 1, "input": 282, "hidden": 24, "w1": [-0.070536942544167, -0.030217738605831882, 0.037065475904399306, 0.012361705413524209, 0.02683363549688404, 0.07352394428640455, 0.06061221190810154, -0.06801391682693331, 0.004264315739832222, 0.049593854843732806, 0.02270405956209643, -0.04374535368278084, -0.0565802108880041, 0.026337987948757895, 0.07278608856479284, 0.040522274367952825, -0.021329631007677985, 0.06183522011857308, -0.06660092978603156, 0.018067282153064912, -0.006911786430930946, 0.025462693658788296, -0.017810044055504095, -0.059384345276984274, -0.030004007019352106, 0.08055929487037682, 0.016849578377597388, -0.06338325745822736, -0.05526301292095823, -0.026233012994332998, -0.003135807394732634, -0.013551684517166375, 0.002890224811615405, -0.03217787284206933, 0.03717873844408136, -0.03844803786171353, -0.010331531692059357, 0.022167864770641553, 0.06821737889953801, -0.05124600137702243, 0.05472499255771926, 0.06837492809887817, 0.03751921727587854, -0.05963446416030257, 0.014009853898635925, -0.0768984802251955, 0.0019829224082426886, -0.033255641908304295, 0.026702359313570338, -0.013845007836813372, 0.05956955237071707, -0.017859543654022276, -0.0625369081186638, 0.02087100656967848, -0.01812371322201881, 0.00871896427124211, -0.037874277092540536, -0.02125009548044617, -0.06174670145929536, 0.017708665527101285, 0.023612800774738745, 0.019800983387477895, 0.018597952940429832, 0.0779397649882849, -0.059769392367664785, -0.02333875736747608, 0.03872423835918482, 0.016589711173908575, -0.04372836807869872, 0.012670775894995968, 0.019484576787704336, -0.0013296168860076347, -0.04588666152345231, 0.013870756864685281, 0.025908933105754782, -0.013633412537069562, 0.0667775041816406, 0.019911304658128088, 0.010056228698245342, 0.04691320484896149, -0.05905741527578807, -0.04750957999115257, 0.026701351140938166, -0.07735566468797701, -0.010655775479225993, 0.06665122896314521, 0.009047569736650624, 0.03063458129438806, -0.039653235878446026, -0.014257827298640113, -0.020862538589857805, 0.050733767672088564, 0.0017111180029931988, 0.06128682242535711, 0.06050357931510207, 0.019574518184772433, -0.00879313252367082, 0.04075441612423731, -0.03345752445287656, 0.0012425343317949695, -0.021751855426739335, -0.02822461492464086, -0.05196395113004665, 0.002168448055708958, -0.04616152959826967, -0.04627009645117724, -0.026701402761559627, -0.026180749736300923, -0.04645486372621333, 0.08013302047441832, 0.053864431407229366, -0.004062370940444734, 5689503182528374e-19, 0.06047874392244536, 0.025401803552857323, 0.07264313320791842, 0.06545039186124534, 0.04120551780466471, -0.06276310159542717, -0.015202263127540252, -0.07206158605005909, -0.06572170510058978, 0.020106386362844945, 0.04720085583804509, 0.013252598062070837, -0.006246993023524399, 0.0331509081857108, -0.04859768393272654, -0.015375662367357554, 0.00902362939644596, 0.05397703822673997, 0.025925363625522325, -0.07946285790095015, -0.04720264425059114, -0.017843349738097192, 0.07788308112939889, 0.06615644109870508, 6556851564754705e-19, 0.012313058304873267, 0.06371621031242394, -0.06889257745524809, 0.07384135523336369, -0.06155906938881837, 0.06104300535834522, 0.04647079527173745, -0.02766685310240365, 2404320922162412e-19, -0.012464265971004508, 0.034182224181963955, -0.005684975334157964, -0.014256161628985105, -0.05844340140458609, 0.040115948167154525, -0.011715549044324723, 0.04290994294166073, 0.003165444731844646, 0.01262181448645564, 0.02608636574040671, -0.04398392163405922, 0.04243930258452834, -0.07862912391555706, 0.006780814722745928, 0.02183414871459572, 0.057524821740205505, -0.015665631566496783, -0.034639245626939257, 0.06152637716853923, 0.059658244263744026, 0.07696143621804595, -0.04295645838524447, 0.02366694337232151, -0.014923653114055564, -0.0024828205281351595, -0.04913435096254497, 0.0035128766017478645, -0.05216606650699696, 0.06673535625428813, 0.04398514044226686, 0.07697168775545146, -0.026744235093022897, -0.06640678704099072, -0.05183007997193391, 0.0450213540782253, -0.031193643425773947, 0.0039487000172157985, -0.051951725727162903, -0.03024844012705704, 0.07660810186529729, -0.0780631154241637, 0.0772428994349387, -0.020180061678838058, -0.0286807242304209, -0.058679165443909095, -0.01803482062052634, 0.06237095820170776, 2984308298416076e-19, -0.03567289176239498, 0.0012276449094650354, 0.05395087478637449, 0.06156060178894107, -0.030099620016263807, -0.07919912913090028, 0.0060209640325432625, -0.054892497749399104, 0.006167205215924568, 0.047848728483264845, -0.030852940462581593, -0.00553456698203453, 0.07102111294516024, 0.04518351253438928, 0.036855595918309364, -0.020211682654665723, -0.04789559968703808, 0.01929444887153111, -0.038595537981494496, 0.022934816325933534, -0.020313103185513756, -0.008646900962188833, 0.06731265689036198, 0.05854292107602124, -0.07837435659950966, 0.036755677030406775, -0.059626089897720586, 0.061400163375782246, -0.03291437057186299, 0.00918998401310275, 0.03032799759148704, -0.013564212690535983, -0.037613813080420305, -0.0050629294002687165, 0.05684821865313227, 0.07517976844478638, -0.05525338709294315, 0.0014857924581446495, -0.029847518756406382, 0.017249545688180982, -0.05431590366483223, 0.031295642058842894, 0.015638735544329874, -0.0070430033484215416, 0.021977523630338378, -0.044560106414278135, 0.033135736502157176, 0.06674343251534985, -0.0161735049705138, 0.015672085623158048, -0.04626374490073667, 0.011150593261282897, -0.06664366112637077, 0.05248168581256393, 0.007873997563602348, -0.07077521074355622, 0.07225507452049404, -0.016197586415198643, 0.023799764093077685, -0.08069899877637532, -0.01731654091897729, -0.010789202955180606, -0.05341808405391968, -0.06234132955309527, -0.07607582026388927, -0.05212688265642724, 0.03200608843142723, 0.0782066903793576, 0.07023503674505387, -0.010058900999618899, 0.06533510146225316, 0.050166716455888063, -0.02712542932330596, -0.06733663105922078, 0.04132810190871948, -0.07937452684707495, 0.013723510134987835, 0.06635267518987066, 0.0562617353761005, -0.07972642991427037, -0.04040368414171694, -0.06493513351040323, 0.02026906500641198, 0.0669186028844089, 0.007858274472000635, -0.036758520469327496, -0.056435779219335715, 0.06509951641797823, -0.005992533062734889, -0.0472956711242556, 0.040133121697404635, 0.07203645837442588, -0.07221061413607656, 0.04315015212009335, -0.01605757191385576, 0.013206093925341316, 0.03283549800326054, 0.04314763409737852, -0.021828327099988797, 0.038357563865851436, -0.03456408163072454, 0.0728013590703664, -0.02807724917511154, -0.07672527640303813, 0.06434287907765872, 0.0454515869057599, 0.06226241566303559, 0.011419206998237392, -0.0028023672837929354, -0.07672701584810827, -8104562366398361e-19, -0.03494132971153996, -0.041527020181136014, -0.01452895685575423, -0.07619858800421692, -0.03876947720126457, 0.01142662728481899, 0.03095951253436623, -0.02915878236671042, -0.06152667913654079, -0.03333175641684859, -0.01230480035875929, -0.032539946508984806, -0.05099825828212733, 0.03325642037047024, 0.023124402799287052, -0.07181766052906237, -0.003354477679755215, -0.06447370953898553, -0.01914977672631272, -0.028330541604898136, -0.03424266521315369, -0.0497064803234304, 0.06793140759310627, -0.06475455332637813, -0.05134909180741301, 0.021984929282080127, 0.020831737765395028, 0.07221640420293006, -0.04739404449188313, -0.07660878847254696, 0.05154257176974262, 0.07722544633682087, -0.03306404355488103, 0.05461550926497671, 6328709731869229e-19, 0.040008555043014565, 0.06523517213410936, 0.03961885497763302, -0.05065895578892332, 0.02980804935457746, 0.012433559893439012, 0.022054745025088526, -0.05888994803136083, -0.03274263835596235, 0.018705376997686905, 0.07933264774454438, 0.01967000882024915, 0.0014809291532855797, 0.026280771730944605, -0.024405630295325387, -0.03617883889546167, 0.05601057866229285, 0.05966459574450215, 0.05661792945708861, 0.007577170143329501, -0.07577916094629307, -0.07718902249751378, -0.007232935679348964, -0.02751769400734738, 0.014960842616717185, -0.0065774457790762795, 0.06853346465578504, -0.06740045920427522, -0.0773598542473051, -0.06324545583358726, -0.016839879150273063, 0.07715385989144737, -0.06657547807517974, 0.0034610192208117015, 0.043891225984800004, 0.001401253338101002, -0.014189824288868043, 0.07094302675729253, -0.05324098321081832, -0.042328877438352924, -0.004242191398934945, -0.03814546338936592, 0.060045626298092555, -0.03493738972603422, 0.03090347950070137, 0.005154752595603128, -0.04400835513297998, -0.06624468341622099, -0.06247171479730725, -7665246206200657e-20, 0.04305832146642157, -0.03291465699891711, -0.013725340582194774, -0.012032865016211888, 0.00205359122208423, 0.019674223829971183, 0.007716407613069312, 0.01665677849772134, -0.0607131985255774, -0.011618732681353775, -0.019790654393914083, 0.04159792750961045, 0.07262765851891796, -0.036568599229110633, 0.023549598427184362, -0.016057698722893046, 0.045158143924236074, -0.0225377921785301, 0.05529492484486323, 0.034647794497931345, -0.008962765196706855, -0.03866265996800172, -0.013977436315797532, 0.02163626231071253, 0.06550043631095703, -0.014906523632059522, 0.0584969150814504, 0.07957257483374774, -0.009738818020503914, -0.033036962330887217, -0.05288128855700159, 0.015007295220269468, 0.06591926752291463, -0.05335495100223475, -0.019521213540087453, -0.015569206623969128, 0.04175957868752187, 0.023016600031189258, -0.055843254079378915, 0.06951735561147149, -0.020716680621537188, 0.029668800948822436, 0.06315867225421425, -0.05038332746331744, -0.006303766626193785, -0.07233068894382126, -0.06093477253631664, 0.022172521974335082, -0.046505990931786985, -0.0641589290769697, 0.04456885876950993, -0.0675519403953022, -0.0017642537106594262, 0.06855040236064608, -0.05720851629208333, 0.05314304638041178, -0.05201740357407797, 0.017138481087493586, -0.02556544048275132, 0.026775926405219648, 0.07775305145728269, -0.06555439984245279, -0.05727905443769729, 0.0792112442469588, 0.0037107046528394075, 0.05397949451121607, -0.026503713466890077, -0.0524682839730174, -0.026849669637561944, 0.07245808336877169, 0.08031181306407276, 0.02828728647893062, -0.05462453308320736, -0.07396369803032289, 0.0659720096484987, -0.057006245679342114, -0.04864986231841472, 0.03280370200677257, 0.0013696139033068828, -0.06021310383958787, -0.025262548187370393, 0.042881153123046974, 0.04663209513266213, -0.051943168380225384, 0.04993446328815428, 0.00625771098575419, 0.04884758452972749, 0.01245450645961187, 0.043011384319707684, -0.008463841128130797, 0.059744079511954075, 0.039916268490296274, -0.06667897586224854, -0.052994451296479936, -0.07911941114394991, 0.02080212762177273, 0.03123439496545125, 0.005290592581572477, 0.0730359786584248, 0.040525906312476545, 0.0036746304034751447, 6725407296025777e-19, 0.07238858411431828, 0.040984639353461944, -0.06538348393264494, 0.07053897815425332, -0.0792584271992672, 0.03498845987567619, 0.02679049239119161, 0.011873458671606548, -0.031189982241482242, 0.04843646749640994, 0.07749225483556138, -0.03042906302108776, -0.01844493273048958, -0.07858691421867212, -0.02703350366839883, 0.025943916000966852, 0.0635425611624819, -0.0026935069921817474, -0.0677384103716383, -0.052064123370340595, -0.0399453251234431, -0.06960767341479907, -0.015722386407777872, -0.02630842518149204, -0.01353260406694465, -0.012543478488940244, 0.06672691131829178, -0.07586465944221489, -8660629881381568e-19, -0.04072738942785579, 0.01873988237809105, -0.04696976816780298, 0.009766340406021723, 0.06595525714730732, -0.05862992171522159, 0.05024039942471296, 0.06900535418200718, -0.07787133156246862, 0.006218725905939238, 0.019393242035969798, -0.006100688857136171, -0.0071971774452478186, 0.050685153449942566, -0.0032654381972273315, -0.005035877676931392, 0.05630739175166154, 0.038861460507885484, -0.06296040260056858, 0.025829123928480618, -0.06601099065835651, -0.058334193296212304, -0.004464547448443777, -0.01442890848976412, -0.01474491563466501, 0.07151198051561912, 0.03716493086394856, -7076868092329622e-19, -0.05923416839237664, 0.05353649361467985, -0.07170251768995729, -0.05003030201249713, -0.03897562106060613, 0.03483866473071161, 0.029658996083062345, 0.0199067673309306, 0.03628865293574976, 0.02306008451134314, 0.04540783324916999, 0.04064458865965827, -0.06955409953193901, 0.050947747958940484, 0.04067836148037228, -0.062310705216672896, 0.010536612423776757, -0.04396074717958071, -0.07665383826104576, 0.012663818500113767, 0.07448685942394714, 0.07553370043157923, -0.003330074122884468, -0.013580525646687666, -0.05403577171078948, -0.007742634036002174, 0.027739759967923168, -0.0707380508782149, -0.008430914572245268, 0.04816209611588438, 6297144505891469e-19, 0.029171371259806532, -0.022478271731977435, 0.06765505082907017, -0.023082212401477314, 0.001247918411205187, -0.003296368708226609, -0.045150788277053315, -0.053256963042910055, 0.041740079848587804, -0.05701660235900192, -0.004119371663930452, -0.0638029488114078, -0.06502251252599399, -0.07129686320313991, 0.019015463170747694, -0.05971933461494111, 0.017032678191511715, 0.047697818214400015, 0.03382216270662724, 0.029666823546070357, 0.023219016914664756, 0.04715489269007395, -0.04851020599424302, -0.005350394802864074, 0.03389291460323194, -0.038416059562621376, 0.05237947164725049, -0.06527609387415517, -0.07891467444522657, -0.03620800724051684, -0.06444853842365635, -0.03548056223896354, 0.038774746651223296, 0.07245058480664708, 0.06512676051280065, 0.004530696047466112, 0.013837271538219016, 0.01297518880289911, -0.0530897746404597, -0.004881506726641373, -0.060646637283446235, 0.06460151368393971, 0.03723298618208193, -0.0396447030715047, 0.07691948497381029, -0.0013425507496252864, -0.0197699370821262, 0.03626966183805987, -0.05740989139148654, 0.05987720033977112, 0.001714549472221752, 0.0344062160095407, -0.011164193663182985, 0.0468611989837944, -0.07286999089846173, 0.045828651517835044, 0.01476332305137273, 0.01715973838229922, -0.07289477921332681, -0.023676911701661325, 0.05400345557202618, 0.07346956735366796, -0.07780784838403604, -0.009740017652036456, 0.06500965629616429, -0.0493854880907491, 0.01279174693021529, -0.04858838354012771, -0.017657640988830582, 0.026084062114417064, -0.022399884360655892, -0.014227961804816697, 0.00920445632271269, 0.07519084543323754, -0.05179398229609091, 0.052092282476028165, 0.034967698071124445, 21660056039069207e-21, 0.06119260194021903, -0.07661525377602361, 0.018561913520012928, 0.037253995426906876, -0.028206111327935084, -0.05322834236524256, 0.05250628634974093, 0.021660265841674842, 0.007488367983590618, -0.06495742283160212, -0.02553074317570812, -0.03067407771627773, -0.02220543841590517, -0.01597912835659389, 0.026363533771058625, -0.012743129353822644, 0.015396527188217197, -0.037509240948193946, -0.06524811906792476, -0.012034587401336715, -0.05561814494311899, -0.05177842864713728, -0.015843576688416773, 0.03384516316537703, 0.024753079188098596, -0.05492613691557632, 0.07197592566980708, 0.007669523510378891, 0.07819456990566873, 0.029136045743196323, 0.0399328086235357, 0.020072071271871276, 0.05175320949352473, -0.06344884532336001, -0.0484293970726427, 0.05993615454515509, -0.017203886910322583, -0.05378003400264137, 0.0277187393007689, -0.06298466959931309, 0.03350442683432752, 0.07065057746609575, 0.05309861426073268, -0.030042530328282538, -0.02830450493590771, 0.042141573897516674, 0.05444418188662951, 0.03112531651061991, -0.031189083469328218, -0.03568834994316486, 0.0601852834645313, 0.05738117905148426, -0.027754345678906348, 0.01892648010226552, 0.008869317320528805, 0.0451281400839544, -0.03142661979107192, 0.07020830489281947, -0.07910124500985602, -0.009317243866319587, 0.046714494023685396, -0.01397885667233396, 0.06701336691457899, -0.03420162498765568, -0.0016360958028717942, -0.013139791587698634, 42363479034986486e-20, -0.04920834006995708, -0.07995399667981776, 0.05014230394301167, 0.01114283218932328, 0.015708492666168243, -0.027985446970672054, -0.048605214436244625, 0.011785002229720433, 0.05558054086264326, 0.039283413379284815, -0.06375225156917542, -0.07276287928129349, -0.037706347402647646, 0.017072421168153662, -0.023131088368913037, -0.08040312176315989, 4075255711480528e-19, -0.05091198414943785, 0.0502146120954297, 0.0010782020700489383, -0.06789393193654604, -0.06860289809097235, -0.07926821016513103, -0.06717231748133116, 0.04891410981946663, -0.028171331201753393, -0.05538732147590012, 0.05203655003151066, 0.029056127776304373, 0.02828552834685628, 0.022561336025967483, 0.04941789856667814, -0.004786181010933137, 0.036694691721929316, 0.05209758010165735, -0.028718335891214194, -0.046356566804760045, 0.049500627091273265, -0.07744197366475962, -0.026907188515657463, -0.0608134044302724, 0.07240434427543803, 0.043399140843963915, -0.024291864284708854, -0.015280180908145875, 0.0633324116383016, 0.054737855932658216, 0.022548236291942247, -9597192136715335e-19, 0.0544596823948875, 0.0671798871440826, -0.020219099877841637, -0.019484143536902938, -0.004134171506549066, 0.03429065659050746, -0.06499604000914391, -0.014705579834521152, 0.04920659145076775, -0.040003465087820114, 0.06070387823499938, -0.06941613783067933, 0.08024183116036886, 0.07133515166836316, -0.022433743115904837, 0.007621678330603774, 0.06491161360612953, 0.07230905063056073, -0.05785421318820484, 0.060314265814385225, -0.045347417937995405, 0.0410852937210323, -0.0670075951439166, -0.044573820614211807, -0.007223958630316381, 0.06755356182302691, 0.026933827882871027, -0.010675895434136178, 0.06815021267392539, 0.005551899912576105, 0.07710340976322634, -0.02779094777899407, -22984328780131504e-20, -0.06227467393122924, 0.032470110383490056, -26756758212473873e-20, 0.07044026090446687, -0.07393213108207754, 0.0781185042816538, -0.06931158287862231, -0.05986774644182212, 0.07187487165027098, 0.06724204091815933, 0.07819981394792133, -0.017825534894916614, -0.04205329414468275, 0.04295459143660462, -0.07728274703334377, -0.0029596195461136492, 0.03782256298362623, -0.059222746763511525, -0.025047790959452997, -0.06391884450669157, 0.06813990300608178, 0.018221714029344877, -0.017713094748858724, 0.04688203789372493, 0.030808136328120614, -0.06202045776720542, -0.0188719020839037, -0.003691216503071277, -0.03343785081455881, 0.06461772467397135, -0.060112612687485176, -0.0028552872103303345, 0.007863937783143222, 0.07938527992517957, -0.03244739000927448, -0.05270810946786675, 0.06971517242221292, -0.07408985915715452, -0.022520547911302098, -0.02028133755823321, 0.05519108454929792, -0.056724997342080946, -0.0030674954866809954, 0.02975737933324462, -0.05181030362379108, 0.0674830484745268, 0.06296172930030385, -0.011116071420443364, 0.06549336716717025, 0.023625191286655845, -0.0554818344416698, 0.04904827149726752, 0.07542729377453904, 0.008315595101115467, 0.04886039986408718, 0.08032482175943327, -0.02335155892728047, -0.029051737837023424, 0.054660944842808375, 0.016192157053538443, 0.0785277125514923, 0.07284024129008357, 0.019849042140787053, 0.08051967048765273, -0.03959384303689259, -0.07951990221381189, 0.07226675536501166, 0.03589983411310665, -0.05205573249250123, 0.010506333029161432, 0.05918493591242366, 0.025556151043205657, 0.030907739098398637, -0.06432784280209654, 0.02954404042053944, -0.025741736549801844, -0.06626232784309886, -0.020949899254313686, -0.06844812414077148, 0.07078898429750684, 0.06900990708034853, -0.06453634089516988, 0.05675453044652948, 0.0679713226540103, 0.0551482419842, -0.010525951906199382, 0.0052328398260722, -0.036899706039841655, -0.06452720710036192, 0.06342132239317189, -0.0048179389823153175, -0.036895904468865905, -0.05125133529589289, -0.0650750992219031, -0.016600715617585464, 0.0024690910951807466, 0.07490164823176827, -0.0631731138550314, -3315824919488222e-19, -0.06465796229566409, 0.030884897056812254, 0.02082092183822913, -0.07635347659869544, -0.06945770247259506, 0.015680879088841904, -0.07971835410350701, 0.040459564225844645, -0.05851336239380872, 0.010062794248386608, -0.0591465490639558, 0.040033936603558196, 0.04072456250984058, -0.0743458842596309, -0.06021708724784992, -0.007451560137308121, 0.055683043886064404, 0.07936256166774995, 0.026835884121941725, -0.022041041489142467, 0.07690890740879523, -0.04192794278113386, -0.01778907586428188, 0.08081996400107412, 0.07532915940526111, -0.016779659180775414, 0.007672172468190715, -0.052686717821404765, -0.021594948144644733, -0.02727711174995606, 0.023757179666965337, 0.04383008888494076, -0.07205972625632694, 0.029297576113686576, -0.0625586762997073, 0.03060834884386393, 0.07984556800978487, -0.05643924906988978, 0.03734397662611421, -0.057590276585791335, 0.02635150251524859, -0.02876956125818445, -0.009869560207703633, -0.049504568574971264, -0.01529162505804217, 0.01654364667362095, 0.0638101006427906, 0.0395225827979833, -0.017354880388939578, 0.009430280287107561, -0.057259334170288397, -0.04445067662048657, 0.04607381145041768, 0.06987641018637286, 0.03869529310719259, 0.06455192712841036, 0.008436069053512936, -0.014653806550923977, -0.023688599861648434, 0.018289092576639143, -0.07248820478223077, 0.018902666715164575, 0.047022251394381126, -0.07357061662166545, -0.0737289978328756, 0.025110734976835605, -0.05395521184953961, 0.05963000848257188, -0.024723343359946755, 0.06547689826107815, 7570454113967017e-19, 0.02464969449333934, 0.025030532154838005, -0.04108947101252021, -0.07734085049609285, -0.06111501725386346, 0.016647688791856532, 0.04595818452280737, -0.07520869229936619, 0.00648768210764995, 0.017836181584058038, 0.0763849675918524, 0.060303676009080806, 0.07040614922325154, 0.02235173941569461, 0.0025433787142407935, -0.06044289553304273, -0.070821379924995, 0.030370300018782985, -0.07456481338255246, 0.05625261395836526, -0.06791058695348663, 0.07344170368830438, -7039789453113802e-19, 0.036437563333552435, -0.0019497029627132659, 0.0562612053889017, -0.057438265785583725, -0.06977280175303437, 0.06424172413249657, 0.03481943223389092, 0.0726733870402456, 0.049474192749450675, 0.055703944965091054, -0.04618851877765257, -0.05413424187547882, 0.013020266068245306, -0.07949719176033998, -0.03405206588727946, 0.0492780646329804, -0.022991054917520765, 0.044919920171886785, 0.06330360358463444, 0.07511272647298677, -0.04221518479329358, -0.03066408605121722, -0.07714804493700242, 0.06704696910384138, 0.030925631722178583, -0.026121828651588457, -0.06853456476550901, 0.04688167054727989, 0.061881090095361524, 0.04418128084066456, 0.04060097115723055, 0.028897678093021007, 0.07734147938799878, -0.03449007105296679, 0.04710468932576787, -0.013010949837842218, -0.00793113046974701, -0.03379759184203299, -0.028591588613102934, -0.05618703522769915, -0.06092193709719171, 6049358140012799e-19, 0.07807195511972966, -0.04508653891914607, 0.06539119445957607, 0.04724262943056091, -0.07610411867399701, -0.027499525105635508, 0.0333491161396983, 0.03844687084996362, -0.072232038524123, 0.01202975804862499, 0.07469936426273935, -0.033997065915158255, -0.07460605865735133, -0.006759829132600994, -0.06055262743654111, 0.06199293259247514, -0.03565028572651532, -0.035770590787734355, -0.049734224765529154, -0.01173190074890318, -0.005483677695697333, -0.026847724391956675, 0.06432165657509893, -0.021204000711581388, 0.03434334102125937, -0.025213047750704876, -0.05454812491727159, 0.06606242192923809, 0.06761931017062144, 0.06616458085821919, -0.002444139833946846, 0.04602224033044137, -0.04888361488761563, -0.02343666285339979, -0.04033580653731559, -0.07709894857960417, 0.04441993918115052, -0.03454534456163054, -0.08198481952534921, 0.0787636926270449, -0.03157977645696662, -0.06818421020695671, -0.07470435702276182, 0.07868457363991055, 0.06106572347503856, -0.07945930725562261, 0.015234434432350718, -0.0022630159746481505, 0.021673517582409495, -0.0038466246628913875, -0.00654771438667384, 0.06282243970869303, -0.06771452529647184, 0.02716234866526234, -0.019604227387383228, 0.0028053636058316114, -0.014469983965884526, 0.011101432802483862, 0.039316234624949396, 0.04899369644381755, -0.05105731465476308, 0.03554940843442839, 0.011397110319086946, -0.008113734551141876, 0.012164122592367215, -0.04487355194183597, 0.014144575628111944, 0.046963785652124335, 0.06967230550051486, -0.004898308239417757, -0.05538947410184328, -0.04946556492565525, -0.04323981663286209, 0.004033317668221537, -0.07386753998023743, -0.02138466614964696, 0.039962015744469184, 0.03986309008374845, -0.06317581615728438, 0.008720154276594737, -0.03906055122686631, -0.03730224648886847, -0.04078077376066995, -0.035615467547758746, 0.011846452080326296, -26603371031193605e-20, -0.007619804211573708, 0.025746561825762855, -0.07502522108949683, -0.05021911049405411, 0.011813604625563242, -0.03914011492450859, 0.03767961024951645, -0.06774257825150527, 0.03946540616433366, -0.00447273420339486, -0.0035807958273433786, -0.053293838347009834, 0.00310287642616598, 0.03512037671945523, 0.039865584425468954, 0.0153313644882101, 0.0344754081664583, 0.011724265196710253, 0.07074280678114148, -0.027412419887679198, -0.06285990088984598, -0.0446329414853239, 0.028393241034389678, -0.019349847432641606, 0.01309922519500133, 0.007661942983510812, 0.07625324747615747, 0.05998964141630213, 0.011069690885137831, 0.01045877502921666, -0.041050830573688704, -0.06591416997955009, 0.0029982005206849187, 0.04417079503959801, -0.07771985408285047, 0.05237543067150985, -0.06594934673367445, 0.0328196355730161, 0.059103630633549356, -0.0506946555045934, 0.07393570005324829, 0.07901947101153567, -0.005247843234483201, -0.0020895008461884143, 0.0113992132516715, -0.011881695557270278, -0.03808289022601801, -0.0641158702407435, -0.07490294872955082, -0.045521555234627135, -1404402454280706e-19, -0.0532333760234852, 0.0678416209877541, 0.010341171888060885, 0.021989789669016425, 0.006672771563541797, 0.013487914674776617, 0.07229230128363706, -0.0020484057562499556, -0.05448281826760001, -0.05614628325124465, -0.014393960280052541, 0.005439527454896072, 0.07977250302091818, 0.06390828195744142, -0.07868705740432513, 0.04740304738495631, -0.04801720721820738, 0.004002162920010161, -29480927574741626e-20, 0.013968434383156108, -0.012547602825842982, -0.040251952110503864, -0.06777995612763422, -0.05872034925232317, 0.07285624707243499, 0.05139498852588831, 0.031285484362000966, 0.008030840608904863, -0.016293558557319437, -0.052197727348573655, -0.03165537165060046, -0.06723435841844254, -0.006718069470190843, 0.05512459487245758, -0.07488426124087597, -0.013377591247560801, 0.03698924803700105, -0.040256880574766486, 0.0554310790757582, 0.0046409740494990645, -0.04233224424046195, -0.004601362855764385, -0.009075718048980705, -0.017477345183516187, -0.05311625159211092, -6372969949932399e-19, 0.05286407226459468, -0.017886309675849893, 0.0611677215416007, -0.04357546763416412, -0.018576185784396352, -0.013933265637065227, 0.045010050104886595, -0.047951943302442915, -0.0329391896294135, 0.014470448968531878, -0.08007816031587937, 0.06422404241770881, -0.01284844181318505, 0.06916399433162682, -0.051660236482564965, 0.05510824185256871, 0.015029485954260367, 0.05216717056810674, 0.025794250296453426, -0.06998473540123297, 0.04830430323704325, -0.031066888027572105, 0.03227629468385337, -0.07383735861940471, 0.015523702233175507, -0.0542353327472923, 0.011459938045294608, -0.07660199376094871, -0.03173086184803028, -0.0786661430131946, 0.05102145268959692, 0.030147138876317425, 0.011866246080312759, 0.01903765296586354, -0.06034495670926326, -0.06076151390993506, -0.007781945623771044, 0.06538146140344919, 0.05336696494768169, 0.05576630388476517, 0.08038797237421941, -0.009919773776022208, -0.07954367527497219, 0.06089525948115061, -0.013959592671944132, -0.025749596823220578, -0.043547853177437895, 0.011499023491821863, -0.03775596875580207, -0.07514090088871224, 0.03905338970837177, 0.0302451655051404, -0.07700713168614426, -0.0063641180605098924, -0.009810660971319102, 0.028882157240955907, -0.005891769384965684, -0.01685609786145052, 0.06540420613847572, -0.033657524710905766, 0.05775303181056157, -0.06534537661943673, 0.005592718011720786, 0.001508277724104317, 0.07534156452981042, 0.0025036868565711866, -0.007646018483517586, -0.013723760827888747, 0.00959138516761466, 0.03851150127984877, -0.030759438604541126, 0.027459855064401843, -0.06350005522848279, -0.018326323869981266, -0.003908519003003251, -0.027804778691831053, -0.013753601543815866, -0.06757735933166974, 0.037980561025634386, 0.06275205549152017, 0.07202844697569484, -0.02825996667963678, -0.03490899814968477, -0.05328167011398109, 0.042415484958431275, 0.035009812025957314, 0.062169682179635845, 0.005271420027519682, 0.030008431762063633, 0.04807825333502534, -0.009347766826572245, 0.009418329814637406, 0.05361151315584969, 0.03201880075342533, 0.07439148284783931, 0.005206138455099833, 0.043156564897435246, 0.030891903782728915, 0.02673559576724602, 0.04797220428193468, -0.04499688664148456, 0.0449612980650837, 0.023663376416336725, -0.029057798113143685, 0.04786562862982876, 0.0015811969912930385, -0.03006993199914638, 0.022701412719301584, 0.05056594706370648, -0.05878187525388751, -0.07143243598003708, 0.01063855377392463, 0.009583371623111443, 0.05969172404870713, 0.058888554389773834, 0.07047215387613992, -0.06497083148748597, 0.052491166560393425, 0.02947769769967055, 0.0762254279039341, 0.01887821181414732, -0.002640637877235481, 0.07641431523471072, -0.045572585556183674, 0.025562979768925895, 0.03925902832821378, 0.01927384146917031, 0.051640008328340516, -0.024780705721410123, 0.07873296273608348, 0.05852427617936033, 0.011469282091990421, -0.06980114535842762, 0.059491794008390386, 0.07107694426177431, -0.07544191856762264, 0.06711721775183462, 0.07214444046294274, 0.03342765108782252, 0.06686745223041751, -0.03745248351641991, 0.07550378038547541, 0.07419755165475499, -0.050424522438020244, -0.024112474460100047, -0.06111782978094778, -0.005694816882526288, 0.07576616576849211, -0.07533355648575617, 0.030664506559646337, -0.039923770980548355, -0.05900075014126249, -0.07603480265041446, 0.03735099428073896, 0.026245792048772573, 0.029829525694771535, 0.03726005253571465, 0.0034223155374686906, 0.048218691058138995, -0.05543242584106933, 0.023453881903327894, -0.030033528715189804, 153434456359239e-18, 0.002374425173957048, 0.03228599087457204, -0.034078319525811425, 0.02730256928110398, -0.02572624467167866, 0.06185025025881154, -0.004038937723554246, 0.05934378678388847, 0.017938930019328822, -0.07065215538081736, 0.04678605072929649, -0.04943598939623139, 0.007493929844256097, 0.06875487932554249, -0.03455047683147277, 0.028928213720720984, 0.049045241858837976, -0.07686813309343986, -0.02358302368604067, 0.023856906260257358, -0.05418786933612394, 0.0038117930776299723, -0.07098450040721933, 0.06779446994701885, -0.01722357552934225, 0.06360652027047849, 0.012325009632910463, 0.03796528377774939, 0.037748767819048734, 0.035449105552391134, -0.05771897809676022, -0.036294418344156386, -0.025026790734339423, 0.01751483635598803, 0.042299990310629906, -0.038160932252838314, -0.010247636725691874, 0.061668266718419816, 0.03321581853245336, -0.018495389373590833, 0.08049802515761549, -0.019969725061257628, 0.08055688929675203, -0.028165903922542933, -0.01833607847919284, -0.05906225368916589, 0.010114093031861024, 0.079190635820449, 0.050651414840987556, 0.0580358327619505, -0.023833153728830474, -0.07775769041365818, -0.055420880096245725, 0.004860498956269263, -0.05189893796599749, -0.07130430139446386, 9485949463618726e-19, 0.019315977899813118, -0.0062160303096733885, -0.04692118930637684, -0.010399342756081774, -0.021555177852301554, 0.041197022917579824, 0.005381119330755264, 0.053568294051726285, 0.0751643776586971, 0.06872857621672214, 0.04828514357722498, -0.026195510235015318, -0.02371679256042969, 0.055214858867834206, -0.07494892176468251, -0.016269970589563667, 0.07683382073283951, -0.003348402116093257, 0.06538476748950979, 0.04758587444647467, 0.05498646849286275, -0.06948913269368935, -0.048989652722054126, 0.07175396774643428, -0.07727599245268102, 0.05264272913149498, -0.023963921058596703, -0.04484624295661521, 0.0522187686762583, 0.04884889986022466, 0.04203377022643103, -0.0700225966582138, -0.07744525546582395, -0.054694293481381606, 0.05628609890042946, -0.03783082144009533, -0.01087393058335799, 0.048912012222037574, -0.045752649779903114, 0.039921061995429594, 0.06637631381643022, -0.05612646091959852, 0.05874021152495512, 0.037461189613117944, 0.07847643619422282, 0.062295813762883644, 0.01019353487106484, 0.021798667196663908, 0.05824375994553402, 0.04857600159097316, 0.01586760301319042, 0.07584391904497824, -0.025428759717066277, -0.02328260197907912, -0.036944891307304537, 0.01492967204440078, -0.044669000312482623, 0.022825426405404376, -0.038291486892466406, -0.006524392810432409, -0.019007340322236665, -0.038980055816396686, 0.059560502974117885, -0.019332411344790714, 0.004299889969256845, -0.062441629860074836, 0.03826429288913769, -0.052380225113521084, -0.058115066301706104, -0.037267246285557255, -0.024869651737481437, -0.027373440170033205, 0.05474123589948193, -0.004816354690313322, 0.00789516201770287, 0.05901091598689107, -0.010418885759504498, 0.05253353199542161, -0.06530500926230656, -0.007776359224394843, -0.010642237821181915, -0.025431186025622613, -0.07191642118315696, -0.0557246274954705, -0.06012368071607319, 0.054586727582798034, 0.009842304628028868, 0.05948225954878067, -0.018248272773371342, -0.07197187654974223, -0.032465285114758505, -0.08033700603741264, -0.034714977095277474, 0.05597807153011177, -0.009759069946459175, -0.07526329241449084, -0.03670913270737631, 0.005845727819784062, -0.0713691105661272, 0.024852290967823338, 0.03576728847582271, 0.07574828983147189, -0.03198881721141014, 0.056431701205347864, -0.06331732993878787, -0.06724243025809469, -0.04013156318182553, -0.03754903790041962, 0.014972508725826178, 0.005917239273361847, -0.06313913660867503, 0.031919428773349794, 0.07625636423561388, -0.05911884780016091, 0.05870179526814719, -0.05657930328516907, -0.009221585671511398, -0.017859449894451946, -0.02861105543012343, -0.017209904990591596, -0.07993845796034535, 0.04717521752848201, -0.028525593576464583, -0.05327068580578857, -0.03014183912760216, -0.03078244177471075, 0.018299200719178347, -0.0563681415408824, -25605416356812164e-20, 0.06135441769194965, 0.005094522151532354, 0.08074830240443207, -0.06787267072541395, -0.02942089997761038, 0.0284848964394334, -0.016784341824918766, 0.02460918280704328, 0.07792445484028275, 0.043225699070700875, -0.033452054874913775, -0.04411819778579393, -0.047147552478836056, 0.04137322592525629, 0.07987418604076006, -0.07481715711955005, 0.05030334393431436, -0.06191613457475704, 0.06247305166456111, 0.05968500600486296, -0.011157068487313238, 0.04651598562147564, -0.0399453675281748, 0.05044281226688681, 0.06503176096622798, 0.07432708371856522, 0.05614707333456928, 0.046684452544691446, 0.011983148652326789, -0.04272924733980854, 0.057684183258275006, 0.009663898317809096, -0.04790548974332152, -0.015322463744647933, -0.0802567136544301, 0.05169076681436676, 0.03146497154702941, 0.018818251101044847, -0.048109031711459846, 0.028888048950689964, 0.05755056436747741, -0.01926638486777235, -0.016040319772668402, 0.028175083953843594, -0.04580789445136028, -0.07849737311107724, 0.0807641144738956, 0.07136805749826856, 0.025280167494714165, -0.004057398730982612, 0.07987393568942279, 0.041246353679898186, 0.06543637737138949, 0.07678956092592042, 0.028230546749027845, -0.05138755476814427, -0.022891246092625283, -0.06651764796382442, -0.07005215846070316, 0.006734167406924994, -0.06436345272805015, -0.017448321569617863, 0.016196210662094992, -0.05092900489734498, -0.037938824699546694, -0.07548962671419676, 0.005315759594812742, 0.04197813572563421, 0.032213963250054996, -0.02098012821583669, -0.06832516114182602, 0.0026924339383379422, -0.047474202100453694, -0.015614034669859665, -0.07088309629365577, 0.0426290231765689, -0.029666180538028983, 0.0186145114177807, -0.08036739842738498, -0.06087936261337972, -0.011059736593906256, 0.06518590449918313, 0.04217262167730368, -0.009456766737980864, -0.024100989948461857, -0.030421184045697606, -0.07197966880718966, 0.013757086280951175, -0.05688973380253686, -0.002973849804047121, 0.05299150515795144, 0.0780026767426309, -0.06871995916246132, -0.00564671954660274, -0.022136040536278153, 0.042601589694426255, -0.00919142743091676, -0.035438756571643526, -0.06996707208514964, -0.0017889608720924267, -0.06533103680904476, 0.02173131749470708, 0.034629222433375795, -0.03160532889490018, -0.002921190354278353, -0.06417839190222446, -0.02973624297844566, -0.023054188507284242, -0.0537777913124979, 0.03255387018989751, -0.049411535670927265, -0.06315996412647569, -0.07337611351008018, -0.005255644221274962, -0.06665287066099347, -0.006985044327836574, 0.02609423488103846, -0.03597516804970156, -0.037967967087380844, 0.04498819224297557, -0.031956756661409985, -0.04253957111054786, -0.02959423283699703, -0.029200742903845393, -0.0342453433087176, 0.006674627723425103, 0.01141527535604992, -0.05075543619758239, -0.07381089109493487, 0.0012679392586932635, -0.028398084519377212, -0.07349409555737044, -0.05342617735508076, 0.031155429881222114, 0.05577403474672402, 0.04651237519091436, -0.03601807221139742, 0.0478995986206589, -0.009417014135970757, 0.01888137175254658, 0.043812809711118526, 0.07777512082951057, -0.018429116921699823, 0.07334385372568121, 0.0060688170064814115, 0.06055469582885631, -0.07860750456451132, -0.0621274131945956, -0.07589810888714754, -0.0341219157445557, -0.06583830291791627, 0.007069845346342594, -0.026613685969645057, -5502749237883095e-19, 0.06681622408412431, -0.018085698790774225, -0.0020191019230057696, 0.0423066319394406, 0.07251986156511216, -0.07173901879563131, -0.07981820871630547, -0.08033901545613145, -0.07010290827854955, -0.02118747812160341, -0.040105430207399796, -0.07341191057270828, 0.007831506692630861, -0.044499583431660265, -0.05261438722884262, -0.05747864320721653, 0.06947609727279873, 0.01012309514378875, -0.043751940951575106, -0.07955889003571791, -0.07049266360521618, 0.05477177725923143, -0.06495451708256336, -0.043840903924930716, 0.013063161424610403, 0.059076882136028346, 0.05429753463953994, 0.01334372269346571, -0.01897628016016482, 0.0020249872339571143, -0.009858406819722354, -0.05830089647018244, 0.05064499911313971, -0.07158579544460061, 0.0804783642475783, 0.04775589014603363, -0.071237248154096, 0.0025495095938839842, -0.022355877170003428, -0.009651699310540267, 0.07170905203694897, -0.042803788829633, 0.04137058448042764, 0.06251696170481794, -0.05128644245220987, 0.02296179389220575, -0.05220261596355039, -0.009744128947831434, 0.04574707512622985, -0.010213241719782433, 0.005707122665673756, -0.06490442894824083, -0.06574169838028238, 0.054956339786006066, -0.03127717468898972, -0.009256486740931826, -0.02798182177336745, -0.07786838858976207, -0.04666787991910282, -0.006270661093733483, -0.015276132593511432, 0.02733268231715019, 0.041877141167799586, 0.08050759668074262, 0.05187893331503197, -0.06469037014268131, 0.02857929184581526, 0.0124053019478825, -0.03679255155534886, -0.06361956859661519, 0.023008313918710846, 0.07406758113627243, -0.07828360726396344, 0.02645274565170499, 0.04070333008881651, 0.007507284044586262, -0.011934377841069587, 0.03605033497001588, 0.00838531568286498, -0.05188995116015277, 0.044267787792251836, 0.041453513243446836, 0.07787419362279853, 0.043765286554785975, -0.027917353524680458, 0.006293200363670263, 0.017121562250127967, -0.04274399964759133, 0.07016671112516688, 0.033589044138091495, -0.057376926022076224, 0.07141203632927944, 0.002808538823213979, -0.056733380689582294, 0.03216447815837982, 0.03921042421303051, -0.023580918645253024, 0.03555051173992884, 0.01846399824421533, 0.08078093420249642, -0.006106132764571224, -0.028276043014093317, 0.008238613330905779, 0.01189736686243584, -0.052439128465839625, -0.014736251131133145, 0.04466645637571374, -0.0015608926533346328, -0.07860494379739624, 0.06140723732194822, -8380285670957797e-19, -0.054735589823317866, -0.06374344235999452, 0.07518831746041224, 0.042353100637863225, 0.04478374562535062, -0.0433072251361087, 0.060282345165363196, 0.06679046539247033, -0.017762693727727718, 0.047097445878761135, -0.07130928067277627, -0.07317054100807091, -0.04063586367403848, 0.027458534748214955, -0.028348143057424648, -0.007188750597484733, 0.008184868963388547, 0.0802576009161728, 0.05478545949549329, 0.005682663039483032, -0.07827453985923057, 0.043410884326184264, 0.06973002134664735, 0.05498871131132035, -0.07866440139694934, 0.0681827899028261, 0.012678658698376736, 0.06145201625366906, -0.031633298030445754, 0.02965488577998268, -0.0783537904524694, 0.07559464089033664, -0.003625206111685341, -0.011236961610524974, 0.019018986690445976, 0.06571094632198714, -0.0543386720064797, 0.028565424590259764, -0.06175412263535208, -0.047509131035165575, 0.007060172253233239, -0.05481646303314737, -0.06716370265121092, 0.06440773126975932, -0.07241114069194916, -0.08062514172097845, 0.06352589841464477, -0.03553802315892147, 0.07323328384232591, 0.05309853365961088, -0.00973667209563487, 0.06352646416600319, -0.017554712979832115, -0.005161841004664194, 0.03411650277316811, 0.07064412469443802, 0.007018765789227347, -0.06036598884551618, 0.06252417867545312, 0.05873509065085375, -0.07174141463935368, -0.03453412534476362, 0.06538411206422699, 0.06583243622960766, 0.03714486117988819, 0.05168101980089497, -0.0015230379692365956, 0.023135676919056814, -0.041557611004813595, -0.0368144892314637, -0.041893159097266146, 0.018717326186155923, 0.03737480184179529, 0.06343267965969486, -0.03800071035682954, -0.014811560426975777, -0.06803107232959678, 0.013256120593536425, -1656610931323967e-20, 0.008624534504201612, -0.034867977470945076, -0.007972554552307316, -0.021437454463329748, -0.01239648352679267, 0.053704516045861544, -0.07247677270592091, 0.05460760598804857, -0.06469577270560764, -0.056835799920102355, -0.04463280877672416, 0.039756995101947565, 0.07758721215301227, -0.00197909918193483, -0.07442910975545854, -0.018392670552180256, -0.01719305525791782, -0.07133668960251897, 0.030660628138860106, 0.04892022957696333, -0.020575005707426115, -0.005954679169351908, 0.06817650852694927, -0.05341426206994578, 0.009180512458952853, -0.016370809068125807, -0.031798046553579505, 0.0317834092242168, -0.04933606361902227, 0.034604032832253016, 0.06025930959028686, 0.016687036783775228, 0.012236810471876794, -0.05166498345290163, 0.009057234890564352, -0.023149071462696614, -0.07294953329648501, 0.012052787042750047, 0.0017519701900492607, -0.008555993922892177, 0.0541417860161756, 0.07445516914094283, -0.07442562060404784, 0.012845633097097055, 0.007864062129479182, 0.027123649134026945, -0.07366911481344354, 0.01469332820616867, 0.05021463937565221, 0.025877064165627305, -0.07667185836909307, 0.003375197198356123, -0.04885951274282364, 0.013972782336881349, -0.06857132975988918, -0.05221288560160523, 0.041941475857928484, -0.016381348578313488, 0.006701671720003946, -0.0642820406408926, 0.06260196048972463, 0.006671195681730314, 0.07383534290026832, 0.027446211472917908, 0.07523859199799346, -0.04395388418227924, 0.03518995807545555, 0.053488024820900745, -0.058632678323390246, 0.0268346982911476, -0.05726401961156023, -0.03740690878476592, 0.054535831375431845, 0.0045924982913196615, 0.04589462021111574, -0.058919902758194254, 0.013476721524445984, 0.06100816439794707, -0.004777606122246383, -0.050011728631125456, -0.0470773240411582, 0.018279566328404377, -0.05104794734211889, 0.03222978020464523, 0.04684411480143824, -0.0055988781939905734, -0.052336551508174504, 0.0714741731000144, -0.006513134309244146, -0.07121147186829885, 0.06462937332711614, -0.03730511329924005, -0.06792570614676675, -0.07874863109106436, 0.062264759126012564, 0.031183033903895246, 0.021034302906642946, 0.04035770811850703, -0.044779863174155395, -0.019803216272625396, -0.03611959771093175, 0.04635044808410304, -0.06806024965695945, -0.0762791087163987, -0.026631504632484353, -0.03287449587717578, -0.04781352902092044, -0.004360523399716225, -0.059675383431826295, -0.023673879258263586, 0.02184880208136052, 0.051857410330140165, -0.05202783163291549, -0.025153101087359808, 0.07865085025854911, 0.06527687431571788, 0.031817151542872575, 0.04955717899923358, -0.028400053656358375, 0.07865106160373517, -0.03658219668729806, -0.03961137089805502, -0.03338215969345037, 0.06319295845237669, 0.07461229318243685, 0.05475712743123611, -0.017631518413880196, -0.07465555971771598, 0.031211036053363384, -0.035415873118824805, -0.02736299671264043, -0.04335339723482363, -0.027223354366571022, 0.022667463809853447, 0.049844435102198985, 0.03251487068671508, 0.04916817979706294, -0.04775131282519739, -0.02999921077969312, -0.01640510460672016, 0.07142376719950755, -0.048140063139144304, -0.02256585821653291, -0.05754953529863274, 0.0074096105798114684, -0.07659029575610095, -0.06179229873818802, -0.08074075566502797, -0.018438553392972637, 0.07475193311126974, -0.05961107524257007, 0.04974685298195865, 0.056853004161212306, 0.04711888911115372, 0.06363383976078292, 0.022435154942613757, 0.07428523725672125, -0.022024665781640515, 0.07521276428127052, 0.07941689932931924, 0.03947687848361433, 0.020511988977348253, -0.07468591420688138, -0.03554726919151, -0.05956566847681146, 0.06319535447560504, -0.0660042150627382, -6641455800589578e-19, -0.020800873165630295, -0.07911056399281384, 0.046823123518320804, -0.04824742217693143, -0.06594555911191094, -0.024344647974848723, 0.07420288668855891, 0.052432025026106104, -0.03938833149389915, 0.07309276442634242, 0.011522099092293854, -0.017635444748996344, -0.03728727267523365, -0.043546187633185955, -0.04599085128030826, -0.0123115947978159, -0.029680981441363753, -0.022286813725051736, -0.06412892708982193, 0.04291944857352582, -0.052641729757080424, -0.05069532955803661, -0.009025025498243813, 0.06804181546902968, 0.07555029112404638, -0.04494532925488228, 0.014367076981372113, -0.03646741179905539, -0.05435935528584624, -0.031346509077079525, -0.06787436978197967, 0.011700990821527445, 0.0035426654732964133, 0.0536878112548408, 0.035905962577418085, 0.02834191457956364, -0.061773477984166554, -0.056218092587988586, -0.05424193591738541, 0.05122545547174141, -0.04050474664742103, -0.04405942224609101, -0.014715757049101526, 0.05961640304332989, -0.04473522001243963, 0.005553955909890657, -0.0392137473479455, 0.03488305975327789, -0.017581311500610767, -0.04837235273657825, 0.01475711922274048, -0.03996015303631358, -0.04509411188504666, -0.023878376603527946, 0.01248692043897088, 0.024319316043425035, 0.07104373909671209, 0.036677941235075194, -0.058039569294952506, 0.08033073342418623, -0.055575751123693305, -0.0649218259349099, -0.021769237923543433, 0.0775425529810575, 0.06432516920482412, 0.016091390074629414, -0.06467697250267386, 0.028407565907072316, -0.07441427907516031, 0.020115664780978443, 0.07624361938603082, -0.033646764743494616, -0.05103019436417563, 0.08042922825229012, -0.012350876268397737, -0.04239841843542086, 0.06634922654607651, -0.03199271524128129, 0.05934498157034454, 0.018042178061085993, -0.025524384413824798, -0.0045835578094387715, -0.016183022609418785, -0.02785001025566543, -0.03602223419105592, -0.02474221320818909, -0.06450934695997933, -0.024807135887113262, 3434880616131128e-19, -0.06703124974730928, -0.01811240134481833, -0.0348435592630087, 0.060410638102342845, 0.019371861430784003, -0.04450413851622086, 0.0028499604587528386, 0.07982574777605923, -0.03613672479049996, -0.05173928070492984, -0.003960404639507138, 0.014572450654870618, 0.05988776567486107, -0.002972970645711155, -0.0024314978778729158, 0.03706455640409084, 0.009250475573307953, -0.0344096282722815, -0.006003298269438494, -0.015669115315586957, 0.043521551745124155, 0.06872219792188428, 0.018996560622154796, 0.0378708072542737, -0.024318138104564808, -0.05075247966862436, -0.10278752509058671, -0.07702298437521657, 0.03868178648997054, -0.0012114664024929873, 0.0808200132855814, 0.019322972577538754, -0.00713363360643897, -0.07383910551756293, -0.03255767939160382, -0.043358971104597036, -0.049994436546207985, -0.024917037065925046, -0.006363574102861406, 0.033472792662014625, 0.030583445096646435, -0.04764336611764096, -0.04010152277121056, 0.016352326862272153, -0.05155373432494782, -0.01805408391217077, -0.054061510770517095, 0.030865401185190964, -0.032373719605144256, -0.0021680405594715884, 0.04177931195786995, 0.028698873299084573, 0.020952716116896836, -0.06284405813767674, -0.04559075856801104, 0.06101596863972667, 0.04397460555988737, -0.03932625672127825, 0.002557442159776512, 0.05667404451479987, 0.0335000855721868, 0.06694863811504634, 0.058974298253538206, 0.05019281085260227, -0.0770079393720809, 0.06987451203072662, 0.010279878631346018, -0.04859484305376672, -0.04828385478749888, -0.04269415795578275, -0.01318585894030376, 0.05820687901080834, -0.009078094108051948, 0.03597785222426417, 0.032080681634105684, 0.04748033874083698, 0.0372429919774833, 0.0804640661578042, 0.032775135854872114, -0.05739343952840122, -0.013274198247542796, -0.06640254327969852, 0.038960619443538375, 0.06978547154075473, -0.05206396918905914, 0.05337311081145351, -0.05127423087087939, -0.02887244312788526, 0.044106049952134734, -0.04245852115527761, -0.0201830948183906, 0.03533045144007225, -0.006637398325028219, 0.014716615304586598, -0.0014790372483861956, 0.04830437666592512, 0.08035572975449941, -0.033127564078707455, -0.04217235154661162, 0.05695848718561929, -0.002209333194999391, -0.018488459113725264, -0.009427797415750961, 0.06584820665272162, 0.02107898320525728, 0.08066668620985216, -0.05349643813090634, -0.08074938925526305, 0.013955035502383112, 0.04376245017059272, 0.031495998206862386, 0.07176511908668963, -0.002635873294782632, 0.02016562318418827, -0.05682619536193759, 0.07533551857350639, 0.015553518615482992, -0.027429390858863402, -0.06807481484386341, 0.04701807251109247, 0.06901917061914227, -0.03202833009787566, -0.07534415195643097, -0.04239747107062616, -0.019778499134874193, -0.05546883112028955, -7126566721441212e-19, 0.05473555236093665, 0.032412197059771775, -0.07355846419299265, 0.01847489520454678, 0.07413190123165266, -0.014514453197225701, 0.04693764928318106, 0.0029726188769666133, 0.062361156073783695, -0.019835388844733563, -0.07252099749864284, 0.05780022225759736, -0.06996672201049688, 0.06594143432759746, 0.07564506166941962, 0.0290284876526122, 0.024934314217463928, -0.03405760837888241, -0.0055522113995829896, -4076166256082003e-19, 0.06678549564697252, -0.0695900031671304, -0.023389509276178763, -0.037410720690798455, -0.029945630831289833, -0.05674821905116843, 0.07860177501709267, -0.056162340715484704, 0.05549889651998531, -0.042070181074020004, 0.0659927348122655, 0.06468665209426513, 0.017883585088497307, 0.01686201661946221, -0.03611922023075287, -0.01572699197487146, -0.019506377519833758, -0.03582279796782517, -0.015235280888090681, 0.07741385558130924, -0.026099195169026427, -0.0052382716776471884, -0.020224605252677958, 0.05720907277419269, 0.01589005490768593, -0.008098479499466129, -0.009285220348805396, -21174505009286144e-20, -0.03493319787573155, 0.06623229997211907, 0.057035187994908615, 0.04005784974241766, 0.0721892289104991, -0.07773427589062394, -0.052915624507564804, 0.04541471886858633, 0.01518973721685329, -0.07363492187706906, -0.06546863823110827, -0.015523510824050077, 0.031208933975051718, -0.07398336482930898, -0.05865642803521754, 0.04224879202041997, 0.07684745221003171, 0.005392476370099376, 0.04582525313592476, -0.04141813533683128, -0.012957561702733194, 0.04126158249183181, -0.022438379372309115, 0.033424515186078065, 0.06771725613475955, -0.013801722926205769, -0.04446038039185992, -0.009584057090288306, 0.0219357347393865, -0.011292880980913814, 0.03679799924513088, -0.056707181899168534, -0.023734847889348726, -0.07290334625608846, -0.05504225798423333, 0.06878505155173442, 0.03961884123974986, -0.036839027896700585, 0.00578046410136323, 0.04258006558084425, -0.04736498228799898, -0.019288846077628877, -9148201724249173e-19, 0.05913071709725348, -0.026911154700573, -0.02476181448278139, 0.003082229212130915, -0.07020262900872304, -0.02005110191687441, 0.0504168883093605, -0.025056570345351914, -0.025685605947457578, 0.021902595278131216, -0.04508751919913538, -0.06674014756137467, 0.07069269958753607, 0.055852440327920604, 0.03602564815388702, 0.019317516582689872, -0.05770460587069576, -0.07087193792338731, 0.061163319725477186, -0.0036656745308602154, 0.005880685341718302, -0.0019606964544657554, -0.03874584528233176, -0.023524806975274155, 0.07377342972805599, -0.045547906694101435, 0.07035809590249062, -0.018829952883801897, -0.07973407921343299, -0.013846092039541211, -0.04983506175262824, -0.07044891133411088, 0.07551101716726186, 0.021708764925707346, 0.02355224779996604, -0.040701202440252604, 0.04864527429210373, -0.07561675142224042, -0.020272881324258536, 0.0537800160197117, -0.05509051726462686, 0.023503537017049582, 0.008683267493430229, 0.07479701159494685, 0.06042266326312938, -0.028994815281266653, 0.059543784256077883, -0.030599275669221822, 0.008389371940907504, -0.0217264677617257, -0.02787841433945317, -0.05285923171483804, 0.016180640302278018, -0.025471023911234878, 0.034118543137296606, 0.003579863700404718, 0.0015385074364770092, -0.013042662784029784, -0.002012969949280317, 0.007382006433834721, 0.045286876903781366, -0.07219361497926027, -0.002961017849461091, 0.006665803312331571, -0.009685565262150602, -0.04052177989440898, -0.003925735763250367, -0.07377118007797298, 0.06122076765739821, -0.05004725821467541, 0.02376032017791829, -0.048834228197268736, 0.049586178424515986, 0.07552613725228377, -0.006315565710624333, -0.01145407084198233, 0.020318342484309405, -0.038057576504491014, 0.038229779802618206, -0.05038352178272852, -0.04241553000725326, -0.02428158773579606, -0.02440210779608403, -0.03084947092498895, -0.07464407175497556, 0.015298180463614173, -0.04551627432219423, 0.06286729277847891, -0.028710648328638178, -0.06028499522148007, -0.0439258348272457, 0.005294319094063477, -0.041259827337464514, 0.05826856863106587, -0.07551847073479408, 0.07127974628406668, -5187807817444834e-19, 0.044077199445902264, 0.034970287516624905, -0.03632407982050274, 0.08015507255283354, -0.04992833085809009, 0.01007849697324059, -0.0660405108474492, 0.004852265761518962, -0.008786847763523384, 0.06461937893576208, -0.03253408378540608, -0.03788496417706094, -0.003247240941064404, -0.07296247786099448, 0.015182240342966499, -0.05430942486733395, 0.033518774566721005, -0.05412205677400129, 0.07157207763060451, -0.03339410017930023, -0.053303691937677235, -0.004333150566058965, 0.06241843647885185, 0.06318645445125992, -0.014654006416202693, -0.06294005821484912, 0.023725455872928666, -0.01743135569229325, -0.04353435402570357, -0.07843578515768726, -0.04079998363195388, -0.0652205284546561, -0.03656873652583702, 0.06949437206777798, 0.07123863865784912, 0.0036705843852762117, 0.04485703108359624, 0.0634290510657082, -0.037603074458565464, -0.0532314083547169, -0.05831434195289074, -0.005350827708567436, 0.03672233824552374, 0.023942100441308362, 0.03996558139353495, 0.003164707801720153, 0.027030732838151935, -0.062474603704141804, 0.05307731779255887, -0.05602477617700898, 0.017659709733741077, -0.06210458303092703, -0.0559948659653492, 0.06136754448368498, 0.0014496635041154548, 0.07420328310603323, 0.0022514748331459423, -0.008019197002218283, -0.06413415735906323, 0.05625218506550651, 0.0717253224239784, -0.08038069711593386, 0.004221604018369379, 0.023796879023012953, 0.021778412874481578, -0.007647938597865688, -0.05482902652291017, 0.04275765724369278, -0.0656184605384619, -0.03289519813920272, 0.061054824568676974, 0.05814429518665579, 0.015129887377737352, -0.04835850653825503, 0.00985479643689692, 0.03833466705809944, 0.07259508895134846, 0.06659327748197898, -0.06618539752622148, 0.058962674297010936, 0.04863361302653446, 0.014972713020570752, 0.03877170152380615, -0.048423352293483296, -0.07444175896165796, -0.0022179180608895314, 0.041152038475910174, 0.014213327919384353, -0.026095308796052014, 0.0035547185314104557, 0.03837242738121874, -0.06935885880591602, 0.05599209966407377, -0.03975912690938519, -0.02986816614390635, -0.02537986829653615, 0.053988029343561596, -0.07533657860858839, -0.0374539952862695, -0.020868671960632676, -0.07572858228025023, 0.06185348435529456, -0.0288647510100847, 0.06145583399627975, 0.07907730981516373, 0.07358860374203667, -0.05057314642668069, -0.028083121827660814, -0.07603512281044399, -0.030655604032098938, 0.0016107000278860217, -0.05458744798307878, -0.007395946964428938, 0.019207348178942388, -0.0604750013168714, 0.0033544400461823255, 0.034662299872690594, 0.07900695463568909, -0.04867360746104553, 0.042896337229940254, -0.001749795155866108, -0.04253525866054347, 0.009199478117381563, -0.02146775582097306, -0.07094402124853369, -0.0047605942353760484, 0.014406213834593782, -23117267558581582e-21, 0.02550163937432949, -0.03609664860819419, -0.041623554952516933, 0.05379898173470658, 0.001033659543090534, -0.042374249468120136, -0.01693713476879365, 0.006542015461147218, 0.006645094365941686, -0.0076525753269016585, -0.021021352263818606, 0.07974835003624277, -0.007427894922044725, 0.010155694549998127, 0.07745573715401724, 0.042001018331259285, 0.0021993322038590516, -0.04605574883876636, -0.013627736500023607, -0.06671935404322978, 0.0010851937688964304, -0.05529238963200693, -0.05236623911774059, -0.015348477310918042, -0.00691997636188665, 0.04286099252796361, -0.05510841728040259, 0.06769233596537415, 0.0311910046369255, 0.022802310596251617, -0.00869188147385952, 0.06725447983935588, -0.017558655133143294, -0.05338753362884455, -0.07331415413648112, -0.06565682511277823, 0.06490471959378534, -0.003169295058436439, -0.014162051464705989, -0.024285883839586814, -0.06543590111744456, -0.012183432426025428, -0.06397656789793449, -0.03372886139786134, 0.004170304225226639, -0.05192077467051429, 0.039951680241162774, 0.07221325541337932, -0.029507968893462626, -0.07064020570922544, -0.07143786120330081, 0.07077358143892272, -0.060164594538192194, -0.06957906792232303, 0.014838352289970373, -0.06650056484621829, 0.006537348314422591, -0.05575311756382721, 0.008084740442493991, 0.06540211117594091, 0.03152130190543262, -0.06380556026031453, -0.05319588114208462, 0.003139461200738838, 0.0730227924504263, 0.01253394904742382, -0.024647261959953964, 0.05442885578779728, -0.06893752242002303, 0.08030371543224481, 0.07853081979717251, 0.0533661742967553, 0.05111041461089574, 0.06466710393544449, 0.07454649273096078, -0.05630605616735609, -0.05612750506875966, 0.006599166711565407, -0.035209009070156456, 0.02366100525245182, 0.040419491900260694, -0.01834036537115198, -0.0706543030353014, 0.03596962026346477, 0.055762951886230844, 0.0722479691603077, -14216031332509805e-20, -0.04096823988666921, 0.0016624128495175139, 0.04595358192131548, 0.0765928811677691, 0.0065736834048640575, -6934513646899702e-19, -0.06974546177600617, 0.010725409057649495, 0.04327658378203848, 0.0639372866841333, -0.026849243623692603, 0.020783141453365447, 0.0077847262793555375, -0.03741070097803004, -0.08235478862797953, -0.030440309255511014, -0.05364606457162211, -0.01010894810850339, -0.018108289992433118, -0.07564794094543144, -0.007614115566121524, -0.03903080587415407, 0.07838875570192293, 0.015369287989429128, 0.07384525122892316, -0.06372537990412734, 0.04375126651481799, -0.018498334895853057, 0.05188177991555301, -0.012655504349461536, -0.05694430750071343, 0.024349091231770023, 0.029449686263702993, 0.015874742593548374, 0.033865991399614145, -0.041724657492862076, -0.03996131149169691, 0.06665209853161093, -0.05139693258254953, 0.0221061405318105, 0.04589448083702835, 0.0025059300995407194, 0.04142093595425154, 0.07108495550563083, 0.05615778421747653, -0.00479250569550296, -0.034291269948385765, -0.02685460876349488, 0.06344895550334091, -0.053691907314309194, 0.057964528803582875, -0.07977127146933624, -0.0035322539617392294, -45243412457092566e-20, 0.07127950624655612, -0.04815334509586339, 0.05870084917858237, 0.030560048115720835, -0.02363500764495078, 0.03988697244836808, -0.02675583632429253, -0.020966027235928556, -0.05629412324844947, 0.05323906246602229, 0.07408469190098876, -0.0047752805844909615, 2934455695185783e-19, 0.003720118393456002, 0.07919186744047249, 0.05492653807650759, -0.06991948549907169, -0.04493263016463993, -0.011896262337122357, -0.020162383040635834, -0.025449117045852173, -0.06830336528142386, 0.033942160777338394, 0.057681339788218766, -0.07857816551784462, 0.07035178346062501, -0.07480294317542066, -0.02651463214001087, 0.023862852409432665, -0.043683492491211506, 0.01951764081348274, 0.07718663488258916, -0.013371536254756405, 0.02393214110166799, 0.06548077411717035, 0.013073056522132353, 0.028523690017281583, 0.0097598962491319, -0.013520469132816359, -0.019076446607322932, 0.021740032843937072, 0.06086191429636533, 0.050000894988734716, -0.017707122171851795, -0.04619549922264035, 0.07813231937416402, 0.027497256152057437, -5811600265772638e-19, 0.058030993697375625, -0.03969240743908265, -0.037992550636554774, 0.06093820026524988, 0.052076755346804726, -0.01918683310406543, -0.037349176482622634, 0.03382112503551546, 0.03775220607241334, 0.07611130572657103, 0.05030065489004008, 0.032595987521915705, 0.05313368572375712, 0.017889082880841806, 0.057445975064773565, -0.012640410357297292, -0.016477838168894914, 0.0761183365838838, -0.06177654198231863, 0.03644840891437418, 0.06670939316704995, -0.07539885923992107, -0.06413754840373717, 0.007784063464363179, -0.006703070658384116, -0.04273941448803944, 0.07759927437735768, -0.02216415193195595, 0.0602238737124875, -0.07249427854229454, 0.052358034234325584, -0.05014458628041448, -0.010495378073614838, -0.011229864507132679, -0.06544561001263174, -0.055597190593895465, 0.07178199837260307, -0.0017849742374556569, -9538128083592522e-19, -0.010958816074185848, -0.035611616881760406, 0.053768110762675674, -0.04661464408821502, -0.04338571992663427, 0.006630228115325816, -0.03575485680221331, -0.012002977259870328, -0.07164709770700803, -0.007954130958593007, -0.06845913978009327, 0.0014537711539187154, 0.07569189457484114, 0.051617361031681505, 0.06798434132927017, 0.005236841529695444, 0.07640284614664848, 0.04814053612956665, 0.011367609630872862, 0.03780632714691529, 0.07866732748953874, 0.07239163751691001, -0.013490560394364467, 0.01767616737321276, 0.0640654184184307, 0.07746188466415767, 0.007968439499061586, 0.03614493078280426, -0.019582435757887404, -0.048166243972185295, 0.01664002121956341, -0.05877629691085884, 0.051375174232545374, -0.0765822883314642, -0.054525352750457785, 0.07418954620526984, 0.050071826874694546, 0.04430792679665335, 0.004686180317221276, 0.014600611881191425, -0.03785294283017628, 0.06628924216490109, -0.062117288764951484, 0.07983683229380714, 0.07932143197730676, 0.019959434837046902, 0.07466279878350611, 0.0722245188648647, -0.07887146469363436, -0.0037271393820685235, 0.07471739092975413, -0.02788939334347503, 0.06427886069283015, -0.033498928906224426, 0.07700987072257902, 0.006905760580639805, -0.08037196085124006, -0.027160563463863495, 0.017887631339363157, 0.06104690851536959, 0.008992543772601239, 0.04635052137944888, 0.00939238584398556, 0.07076122740890993, 0.04680308743762758, 0.009081160606559634, -0.017027014510809242, 0.030906331525298092, 0.002918530773649996, 0.0421384982324802, 0.0026263703116365723, -0.060838900781939986, 0.054196082733085495, 0.05278710818633035, 0.04151416231570406, -0.023291936889397753, 0.04938662582587137, -0.07770532363632818, 0.04024037605061869, 0.06733198591504998, 0.04838495039384286, -0.03953375474240407, -0.040756922158468364, -0.0128596537070031, -0.04395919885457623, -0.03244113489451138, -0.03864915382197248, 0.018825922504360673, -0.06550309539504662, 0.06424919371958279, -0.058076281815032216, 0.0271671892270215, -0.01043547222649011, 0.009572419244521636, 0.06862612851100419, 0.040104402162523305, 0.02779006688891985, -0.06654670434293138, 0.022920923455787796, -0.01841533821535389, -0.0029315882378084046, -0.009381675127462071, -0.044562613858331025, 0.04305473221288267, -6543610159031072e-19, -0.0808309161699256, 0.002495223853661937, 0.07697508389275677, -0.028254516352315545, 0.02221734933667656, -0.042331466723959814, 0.05901442530179247, 0.06217956522967234, -0.06460615080165591, 0.02313003160293348, 0.05705424948002095, 0.02357439940365497, -0.06895719658957952, -0.025077536086286333, 0.024521209965151305, 0.013461264979353788, 0.0725548185903519, -0.0025428856291058242, 0.0344221196345222, -0.00424157027038589, 0.04094033654901367, 0.07822148260462958, -0.07126249228057803, 0.02269494135907518, 0.08047355314701245, -0.03290712088827319, -0.029720003466425282, 0.029528047098895744, -0.054441673463106084, -0.07275313271994291, -0.06291092748034859, -0.05866088610287794, 0.04373438399749325, -0.05589149554937608, -0.05894466550734416, -0.03990963822032815, -0.0723797376095976, 0.049479955759144316, 0.005549608503288303, 0.060148805463750926, 0.07633017042257272, -0.06255464234724235, -0.029292237464877878, 0.05713394066359126, -0.009761044678806936, -0.026289995424857018, -0.038291062478374153, -0.07288161462204512, -0.0709438325394314, -0.03704935455907345, 0.05209938658633537, -0.008149033931420994, 0.0019833065906097735, 0.06492770124055802, -0.006231665604761878, -0.048313105088949274, -0.05904355769445563, 0.0024232504777280386, 0.0013232810580786102, 0.03003665081338354, -0.060647456433287034, 0.035997979540358084, -0.07132946591991622, -0.01460525497262328, 0.01994781664274477, -0.06432339384738643, -0.06401025370810512, 0.035945348513684576, 0.027366502497494675, 0.04102129996909567, -0.051512496257367535, 0.003242136246985322, 0.030556771094667784, -0.0268909016303145, 0.062172879683736616, -0.03983021243064536, -0.04996410537656148, -0.06400445023910338, -0.06327519899690427, 0.07384573045601227, -0.03174357625462586, 0.06471737981060849, 0.020960071185728013, 0.0191096494171284, 0.015827324415927543, 0.07829680863890869, 0.025388879688825187, 0.008287661833306153, -0.0395877860159503, -0.02537563679411158, 0.04397955307842888, -0.05709376887214525, -0.041810059610566636, 0.039837577579949365, -0.01025498429159561, -0.06355743984345219, 0.02873237742760611, -0.043463286838281004, 0.013667529587712009, 0.01176413352699932, 0.024363173501375714, -0.01919918886827799, 0.07920825076098335, -0.03094741350242954, -0.023440671432456817, 0.04141713576759176, 0.07516197735653708, 0.06708342400799254, 0.044567339244976446, -0.025490363248776567, -0.06094988761614274, 0.03570130587791386, -0.041568471921883954, -0.046589346028790266, 0.023219505084793916, -0.0062842292442293985, 0.023059907445291593, -0.02339191108519776, 3578731218879324e-20, -0.027362771316839684, 0.06735957094411871, -0.02064547032522913, 0.029011372732858257, 0.004127843094977348, -0.05100269495258332, 0.0728413522853708, -0.008928187767214131, -0.07000415394697655, -0.04047437923129372, 0.029081103455467973, -0.00874976082672124, 0.040885987287699356, 0.06626480268737685, 0.006100814784624452, 0.034738236297650917, -0.031259625111837074, -0.07102283820821939, 0.06220940392584562, -0.05003617264282595, -0.07398528692523641, -0.06705619570038898, 0.005604481434123426, -0.07928335790552096, -0.038555896911699486, 0.08063859879542784, 0.0036082643583624347, -0.07754547540617106, -0.03095318081380927, 0.05406082254697301, 0.021389109674843327, -0.036431297380944395, -0.01720437091080792, 0.006531563839613671, 0.05618850410432209, -0.01510697296500829, -0.048616883752399295, -0.022180517071037187, 0.022931300332579892, -0.04447840755866117, 0.07758587711823879, 0.010561168151248546, -0.06580815708831073, -0.06698766223426497, -0.012877954372816197, 0.047120911082693874, -0.07919591747248975, 0.07655850874082837, 0.007120593647875577, 0.05146263281220993, 0.05146275012265726, 0.05563326125864757, -0.03870446352348944, -0.07455497923380887, 0.038930993587121106, -0.03327800202675144, 0.04525628001130656, -0.08035976750471925, 0.029803027821220417, 0.06733732852786006, 0.022941875988781908, -0.06600465711669273, 0.02074893161510314, -0.04378215410351074, -0.045099838435586535, -0.05494267593978978, -0.07383222378684645, 0.0668485439107188, 0.060050450464305585, -0.03044965614090771, 0.03342454893468943, 0.06941138579348204, -0.05198267325550909, -0.016881567390832755, -0.0356202397756025, -0.04052738356050049, -0.013659222288719828, -0.015989198821752714, -0.0059086373455843645, 0.028368816448786475, 0.07526671062737277, 0.07176859049530189, 0.0491932309395493, 0.03877875645350482, -0.03647910573166603, -0.05858369629509762, -0.014351451865819608, 0.043876418071420814, -0.07669958387501048, 0.07297670325324113, 0.060528198245489245, -0.06060916726374008, -0.05714949598867423, -0.07159881386222086, -0.03782845582538049, -0.004462034675538965, 0.05509491227643382, 0.02287665582136732, -0.012635882550351963, -0.06736473505367031, 0.07368988815633715, -0.002886507514631014, 0.06533789117467804, -0.056492574617196076, -0.061777742664669635, -0.01474431618970361, 0.07120834264795138, -0.017205520260305036, -0.07700840297126764, 0.028424540091251383, 0.027832070987297227, -0.04365692576120952, -0.07821265538924525, -0.02866710401753074, 0.0789707284560716, 0.07384406813768563, -0.05713890390716634, 0.059973892171083155, 21893869145166515e-21, -0.0152862343715619, -0.008462570519839379, -0.031117712775953328, -0.04568325069117771, 0.06767354110629016, 0.046778128728377756, 0.024516240668414516, -0.02332309796102879, -0.01911159882708289, -0.015158058801740185, 0.04044948866280335, -0.030240381541182436, -0.03557291263628465, -0.023760434393337564, -0.005823538999937249, 0.022941525811478545, -0.07725393878676914, -0.07985413444169058, -0.029811623416522617, 8259994808240875e-19, -0.02743007284927286, 0.050040003943033554, 0.043196910425787154, -0.023133335327859234, 0.009238372202110467, 0.07380187053198266, 0.01289530541670195, -0.07607343095450252, -0.012141685261341227, -0.05746731108854473, -0.0790057076219053, -0.003872425104604986, -0.05044273441395833, 0.044416744310495124, 0.07996183533503141, 0.04244529651467387, 0.006779107389812518, -0.03536220779265563, -0.012588680297227026, 0.006769706064088349, 0.024690593893120977, 0.01117188861100967, -0.07329457672257594, -0.015672943349021383, 0.06291447237613082, -0.0759296407743608, 0.0017538835725879282, 0.0021427668169000935, -0.005635723573384704, -0.068186608739732, 0.04605408050745207, 0.02203518839950149, -0.04019490733502207, -0.025152951179061352, 0.04247738836632031, 0.05304127919297006, 0.03404722544655139, -0.027686763280952605, 0.052587689024784064, -0.038118836611080426, 0.05255132924514269, 0.02273784165774025, -0.012368167687136885, -0.023660019045049552, 0.026714950147723977, -0.07937415877136501, 0.07574296677248045, 0.05089004713016989, -0.03663906094813439, -0.011817127357637482, 0.03440890816359778, 0.04299059954038764, 0.01204094804003582, -0.04580501283890499, -0.04154768361871116, -0.02060703964038007, 0.056597957411155655, 0.02019348821903128, 0.032642617688973107, -0.012490915720659053, 0.05794040137428753, -0.02176470742954126, -0.0635516874382965, -0.06124487915951632, 0.02914043298419199, -0.07136791161335956, -0.01600997874004612, -0.06489326213384164, 0.038810871964517865, -0.04077586087802508, 0.04684208434042102, -0.032360362138507355, 0.06906655184961306, -0.08138111592108425, -0.03536136234382282, 0.026464706830241092, -0.07087144419128162, 0.006966328419117082, -1912876193460525e-19, -0.06443296055027602, -0.0706905693634732, -0.07754910302134914, 0.03888750859942463, -0.07608503006203737, -0.029735984949445758, 0.04731779312011718, -0.045438096052801934, -0.023389152576744475, -0.052123324499011754, -0.025154646889630743, 0.025997354205899315, -0.014997587841095608, 0.01926937411152479, 0.06624375205362147, 0.056068785777434536, 0.04443256848601205, -0.05906716283036862, -0.07051594799308727, 0.04503782500911099, -0.0021460175170399044, -0.06862256861241013, -0.07089289899768697, 0.0258273876350017, -0.06719284196466162, -0.06637119750746777, 0.03725743346983732, -0.06057444070150994, -0.03492019692534483, 0.010007352054179295, 0.03269615667487199, -0.0325192154183085, -0.027226462584775235, 0.05666605706850788, -0.062257018520907516, -0.06325115036830473, 0.03520052167795262, 0.021900311694574865, -0.049034316178405375, 0.037624454160235646, 0.0016276655663922817, -0.07066723591611838, 0.03807803360378294, 0.05255625104390493, 0.0635566375469228, -0.03330631196728362, 0.05565342899711246, -0.04405785507417168, 0.0745614321742676, -0.06116870885598057, -0.05833739963363644, -0.030674049228004114, -0.034795434851411594, 0.052653757921591035, -0.07268704100475759, -0.02231082284538229, -0.007956620968401716, -0.013570240156116277, 0.03561530067684946, -0.06616880994510332, 0.04315278620691771, -0.0393037918611102, 0.026386904170996858, -0.0600143427908656, -0.05640240624388827, 0.07780841960628991, -0.04831135076280462, -0.05655502535270157, 0.03527236189912798, -0.02834358370479327, 0.015100996181580761, 0.032544394155816045, -0.030170279529913406, 0.07390566995781957, -0.06235138711380926, -0.009262306409587872, 0.027716119256082996, 0.037069277962649694, 0.029713209730267934, -0.07318034644856732, -0.07118305234455155, 0.015406055201944512, -0.0027304978505480653, 0.036394904451630246, -0.002750429517865719, -0.015410213444311625, -0.00534763144680063, 0.018256948653505137, 0.008346382630490628, -0.03430434543807544, 0.059171177768647096, -0.07506533032454075, -0.035496661193059414, -0.016500484037988514, 0.06439592997303942, -0.06514036164853006, 0.020925499645561868, 0.08004878533748837, 0.047400679583720816, 0.061417787048886716, 0.01757325936948572, 0.03861348865318859, 0.020765156591194104, -0.03933847902870577, -0.04848872257634976, 21666454937217525e-21, 0.03571658295385565, -0.00471619811753671, 0.022867239231083757, -0.027916037482424026, -0.07631032870191512, 0.005609296505552959, -0.04153798772564325, 0.04851489060805109, 0.0041123813440323695, -0.005771793059555855, -0.07668407576997394, -0.06362239588877006, -0.042368058325759496, 0.011906885292948404, 0.04096722164318692, 0.055690525594245574, -0.05165937337294082, -0.0688517344980883, 0.06013603585956988, -0.07893837186494679, -0.039083872407317956, 0.04426027337787284, -0.05098941598492901, -0.020182376050984992, 0.035044765500587584, 0.07861561730501844, -0.05224109742504611, -0.05417043171149849, -0.056077320043479664, 0.07134078253183437, -0.011271099136012675, -8544273169312314e-19, 0.021644275469204225, -0.048203976177019686, 0.04894337103839732, 0.025336627997011838, 0.008261264448151494, -0.04336661793367759, -0.008500415176537851, 0.07213804921379782, -0.046001196421114526, -0.06555012797546911, 0.008764075383141744, 0.08058106420130112, -0.028270796035414974, 0.08053286751630685, 0.039879468751218894, -0.031576018999065945, -0.07261556192715586, -0.058754881096017536, -0.03196520921226542, -0.056051994316269324, -0.011243361138123216, 0.0034672441793995317, -0.010140918645660602, -0.0069270033508563944, 0.028108678417569387, 0.06783377220222847, 0.02654719472299945, -0.029080097066655073, 0.0012827482614487752, -0.06726891516178526, 0.0343651149196907, -0.06467156023754023, 0.016604251546969952, 0.06181315601238113, 0.07883831677616761, 0.05165952678080565, -0.03218340399881868, 0.0439204811964908, -0.03164077803195876, 0.05314876141702372, -0.04554833330371756, -0.06557034545243481, 0.0057143330832488265, -0.02969016978101609, 0.02132615688732729, -0.03257296672156019, -0.0024629588224629583, 0.06001926883326963, -0.018775682762353627, 0.014043046996455855, -0.07361819745291745, -0.0065764164750812, 0.009874651678756069, 0.041218443516526065, -0.020884682445491645, -0.057028637071287254, -0.031219384714131392, 0.023812261458653516, 0.05080004016344194, -0.03985867625925457, -0.003982845588765362, -0.0580887914279006, 0.014807508282683098, 0.059826037904856834, 0.047196430960231996, -0.010527591398350161, -0.050818410275883984, 0.008950396801897407, 0.025093787828435077, -0.028265408133806003, -0.05822199489395818, -0.015329907234720943, 0.0493379917213361, 0.07903084068966414, -0.05974276403087097, 0.06217451581518949, -0.048430824514368594, 0.018905315597057062, -0.02949320610783061, -0.04020143051575394, 0.06749912984771475, -0.07994580643893774, 0.019150397067667954, 0.01501621656360926, 0.07985914649414447, -0.014227139223461582, 0.016739756693796966, -0.004495702172569693, -0.018717678478508144, 0.04155977187382488, 0.07711525925752488, -0.0800852947574808, 0.020962916358676868, -0.042868878750532365, -0.02291580515279105, 0.012050374053724992, 0.01684185214527844, 0.004501778875308299, -0.07390167924230531, 0.04567544986209458, -0.044118500623132925, -0.04915842253376649, 0.06539893484016884, -0.06383292223847353, 0.05792055407288837, -0.07831413214181245, 0.027480907210758777, 0.06677817424086722, 0.05456075472771009, 0.0703420006726918, -0.07652674933822642, 0.04659865764684581, -0.04771146582533575, 0.024655187902166503, 0.05919231235406132, -0.027725952610619876, 0.06701087889889801, -0.03525830909577591, -0.05611240005712882, -0.03990972541552914, -0.0426856325258927, 0.06338074931616161, -0.014613630631743976, 0.05165230539136253, -0.014573222729065414, 0.02846746151578654, 0.011205706454942637, -0.018162889148513585, -0.04375470688537013, 0.04510313900111873, -0.043784055679468074, 0.015884613840517238, -0.08064290330608433, 0.03305170400679281, -0.002547173427609251, 0.02525527313545946, 0.00327064517000801, 9743053505668726e-19, 0.07371083188086276, -0.056638007618922695, -0.024648592960139812, -0.07029852068830701, -0.02745660367885873, 0.06011538395809647, 0.0540235263260674, 0.03720305071462654, -0.04232133055878508, 0.04569007066988789, 0.06104439794665855, 0.03852065129476596, 0.06770512297420564, 0.012853833856540108, 0.030115739864158192, -0.028420883568779278, -0.054497037060467504, -0.007446924444594901, 0.042277654049453085, 0.0673921094776958, -0.043595921235880984, -0.011954354249795105, -0.024328509903497792, 0.0584775330978681, -0.06163700521485505, -0.0337888095950013, -0.051783559636999064, -0.03556579259828546, 0.01349787243326467, -0.026022086816355358, -0.04827785281589567, -0.06678712015593774, -0.06087184099650426, -0.05819958809158555, 0.03891505264929017, -0.033341734589689705, 0.03357437411615116, 0.0626568334984952, 0.057867490952451923, 0.017302982763718933, 0.0013715922260300896, -0.07764409246062093, 0.05500488579827351, -0.010859369299892547, -0.01797560881040194, -0.029788450143358163, -0.027553131176239195, -0.04842319764065448, 0.019014087243855473, 0.0756895244608506, 0.07699672923203528, -0.04106824705435347, 0.013085434347184415, 0.07287014864551963, -0.05061134793605097, 0.07487842633264406, 0.04462747532407255, -0.05668947419788082, 0.04593415989581668, 0.04370176281919947, -0.05583281313710222, -0.04674958329573153, 0.03601712586180034, -0.03454805382848303, 0.07820043136235881, -0.03552743991141278, 0.036323669210304034, -0.021363180888067518, -0.041053381737884934, 0.0019361478568200984, 0.0785931684290243, -0.03911562611268158, 0.040828501746941026, -0.026955993793708697, 0.031319684279166794, 0.07847582046146052, -0.06372242427868494, -0.029540962798907656, -0.0493146536872256, 0.0629688877039037, -0.0026615096910241253, 0.05790967684925822, -0.06252019432219465, -0.0788012564317522, -0.056833734243786724, -0.006500422949028802, -0.016336925011571544, 0.0021240279046858264, 0.05417017782720963, -0.018867505689880125, 0.01765162018667792, 0.036702689039773966, -0.007693232362354727, -0.060716572855212536, 0.05197954395636989, 0.07201255003670871, -0.06990115730843814, -0.07638479433033485, 0.010724536159406762, 0.033974362751350407, 0.06490516826230018, 0.02186782474436495, -0.03900099122038498, 0.019502476406529246, 0.06109865626603911, -0.018412736948651472, 0.005481820493595238, 0.02358073218221881, -0.0028190977207552042, -0.023369311411573855, -0.04400481482938645, -0.023050924293614192, -0.04427653465158876, -0.07867607438149751, -0.03435394558398543, 0.07938713382627385, -0.0025358861161954654, 0.015341308925858258, 0.011583274400698033, 0.036401671444173965, 0.03275873379897393, -0.033517202153820466, -0.023750424312344223, 0.047316750001951256, -0.01012582317570136, -0.05577150462405161, -0.020507966705917622, -0.05594671520878755, -0.07640780445551641, 0.03472240181627735, 0.05750136149505937, 0.01905107200151677, 0.04783043817965884, -0.04989582355022419, -0.029296683971061784, 0.07089534606643574, -0.018155738656017138, 0.07941940614777919, -0.030477738516274964, 0.07745020522967866, 0.05320382776076782, 0.0013071428493523721, -0.01876490952213529, -0.04735903529285147, 0.012270225186564728, -0.05222743419348993, -0.03638975938198352, 0.008321850224035384, -0.031093546337595108, -0.05314210942695225, 0.07724322605583206, -0.07597826724519186, 0.0642494949290996, 0.023460135963094125, 0.02385500214692153, 0.014928051811461776, -0.022807287469172294, -0.01386079037221299, -0.008698217670489837, 0.029727338041523298, -417141223653757e-18, 0.07790585211448647, 0.0660380420023654, 0.021772200898467185, -0.022990350649436987, -0.007945400872911425, 0.020606459194047393, -0.06455606176643214, -0.005623602798523966, -0.06225034550772939, -0.013582527145303745, -0.0743407807140558, 0.035687506224981895, 0.0054763028366984386, -0.003069683437813603, -0.006311698904642968, 0.005383184737116708, 0.01895738870654405, 0.002208762213515355, 0.00418074763007714, -0.01282176616738435, 0.00934930438867812, -0.0467221303529124, -0.007726840376382031, 0.015826966555185288, 0.02483021013540847, -0.05691580463255222, 0.0739691062782707, -0.05041408059291509, -0.03975306713417792, -0.015857822696857017, -0.05811104021117253, 0.03167449407855384, 0.02214308516578154, 0.023807468029939466, -0.05918238570597857, -0.03345723276451698, 0.03246660282879221, -0.0657100006205468, -0.0015992177430209306, 0.05142011964959674, 0.043614338988331634, 0.016518271714458656, 0.0761158171519114, -0.010067059340640408, -0.07116807385222336, 0.024876858129122114, 0.01647374495490553, 0.002108081508833813, -0.04912142180848474, -0.030499375121214162, -0.027254061905998748, -0.03732899733364032, 0.010975880925619595, 0.05308946355607925, -0.058534362246934674, 0.06992332577923671, -0.04571714278343263, -0.06396653379237731, 0.0016516118332009536, 0.045145666637173835, -0.04070199051228313, -0.060679827325328756, -0.07629617300163194, 0.02066650002753951, -0.035631187969224334, -0.0332030956238658, -0.0560295233559735, -0.0035521659399458602, 0.045759048063348746, -0.03398500774640006, -0.04901452262923655, 0.06319778336592885, 0.02269957200268621, 0.07467263604982403, 0.06286400761178122, 0.07507497683340503, -72197790388424e-17, 0.03286055666775554, -0.04745602848628259, 0.06171264980941152, -0.04537289935622306, -0.054446859568082095, 0.004415017591913153, 0.07734458017828269, 0.015813407220457085, 0.0443022959145679, 0.01697787079772412, 0.0713453022575597, 0.002472585483280284, -0.049814540234760354, -0.0783581092957022, -0.006109529461750147, -0.04599608714641566, 0.01872857706636181, -0.011880767080255431, -0.04284685639777849, -0.021997343661867952, -0.05197281637913054, 0.028445030962183412, 0.06896572853535828, 0.07729125031238644, -0.04627759430749921, 0.043023803751702346, 0.042661846813413506, -0.04411114863011548, -0.025297555607820783, -0.06448768161551768, 0.05238889233946111, 0.07560060245018857, -0.06478965218241463, 0.07754278704008732, 0.01598468259371827, -0.017699449855824036, 0.07364349444937376, -0.056919934842239804, 0.0069757336826033155, -0.06252131997270967, 0.039254475289062445, -0.04466876600738116, 0.013456954393784902, 0.03519718093604239, 0.0016972222570685387, 0.002285819662878528, -0.07831051196589599, 0.007458554986943715, -0.036387634761332596, -0.06325491202207259, 0.07480225639463876, -0.028555961449056186, -0.045369312011681824, -0.02606422377273273, -0.057739644472306936, -0.005599740348894264, 0.012957320012307257, -0.054122647861443295, -0.07806871936680136, -0.02794950076422896, 0.019101956621691136, 0.06138044999950033, -0.030477033733795775, -0.05264895031502501, 0.07159370478261265, -0.029358250596811342, 0.021811179436778707, 0.016039165531475375, 0.08004928092639904, -0.07056405157832712, -0.0062307641973539905, 0.05962435495951508, 0.07400680535419936, 0.04052410891875444, -0.007267528363475751, -0.026860664710288074, -0.029053566610719117, -0.02363259668883585, 0.004027565887842043, 0.009817903113257928, 0.03400188642408722, -0.06669139983038676, -0.03136615634109212, 0.024100901742750334, -0.012935988084025005, 0.04682263856746865, 0.032952209801196106, -0.039408060083534216, 0.04930866401874808, -0.05653092456318299, -0.079268991743781, 0.0472770397180537, 0.06833057303486124, 0.0763554220166305, 0.03285286723223203, -0.05072611978890646, -0.06644986828411437, -0.05695561266450284, -0.03435258237844866, 0.04055633556019807, 0.062072497254679115, -0.0701339089532638, -0.03246887701142225, 0.03384443155951902, -0.03068265796239201, 0.04881906822177157, 0.07269033648855419, 0.014695015822744044, -0.0201360916603431, 0.024100506235985662, -0.05719831020917416, 0.012468152020518881, 0.07123913536555626, -0.026826071862912325, 0.011513673093938281, -0.03395730682363656, -0.0014599777371585236, -0.046373930868943716, 0.055336059463609664, -0.008183994673244939, 0.04596163154780271, -0.049483791357843115, 0.033127591685389035, 0.01196328049462729, -0.013921432617770367, -0.07728855283642751, 0.04956289000847113, 0.07575953329267436, 0.06171592835757563, -0.037161419651698356, 0.016217224101124375, 0.007827551628336768, -0.08018631826851078, -0.00202623363374246, -0.020223360330412242, 0.030497353950472633, 0.06079175811620401, 0.07274507272070276, -0.005935832382301835, 0.009184438911919267, -0.0029761244045977612, 0.040463190131613834, -0.07990092742772463, -0.06652701338340551, -0.07939789143581283, 0.0323743880273152, -0.008534519199778972, 0.0384416691395129, -0.024185382123734507, -0.011806069306955505, -0.01052993060485829, -0.0578549160857037, -0.06299276954147255, -0.031753375725317626, 0.06608631588052753, 0.07939081734648036, -0.06943218399178988, 0.07562838476414312, 0.028895494032263883, 0.008128060920548465, -0.06878948341589136, -0.07913734070171771, 0.0033577124552536526, 0.024122660466133698, -0.07175740387115566, 0.06337811129411614, -0.01640476910130753, -0.056237496831805074, 0.022807457565293118, 0.0721067397759247, 0.020608171839594253, -0.06644165142734065, 0.0347124125595845, -0.03438125038198409, -0.055979888408667355, -0.08022341220569, 0.046753700242982144, -0.03080881807010598, 0.008916882819044944, -0.013598463742664841, 0.014639599864453732, -0.05852794117328554, 0.058747969646290296, -0.0680933499315244, -0.034994496329527315, 0.025640279450392003, 0.043142344549092264, 0.03089459368818928, -0.050792864940256706, 0.03719460254249202, -0.06436114175080457, -0.027713715076335146, 0.03940498832767483, 0.04230020282503091, 0.02376917256034928, -0.0669290861792361, -0.07495856489651004, 0.044138733537613876, 0.0638446966479749, 0.06066489191285046, -0.032809030715967226, 0.05700853684434562, 0.007166750088835224, 0.044886321742077254, 0.06531111263337737, 0.0749605271499101, 0.026635497354020505, -0.07305473210373925, -0.032529542655607056, 0.07016694372990603, 0.05387556239320725, -0.07103502941965131, -0.0729246631257772, 0.009417249243744513, -0.030186166942062387, -0.07253912909933803, -0.06902279737289486, -0.07921230287791266, 0.00679693665316383, 0.051521461729835835, 0.07075342447426326, 0.03655653695827523, 0.014712357153092118, 0.07351861052700409, 0.010573692687478875, 0.06132120862786428, -0.022049527270170358, 0.05844708619463667, -0.01160464523984779, -0.012537251262349952, 0.046817155007134126, -0.04078331745828673, -0.03777661225252343, 0.015833654730814505, -0.058194880876811086, -0.06636960647007667, -0.03250357301075509, 0.04513097091995067, 0.0646577769069201, -0.05850648491883728, -0.06254929978850987, -0.036355750524823725, -0.030442238858212674, 0.07191595133670145, 0.0773424076341556, -0.008404699478746495, 0.0016060839403591258, -0.05648472986999312, 0.03436928744598424, 0.005181321592558075, -0.03818003653823473, 0.03401270516257148, 0.028394092792563552, -0.05725275723316834, 0.006112629353582567, 0.06295894204053322, -0.006106484598012201, -0.006102659413629347, 0.0052305740523882465, 0.01652744754667086, 0.06055999683742744, -0.030970322086101863, 0.04267698453339299, -0.009985572745620409, 0.035221519268666956, 0.012077376860093072, 0.024545051359620738, 0.07369023110266665, 0.04609081587104217, -0.03077862536478298, -0.03862237152927145, 0.004386640233734772, 0.005959925830756078, 0.07481518235249482, 0.07389045716430563, 0.03943563278237392, -0.025686111569635156, -0.04377494968587474, -0.02383843380829792, -0.03621412046478721, 0.0384987456269758, 0.03231229575277712, -0.04290199372706927, 0.06273897396396565, 0.04819452248941994, -0.0710691691820641, -0.0690757563066471, -0.006391417004095477, -0.04802628834994306, 0.05182606231386782, -0.0029218361044148163, -0.07156872525569297, -0.026918593843414, -0.04133182432895425, -0.006168726571862279, 0.04687422333210723, 0.03085391223396815, -0.06723627535492245, 0.05627329861481909, -0.03218815814101924, -0.03029003856251669, -0.004000895951683642, -0.008924931534598645, 0.058168661182476156, 0.04763216287671895, 0.021944261616109483, 0.012328269856053231, -0.07132231370879777, -0.0465009570948631, -0.029924314271617593, -0.00798813563334486, -0.028002760311737814, -0.0151073103885506, -0.07374600247257637, -0.011699243552614234, 0.06551499495082701, 0.020326937834451362, -0.042274250747389976, 0.008248767368348738, -0.05003274942769198, 0.023360642107268015, -0.02065102181633881, 0.024295701416435955, -0.02768465111335677, -0.0036346130609734737, -0.0672045205522377, -0.058647071965434346, -0.06758730144238596, -0.0195715526680403, 0.07790233711762547, 0.03603727281506284, -0.043900854215817006, -0.018066002675999487, 0.022474839163637864, 0.03151753601471958, -0.05646913749754024, 0.04830447094318482, 0.03194242270124142, 0.06692986731470285, -0.02459092531668912, -0.0700895194195288, -0.041838470960125745, 0.03631282235480829, 0.03798789060420521, -0.0463851020865438, -0.05895868475085081, -0.0268892173266297, -0.06348737548306484, 0.057280677254809204, -0.06662205306112991, 0.04902105335301216, 0.03514024314541648, 0.04123236098994151, -0.043451649707797524, 0.049204028892262594, 0.005344416851196216, 0.08078342018795438, 0.010456061874233815, 0.026515334924570276, -0.004369404958172151, 0.07657302648576347, 0.07707031252794425, 0.016452464011103528, 0.01612201858863758, -0.010418706703752232, 0.050241815544078146, 0.055976128369204424, 0.03821024259638671, -0.041792469638403565, 0.030154078102088647, -0.07573139630030257, -0.07010934326731688, -0.02173423313958371, 0.035778965730036166, 0.045351260522704134, -0.043051553456730826, -0.031777439364058566, 0.027875121853273795, -0.04025451416610207, -0.035311155621865827, 0.03991658140564517, -0.0461210908319111, 0.05510488170533185, -0.0627071552688051, 0.04908329662600424, -0.07087491049127666, -0.022210353904705035, 0.009566393134214759, -0.00901097655588517, 0.04260296559811584, -0.05251893028230953, 0.05155827366627478, -0.024495049548206214, -0.013441474628881506, -0.026892198062276804, -0.07098508032848305, 0.002096772942169316, 0.03909705073523546, -0.04213394142106798, 0.027130283912683753, 0.07310444503851468, -0.03325265055634876, -0.06832332292442687, -0.021667425463569652, 0.06626883067291003, -0.0473384922110069, -0.0054729673747535715, 0.044405728009984324, -0.0028644765287912503, -0.05885217381305052, 0.013944296786102683, -0.02794669884937986, 0.06975139330895554, -0.05570797174987935, -0.07445416533509902, -0.06556179627724117, 0.04540989303888412, -0.054385705678650226, 0.0022996527044507158, -0.05460251245643816, -0.07427946347653075, -0.0441314771778632, 11766186394560796e-20, 0.030797600319641537, 0.030902563234028346, -0.014542046451045556, -0.05399600958282194, -0.07803660774683413, 0.03774950164172461, -0.026975153197231996, 0.003980432331180486, 0.0044325463116241534, -0.07583258546624777, 0.0597331804784318, 0.07847848910775701, 0.006971680804899418, -0.059571928563423145, 0.008394414348592928, 0.0757288968476908, 0.051669951019377276, 0.04073319304744346, 0.08075052051175745, -0.033312004341680204, 0.05710769528579138, 0.07360309840267494, -0.06746312057904513, -0.005393032489271532, 0.04925938857852031, -0.053635008633652774, -0.06098639204272137, 0.0701673750337049, 0.0117938019388798, 0.014002592707606074, -0.03983475871518384, -0.010540103748207573, 0.04217426095722922, -0.03964059757069214, -0.07713331295933948, -0.06354312442669341, -0.04252069129116959, 0.04264405218918231, -0.01676256241162835, -0.0704395800427397, -0.0052303542274387905, -0.07911541088575069, -0.016751922932866554, -0.04326162217881354, -0.03402850030226888, 0.02757194879130048, 0.054910792301381135, 0.03666530366057028, -0.019888935433892863, 7862634160702513e-19, 0.048046424400021215, -0.03302544651538781, 0.008936563507513843, -0.06457443136819786, -0.05303236950388165, 0.06356615628443021, -0.07638918951967094, -0.03054794251737226, -0.07757610835003163, -0.06526070557273381, -0.05263930588822155, 0.05609526017775613, -0.02905573677992372, -0.03146598510331251, -0.024870824818553697, 0.05232087422385367, 0.03829120640413703, -0.03605672586185857, 0.06841470319841686, -0.01135548057378569, 0.0323023311802755, 0.014546748609810478, -0.03109598760828088, -0.050897160724641885, 0.07432959872956135, 0.048659175771765845, 0.04990801874149433, 0.051245277405261844, -0.00624345810228396, 0.03142001108386869, 0.034111957502852584, 0.038597566388000014, 0.03605502966045885, 0.02909130184835827, 0.0013546281076480978, -0.0342038886628585, -0.078979669749533, -0.05065966896287652, 0.02611444732880759, -0.04788827622742653, -0.011218571380304777, 0.011765067180788735, 0.05766772618182657, -0.023345758477136935, 0.015826005869744125, -0.025314454690051436, -0.0194892422544557, -0.01362972033950823, -3983547192841397e-19, 0.06972878516894845, -0.05728476053725581, -0.05589591402738278, -0.03353916700917015, -0.07866915951810904, 0.06093375824776214, -0.037661320678289624, 0.02802941707664061, 0.0040252507311166795, -0.021388123821443245, 0.009550639367511693, 0.015102230493918756, -0.05123328979703926, 0.03512978585383221, -0.06883095418203147, -0.05196800460289011, 0.08046866263380359, 0.06928727286538705, 0.0472915702567967, -0.07964007053957009, 0.026158109322203547, 0.02792645656092445, 0.012272202533632268, 0.027174148471299394, 0.06797731921182741, -0.04348816137598094, -0.06686878550837329, -0.04631399834438547, -0.06865960394318307, -0.050321181734531185, 0.02535780260063833, 0.048636937695496305, 0.06644836600117869, 0.006265979960625872, -0.06541152491609652, 0.0478114522902886, 0.03281373276072113, -0.04871481966704959, -0.06476478305831039, -0.04513427827465525, -0.004792068164730018, -0.02876258504121113, 0.05147968105978106, -0.02940702948467744, -0.021976177962839707, -0.06235270353125724, -0.03263895410439749, 0.07414418218639335, 0.07003284832280081, -0.04514182171802683, -0.0634245723011781, -0.015243154710506544, -0.016440858648343704, 0.014497032176789475, -0.024285747768831634, 0.029039028534100474, -0.004217852974851226, -0.05908828238692271, 0.03455108240617171, 0.019672674450660954, 0.047502501434876984, 0.016551490920058316, -0.04345724901991767, -0.06491114906537117, 0.029204579943384056, 0.028266012105357712, 0.0033283077122185194, 0.01751126431001248, -0.040603740706418756, -0.046006683619863147, 0.019584701699048114, 0.03814508281934583, 0.021380471757006306, -0.055343945183547405, 0.07068007923874525, -0.03607659629966732, -0.03928235416582017, 0.05136192622680404, 0.05112924352635241, 0.016498724025247213, -0.07257180699984309, -0.062242406793039017, -0.032218811671274744, -0.051788175965627355, 0.04685264003534613, 0.051828153570368456, -0.05788128722036521, -0.031663074779897576, 0.056820283865917975, -0.033989723533192115, 0.013776699689302964, -0.06281630865094916, -0.02284877314138008, 0.009965230223338107, 0.04257558214815015, -0.04701213096543661, -0.04786084127707101, -0.07186507987512997, -0.07578927845715418, -0.0555102476735531, -0.012774623772320071, -0.07399769159223141, -0.0687687197541363, 0.06679385550045606, -0.04748787289399155, 0.0683124640597028, -0.015783575233146704, -0.024857774323046204, -0.06737124179420304, -0.02015443364676505, 0.03131651241232148, 0.026053370630274193, 0.06184662768826229, 0.007471604914670894, -0.07713077111470605, 0.01336957611528487, 0.053410368144951675, -0.07267003196887657, -0.06137487146823925, -0.0802857467733155, -0.03220055146432562, -0.03744509242484397, -0.021915927914279584, -0.0011014843393797992, -0.007498193346191889, 0.009009181240664306, -0.015225734417438042, 0.06976723496993895, -0.06344439264163856, 0.01389436632994391, -0.026241755739947525, 0.0604089402082774, 0.0745231322628374, 0.0698847622246509, -0.0034679996961347642, -0.07132357714398221, 0.020908185771092106, 0.00670969587483404, -0.06764439693706205, -0.03983349430051631, 0.014205250011664778, 0.024167813334708275, -0.012462105515304495, 0.07381054817311403, -0.07155422286930109, 0.042165666752948715, -0.05097765371625316, 0.016703996261197597, -0.05265793186409662, -0.008767042708630796, 0.061198475495939875, 0.042063131247600555, -0.05249843150354241, -0.029355922632931613, -0.012928827835747446, -0.04995736304190048, -0.028591795480531364, 0.010445844171592831, -0.046432963040195625, -0.06974700802064468, -0.02316629642312268, -0.020793871145533667, 0.036606694421341734, -0.03257968784730937, 0.06355197959744317, -0.022577130947060268, 0.029632177423908047, -0.02017586338061219, 0.05986035466766925, -0.06815798980746127, -0.046606986207954115, -0.05321707359014443, -0.053263655768034844, -0.06365744046187108, 0.023769781191052726, -0.06469507758185301, 0.027648587186427834, 0.044935448671686, -0.07294617462778713, 0.054862432175695745, -0.0034978257629082517, 0.07052659946333213, 0.01240292569454316, -0.07924049452259237, 0.03265364534352498, 0.050399568503885994, -0.0695842361208892, 0.009067462062498723, -0.01915033465724916, 0.030201096417689467, -0.051995040663890456, 0.06144813585181402, 0.05361887368342101, -0.015556515924902632, 0.07217129490607148, -0.07123599978992132, -0.0695910769894526, 0.0017992640370692611, 0.06662751183892605, -0.05135518842958403, 0.03224233973897012, 0.04850010338087165, 0.037643242229191645, 0.019177521910144803, 0.005019394040604712, -0.04237680188485819, 0.03801262521071645, 0.015776289415561848, -0.04888062511574546, -0.016056854028096177, 0.0568657451557032, -0.07419798402034883, -0.07872794049417162, -0.029401233340653275, 0.07380293502038061, 0.05033881282280723, -0.012009052760443135, -0.017792497304223776, 0.03327027431106371, -0.058768315305934696, -0.0046205223494104105, 0.07686020998623087, 0.03441411902614585, 0.05339438846417192, -0.04866939187185237, -0.05179871977378156, 0.06614793808996572, 0.07986178113496685, -0.06004434590941263, -0.05433163062492012, 0.07222158441001543, -0.017277517778567224, -0.056787195472292114, 0.009558178294986768, -0.03163909671759258, 0.07900882013190037, -0.06198902351793735, -0.07216573125707008, -0.05297598611029187, 0.042885811122486406, 0.074304705847021, -0.06694051878494772, 0.06642887747062175, -0.011774769792865099, -0.030958723355031855, -0.014139021717651256, -0.052592663814775426, 0.057768193937775325, -0.03097315454912804, 0.01082425826913857, 0.05278296167041613, 0.06565946522037912, -0.07532828841621213, 0.07079261290598149, -0.03600537643443275, 0.05258295692167048, -0.0674118882009863, 0.03856992997735086, -0.011602666283669147, -0.072307721923388, 0.02388917767353169, -0.06030602153560691, -0.043052752438386584, -0.04372503318257, 0.03456936537329029, 0.037034615812465144, 32046950169415577e-20, 0.019798387683496784, -0.017111151767028394, 0.0727864192368926, -0.023721302466069183, -0.04026081797778853, 0.003610024218540203, -0.07690747735835667, -0.018761536380596813, -0.06638817868565051, -0.06009509809756415, 0.06922486808079803, -0.022780519301698963, -0.02839948870347689, 0.004284699844214945, -0.009111764040203894, 0.02655751700400657, 0.0321586022157409, -0.03051623893260145, 0.03667568283842554, 0.0035405205105667804, -0.045346932882362204, -0.03163739012100313, -0.022244027866145034, -0.0674103774375082, 0.07465989899336253, 0.03212063388218738, 0.004734208113036993, -0.07034495611705298, -0.023672616627328318, -20409838039308495e-20, -0.024841803933123806, -0.061708771724791896, -0.015495824793178656, 0.06489721778373003, 0.0770991313159431, -0.06578368088805578, -0.05306472696658081, 0.015226718383584883, -0.03229156304046452, 0.04909061509519442, -0.019514812583741468, -0.04482405971064824, 0.0694472272631873, -0.06226690064760963, 0.006838453717005893, -0.05508778063948394, -0.07331690394859665, -0.008983046863384312, 0.021967159388801193, 0.0350223805504193, 0.07653344030454183, -0.05835242831622877, -0.011607422131106366, -0.07281059891040857, 0.04935120142074049, 0.07715513678935133, 0.022156644720382247, 0.022387131402157118, -0.013620982948102288, -0.0077285604930732365, 0.00994591283231356, -0.05780377160573564, 0.021582044168715404, -0.0158450284497712, -0.016860225447211667, -0.020062627764351804, 0.0641218202406222, -0.06281037593535047, -0.07279147137549087, 0.01921348604747286, -0.04765633334027968, -0.06870183359469606, 0.07652838167285511, 0.07643742023790852, -0.009798028263208986, -0.07755156915692653, 0.002095794811227463, -0.062121239926627804, 0.0285687207407298, 0.025739104861180452, -0.0805340190663575, -0.003094696899339785, 0.003495037452357065, 0.045083416766295355, -0.017932430325140285, 0.01648691707914476, 0.05227626058247709, 0.06497018726319036, -0.027636108855553978, 0.007824110968902462, 0.007980262469539859, -0.0726580565040587, 0.06328324696535603, -0.00961362377854583, 0.03197138477820704, 0.06754210786415027, -0.012584675087190968, 0.042247025982538954, -0.01455578615012386, -0.08059335805192017, -0.02692326600333969, 0.07812751359101308, -0.027700216090942077, 0.07723166292215833, 0.0035557396830056373, 0.04450631183769988, 0.025593938287891946, 0.0378431767675837, 0.016629025547517242, -0.004400998715592035, 0.015149728576039375, -0.04560643983436926, -0.07417785403562706, -0.08007340678847583, -0.009497344024202279, 0.003151433124484743, 0.061975092210731664, -0.040685552551600716, 0.051037496642179984, 0.01745259463376054, 0.03513749886733407, -0.0697900682946835, -0.022976745059609057, 0.03810630439343415, 0.036392174554504636, 0.05197011987443606, -0.04974203603445091, -0.010636774601100676, -0.003412520148265227, -0.027967329273083156, -0.03085392469225382, -0.0771918259483281, 0.023726197830647403, -0.07113108863944972, 0.07213895104246207, 0.016104973316879954, 0.03035000496239579, -0.07717757421390507, -0.07506274676819637, -0.021763705141177148, 0.014846543070587958, -0.07018148187366814, -0.01041989833647789, 0.012950776445632854, -0.0551043757365897, 0.04544652716659005, 0.01571395208954938, -0.04815325141769941, 0.05683054040803417, 0.02777773713842759, 0.0323913141411017, 0.05594070510283019, -0.0014504290830098245, -0.04129951640652635, -0.04621399049784169, 0.06170739870325084, -0.034643740825433623, 0.006726374547133814, -0.028710975928340123, 0.06317129513600302, 0.05927188704447687, -0.026857397012670363, -0.02153634112229327, 0.0791424434513885, 0.012363679799888505, -0.013830167807256164, -0.0033288644581563488, -0.013614740897564388, 0.04181471233277034, 0.07157041414542524, 0.04566536979541768, 0.030070286741963142, 0.047321694237, -0.026125745430664753, 0.05000869018260789, -0.058548505566737456, -0.06891127272023471, 0.04704368707637271, -0.01795962116681047, 0.010731737178826266, -0.04477892347665402, -0.014064587360153454, 0.05448538600078502, 0.07477151672299663, 0.01715079621300439, -0.06539728844649322, 0.07631801575505276, -0.008552615602729758, -0.005175846851907789, 0.04481827572262538, -0.04067918190067418, 0.04557166946664711, -0.05362047158842551, 0.030925402753400486, -0.07347589841414696, 0.0037679805446534905, -0.045913420670084054, 0.07357265123276273, 0.043489286855260344, 0.06845995594330269, 0.04309771365518443, 0.056099324717793324, 0.0795652022533552, 0.051651522690932046, 0.06274251282108001, -0.008580836327387681, -0.012018151904052123, -0.07463382252503571, 0.0549242633630175, 0.029221895785450733, -4204741798032081e-19, -0.012805888124751703, -0.03453377154310896, -0.02224535425479667, -0.006160183778966836, 0.07626445813547371, -0.024629766850461376, -0.059120791600826623, -0.010634687709010668, 0.07208477941573087, 0.04795976338576848, 0.05527850130849251, -0.07065798100143814, 0.04286684814431819, 0.07897037502293583, -0.07509502132040742, 0.014125372237415577, 0.02869833408645319, -0.07752831455828856, 0.07165641801683739, -0.0574005759607552, -0.030470580147274384, -0.05365474545727191, 0.01939924067013319, -0.07675364643655083, -0.03472164341437585, 0.02884967650174545, 0.06551692302994261, 0.04898693706065606, -0.07981318122001936, 0.01468447347993279, 0.06909821935145843, -0.06828722515140914, 0.025614942131092878, 0.06355986052412178, 0.05049775264545571, -0.040903609569115346, -0.029531094300232673, 0.031122856716205537, 0.05792352733313964, -0.03678867240406468, -0.005209384861983048, 0.031870267322703996, -0.0613953545059585, 0.05063824130062172, -0.06691815460926182, 0.07568504938567591, -0.004258114083971428, -0.017772406821717615, 0.013197200094131674, 0.013003192177513383, -0.004482192204810591, 0.02751876905301024, -0.05717945175262716, -0.060070413915581426, -0.05929881485904924, -0.031327032260480135, -0.03791396141814542, -0.06709330594766466, 0.0194654599634624, 0.03728657809243397, -0.02223529576472172, 0.0553324601585874, 0.025587491284569743, 0.028786638207927717, 0.016236734110993696, 0.038193828842122746, 0.0265298214478625, -0.02199082376953039, -0.00886663459421208, -0.04904039269626826, 0.014219495665451063, -0.07379964985125832, -0.032127113918417924, 0.022019282844250053, -0.038636698749539254, 0.07903984859499291, 0.018040236406038, -0.06861769218807175, 0.06473388999205489, 0.058634484811907875, 0.029606744113284695, -0.02844258255027849, -0.056823977280344426, -0.015710200852281538, 0.058070601319697095, -0.050626236521945464, 0.04786648028690396, -0.01459092845101454, -0.02479278606394727, 0.0013046549645707659, 0.07955443657366058, 0.008314415493234674, 0.0294868359013669, 0.0189177550472395, -0.04274286705991027, -0.039673881847387, -0.009911909050170111, 0.07661019121375742, 0.05435464993180134, -0.06560092305448846, -0.046053557753588686, -0.0696565409653449, 0.060951195487425586, -0.02626403444535664, 0.017110762348964127, -0.06598127882545667, 0.011720529303716568, -0.0469513039604235, 0.007632920775351189, 0.03933354097182174, -0.020082043712488007, -0.003674645123250307, 0.0074134889745709875, 0.07992658177468981, 0.0725953671109165, -0.01040033452472382, -0.021413713009498948, -0.06477957714763159, -4884769434452071e-19, 0.05290312954784824, 0.026332786898789776, -0.05239343881078692, -0.07775017825958516, -0.016723664007007116, -0.06104287661460208, -0.039667855117637485, 0.07899666891725687, 0.022514953713259508, 0.036529466951544055, -0.014510796029557843, 0.006035031997034708, 0.04925429523715927, 0.035060329787232745, -0.024573320371928595, -0.015273642353901638, 0.0803760564021642, 0.037472115517726584, -0.05606105071383804, 0.014726260610397567, -0.07714955758952763, 0.0465768330877774, 0.05293736451985196, 0.002853787796957868, -0.02655446080865721, -0.03736314611463365, 0.08015817140158753, -0.026585162928855703, -0.010085641522934409, -0.07936862832070164, -0.015050561264566298, 0.058701482741414866, 0.052260683355777326, -0.07392816136015609, -0.030729506637412324, -0.05905907128782562, 0.0029789598881419083, 0.06427447350285752, -0.06452954263195669, -0.016731199630810094, 0.0070620162849270975, 0.01593765263346378, 0.002107853801553301, 0.015828595490136734, 0.06490485839578941, 0.07399450008199143, 0.04270968331119581, 0.02033811627701542, 0.05699375543481799, 0.057399040505373936, 0.040550348900017893, -0.009969059617627944, -0.060747640473347526, 0.04066903459826065, -0.008120328153659095, -0.03646861152218733, 0.05781061400475056, 0.07300270716259098, 0.07397338732346795, -0.012746507157082558, -0.026169426796393155, 0.06384527092931766, 0.006607273345173433, -0.053260551740153324, 0.07797824232997295, 0.07439343094043603, 0.03597884048211016, -0.07462297348604392, 0.060915519011695604, -0.04502138343436614, -0.07112442788471911, -0.015806157175276746, -0.004066888468384179, 0.042370714387999206, -0.004577972125345763, 0.03259627000317706, -0.03185576666957834, 0.058298245031704984, 0.03882503855127295, 0.07361552056383577, -0.015270690267228697, 0.06010279143514735, 0.0444265621764579, -0.030167857734641795, -0.026788785487395005, -0.06289557317198476, 0.04122570366104092, -0.028172984334149612, -0.028695278742032884, 0.014748760390468976, 0.0547001728903165, -0.0036196163543776804, -0.050052001257521725, -0.05369331087113308, -0.03622640678745172, -0.009710987154633864, -9660004541990613e-19, -0.016248446349088196, -0.03929364044771212, -0.07006377682920563, 0.01318578122028444, 0.037295741703520194, 0.048373678017843286, -0.030234147285561962, 0.02485773953769518, -0.07600240898050697, 0.05338089508784639, -0.058565550363734814, -0.0410924779033212, -0.013949581448911301, 0.015863507038107495, -0.0751250240894429, -0.06804059041480064, 0.06265561843718298, -0.025903226740123658, 0.050109809041151476, -8015180724741546e-19, -0.034908744809338726, 0.026254523884131815, -0.06138360353250804, -0.03475905649241714, -0.01972773774552519, 0.07736317238370706, 0.00786769776335831, -0.04768867645269189, 0.05834727750628589, 0.0347452857146802, 0.00788701515299995, -0.014285387030223709, 0.0773982581913169, -0.004684845711724408, -0.0261055970701864, -0.018986637724310734, 0.05093920980950456, 0.0081990099733049, 0.023044392176918685, 0.014751531138322118, -0.056368996570676254, -0.004168940067239996, 0.01585400916906543, -0.05898037281486972, -0.0172278670734295, -0.06015670846570715, 0.0400941881067736, 9776727841448832e-20, 0.07138648423016423, 0.04993599109540596, -0.06612398179835116, -0.040921720840709296, 0.02287679895329869, -0.025933305828914704, 0.003083710827146986, 0.028161741324704944, -0.05959868912733356, -0.04756880134879208, -0.07003483054864924, 0.07456700678710185, 0.017802103038535234, -0.05892649261555484, -0.06459400151633167, 0.06989844465340211, -0.07235384692237926, -0.024227018969308872, 0.0060329321250042825, -0.020670730212337146, -0.05390030509292095, 0.024187782749800553, 0.06858148451524494, 0.07738828206134475, -0.06825487317832035, -0.05861020132290932, 0.07931426289809276, -0.05502436562312719, -0.038280229742158396, 0.05781990712671713, -0.01701841820184907, -0.017672675192604754, 0.033614245308353004, -0.056145397988539084, -0.029211755722706595, 0.04956618671496955, 0.0411704806408454, -0.06568875810895206, -0.01660048004599171, -0.010555447949692345, -0.06490093959258246, 0.011689633407045189, 0.04229015579274593, -0.00542454091132444, -0.05124850421939949, -0.04520100616318477, -0.045134924785673956, -0.05471942792656507, 0.028942516989817625, 0.022194248000640755, -0.049252826379749266, 0.008031768161592786, -0.07715615722496612, 0.024834996882725835, -0.032685341424087806, 0.07487409503380717, -0.013406958378298056, 0.07792048757920904, -0.0016059787823538172, -0.047958616428805084, 0.015148041298282355, -0.07780869751263325, -0.03739160855286375, 0.06047012523135136, 0.0686950219057194, -0.021250986045666723, 0.023929273606644128, 0.01135014821288211, -0.07484967503975253, 0.0045559390879272256, 0.0699055447811951, -0.02110748066117489, -0.06482561804437807, 0.007244920564608395, -0.031485195464000734, 0.032346757080513835, 0.06050652482595253, 0.055253032559719646, -0.07969144553374581, -0.05349089732290695, -0.016630181934421916, -0.030776841521428514, -0.00904885786354437, -0.042562387168520927, 0.06904029669099168, -0.05856447054676721, 0.03792035869367382, 0.045510404609222996, 0.03967214911105436, -0.048800723275640716, -0.07861927551092926, 0.061821553226318195, 0.019679542503090546, -0.015961037314935794, -0.025866824510268626, -0.06191636072194579, -0.010358273568383567, -0.044988284642037704, 0.02748979209581492, 0.0752282845978421, -0.07180166901526924, -0.06627358358478044, -0.0017139641782054245, 0.0033369495849671295, -0.07926641376010642, 0.06356009297445622, 0.046664119641149554, 0.07837904047407768, -0.06775131239951908, 0.015514905477768171, 0.04334770666019889, 0.0018604521402853576, 0.057778271191615556, 0.041157713114610084, -0.010157262464448046, 0.06128864278032511, 0.059273229244981525, 0.037680452646518627, -0.006312650068275655, -0.018293599111847504, -0.00756511921973828, -948373099160561e-18, -0.03327356821386984, 0.06776477371237391, 0.05231465744472429, -0.04569096213862405, -0.036327002655857775, -0.06205122304671673, 0.016128227060513242, 0.032243575560093524, 0.0592248613059469, 0.029521054510056436, -0.006355844225637609, -0.035578338003619044, -0.03732549420906436, -0.008018670704374889, -0.05488583398294978, -0.06209831799910265, 0.028176212181316322, 0.07231504183040331, -0.056526224058963626, 0.01703868487641646, 0.05762972249954981, -0.07036782613322762, -0.003495650775592069, -0.01459944502842633, -0.009196885931208536, -0.07112622098674205, 0.01444121768999885, -0.018776332674991427, 0.011555227922736793, 0.0014591375010896803, -0.03467939623640579, 0.0591055829417137, 0.04895645993023522, 0.011213247219171524, -0.026767516501975258, 0.021322803940456544, 18725108028916693e-20, 0.04600267945331395, 0.0664661011998931, -0.0613958642721905, 0.08079208705305863, -0.059840639874652476, 0.057623743919827185, 0.03944425028839254, 0.04815303062107198, 0.07994596689482893, 0.08029407594676177, 0.019715121729761413, -0.01993633898276663, -0.03412770493850418, -0.005112035532004236, 0.001985391177818708, 0.056923974685921745, 0.06582388422327401, 0.055848964807284705, -0.009187261266199648, -0.05521980689056752, 0.049844094672985124, 0.04591730737348581, 0.03731914995223582, 0.05887627120710437, 0.0043296525230490275, 0.024823744919720447, 0.06852409745398982, 0.067452258568805, 0.0339083004432178, -0.05709778291086685, 0.04135776985285673, 0.07392713128584483, -0.025197413666781014, -0.011990833807468427, 0.07611779033340399, -0.07673140765777668, -0.06106654221076804, -0.0065745070503694, 0.051726042623780284, 0.03214364695939812, 0.07203262220070387, -0.025004270005392026, -0.04826445186504607, 0.04920923645507241, 0.06033219152646057, -0.030829748082716886, -0.04857723285687202, 0.02655674127563672, -0.04338945041315726, -0.07234051705539861, -0.05441927418237735, -0.02672748934989135, -0.036637775396005906, -0.08076167359656071, -0.007231375435830415, 10587474987070786e-20, -8863381604157293e-19, 0.03340081160619804, 0.052870734748546255, 0.040487138076408226, -0.05632309778940609, -0.015679605358978468, -0.06325717768293927, -0.07952799352882432, -0.008108396957377048, -0.04957063468076306, -0.06564454523746341, -0.012974526726424414, -0.059710019526092804, -0.006113551870071328, 0.035548023382643235, -0.032090820509827256, 0.06127893791618143, -0.013791936986291478, -0.07483243965125046, 0.05026243595602927, 0.06012850707058814, 0.04159457057265083, 0.001481427268477852, 0.0319595795591783, 0.07831990739825499, 0.03986520606706601, -0.06219066422149774, 0.019561175546156776, 0.03645872928379411, 0.06081966789119419, -0.044652324500850785, 0.07537918491879145, -0.0678315316598417, -0.01937134482013458, 0.013402048805161817, -0.013673005607597736, -0.044090363641147684, 0.041677440115151815, -0.06288529191726148, 0.016253197818521713, 0.042094535866406435, 0.06481014891595602, -0.008928530788099572, 0.04051698040646271, -0.07164327887715585, -0.04502982291016291, 0.049722752564291164, -0.05673374175700833, -0.03841826422809308, -0.04162418224269913, -0.07524517864567565, 4329767653025524e-19, 0.0022361283288739866, 0.06502076653651577, -0.049985823106009616, -0.04212737269811537, -0.03878804579867317, 0.05037061975077076, -0.023609177940664104, 0.04986791909988027, 0.07178370519338492, 0.0778816169823513, -0.0024350145898013424, -0.005292419113673039, 0.05427384822486845, -0.048015340940689114, -0.07972930475035857, 0.019324822638691685, 0.018612645846276445, -0.06676232687145314, -0.006528734874224224, 0.06015267490849435, -0.01145832131823473, -0.026915100940681162, 0.07120420503792448, -0.04277533250689397, -0.018853047805623746, -0.022768674071598608, -0.007502188686586587, 0.06135072981311664, 0.010172437983410713, 0.01644207329724454, 0.0590998670084744, 0.040768270459887415, -0.044589707053906684, -0.04714719571634262, -0.06649158013639678, 0.06449491969799617, -0.07604508616392675, 0.006576506681002432, 0.03658064557687291, 0.07665681176057683, 0.06948453810976646, -0.07284826168311688, 0.07182511362903049, -0.07220876741554279, 0.06763168242039502, -0.01335367301791809, -0.01625492239591609, -0.06733460319062112, -0.01827072598739327, -0.018021340277911243, 0.05173690960451211, -0.06791351888307459, -0.023270424358890228, 0.05798389501385265, 0.04683680978893738, -0.024500720508525857, 0.037352017321353785, 6433568073520478e-19, 0.03444960483002507, 0.03990583273711349, 0.06656588625650324, 0.001104728128042347, -0.008839257039197633, -0.046357962452343825, 0.05632781476374894, 0.04332336302292165, 0.07253646502269098, -0.0632545141651663, -0.05321612286584278, 0.031194203729942124, 0.02897341754790037, -0.043303469557374956, 0.015270782651699922, -0.04476803185948905, -0.050570376770681276, 0.07535676978823108, -0.05023606007434324, -0.034691641582562105, 0.04983188023388679, -0.02433686820905931, 0.05807062343557901, 0.03873776609608427, 0.06007640373467793, 0.05993289899017632, -0.07877424833182312, -0.04167007131933, 0.04871942848254629, -0.027438909259749972, -0.07895898020940867, 0.006201493453862902, 0.04854185005615156, -0.007674269150832592, 0.047052385540083626, 0.05982075896739876, -0.05724353214431225, 0.07835090813665171, -0.022969820026562223, 0.02244038093135977, 7844533731295896e-19, 0.055178341884343396, -0.019126851999919835, 0.006736527246713358, 0.015448558925629874, 0.02373270255956903, -0.030089341053232986, -0.016382072673990014, -0.061881260682838786, 0.016598448957496317, 0.011066575007375332, -0.03830946592758415, 0.060480510729188246, -0.030166686431680637, -0.024892365380800537, 0.024780469360281998, -0.026109994970069324, -0.044227685272729404, 0.044841832562434215, 0.04744844152314753, -0.07583987879091778, 0.060618932112277604, 0.00529802763748097, 0.005275147772778947, 0.031145150622293692, 0.04799992039192609, -0.005834386941673535, 0.038191715921402386, 0.0728998944491616, 0.06846403910718883, 0.07013830917213545, -0.006493648304945477, -0.015526108523870945, 0.032314879598098895, -6653644196798477e-19, -0.016076388418457564, 0.04641419912773176, -0.004355954849749254, 0.07135008634058804, -0.032551958463063295, -0.016095467358063623, 0.07598002622592268, -0.035038729100702715, -0.057417367531409594, 0.011065882187944586, -0.011406023613528708, -0.009945538778233521, 0.07147322473216125, 0.011561242550866114, 0.007670453604407427, -0.00687857231173816, -0.02851658819634687, 0.060518855141142046, -0.005918485710793678, -0.08019914288203248, 0.0660857715584656, -0.04506404616153613, -0.07267564326175487, 0.03125786639376822, 0.01619677739226198, -0.013781956301073055, -0.057952192741300534, -0.02099312284087918, 0.011290706146714688, 0.0682590342875827, -0.023180591226153378, -0.04996862064358546, 0.009389875284561384, -0.01917166448267491, 0.04805054514649047, 0.0479044243904152, 0.032322374582357045, -0.06508226371048088, 0.012788733075991147, 0.023323857496290436, 0.02487670440810701, 0.06465004991759138, 0.0033467148500881004, 0.011091410723081752, 0.0285877808804388, -0.06437023993949126, -0.005157853711168302, -0.04084871606405898, 0.012806019735114119, 0.047312493981436825, -0.07558162228223995, -0.01384667953866392, -0.0348823012971243, 0.035560462397193696, 0.07544840352211155, 0.024651348471811906, 0.05308930615838854, -0.03795494385874184, -0.033764725903295885, 0.004535933323990981, -0.020460908506621054, 0.01473625380378508, 0.0782051821793528, 0.012791616626540714, 0.0620736059399494, 1865535551586911e-19, -0.01963633591512359, -0.04066256470848519, -0.042128988444449865, -0.029341042081446722, -0.07820095345508953, -0.011854458323380723, -0.07501029952965556, -0.020665010175257723, 0.04962100925745086, -0.02129857925752583, -0.03668858828070721, -0.04933145535058792, 0.07686957676080028, -0.05043388293504295, 0.07843714777216808, -0.015581528361672693, -0.07866154121995547, 0.019159845958634607, 0.022407543852719262, -0.04192771488637758, 0.08015000827254104, -0.0799524388479702, -0.0019386456257266505, 0.045709349133065284, -0.057279391361285084, 0.06810874116677042, 0.019834742755778748, 0.06487157977056913, 0.06678723329023949, 0.023798442437971242, -0.0657722588319342, -0.07031690542395921, -0.025498579480924457, -0.020561857334143823, -0.053134839476820926, 0.02351729548530283, 0.014906595899321523, 0.0032666950068366662, -0.0688105100993374, -0.03251222482130548, 0.04304894922356811, -0.020740112888767582, -0.062229362276462495, -0.04472637971607884, 0.005366902192448852, -0.023911170429044195, -0.0706797475052427, 0.06728467929210585, -0.030214001885175753, -0.08015782285435336, 3648033037552153e-19, 0.041926134901099366, -0.07908172691475339, -0.08316697572866567, -0.012772444040908585, 0.015016117779235795, 0.01277008605249588, 0.03734876233365445, 0.0636205766484783, -0.0696771708944335, 0.022593299430605774, 5885431741999894e-19, 0.06887609738928642, -0.07482049479840847, 0.03419070055998213, 0.0026049435895081348, 0.028225816807157886, 0.002724608321684381, -0.029473267885002912, -0.024657291738266668, -0.06104027571258196, 17784532597792653e-20, -0.0036285284817784446, -0.04992115366024451, -0.031907277826298514, -0.05550176765249329, 0.039223688650311304, -0.07632205578746076, 0.006081588612413038, -0.036687879477747924, 0.040749843108415555, 0.050078582084453, 0.06372290683131417, 0.06301549390025078, -0.0796206658827085, -0.01656074167758078, 0.023516344135748348, -0.033809053539902004, -0.03254315291359898, -0.03244868177307279, 0.042715014408974725, -0.07252222748456126, 0.04551213113842063, 0.013306964252828745, -0.047417999551862954, 0.028207425144552663, 0.04338426792290565, 0.07522668808575751, 0.016180225061561807, 0.06449184736845401, 0.015141505567524402, -0.04581152199124539, -0.04350158727914173, -0.0024982776611340795, -0.0727421921999955, -0.05008925316851592, 0.024324380430619654, -0.015067224395782597, 0.04996818022206778, 0.0345217791765621, -6007694545911015e-19, -0.0666478673653406, 0.015965034221444106, 0.0471429168453895, 0.014931497857648536, 0.06229492416309273, -0.017627553087689516, 0.07074082892519327, 0.07052439458406948, -0.05414221168496783, -0.030913605211249574, 0.041601849746170684, 0.02340543883810277, -0.008457004985302372, -0.057636373189153246, -0.03879787126161871, 0.01421200867671748, -0.06314019762711884, 0.008655589631318338, 0.02830356814893846, -0.06271766750911072, -0.02346168867189906, -0.034274494343474446, -0.03494497191216857, -0.07721576365567566, -0.0494800064059607, -0.07341710978181479, 0.07287136381639671, 0.04890250967905721, 0.04246014232567429, 0.014541046225626183, -0.022840536477790576, -0.05184651025160278, -0.028599059844917316, 0.054932171102607785, 0.014566254806197037, 0.06366989806945106, 0.009697875634332418, -0.035616930450267696, -0.08005671966211468, -0.06674926049902642, 0.05016680149929494, -0.009210618088514972, -0.06830575383749247, 0.078823900841371, 0.04825864410434518, -0.06316871196462119, 0.012511613120411436, -0.023992784693012078, -0.03858294613618208, 0.039708448792515075, 0.07009374113386758, 0.0018370960050857004, 0.021949993683940617, -0.07186706459775541, -0.054564914348379026, -0.06439258612697676, 0.06308521400368762, 0.043285610257865356, -0.0648440828541013, 0.027283717804345735, 0.05199287786380305, 0.015517141091040994, 0.060202769842140805, -0.060829181619871324, 0.013414029001175118, -0.05867414401080176, -0.037103166009731244, -0.006785369432889345, 0.07178740211573967, -0.07766168882849205, 0.033341896402571264, -0.05098398563884797, 0.06876034279378995, -0.06383716629147064, 0.05349032110485825, -0.05917049457721087, -0.009535287436862046, 0.07761933883381382, 0.07634168598259773, 0.004819766048142208, 0.005439079783876102, -0.035985041234455346, -0.07439924016934979, -0.009938487082775564, -0.002621819628626904, -0.03651989143795367, -0.041227512273415194, 0.05503814386395677, 0.06244620505490932, 0.05646423673443501, 0.05605265243972328, 0.046824993409497036, -0.051112387173377474, 0.031371873524353014, 0.03626526648211987, -0.04336911703409039, -0.036857672936861326, 0.03010386332399077, 0.06181260687026327, -0.01681171609493709, -0.05013302747464871, 0.059749881533842426, 16753738167246194e-20, -0.05812054764131653, 0.06968862023099688, 0.014103928482226233, 0.04074958887025269, -0.03621978066272946, 0.07558436432689108, 0.05560112766335506, 0.019822901031009005, -0.006398548778051092, -0.0552772320515831, 0.05866802618817375, 0.06085831232700763, -0.012951398258053448, 0.012155482358832202, -0.0029431284991481613, -0.06448611715950973, -0.0072471734062883875, -0.014758499349486113, 0.07609142062795382, -0.07862465715275439, 0.06975295499804263, -0.02990448240395992, -0.06344323754078102, 0.009897595755247034, 0.020418304838271877, -0.07652980907157933, -0.013058765916885364, -0.02784914404771989, 0.05418112029517986, -0.05717693958030657, -0.08018066372899892, 0.06307499258672981, 0.01813120438912798, 0.018962474879020714, -0.046143203852016326, 0.016036974196526742, 0.010646089847049872, 0.0558414758535632, -0.07730309164494213, -0.0046945794973619415, -0.04246246096668194, -0.050949451178589726, -0.03243555600741373, 0.0033832081310853045, -0.04158392137365185, 0.05799124768649388, 0.023439578860765507, 0.07129042509388528, 0.07250148170722356, -0.06993502220293216, 0.02393540185186153, -0.009474658067444517, 0.0360014216723397, -0.054806555001306746, 0.04488849104541273, -0.0715163479670152, -0.039605566387638215, -0.060996215654252804, -0.03460240916476757, -0.0014593232544318061, 0.019512196277796438, -0.07050945046669871, 0.04772009722132049, 0.07496566629860976, 0.03523226103872451, -0.05378751429393998, -0.036756070223340556, -0.057287415842653434, -0.01246972529232616, 0.06951637658420812, -0.04165319954742656, -0.03338832599395891, 0.06362108755593385, -0.037002921850719156, -0.02295993881134885, 774767371059657e-18, -0.044737597815054486, -0.01348036395716918, 0.01397033534130378, 0.052855799108446, 0.059703863392119166, 0.04718801142247293, 0.055047714239715065, 0.008395130234128695, 0.03688107867260142, -0.022088985142086483, 0.06551619140206996, 0.04988948131170387, 0.06849871766652932, 0.06581292497783635, -0.06250816642120942, 0.06471003483103498, -0.051452793526946344, 0.043947494670464333, -0.05245504344156922, 0.07375332871770313, 0.07995745486900883, -0.014719446320167666, 0.006151012681404075, -0.015019646798272827, -0.00806379355396764, -0.08028232990315368, -0.07274196455170802, 0.012762760010004174, -0.012578241086851483, -0.021146350576215056, 0.059250246038562694, -0.04569123428505538, 0.048664239640824586, -0.06644854827107147, 0.009724488460696746, 0.009590740589558909, 0.07315583109596922, 0.008603816590069988, 0.04548028292841681, -0.05139584017633668, -0.05190817998684477, 0.08024987694003424, -0.07646520701616223, 0.06570179730114285, -0.03584132676139254, 0.031048790346214234, -0.03201539465015787, -0.032873898882782866, -0.04479887012233799, 0.06597921024966999, -0.06568001256095357, 0.02763027476967099, -0.06210772323673726, -0.014439400335379361, 0.03888670593874373, 0.042996503078776505, 0.05987487723857223, 0.014273730737679981, 0.080442212712782, -0.058504586011706106, 0.01904454030818304, -0.004863926458701293, 0.020843557242547023, -0.014998906681709478, 0.05674735160088893, -0.0585438074283662, -0.04867797940272075, -0.062368670951938564, 0.05522668088019958, -0.024115860121326806, 0.06688583060381395, -0.0771650200409812, -0.021341860855242856, -0.051638775175573956, 0.05943657708420636, 0.003306677661431128, 0.030164876845378105, -0.01169358846346081, 0.04759680503553046, -0.055815714480629275, -0.025803680364178183, -0.05591704394463302, -0.018304718126201353, 0.008716501927676805, -0.0032390382240041937, -0.020193783746886837, 0.0639180229474758, -0.029455971532404285, -0.07600755950889385, 0.04565171406047334, 0.06118489996996652, -0.021378831885821483, -0.022641257816963585, -0.024110055372344615, -0.07371435775531959, -0.06027858135239014, -0.059397108096488765, 0.01597724354083472, 0.037112366943345784, -0.008952831208176536, 0.010931018808007585, -0.0028116048000919242, -0.02330742952292595, 0.01489469524422098, -0.006733258959624638, 0.007685282140261302, 0.0373162343787393, 0.08074479538508847, 0.05593564585768789, -0.05168462851753819, 0.03439788143994426, 0.07101463876640328, 0.06637554471349037, 0.06904431746450801, 0.05413912999507557, -0.014395702200115323, -0.03619924083378502, -0.023333901873109825, -0.024323190391095824, -0.012149895546642796, -0.01548405718655344, 0.03336162198622989, -0.07646090322164682, -0.04507663551288733, 0.03397577584749571, 0.04273247052963937, 0.03255278550922762, -0.03507321207631205, 0.07876236457071785, -0.027196161560349538, -0.00679378203646537, -0.02844028282157399, -0.07709510703375799, 0.07915686770565246, 0.07038925069941043, -0.07392339116083488, 0.06519178179309247, -0.024064421853257696, -0.02168739248599404, 0.014665408966387232, 0.07603055123677496, 0.033846887153637706, -0.05204640320193908, -0.04657089234044781, -0.007049281614876849, -0.078512967188179, -0.011400185495139478, 0.03283076497222175, -0.0794522623185249, 0.0011288660903130173, -0.058892980681509076, 0.04912102024018158, 0.03732088778836683, 0.049678451311560665, 0.05526499916549363, -0.030900493995046786, -0.05174600655413455, -0.07058494093454594, -0.011167832729431984, -0.01945989707526872, -0.07094422881152335, -0.04167225044024422, 0.02862762672616674, -0.03361417898381054, -0.05511278257288502, 0.03783075918784475, 0.0017126867994967506, 0.027445224356518496, -0.030931104573169797, 0.03826118739913412, 0.01077123109394656, 0.03156622172753829, 0.022024889098944962, 0.05447789081174118, -0.013160704643171128, 0.00796581094496291, 0.058938641976437334, 0.0010622502637818157, -0.025264457680453333, -0.047756749821917036, -0.03865325030512699, 0.005231556263571841, 0.004480926898662896, 0.017087292709565303, -0.054263318013947875, 0.05565396135603975, -0.039018568956299494, -0.043672926298638934, -0.00648647129948603, -0.05513480779881277, -0.05714489519414274, -0.0233057568768411, 0.07187825400235846, -0.007018257009213638, 0.0683251171589329, -0.009112265031463953, -0.016500881208392507, 0.0377465735174678, -0.0054022390517297235, -0.03008430012914612, -0.03690985307602722, 0.05658462656119926, 0.012302260163598462, -0.04379982870729842, 0.05626491690375316, -0.04176577887052505, 0.027877010810264995, -0.02122796340950795, 0.047847352322014466, 0.04455404635280748, -0.03706092856892404, 0.0389088094743842, 0.03375002745880236, 0.027307182272309428, -0.06943166680439557, -0.01884166932216582, 0.04601166771528797, 0.017562815496648846, -0.008679146564145158, 0.03799101511177391, -0.03463795734642563, -0.005126493817517399, -0.02054922038834383, -0.007434811912083367, 0.008405794955935856, 0.05475483430861545, -0.031687360507787365, -0.02754024192370484, 0.037632271189069415, -0.0069542251091742014, -0.07007206052679259, 0.04768304923910321, -0.047813125977664975, 0.045197733983045545, -0.06066718691304372, -0.04546539479817909, 0.07980475880724432, -0.023927009132997626, -0.007697964140834685, 0.06873084260412828, -0.01429171627001807, 0.06591578561487403, -0.05359170771719218, 0.05395205879464042, 0.07335805400240145, 0.011193927574673282, 0.08032751727257462, 0.05506447830909729, 0.060284356598546196, 0.028698782055222204, -0.022868918744376406, -0.023170489315629074, -0.06847053546249941, 0.04154245865155445, -0.0654996736374452, 0.01399991664241731, 0.034843586330830546, 0.06271509466563552, -0.02534100255007284, -0.04282498860255665, 0.04793027344005607, -0.061000688566149666, 0.04290333479149829, 0.07555700744394736, 0.07583956131919396, 0.042218295701055696, 0.05487716973994088, -0.04452018008463859, -0.020509259337808766, 0.036950957682295796, -0.057763371735202976, 2430669051518634e-19, 0.06461730201963216, -0.04655226641601862, -0.05601937059050984, 0.046021735549774206, -0.06356072531996224, 0.0789786646105369, 0.007911075991190928, 0.07562414407365957, 0.055153901174848564, -0.038583836161073144, 0.011876031228258888, 0.0405375692684479, -0.006721066947466115, -0.07336978027975855, -6337282212693232e-19, 0.04762333951186008, -0.05215413558603363, -0.0599252197851197, -0.06305059792875876, 0.0742528110836338, -0.02725131092052245, 0.022013860981338198, 0.043700964789036074, -0.015628318762264958, 0.08041034876654794, -0.06506316374303558, -0.014113280332015555, -0.05881484122564157, -0.016557889768201207, 0.06976626814998448, 0.015373492264093161, -0.019168814405175122, 0.022720808375983025, -0.010495988949183825, 0.011412375064748506, -0.014177515962610542, 0.007724555742728026, 0.04988073019831428, -0.0704863878198354, -4989357071443668e-19, 0.07921654315196795, -0.02658649449646407, 0.07955353455987328, -0.06466066545222808, -0.02122086063841434, 0.057632631109665246, 0.010409506806629372, -0.022780794245608804, 0.060278373506153136, -0.020623294045614252, -0.026218852009051212, 0.03708045874245666, -0.04151038511107304, 0.05588584713173822, 0.038040906114417676, 0.06253922222598102, -0.036956254559618436, 0.011185841941408377, -0.027134964259157145, 0.07932156919950807, -0.03668271950009362, 0.06035101906005512, 0.057687164205727136, -0.03035916301651085, -0.01829189121624415, 0.0603532828937114, 0.0702776224871835, 0.003386689352230522, -0.07642765974617356, -0.07940873793863391, -0.016376776267493568, -0.056528604033922125, 0.05592636927403505, -0.07520572866583898, 0.0383854474117078, 0.05739628530737181, 0.005881802901694952, 0.020244202477940378, -0.022604461353130295, -0.07015274070326454, 0.05418077467240651, 0.05584516009203757, 0.01060531915686224, 0.04146254201991449, -0.04021063594690993, -0.020318562979764965, -0.05283201545290687, -0.06433434976474571, -0.03418767597797155, 0.05868144373381515, 0.052194114645960105, -0.05054739171418973, -0.05160763087952405, 0.038739481495764685, 0.01886297184854423, -0.007499588299002273, 0.05771358772207652, 0.062306969080288634, -0.07545758311894206, -0.05873190282189931, 0.03528650899597876, -0.0071339181009169765, 0.011242019944491685, -0.01639267678116537, 0.056620026336312024, -0.055687119061335756, -0.014764078259611787, 0.06896414152209984, 0.054994577497759704, 0.013487306488709912, 0.07310279564983835, 0.0027840472072676037, 0.0450638626579571, 0.044561513936963705, 0.055969851269790115, -0.04788833077718154, -0.0043287533438127485, -0.06567316172912628, 0.026279264208569478, -0.04748197203353625, -0.05962536015827878, -0.05310094160400711, -0.07340249816118442, 0.041245070480515775, -0.048158501437149184, 0.018168551375769868, -0.01912579358331924, -0.05358310082938791, -0.026082167204991465, 0.008013213832886753, 0.07409942997603043, -0.07056905334908012, -0.05447883600208602, 0.03706475127864012, -0.02936802360842094, -0.004850583455290542, -0.04144355125696951, -0.011606260291582808, 0.03402275786023347, 0.04183719635837466, 0.05095561989605102, 0.020046289998347313, -0.07742484647995909, -0.029112459205941594, 0.07404574816194871, 0.022520523802607353, -0.03556900059085924, 0.060031821284014984, 0.043227030063590514, -0.04013888176514966, -0.00849654123389661, 0.06290683977031206, 0.03877397796279036, 0.002119515032441404, 0.04340489145730241, -0.027927057135280365, 0.013362689433811735, 0.005704330939556384, 0.06976351468616002, -0.04141500383781754, 8924249568544775e-21, 0.002666119163314672, 0.014931521296082412, 0.06162357091652837, -0.007334629275146091, -0.07121204988750977, -0.06134750590035336, -0.06903051415534721, -0.0806919269220417, -0.03929703123557762, -0.040772506208049564, 0.028280219251479683, -0.06205377479242082, 0.03549375107933176, -0.008176223874293261, 0.04917281796193638, -0.021945891346601933, -0.05414020708585034, -0.04344628230076575, 0.0287770236347859, 0.03911971723551812, -0.06441920380981567, -0.0179202876176317, -0.04772617814810603, 0.02297995387982704, -0.00826378222642003, -0.022112838966651564, 0.013262653695194129, 0.06250647462941039, -0.04667044127315898, -0.07203473734332931, 0.026639055314543667, -0.0035225134726268145, -0.012486890048377759, -0.06920106195030808, 0.07860500075652622, 0.07543212787356172, -0.06352677305215622, -0.0373092017911851, -0.003441844010944945, -0.0176509340113184, -0.04965223517580131, 0.0770186684714291, -0.06277816478320279, -0.005159131940671152, 0.025655847676918687, -0.004600832576162889, -0.03694084043613556, 0.0013628106190405281, 0.05380217329910203, -0.05021417509942212, 0.07415783221959761, -0.030396402311565925, -0.06329323516161028, -0.07426722029125873, 0.06427608663676597, 0.07111909227730596, 0.010812082109952062, -0.006525680064767901, 0.021362480234055556, 0.04808502197010759, 0.03916058098579359, 0.005349120563630288, 0.06022233014064955, -0.00802024568267076, 0.03225084016442415, -0.008341981681242516, -0.06933721268685425, 0.0709864351877882, -0.040804368807325284, -0.006343355172224056, -0.04058416898959977, -0.0660856247748253, -2318802986026954e-19, -0.012977034158241568, -0.04676274288766599, 0.02462910747229778, 0.060211671579112044, 0.060122505091677374, 0.05016609295482352, -0.02887579624070741, -0.048647673383142, -0.04638149167580881, 0.0780600984725992, 0.07651551722467952, 0.019429063154701037, 0.0606290155667275, 0.07234397928957341, 0.056847897558497396, 0.06852462410305786, -0.06032168051524672, 0.049179682070000875, -0.009648444737384841, -0.07263100445959077, -0.022467641494755417, 0.022868473653542987, 0.07182801989231503, -0.07099757682957014, 9381224269157701e-19, -0.02295647021980351, -0.07127240521140756, 0.07096750290723494, -0.02948691125584588, -0.022778701080801152, 0.026790842930175897, -0.01961328618548484, 0.0360874292799368, -0.040262943141859055, 0.06997247460447849, 0.045095081131169945, -0.05526833550982662, 0.07415475800756549, 0.028638329888159807, 0.060082501989941084, -0.013310471746625509, 0.02646734294604308, -0.05590572383839959, -0.05705738796386222, 0.0026251032136556814, -0.012268466290126989, -0.04967236140372056, 0.04495113528165227, 0.07321061969222999, -0.03221723167732994, 0.009960606833840271, -0.012656201987405453, -0.016649058655236085, 0.019450410323446327, -0.07877409207496705, 0.07104217492358907, -0.019119653803314145, 0.03697603895208465, 0.004162947102418314, 0.0642331795453684, -0.01192433074709577, -0.025726713069229985, -0.054394615660201415, 0.018770582407985743, -0.06520439509167404, 0.010714534693351027, -0.001801606325997757, -0.003252933541171379, -0.07204525639831055, -0.007895313379189538, -0.011041267020312046, -0.04417246832585991, -0.07101284005505423, -0.04701778606964573, -0.048516232489801046, 0.029285232493305766, 0.011739427575054164, 0.04894570041458188, 0.008033678079595883, 0.0800435891545147, -0.07032164059869042, 0.0250211381900912, 0.06573227770145111, -0.008023475261575722, 0.021086946612470098, -0.004860462304555831, -0.07421037753210286, 0.017055270822083843, -0.03982241742500461, -0.056293318103100634, -0.02891418547381953, -0.04896354681670528, 0.06993272536487453, -0.02849788302998005, 0.012081734967642631, -0.05203290502365707, 0.05313509976460985, -0.0647949989567183, -0.03643755468480739, 0.007624097305419753, 0.07127797067664961, -0.05043274503242389, -0.043484675688046745, -0.04104071470035937, -0.05047739839271729, 0.0523991130394098, -0.010345545580341193, -0.06926542166371363, -0.07200044586394733, -0.06943709226505355, -0.08237539066716495, 0.04866427470827011, 0.034381186843181845, 0.027660932259038994, -0.02019913209756875, -0.07783168445563592, 0.008032287249329603, -0.011528829794191361, 0.0169503714332056, 0.006959362160119876, -0.007716427338089107, -0.0678447708955816, -0.05853787054800601, -0.03721451825974556, -0.045544531961160026, -0.03833158387680147, 0.04423912040895646, 0.0404422915520065, 0.053395235725270336, -0.05815066362476663, 0.007782369146713691, -0.06554674254012126, 0.07919909393143794, 0.07811509192907003, 0.019155780778375424, -0.015252733760329613, 0.0069877570461205725, -0.02896232659260373, 4436483387697634e-19, 0.027009876829493636, 0.05377838974100424, 0.0013606263699990858, 0.056202486059930085, 0.047600643990288447, 6121741410862212e-19, -0.06322772881375419, -0.0358665918813618, 0.07208240169446264, 0.022521504615550428, 0.02774797947531515, 0.07991965150878172, -0.020747818616023702, -0.0379032663909188, -0.06064483021457779, 0.05609347230859442, 0.008335500763764962, -0.019596252391652445, -0.006760265711115408, 0.07006689960678833, -0.015300435641553367, 0.028952275376213425, 0.048613876131076886, -0.011894049100340295, -0.05431917165492684, -0.0627634499006952, 0.07925248285712312, 0.05978351619645411, -0.024369404032089575, 0.03434721898555466, -0.012508652267853667, 0.040263023626712205, 0.06360122804990159, 0.0713784000557122, 0.06453792519958035, -0.007753504587958422, 942835204551942e-18, 7215790999432621e-19, -0.05183265583829794, 0.024666380227922655, 0.07870942040162901, 0.06694341452796315, -0.0610589346814284, 0.04054058105279643, 0.05309103875834519, 0.04432560210734414, 0.04417353108237404, 0.004477142758026597, 0.06747299842072507, -0.06855767005153256, -0.01116401464403251, 0.0472636638479534, 0.023053910597872023, -0.011112042437440893, -0.03760188268922017, 0.009325939039888568, -0.06475558785449144, -0.06691265412511965, 0.06832909500876769, 0.06149504657078491, 0.0178942706912699, -0.054854986694454905, 0.0016088670205902475, -0.045106269403654344, -0.06287538690149722, -0.07180179481174646, 0.06654267401949061, -0.05471403165656307, -0.025403689141536446, 0.04274367686058072, -0.04545185821435595, -0.04059479965285217, -0.031106588804690402, 0.02927131978346307, 0.05941685604896552, 0.01895701400738762, -0.025060300848370194, -0.00696878176212214, 0.030667740466732464, 0.05961162955125034, -0.024906747843233497, -0.04477196817583422, -0.04121427189932165, -0.0031876994881797744, 0.0035100048898188655, -0.03386489438107648, 0.0679468860498678, 0.03573841123476754, -0.029757848220200233, -0.013301215364736205, 0.06420481269395313, 0.05194709221396955, 0.008341294218802012, 0.0502165947921299, -0.04199829353227815, 0.05160781538381002, -0.02656007399134778, -0.07504481369430778, 0.039433866780574416, -0.067809990331789, 0.016707335413904584, 0.019501475099281188, 0.0435026535548044, -0.048661538204440725, 0.007342332837477719, 0.06966560426198792, 0.03720905149735299, -0.027024093942115662, -0.01539668299686534, 0.03508303483859702, 0.06778156588069406, -0.024539572591593298, 0.011716387653365268, 0.005785359401875834, -0.07737821636881435, -0.02824135712508079, -0.07569932889160468, -0.07954329627007495, -0.07379905542337475, 0.014480310723935661, -0.03800471815938989, -0.014813871561263414, 0.07438301077419762, 0.06385459458851676, -0.022696354299934503, 0.0010968969360766836, -0.029263922716382944, 0.05923788909677623, -0.06334758333238809, -0.06191456951277993, 0.04027784020073212, 0.043690522133507353, -0.006617589186106084, -0.04495836419930891, -0.022012197082047612, -0.004314567282851247, 0.05158676598057964, 0.0780619402515257, 0.06347640093069608, -0.07865586138051364, -0.0026672024032392684, -0.018261118528635743, -0.07493416256053027, 0.041582456687096626, -0.025829309939757027, -0.036262077718144575, -0.07480694793709525, -0.0018409428357388958, -0.05041410418774246, 0.06871116153333576, -0.008019332087703808, 0.0600627570348897, -0.05101878073040987, -0.027516603819098356, 0.05192420964863482, -0.06745996169304912, 0.004359046339924693, 0.03129733884407447, 0.0613171115485638, -0.07338923293321645, 0.017096149616731088, 0.049146639312391445, -0.009310467627197647, -0.026764400974318554, 0.038569959897292144, -0.00319842006654085, -0.024631301703567594, 0.06596860814395882, 0.014010751401422071, 0.052176250512756, -0.0017434715273518138, 0.03357819692523883, -0.027508750054142314, -0.048053215726536376, 0.025791248930533205, 0.018915891586101928, 0.03306353675809226, -0.019911752490159113, -0.03565032047310084, 0.07229611468421265, 0.07673007460678774, -0.004201816082786763, -0.022083319628192873, -0.07124782278819575, 0.04937573507325165, -0.02544043334380637, 0.04022003181557141, -0.0526466288024701, 0.014816015066452451, 0.078087214676399, -0.05098051290479782, 0.0637209797803276, -0.008854431740484435, -0.06509186061885104, 0.02427779163434699, 0.06615477596400923, 0.0737136520251888, -0.06511006736882884, -0.06813944690087984, 0.05232656789203573, 0.02409560746807098, -0.06394044906468212, -0.05463491964143331, -0.0691223760101567, 0.02109669072716264, -0.05912135980018189, 0.07090528683670372, -0.05246762414352243, 0.04961132326396954, 0.07303895751174772, -0.07377172064383374, -0.07607436582963449, 0.013151075961009537, -0.0501223059530616, 0.011618005730893466, 0.02927504520420604, 0.017550355436979814, -0.05073582798885347, 0.054658441390384706, -0.02006249984159988, 0.05176889584215826, -0.0212830373791212, 0.012432317960883925, -0.05091777480028783, 0.07787160425999691, -0.04136603849631437, 0.0316624783654977, 0.027562871752162262, -0.03288156227631629, -0.043931913903299355, 0.010143368530194043, -0.03333131732651473, 0.00840281222502511, 0.02117809093322369, -0.07107340963007683, -0.03450672142514571, -0.07384050786480853, 0.04887453734156509, 0.03432710898684329, 0.059279218885427545, 0.016928622035253586, 0.027736184186290095, -0.045008609681244045, -0.021306397805219836, 0.043420490390800585, 0.0522189695321955, -0.062287003560804646, 0.04668315362806121, 0.046067917434922896, -0.036001233821864514, -0.03807098926902897, 0.006770192230780023, 0.008889572714688359, -0.032500360437172554, 0.051463046187317826, -0.007763756574541583, -0.002954319184721291, 5153642797073523e-19, 0.07172854138657493, 0.031272154576925844, -0.03596972566604067, -0.01050891530474851, 0.059808638939956145, -0.04368736638773228, -0.05226756186481594, 0.013201642266279538, 0.022417077801976146, -0.04045891420633839, 0.04635530760517021, 0.07363899269472153, -0.03722856885661337, -0.028841594281440144, -0.02799852111664209, 0.01904656008431836, -0.07771322136157578, 0.07641297253521984, 0.03177066713178758, 19766418077053852e-20, 0.07988606693000602, 0.02921702920172796, 0.03106658150990108, -0.04559629342935093, -0.059166050468140725, 0.0786771040128292, 0.022534416004217257, -0.0802488488522084, 0.07350790112532025, -0.07726299934439242, -0.006053131748255022, 0.051409608003055954, 0.03277005147135726, 0.023717227603196375, 0.036699721630982125, 0.02675073398307556, 0.0010507729946316081, -0.06147554016115949, 0.067938581394118, -0.0274663920211399, -0.06006413538560073], "b1": [13531871825170736e-21, -897933368791864e-19, 5578439209248692e-19, 23421713627622796e-21, 9206859984067549e-20, 4935792788480612e-20, -732128425760593e-19, -4869751311454328e-19, 10961271134737566e-20, -5461870926782263e-19, -4644507457136412e-20, 5998796227707183e-19, 2141528654396794e-20, 3170990819962133e-19, -46109722965960964e-21, -56429465890699e-18, 37765105157953167e-20, 3766270768043095e-20, 54848604539731975e-21, 15822544359915036e-21, -5653408580760719e-19, 17374930041244725e-22, 6627336634109293e-19, -4094669003375369e-20], "w2": [-0.14251799690402897, 0.11252049953792774, -0.10506544157949382, -0.09043040445091823, 0.043829775427639515, 0.102137037918583, 0.1603035972860518, 0.12613038977821048, -0.026897943315328417, -0.17052932948154478, 0.04162295913446621, 0.18076954498070888, 0.01545064643400841, 0.1189840366491489, 0.08906282582359432, -0.1285382013627399, -0.2097852025750679, -0.020687034464593454, 0.02242139695072049, 0.10298881740263206, 0.07706762312161905, 0.03300186759213225, -0.1741518407195614, 0.0782742235412438], "b2": 1241066809433882e-19 }, "developmentOnly": true, "approved": false };

// engine/fcm12-qualified/pair-credit-model.mjs
var featureSchema = "public-fcm-first-work-action-v1";
var targetProtocol = "actual-native-work-action-win-credit-difference-v1";
function assertPairModel(m) {
  if (m?.kind !== "fcm-native-first-work-action-pair-credit-v1" || m.featureSchema !== featureSchema || m.targetProtocol !== targetProtocol || !validValueNetwork2(m.network, 282)) throw Error("Wrong source-bound action-pair model/schema");
}
function forward3(n, x) {
  if (!Array.isArray(x) || x.length !== 282 || !x.every(Number.isFinite)) throw Error("282 finite public action features required");
  const hidden = [], pre = n.b2;
  let score4 = pre;
  for (let j = 0; j < n.hidden; j++) {
    let z = n.b1[j];
    for (let i = 0; i < n.input; i++) z += n.w1[j * n.input + i] * x[i];
    hidden[j] = Math.tanh(z);
    score4 += n.w2[j] * hidden[j];
  }
  return { hidden, value: Math.tanh(score4) };
}
function predictPairDelta(m, a, b) {
  assertPairModel(m);
  return forward3(m.network, a).value - forward3(m.network, b).value;
}

// engine/fcm12-qualified/work-action-features.mjs
var kinds = Object.keys(CARDS2);
function encodeWorkAction(observation, id, action) {
  if (observation.phase !== "work" || ![0, 1].includes(observation.workStep) || !["next", "recruit", "train"].includes(action?.type)) throw Error("Public first recruitment/training action only");
  const keys = Object.keys(action).sort(), allowed = action.type === "next" ? ["type"] : action.type === "recruit" ? ["kind", "recruiter", "type"] : ["employee", "path", "trainers", "type"];
  if (keys.some((k2) => !allowed.includes(k2))) throw Error("Unknown action fields are not model inputs");
  const p = observation.players.find((p2) => p2.id === id);
  if (!p) throw Error("Known acting player required");
  const employee = action.type === "train" ? p.employees.find((e) => e.id === action.employee) : null, teachers = action.type === "train" ? action.trainers.map((id2) => p.employees.find((e) => e.id === id2)) : [];
  if (action.type === "recruit" && !CARDS2[action.kind] || action.type === "train" && (!employee || !Array.isArray(action.path) || !action.path.length || action.path.some((k2) => !CARDS2[k2]) || teachers.some((t3) => !t3) || teachers.length !== action.path.length)) throw Error("Actor-own canonical action metadata required");
  const from = employee?.kind ?? null, to = action.type === "recruit" ? action.kind : action.type === "train" ? action.path.at(-1) : null;
  return [...encodeFCM2(observation, id), ...["next", "recruit", "train"].map((t3) => Number(t3 === action.type)), ...kinds.map((k2) => Number(k2 === from)), ...kinds.map((k2) => Number(k2 === to)), (action.path?.length ?? 0) / 8, ...kinds.map((k2) => teachers.filter((t3) => t3.kind === k2).length / 8)];
}

// engine/fcm12-qualified/public-work-alternatives.mjs
var policy = { economy: true, jointTraining: true, conversion: true, conversionBudget: 2, priorWeight: 0.4, thinkMs: 500, latencyBounded: true };
function selectPublicAlternative(view5, id, chosen) {
  const actions = rankedActions2(normalizeObservation2(view5), id, { ...policy, wide: false, limit: 64, valueModel: null }).map((r) => r.a).filter((a) => JSON.stringify(a) !== JSON.stringify(chosen));
  if (view5.workStep === 0) return actions.find((a) => a.type === "recruit" && a.kind === "trainer") ?? actions[0] ?? null;
  if (view5.workStep === 1) return actions.find((a) => a.type === "train" || chosen.type === "train") ?? null;
  return null;
}

// engine/fcm12-qualified/public-pair-score.mjs
function scorePublicFirstWorkPair({ observation, id, baselineAction, model }) {
  assertPairModel(model);
  if (observation.phase !== "work" || ![0, 1].includes(observation.workStep) || observation.round < 2) return { eligible: false, baselineAction };
  const alternative = selectPublicAlternative(observation, id, baselineAction);
  if (!alternative) return { eligible: false, baselineAction };
  const xA = encodeWorkAction(observation, id, baselineAction), xB = encodeWorkAction(observation, id, alternative);
  return {
    eligible: true,
    baselineAction,
    alternative,
    baselineMinusAlternativeCreditPrediction: predictPairDelta(model, xA, xB),
    featureDimension: 282,
    nativeWholeTurnPlannerIntegrated: false,
    professionalQualified: false
  };
}

// engine/fcm12-qualified/whole-work-turn.mjs
function computePairWorkTurn(task, options = {}, model = null, influence = 0) {
  if (!task.wholeTurn || task.speculative || task.observation.phase !== "work") throw Error("Complete actual own native work turn required");
  if (!Number.isFinite(influence) || influence < 0 || influence > 1) throw Error("Registered bounded influence required");
  if (model === null || influence === 0) return computeAITask2(task, options);
  assertPairModel(model);
  const old = task.record, key3 = decisionKey2(task.observation), matches = old?.key === key3;
  const hook = matches && old.pairHook ? structuredClone(old.pairHook) : { attemptedSteps: [], changed: false, changes: [], clockStartedAt: Date.now(), skippedForBudget: 0 };
  const decide = (child, childOptions) => {
    const result2 = computeAITask2(hook.changed ? { ...child, record: null, memory: null, legacySearch: null } : child, childOptions);
    if (!result2.done || !result2.action || !model || influence === 0) return result2;
    const step = child.observation.workStep;
    if (![0, 1].includes(step) || child.observation.round < 2 || hook.attemptedSteps.includes(step)) return result2;
    hook.attemptedSteps.push(step);
    if (childOptions.forceBasic || childOptions.remainingTurnMs <= 0 || Date.now() - hook.clockStartedAt >= 6e3) {
      hook.skippedForBudget++;
      return result2;
    }
    const score4 = scorePublicFirstWorkPair({ observation: child.observation, id: child.id, baselineAction: result2.action, model });
    if (!score4.eligible || score4.baselineMinusAlternativeCreditPrediction * influence >= 0) return result2;
    hook.changed = true;
    hook.changes.push({ step, baselineAction: result2.action, action: score4.alternative });
    return { ...result2, action: score4.alternative, memory: null, reason: "native-pair-public-first-stage-action" };
  };
  const result = computeWorkPlan2(task, { ...options, searchOptions: { ...options.searchOptions, latencyBounded: true } }, decide);
  if (hook.changed) {
    result.memory = null;
    if (result.workPlan) result.workPlan.memory = null;
  }
  return { ...result, pairHook: hook, nativeWholeTurnPlannerIntegrated: true, professionalQualified: false };
}

// engine/fcm12-qualified/runtime-entry.mjs
assertPairModel(qualified_model_default);
for (const key3 of ["w1", "b1", "w2"]) Object.freeze(qualified_model_default.network[key3]);
Object.freeze(qualified_model_default.network);
Object.freeze(qualified_model_default);
var qualification = Object.freeze({ generation: 12, offlineQualified: true, deploymentTimingQualified: false, releaseAllowed: false, wholeWorkTurnLimitMs: 8e3, influence: 1 });
function computeQualifiedOfflineWorkTurn(task, options = {}) {
  return computePairWorkTurn(task, options, qualified_model_default, 1);
}

// server/fcm-neural12-trial.mjs
var trialRevision = "fcm-neural12-trial";
function roomPlannerRevision(room, id) {
  return room?.fcmAITrial === 12 && room.game?.players.find((p) => p.id === id)?.ai === "professional" && room.seats?.find((p) => p.id === id)?.aiVersion === trialRevision ? trialRevision : "legacy";
}
function computeRoomAITask(task, options = {}) {
  if (task.plannerRevision !== trialRevision) return computeAITask(task, options);
  if (task.level !== "professional" || task.speculative) throw Error("Invalid neural12 trial task");
  const view5 = task.observation;
  const reserveVisible = view5.breaks > 0 || view5.players.find((p) => p.id === task.id)?.milestones?.cash20 !== void 0;
  if (["token", "tokenHash", "receipts", "aiJobs", "futureDeck", "futureState"].some((k2) => Object.hasOwn(view5, k2)) || !reserveVisible && view5.players.some((p) => p.id !== task.id && p.reserve !== void 0 && p.reserve !== null)) throw Error("Filtered actor information required");
  const settings = { ...options, maxMs: options.maxMs ?? 180, searchOptions: { ...policy, valueModel: null } };
  let result;
  if (task.observation.phase === "work") {
    if (!task.wholeTurn) throw Error("Complete own neural12 work turn required");
    result = computeQualifiedOfflineWorkTurn(task, settings);
  } else result = computeAITask2(task, settings);
  return { ...result, plannerRevision: trialRevision, progress: { ...result.progress, plannerGeneration: 12, trial: true } };
}

// server/ai-coordinator.mjs
function aiTaskViews(room) {
  return planningTargets(room.game).map(({ id, speculative }) => {
    const record2 = room.aiJobs?.[id], fresh = record2?.sourceVersion === room.version;
    return { playerId: id, speculative, ready: false, ...fresh && !record2?.speculative ? record2?.progress ?? {} : { percent: 0 } };
  });
}
async function beginAITask(store, code, id) {
  const room = await store.read(code), target = planningTargets(room?.game).find((t3) => !id || t3.id === id);
  if (!target) return null;
  id = target.id;
  const record2 = room.aiJobs?.[id]?.speculative ? null : room.aiJobs?.[id];
  const token = crypto.randomUUID();
  if (!await store.claimAI(code, id, room.version, token, Date.now() + 3e4)) return null;
  const player8 = room.game.players.find((p) => p.id === id), plannerRevision = roomPlannerRevision(room, id);
  const compatibleRecord = plannerRevision === "fcm-neural12-trial" && record2?.plannerRevision !== plannerRevision ? null : record2;
  const observation = decisionObservation(room.game, id), legacy = room.aiSearch;
  const legacySearch = legacy?.id === id && legacy.level === player8.ai && legacy.schema === SEARCH_SCHEMA && legacy.key === observationKey(viewFor(room.game, id), id) ? { ...legacy, key: observationKey(observation, id) } : null;
  return {
    code,
    id,
    token,
    level: player8.ai,
    wholeTurn: room.game.phase === "work",
    speculative: target.speculative,
    version: room.version,
    observation,
    record: compatibleRecord,
    plannerRevision,
    memory: plannerRevision === "fcm-neural12-trial" ? compatibleRecord?.memory ?? null : room.aiMemory?.id === id ? room.aiMemory : null,
    legacySearch: plannerRevision === "fcm-neural12-trial" ? null : legacySearch
  };
}
async function finishAITask(store, task, record2) {
  const { code, id, token } = task;
  for (let tries = 0; tries < 4; tries++) {
    const room = await store.read(code);
    if (room?.aiJobs?.[id]?.lease !== token) return { committed: false };
    if (roomPlannerRevision(room, id) !== (record2.plannerRevision ?? "legacy")) {
      await store.writeAI(code, id, token, { sourceVersion: -1, done: false });
      return { committed: false };
    }
    if (task.speculative || record2.speculative || !planningTargets(room.game).some((t3) => t3.id === id)) {
      await store.writeAI(code, id, token, { sourceVersion: -1, done: false });
      return { committed: false };
    }
    const current = actorIds(room.game).includes(id), same3 = record2.key === decisionKey(decisionObservation(room.game, id));
    if (current && same3 && record2.action?.type === "next" && kitchenActions(room.game, id)) {
      await store.writeAI(code, id, token, { sourceVersion: -1, done: false, memory: record2.memory });
      return { committed: false };
    }
    if ((record2.actions || record2.action) && current && same3) {
      let game = room.game;
      const replayPending = [];
      if (record2.actions) {
        try {
          if (!record2.done || !record2.actions.length || game.phase !== "work") throw new Error("Incomplete work plan");
          for (const action of record2.actions) {
            if (game.phase !== "work" || game.order[game.workPlayer] !== id || game.round !== room.game.round) throw new Error("Plan crossed player boundary");
            if (action.type === "next" && kitchenActions(game, id)) throw new Error("Plan skipped kitchen production");
            const before = game;
            game = applyAction(game, id, action);
            replayPending.push(replayFrame(room, before, game, id, action));
          }
          if (game.phase === "work" && game.order[game.workPlayer] === id) throw new Error("Incomplete work plan");
        } catch {
          await store.writeAI(code, id, token, { sourceVersion: -1, done: false });
          return { committed: false };
        }
      } else {
        const before = game;
        game = applyAction(game, id, record2.action);
        replayPending.push(replayFrame(room, before, game, id, record2.action));
      }
      const next2 = { ...room, game, replayPending, version: room.version + 1, aiSearch: null, aiThinking: null };
      next2.aiPending = actorIds(next2.game).some((id2) => next2.game.players.find((p) => p.id === id2)?.ai);
      next2.lastAIStats = { ...record2.progress, reason: record2.reason ?? "direct" };
      if (await store.commitAI(next2, room.version, id, token, record2)) return { committed: true };
    } else {
      await store.writeAI(code, id, token, record2);
      return { committed: false };
    }
  }
  await store.writeAI(code, id, token, record2);
  return { committed: false };
}
async function runAITick(store, code, id, options) {
  const task = await beginAITask(store, code, id);
  if (!task) return;
  try {
    return await finishAITask(store, task, computeRoomAITask(task, options));
  } catch (error) {
    await store.writeAI(code, task.id, task.token, { sourceVersion: -1, error: true });
    throw error;
  }
}

// shared/fcm-trial-choice.mjs
var FCM12_TRIAL_CHOICE = Object.freeze({ id: "professional12", name: "\u804C\u4E1A\xB7\u7B2C12\u4EE3\u8BD5\u73A9", available: true, description: "\u5DF2\u901A\u8FC7\u79BB\u7EBF\u5F3A\u5EA6\u4E0E\u5408\u6CD5\u6027\u9A8C\u6536\uFF1B\u7F51\u7AD9\u54CD\u5E94\u8868\u73B0\u6B63\u5728\u8BD5\u73A9\u9A8C\u8BC1\u3002\u4EC5\u9650\u65B0\u5EFA\u623F\u95F4\u3002" });

// server/work-history.mjs
var ownsTurn3 = (g, id) => g?.phase === "work" && g.order[g.workPlayer] === id && !g.players.find((p) => p.id === id)?.ai;
function currentHistory(room, id) {
  const h = room.workHistory, g = room.game;
  return h && h.playerId === id && ownsTurn3(g, id) && h.base.round === g.round && h.base.workPlayer === g.workPlayer ? h : null;
}
function actionLabel(g, a) {
  if (a.type === "next") return `\u5B8C\u6210${STEP_NAMES[WORK_STEPS[g.workStep]]}`;
  if (a.type === "recruit") return `\u62DB\u8058${CARDS[a.kind].name}`;
  if (a.type === "train") return `\u57F9\u8BAD\u4E3A${CARDS[a.path.at(-1)].name}`;
  return { campaign: "\u53D1\u8D77\u8425\u9500", produce: "\u751F\u4EA7 / \u91C7\u8D2D", develop: "\u5EFA\u8BBE\u4F4F\u5B85 / \u82B1\u56ED", expand: "\u5F00\u5E97 / \u79FB\u52A8\u9910\u5385" }[a.type] ?? "\u8425\u4E1A\u884C\u52A8";
}
function undoView(room, id) {
  const h = currentHistory(room, id), last = h?.entries.at(-1);
  return last ? { available: true, label: last.label, count: h.entries.length } : { available: false, label: null, count: 0 };
}
function applyRoomAction(room, id, action) {
  const before = room.game, after = applyAction(before, id, action);
  if (ownsTurn3(before, id) && ownsTurn3(after, id) && before.round === after.round && before.workPlayer === after.workPlayer) {
    const h = currentHistory(room, id) ?? { playerId: id, base: structuredClone(before), entries: [] };
    h.entries.push({ action: structuredClone(action), label: actionLabel(before, action) });
    room.workHistory = h;
  } else delete room.workHistory;
  room.game = after;
  captureReplayAction(room, before, id, action);
}
function undoRoomAction(room, id) {
  const before = room.game;
  requireRule(ownsTurn3(room.game, id), "\u53EA\u80FD\u5728\u81EA\u5DF1\u7684\u8425\u4E1A\u884C\u52A8\u4E2D\u64A4\u56DE\uFF1B\u7ED3\u675F\u8425\u4E1A\u540E\u4E0D\u80FD\u56DE\u9000");
  const h = currentHistory(room, id);
  requireRule(h?.entries.length, "\u5F53\u524D\u6CA1\u6709\u53EF\u64A4\u56DE\u7684\u8425\u4E1A\u884C\u52A8");
  const entries = h.entries.slice(0, -1);
  let restored = structuredClone(h.base);
  for (const entry of entries) restored = applyAction(restored, id, entry.action);
  room.game = restored;
  if (entries.length) room.workHistory = { ...h, entries };
  else delete room.workHistory;
  room.aiSearch = null;
  room.aiThinking = null;
  captureReplayAction(room, before, id, { type: "undo" });
}

// server/rooms.mjs
var HttpError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var check4 = (ok, status, msg) => {
  if (!ok) throw new HttpError(status, msg);
};
var cleanName = (n) => {
  check4(typeof n === "string" && n.trim().length >= 1 && n.trim().length <= 24, 400, "\u540D\u79F0\u9700\u4E3A 1\u201324 \u5B57");
  return n.trim();
};
var random4 = () => crypto.randomUUID().replaceAll("-", "");
var hash5 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
function roomView(room, id) {
  return { code: room.code, version: room.version, host: room.host, myId: id, aiTrialAvailable: room.fcmAITrial === 12, seats: room.seats.map(({ id: id2, name, ai, aiVersion }) => ({ id: id2, name, ai, ...aiVersion ? { aiVersion } : {} })), game: room.game ? viewFor(room.game, id) : null, undo: undoView(room, id), replay: replayRetention(room), aiRevision: room.aiRevision ?? 0, aiTasks: aiTaskViews(room), aiPending: room.aiPending ?? false, aiThinking: room.aiThinking ?? null, lastAIStats: room.lastAIStats ?? null };
}
var json2 = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
async function handleRoomRequest(request, store) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), code = parts[2], operation = parts[3];
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      check4(!origin || origin === url.origin, 403, "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165\u8BF7\u6C42");
      check4((request.headers.get("content-type") ?? "").startsWith("application/json"), 415, "\u9700\u8981 JSON \u8BF7\u6C42");
    }
    let body = {};
    if (request.method === "POST") {
      const raw = await request.text();
      check4(raw.length <= 64e3, 413, "\u8BF7\u6C42\u8FC7\u5927");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new HttpError(400, "JSON \u683C\u5F0F\u9519\u8BEF");
      }
    }
    if (!code && request.method === "POST") {
      const name = cleanName(body.name), token2 = random4() + random4(), id = random4(), roomCode = random4().slice(0, 8).toUpperCase();
      const room2 = { code: roomCode, host: id, version: 0, created: Date.now(), fcmAITrial: 12, seats: [{ id, name, ai: null, tokenHash: await hash5(token2) }], receipts: {}, game: null };
      check4(await store.create(room2), 409, "\u623F\u95F4\u7801\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5");
      return json2({ ...roomView(room2, id), token: token2 }, 201);
    }
    check4(code && /^[A-F0-9]{8}$/.test(code), 400, "\u8BF7\u8F93\u5165\u6709\u6548\u7684 8 \u4F4D\u623F\u95F4\u7801");
    const room = await store.read(code);
    check4(room && !room.closed, 404, "\u623F\u95F4\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u623F\u4E3B\u89E3\u6563");
    if (operation === "join" && request.method === "POST") {
      check4(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB\uFF0C\u4E0D\u80FD\u65B0\u589E\u5E2D\u4F4D");
      check4(room.seats.length < 5, 409, "\u623F\u95F4\u5DF2\u6EE1");
      const name = cleanName(body.name), id = random4(), token2 = random4() + random4();
      room.seats.push({ id, name, ai: null, tokenHash: await hash5(token2) });
      const old2 = room.version;
      room.version++;
      check4(await store.save(room, old2), 409, "\u623F\u95F4\u521A\u521A\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
      return json2({ ...roomView(room, id), token: token2 });
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    check4(token.length >= 32 && token.length < 200, 401, "\u8BF7\u91CD\u65B0\u52A0\u5165\u6216\u6062\u590D\u539F\u6709\u623F\u95F4\u51ED\u636E");
    const digest5 = await hash5(token), seat = room.seats.find((s) => s.tokenHash === digest5);
    check4(seat, 403, "\u6CA1\u6709\u8BE5\u623F\u95F4\u7684\u73A9\u5BB6\u6743\u9650");
    if (request.method === "GET") return json2(roomView(room, seat.id));
    if (operation === "tick" && request.method === "POST") {
      check4(room.game, 409, "\u5BF9\u5C40\u5C1A\u672A\u5F00\u59CB");
      if (body.playerId === void 0 && body.version !== void 0) check4(body.version === room.version, 409, "\u623F\u95F4\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u65B0\u64CD\u4F5C");
      if (body.playerId !== void 0) check4(typeof body.playerId === "string" && room.game.players.some((p) => p.id === body.playerId && p.ai), 400, "\u65E0\u6548\u7684\u7535\u8111\u73A9\u5BB6");
      await runAITick(store, code, body.playerId, { maxMs: 180 });
      return json2(roomView(await store.read(code), seat.id));
    }
    check4(request.method === "POST", 405, "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5");
    check4(typeof body.requestId === "string" && /^[\w-]{8,80}$/.test(body.requestId), 400, "\u7F3A\u5C11\u8BF7\u6C42\u7F16\u53F7");
    if (room.receipts[seat.id]?.includes(body.requestId)) return json2(roomView(room, seat.id));
    check4(Number.isSafeInteger(body.version) && body.version === room.version, 409, "\u623F\u95F4\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u65B0\u64CD\u4F5C");
    room.replayOperation = { actor: seat.id, type: operation };
    if (operation === "close") {
      check4(room.host === seat.id, 403, "\u53EA\u6709\u521B\u5EFA\u623F\u95F4\u7684\u623F\u4E3B\u53EF\u4EE5\u89E3\u6563");
      room.closed = Date.now();
    } else if (operation === "configure") {
      check4(room.host === seat.id, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u8C03\u6574\u623F\u95F4");
      check4(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB");
      if (body.addAI) {
        check4(room.seats.length < 5, 409, "\u623F\u95F4\u5DF2\u6EE1");
        const trial = body.addAI === FCM12_TRIAL_CHOICE.id, choice = trial ? FCM12_TRIAL_CHOICE : LEVELS[body.addAI];
        check4(choice?.available, 400, "\u8BE5 AI \u96BE\u5EA6\u5C1A\u672A\u5B9E\u73B0");
        check4(!trial || room.fcmAITrial === 12, 409, "\u7B2C12\u4EE3\u8BD5\u73A9\u4EC5\u9650\u65B0\u5EFA\u623F\u95F4\uFF0C\u8BF7\u4FDD\u7559\u539F\u623F\u95F4\u5E76\u53E6\u5916\u5F00\u684C");
        room.seats.push({ id: random4(), name: `${choice.name}\u7535\u8111 ${room.seats.filter((s) => s.ai).length + 1}`, ai: trial ? "professional" : body.addAI, ...trial ? { aiVersion: "fcm-neural12-trial" } : {} });
      } else if (body.removeAI) {
        const s = room.seats.find((s2) => s2.id === body.removeAI);
        check4(s?.ai, 400, "\u53EA\u80FD\u79FB\u9664\u7535\u8111\u5E2D\u4F4D");
        room.seats = room.seats.filter((s2) => s2.id !== body.removeAI);
      } else throw new HttpError(400, "\u65E0\u6548\u623F\u95F4\u914D\u7F6E");
    } else if (operation === "start") {
      check4(room.host === seat.id, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u5F00\u59CB");
      check4(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB");
      check4(room.seats.length >= 2, 400, "\u81F3\u5C11\u9700\u8981\u4E24\u4F4D\u73A9\u5BB6\uFF0C\u53EF\u6DFB\u52A0\u7535\u8111");
      room.game = createGame(room.seats, { seed: crypto.getRandomValues(new Uint32Array(1))[0], mode: "fixture" });
    } else if (operation === "action") {
      check4(room.game, 409, "\u5BF9\u5C40\u5C1A\u672A\u5F00\u59CB");
      applyRoomAction(room, seat.id, body.action);
    } else if (operation === "undo") {
      check4(room.game, 409, "\u5BF9\u5C40\u5C1A\u672A\u5F00\u59CB");
      undoRoomAction(room, seat.id);
    } else if (operation === "tick") {
      check4(room.game, 409, "\u5BF9\u5C40\u5C1A\u672A\u5F00\u59CB");
    } else throw new HttpError(404, "\u672A\u77E5\u623F\u95F4\u64CD\u4F5C");
    if (room.game) {
      room.aiPending = actorIds(room.game).some((id) => room.game.players.find((p) => p.id === id)?.ai);
    }
    room.receipts[seat.id] = [...(room.receipts[seat.id] ?? []).slice(-49), body.requestId];
    const old = room.version;
    room.version++;
    check4(await store.save(room, old), 409, "\u5176\u4ED6\u73A9\u5BB6\u5DF2\u66F4\u65B0\u623F\u95F4\uFF1B\u4F60\u7684\u64CD\u4F5C\u672A\u63D0\u4EA4\uFF0C\u8BF7\u91CD\u8BD5");
    return json2(room.closed ? { closed: true, code: room.code } : roomView(await store.read(code), seat.id));
  } catch (error) {
    if (error instanceof RuleError || error instanceof HttpError) return json2({ error: error.message, code: error.code ?? "REQUEST_ERROR" }, error.status ?? 400);
    console.error("Room request failed", error);
    return json2({ error: "\u623F\u95F4\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}

// server/qualified-grid3-policy.mjs
var profiles = Object.freeze({ "2": { "completeTargets": true, "auctionDiscipline": true, "progressWeight": 8, "endgameAfterstate": true }, "3": { "completeTargets": true, "auctionDiscipline": true, "progressWeight": 8, "endgameAfterstate": true }, "4": { "completeTargets": true, "auctionDiscipline": true, "progressWeight": 8, "endgameAfterstate": true }, "5": { "completeTargets": true, "auctionDiscipline": true, "progressWeight": 8, "endgameAfterstate": true }, "6": { "completeTargets": true, "auctionDiscipline": true, "progressWeight": 8, "endgameAfterstate": true } });
var qualifiedGridOptions = (game, level) => level === "professional" ? { profile: profiles[game.players.length], valueModel: null } : {};

// engine/power-grid/ai-v50.mjs
var capacity4 = (p) => p.plants.reduce((s, id) => s + PLANTS[id].power, 0);
function value(p, id) {
  const c3 = PLANTS[id], worst = p.plants.length >= CONFIG[p.playerCount ?? 3].plants ? Math.min(...p.plants.map((n) => PLANTS[n].power)) : 0;
  return (c3.power - worst) * 13 - c3.fuel * 2 - id * 0.25;
}
var advanced = (level) => level === "master" || level === "professional";
var income = (n) => PAYMENT[Math.min(20, Math.max(0, n))];
var price3 = (g, r, n) => n ? resourcePrice(g, r, n) : 0;
function economicalPowerPlan(g, p) {
  const replacement2 = (used) => RESOURCES.reduce((sum5, r) => {
    const n = used[r];
    if (!n) return sum5;
    const cost = resourcePrice(g, r, n);
    return sum5 + (Number.isFinite(cost) ? cost : n * (r === "uranium" ? 16 : 8));
  }, 0);
  return [...powerPlans(p)].sort((a, b) => b.powered - a.powered || replacement2(a.used) - replacement2(b.used) || RESOURCES.reduce((n, r) => n + a.used[r] - b.used[r], 0))[0];
}
function legalFuelAfterDiscard(g, p, old) {
  const remaining = p.plants.filter((n) => n !== old), base = retainedFuel(remaining, p.fuel);
  if (fits([old], Object.fromEntries(RESOURCES.map((r) => [r, p.fuel[r] - base[r]])))) return base;
  let best = null, score4 = -Infinity;
  function visit(i, keep) {
    if (i === RESOURCES.length) {
      const removed = Object.fromEntries(RESOURCES.map((r2) => [r2, p.fuel[r2] - keep[r2]]));
      if (!fits(remaining, keep) || !fits([old], removed)) return;
      const value2 = RESOURCES.reduce((s, r2) => s + keep[r2] * Math.max(1, resourcePrice(g, r2)), 0);
      if (value2 > score4) {
        score4 = value2;
        best = { ...keep };
      }
      return;
    }
    const r = RESOURCES[i];
    for (let n = 0; n <= p.fuel[r]; n++) {
      keep[r] = n;
      visit(i + 1, keep);
    }
  }
  visit(0, {});
  return best ?? base;
}
function fuelOptions(plants) {
  let plans = [{ fuel: { coal: 0, oil: 0, garbage: 0, uranium: 0 }, power: 0 }];
  for (const id of plants) {
    const c3 = PLANTS[id], next2 = plans.slice();
    for (const option of plans) {
      for (let coal = 0; coal <= (c3.type === "hybrid" ? c3.fuel : 0); coal++) {
        const fuel = { ...option.fuel };
        if (c3.type === "hybrid") {
          fuel.coal += coal;
          fuel.oil += c3.fuel - coal;
        } else if (c3.fuel) fuel[c3.type] += c3.fuel;
        next2.push({ fuel, power: option.power + c3.power });
      }
    }
    plans = next2;
  }
  return plans;
}
function planFuel(g, p, level) {
  const cap3 = capacity4(p), target = Math.min(cap3, Math.max(p.cities.length, Math.min(cap3, p.cities.length + (level === "professional" ? 3 : 2))));
  let best = null;
  for (const option of fuelOptions(p.plants)) {
    let spend = 0, missing = {}, valid = true;
    for (const r of RESOURCES) {
      const n = Math.max(0, option.fuel[r] - p.fuel[r]);
      missing[r] = n;
      const cost = price3(g, r, n);
      if (!Number.isFinite(cost)) {
        valid = false;
        break;
      }
      spend += cost;
    }
    if (!valid || spend > p.cash) continue;
    const powered = Math.min(option.power, target), score4 = income(powered) - spend + (level === "professional" ? 3 : 2) * powered - 0.15 * spend;
    const candidate = { score: score4, spend, missing, powered };
    if (!best || candidate.score > best.score + 1e-6 || Math.abs(candidate.score - best.score) < 1e-6 && candidate.spend < best.spend) best = candidate;
  }
  return best;
}
function advancedPlantScore(g, p, id, level) {
  const c3 = PLANTS[id], limit = CONFIG[g.players.length].plants, old = p.plants.length >= limit ? [...p.plants].sort((a, b) => PLANTS[a].power - PLANTS[b].power || b - a)[0] : null, currentCap = capacity4(p), newCap = currentCap - (old ? PLANTS[old].power : 0) + c3.power, demand = CONFIG[g.players.length].end, gain = Math.max(0, Math.min(newCap, demand) - Math.min(currentCap, demand)), fuelCost = c3.type === "green" ? 0 : c3.fuel * Math.max(1, resourcePrice(g, c3.type === "hybrid" ? "coal" : c3.type)), scarce = (c3.type === "uranium" && g.resources.uranium <= 2 ? 8 : 0) + (c3.type === "garbage" && g.resources.garbage < c3.fuel * 2 ? 6 : 0);
  return gain * 16 + c3.power * 1.8 - fuelCost * 1.1 - scarce - id * 0.09;
}
function projectedPlant(g, p, id, cost) {
  let plants = [...p.plants, id];
  if (plants.length > CONFIG[g.players.length].plants) {
    const old = p.plants.slice().sort((a, b) => PLANTS[a].power - PLANTS[b].power)[0];
    plants = plants.filter((n) => n !== old);
  }
  return { ...g, players: g.players.map((o) => o.id === p.id ? { ...p, plants, cash: p.cash - cost, fuel: retainedFuel(plants, p.fuel) } : o) };
}
function advancedAction(g, p, level, settings = {}) {
  const model = level === "professional" ? valueModel("power-grid", settings.valueModel === void 0 ? true : settings.valueModel) : null;
  const plantBonus = (id) => model ? (learnedValue("power-grid", projectedPlant(g, p, id, id), p.id, model) - learnedValue("power-grid", g, p.id, model)) * 18 : 0;
  if (g.pendingDiscard) {
    const old = p.plants.filter((n) => n !== g.pendingDiscard.newPlant).sort((a, b) => advancedPlantScore(g, p, a, level) - advancedPlantScore(g, p, b, level))[0];
    return { type: "discard", plant: old, keep: legalFuelAfterDiscard(g, p, old) };
  }
  if (g.phase === "auction") {
    const reserve = Math.min(p.cash - 3, Math.max(13, Math.min(38, 10 + p.cities.length * 3))), budget = Math.max(0, p.cash - reserve), valuation = (id) => Math.max(id, Math.floor(id + advancedPlantScore(g, p, id, level) * 0.36)), maxBid = (id) => Math.min(p.cash, Math.min(valuation(id), budget));
    if (g.auction) {
      const plant = g.auction.plant, amount = g.auction.bid + 1;
      return advancedPlantScore(g, p, plant, level) > 0 && amount <= maxBid(plant) ? { type: "bid", amount } : { type: "pass" };
    }
    const candidates = actualMarket(g).filter((id) => id <= p.cash && (g.round === 1 || advancedPlantScore(g, p, id, level) > 1)).sort((a, b) => advancedPlantScore(g, p, b, level) - b * 0.7 + plantBonus(b) - (advancedPlantScore(g, p, a, level) - a * 0.7 + plantBonus(a)));
    const choice = candidates.find((id) => id <= budget) ?? (g.round === 1 ? candidates.at(-1) : null);
    return choice ? { type: "auction", plant: choice } : { type: "pass" };
  }
  if (g.phase === "resources") {
    const plan = planFuel(g, p, level);
    if (!plan) return { type: "pass" };
    const options = RESOURCES.filter((r) => plan.missing[r] > 0 && fits(p.plants, { ...p.fuel, [r]: p.fuel[r] + 1 })).sort((a, b) => {
      const scarcity = (r) => g.resources[r] / Math.max(1, plan.missing[r]);
      return scarcity(a) - scarcity(b) || resourcePrice(g, a) - resourcePrice(g, b);
    });
    return options.length ? { type: "buy", resource: options[0], quantity: 1 } : { type: "pass" };
  }
  if (g.phase === "building") {
    const cap3 = capacity4(p), end = CONFIG[g.players.length].end, nearEnd = p.cities.length >= end - 2, opponents = Math.max(...g.players.filter((o) => o.id !== p.id).map((o) => o.cities.length)), maxCities = Math.min(end, Math.max(cap3 + (level === "professional" && p.cash > 90 ? 1 : 0), opponents >= end - 2 ? cap3 : 0));
    if (p.cities.length >= maxCities) return { type: "pass" };
    const { cities, edges } = mapData(g.map);
    const options = cities.map((c3) => ({ id: c3.id, cost: buildCost(g, p, c3.id) })).filter((x) => x.cost && x.cost.total <= p.cash);
    if (!options.length) return { type: "pass" };
    const fuelReserve = p.plants.reduce((n, id) => n + (PLANTS[id].fuel ? PLANTS[id].fuel * resourcePrice(g, PLANTS[id].type === "hybrid" ? "coal" : PLANTS[id].type) : 0), 0), reserve = nearEnd ? 0 : Math.min(25, fuelReserve + 4);
    const affordable = options.filter((x) => p.cash - x.cost.total >= reserve);
    if (!affordable.length && !nearEnd && p.cities.length >= cap3) return { type: "pass" };
    const pool = affordable.length ? affordable : options;
    const ranked = pool.map((x) => {
      const neighbors = edges.filter((e) => e[0] === x.id || e[1] === x.id).map((e) => ({ id: e[0] === x.id ? e[1] : e[0], cost: e[2] })).filter((e) => g.regions.includes(cities.find((c3) => c3.id === e.id).region) && !p.cities.includes(e.id));
      const reach = neighbors.length ? Math.min(...neighbors.map((e) => e.cost)) : 12;
      const next2 = model ? { ...g, players: g.players.map((o) => o.id === p.id ? { ...p, cash: p.cash - x.cost.total, cities: [...p.cities, x.id] } : o) } : null;
      return { ...x, score: x.cost.total + reach * (level === "professional" ? 0.26 : 0.14) - (model ? learnedValue("power-grid", next2, p.id, model) * 18 : 0) };
    }).sort((a, b) => a.score - b.score || a.cost.total - b.cost.total);
    const option = ranked[Math.min(ranked.length - 1, Math.max(0, settings.exploreIndex ?? 0))];
    return { type: "build", city: option.id };
  }
  if (g.phase === "bureaucracy") return { type: "power", units: economicalPowerPlan(g, p).units };
  return { type: "pass" };
}
function chooseGridAction(g, level = "normal", options = {}) {
  const id = actor(g), p = g.players.find((p2) => p2.id === id);
  if (!p) return null;
  if (advanced(level)) return advancedAction(g, p, level, options);
  if (g.pendingDiscard) {
    const old = p.plants.filter((n) => n !== g.pendingDiscard.newPlant).sort((a, b) => PLANTS[a].power - PLANTS[b].power || PLANTS[b].fuel - PLANTS[a].fuel)[0];
    return { type: "discard", plant: old, keep: legalFuelAfterDiscard(g, p, old) };
  }
  if (g.phase === "auction") {
    const score4 = (id2) => value({ ...p, playerCount: g.players.length }, id2), reserve = g.round === 1 ? 18 : Math.min(30, 8 + p.cities.length), budget = Math.max(0, p.cash - reserve);
    const maxBid = (id2) => Math.min(budget, id2 + Math.max(0, Math.floor(score4(id2) * (level === "easy" ? 0.25 : 0.6))));
    if (g.auction) {
      const id2 = g.auction.plant;
      return score4(id2) > 0 && g.auction.bid + 1 <= maxBid(id2) ? { type: "bid", amount: g.auction.bid + 1 } : { type: "pass" };
    }
    const candidates = actualMarket(g).filter((id2) => id2 <= budget && (g.round === 1 || score4(id2) > 0)).sort((a, b) => level === "easy" ? a - b : score4(b) - score4(a));
    if (candidates.length) return { type: "auction", plant: candidates[0] };
    if (g.round === 1) return { type: "auction", plant: actualMarket(g).find((n) => n <= p.cash) };
    return { type: "pass" };
  }
  if (g.phase === "resources") {
    const target = { coal: 0, oil: 0, garbage: 0, uranium: 0 };
    for (const id2 of p.plants) {
      const c3 = PLANTS[id2];
      if (c3.type === "hybrid") {
        for (let k2 = 0; k2 < c3.fuel; k2++) {
          const need2 = (r2) => Math.max(1, target[r2] + 1 - p.fuel[r2]);
          const r = resourcePrice(g, "coal", need2("coal")) <= resourcePrice(g, "oil", need2("oil")) ? "coal" : "oil";
          target[r]++;
        }
      } else if (c3.fuel) target[c3.type] += c3.fuel;
    }
    const options2 = RESOURCES.filter((r) => p.fuel[r] < target[r] && fits(p.plants, { ...p.fuel, [r]: p.fuel[r] + 1 }) && resourcePrice(g, r) <= p.cash).sort((a, b) => resourcePrice(g, a) - resourcePrice(g, b));
    return options2.length ? { type: "buy", resource: options2[0], quantity: 1 } : { type: "pass" };
  }
  if (g.phase === "building") {
    const cap3 = capacity4(p), target = Math.min(22, Math.max(cap3, p.cash > 110 ? CONFIG[g.players.length].end : cap3));
    if (p.cities.length >= target) return { type: "pass" };
    const opts = mapData(g.map).cities.map((c3) => ({ id: c3.id, cost: buildCost(g, p, c3.id) })).filter((x) => x.cost && x.cost.total <= p.cash).sort((a, b) => a.cost.total - b.cost.total || a.id.localeCompare(b.id));
    return opts.length ? { type: "build", city: opts[0].id } : { type: "pass" };
  }
  if (g.phase === "bureaucracy") return { type: "power", units: powerPlans(p)[0].units };
  return { type: "pass" };
}

// engine/power-grid/professional.mjs
var topologyCache = /* @__PURE__ */ new Map();
var batchCache = /* @__PURE__ */ new Map();
var sumPower = (plants) => plants.reduce((n, id) => n + PLANTS[id].power, 0);
var zeros3 = () => Object.fromEntries(RESOURCES.map((r) => [r, 0]));
var income2 = (n) => PAYMENT[Math.min(20, Math.max(0, n))];
var replacementPrice = (g, r) => {
  const cost = resourcePrice(g, r);
  return Number.isFinite(cost) ? Math.max(1, cost) : r === "uranium" ? 16 : 8;
};
var defaults = { horizon: 3.2, capacityValue: 5, frontierValue: 0.8, networkWeight: 5, routeBeam: false, completeTargets: false, auctionDiscipline: false, progressWeight: 0, endgameAfterstate: false };
function networkCosts(g) {
  const key3 = g.map + ":" + [...g.regions].sort().join(",");
  if (topologyCache.has(key3)) return topologyCache.get(key3);
  const { cities, edges } = mapData(g.map), ids = cities.filter((c3) => g.regions.includes(c3.region)).map((c3) => c3.id), index = new Map(ids.map((id, i) => [id, i]));
  const distance5 = ids.map((_, i) => ids.map((__, j) => i === j ? 0 : Infinity));
  for (const [a, b, c3] of edges) if (index.has(a) && index.has(b)) distance5[index.get(a)][index.get(b)] = distance5[index.get(b)][index.get(a)] = c3;
  for (let k2 = 0; k2 < ids.length; k2++) for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) distance5[i][j] = Math.min(distance5[i][j], distance5[i][k2] + distance5[k2][j]);
  const result = { ids, index, distance: distance5 };
  if (topologyCache.size >= 80) topologyCache.clear();
  topologyCache.set(key3, result);
  return result;
}
function plannerBuildCost(g, p, id) {
  const net = networkCosts(g), i = net.index.get(id);
  if (i === void 0 || p.cities.includes(id) || p.cities.length >= 22) return null;
  const occupancy = g.players.filter((o) => o.cities.includes(id)).length;
  if (occupancy >= g.step) return null;
  const connection = p.cities.length ? Math.min(...p.cities.map((c3) => net.distance[net.index.get(c3)][i])) : 0;
  return Number.isFinite(connection) ? { total: 10 + occupancy * 5 + connection, connection } : null;
}
function cheapest(g, cities, cash) {
  return networkCosts(g).ids.map((id) => ({ id, cost: plannerBuildCost(g, { cities }, id)?.total ?? Infinity })).filter((o) => o.cost <= cash).sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));
}
function route(g, p, cash, count3, first = null) {
  const cities = [...p.cities], builds = [];
  let remaining = cash;
  while (cities.length < count3) {
    const list = cheapest(g, cities, remaining), row = first && builds.length === 0 ? list.find((o) => o.id === first) : list[0];
    if (!row) break;
    builds.push(row.id);
    cities.push(row.id);
    remaining -= row.cost;
  }
  return { cities, builds, cash: remaining, cost: cash - remaining };
}
function routes(g, p, cash, count3, width = 4, routeBeam = false) {
  const candidates = cheapest(g, p.cities, cash), selected = p.cities.length ? candidates.slice(0, width) : candidates;
  const greedy = [route(g, p, cash, count3), ...selected.map((c3) => route(g, p, cash, count3, c3.id))];
  if (!routeBeam || !p.cities.length || count3 - p.cities.length < 2 || width < 3) return greedy;
  let beam = [{ cities: [...p.cities], builds: [], cash, cost: 0 }];
  const completed = [];
  while (beam.length) {
    const next2 = /* @__PURE__ */ new Map();
    for (const path2 of beam) {
      const choices = cheapest(g, path2.cities, path2.cash).slice(0, 3);
      if (path2.cities.length >= count3 || !choices.length) {
        completed.push(path2);
        continue;
      }
      for (const row of choices) {
        const proposal = { cities: [...path2.cities, row.id], builds: [...path2.builds, row.id], cash: path2.cash - row.cost, cost: path2.cost + row.cost }, key3 = [...proposal.cities].sort().join(",");
        if (!next2.has(key3) || proposal.cash > next2.get(key3).cash) next2.set(key3, proposal);
      }
    }
    beam = [...next2.values()].sort((a, b) => a.cost - b.cost || a.builds.join(",").localeCompare(b.builds.join(","))).slice(0, width);
  }
  return [...greedy, ...completed];
}
function expansionPlans(g, p, cash, targets, { width = 4, completeTargets = false, routeBeam = false, cache: cache3 = /* @__PURE__ */ new Map() } = {}) {
  const maximum = Math.max(p.cities.length, ...targets), counts = completeTargets ? [maximum] : targets, unique3 = /* @__PURE__ */ new Map();
  for (const count3 of new Set(counts)) {
    const key3 = p.cities.join(",") + ":" + cash + ":" + count3 + ":" + width + ":" + Number(routeBeam);
    if (!cache3.has(key3)) cache3.set(key3, count3 === p.cities.length ? [{ cities: p.cities, builds: [], cash, cost: 0 }] : routes(g, p, cash, count3, width, routeBeam));
    for (const path2 of cache3.get(key3)) {
      if (!completeTargets) {
        const key4 = path2.cities.join(",");
        if (!unique3.has(key4) || path2.cash > unique3.get(key4).cash) unique3.set(key4, path2);
        continue;
      }
      const sizes = completeTargets ? Array.from({ length: path2.builds.length + 1 }, (_, i) => i) : [path2.builds.length];
      for (const length of sizes) {
        const builds = path2.builds.slice(0, length), cities = [...p.cities];
        let cost = 0;
        for (const id of builds) {
          cost += plannerBuildCost(g, { cities }, id).total;
          cities.push(id);
        }
        const row = { cities, builds, cash: cash - cost, cost }, key4 = cities.join(",");
        if (!unique3.has(key4) || row.cash > unique3.get(key4).cash) unique3.set(key4, row);
      }
    }
  }
  return [...unique3.values()];
}
function batches(plants) {
  const key3 = [...plants].sort((a, b) => a - b).join(",");
  if (batchCache.has(key3)) return batchCache.get(key3);
  let rows2 = [{ fuel: zeros3(), power: 0, units: [] }];
  for (const id of plants) {
    const c3 = PLANTS[id], next2 = [...rows2];
    for (const row of rows2) for (let coal = 0; coal <= (c3.type === "hybrid" ? c3.fuel : 0); coal++) {
      const fuel = { ...row.fuel };
      if (c3.type === "hybrid") {
        fuel.coal += coal;
        fuel.oil += c3.fuel - coal;
      } else if (c3.fuel) fuel[c3.type] += c3.fuel;
      next2.push({ fuel, power: row.power + c3.power, units: [...row.units, { plant: id, coal }] });
    }
    rows2 = next2;
  }
  const unique3 = /* @__PURE__ */ new Map();
  for (const row of rows2) {
    const k2 = RESOURCES.map((r) => row.fuel[r]).join(",");
    if (!unique3.has(k2) || unique3.get(k2).power < row.power) unique3.set(k2, row);
  }
  rows2 = [...unique3.values()];
  if (batchCache.size >= 1e3) batchCache.clear();
  batchCache.set(key3, rows2);
  return rows2;
}
function fueledCapacity(p) {
  return Math.max(0, ...batches(p.plants).filter((b) => RESOURCES.every((r) => b.fuel[r] <= p.fuel[r])).map((b) => b.power));
}
function compareFinal(a, b) {
  return a.powered - b.powered || a.cash - b.cash || a.cities - b.cities;
}
function rivalProjection(g, id) {
  return g.players.filter((p) => p.id !== id).map((p) => {
    const canBuild = g.phase !== "building" || g.turns.includes(p.id), power = g.phase === "building" ? fueledCapacity(p) : sumPower(p.plants);
    const built = canBuild ? route(g, p, p.cash, Math.min(22, Math.max(p.cities.length, power))) : { cities: p.cities, cash: p.cash };
    return { id: p.id, powered: Math.min(built.cities.length, power), cities: built.cities.length, cash: built.cash };
  });
}
function projectedRivalsAfterPlan(g, p, path2) {
  if (g.phase !== "building") return rivalProjection(g, p.id);
  let next2 = { ...g, players: g.players.map((o) => o.id === p.id ? { ...o, cities: path2.cities, cash: path2.cash } : o) };
  for (const id of g.turns ?? []) {
    if (id === p.id) continue;
    const rival = next2.players.find((o) => o.id === id);
    if (!rival) continue;
    const built = route(next2, rival, rival.cash, Math.min(22, Math.max(rival.cities.length, fueledCapacity(rival))));
    next2 = { ...next2, players: next2.players.map((o) => o.id === id ? { ...o, cities: built.cities, cash: built.cash } : o) };
  }
  return next2.players.filter((o) => o.id !== p.id).map((o) => ({ id: o.id, powered: Math.min(o.cities.length, fueledCapacity(o)), cities: o.cities.length, cash: o.cash }));
}
function economicPlan(g, p, { allowBuy = g.phase !== "building", profile = {}, model = null, width = 4, routingCache = /* @__PURE__ */ new Map(), frontierCache = /* @__PURE__ */ new Map() } = {}) {
  const cfg = { ...defaults, ...profile }, end = CONFIG[g.players.length].end, capacity5 = sumPower(p.plants), rivalMax = Math.max(0, ...g.players.filter((o) => o.id !== p.id).map((o) => o.cities.length));
  const nearingEnd = Math.max(p.cities.length, rivalMax) >= end - 3, horizon = nearingEnd ? 1.2 : cfg.horizon, rivals = nearingEnd || p.cash > 130 ? rivalProjection(g, p.id) : [];
  let best = null;
  const shortlist = [], rivalAfterstates = /* @__PURE__ */ new Map();
  for (const batch of batches(p.plants)) {
    const missing = Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, batch.fuel[r] - p.fuel[r])]));
    if (!allowBuy && RESOURCES.some((r) => missing[r])) continue;
    let spend = 0, valid = true;
    for (const r of RESOURCES) {
      if (!missing[r]) continue;
      const cost = resourcePrice(g, r, missing[r]);
      if (!Number.isFinite(cost)) {
        valid = false;
        break;
      }
      spend += cost;
    }
    const fuel = Object.fromEntries(RESOURCES.map((r) => [r, p.fuel[r] + missing[r]]));
    if (!valid || spend > p.cash || !fits(p.plants, fuel)) continue;
    const actualCapacity = fueledCapacity({ ...p, fuel });
    const max = Math.min(22, Math.max(p.cities.length, batch.power)), targets = [p.cities.length, max, Math.max(p.cities.length, max - 1)];
    if (nearingEnd || p.cash > 130) targets.push(end);
    const paths = expansionPlans(g, p, p.cash - spend, targets, { width, completeTargets: cfg.completeTargets, routeBeam: cfg.routeBeam, cache: routingCache });
    for (const path2 of paths) {
      const frontierKey = path2.cities.join(",") + ":" + path2.cash;
      if (!frontierCache.has(frontierKey)) frontierCache.set(frontierKey, cheapest(g, path2.cities, path2.cash)[0]?.cost ?? 40);
      const powered = Math.min(batch.power, path2.cities.length), fuelCost = RESOURCES.reduce((n, r) => n + batch.fuel[r] * replacementPrice(g, r), 0), frontier3 = frontierCache.get(frontierKey);
      let score4 = path2.cash + income2(powered) + (income2(powered) - fuelCost) * (horizon - 1) + Math.min(capacity5, end, path2.cities.length + 2) * cfg.capacityValue - frontier3 * cfg.frontierValue;
      const own3 = { powered: Math.min(path2.cities.length, actualCapacity), cash: path2.cash, cities: path2.cities.length };
      const progressWeight = Number.isFinite(cfg.progressWeight) ? Math.max(0, Math.min(40, cfg.progressWeight)) : 0;
      score4 += powered * progressWeight;
      let finalRivals = rivals;
      if (cfg.endgameAfterstate && g.phase === "building" && (nearingEnd || path2.cities.length >= end || rivals.some((r) => r.cities >= end))) {
        const key3 = path2.cities.join(",") + ":" + path2.cash;
        if (!rivalAfterstates.has(key3)) rivalAfterstates.set(key3, projectedRivalsAfterPlan(g, p, path2));
        finalRivals = rivalAfterstates.get(key3);
      }
      if (path2.cities.length >= end) score4 += (finalRivals.every((r) => compareFinal(own3, r) >= 0) ? 1e5 : -1e5) + own3.powered * 100 + own3.cash * 0.1;
      else if (finalRivals.some((r) => r.cities >= end)) score4 += own3.powered * 180 + own3.cash * 0.12;
      const candidate = { ...path2, missing, spend, powered, units: batch.units, score: score4, capacity: capacity5, fuel };
      if (!best || score4 > best.score + 1e-8 || Math.abs(score4 - best.score) < 1e-8 && path2.cash > best.cash) best = candidate;
      if (model) {
        const signature4 = path2.cities.join(",") + ":" + RESOURCES.map((r) => fuel[r]).join(",");
        const previous = shortlist.findIndex((row) => row.signature === signature4);
        if (previous < 0 || candidate.score > shortlist[previous].candidate.score) {
          if (previous >= 0) shortlist.splice(previous, 1);
          shortlist.push({ signature: signature4, candidate });
          shortlist.sort((a, b) => b.candidate.score - a.candidate.score);
          shortlist.splice(12);
        }
      }
    }
  }
  if (best && model) {
    best = null;
    for (const { candidate } of shortlist) {
      const projected = { ...p, cash: candidate.cash, cities: candidate.cities, fuel: candidate.fuel }, view5 = { ...g, phase: "building", resources: Object.fromEntries(RESOURCES.map((r) => [r, g.resources[r] - candidate.missing[r]])), players: g.players.map((o) => o.id === p.id ? projected : o) };
      const rated = { ...candidate, score: candidate.score + learnedValue("power-grid", view5, p.id, model) * cfg.networkWeight };
      if (!best || rated.score > best.score + 1e-8 || Math.abs(rated.score - best.score) < 1e-8 && rated.cash > best.cash) best = rated;
    }
  }
  return best ?? { cities: p.cities, builds: [], cash: p.cash, missing: zeros3(), spend: 0, powered: 0, score: -Infinity, units: [], capacity: capacity5 };
}
function keepFuel(p, plants, old) {
  let best = retainedFuel(plants, p.fuel);
  const removed = (keep) => Object.fromEntries(RESOURCES.map((r) => [r, p.fuel[r] - keep[r]]));
  if (fits([old], removed(best))) return best;
  let score4 = -1;
  function visit(i, keep) {
    if (i === RESOURCES.length) {
      if (!fits(plants, keep) || !fits([old], removed(keep))) return;
      const v = RESOURCES.reduce((n, r2) => n + keep[r2], 0);
      if (v > score4) {
        score4 = v;
        best = { ...keep };
      }
      return;
    }
    const r = RESOURCES[i];
    for (let n = 0; n <= p.fuel[r]; n++) {
      keep[r] = n;
      visit(i + 1, keep);
    }
  }
  visit(0, {});
  return best;
}
function replacement(g, p, newPlant, cost, options) {
  const all = [...p.plants, newPlant], oldOptions = all.length > CONFIG[g.players.length].plants ? p.plants : [null];
  let best = null;
  for (const old of oldOptions) {
    const plants = old === null ? all : all.filter((n) => n !== old), fuel = old === null ? p.fuel : keepFuel(p, plants, old), next2 = { ...p, cash: p.cash - cost, plants, fuel }, plan = economicPlan(g, next2, { ...options, width: 2 });
    if (!best || plan.score > best.value) best = { value: plan.score, old, keep: fuel, plan, player: next2 };
  }
  return best;
}
function minimalPlantFuelCost(g, p, id) {
  const possible = batches([id]).filter((b) => b.power === PLANTS[id].power).map((b) => RESOURCES.reduce((n, r) => {
    const missing = Math.max(0, b.fuel[r] - (p.fuel[r] ?? 0));
    return n + (missing ? resourcePrice(g, r, missing) : 0);
  }, 0));
  return Math.min(...possible);
}
function firstRoundBidCap(g, p, id) {
  if (g.round !== 1) return Infinity;
  const plant = PLANTS[id], fuel = minimalPlantFuelCost(g, p, id), firstCity = cheapest(g, p.cities, p.cash)[0]?.cost ?? 10;
  const sustainable = Math.max(0, p.cash - firstCity - fuel), alternatives = actualMarket(g).filter((n) => n !== id && n <= p.cash);
  const comparable = alternatives.map((n) => n + (minimalPlantFuelCost(g, p, n) - fuel) * 2 + Math.max(0, plant.power - PLANTS[n].power) * 16 + (plant.type === "hybrid" ? 2 : 0));
  const opportunity3 = comparable.length ? Math.min(...comparable) : id + 6;
  return Math.floor(Math.min(sustainable, Math.max(id + 2, opportunity3)));
}
function auctionAction(g, p, options) {
  const base = economicPlan(g, p, { ...options, width: 2 }), end = CONFIG[g.players.length].end, current = sumPower(p.plants);
  const funding = g.round === 1 ? 20 : Math.min(35, Math.max(12, (cheapest(g, p.cities, p.cash)[0]?.cost ?? 15) + 4));
  const evaluate3 = (plant, amount) => {
    const result = replacement(g, p, plant, amount, options), limit = g.round >= 7 ? end : Math.min(end, p.cities.length + 5), useful = Math.max(0, Math.min(limit, result.plan.capacity) - Math.min(limit, current));
    if (options.profile?.auctionDiscipline && g.round === 1 && amount > firstRoundBidCap(g, p, plant)) return { ...result, improvement: -Infinity };
    const unfunded = amount > p.cash - funding && g.round > 1 ? 40 : 0;
    return { ...result, improvement: result.value - base.score + useful * (g.round < 4 ? 1 : g.round < 7 ? 4 : 12) + (result.plan.powered - base.powered) * 3 - unfunded };
  };
  if (g.auction) {
    const amount = g.auction.bid + 1;
    if (amount > p.cash) return { type: "pass" };
    return evaluate3(g.auction.plant, amount).improvement > 0 ? { type: "bid", amount } : { type: "pass" };
  }
  const choices = actualMarket(g).filter((id) => id <= p.cash).map((id) => ({ id, ...evaluate3(id, id) })).sort((a, b) => b.improvement - a.improvement || a.id - b.id), best = choices[0];
  return best && (g.round === 1 || best.improvement > 2) ? { type: "auction", plant: best.id } : { type: "pass" };
}
function professionalGridAction(g, settings = {}) {
  const id = actor(g), p = g.players.find((p2) => p2.id === id);
  if (!p) return null;
  const model = valueModel("power-grid", settings.valueModel === void 0 ? true : settings.valueModel), options = { profile: settings.profile ?? GRID_POLICY_PROFILE?.profiles?.[g.players.length] ?? {}, model, routingCache: /* @__PURE__ */ new Map(), frontierCache: /* @__PURE__ */ new Map() };
  if (g.pendingDiscard) {
    let best = null;
    for (const old of p.plants.filter((n) => n !== g.pendingDiscard.newPlant)) {
      const plants = p.plants.filter((n) => n !== old), keep = keepFuel(p, plants, old), plan2 = economicPlan(g, { ...p, plants, fuel: keep }, { ...options, width: 2 });
      if (!best || plan2.score > best.score) best = { old, keep, score: plan2.score };
    }
    return { type: "discard", plant: best.old, keep: best.keep };
  }
  if (g.phase === "auction") return auctionAction(g, p, options);
  if (g.phase === "bureaucracy") return { type: "power", units: economicalPowerPlan(g, p).units };
  const plan = economicPlan(g, p, options);
  if (g.phase === "resources") {
    const needed3 = RESOURCES.filter((r) => plan.missing[r] > 0);
    if (needed3.length) {
      const resource = needed3.sort((a, b) => g.resources[a] / plan.missing[a] - g.resources[b] / plan.missing[b] || resourcePrice(g, a) - resourcePrice(g, b))[0];
      return { type: "buy", resource, quantity: plan.missing[resource] };
    }
    const refill = mapRefill(g.map)[g.players.length][g.step - 1];
    for (const r of RESOURCES) {
      const next2 = { ...p.fuel, [r]: p.fuel[r] + 1 }, cost = resourcePrice(g, r), need2 = p.plants.reduce((n, id2) => n + (PLANTS[id2].type === r ? PLANTS[id2].fuel : 0), 0);
      const rivals = g.players.filter((o) => o.id !== p.id).reduce((n, o) => n + o.plants.reduce((s, id2) => s + (PLANTS[id2].type === r ? PLANTS[id2].fuel : 0), 0), 0);
      if (need2 > 0 && p.fuel[r] < need2 * 2 && rivals > refill[RESOURCES.indexOf(r)] && cost <= 2 && plan.cash >= cost + 15 && fits(p.plants, next2)) return { type: "buy", resource: r, quantity: 1 };
    }
    return { type: "pass" };
  }
  if (g.phase === "building") return plan.builds.length ? { type: "build", city: plan.builds[0] } : { type: "pass" };
  return chooseGridAction(g, "master", { valueModel: null });
}

// engine/power-grid/ai.mjs
function chooseGridAction2(g, level = "normal", options = {}) {
  if (level === "professional" && options.policy !== "v50") return professionalGridAction(g, options);
  return chooseGridAction(g, level, { ...options, valueModel: options.policy === "v50" ? null : options.valueModel });
}

// server/power-grid-turns.mjs
function gridUndoView(room, id) {
  const h = room.gridHistory;
  return {
    available: !!(h?.id === id && h.entries.length),
    count: h?.id === id ? h.entries.length : 0,
    label: h?.id === id ? h.entries.at(-1)?.label : null
  };
}
function applyGridRoom(room, id, action) {
  const before = room.game, next2 = applyGrid(before, id, action);
  if (room.gridHistory?.id !== id) room.gridHistory = null;
  if (["resources", "building"].includes(before.phase) && ["buy", "build", "pass"].includes(action.type)) {
    room.gridHistory ??= { id, entries: [] };
    room.gridHistory.entries.push({ game: before, label: action.type === "buy" ? "\u8D2D\u4E70\u8D44\u6E90" : action.type === "build" ? "\u5EFA\u8BBE\u57CE\u5E02" : before.phase === "resources" ? "\u7ED3\u675F\u91C7\u8D2D" : "\u7ED3\u675F\u5EFA\u8BBE" });
  } else room.gridHistory = null;
  room.game = next2;
  captureReplayAction(room, before, id, action);
}
function undoGridRoom(room, id) {
  const before = room.game;
  if (!gridUndoView(room, id).available) throw new GridError("\u4E0B\u4E00\u540D\u73A9\u5BB6\u5DF2\u884C\u52A8\uFF0C\u6216\u6CA1\u6709\u53EF\u64A4\u56DE\u7684\u64CD\u4F5C");
  room.game = room.gridHistory.entries.pop().game;
  if (!room.gridHistory.entries.length) room.gridHistory = null;
  captureReplayAction(room, before, id, { type: "undo" });
}
var clockKey = (g) => g?.auction && !g.pendingDiscard ? `${g.round}:${g.auction.plant}:${g.auction.bid}:${actor(g)}` : null;
function syncGridClock(room, now = Date.now()) {
  const key3 = clockKey(room.game);
  if (!key3) {
    room.auctionClock = null;
    return;
  }
  if (room.auctionClock?.key !== key3) room.auctionClock = { key: key3, playerId: actor(room.game), deadline: now + (room.bidSeconds ?? 10) * 1e3 };
}
function expireGridClock(room, now = Date.now()) {
  syncGridClock(room, now);
  if (!room.auctionClock || now < room.auctionClock.deadline) return false;
  const id = actor(room.game), name = room.game.players.find((p) => p.id === id).name;
  applyGridRoom(room, id, { type: "pass" });
  room.game.log.push({ round: room.game.round, text: `${name} \u7ADE\u4EF7\u8D85\u65F6\uFF08${room.bidSeconds ?? 10} \u79D2\uFF09\uFF0C\u81EA\u52A8\u9000\u51FA\u672C\u6B21\u7ADE\u62CD\u3002` });
  if (room.replayPending?.length) room.replayPending.at(-1).summary += ` \xB7 \u8D85\u65F6 ${room.bidSeconds ?? 10} \u79D2\u81EA\u52A8\u9000\u51FA`;
  syncGridClock(room, now);
  return true;
}

// server/power-grid-rooms.mjs
var RequestError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var check5 = (ok, status, msg) => {
  if (!ok) throw new RequestError(status, msg);
};
var random5 = () => crypto.randomUUID().replaceAll("-", "");
var digest = async (token) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))), (b) => b.toString(16).padStart(2, "0")).join("");
var cleanName2 = (n) => {
  check5(typeof n === "string" && n.trim().length > 0 && n.trim().length <= 24, 400, "\u540D\u79F0\u9700\u4E3A 1\u201324 \u5B57");
  return n.trim();
};
var json3 = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
var view = (r, id) => ({ code: r.code, version: r.version, host: r.host, myId: id, seats: r.seats.map(({ id: id2, name, ai }) => ({ id: id2, name, ai })), regions: r.regions ?? null, game: r.game ? gridView(r.game) : null, undo: gridUndoView(r, id), replay: replayRetention(r), bidSeconds: r.bidSeconds ?? 10, auctionClock: r.auctionClock ? { playerId: r.auctionClock.playerId, deadline: r.auctionClock.deadline } : null, serverNow: Date.now() });
async function handleGridRequest(request, store) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), code = parts[2], op = parts[3];
    let body = {};
    check5(["GET", "POST"].includes(request.method), 405, "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5");
    if (request.method === "POST") {
      check5(!request.headers.get("origin") || request.headers.get("origin") === url.origin, 403, "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165");
      check5((request.headers.get("content-type") ?? "").startsWith("application/json"), 415, "\u9700\u8981 JSON \u8BF7\u6C42");
      const raw = await request.text();
      check5(raw.length <= 12e3, 413, "\u8BF7\u6C42\u8FC7\u5927");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new RequestError(400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
      }
      check5(body && typeof body === "object" && !Array.isArray(body), 400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
    }
    if (!code && request.method === "POST") {
      const name = cleanName2(body.name), id = random5(), token2 = random5() + random5(), room2 = { kind: "power-grid", code: "PG" + random5().slice(0, 6).toUpperCase(), host: id, seats: [{ id, name, ai: null, tokenHash: await digest(token2) }], version: 0, receipts: {}, game: null, created: Date.now() };
      check5(await store.create(room2), 409, "\u623F\u95F4\u7801\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5");
      return json3({ ...view(room2, id), token: token2 }, 201);
    }
    check5(code && /^PG[A-F0-9]{6}$/.test(code), 400, "\u7535\u529B\u623F\u95F4\u7801\u4E3A PG \u5F00\u5934\u7684 8 \u4F4D\u5B57\u7B26");
    const room = await store.read(code);
    check5(room?.kind === "power-grid" && !room.closed, 404, "\u623F\u95F4\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u623F\u4E3B\u89E3\u6563");
    if (op === "join" && request.method === "POST") {
      check5(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB\uFF0C\u9700\u7528\u539F\u6D4F\u89C8\u5668\u6062\u590D\u5E2D\u4F4D");
      check5(room.seats.length < 6, 409, "\u623F\u95F4\u5DF2\u6EE1");
      const id = random5(), token2 = random5() + random5();
      room.seats.push({ id, name: cleanName2(body.name), ai: null, tokenHash: await digest(token2) });
      const before2 = room.version++;
      check5(await store.save(room, before2), 409, "\u623F\u95F4\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
      return json3({ ...view(room, id), token: token2 });
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    check5(token.length >= 32 && token.length < 200, 401, "\u8BF7\u5148\u52A0\u5165\u623F\u95F4");
    const hash6 = await digest(token), seat = room.seats.find((s) => s.tokenHash === hash6);
    check5(seat, 403, "\u6CA1\u6709\u6B64\u623F\u95F4\u7684\u73A9\u5BB6\u6743\u9650");
    if (request.method === "GET") return json3(view(room, seat.id));
    room.replayOperation = { actor: seat.id, type: op };
    check5(typeof body.requestId === "string" && /^[\w-]{8,80}$/.test(body.requestId), 400, "\u7F3A\u5C11\u8BF7\u6C42\u7F16\u53F7");
    if (room.receipts[seat.id]?.includes(body.requestId)) return json3(view(room, seat.id));
    check5(Number.isSafeInteger(body.version) && body.version === room.version, 409, "\u623F\u95F4\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
    if (op === "close") {
      check5(seat.id === room.host, 403, "\u53EA\u6709\u521B\u5EFA\u623F\u95F4\u7684\u623F\u4E3B\u53EF\u4EE5\u89E3\u6563");
      room.closed = Date.now();
      room.gridHistory = null;
    } else if (op === "configure") {
      check5(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u914D\u7F6E");
      check5(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB");
      if (body.addAI) {
        check5(["easy", "normal", "master", "professional"].includes(body.addAI), 400, "\u7535\u8111\u96BE\u5EA6\u65E0\u6548");
        check5(room.seats.length < 6, 409, "\u623F\u95F4\u5DF2\u6EE1");
        room.seats.push({ id: random5(), name: `\u7535\u8111 ${room.seats.filter((s) => s.ai).length + 1}`, ai: body.addAI });
      } else if (body.removeAI) {
        check5(room.seats.some((s) => s.id === body.removeAI && s.ai), 400, "\u53EA\u80FD\u79FB\u9664\u7535\u8111");
        room.seats = room.seats.filter((s) => s.id !== body.removeAI);
      } else if (body.bidSeconds !== void 0) {
        check5(Number.isSafeInteger(body.bidSeconds) && body.bidSeconds >= 5 && body.bidSeconds <= 120, 400, "\u7ADE\u4EF7\u65F6\u9650\u4E3A 5\u2013120 \u79D2");
        room.bidSeconds = body.bidSeconds;
      } else throw new RequestError(400, "\u65E0\u6548\u914D\u7F6E");
    } else if (op === "start") {
      check5(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u5F00\u59CB");
      check5(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB");
      room.game = createGrid(room.seats, { seed: crypto.getRandomValues(new Uint32Array(1))[0], regions: body.regions, map: body.map ?? "germany" });
      room.regions = room.game.regions;
    } else if (op === "undo") {
      check5(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      undoGridRoom(room, seat.id);
    } else if (op === "action") {
      check5(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      if (!expireGridClock(room)) applyGridRoom(room, seat.id, body.action);
    } else if (op === "tick") {
      check5(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      const oldClock = room.auctionClock?.key;
      if (!expireGridClock(room)) {
        const active8 = room.game.players.find((p) => p.id === actor(room.game));
        if (active8?.ai) applyGridRoom(room, active8.id, chooseGridAction2(gridView(room.game), active8.ai, qualifiedGridOptions(room.game, active8.ai)));
        else if (oldClock === room.auctionClock?.key) return json3(view(room, seat.id));
      }
    } else throw new RequestError(404, "\u672A\u77E5\u64CD\u4F5C");
    syncGridClock(room);
    room.receipts[seat.id] = [...(room.receipts[seat.id] ?? []).slice(-49), body.requestId];
    const before = room.version++;
    check5(await store.save(room, before), 409, "\u5176\u4ED6\u73A9\u5BB6\u521A\u521A\u64CD\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
    return json3(room.closed ? { closed: true, code: room.code } : view(room, seat.id));
  } catch (error) {
    if (error instanceof RequestError || error instanceof GridError) return json3({ error: error.message }, error.status ?? 400);
    console.error("Power Grid service", error);
    return json3({ error: "\u623F\u95F4\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}

// engine/holdem/ai.mjs
var R2 = "23456789TJQKA";
var S2 = "\u2660\u2665\u2666\u2663";
var CARDS3 = [...S2].flatMap((s) => [...R2].map((r) => r + s));
function compare2(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}
function estimateEquity(view5, id, samples = 160) {
  const hero = view5.players.find((p) => p.id === id), opponents = view5.players.filter((p) => p.id !== id && p.hole?.length !== 2 && !p.folded && p.stack + p.contribution > 0);
  if (!hero || hero.hole.length !== 2) return 0;
  if (!opponents.length) return 1;
  const known = /* @__PURE__ */ new Set([...hero.hole, ...view5.board]), available = CARDS3.filter((c3) => !known.has(c3)), need2 = 5 - view5.board.length + 2 * opponents.length;
  if (need2 > available.length) return 0;
  let seed2 = crypto.getRandomValues(new Uint32Array(1))[0] || 1, share = 0;
  const random11 = () => {
    seed2 ^= seed2 << 13;
    seed2 ^= seed2 >>> 17;
    seed2 ^= seed2 << 5;
    return seed2 >>> 0;
  };
  for (let trial = 0; trial < samples; trial++) {
    const cards2 = available.slice();
    for (let i = 0; i < need2; i++) {
      const j = i + random11() % (cards2.length - i);
      [cards2[i], cards2[j]] = [cards2[j], cards2[i]];
    }
    const board = [...view5.board, ...cards2.slice(0, 5 - view5.board.length)], heroScore = bestSeven([...hero.hole, ...board]);
    let tied = 1, beaten = false, offset = 5 - view5.board.length;
    for (const _ of opponents) {
      const score4 = bestSeven([...cards2.slice(offset, offset + 2), ...board]);
      offset += 2;
      const c3 = compare2(heroScore, score4);
      if (c3 < 0) {
        beaten = true;
        break;
      }
      if (c3 === 0) tied++;
    }
    if (!beaten) share += 1 / tied;
  }
  return share / samples;
}
function chooseHoldemAction(view5, id) {
  const p = view5.players.find((x) => x.id === id);
  if (!p || view5.players[view5.turn]?.id !== id) return null;
  const opponents = view5.players.filter((x) => x.id !== id && !x.folded).length;
  const equity = estimateEquity(view5, id, opponents > 3 ? 90 : opponents > 1 ? 130 : 210), toCall = Math.max(0, view5.currentBet - p.streetBet), pot = view5.players.reduce((n, x) => n + x.contribution, 0), potOdds = toCall / (pot + toCall || 1), maxTo = p.streetBet + p.stack, minTo = view5.currentBet + view5.minRaise, pressure = opponents > 2 ? 0.05 : 0, risk = 0.04 + pressure + (view5.phase === "preflop" ? 0.025 : 0), raiseThreshold = (opponents > 2 ? 0.68 : 0.6) + (view5.phase === "preflop" ? 0.025 : 0);
  if (toCall > 0 && equity < potOdds + risk && toCall > view5.bigBlind && toCall > p.stack * 0.03) return { type: "fold" };
  if (equity > raiseThreshold && maxTo > view5.currentBet && !view5.raiseLocked.includes(id)) {
    const increment = Math.max(view5.minRaise, Math.round(pot * (equity > 0.82 ? 0.85 : 0.46))), target = Math.min(maxTo, view5.currentBet + increment);
    if (target >= minTo || target === maxTo) return { type: "raise", to: target };
  }
  if (toCall > 0) return { type: "call" };
  return { type: "check" };
}

// server/holdem-rooms.mjs
var RequestError2 = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var check6 = (ok, status, message) => {
  if (!ok) throw new RequestError2(status, message);
};
var random6 = () => crypto.randomUUID().replaceAll("-", "");
var digest2 = async (token) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))), (b) => b.toString(16).padStart(2, "0")).join("");
var json4 = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
var view2 = (room, id) => ({ code: room.code, version: room.version, host: room.host, myId: id, seats: room.seats.map(({ id: id2, name, ai }) => ({ id: id2, name, ai: ai ?? null })), game: room.game ? holdemView(room.game, id) : null, replay: replayRetention(room) });
async function handleHoldemRequest(request, store) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), code = parts[2], op = parts[3];
    let body = {};
    check6(["GET", "POST"].includes(request.method), 405, "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5");
    if (request.method === "POST") {
      check6(!request.headers.get("origin") || request.headers.get("origin") === url.origin, 403, "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165");
      check6((request.headers.get("content-type") ?? "").startsWith("application/json"), 415, "\u9700\u8981 JSON \u8BF7\u6C42");
      const raw = await request.text();
      check6(raw.length <= 12e3, 413, "\u8BF7\u6C42\u8FC7\u5927");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new RequestError2(400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
      }
      check6(body && typeof body === "object" && !Array.isArray(body), 400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
    }
    if (!code && request.method === "POST") {
      check6(typeof body.name === "string" && body.name.trim().length >= 1 && body.name.trim().length <= 24, 400, "\u6635\u79F0\u9700\u4E3A 1\u201324 \u5B57");
      const id = random6(), token2 = random6() + random6(), room2 = { kind: "holdem", code: "TH" + random6().slice(0, 6).toUpperCase(), host: id, seats: [{ id, name: body.name.trim(), tokenHash: await digest2(token2) }], version: 0, receipts: {}, game: null, created: Date.now() };
      check6(await store.create(room2), 409, "\u623F\u95F4\u7801\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5");
      return json4({ ...view2(room2, id), token: token2 }, 201);
    }
    check6(code && /^TH[A-F0-9]{6}$/.test(code), 400, "\u5FB7\u5DDE\u6251\u514B\u623F\u95F4\u7801\u4E3A TH \u5F00\u5934\u7684 8 \u4F4D\u5B57\u7B26");
    const room = await store.read(code);
    check6(room?.kind === "holdem" && !room.closed, 404, "\u623F\u95F4\u4E0D\u5B58\u5728\u6216\u5DF2\u89E3\u6563");
    if (op === "join" && request.method === "POST") {
      check6(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB\uFF0C\u8BF7\u6062\u590D\u539F\u5E2D\u4F4D");
      check6(room.seats.length < 8, 409, "\u623F\u95F4\u5DF2\u6EE1");
      check6(typeof body.name === "string" && body.name.trim().length >= 1 && body.name.trim().length <= 24, 400, "\u6635\u79F0\u9700\u4E3A 1\u201324 \u5B57");
      const id = random6(), token2 = random6() + random6();
      room.seats.push({ id, name: body.name.trim(), tokenHash: await digest2(token2) });
      const before2 = room.version++;
      check6(await store.save(room, before2), 409, "\u623F\u95F4\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
      return json4({ ...view2(room, id), token: token2 });
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    check6(token.length >= 32 && token.length < 200, 401, "\u8BF7\u5148\u52A0\u5165\u623F\u95F4");
    const hash6 = await digest2(token), seat = room.seats.find((s) => s.tokenHash === hash6);
    check6(seat, 403, "\u6CA1\u6709\u6B64\u623F\u95F4\u7684\u73A9\u5BB6\u6743\u9650");
    if (request.method === "GET") return json4(view2(room, seat.id));
    room.replayOperation = { actor: seat.id, type: op };
    check6(typeof body.requestId === "string" && /^[\w-]{8,80}$/.test(body.requestId), 400, "\u7F3A\u5C11\u8BF7\u6C42\u7F16\u53F7");
    if (room.receipts[seat.id]?.includes(body.requestId)) return json4(view2(room, seat.id));
    check6(Number.isSafeInteger(body.version) && body.version === room.version, 409, "\u623F\u95F4\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
    if (op === "close") {
      check6(seat.id === room.host, 403, "\u53EA\u6709\u521B\u5EFA\u623F\u95F4\u7684\u623F\u4E3B\u53EF\u4EE5\u89E3\u6563");
      room.closed = Date.now();
    } else if (op === "configure") {
      check6(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u914D\u7F6E");
      check6(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB");
      if (body.addAI) {
        check6(body.addAI === "professional", 400, "\u76EE\u524D\u53EA\u652F\u6301\u804C\u4E1A\u5B9E\u9A8C\u7535\u8111");
        check6(room.seats.length < 8, 409, "\u623F\u95F4\u5DF2\u6EE1");
        room.seats.push({ id: random6(), name: `\u804C\u4E1A\u7535\u8111 ${room.seats.filter((s) => s.ai).length + 1}`, ai: "professional" });
      } else if (body.removeAI) {
        check6(room.seats.some((s) => s.id === body.removeAI && s.ai), 400, "\u53EA\u80FD\u79FB\u9664\u7535\u8111");
        room.seats = room.seats.filter((s) => s.id !== body.removeAI);
      } else throw new RequestError2(400, "\u65E0\u6548\u914D\u7F6E");
    } else if (op === "start") {
      check6(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u5F00\u59CB");
      check6(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB");
      room.game = createHoldem(room.seats);
    } else if (op === "next") {
      check6(room.game?.phase === "between", 409, "\u672C\u624B\u5C1A\u672A\u7ED3\u675F");
      room.game = startHand(room.game);
    } else if (op === "action") {
      check6(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      const before2 = room.game;
      room.game = applyHoldem(room.game, seat.id, body.action);
      captureReplayAction(room, before2, seat.id, body.action);
    } else if (op === "tick") {
      check6(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      const active8 = room.game.players[room.game.turn];
      if (!active8?.ai) return json4(view2(room, seat.id));
      const action = chooseHoldemAction(holdemView(room.game, active8.id), active8.id), before2 = room.game;
      room.game = applyHoldem(room.game, active8.id, action);
      captureReplayAction(room, before2, active8.id, action);
    } else throw new RequestError2(404, "\u672A\u77E5\u64CD\u4F5C");
    room.receipts[seat.id] = [...(room.receipts[seat.id] ?? []).slice(-49), body.requestId];
    const before = room.version++;
    check6(await store.save(room, before), 409, "\u5176\u4ED6\u73A9\u5BB6\u521A\u521A\u64CD\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
    return json4(room.closed ? { closed: true, code: room.code } : view2(room, seat.id));
  } catch (error) {
    if (error instanceof RequestError2 || error instanceof HoldemError) return json4({ error: error.message }, error.status ?? 400);
    console.error("Holdem service", error);
    return json4({ error: "\u623F\u95F4\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}

// server/island-rooms.mjs
var RequestError3 = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var check7 = (ok, status, message) => {
  if (!ok) throw new RequestError3(status, message);
};
var random7 = () => crypto.randomUUID().replaceAll("-", "");
var digest3 = async (token) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))), (b) => b.toString(16).padStart(2, "0")).join("");
var json5 = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
var view3 = (room, id) => ({ code: room.code, version: room.version, host: room.host, myId: id, seats: room.seats.map(({ id: id2, name }) => ({ id: id2, name })), game: room.game ? islandView(room.game, id) : null, replay: replayRetention(room) });
async function handleIslandRequest(request, store) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), code = parts[2], op = parts[3];
    let body = {};
    check7(["GET", "POST"].includes(request.method), 405, "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5");
    if (request.method === "POST") {
      check7(!request.headers.get("origin") || request.headers.get("origin") === url.origin, 403, "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165");
      check7((request.headers.get("content-type") ?? "").startsWith("application/json"), 415, "\u9700\u8981 JSON \u8BF7\u6C42");
      const raw = await request.text();
      check7(raw.length <= 12e3, 413, "\u8BF7\u6C42\u8FC7\u5927");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new RequestError3(400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
      }
      check7(body && typeof body === "object" && !Array.isArray(body), 400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
    }
    if (!code && request.method === "POST") {
      check7(typeof body.name === "string" && body.name.trim().length >= 1 && body.name.trim().length <= 24, 400, "\u6635\u79F0\u9700\u4E3A 1\u201324 \u5B57");
      const id = random7(), token2 = random7() + random7(), room2 = { kind: "island-trade", code: "IS" + random7().slice(0, 6).toUpperCase(), host: id, seats: [{ id, name: body.name.trim(), tokenHash: await digest3(token2) }], version: 0, receipts: {}, game: null, created: Date.now() };
      check7(await store.create(room2), 409, "\u623F\u95F4\u7801\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5");
      return json5({ ...view3(room2, id), token: token2 }, 201);
    }
    check7(code && /^IS[A-F0-9]{6}$/.test(code), 400, "\u7FA4\u5C9B\u5546\u8DEF\u623F\u95F4\u7801\u4E3A IS \u5F00\u5934\u7684 8 \u4F4D\u5B57\u7B26");
    const room = await store.read(code);
    check7(room?.kind === "island-trade" && !room.closed, 404, "\u623F\u95F4\u4E0D\u5B58\u5728\u6216\u5DF2\u89E3\u6563");
    if (op === "join" && request.method === "POST") {
      check7(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB\uFF0C\u8BF7\u6062\u590D\u539F\u5E2D\u4F4D");
      check7(room.seats.length < 4, 409, "\u623F\u95F4\u5DF2\u6EE1");
      check7(typeof body.name === "string" && body.name.trim().length >= 1 && body.name.trim().length <= 24, 400, "\u6635\u79F0\u9700\u4E3A 1\u201324 \u5B57");
      const id = random7(), token2 = random7() + random7();
      room.seats.push({ id, name: body.name.trim(), tokenHash: await digest3(token2) });
      const before2 = room.version++;
      check7(await store.save(room, before2), 409, "\u623F\u95F4\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
      return json5({ ...view3(room, id), token: token2 });
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    check7(token.length >= 32 && token.length < 200, 401, "\u8BF7\u5148\u52A0\u5165\u623F\u95F4");
    const hash6 = await digest3(token), seat = room.seats.find((s) => s.tokenHash === hash6);
    check7(seat, 403, "\u6CA1\u6709\u6B64\u623F\u95F4\u7684\u73A9\u5BB6\u6743\u9650");
    if (request.method === "GET") return json5(view3(room, seat.id));
    room.replayOperation = { actor: seat.id, type: op };
    check7(typeof body.requestId === "string" && /^[\w-]{8,80}$/.test(body.requestId), 400, "\u7F3A\u5C11\u8BF7\u6C42\u7F16\u53F7");
    if (room.receipts[seat.id]?.includes(body.requestId)) return json5(view3(room, seat.id));
    check7(Number.isSafeInteger(body.version) && body.version === room.version, 409, "\u623F\u95F4\u72B6\u6001\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
    if (op === "close") {
      check7(seat.id === room.host, 403, "\u53EA\u6709\u521B\u5EFA\u623F\u95F4\u7684\u623F\u4E3B\u53EF\u4EE5\u89E3\u6563");
      room.closed = Date.now();
    } else if (op === "start") {
      check7(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u5F00\u59CB");
      check7(!room.game, 409, "\u5BF9\u5C40\u5DF2\u5F00\u59CB");
      room.game = createIsland(room.seats);
    } else if (op === "action") {
      check7(room.game, 409, "\u5BF9\u5C40\u672A\u5F00\u59CB");
      const before2 = room.game;
      room.game = applyIsland(room.game, seat.id, body.action);
      captureReplayAction(room, before2, seat.id, body.action);
    } else throw new RequestError3(404, "\u672A\u77E5\u64CD\u4F5C");
    room.receipts[seat.id] = [...(room.receipts[seat.id] ?? []).slice(-49), body.requestId];
    const before = room.version++;
    check7(await store.save(room, before), 409, "\u5176\u4ED6\u73A9\u5BB6\u521A\u521A\u64CD\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
    return json5(room.closed ? { closed: true, code: room.code } : view3(room, seat.id));
  } catch (error) {
    if (error instanceof RequestError3 || error instanceof IslandError) return json5({ error: error.message }, error.status ?? 400);
    console.error("Island service", error);
    return json5({ error: "\u623F\u95F4\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}

// public/splendor/engine.mjs
var engine_exports = {};
__export(engine_exports, {
  ALL_COLORS: () => ALL_COLORS,
  CARDS: () => CARDS4,
  COLORS: () => COLORS,
  LABELS: () => LABELS2,
  NOBLES: () => NOBLES,
  RESERVE_LIMIT: () => RESERVE_LIMIT,
  TARGET: () => TARGET,
  TOKEN_LIMIT: () => TOKEN_LIMIT,
  VERSION: () => VERSION,
  act: () => act,
  actorId: () => actorId,
  assertState: () => assertState,
  bonuses: () => bonuses,
  botAction: () => botAction,
  canBuy: () => canBuy,
  createGame: () => createGame2,
  eligibleNobles: () => eligibleNobles,
  emptyTokens: () => emptyTokens,
  legalActions: () => legalActions,
  netCost: () => netCost,
  payment: () => payment,
  player: () => player6,
  score: () => score3,
  total: () => total3,
  viewFor: () => viewFor3
});

// public/splendor/data.mjs
var COLORS = Object.freeze(["white", "blue", "green", "red", "black"]);
var LABELS2 = Object.freeze({ white: "\u94BB\u77F3", blue: "\u84DD\u5B9D\u77F3", green: "\u7956\u6BCD\u7EFF", red: "\u7EA2\u5B9D\u77F3", black: "\u7F1F\u739B\u7459", gold: "\u9EC4\u91D1" });
var rows = [["white-L1-01", 1, "white", 0, 0, 3, 0, 0, 0], ["white-L1-02", 1, "white", 1, 0, 0, 4, 0, 0], ["white-L1-03", 1, "white", 0, 0, 0, 0, 2, 1], ["white-L1-04", 1, "white", 0, 0, 2, 0, 0, 2], ["white-L1-05", 1, "white", 0, 3, 1, 0, 0, 1], ["white-L1-06", 1, "white", 0, 0, 2, 2, 0, 1], ["white-L1-07", 1, "white", 0, 0, 1, 1, 1, 1], ["white-L1-08", 1, "white", 0, 0, 1, 2, 1, 1], ["white-L2-01", 2, "white", 2, 0, 0, 0, 5, 0], ["white-L2-02", 2, "white", 3, 6, 0, 0, 0, 0], ["white-L2-03", 2, "white", 2, 0, 0, 0, 5, 3], ["white-L2-04", 2, "white", 2, 0, 0, 1, 4, 2], ["white-L2-05", 2, "white", 1, 0, 0, 3, 2, 2], ["white-L2-06", 2, "white", 1, 2, 3, 0, 3, 0], ["white-L3-01", 3, "white", 4, 0, 0, 0, 0, 7], ["white-L3-02", 3, "white", 4, 3, 0, 0, 3, 6], ["white-L3-03", 3, "white", 3, 0, 3, 3, 5, 3], ["white-L3-04", 3, "white", 5, 3, 0, 0, 0, 7], ["blue-L1-01", 1, "blue", 0, 0, 0, 0, 0, 3], ["blue-L1-02", 1, "blue", 1, 0, 0, 0, 4, 0], ["blue-L1-03", 1, "blue", 0, 1, 0, 0, 0, 2], ["blue-L1-04", 1, "blue", 0, 0, 0, 2, 0, 2], ["blue-L1-05", 1, "blue", 0, 0, 1, 3, 1, 0], ["blue-L1-06", 1, "blue", 0, 1, 0, 2, 2, 0], ["blue-L1-07", 1, "blue", 0, 1, 0, 1, 1, 1], ["blue-L1-08", 1, "blue", 0, 1, 0, 1, 2, 1], ["blue-L2-01", 2, "blue", 2, 0, 5, 0, 0, 0], ["blue-L2-02", 2, "blue", 3, 0, 6, 0, 0, 0], ["blue-L2-03", 2, "blue", 2, 5, 3, 0, 0, 0], ["blue-L2-04", 2, "blue", 2, 2, 0, 0, 1, 4], ["blue-L2-05", 2, "blue", 1, 0, 2, 2, 3, 0], ["blue-L2-06", 2, "blue", 1, 0, 2, 3, 0, 3], ["blue-L3-01", 3, "blue", 4, 7, 0, 0, 0, 0], ["blue-L3-02", 3, "blue", 4, 6, 3, 0, 0, 3], ["blue-L3-03", 3, "blue", 3, 3, 0, 3, 3, 5], ["blue-L3-04", 3, "blue", 5, 7, 3, 0, 0, 0], ["green-L1-01", 1, "green", 0, 0, 0, 0, 3, 0], ["green-L1-02", 1, "green", 1, 0, 0, 0, 0, 4], ["green-L1-03", 1, "green", 0, 2, 1, 0, 0, 0], ["green-L1-04", 1, "green", 0, 0, 2, 0, 2, 0], ["green-L1-05", 1, "green", 0, 1, 3, 1, 0, 0], ["green-L1-06", 1, "green", 0, 0, 1, 0, 2, 2], ["green-L1-07", 1, "green", 0, 1, 1, 0, 1, 1], ["green-L1-08", 1, "green", 0, 1, 1, 0, 1, 2], ["green-L2-01", 2, "green", 2, 0, 0, 5, 0, 0], ["green-L2-02", 2, "green", 3, 0, 0, 6, 0, 0], ["green-L2-03", 2, "green", 2, 0, 5, 3, 0, 0], ["green-L2-04", 2, "green", 2, 4, 2, 0, 0, 1], ["green-L2-05", 2, "green", 1, 2, 3, 0, 0, 2], ["green-L2-06", 2, "green", 1, 3, 0, 2, 3, 0], ["green-L3-01", 3, "green", 4, 0, 7, 0, 0, 0], ["green-L3-02", 3, "green", 4, 3, 6, 3, 0, 0], ["green-L3-03", 3, "green", 3, 5, 3, 0, 3, 3], ["green-L3-04", 3, "green", 5, 0, 7, 3, 0, 0], ["red-L1-01", 1, "red", 0, 3, 0, 0, 0, 0], ["red-L1-02", 1, "red", 1, 4, 0, 0, 0, 0], ["red-L1-03", 1, "red", 0, 0, 2, 1, 0, 0], ["red-L1-04", 1, "red", 0, 2, 0, 0, 2, 0], ["red-L1-05", 1, "red", 0, 1, 0, 0, 1, 3], ["red-L1-06", 1, "red", 0, 2, 0, 1, 0, 2], ["red-L1-07", 1, "red", 0, 1, 1, 1, 0, 1], ["red-L1-08", 1, "red", 0, 2, 1, 1, 0, 1], ["red-L2-01", 2, "red", 2, 0, 0, 0, 0, 5], ["red-L2-02", 2, "red", 3, 0, 0, 0, 6, 0], ["red-L2-03", 2, "red", 2, 3, 0, 0, 0, 5], ["red-L2-04", 2, "red", 2, 1, 4, 2, 0, 0], ["red-L2-05", 2, "red", 1, 2, 0, 0, 2, 3], ["red-L2-06", 2, "red", 1, 0, 3, 0, 2, 3], ["red-L3-01", 3, "red", 4, 0, 0, 7, 0, 0], ["red-L3-02", 3, "red", 4, 0, 3, 6, 3, 0], ["red-L3-03", 3, "red", 3, 3, 5, 3, 0, 3], ["red-L3-04", 3, "red", 5, 0, 0, 7, 3, 0], ["black-L1-01", 1, "black", 0, 0, 0, 3, 0, 0], ["black-L1-02", 1, "black", 1, 0, 4, 0, 0, 0], ["black-L1-03", 1, "black", 0, 0, 0, 2, 1, 0], ["black-L1-04", 1, "black", 0, 2, 0, 2, 0, 0], ["black-L1-05", 1, "black", 0, 0, 0, 1, 3, 1], ["black-L1-06", 1, "black", 0, 2, 2, 0, 1, 0], ["black-L1-07", 1, "black", 0, 1, 1, 1, 1, 0], ["black-L1-08", 1, "black", 0, 1, 2, 1, 1, 0], ["black-L2-01", 2, "black", 2, 5, 0, 0, 0, 0], ["black-L2-02", 2, "black", 3, 0, 0, 0, 0, 6], ["black-L2-03", 2, "black", 2, 0, 0, 5, 3, 0], ["black-L2-04", 2, "black", 2, 0, 1, 4, 2, 0], ["black-L2-05", 2, "black", 1, 3, 2, 2, 0, 0], ["black-L2-06", 2, "black", 1, 3, 0, 3, 0, 2], ["black-L3-01", 3, "black", 4, 0, 0, 0, 7, 0], ["black-L3-02", 3, "black", 4, 0, 0, 3, 6, 3], ["black-L3-03", 3, "black", 3, 3, 3, 5, 3, 0], ["black-L3-04", 3, "black", 5, 0, 0, 0, 7, 3]];
var CARDS4 = Object.freeze(Object.fromEntries(rows.map(([id, tier, color, points, ...cost]) => [id, Object.freeze({ id, tier, color, points, cost: Object.freeze(Object.fromEntries(COLORS.map((c3, i) => [c3, cost[i]]))) })])));
var needs3 = [[4, 4, 0, 0, 0], [4, 0, 0, 0, 4], [0, 4, 4, 0, 0], [0, 0, 4, 4, 0], [0, 0, 0, 4, 4], [3, 3, 3, 0, 0], [3, 3, 0, 0, 3], [3, 0, 0, 3, 3], [0, 3, 3, 3, 0], [0, 0, 3, 3, 3]];
var NOBLES = Object.freeze(Object.fromEntries(needs3.map((need2, i) => ["n" + i, Object.freeze({ id: "n" + i, name: "\u8D35\u65CF " + (i + 1), points: 3, need: Object.freeze(Object.fromEntries(COLORS.map((c3, j) => [c3, need2[j]]))) })])));

// public/splendor/engine.mjs
var VERSION = "1.0.0";
var TARGET = 15;
var TOKEN_LIMIT = 10;
var RESERVE_LIMIT = 3;
var ALL_COLORS = [...COLORS, "gold"];
var clone = (x) => structuredClone(x);
var check8 = (ok, message) => {
  if (!ok) throw Error(message);
};
var emptyTokens = () => Object.fromEntries(ALL_COLORS.map((c3) => [c3, 0]));
var total3 = (t3) => ALL_COLORS.reduce((n, c3) => n + (t3[c3] || 0), 0);
var player6 = (s, id) => s.players.find((p) => p.id === id);
var actorId = (s) => s.phase === "playing" ? s.pending?.id || s.players[s.active].id : null;
function bonuses(p) {
  const out = Object.fromEntries(COLORS.map((c3) => [c3, 0]));
  for (const id of p.cards) out[CARDS4[id].color]++;
  return out;
}
function score3(p) {
  return p.cards.reduce((n, id) => n + CARDS4[id].points, 0) + p.nobles.length * 3;
}
var addLog = (s, text) => {
  s.log.push({ turn: s.turnCount + 1, round: s.round, text });
  if (s.log.length > 200) s.log.shift();
};
function random8(s) {
  s.rng = Math.imul(s.rng, 1664525) + 1013904223 >>> 0;
  return s.rng / 4294967296;
}
function shuffled2(s, values3) {
  const ids = [...values3];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random8(s) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
function createGame2({ players = 2, name = "\u4F60", seed: seed2 = Date.now(), first = 0 } = {}) {
  const n = Number(players);
  check8(Number.isInteger(n) && n >= 2 && n <= 4, "\u57FA\u7840\u7248\u652F\u63012\u20134\u4EBA");
  first = Number(first);
  check8(Number.isInteger(first) && first >= 0 && first < n, "\u5148\u624B\u5E2D\u4F4D\u65E0\u6548");
  const tokenCount = { 2: 4, 3: 5, 4: 7 }[n], s = { version: VERSION, seed: Number(seed2) >>> 0, rng: Number(seed2) >>> 0, phase: "playing", active: first, first, turnCount: 0, round: 1, pending: null, finalRound: null, trigger: null, finishReason: "", winners: [], passes: 0, bank: { ...Object.fromEntries(COLORS.map((c3) => [c3, tokenCount])), gold: 5 }, initialSupply: { ...Object.fromEntries(COLORS.map((c3) => [c3, tokenCount])), gold: 5 }, decks: { 1: [], 2: [], 3: [] }, market: { 1: [], 2: [], 3: [] }, nobles: [], unusedNobles: [], players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: i ? ["\u4F60", "\u963F\u67DA", "\u9752\u79BE", "\u5C0F\u6EE1"][i] : String(name || "\u4F60").slice(0, 24), ai: i !== 0, tokens: emptyTokens(), cards: [], reserved: [], nobles: [] })), log: [] };
  for (const tier of [1, 2, 3]) {
    s.decks[tier] = shuffled2(s, Object.keys(CARDS4).filter((id) => CARDS4[id].tier === tier));
    s.market[tier] = Array.from({ length: 4 }, () => s.decks[tier].pop());
  }
  const nobles = shuffled2(s, Object.keys(NOBLES));
  s.nobles = nobles.slice(0, n + 1);
  s.unusedNobles = nobles.slice(n + 1);
  addLog(s, s.players[first].name + "\u5148\u624B\u3002\u6BCF\u56DE\u5408\u53EA\u90091\u4E2A\u4E3B\u884C\u52A8\uFF0C15\u5206\u89E6\u53D1\u6700\u540E\u4E00\u8F6E\u3002");
  assertState(s);
  return s;
}
function netCost(p, card) {
  const b = bonuses(p);
  return Object.fromEntries(COLORS.map((c3) => [c3, Math.max(0, card.cost[c3] - b[c3])]));
}
function payment(p, card) {
  const need2 = netCost(p, card), pay2 = emptyTokens();
  for (const c3 of COLORS) {
    pay2[c3] = Math.min(p.tokens[c3], need2[c3]);
    pay2.gold += need2[c3] - pay2[c3];
  }
  return pay2.gold <= p.tokens.gold ? pay2 : null;
}
function canBuy(p, card) {
  return !!payment(p, card);
}
function eligibleNobles(s, p) {
  const b = bonuses(p);
  return s.nobles.filter((id) => COLORS.every((c3) => b[c3] >= NOBLES[id].need[c3]));
}
function combinations(values3, n) {
  const out = [];
  function walk(start, chosen) {
    if (chosen.length === n) {
      out.push(chosen);
      return;
    }
    for (let i = start; i <= values3.length - (n - chosen.length); i++) walk(i + 1, [...chosen, values3[i]]);
  }
  walk(0, []);
  return out;
}
function legalActions(s, id) {
  if (actorId(s) !== id) return [];
  const p = player6(s, id);
  if (s.pending?.kind === "return") return [{ type: "return", count: s.pending.count }];
  if (s.pending?.kind === "noble") return s.pending.choices.map((noble) => ({ type: "noble", noble }));
  const out = [], available = COLORS.filter((c3) => s.bank[c3] > 0), n = Math.min(3, available.length);
  if (n) for (const colors of combinations(available, n)) out.push({ type: "take", colors });
  for (const color of COLORS) if (s.bank[color] >= 4) out.push({ type: "double", color });
  for (const tier of [1, 2, 3]) {
    for (const card of s.market[tier].filter(Boolean)) {
      if (canBuy(p, CARDS4[card])) out.push({ type: "buy", card, pay: payment(p, CARDS4[card]) });
      if (p.reserved.length < RESERVE_LIMIT) out.push({ type: "reserve", card });
    }
    if (p.reserved.length < RESERVE_LIMIT && (s.decks?.[tier]?.length ?? s.deckCounts?.[tier]) > 0) out.push({ type: "reserveBlind", tier });
  }
  for (const r of p.reserved) if (r.card && canBuy(p, CARDS4[r.card])) out.push({ type: "buy", card: r.card, pay: payment(p, CARDS4[r.card]) });
  if (!out.length) out.push({ type: "pass" });
  return out;
}
function finish2(s, reason) {
  s.phase = "finished";
  s.finishReason = reason;
  s.pending = null;
  s.winners = [];
  if (reason === "target") {
    const best = Math.max(...s.players.map(score3)), tied = s.players.filter((p) => score3(p) === best), fewest = Math.min(...tied.map((p) => p.cards.length));
    s.winners = tied.filter((p) => p.cards.length === fewest).map((p) => p.id);
    addLog(s, "\u7EC8\u5C40\u7ED3\u7B97\uFF1A" + s.winners.map((id) => player6(s, id).name).join("\u3001") + (s.winners.length > 1 ? "\u5171\u540C\u83B7\u80DC\u3002" : "\u83B7\u80DC\u3002"));
  } else addLog(s, reason === "stalled" ? "\u5168\u684C\u5747\u65E0\u5408\u6CD5\u4E3B\u884C\u52A8\uFF0C\u5B89\u5168\u6D41\u5C40\uFF0C\u4E0D\u6309\u6700\u9AD8\u5206\u5224\u80DC\u3002" : "\u8FBE\u5230\u5B89\u5168\u56DE\u5408\u4E0A\u9650\uFF0C\u672A\u5224\u6B63\u5F0F\u80DC\u8D1F\u3002");
}
function completeTurn(s) {
  const p = s.players[s.active];
  if (score3(p) >= TARGET && s.finalRound === null) {
    s.finalRound = s.round;
    s.trigger = p.id;
    addLog(s, p.name + "\u8FBE\u5230" + score3(p) + "\u5206\uFF0C\u89E6\u53D1\u6700\u540E\u4E00\u8F6E\uFF1B\u6240\u6709\u4EBA\u5B8C\u6210\u76F8\u540C\u56DE\u5408\u6570\u540E\u7ED3\u7B97\u3002");
  }
  s.turnCount++;
  if (s.turnCount % s.players.length === 0 && s.finalRound !== null) return finish2(s, "target");
  if (s.passes >= s.players.length) return finish2(s, "stalled");
  if (s.turnCount >= 600) return finish2(s, "safety");
  s.active = (s.active + 1) % s.players.length;
  s.round = 1 + Math.floor(s.turnCount / s.players.length);
}
function awardNoble(s, id) {
  const p = s.players[s.active], i = s.nobles.indexOf(id);
  check8(i >= 0, "\u8D35\u65CF\u5DF2\u79BB\u5F00");
  s.nobles.splice(i, 1);
  p.nobles.push(id);
  addLog(s, p.name + "\u8FCE\u6765" + NOBLES[id].name + "\uFF0C\u83B7\u5F973\u5206\u3002");
  s.pending = null;
  completeTurn(s);
}
function checkNoble(s) {
  const p = s.players[s.active], choices = eligibleNobles(s, p);
  if (choices.length === 1) awardNoble(s, choices[0]);
  else if (choices.length > 1) s.pending = { kind: "noble", id: p.id, choices };
  else completeTurn(s);
}
function afterAction(s) {
  const p = s.players[s.active];
  if (total3(p.tokens) > TOKEN_LIMIT) s.pending = { kind: "return", id: p.id, count: total3(p.tokens) - TOKEN_LIMIT };
  else checkNoble(s);
}
function removeMarket(s, id) {
  for (const tier of [1, 2, 3]) {
    const i = s.market[tier].indexOf(id);
    if (i >= 0) {
      s.market[tier][i] = s.decks[tier].pop() || null;
      return true;
    }
  }
  return false;
}
function validCounts(x) {
  return x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every((c3) => ALL_COLORS.includes(c3)) && ALL_COLORS.every((c3) => Number.isSafeInteger(x[c3] ?? 0) && (x[c3] ?? 0) >= 0);
}
function act(input, id, a) {
  assertState(input);
  check8(actorId(input) === id, "\u8BF7\u7B49\u5F85\u81EA\u5DF1\u7684\u56DE\u5408\u6216\u9009\u62E9");
  check8(a && typeof a === "object", "\u884C\u52A8\u683C\u5F0F\u9519\u8BEF");
  const s = clone(input), p = player6(s, id);
  if (s.pending?.kind === "return") {
    check8(a.type === "return" && validCounts(a.tokens), "\u8BF7\u9009\u62E9\u9000\u56DE\u7684\u5B9D\u77F3");
    const counts = { ...emptyTokens(), ...a.tokens };
    check8(total3(counts) === s.pending.count, "\u5FC5\u987B\u6070\u597D\u9000\u56DE" + s.pending.count + "\u679A");
    check8(ALL_COLORS.every((c3) => counts[c3] <= p.tokens[c3]), "\u4E0D\u80FD\u9000\u56DE\u6CA1\u6709\u7684\u5B9D\u77F3");
    for (const c3 of ALL_COLORS) {
      p.tokens[c3] -= counts[c3];
      s.bank[c3] += counts[c3];
    }
    addLog(s, p.name + "\u9000\u56DE" + total3(counts) + "\u679A\uFF0C\u4FDD\u755910\u679A\u3002");
    s.pending = null;
    checkNoble(s);
    assertState(s);
    return s;
  }
  if (s.pending?.kind === "noble") {
    check8(a.type === "noble" && s.pending.choices.includes(a.noble), "\u8BF7\u9009\u62E9\u53EF\u62DC\u8BBF\u7684\u8D35\u65CF");
    awardNoble(s, a.noble);
    assertState(s);
    return s;
  }
  const options = legalActions(s, id);
  let chosen;
  if (a.type === "buy") chosen = options.find((x) => x.type === "buy" && x.card === a.card);
  else if (a.type === "take") chosen = options.find((x) => x.type === "take" && Array.isArray(a.colors) && new Set(a.colors).size === a.colors.length && JSON.stringify([...x.colors].sort()) === JSON.stringify([...a.colors].sort()));
  else chosen = options.find((x) => x.type === a.type && x.card === a.card && x.color === a.color && x.tier === a.tier);
  check8(chosen, "\u5F53\u524D\u4E0D\u80FD\u6267\u884C\u8FD9\u4E2A\u884C\u52A8");
  s.passes = a.type === "pass" ? s.passes + 1 : 0;
  if (a.type === "take" || a.type === "double") {
    const colors = a.type === "double" ? [a.color, a.color] : chosen.colors;
    for (const c3 of colors) {
      s.bank[c3]--;
      p.tokens[c3]++;
    }
    addLog(s, p.name + "\u62FF\u53D6" + colors.map((c3) => LABELS2[c3]).join("\u3001") + "\u3002");
  } else if (a.type === "reserve" || a.type === "reserveBlind") {
    const card = a.type === "reserve" ? a.card : s.decks[a.tier].pop();
    check8(card, "\u8BE5\u5C42\u724C\u5806\u5DF2\u7A7A");
    if (a.type === "reserve") check8(removeMarket(s, card), "\u660E\u724C\u5DF2\u4E0D\u5728\u684C\u4E0A");
    p.reserved.push({ card, hidden: a.type === "reserveBlind", tier: CARDS4[card].tier });
    const gold = s.bank.gold > 0;
    if (gold) {
      s.bank.gold--;
      p.tokens.gold++;
    }
    addLog(s, p.name + (a.type === "reserveBlind" ? "\u76F2\u9884\u7559\u4E86\u7B2C" + a.tier + "\u5C421\u5F20\u724C\uFF08\u4EC5\u672C\u4EBA\u53EF\u89C1\uFF09" : "\u9884\u7559\u4E86\u7B2C" + CARDS4[card].tier + "\u5C42" + LABELS2[CARDS4[card].color] + "\u724C " + card) + (gold ? "\uFF0C\u62FF\u53D61\u679A\u9EC4\u91D1\u3002" : "\uFF1B\u9EC4\u91D1\u5DF2\u7A7A\uFF0C\u4ECD\u53EF\u9884\u7559\u3002"));
  } else if (a.type === "buy") {
    const card = CARDS4[a.card], pay2 = a.pay === void 0 ? chosen.pay : a.pay, need2 = netCost(p, card);
    check8(validCounts(pay2), "\u652F\u4ED8\u683C\u5F0F\u9519\u8BEF");
    const counts = { ...emptyTokens(), ...pay2 };
    check8(ALL_COLORS.every((c3) => counts[c3] <= p.tokens[c3]), "\u5B9D\u77F3\u4E0D\u8DB3");
    check8(COLORS.every((c3) => counts[c3] <= need2[c3]) && counts.gold === COLORS.reduce((n, c3) => n + need2[c3] - counts[c3], 0), "\u652F\u4ED8\u987B\u6070\u597D\u6EE1\u8DB3\u6298\u6263\u540E\u7684\u8D39\u7528");
    const reserved = p.reserved.findIndex((r) => r.card === a.card);
    if (reserved >= 0) p.reserved.splice(reserved, 1);
    else check8(removeMarket(s, a.card), "\u4E0D\u80FD\u8D2D\u4E70\u522B\u4EBA\u7684\u9884\u7559\u724C");
    for (const c3 of ALL_COLORS) {
      p.tokens[c3] -= counts[c3];
      s.bank[c3] += counts[c3];
    }
    p.cards.push(a.card);
    addLog(s, p.name + "\u8D2D\u5165" + a.card + "\uFF0C\u6C38\u4E45\u589E\u52A01\u4E2A" + LABELS2[card.color] + "\u6298\u6263" + (card.points ? "\uFF0C\u83B7\u5F97" + card.points + "\u5206" : "") + "\u3002");
  } else addLog(s, p.name + "\u6CA1\u6709\u5408\u6CD5\u4E3B\u884C\u52A8\uFF0C\u8DF3\u8FC7\u672C\u56DE\u5408\u3002");
  afterAction(s);
  assertState(s);
  return s;
}
function viewFor3(s, id) {
  return { version: s.version, phase: s.phase, active: s.active, first: s.first, turnCount: s.turnCount, round: s.round, pending: clone(s.pending), finalRound: s.finalRound, trigger: s.trigger, finishReason: s.finishReason, winners: [...s.winners], bank: clone(s.bank), market: clone(s.market), deckCounts: Object.fromEntries([1, 2, 3].map((t3) => [t3, s.decks[t3].length])), nobles: [...s.nobles], log: clone(s.log), players: s.players.map((p) => ({ id: p.id, name: p.name, ai: p.ai, tokens: clone(p.tokens), cards: [...p.cards], bonuses: bonuses(p), score: score3(p), nobles: [...p.nobles], reserved: p.reserved.map((r) => ({ tier: r.tier, hidden: r.hidden, ...p.id === id || !r.hidden ? { card: r.card } : {} })) })) };
}
function assertState(s) {
  check8(s?.version === VERSION && Array.isArray(s.players) && s.players.length >= 2 && s.players.length <= 4, "\u4E0D\u662F\u517C\u5BB9\u7684\u7480\u74A8\u5B9D\u77F3\u5B58\u6863");
  check8(["playing", "finished"].includes(s.phase) && Number.isInteger(s.active) && s.active >= 0 && s.active < s.players.length, "\u56DE\u5408\u72B6\u6001\u65E0\u6548");
  check8(Number.isSafeInteger(s.turnCount) && s.turnCount >= 0 && s.round === 1 + Math.floor(Math.max(0, s.phase === "finished" ? s.turnCount - 1 : s.turnCount) / s.players.length), "\u8F6E\u6570\u65E0\u6548");
  check8(Number.isInteger(s.first) && s.first >= 0 && s.first < s.players.length && s.active === (s.first + (s.phase === "finished" ? s.turnCount - 1 : s.turnCount)) % s.players.length, "\u987A\u4F4D\u65E0\u6548");
  const cards2 = [], nobles = [...s.nobles, ...s.unusedNobles], n = s.players.length, expected = { 2: 4, 3: 5, 4: 7 }[n];
  check8(validCounts(s.bank), "\u4F9B\u5E94\u6C60\u65E0\u6548");
  for (const c3 of ALL_COLORS) check8(s.initialSupply[c3] === (c3 === "gold" ? 5 : expected), "\u5B9D\u77F3\u603B\u91CF\u65E0\u6548");
  for (const tier of [1, 2, 3]) {
    check8(Array.isArray(s.decks[tier]) && s.market[tier].length === 4, "\u724C\u5C42\u65E0\u6548");
    for (const id of [...s.decks[tier], ...s.market[tier].filter(Boolean)]) check8(CARDS4[id]?.tier === tier, "\u53D1\u5C55\u724C\u5C42\u7EA7\u4E0D\u7B26");
    cards2.push(...s.decks[tier], ...s.market[tier].filter(Boolean));
  }
  s.players.forEach((p, i) => {
    check8(p.id === "p" + i && validCounts(p.tokens) && typeof p.ai === "boolean" && p.reserved.length <= RESERVE_LIMIT, "\u73A9\u5BB6\u72B6\u6001\u65E0\u6548");
    check8(total3(p.tokens) <= TOKEN_LIMIT || s.pending?.kind === "return" && s.pending.id === p.id, "\u8D85\u9650\u5B9D\u77F3\u987B\u7B49\u5F85\u9000\u56DE");
    for (const r of p.reserved) check8(CARDS4[r.card]?.tier === r.tier && typeof r.hidden === "boolean", "\u9884\u7559\u72B6\u6001\u65E0\u6548");
    cards2.push(...p.cards, ...p.reserved.map((r) => r.card));
    nobles.push(...p.nobles);
  });
  check8(cards2.length === 90 && new Set(cards2).size === 90 && cards2.every((id) => CARDS4[id]), "\u53D1\u5C55\u724C\u4E0D\u5B88\u6052");
  check8(nobles.length === 10 && new Set(nobles).size === 10 && nobles.every((id) => NOBLES[id]), "\u8D35\u65CF\u4E0D\u5B88\u6052");
  for (const c3 of ALL_COLORS) check8(s.bank[c3] + s.players.reduce((sum5, p) => sum5 + p.tokens[c3], 0) === s.initialSupply[c3], "\u5B9D\u77F3\u4E0D\u5B88\u6052");
  if (s.pending) {
    check8(s.phase === "playing" && s.pending.id === s.players[s.active].id, "\u9009\u62E9\u8005\u65E0\u6548");
    check8(["noble", "return"].includes(s.pending.kind), "\u5F85\u9009\u72B6\u6001\u65E0\u6548");
    if (s.pending.kind === "return") check8(s.pending.count === total3(s.players[s.active].tokens) - 10 && s.pending.count > 0, "\u9000\u56DE\u6570\u91CF\u65E0\u6548");
    else check8(s.pending.choices.length > 1 && s.pending.choices.every((id) => eligibleNobles(s, s.players[s.active]).includes(id)), "\u8D35\u65CF\u9009\u62E9\u65E0\u6548");
  }
  if (s.phase === "finished") {
    check8(["target", "stalled", "safety"].includes(s.finishReason), "\u7ED3\u675F\u539F\u56E0\u65E0\u6548");
    if (s.finishReason === "target") {
      check8(s.finalRound !== null && s.turnCount % n === 0 && s.players.some((p) => score3(p) >= TARGET), "\u7EC8\u5C40\u987B\u8865\u9F50\u672C\u8F6E");
      const best = Math.max(...s.players.map(score3)), min = Math.min(...s.players.filter((p) => score3(p) === best).map((p) => p.cards.length)), w = s.players.filter((p) => score3(p) === best && p.cards.length === min).map((p) => p.id);
      check8(JSON.stringify(w) === JSON.stringify(s.winners), "\u5E73\u5206\u7ED3\u7B97\u65E0\u6548");
    } else check8(s.winners.length === 0, "\u5B89\u5168\u7ED3\u675F\u4E0D\u662F\u6B63\u5F0F\u83B7\u80DC");
  }
  return true;
}
function botAction(v, id) {
  const p = player6(v, id), options = legalActions(v, id);
  check8(options.length, "\u6CA1\u6709\u7535\u8111\u884C\u52A8");
  function desire(card) {
    const need3 = netCost(p, card), missing = COLORS.reduce((n, c3) => n + Math.max(0, need3[c3] - p.tokens[c3]), 0);
    const b = bonuses(p), noble = Math.max(0, ...v.nobles.map((n) => {
      const need4 = NOBLES[n].need;
      return need4[card.color] > b[card.color] ? 2 / (1 + COLORS.reduce((sum5, c3) => sum5 + Math.max(0, need4[c3] - b[c3]), 0)) : 0;
    }));
    return card.points * 2.7 + 4 / (1 + COLORS.reduce((n, c3) => n + need3[c3], 0)) + noble + Math.max(0, 3 - b[card.color]) * 0.7 - missing * 0.7;
  }
  if (v.pending?.kind === "return") {
    const keep = { ...p.tokens }, tokens = emptyTokens(), targets2 = [...p.reserved.map((r) => r.card), ...Object.values(v.market).flat()].filter(Boolean).map((id2) => CARDS4[id2]).sort((a, b) => desire(b) - desire(a)).slice(0, 2), needs4 = Object.fromEntries(COLORS.map((c3) => [c3, Math.max(0, ...targets2.map((card) => netCost(p, card)[c3]))]));
    for (let i = 0; i < v.pending.count; i++) {
      const color = [...ALL_COLORS].filter((c3) => keep[c3] > 0).sort((a, b) => (a === "gold" ? 100 : needs4[a] - keep[a]) - (b === "gold" ? 100 : needs4[b] - keep[b]))[0];
      tokens[color]++;
      keep[color]--;
    }
    return { type: "return", tokens };
  }
  if (v.pending?.kind === "noble") return options[0];
  const buy = options.filter((a) => a.type === "buy");
  if (buy.length) return buy.reduce((a, b) => desire(CARDS4[b.card]) + (score3(p) + CARDS4[b.card].points >= 15 ? 100 : 0) > desire(CARDS4[a.card]) + (score3(p) + CARDS4[a.card].points >= 15 ? 100 : 0) ? b : a);
  const targets = [...p.reserved.map((r) => r.card), ...Object.values(v.market).flat()].filter(Boolean).map((id2) => CARDS4[id2]).sort((a, b) => desire(b) - desire(a));
  const target = targets[0], need2 = target ? netCost(p, target) : Object.fromEntries(COLORS.map((c3) => [c3, 1]));
  function value2(a) {
    if (a.type === "take" || a.type === "double") {
      const cs = a.type === "take" ? a.colors : [a.color, a.color], gained = emptyTokens();
      for (const c3 of cs) gained[c3]++;
      return COLORS.reduce((n, c3) => n + Math.min(gained[c3], Math.max(0, need2[c3] - p.tokens[c3])) * 4, 0) + cs.length * 0.3 - Math.max(0, total3(p.tokens) + cs.length - 10) * 2;
    }
    if (a.type === "reserve") {
      const card = CARDS4[a.card], cost = netCost(p, card), gap = COLORS.reduce((n, c3) => n + Math.max(0, cost[c3] - p.tokens[c3]), 0);
      return (v.bank.gold > 0 ? 4 : 0) + card.points * 0.2 + (gap <= p.tokens.gold + 1 ? 5 : 0) - p.reserved.length * 2;
    }
    return -100;
  }
  return options.reduce((a, b) => value2(b) > value2(a) ? b : a);
}

// public/splendor/trained-base3.mjs
var PROFILES = Object.freeze([
  { id: "goal-tempo", point: 2.7, engine: 0.7, noble: 1, missing: 0.7, race: 10 },
  { id: "mature-engine", point: 2.4, engine: 1, noble: 2, missing: 0.8, race: 10 },
  { id: "public-race", point: 3.5, engine: 0.6, noble: 1.5, missing: 0.6, race: 18 },
  { id: "noble-path", point: 2.7, engine: 0.8, noble: 4, missing: 0.7, race: 12 }
].map(Object.freeze));
var cards = (v, p) => [...p.reserved.map((r) => r.card), ...Object.values(v.market).flat()].filter(Boolean).map((id) => CARDS4[id]);
function metric(v, p, card, w) {
  const need2 = netCost(p, card), bonus = bonuses(p), missing = COLORS.reduce((s, c3) => s + Math.max(0, need2[c3] - p.tokens[c3]), 0), noble = Math.max(0, ...v.nobles.map((id) => {
    const n = NOBLES[id].need, dist = COLORS.reduce((s, c3) => s + Math.max(0, n[c3] - bonus[c3]), 0);
    return n[card.color] > bonus[card.color] ? 2 / (1 + dist) : 0;
  }));
  const cost = COLORS.reduce((s, c3) => s + need2[c3], 0), nobleNow = v.nobles.some((id) => COLORS.every((c3) => bonus[c3] + (c3 === card.color ? 1 : 0) >= NOBLES[id].need[c3]));
  return { need: need2, missing, nobleNow, value: card.points * w.point + 4 / (1 + cost) + Math.max(0, 3 - bonus[card.color]) * w.engine + noble * w.noble - missing * w.missing };
}
function candidateAction(v, id, w = PROFILES[0]) {
  for (const k2 of ["decks", "rng", "seed", "entropy"]) if (Object.hasOwn(v, k2)) throw Error("Filtered observation required");
  const p = player6(v, id), options = legalActions(v, id);
  if (!options.length) throw Error("Legal public action required");
  const goals = cards(v, p).sort((a, b) => metric(v, p, b, w).value - metric(v, p, a, w).value || a.id.localeCompare(b.id));
  if (v.pending?.kind === "noble") return options[0];
  if (v.pending?.kind === "return") {
    const keep = { ...p.tokens }, tokens = emptyTokens(), needs4 = Object.fromEntries(COLORS.map((c3) => [c3, Math.max(0, ...goals.slice(0, 2).map((card) => netCost(p, card)[c3]))]));
    for (let i = 0; i < v.pending.count; i++) {
      const c3 = ALL_COLORS.filter((c4) => keep[c4] > 0).sort((a, b) => (a === "gold" ? 1e6 : needs4[a] - keep[a]) - (b === "gold" ? 1e6 : needs4[b] - keep[b]))[0];
      keep[c3]--;
      tokens[c3]++;
    }
    return { type: "return", tokens };
  }
  const buy = options.filter((a) => a.type === "buy");
  if (buy.length) {
    const value3 = (a) => {
      const c3 = CARDS4[a.card], m = metric(v, p, c3, w), points = c3.points + (m.nobleNow ? 3 : 0);
      return m.value + (m.nobleNow ? 4 : 0) + (score3(p) + points >= 15 ? 1e3 + points * 10 : 0) + (v.finalRound !== null ? points * 100 : 0);
    };
    return buy.reduce((a, b) => value3(b) > value3(a) ? b : a);
  }
  const target = goals[0], need2 = target ? netCost(p, target) : Object.fromEntries(COLORS.map((c3) => [c3, 1]));
  const threat = (card) => v.players.some((q) => q.id !== id && canBuy(q, card) && score3(q) + card.points >= 15);
  function value2(a) {
    if (a.type === "take" || a.type === "double") {
      const cs = a.type === "take" ? a.colors : [a.color, a.color], gained = emptyTokens();
      for (const c3 of cs) gained[c3]++;
      return COLORS.reduce((s, c3) => s + Math.min(gained[c3], Math.max(0, need2[c3] - p.tokens[c3])) * 4, 0) + cs.length * 0.3 - Math.max(0, total3(p.tokens) + cs.length - 10) * 2;
    }
    if (a.type === "reserve") {
      const card = CARDS4[a.card], m = metric(v, p, card, w);
      return (v.bank.gold > 0 ? 4 : 0) + card.points * 0.2 + (m.missing <= p.tokens.gold + 1 ? 5 : 0) - p.reserved.length * 2 + (threat(card) ? w.race : 0);
    }
    return -100;
  }
  return options.reduce((a, b) => value2(b) > value2(a) ? b : a);
}

// public/splendor/trained-plan3.mjs
var PROFILES2 = Object.freeze([{ id: "belief-one", samples: 1, cycles: 1, engine: 2.4 }, { id: "belief-two", samples: 2, cycles: 1, engine: 2.4 }, { id: "belief-engine", samples: 1, cycles: 2, engine: 3.2 }, { id: "belief-race", samples: 2, cycles: 2, engine: 1.8 }].map(Object.freeze));
function randomFrom(v, sample) {
  let z = 2166136261;
  for (const c3 of JSON.stringify(v)) z = Math.imul(z ^ c3.charCodeAt(0), 16777619);
  z ^= Math.imul(sample + 1, 2654435769);
  return () => {
    z ^= z << 13;
    z ^= z >>> 17;
    z ^= z << 5;
    return (z >>> 0) / 4294967296;
  };
}
function samplePublicBelief(v, id, sample = 0) {
  for (const key3 of ["decks", "rng", "seed", "entropy"]) if (Object.hasOwn(v, key3)) throw Error("Only filtered observation enters beliefs");
  const rnd = randomFrom(v, sample), s = createGame2({ players: v.players.length, seed: 1, first: v.first }), known = /* @__PURE__ */ new Set([...Object.values(v.market).flat().filter(Boolean), ...v.players.flatMap((p) => [...p.cards, ...p.reserved.map((r) => r.card).filter(Boolean)])]), pool = { 1: [], 2: [], 3: [] };
  for (const card of Object.values(CARDS4)) if (!known.has(card.id)) pool[card.tier].push(card.id);
  for (const tier of [1, 2, 3]) {
    for (let i = pool[tier].length - 1; i > 0; i--) {
      const k2 = Math.floor(rnd() * (i + 1));
      [pool[tier][i], pool[tier][k2]] = [pool[tier][k2], pool[tier][i]];
    }
  }
  Object.assign(s, structuredClone(v));
  s.players = s.players.map((p) => ({ ...p, reserved: p.reserved.map((r) => ({ ...r, card: r.card ?? pool[r.tier].pop() })) }));
  s.decks = pool;
  s.passes = 0;
  s.rng = 1;
  s.seed = 1;
  s.unusedNobles = Object.keys(NOBLES).filter((n) => !s.nobles.includes(n) && !s.players.some((p) => p.nobles.includes(n)));
  for (const tier of [1, 2, 3]) if (s.decks[tier].length !== v.deckCounts[tier]) throw Error("Belief deck mass mismatch");
  assertState(s);
  if (JSON.stringify(viewFor3(s, id)) !== JSON.stringify(v)) throw Error("Belief changed actor information");
  return s;
}
var finishTurn = (state, id, first) => {
  let s = act(state, id, first), guard = 0;
  while (s.phase === "playing" && actorId(s) === id && s.pending && guard++ < 4) s = act(s, id, candidateAction(viewFor3(s, id), id, PROFILES[0]));
  return s;
};
function utility(s, id, w) {
  const p = player6(s, id);
  if (s.phase === "finished") return s.winners.includes(id) ? 1e4 / s.winners.length : -1e4;
  const opponents = s.players.filter((q) => q.id !== id), score4 = score3(p), bonus = bonuses(p), engine = COLORS.reduce((n, c3) => n + Math.min(4, bonus[c3]), 0), noble = Math.max(0, ...s.nobles.map((n) => {
    const need2 = NOBLES[n].need;
    return COLORS.reduce((n2, c3) => n2 + Math.min(need2[c3], bonus[c3]), 0) / COLORS.reduce((n2, c3) => n2 + need2[c3], 0);
  }));
  return score4 * 14 - Math.max(...opponents.map(score3)) * 10 + engine * w.engine + noble * 3 + total3(p.tokens) * 0.2 + p.tokens.gold * 0.4;
}
function staticValue(v, id, a) {
  const p = player6(v, id);
  if (a.type === "buy") {
    const c3 = CARDS4[a.card];
    return 50 + c3.points * 10 + 1 / (1 + total3(a.pay));
  }
  if (a.type === "reserve") {
    const c3 = CARDS4[a.card], urgent = v.players.some((q) => q.id !== id && canBuy(q, c3) && score3(q) + c3.points >= 15);
    return urgent ? 100 : Math.max(0, c3.points) - 5;
  }
  if (a.type === "take") return 0.5;
  if (a.type === "double") return 0.4;
  return -100;
}
function candidateAction2(v, id, w = PROFILES2[0]) {
  for (const key3 of ["decks", "rng", "seed", "entropy"]) if (Object.hasOwn(v, key3)) throw Error("Only filtered observation enters candidate");
  if (v.pending) return candidateAction(v, id, PROFILES[0]);
  const base = candidateAction(v, id, PROFILES[0]), options = legalActions(v, id), same3 = (a, b) => JSON.stringify(a) === JSON.stringify(b), short = [base, ...options.filter((a) => !same3(a, base)).sort((a, b) => staticValue(v, id, b) - staticValue(v, id, a)).slice(0, 11)];
  const samples = Array.from({ length: w.samples }, (_, i) => samplePublicBelief(v, id, i));
  let best = base, bestValue = -Infinity;
  for (const action of short) {
    let sum5 = 0;
    for (const sample of samples) {
      let s = finishTurn(sample, id, action);
      for (let cycle = 0; cycle < w.cycles && s.phase === "playing"; cycle++) {
        let turns = 0;
        do {
          const actor2 = actorId(s);
          s = finishTurn(s, actor2, actor2 === id ? candidateAction(viewFor3(s, actor2), actor2, PROFILES[0]) : botAction(viewFor3(s, actor2), actor2));
          turns++;
        } while (s.phase === "playing" && turns < s.players.length);
      }
      sum5 += utility(s, id, w);
    }
    const value2 = sum5 / samples.length;
    if (value2 > bestValue + 1e-12) {
      best = action;
      bestValue = value2;
    }
  }
  return best;
}

// public/splendor/professional3.mjs
var SELECTED_PROFILE = Object.freeze({ "id": "belief-one", "samples": 1, "cycles": 1, "engine": 2.4 });
var professionalSplendorAction = (view5, id) => candidateAction2(view5, id, SELECTED_PROFILE);

// public/exploding-kittens/engine.mjs
var engine_exports2 = {};
__export(engine_exports2, {
  CARDS: () => CARDS5,
  TYPES: () => TYPES,
  VERSION: () => VERSION2,
  act: () => act2,
  actorId: () => actorId2,
  assertState: () => assertState2,
  botAction: () => botAction2,
  createGame: () => createGame3,
  legalActions: () => legalActions2,
  player: () => player7,
  viewFor: () => viewFor4
});
var VERSION2 = "1.0.0";
var TYPES = {
  explode: { name: "\u70B8\u5F39\u732B", count: 4, icon: "bomb", help: "\u62BD\u5230\u7ACB\u5373\u516C\u5F00\uFF1B\u6709\u62C6\u5F39\u81EA\u52A8\u4F7F\u7528\uFF0C\u5426\u5219\u51FA\u5C40\u3002" },
  defuse: { name: "\u62C6\u5F39", count: 6, icon: "shield", help: "\u81EA\u52A8\u6551\u547D\uFF0C\u518D\u7531\u4F60\u79D8\u5BC6\u9009\u62E9\u70B8\u5F39\u653E\u56DE\u7684\u4F4D\u7F6E\u3002" },
  nope: { name: "\u4E0D\u8BB8\u51FA", count: 5, icon: "nope", help: "\u6548\u679C\u7ED3\u7B97\u524D\u53CD\u5236\uFF1B\u53EF\u518D\u53CD\u5236\u53E6\u4E00\u5F20\u4E0D\u8BB8\u51FA\u3002\u4E0D\u80FD\u963B\u6B62\u70B8\u5F39\u6216\u62C6\u5F39\u3002" },
  attack: { name: "\u653B\u51FB", count: 4, icon: "attack", help: "\u4E0D\u62BD\u724C\uFF0C\u8F6C\u7ED9\u4E0B\u5BB62\u6B21\u884C\u52A8\uFF1B\u88AB\u653B\u51FB\u65F6\u518D\u51FA\uFF0C\u5269\u4F59\u6B21\u6570\u518D\u52A02\u3002" },
  skip: { name: "\u8DF3\u8FC7", count: 4, icon: "skip", help: "\u4E0D\u62BD\u724C\uFF0C\u7ED3\u675F1\u6B21\u884C\u52A8\u3002\u653B\u51FB\u503A\u52A1\u4E0D\u4F1A\u88AB\u4E00\u6B21\u5168\u90E8\u6E05\u7A7A\u3002" },
  favor: { name: "\u7D22\u8981", count: 4, icon: "favor", help: "\u6307\u5B9A\u4E00\u540D\u73A9\u5BB6\uFF0C\u7531\u5BF9\u65B9\u9009\u62E9\u7ED9\u4F601\u5F20\u724C\u3002" },
  shuffle: { name: "\u6D17\u724C", count: 4, icon: "shuffle", help: "\u968F\u673A\u91CD\u6D17\u724C\u5806\uFF0C\u65E7\u7684\u672A\u6765\u724C\u7B14\u8BB0\u5931\u6548\u3002" },
  future: { name: "\u9884\u89C1\u672A\u6765", count: 5, icon: "future", help: "\u53EA\u6709\u4F60\u770B\u5230\u9876\u90E83\u5F20\uFF0C\u987A\u5E8F\u4E0D\u53D8\uFF1B\u672C\u9875\u4F1A\u66FF\u4F60\u8BB0\u4F4F\u3002" },
  taco: { name: "\u5377\u997C\u732B", count: 4, icon: "taco", help: "\u732B\u724C\u4E0D\u80FD\u5355\u51FA\uFF1B\u540C\u540D2\u5F20\u968F\u673A\u50771\u5F20\uFF0C\u540C\u540D3\u5F20\u70B9\u540D\u7D22\u53D6\u3002" },
  melon: { name: "\u897F\u74DC\u732B", count: 4, icon: "melon", help: "\u732B\u724C\u4E0D\u80FD\u5355\u51FA\uFF1B\u4E5F\u53EF\u4EE5\u4FDD\u7559\uFF0C\u4F5C\u4E3A\u88AB\u7D22\u8981\u65F6\u7ED9\u51FA\u7684\u724C\u3002" },
  potato: { name: "\u571F\u8C46\u732B", count: 4, icon: "potato", help: "\u51D1\u9F50\u540C\u540D\u732B\u724C\u65F6\uFF0C\u754C\u9762\u76F4\u63A5\u63D0\u4F9B\u7EC4\u5408\u6309\u94AE\u3002" },
  rainbow: { name: "\u5F69\u8679\u732B", count: 4, icon: "rainbow", help: "\u540C\u540D2\u5F20\u968F\u673A\u5077\u724C\uFF1B\u540C\u540D3\u5F20\u6307\u5B9A\u8981\u54EA\u79CD\u724C\u3002" },
  beard: { name: "\u80E1\u5B50\u732B", count: 4, icon: "beard", help: "\u666E\u901A\u732B\u724C\u6CA1\u6709\u5355\u72EC\u6548\u679C\u3002\u7EC4\u5408\u4E0D\u518D\u53E0\u52A0\u5361\u724C\u539F\u672C\u6548\u679C\u3002" }
};
var CARDS5 = Object.fromEntries(Object.entries(TYPES).flatMap(([type2, c3]) => Array.from({ length: c3.count }, (_, i) => {
  const id = type2 + "-" + i;
  return [id, { id, type: type2, ...c3 }];
})));
var clone2 = (x) => structuredClone(x);
var check9 = (ok, message) => {
  if (!ok) throw Error(message);
};
var player7 = (s, id) => s.players.find((p) => p.id === id);
var type = (id) => CARDS5[id]?.type;
var alive = (s) => s.players.filter((p) => p.alive);
function random9(s) {
  if (s.entropy?.length) return s.entropy.pop() / 4294967296;
  s.rng = Math.imul(s.rng, 1664525) + 1013904223 >>> 0;
  return s.rng / 4294967296;
}
function shuffle3(s, items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random9(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function log5(s, text, kind = "play") {
  s.eventSeq++;
  s.log.push({ seq: s.eventSeq, turn: s.turnCount + 1, text, kind });
  if (s.log.length > 100) s.log.shift();
}
function privateCard(s, id, card, kind) {
  s.privateEvents[id] = { seq: s.eventSeq, card, kind };
}
function nextIndex(s) {
  let i = s.active;
  do {
    i = (i + 1) % s.players.length;
  } while (!s.players[i].alive);
  return i;
}
function finishTurn2(s) {
  s.turnCount++;
  s.turnsDue--;
  if (s.turnsDue <= 0) {
    s.active = nextIndex(s);
    s.turnsDue = 1;
    s.attacked = false;
  }
}
function winner(s) {
  const a = alive(s);
  if (a.length === 1) {
    s.phase = "finished";
    s.winners = [a[0].id];
    s.pending = null;
    log5(s, a[0].name + "\u662F\u6700\u540E\u5E78\u5B58\u7684\u732B\u54AA\uFF0C\u8D62\u5F97\u672C\u5C40\u3002", "win");
    return true;
  }
  return false;
}
function invalidate(s) {
  for (const p of s.players) s.knowledge[p.id] = { top: [], bombIndex: null };
}
function shiftKnowledge(s, card) {
  for (const p of s.players) {
    const k2 = s.knowledge[p.id];
    if (k2.top.length) {
      if (k2.top[0] === card) k2.top.shift();
      else k2.top = [];
    }
    if (k2.bombIndex !== null) k2.bombIndex = k2.bombIndex > 0 ? k2.bombIndex - 1 : null;
  }
}
function createGame3({ players = 2, name = "\u4F60", seed: seed2 = Date.now(), first = 0, seats, entropy: entropy2 } = {}) {
  const n = seats?.length ?? Number(players);
  check9(Number.isInteger(n) && n >= 2 && n <= 5, "\u57FA\u7840\u7248\u652F\u63012\u20135\u4EBA");
  check9(Number.isInteger(first) && first >= 0 && first < n, "\u5148\u624B\u5E2D\u4F4D\u65E0\u6548");
  const s = { version: VERSION2, rng: Number(seed2) >>> 0, seed: Number(seed2) >>> 0, ...entropy2 ? { entropy: [...entropy2] } : {}, phase: "playing", active: first, first, turnsDue: 1, attacked: false, turnCount: 0, eventSeq: 0, pending: null, winners: [], deck: [], discard: [], unused: [], knowledge: {}, privateEvents: {}, players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: String(seats?.[i]?.name ?? (i ? ["\u4F60", "\u8C46\u5305", "\u6A58\u5B50", "\u963F\u72F8", "\u56E2\u5B50"][i] : name)).slice(0, 24), ai: seats ? !!seats[i].ai : i !== 0, alive: true, hand: ["defuse-" + i] })), log: [] };
  let ordinary = shuffle3(s, Object.keys(CARDS5).filter((id) => !["explode", "defuse"].includes(type(id))));
  for (const p of s.players) p.hand.push(...ordinary.splice(0, 7));
  const extras = n <= 3 ? 2 : 6 - n;
  s.deck = shuffle3(s, [...ordinary, ...Array.from({ length: extras }, (_, i) => "defuse-" + (n + i)), ...Array.from({ length: n - 1 }, (_, i) => "explode-" + i)]);
  s.unused = Object.keys(CARDS5).filter((id) => !s.deck.includes(id) && !s.players.some((p) => p.hand.includes(id)));
  invalidate(s);
  log5(s, s.players[first].name + "\u5148\u624B\uFF1B\u53EF\u8FDE\u7EED\u51FA\u724C\uFF0C\u62BD1\u5F20\u7ED3\u675F1\u6B21\u884C\u52A8\u3002", "start");
  assertState2(s);
  return s;
}
var waiting = (s) => s.pending?.kind !== "reaction" ? [] : s.pending.canRespond !== void 0 ? s.pending.canRespond ? s.players.filter((p) => p.hand).map((p) => p.id) : [] : s.players.filter((p) => p.alive && p.hand.some((id) => type(id) === "nope") && !s.pending.passed.includes(p.id)).map((p) => p.id);
function actorId2(s) {
  if (s.phase !== "playing") return null;
  if (s.pending?.kind === "reaction") return waiting(s)[0] ?? s.pending.actor;
  if (s.pending) return s.pending.id;
  return s.players[s.active].id;
}
function legalActions2(s, id) {
  const p = player7(s, id);
  if (!p?.alive || s.phase !== "playing") return [];
  if (s.pending?.kind === "reaction") return waiting(s).includes(id) ? [{ type: "pass" }, ...p.hand.filter((c3) => type(c3) === "nope").map((card) => ({ type: "nope", card }))] : [];
  if (s.pending) return s.pending.id !== id ? [] : s.pending.kind === "give" ? p.hand.map((card) => ({ type: "give", card })) : Array.from({ length: (s.deck?.length ?? s.deckCount) + 1 }, (_, position) => ({ type: "insert", position }));
  if (s.players[s.active].id !== id) return [];
  const out = [{ type: "draw" }], groups = {};
  for (const card of p.hand) (groups[type(card)] ??= []).push(card);
  const targets = s.players.filter((x) => x.alive && x.id !== id && (x.hand?.length ?? x.handCount) > 0);
  for (const [t3, cards2] of Object.entries(groups)) {
    if (["skip", "attack", "shuffle", "future"].includes(t3)) out.push({ type: "play", card: cards2[0] });
    if (t3 === "favor") for (const target of targets) out.push({ type: "play", card: cards2[0], target: target.id });
    if (t3 !== "explode" && cards2.length >= 2) for (const target of targets) out.push({ type: "pair", cards: cards2.slice(0, 2), target: target.id });
    if (t3 !== "explode" && cards2.length >= 3) for (const target of targets) for (const ask of Object.keys(TYPES).filter((t4) => t4 !== "explode")) out.push({ type: "triple", cards: cards2.slice(0, 3), target: target.id, ask });
  }
  return out;
}
function removeHand(s, id, cards2) {
  const p = player7(s, id);
  check9(new Set(cards2).size === cards2.length && cards2.every((c3) => p.hand.includes(c3)), "\u4E0D\u80FD\u4F7F\u7528\u4E0D\u5728\u624B\u4E2D\u7684\u724C");
  for (const c3 of cards2) p.hand.splice(p.hand.indexOf(c3), 1);
  s.discard.push(...cards2);
}
function effect(s, e) {
  const p = player7(s, e.actor), target = e.target ? player7(s, e.target) : null;
  if (e.kind === "skip") {
    log5(s, p.name + "\u8DF3\u8FC71\u6B21\u884C\u52A8\uFF0C\u4E0D\u7528\u62BD\u724C\u3002", "skip");
    finishTurn2(s);
  } else if (e.kind === "attack") {
    const due = s.attacked ? s.turnsDue + 2 : 2;
    s.turnCount++;
    s.active = nextIndex(s);
    s.turnsDue = due;
    s.attacked = true;
    log5(s, p.name + "\u8F6C\u79FB\u653B\u51FB\uFF1B" + s.players[s.active].name + "\u9700\u5B8C\u6210" + due + "\u6B21\u884C\u52A8\u3002", "attack");
  } else if (e.kind === "shuffle") {
    s.deck = shuffle3(s, s.deck);
    invalidate(s);
    log5(s, p.name + "\u6D17\u4E86\u724C\uFF0C\u6240\u6709\u65E7\u724C\u5E8F\u7B14\u8BB0\u5931\u6548\u3002", "shuffle");
  } else if (e.kind === "future") {
    s.knowledge[p.id].top = s.deck.slice(0, 3);
    log5(s, p.name + "\u79D8\u5BC6\u67E5\u770B\u9876\u90E8\u6700\u591A3\u5F20\u724C\u3002", "future");
  } else if (e.kind === "favor") {
    if (target.hand.length) {
      s.pending = { kind: "give", id: target.id, to: p.id };
      log5(s, target.name + "\u9700\u8981\u4EB2\u81EA\u9009\u62E9\u7ED9" + p.name + "\u54EA\u5F20\u724C\u3002", "favor");
    } else log5(s, target.name + "\u6CA1\u6709\u53EF\u7ED9\u51FA\u7684\u724C\u3002", "favor");
  } else if (e.kind === "pair") {
    if (target.hand.length) {
      const card = target.hand.splice(Math.floor(random9(s) * target.hand.length), 1)[0];
      p.hand.push(card);
      log5(s, p.name + "\u968F\u673A\u62FF\u8D70" + target.name + "\u76841\u5F20\u724C\uFF08\u8EAB\u4EFD\u4FDD\u5BC6\uFF09\u3002", "steal");
      privateCard(s, p.id, card, "steal");
    }
  } else if (e.kind === "triple") {
    const i = target.hand.findIndex((c3) => type(c3) === e.ask);
    if (i >= 0) {
      const card = target.hand.splice(i, 1)[0];
      p.hand.push(card);
      log5(s, p.name + "\u5411" + target.name + "\u70B9\u540D\u7D22\u53D6\u4E861\u5F20" + TYPES[e.ask].name + "\u3002", "steal");
      privateCard(s, p.id, card, "steal");
    } else log5(s, target.name + "\u6CA1\u6709\u88AB\u70B9\u540D\u7684" + TYPES[e.ask].name + "\uFF0C\u6B64\u6B21\u6CA1\u6709\u62FF\u5230\u724C\u3002", "miss");
  }
}
function resolveReaction(s) {
  const q = s.pending;
  s.pending = null;
  if (q.nopeCount % 2) log5(s, "\u53CD\u5236\u751F\u6548\uFF1B\u539F\u884C\u52A8\u53D6\u6D88\uFF0C\u51FA\u8FC7\u7684\u724C\u4E0D\u8FD4\u8FD8\u3002", "nope");
  else effect(s, q.effect);
}
function beginEffect(s, e) {
  const q = { kind: "reaction", actor: e.actor, effect: e, nopeCount: 0, passed: [e.actor], serial: s.eventSeq };
  s.pending = q;
  if (!waiting(s).length) resolveReaction(s);
}
function act2(input, id, a) {
  assertState2(input);
  check9(a && typeof a === "object" && !Array.isArray(a), "\u884C\u52A8\u683C\u5F0F\u9519\u8BEF");
  const p0 = player7(input, id);
  check9(p0?.alive && input.phase === "playing", "\u672C\u5E2D\u4F4D\u4E0D\u80FD\u884C\u52A8");
  const s = clone2(input), p = player7(s, id), q = s.pending;
  if (q?.kind === "reaction") {
    check9(waiting(s).includes(id), "\u8BF7\u7B49\u5F85\u5F53\u524D\u53CD\u5236\u7ED3\u7B97");
    check9(["pass", "nope"].includes(a.type), "\u73B0\u5728\u53EA\u80FD\u53CD\u5236\u6216\u653E\u884C");
    if (a.type === "pass") q.passed.push(id);
    else {
      check9(type(a.card) === "nope", "\u9700\u8981\u4E0D\u8BB8\u51FA\u724C");
      removeHand(s, id, [a.card]);
      q.nopeCount++;
      q.passed = [];
      log5(s, p.name + "\u6253\u51FA\u4E0D\u8BB8\u51FA\uFF0C\u5F53\u524D\u6548\u679C" + (q.nopeCount % 2 ? "\u5C06\u88AB\u53D6\u6D88" : "\u6062\u590D\u751F\u6548") + "\u3002", "nope");
      q.serial = s.eventSeq;
    }
    if (!waiting(s).length) resolveReaction(s);
    assertState2(s);
    return s;
  }
  if (q) {
    check9(q.id === id, "\u8BF7\u7B49\u5F85\u6307\u5B9A\u73A9\u5BB6\u9009\u62E9");
    if (q.kind === "give") {
      check9(a.type === "give" && p.hand.includes(a.card), "\u8BF7\u9009\u62E9\u81EA\u5DF1\u7684\u4E00\u5F20\u724C");
      p.hand.splice(p.hand.indexOf(a.card), 1);
      player7(s, q.to).hand.push(a.card);
      s.pending = null;
      log5(s, p.name + "\u7ED9\u51FA\u4E861\u5F20\u724C\uFF08\u8EAB\u4EFD\u4FDD\u5BC6\uFF09\u3002", "give");
      privateCard(s, q.to, a.card, "give");
    } else {
      check9(a.type === "insert", "\u8BF7\u9009\u62E9\u70B8\u5F39\u653E\u56DE\u4F4D\u7F6E");
      const position = a.position === "random" ? Math.floor(random9(s) * (s.deck.length + 1)) : a.position;
      check9(Number.isInteger(position) && position >= 0 && position <= s.deck.length, "\u4F4D\u7F6E\u5FC5\u987B\u5728\u724C\u5806\u9876\u90E8\u81F3\u5E95\u90E8\u4E4B\u95F4");
      const ownTop = [...s.knowledge[id].top];
      invalidate(s);
      s.deck.splice(position, 0, q.card);
      s.knowledge[id].bombIndex = position;
      if (ownTop.length) {
        if (position <= ownTop.length) ownTop.splice(position, 0, q.card);
        s.knowledge[id].top = ownTop.slice(0, 3);
      }
      s.pending = null;
      log5(s, p.name + "\u79D8\u5BC6\u653E\u56DE\u70B8\u5F39\uFF1B\u5176\u4ED6\u4EBA\u4E0D\u77E5\u9053\u4F4D\u7F6E\u3002", "defuse");
      finishTurn2(s);
    }
    assertState2(s);
    return s;
  }
  check9(s.players[s.active].id === id, "\u8FD8\u6CA1\u8F6E\u5230\u4F60");
  if (a.type === "draw") {
    check9(s.deck.length > 0, "\u724C\u5806\u5DF2\u7A7A");
    const card = s.deck.shift();
    shiftKnowledge(s, card);
    if (type(card) === "explode") {
      const defuse = p.hand.find((c3) => type(c3) === "defuse");
      if (defuse) {
        removeHand(s, id, [defuse]);
        s.pending = { kind: "insert", id, card };
        log5(s, p.name + "\u62BD\u5230\u70B8\u5F39\uFF0C\u5DF2\u81EA\u52A8\u4F7F\u7528\u62C6\u5F39\u3002\u8BF7\u79D8\u5BC6\u653E\u56DE\u70B8\u5F39\u3002", "defuse");
      } else {
        p.alive = false;
        s.discard.push(card, ...p.hand);
        p.hand = [];
        log5(s, p.name + "\u62BD\u5230\u70B8\u5F39\u4E14\u6CA1\u6709\u62C6\u5F39\uFF0C\u51FA\u5C40\u3002", "explode");
        if (!winner(s)) {
          s.turnCount++;
          s.active = nextIndex(s);
          s.turnsDue = 1;
          s.attacked = false;
        }
      }
    } else {
      p.hand.push(card);
      log5(s, p.name + "\u62BD\u4E861\u5F20\u724C\uFF08\u8EAB\u4EFD\u4FDD\u5BC6\uFF09\u3002", "draw");
      privateCard(s, id, card, "draw");
      finishTurn2(s);
    }
  } else {
    const combo = a.type === "pair" || a.type === "triple", cards2 = combo ? a.cards : [a.card];
    check9(Array.isArray(cards2) && cards2.every((c3) => typeof c3 === "string"), "\u8BF7\u9009\u62E9\u624B\u4E2D\u7684\u724C");
    let kind = combo ? a.type : type(a.card);
    check9(combo || a.type === "play", "\u672A\u77E5\u884C\u52A8");
    check9(combo ? cards2.length === (a.type === "pair" ? 2 : 3) && cards2.every((c3) => type(c3) === type(cards2[0])) && type(cards2[0]) !== "explode" : ["skip", "attack", "shuffle", "future", "favor"].includes(kind), "\u8FD9\u4E9B\u724C\u4E0D\u80FD\u8FD9\u6837\u4F7F\u7528");
    if (["favor", "pair", "triple"].includes(kind)) check9(a.target !== id && player7(s, a.target)?.alive, "\u8BF7\u9009\u62E9\u5176\u4ED6\u5B58\u6D3B\u73A9\u5BB6");
    if (kind === "triple") check9(TYPES[a.ask] && a.ask !== "explode", "\u8BF7\u9009\u62E9\u8981\u7D22\u53D6\u7684\u724C\u540D");
    removeHand(s, id, cards2);
    log5(s, p.name + "\u6253\u51FA" + (combo ? kind === "pair" ? "\u540C\u540D\u5BF9\u5B50" : "\u540C\u540D\u4E09\u5F20" : TYPES[kind].name) + "\u3002", "play");
    beginEffect(s, { kind, actor: id, ...a.target ? { target: a.target } : {}, ...kind === "triple" ? { ask: a.ask } : {} });
  }
  assertState2(s);
  return s;
}
function viewFor4(s, id) {
  const p = player7(s, id), q = s.pending, publicPending = q?.kind === "reaction" ? { kind: q.kind, actor: q.actor, effect: clone2(q.effect), nopeCount: q.nopeCount, serial: q.serial, canRespond: waiting(s).includes(id) } : q ? { kind: q.kind, id: q.id, ...q.kind === "give" ? { to: q.to } : {} } : null;
  return { version: s.version, phase: s.phase, active: s.active, first: s.first, turnsDue: s.turnsDue, attacked: s.attacked, turnCount: s.turnCount, eventSeq: s.eventSeq, winners: [...s.winners], deckCount: s.deck.length, bombsInDeck: s.deck.filter((c3) => type(c3) === "explode").length, discard: [...s.discard], pending: publicPending, log: clone2(s.log), players: s.players.map((x) => ({ id: x.id, name: x.name, ai: x.ai, alive: x.alive, handCount: x.hand.length, ...x.id === id ? { hand: [...x.hand] } : {} })), knowledge: p ? clone2(s.knowledge[id]) : { top: [], bombIndex: null }, privateEvent: p ? clone2(s.privateEvents[id] ?? null) : null };
}
function botAction2(v, id) {
  const p = player7(v, id), q = v.pending, options = legalActions2(v, id);
  check9(options.length, "\u6CA1\u6709\u5408\u6CD5\u7535\u8111\u884C\u52A8");
  if (q?.kind === "reaction") {
    const adverse = q.effect.target === id || q.effect.kind === "attack" && v.players[(v.active + 1) % v.players.length]?.id === id;
    return options.find((a) => a.type === "nope" && adverse && q.nopeCount % 2 === 0) || options.find((a) => a.type === "pass");
  }
  if (q?.kind === "give") {
    const priority = { defuse: 100, nope: 50, attack: 30, skip: 25, future: 15, shuffle: 12, favor: 8 };
    return options.reduce((a, b) => (priority[type(b.card)] ?? 0) < (priority[type(a.card)] ?? 0) ? b : a);
  }
  if (q?.kind === "insert") return { type: "insert", position: v.turnsDue > 1 ? Math.min(1, v.deckCount) : 0 };
  const known = v.knowledge?.top?.[0], danger = type(known) === "explode" || !known && v.bombsInDeck / Math.max(1, v.deckCount) > 0.27, hasDefuse = p.hand.some((c3) => type(c3) === "defuse");
  if (danger) {
    for (const t3 of ["attack", "skip", "shuffle"]) {
      const a = options.find((a2) => a2.type === "play" && type(a2.card) === t3);
      if (a) return a;
    }
  }
  if (!known) {
    const a = options.find((a2) => a2.type === "play" && type(a2.card) === "future" && (danger || v.deckCount < 15));
    if (a) return a;
  }
  if (!hasDefuse || v.deckCount < 12) {
    const combo = options.find((a) => a.type === "triple" && type(a.cards[0]) !== "defuse" && a.ask === "defuse") || options.find((a) => a.type === "pair" && ["taco", "melon", "potato", "rainbow", "beard"].includes(type(a.cards[0])));
    if (combo) return combo;
  }
  if (p.hand.length > 10) {
    const a = options.find((a2) => a2.type === "play" && type(a2.card) === "favor");
    if (a) return a;
  }
  return { type: "draw" };
}
function assertState2(s) {
  check9(s?.version === VERSION2 && Array.isArray(s.players) && s.players.length >= 2 && s.players.length <= 5, "\u4E0D\u662F\u517C\u5BB9\u7684\u70B8\u5F39\u732B\u5B58\u6863");
  check9(["playing", "finished"].includes(s.phase) && Number.isInteger(s.active) && s.active >= 0 && s.active < s.players.length, "\u56DE\u5408\u72B6\u6001\u65E0\u6548");
  check9(Number.isInteger(s.turnsDue) && s.turnsDue >= 1 && typeof s.attacked === "boolean", "\u62BD\u724C\u503A\u52A1\u65E0\u6548");
  const ids = [...s.deck, ...s.discard, ...s.unused, ...s.players.flatMap((p) => p.hand), ...s.pending?.kind === "insert" ? [s.pending.card] : []];
  check9(ids.length === 56 && new Set(ids).size === 56 && ids.every((c3) => CARDS5[c3]), "56\u5F20\u5B9E\u4F53\u724C\u4E0D\u5B88\u6052");
  s.players.forEach((p, i) => {
    check9(p.id === "p" + i && typeof p.alive === "boolean" && typeof p.ai === "boolean", "\u5E2D\u4F4D\u65E0\u6548");
    check9(p.alive || p.hand.length === 0, "\u51FA\u5C40\u73A9\u5BB6\u4E0D\u80FD\u7559\u624B\u724C");
    check9(!p.hand.some((c3) => type(c3) === "explode"), "\u70B8\u5F39\u4E0D\u80FD\u85CF\u5728\u624B\u724C");
    check9(Array.isArray(s.knowledge[p.id]?.top) && s.knowledge[p.id].top.every((c3, i2) => s.deck[i2] === c3), "\u672A\u6765\u724C\u7B14\u8BB0\u5931\u771F");
    const k2 = s.knowledge[p.id].bombIndex;
    check9(k2 === null || Number.isInteger(k2) && k2 >= 0 && type(s.deck[k2]) === "explode", "\u70B8\u5F39\u4F4D\u7F6E\u7B14\u8BB0\u5931\u771F");
  });
  if (s.phase === "playing") {
    check9(s.players[s.active].alive && alive(s).length >= 2, "\u5F53\u524D\u73A9\u5BB6\u5DF2\u51FA\u5C40");
    check9(s.deck.filter((c3) => type(c3) === "explode").length + (s.pending?.kind === "insert" ? 1 : 0) === alive(s).length - 1, "\u5269\u4F59\u70B8\u5F39\u4E0E\u5B58\u6D3B\u4EBA\u6570\u4E0D\u7B26");
  } else check9(s.winners.length === 1 && alive(s).length === 1 && s.winners[0] === alive(s)[0].id, "\u80DC\u8005\u7ED3\u7B97\u65E0\u6548");
  if (s.pending) {
    check9(["reaction", "give", "insert"].includes(s.pending.kind), "\u5F85\u9009\u6B65\u9AA4\u65E0\u6548");
    if (s.pending.kind !== "reaction") check9(player7(s, s.pending.id)?.alive, "\u5F85\u9009\u73A9\u5BB6\u65E0\u6548");
  }
  return true;
}

// server/table-rooms.mjs
var CONFIG3 = { splendor: { engine: engine_exports, prefix: "SP", max: 4, name: "\u7480\u74A8\u5B9D\u77F3" }, "exploding-kittens": { engine: engine_exports2, prefix: "EK", max: 5, name: "\u70B8\u5F39\u732B" } };
var DAY = 864e5;
var REACTION_MS = 12e3;
var RequestError4 = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var check10 = (v, status, message) => {
  if (!v) throw new RequestError4(status, message);
};
var random10 = () => crypto.randomUUID().replaceAll("-", "");
var seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
var entropy = (n) => [...crypto.getRandomValues(new Uint32Array(n))];
function secureShuffle(values3) {
  const a = [...values3];
  for (let i = a.length - 1; i > 0; i--) {
    const bound = Math.floor(4294967296 / (i + 1)) * (i + 1);
    let n;
    do {
      n = seed();
    } while (n >= bound);
    const j = n % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
var digest4 = async (t3) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t3)))].map((b) => b.toString(16).padStart(2, "0")).join("");
var json6 = (v, status = 200) => Response.json(v, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
function view4(room, id) {
  return { code: room.code, kind: room.kind, version: room.version, host: room.host, myId: id, seats: room.seats.map(({ id: id2, name, ai }) => ({ id: id2, name, ai: !!ai })), game: room.game ? CONFIG3[room.kind].engine.viewFor(room.game, id) : null, reactionDeadline: room.reactionDeadline ?? null, expiresAt: room.expiresAt };
}
function deadline(room, before, now) {
  const q = room.game?.pending;
  if (q?.kind !== "reaction") room.reactionDeadline = null;
  else if (before?.kind !== "reaction" || before.serial !== q.serial) room.reactionDeadline = now + REACTION_MS;
}
function apply(room, id, action, now) {
  const old = room.game.pending;
  if (room.kind === "exploding-kittens") room.game.entropy = entropy(64);
  try {
    room.game = CONFIG3[room.kind].engine.act(room.game, id, action);
  } catch (e) {
    throw new RequestError4(400, e.message);
  }
  deadline(room, old, now);
  room.nextAIAt = now + 700;
}
function makeGame(room) {
  const C = CONFIG3[room.kind], game = C.engine.createGame({ players: room.seats.length, seats: room.seats, name: room.seats[0].name, seed: seed(), first: 0, entropy: entropy(128) });
  if (room.kind === "splendor") {
    for (let i = 0; i < room.seats.length; i++) {
      game.players[i].name = room.seats[i].name;
      game.players[i].ai = !!room.seats[i].ai;
    }
    for (const t3 of [1, 2, 3]) game.decks[t3] = secureShuffle(game.decks[t3]);
  }
  C.engine.assertState(game);
  return game;
}
var D1TableRoomStore = class {
  constructor(db) {
    this.db = db;
  }
  async read(code) {
    const row = await this.db.prepare("SELECT payload FROM rooms WHERE code=?").bind(code).first();
    if (!row) return null;
    const r = JSON.parse(row.payload);
    return r.expiresAt < Date.now() ? null : r;
  }
  async create(r) {
    return (await this.db.prepare("INSERT OR IGNORE INTO rooms(code,version,payload,updated_at) VALUES(?,?,?,?)").bind(r.code, r.version, JSON.stringify(r), Date.now()).run()).meta.changes === 1;
  }
  async save(r, expected) {
    return (await this.db.prepare("UPDATE rooms SET version=?,payload=?,updated_at=? WHERE code=? AND version=?").bind(r.version, JSON.stringify(r), Date.now(), r.code, expected).run()).meta.changes === 1;
  }
};
async function advance2(room, store, now) {
  if (!room.game || room.game.phase !== "playing") return room;
  const G = CONFIG3[room.kind].engine, q = room.game.pending;
  let changed3 = false;
  if (q?.kind === "reaction" && room.reactionDeadline && now >= room.reactionDeadline) {
    for (let i = 0; i < 10 && room.game.pending?.kind === "reaction"; i++) {
      const id = G.actorId(room.game);
      if (!G.legalActions(room.game, id).some((a) => a.type === "pass")) break;
      apply(room, id, { type: "pass" }, now);
      changed3 = true;
    }
  } else if (now >= (room.nextAIAt ?? 0)) {
    const bots = room.seats.filter((p) => p.ai && G.legalActions(room.game, p.id).length), bot = bots[0];
    if (bot) {
      apply(room, bot.id, room.kind === "splendor" && room.aiPolicy === "splendor3" ? professionalSplendorAction(G.viewFor(room.game, bot.id), bot.id) : G.botAction(G.viewFor(room.game, bot.id), bot.id), now);
      changed3 = true;
    }
  }
  if (!changed3) return room;
  const before = room.version++;
  room.expiresAt = now + 7 * DAY;
  if (await store.save(room, before)) return room;
  return await store.read(room.code);
}
async function handleTableRequest(request, store, now = Date.now()) {
  try {
    const url = new URL(request.url), parts = url.pathname.split("/").filter(Boolean), kind = parts[2], code = parts[3], op = parts[4], C = CONFIG3[kind];
    check10(C, 404, "\u672A\u77E5\u6E38\u620F");
    check10(parts.length <= 5, 404, "\u672A\u77E5\u64CD\u4F5C");
    check10(["GET", "POST"].includes(request.method), 405, "\u53EA\u652F\u6301\u8BFB\u53D6\u548C\u64CD\u4F5C\u8BF7\u6C42");
    let body = {};
    if (request.method === "POST") {
      check10(!request.headers.get("origin") || request.headers.get("origin") === url.origin, 403, "\u4E0D\u63A5\u53D7\u8DE8\u7AD9\u5199\u5165");
      check10((request.headers.get("content-type") ?? "").startsWith("application/json"), 415, "\u9700\u8981JSON\u8BF7\u6C42");
      const raw = await request.text();
      check10(raw.length <= 12e3, 413, "\u8BF7\u6C42\u8FC7\u5927");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new RequestError4(400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
      }
      check10(body && typeof body === "object" && !Array.isArray(body), 400, "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF");
    }
    const name = () => {
      check10(typeof body.name === "string" && body.name.trim().length >= 1 && body.name.trim().length <= 24, 400, "\u6635\u79F0\u9700\u4E3A1\u201324\u5B57");
      return body.name.trim();
    };
    if (!code && request.method === "POST") {
      const token2 = random10() + random10(), room2 = { kind, aiPolicy: kind === "splendor" ? "splendor3" : null, code: C.prefix + random10().slice(0, 6).toUpperCase(), version: 0, host: "p0", seats: [{ id: "p0", name: name(), ai: false, tokenHash: await digest4(token2) }], game: null, receipts: {}, created: now, expiresAt: now + 7 * DAY, reactionDeadline: null };
      check10(await store.create(room2), 409, "\u623F\u95F4\u7801\u51B2\u7A81\uFF0C\u8BF7\u91CD\u65B0\u521B\u5EFA");
      return json6({ ...view4(room2, "p0"), token: token2 }, 201);
    }
    check10(typeof code === "string" && new RegExp("^" + C.prefix + "[A-F0-9]{6}$").test(code), 400, "\u8BF7\u4F7F\u7528" + C.prefix + "\u5F00\u5934\u76848\u4F4D\u623F\u95F4\u7801");
    let room = await store.read(code);
    check10(room?.kind === kind && !room.closed, 404, "\u623F\u95F4\u4E0D\u5B58\u5728\u3001\u5DF2\u89E3\u6563\u62167\u5929\u672A\u6D3B\u52A8");
    if (op === "join" && request.method === "POST") {
      check10(!room.game, 409, "\u5BF9\u5C40\u5DF2\u7ECF\u5F00\u59CB\uFF0C\u8BF7\u4F7F\u7528\u539F\u6D4F\u89C8\u5668\u6062\u590D\u5E2D\u4F4D");
      check10(room.seats.length < C.max, 409, "\u623F\u95F4\u5DF2\u6EE1");
      const token2 = random10() + random10(), id = "p" + room.seats.length;
      room.seats.push({ id, name: name(), ai: false, tokenHash: await digest4(token2) });
      const before2 = room.version++;
      room.expiresAt = now + 7 * DAY;
      check10(await store.save(room, before2), 409, "\u521A\u6709\u73A9\u5BB6\u52A0\u5165\uFF0C\u8BF7\u91CD\u8BD5");
      return json6({ ...view4(room, id), token: token2 });
    }
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    check10(token.length >= 32 && token.length <= 199, 401, "\u8BF7\u5148\u52A0\u5165\u623F\u95F4\u6216\u6062\u590D\u539F\u5E2D\u4F4D");
    const hash6 = await digest4(token), seat = room.seats.find((p) => !p.ai && p.tokenHash === hash6);
    check10(seat, 403, "\u6CA1\u6709\u672C\u623F\u95F4\u7684\u73A9\u5BB6\u6743\u9650");
    if (request.method === "GET") {
      check10(!op, 404, "\u672A\u77E5\u64CD\u4F5C");
      room = await advance2(room, store, now);
      check10(room && !room.closed, 404, "\u623F\u95F4\u5DF2\u89E3\u6563");
      return json6(view4(room, seat.id));
    }
    check10(typeof body.requestId === "string" && /^[\w-]{8,80}$/.test(body.requestId), 400, "\u7F3A\u5C11\u6709\u6548\u8BF7\u6C42\u7F16\u53F7");
    if (room.receipts[seat.id]?.includes(body.requestId)) return json6(view4(room, seat.id));
    if (op === "action" && room.game?.pending?.kind === "reaction" && room.reactionDeadline && now >= room.reactionDeadline) room = await advance2(room, store, now);
    check10(room, 404, "\u623F\u95F4\u5DF2\u4E0D\u53EF\u7528");
    check10(Number.isSafeInteger(body.version) && body.version === room.version, 409, "\u5176\u4ED6\u73A9\u5BB6\u521A\u521A\u64CD\u4F5C\uFF0C\u5DF2\u540C\u6B65\u540E\u8BF7\u91CD\u65B0\u9009\u62E9");
    if (op === "start" || op === "rematch") {
      check10(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u4EE5\u5F00\u59CB");
      check10(op === "start" ? !room.game : room.game?.phase === "finished", 409, "\u5F53\u524D\u4E0D\u80FD\u5F00\u59CB\u65B0\u5C40");
      check10(room.seats.length >= 2, 400, "\u81F3\u5C11\u9700\u89812\u4E2A\u5E2D\u4F4D");
      room.game = makeGame(room);
      room.reactionDeadline = null;
      room.nextAIAt = now + 700;
    } else if (op === "configure") {
      check10(seat.id === room.host && !room.game, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u5728\u5F00\u5C40\u524D\u914D\u7F6E\u7535\u8111");
      if (body.addAI) {
        check10(room.seats.length < C.max, 409, "\u623F\u95F4\u5DF2\u6EE1");
        room.seats.push({ id: "p" + room.seats.length, name: (kind === "splendor" ? "\u5B9D\u77F3\u5546\u7535\u8111" : "\u732B\u53CB\u7535\u8111") + (room.seats.filter((p) => p.ai).length + 1), ai: true });
      } else if (body.removeAI) {
        const p = room.seats.at(-1);
        check10(p?.ai, 400, "\u53EA\u80FD\u79FB\u9664\u6700\u540E\u4E00\u4E2A\u7535\u8111\u5E2D\u4F4D");
        room.seats.pop();
      } else throw new RequestError4(400, "\u65E0\u6548\u914D\u7F6E");
    } else if (op === "close") {
      check10(seat.id === room.host, 403, "\u53EA\u6709\u623F\u4E3B\u53EF\u89E3\u6563\u623F\u95F4");
      room.closed = now;
    } else if (op === "action") {
      check10(room.game?.phase === "playing", 409, "\u5BF9\u5C40\u5C1A\u672A\u5F00\u59CB\u6216\u5DF2\u7ECF\u7ED3\u675F");
      apply(room, seat.id, body.action, now);
    } else throw new RequestError4(404, "\u672A\u77E5\u64CD\u4F5C");
    room.receipts[seat.id] = [...(room.receipts[seat.id] ?? []).slice(-49), body.requestId];
    const before = room.version++;
    room.expiresAt = now + 7 * DAY;
    check10(await store.save(room, before), 409, "\u64CD\u4F5C\u53D1\u751F\u51B2\u7A81\uFF0C\u5DF2\u540C\u6B65\u540E\u8BF7\u91CD\u65B0\u9009\u62E9");
    return json6(room.closed ? { closed: true, code: room.code } : view4(room, seat.id));
  } catch (e) {
    if (e instanceof RequestError4) return json6({ error: e.message }, e.status);
    console.error("Table room service unavailable");
    return json6({ error: "\u597D\u53CB\u623F\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8FDE" }, 503);
  }
}

// private-server/sqlite.mjs
import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

// server/ai-store.mjs
var path = (id) => `$.aiJobs.${JSON.stringify(id)}`;
var preserveJobs = `json_set(?, '$.aiJobs', json(COALESCE(json_extract(payload,'$.aiJobs'),'{}')), '$.aiRevision', COALESCE(json_extract(payload,'$.aiRevision'),0))`;
var revision = `COALESCE(json_extract(payload,'$.aiRevision'),0)+1`;
var SQLAIStore = class {
  async claimAI(code, id, version, token, until) {
    const p = path(id);
    return this.runAI(`UPDATE rooms SET payload=json_set(payload, ?, ?, ?, ?, '$.aiRevision', ${revision}) WHERE code=? AND version=? AND COALESCE(json_extract(payload,?),0)<?`, [p + ".lease", token, p + ".leaseUntil", until, code, version, p + ".leaseUntil", Date.now()]);
  }
  async writeAI(code, id, token, record2) {
    const p = path(id), clean = { ...record2 };
    delete clean.lease;
    delete clean.leaseUntil;
    return this.runAI(`UPDATE rooms SET payload=json_set(payload, ?, json(?), '$.aiRevision', ${revision}),updated_at=? WHERE code=? AND json_extract(payload,?)=?`, [p, JSON.stringify(clean), Date.now(), code, p + ".lease", token]);
  }
  async commitAI(room, expected, id, token, record2) {
    const p = path(id), clean = { ...record2 };
    delete clean.lease;
    delete clean.leaseUntil;
    return this.runAI(`UPDATE rooms SET version=?,payload=json_set(${preserveJobs}, ?, json(?), '$.aiRevision', ${revision}),updated_at=? WHERE code=? AND version=? AND json_extract(payload,?)=?`, [room.version, JSON.stringify(room), p, JSON.stringify(clean), Date.now(), room.code, expected, p + ".lease", token]);
  }
};

// server/storage.mjs
var D1RoomStore = class extends SQLAIStore {
  constructor(db) {
    super();
    this.db = db;
  }
  async runAI(sql, args) {
    return (await this.db.prepare(sql).bind(...args).run()).meta.changes === 1;
  }
  async read(code) {
    const r = await this.db.prepare("SELECT payload, updated_at FROM rooms WHERE code = ?").bind(code).first();
    if (!r) return null;
    const room = JSON.parse(r.payload);
    if (room.game?.phase === "finished" && !room.replay?.finishedAt) room.finishedAt ??= r.updated_at;
    return roomExpired(room) ? null : room;
  }
  async create(room) {
    const r = await this.db.prepare("INSERT OR IGNORE INTO rooms (code, version, payload, updated_at) VALUES (?, ?, ?, ?)").bind(room.code, room.version, JSON.stringify(room), Date.now()).run();
    return r.meta.changes === 1;
  }
  async readReplayEvents(code, after = 0, limit = 60, through = Number.MAX_SAFE_INTEGER) {
    const result = await this.db.prepare("SELECT payload FROM room_replay_events WHERE code=? AND seq>? AND seq<=? ORDER BY seq LIMIT ?").bind(code, after, through, limit).all();
    return result.results.map((r) => JSON.parse(r.payload));
  }
  async persistReplay(room, expected, sql, args) {
    const previous = await this.read(room.code);
    if (previous?.version !== expected) return false;
    const prepared = prepareRoomReplay(previous, room), statements = [this.db.prepare(sql).bind(...args(prepared.room))];
    if (prepared.events.length) statements.push(this.db.prepare("INSERT INTO room_replay_events(code,seq,payload) SELECT ?,json_extract(value,'$.seq'),value FROM json_each(?) WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND version=? AND json_extract(payload,'$.replay.writeId')=?)").bind(room.code, JSON.stringify(prepared.events), room.code, room.version, prepared.room.replay.writeId));
    const result = await this.db.batch(statements);
    return result[0].meta.changes === 1;
  }
  async save(room, expected) {
    return this.persistReplay(room, expected, `UPDATE rooms SET version=?,payload=${preserveJobs},updated_at=? WHERE code=? AND version=?`, (r) => [r.version, JSON.stringify(r), Date.now(), r.code, expected]);
  }
  async commitAI(room, expected, id, token, record2) {
    const path2 = `$.aiJobs.${JSON.stringify(id)}`, clean = { ...record2 };
    delete clean.lease;
    delete clean.leaseUntil;
    return this.persistReplay(room, expected, `UPDATE rooms SET version=?,payload=json_set(${preserveJobs}, ?, json(?), '$.aiRevision', COALESCE(json_extract(payload,'$.aiRevision'),0)+1),updated_at=? WHERE code=? AND version=? AND json_extract(payload,?)=?`, (r) => [r.version, JSON.stringify(r), path2, JSON.stringify(clean), Date.now(), r.code, expected, path2 + ".lease", token]);
  }
};

// private-server/sqlite.mjs
var SQLiteBinding = class {
  constructor(filename) {
    if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true });
    this.database = new DatabaseSync(filename);
    this.database.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL,
        payload TEXT NOT NULL, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS room_replay_events(code TEXT NOT NULL, seq INTEGER NOT NULL,
        payload TEXT NOT NULL, PRIMARY KEY(code,seq));`);
  }
  prepare(sql) {
    const statement = this.database.prepare(sql);
    const make = (args) => ({
      bind: (...values3) => make(values3),
      run: async () => ({ meta: { changes: Number(statement.run(...args).changes) } }),
      first: async () => statement.get(...args) ?? null,
      all: async () => ({ results: statement.all(...args) }),
      execute: () => ({ meta: { changes: Number(statement.run(...args).changes) } })
    });
    return make([]);
  }
  async batch(statements) {
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((statement) => statement.execute());
      this.database.exec("COMMIT");
      return results;
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }
  async backup(filename) {
    return backup(this.database, filename);
  }
  close() {
    this.database.close();
  }
};
var PrivateRoomStore = class extends D1RoomStore {
  constructor(binding, { leaseMs = 65e3 } = {}) {
    super(binding);
    this.leaseMs = leaseMs;
  }
  async save(room, expected) {
    return super.save(this.retain(room), expected);
  }
  async commitAI(room, expected, id, token, record2) {
    return super.commitAI(this.retain(room), expected, id, token, record2);
  }
  retain(room) {
    return room.game?.phase === "finished" ? { ...room, replay: { ...room.replay, savedAt: room.replay?.savedAt ?? Date.now() } } : room;
  }
  async claimAI(code, id, version, token, until) {
    return super.claimAI(code, id, version, token, Math.max(until, Date.now() + this.leaseMs));
  }
  activeTimedHoldemCodes(){return this.db.database.prepare("SELECT code FROM rooms WHERE json_extract(payload,'$.kind')='holdem' AND (json_extract(payload,'$.game.actionClock.deadline') IS NOT NULL OR json_extract(payload,'$.game.nextHandAt') IS NOT NULL) AND json_extract(payload,'$.closed') IS NULL LIMIT 200").all().map(r=>r.code);}
  activeCodes() {
    return this.db.database.prepare(`SELECT code FROM rooms
      WHERE json_extract(payload,'$.game.phase') IS NOT NULL
      AND json_extract(payload,'$.game.phase') != 'finished'
      AND json_extract(payload,'$.kind') IS NULL
      AND json_extract(payload,'$.closed') IS NULL LIMIT 200`).all().map((row) => row.code);
  }
};
var PrivateTableStore = class extends D1TableRoomStore {
  activeTimedCodes(){return this.db.database.prepare("SELECT code FROM rooms WHERE json_extract(payload,'$.kind')='exploding-kittens' AND json_extract(payload,'$.game.phase')='playing' AND json_extract(payload,'$.game.rules.cinematic')=1 AND json_extract(payload,'$.closed') IS NULL LIMIT 200").all().map(r=>r.code);}
  async create(room) {
    return super.create({ ...room, expiresAt: Number.MAX_SAFE_INTEGER });
  }
  async save(room, expected) {
    return super.save({ ...room, expiresAt: Number.MAX_SAFE_INTEGER }, expected);
  }
};

// private-server/pool.mjs
import { Worker } from "node:worker_threads";
var ComputePool = class {
  constructor({ size = 1, timeoutMs = 6e4, url = new URL("./ai-worker.mjs", import.meta.url) } = {}) {
    this.size = size;
    this.timeoutMs = timeoutMs;
    this.url = url;
    this.queue = [];
    this.active = /* @__PURE__ */ new Set();
    this.closed = false;
  }
  run(task) {
    if (this.closed) return Promise.reject(Error("\u670D\u52A1\u5668\u6B63\u5728\u5173\u95ED"));
    if (this.queue.length >= 64) return Promise.reject(Error("\u63A8\u6F14\u961F\u5217\u5DF2\u6EE1\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5"));
    return new Promise((resolve2, reject) => {
      this.queue.push({ task, resolve: resolve2, reject });
      this.pump();
    });
  }
  pump() {
    while (!this.closed && this.active.size < this.size && this.queue.length) {
      const job = this.queue.shift(), worker = new Worker(job.task?.kind === "api" && job.task.game === "holdem" ? new URL("./holdem-action-worker-v391.mjs", import.meta.url) : this.url, {
        workerData: job.task,
        resourceLimits: { maxOldGenerationSizeMb: 768 }
      });
      let settled = false;
      const finish3 = (error, value2) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.active.delete(worker);
        worker.terminate().catch(() => {
        });
        if (error) job.reject(error);
        else job.resolve(value2);
        this.pump();
      };
      const timer = setTimeout(
        () => finish3(Error("\u672C\u5730\u63A8\u6F14\u8D85\u65F6\uFF1B\u539F\u5C40\u9762\u672A\u63D0\u4EA4\uFF0C\u5DF2\u4FDD\u7559")),
        this.timeoutMs
      );
      this.active.add(worker);
      worker.once("message", (message) => finish3(message.ok ? null : Error(message.error), message.value));
      worker.once("error", (error) => finish3(error));
      worker.once("exit", (code) => finish3(Error(`\u8BA1\u7B97\u8FDB\u7A0B\u63D0\u524D\u9000\u51FA\uFF08${code}\uFF09`)));
      worker.privateReject = () => finish3(Error("\u670D\u52A1\u5668\u5DF2\u5173\u95ED\uFF1B\u672A\u63D0\u4EA4\u7684\u63A8\u6F14\u4E0D\u4F1A\u6539\u52A8\u5BF9\u5C40"));
    }
  }
  async close() {
    this.closed = true;
    for (const job of this.queue.splice(0)) job.reject(Error("\u670D\u52A1\u5668\u5DF2\u5173\u95ED"));
    const workers = [...this.active];
    for (const worker of workers) worker.privateReject();
    await Promise.all(workers.map((worker) => worker.terminate().catch(() => {
    })));
  }
};
function roomMutex() {
  const locks = /* @__PURE__ */ new Map();
  return async (key3, action) => {
    const previous = locks.get(key3) ?? Promise.resolve();
    let release;
    const next2 = new Promise((resolve2) => {
      release = resolve2;
    });
    locks.set(key3, next2);
    await previous;
    try {
      return await action();
    } finally {
      release();
      if (locks.get(key3) === next2) locks.delete(key3);
    }
  };
}

// private-server/server.mjs
var derive = promisify(scrypt);
var root = fileURLToPath(new URL("..", import.meta.url));
var escape = (value2) => String(value2).replace(/[&<>"']/g, (c3) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c3]);
var json7 = (value2, status = 200) => Response.json(value2, { status, headers: { "Cache-Control": "no-store" } });
var relativeNext = (value2) => typeof value2 === "string" && value2.startsWith("/") && !value2.startsWith("//") && !/[\r\n\\]/.test(value2) && !value2.startsWith("/private/") ? value2 : "/";
var types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon", ".mp3": "audio/mpeg" };
var pages = /* @__PURE__ */ new Set(["/werewolf", "/avalon", "/cheese-thief", "/werewords", "/", "/food-chain", "/power-grid", "/holdem", "/island-trade", "/splendor", "/exploding-kittens", "/sichuan-mahjong", "/guild-workshop", "/valley-rail", "/replay"]);
async function settingsFor(dataDir) {
  mkdirSync2(dataDir, { recursive: true });
  const file = join(dataDir, "server.json");
  const value = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {publicOrigin:"", port:3080, workers:1};
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("本地服务配置无效，请检查 server.json");
  const settings = {...value, accessMode:"open"};
  writeFileSync(file, JSON.stringify(settings, null, 2), {mode:384});
  return settings;
}
async function bodyOf(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 65536) throw Object.assign(Error("\u8BF7\u6C42\u8FC7\u5927"), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function startPrivateServer(options = {}) {
  const webDir = resolve(options.webDir ?? join(root, "web")), dataDir = resolve(options.dataDir ?? join(root, "private-data"));
  if (!existsSync(join(webDir, "index.html"))) throw Error("\u7F3A\u5C11\u7F51\u9875\u6784\u5EFA\u6587\u4EF6\u3002\u5F00\u53D1\u76EE\u5F55\u8BF7\u5148\u6267\u884C npm run private:build\uFF1B\u4F7F\u7528\u6210\u54C1\u5305\u8BF7\u5B8C\u6574\u89E3\u538B\u3002");
  const settings = await settingsFor(dataDir);
  const publicOrigin = options.publicOrigin ?? process.env.PUBLIC_ORIGIN ?? settings.publicOrigin;
  if (publicOrigin) {
    const url = new URL(publicOrigin);
    if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.search || url.hash || url.username) throw Error("publicOrigin\u5FC5\u987B\u662F\u6A31\u82B1\u5916\u90E8\u7F51\u5740\u7684\u534F\u8BAE\u548C\u4E3B\u673A\u7AEF\u53E3\uFF0C\u4E0D\u542B\u8DEF\u5F84\u6216\u5BC6\u7801");
  }
  const workers = Number(options.workers ?? settings.workers ?? 1);
  if (!Number.isInteger(workers) || workers < 1 || workers > 4) throw Error("workers\u5E94\u4E3A1\u81F34\uFF1B\u6D4B\u8BD5\u9636\u6BB5\u5EFA\u8BAE1");
  const timeoutMs = options.timeoutMs ?? 6e4, database = join(dataDir, "rooms.sqlite");
  const binding = new SQLiteBinding(database), store = new PrivateRoomStore(binding, { leaseMs: timeoutMs + 5e3 }), tables = new PrivateTableStore(binding);
  const social = createSocialRouter(dataDir);
  const pool = options.pool ?? new ComputePool({ size: workers, timeoutMs });
  const locked = roomMutex(), running = /* @__PURE__ */ new Map(), failures = /* @__PURE__ */ new Map(), retries = /* @__PURE__ */ new Set();
  const richman = await createRichmanRouter(dataDir,{locked});
  const sports=await createSportsRouter(dataDir,{locked});
  const magical=await createMagicalAthleteRouter(dataDir,{locked});
  const roomHub=await createRoomHub(dataDir,{stores:{regular:store,social:social.store,richman:richman.store,sports:sports.store,magical:magical.store},locked});
  let closing = false;
  function later(code, ms) {
    if (closing) return;
    const timer = setTimeout(() => {
      retries.delete(timer);
      enqueue(code);
    }, ms);
    timer.unref();
    retries.add(timer);
  }
  function enqueue(code, reset = false) {
    if (reset) failures.delete(code);
    if (closing || running.has(code) || (failures.get(code)?.count ?? 0) >= 3) return;
    const work = (async () => {
      let task;
      try {
        task = await locked(code, () => beginAITask(store, code));
        if (!task) {
          const room2 = await store.read(code);
          if (planningTargets(room2?.game).length) later(code, 1500);
          return;
        }
        const record2 = await pool.run({ kind: "fcm", task });
        if (closing) return;
        await locked(code, () => finishAITask(store, task, record2));
        failures.delete(code);
        const room = await store.read(code);
        if (planningTargets(room?.game).length) later(code, 80);
      } catch (error) {
        if (closing) return;
        if (task) await store.writeAI(code, task.id, task.token, { sourceVersion: -1, error: true }).catch(() => {
        });
        const count3 = (failures.get(code)?.count ?? 0) + 1;
        failures.set(code, { count: count3, message: String(error.message) });
        console.error(`[\u79C1\u670D\u63A8\u6F14] ${code} \u7B2C${count3}\u6B21\u5931\u8D25\uFF1A${error.message}`);
        if (count3 < 3) later(code, count3 * 3e3);
      }
    })();
    running.set(code, work);
    work.finally(() => running.delete(code));
  }
  function decorate(data) {
    const failure = failures.get(data.code);
    return {
      ...data,
      aiManaged: true,
      privateServer: true,
      ...failure ? { localAIError: `${failure.message}${failure.count >= 3 ? "\uFF1B\u5DF2\u6682\u505C\u81EA\u52A8\u91CD\u8BD5\uFF0C\u53EF\u70B9\u91CD\u8BD5\u6062\u590D" : ""}` } : {}
    };
  }
  function originFor(req) {
    const host = req.headers.host;
    if (typeof host !== "string" || /[\s/@\\]/.test(host)) throw Object.assign(Error("\u65E0\u6548\u4E3B\u673A\u540D"), { status: 400 });
    const protocol = req.headers["x-forwarded-proto"] === "https" ? "https:" : "http:";
    let origin = `${protocol}//${host}`;
    if (publicOrigin && req.headers.origin === new URL(publicOrigin).origin) origin = new URL(publicOrigin).origin;
    const parsed = new URL(origin);
    if (parsed.username || parsed.password) throw Error("\u65E0\u6548\u4E3B\u673A\u540D");
    if (req.method !== "GET" && req.method !== "HEAD" && req.headers.origin && req.headers.origin !== parsed.origin)
      throw Object.assign(Error("\u6765\u6E90\u7F51\u5740\u4E0D\u5339\u914D\uFF1B\u5982\u6A31\u82B1\u6539\u5199\u4E86Host\uFF0C\u8BF7\u8BBE\u7F6Eprivate-data/server.json\u7684publicOrigin\u4E3A\u5916\u90E8HTTPS\u7F51\u5740"), { status: 403 });
    return parsed.origin;
  }
  async function dispatchRoomRequest(request){
    const url=new URL(request.url),headers=request.headers,body=request.method==='POST'?await request.clone().text():undefined;
      const parts = url.pathname.split("/").filter(Boolean), kind = parts[1], code = parts[2], op = parts[3];
      if(kind === "richman") return richman.handle(request);
      if(kind === "sports") return sports.handle(request);
      if(kind === "magical-athlete") return magical.handle(request);
      const key3 = kind === "table-rooms" ? parts[3] ?? "create-table" : code ?? "create";
      return locked(key3, () => withRoomMembership(request,kind==="table-rooms"?tables:kind==="social"?social.store:store,kind,async (store,request) => {
        let response;
        if (kind === "rooms") {
          if (request.method === "POST" && op === "tick") {
            const auth = await handleRoomRequest(new Request(new URL("/api/rooms/" + code, url), { headers }), store);
            if (!auth.ok) return auth;
            const data = await auth.json();
            let input;
            try {
              input = JSON.parse(body ?? "{}");
            } catch {
              return json7({ error: "\u65E0\u6548JSON" }, 400);
            }
            if (!input || typeof input !== "object" || Array.isArray(input)) return json7({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
            if (input.playerId !== void 0 && !data.seats.some((p) => p.id === input.playerId && p.ai)) return json7({ error: "\u65E0\u6548\u7535\u8111\u73A9\u5BB6" }, 400);
            enqueue(code, input.retry === true);
            return json7(decorate(data));
          }
          response = await handleRoomRequest(request, store);
          if (response.ok) {
            const data = await response.json();
            if (data.code) enqueue(data.code);
            return json7(decorate(data), response.status);
          }
        } else if (["power-grid", "holdem"].includes(kind) && request.method === "POST" && op === "tick") {
          const value2 = await pool.run({ kind: "api", game: kind, database, request: { url: url.href, headers: [...headers], body } });
          response = new Response(value2.body, { status: value2.status, headers: value2.headers });
        } else if (kind === "power-grid") response = await handleGridRequest(request, store);
        else if (kind === "holdem") response = await tabletopHoldem(request, store);
        else if (kind === "island-trade") response = await handleIslandRequest(request, store);
        else if (kind === "replays") response = await handleReplayRequest(request, store);
        else if (kind === "social") response = await social.handle(request);
        else if (kind === "table-rooms") response = await tabletopTables(request, store);
        else response = json7({ error: "\u6CA1\u6709\u8FD9\u4E2A\u63A5\u53E3" }, 404);
        return response;
      }));

  }
  async function route2(req) {
    const origin = originFor(req), url = new URL(req.url, origin);
    if (!["GET", "HEAD", "POST"].includes(req.method)) return json7({ error: "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5" }, 405);
    if (req.method === "HEAD" && url.pathname.startsWith("/api/")) return json7({ error: "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5" }, 405);
    // Public player entry. Per-room bearer credentials below remain unchanged.
    if (url.pathname === "/private/login" || url.pathname === "/private/logout")
      return new Response(null, {status:303, headers:{Location:relativeNext(url.searchParams.get("next"))}});
    if (url.pathname === "/api/private/status" && req.method === "GET") return json7({ privateServer: true, workers, active: pool.active?.size ?? 0, queued: pool.queue?.length ?? 0, sourceSiteVersion: 67, localEdition:"three-tabletop-presence-v3.9-home-20261029", socialGames:["werewolf","avalon","cheese-thief","werewords"], ai12: "optional-trial", accessMode:"open", loginRequired:false });
    if(url.pathname.startsWith('/api/')){
      const body=req.method==='POST'?await bodyOf(req):undefined,headers=new Headers();
      for(const name of ['content-type','authorization','origin'])if(req.headers[name])headers.set(name,String(req.headers[name]));
      const request=new Request(url,{method:req.method,headers,...(body!==undefined?{body}:{})});
      return roomHub.handle(request,dispatchRoomRequest);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json7({ error: "\u4E0D\u652F\u6301\u7684\u65B9\u6CD5" }, 405);
    const redirects = { "/magical-athlete":"/sports/index.html", "/magical-athlete/":"/sports/index.html", "/sports":"/sports/index.html", "/sports/":"/sports/index.html", "/richman":"/richman/index.html", "/richman/":"/richman/index.html", "/card-chaos": "/card-chaos/index.html", "/splendor/index.html": "/splendor", "/exploding-kittens/index.html": "/exploding-kittens", "/exploding-kittens/table.html": "/tabletop-v391/static/exploding-kittens/table.html" };
    if (redirects[url.pathname]) return new Response(null, { status: 302, headers: { Location: redirects[url.pathname] + url.search } });
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return json7({ error: "\u65E0\u6548\u8DEF\u5F84" }, 400);
    }
    if (pathname.includes("\\") || pathname.split("/").some((part) => part.startsWith(".")) || pathname.includes("\0")) return json7({ error: "\u6CA1\u6709\u8FD9\u4E2A\u6587\u4EF6" }, 404);
    const tabletopPage = ["/holdem", "/sichuan-mahjong", "/exploding-kittens"].includes(pathname.replace(/\/$/, ""));
    let filename = tabletopPage ? join(webDir, "tabletop-v391/tabletop-v391/index.html") : pages.has(pathname.replace(/\/$/, "") || "/") ? join(webDir, "index.html") : resolve(webDir, "." + pathname);
    if (!filename.startsWith(webDir + sep) || !existsSync(filename) || !statSync(filename).isFile()) return json7({ error: "\u6CA1\u6709\u8FD9\u4E2A\u6587\u4EF6" }, 404);
    const actual = realpathSync(filename), actualRoot = realpathSync(webDir);
    if (!actual.startsWith(actualRoot + sep)) return json7({ error: "\u6CA1\u6709\u8FD9\u4E2A\u6587\u4EF6" }, 404);
    return { file: actual, type: types[extname(filename)] ?? "application/octet-stream" };
  }
  const server = createServer(async (req, res) => {
    const security = {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "same-origin",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
    };
    try {
      const result = await route2(req);
      if (result.file) {
        res.writeHead(200, { ...security, "Content-Type": result.type });
        if (req.method === "HEAD") res.end();
        else createReadStream(result.file).on("error", () => res.destroy()).pipe(res);
        return;
      }
      res.writeHead(result.status, { ...security, ...Object.fromEntries(result.headers) });
      if (req.method === "HEAD") res.end();
      else res.end(Buffer.from(await result.arrayBuffer()));
    } catch (error) {
      if (!res.headersSent) res.writeHead(error.status ?? 500, { ...security, "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: error.status ? error.message : "\u672C\u5730\u670D\u52A1\u5F02\u5E38\uFF1B\u5B58\u6863\u672A\u5220\u9664\uFF0C\u8BF7\u67E5\u770B\u4E3B\u673A\u7A97\u53E3" }));
      console.error("[\u79C1\u670D\u8BF7\u6C42]", error.message);
    }
  });
  server.requestTimeout = 15e3;
  server.headersTimeout = 1e4;
  server.setTimeout(7e4);
  try {
    await new Promise((accept, reject) => {
      server.once("error", reject);
      server.listen(options.port ?? settings.port ?? 3080, options.host ?? "127.0.0.1", accept);
    });
  } catch (error) {
    await pool.close();
    social.close();
    binding.close();
    throw error;
  }
  for (const code of store.activeCodes()) enqueue(code);
  const clockJobs=new Map();
  const clockTimer=setInterval(()=>{if(closing)return;for(const [code,advance,target] of [...store.activeTimedHoldemCodes().map(c=>[c,advanceHoldemClock,store]),...tables.activeTimedCodes().map(c=>[c,advanceTableClock,tables]),...richman.activeCodes().map(c=>[c,(_unused,code)=>richman.advance(code),null]),...sports.activeCodes().map(c=>[c,(_unused,code)=>sports.advance(code),null]),...magical.activeCodes().map(c=>[c,(_unused,code)=>magical.advance(code),null])]){if(clockJobs.has(code))continue;const job=locked(code,()=>closing?null:advance(target,code)).catch(e=>console.error('[牌桌时钟]',e.message)).finally(()=>clockJobs.delete(code));clockJobs.set(code,job);}},200);clockTimer.unref();
  return { server, store, pool, settings, dataDir, address: server.address(), async close() {
    if (closing) return;
    closing = true;clearInterval(clockTimer);await Promise.allSettled([...clockJobs.values()]);
    for (const timer of retries) clearTimeout(timer);
    retries.clear();
    const stopped = new Promise((resolve2) => server.close(resolve2));
    server.closeIdleConnections();
    await pool.close();
    await Promise.allSettled([...running.values()]);
    await stopped;
    social.close();
    binding.close();
  } };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), arg = (name) => args.find((a) => a.startsWith("--" + name + "="))?.slice(name.length + 3);
  try {
    const host = arg("host") ?? "127.0.0.1";
    const instance = await startPrivateServer({
      ...arg("port") ? { port: Number(arg("port")) } : {},
      host,
      ...arg("data-dir") ? { dataDir: arg("data-dir") } : {}
    });
    const url = `http://127.0.0.1:${instance.address.port}`;
    console.log(`
\u684C\u6E38\u5927\u5168 \xB7 \u597D\u53CB\u79C1\u670D\u5DF2\u542F\u52A8
\u672C\u673A\u7F51\u5740\uFF1A${url}
\u6A31\u82B1\u672C\u5730IP\uFF1A127.0.0.1
\u6A31\u82B1\u672C\u5730\u7AEF\u53E3\uFF1A${instance.address.port}
玩家入口：免口令，打开网址即可进入大厅
\u4FDD\u5B58\u4F4D\u7F6E\uFF1A${instance.dataDir}
\u5173\u95ED\u65B9\u6CD5\uFF1A\u5728\u6B64\u7A97\u53E3\u6309 Ctrl+C\uFF0C\u7B49\u5F85\u9000\u51FA\u540E\u518D\u5173\u95ED\u6A31\u82B1\u6620\u5C04\u3002
`);
    if (args.includes("--open")) {
      const command = process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open";
      const child = spawn(command, [url], { stdio: "ignore", windowsHide: true });
      child.on("error", () => {
      });
      child.unref();
    }
    let stopping = false;
    for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, async () => {
      if (stopping) return;
      stopping = true;
      console.log("\u6B63\u5728\u4FDD\u5B58\u5E76\u5173\u95ED\u2026");
      await instance.close();
      process.exit(0);
    });
  } catch (error) {
    console.error("\u5F00\u670D\u5931\u8D25\uFF1A", error.message);
    process.exitCode = 1;
  }
}
export {
  startPrivateServer
};

