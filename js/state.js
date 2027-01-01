// Pure game rules + save data. No DOM or 3D here, so future automation
// (helpers, auto-bake) can call these same actions.
import { FARE } from './town.js';
import { STAGES } from './layout.js';
import { newKubo, syncHome } from './home.js';
import { FURNITURE, BUFFS, findSpot } from './furniture.js';
import { INGREDIENTS, RECIPES, EQUIPMENT, PAINTS, NEIGHBORS } from './data.js';

import * as M from './mastery.js';

import { HELPERS } from './katulong.js';
import { PETS } from './pets.js';

const KEY = 'pandeserya-save-v2';
const fresh = () => ({
  stage: 0, area: 'home', suki: {}, money: 10,
  pantry: { flour: 2, yeast: 2, sugar: 2, butter: 0, coconut: 0, cheese: 0, dahon: 0, ube: 0, egg: 0 },
  bread: { pandesal: 0, pandecoco: 0, spanish: 0, ensaymada: 0, malunggay: 0, kalihim: 0, ubecheese: 0, eggpie: 0 },
  ovens: [null, null], // { recipe, start, end }
  owned: {}, fixtures: {}, furniture: [], nextUid: 1, version: 4, chapters: {}, kubo: newKubo(false), paints: { cream: true }, paint: 'cream',
  served: 0, bulkDay: 0, xp: 0, friends: {}, day: 1, clock: 0,
  settings: { music: true, sfx: true, skill: true, autoDay: false }, seenIntro: false,
  look: { skin: 0xc98e62, shirt: 0xf2b84b, pants: 0x5d7a55, hair: 0x2c1c14, style: 'baker', apron: 0xfffaf0, cap: 0xd8503c },
  mastery: M.fresh(), helper: null, pets: {}, today: { gold: 0, xp: 0 },
});

export let S = fresh();
export function load() {
  let raw;
  try {
    raw = localStorage.getItem(KEY);
    const d = JSON.parse(raw);
    if (d) {
      const f = fresh();
      S = { ...f, ...d };
      for (const k of ['pantry', 'bread', 'settings', 'look']) S[k] = { ...f[k], ...d[k] };
      if (!(d.version >= 3)) migrate();
      else if (d.version < 4) rescale();
      if (!d.mastery) M.migrate(S);
      if (!d.kubo) S.kubo = newKubo(!!(d.seenIntro || d.served));
    }
  } catch {
    // keep a copy of an unreadable save before autosave replaces it
    try { if (raw) localStorage.setItem(KEY + '-damaged', raw); } catch {}
  }
  syncHome(S.kubo);
}
// The XP curve got steeper: keep the level and progress an older save had earned.
function rescale() {
  let xp = S.xp, lv = 1, need = 60;
  while (xp >= need) { xp -= need; lv++; need += 50; }
  const now = level(0).need;
  S.xp = 0;
  for (let i = 1, n = now; i < lv; i++, n += 80) S.xp += n;
  S.xp += Math.floor(xp / need * (now + (lv - 1) * 80));
  S.version = 4;
}
// Older saves: keep bought decor where it used to stand, and keep unlocked recipes.
const OLD_SPOTS = {
  halaman: [[-5.5, 4.5], [5.5, 4.5], [-5.5, -3]], table: [[4.5, 3]], bangko: [[-3.5, 6]], rug: [[2.5, 3]], fan: [[5.5, 0, 3]],
  muning: [[-4.5, 3.5]], shelf: [[-3.5, 0, 1]], radio: [[4.4, 0, 1]], banderitas: [[-1, 0, 0]], parol: [[5, 0, 0]],
};
function migrate() {
  S.furniture = []; S.nextUid = 1; S.version = 4;
  for (const [id, spots] of Object.entries(OLD_SPOTS)) {
    if (!S.owned?.[id]) continue;
    for (const [x, z, r = 0] of spots) S.furniture.push({ uid: S.nextUid++, id, x, z, r, placed: !S.hidden?.[id] });
  }
  S.owned = S.owned?.oven2 ? { oven2: true } : {};
  delete S.hidden;
  // Recipes used to unlock by number of sales.
  const earned = S.served >= 22 ? 5 : S.served >= 10 ? 3 : S.served >= 4 ? 2 : 1;
  while (level().lv < earned) S.xp += level().need - level().into;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
export function reset() { S = fresh(); syncHome(S.kubo); save(); }
export const hasItem = id => S.stage >= 2 || S.kubo.some(i => i.id === id && i.placed);

export const unlocked = id => level().lv >= RECIPES[id].level && S.stage >= (RECIPES[id].stage || 0);
// Makeshift tools make smaller, slower batches.
export const batchOf = id => RECIPES[id].batch - (S.stage === 0 ? 2 : 0) + (M.has(S, 'dagdag') ? 1 : 0);
export const timeOf = id => Math.round(RECIPES[id].time * [1.5, 1.1, 1][S.stage] * (M.has(S, 'uling') ? .9 : 1) * (M.has(S, 'bilis') ? .85 : 1));
export function upgrade() {
  const next = STAGES[S.stage + 1];
  if (!next || S.money < next.cost || level().lv < next.level || S.ovens.some(Boolean)) return false;
  S.money -= next.cost; S.stage++; save(); return true;
}
export const ovenCount = () => (S.stage >= 2 && S.owned.oven2 ? 2 : 1);
export const canBake = id => unlocked(id) && Object.entries(RECIPES[id].needs).every(([k, n]) => S.pantry[k] >= n)
  && Object.entries(RECIPES[id].uses || {}).every(([k, n]) => S.bread[k] >= n);
export const hearts = id => Math.min(5, Math.floor((S.friends[id] || 0) / 3));

// Baker level: each level needs 80 XP more than the last.
export function level(xp = S.xp) {
  let lv = 1, need = 80;
  while (xp >= need) { xp -= need; lv++; need += 80; }
  return { lv, into: xp, need };
}
// Collection bonus: +1% gold and XP for each DIFFERENT shop item owned, placed or not. No cap.
export const collectionBonus = () => new Set([...S.furniture.map(f => f.id), ...Object.keys(S.owned).filter(k => S.owned[k])]).size;
// Leftover fractions are carried to the next reward, so 1% of a small sale is not lost to rounding.
function boost(n, carry) {
  const total = n * (100 + collectionBonus()) + (S[carry] || 0);
  S[carry] = total % 100;
  return Math.floor(total / 100);
}
export function addXp(n) {
  const before = level().lv;
  const xp = boost(n, 'xpCarry');
  S.xp += xp; S.today.xp += xp; save();
  return level().lv > before ? level().lv : null;
}
// Delivery to your door costs more than walking the palengke.
export const priceOf = (id, market = false) => Math.max(1, (market || M.has(S, 'suki') ? INGREDIENTS[id].price : Math.ceil(INGREDIENTS[id].price * 1.5)) - (M.has(S, 'tawad') ? 1 : 0));
export function ride(to) {
  if (S.area === to) return false;
  if (to === 'bayan') { if (S.money < FARE) return false; S.money -= FARE; }
  S.area = to; save(); return true;
}
export const costOf = (id, qty, market) => priceOf(id, market) * (qty === 5 && M.has(S, 'bulk') ? 4 : qty);
export function buy(id, qty = 1, vendor = null) {
  const cost = costOf(id, qty, !!vendor);
  if (S.money < cost) return false;
  S.money -= cost; S.pantry[id] += qty;
  // Every fifth visit to a stall, a suki gets one extra.
  let free = false;
  if (vendor) { S.suki[vendor] = (S.suki[vendor] || 0) + 1; if (S.suki[vendor] % (M.has(S, 'deal') ? 4 : 5) === 0) { S.pantry[id]++; free = true; } }
  const t = M.daily(S);
  S.mastery.spent += cost;
  const xp = Math.min(40 - t.sangkap, Math.floor(S.mastery.spent / 3));
  S.mastery.spent %= 3; t.sangkap += xp; M.gain(S, 'sangkap', xp);
  save(); return { free };
}
export function startBake(id, now = Date.now(), by = null) {
  if (S.area !== 'home' || !hasItem('kaldero')) return false;
  const i = S.ovens.findIndex((o, n) => !o && n < ovenCount());
  if (i < 0 || !canBake(id)) return false;
  for (const [k, n] of Object.entries(RECIPES[id].needs)) S.pantry[k] -= n;
  for (const [k, n] of Object.entries(RECIPES[id].uses || {})) S.bread[k] -= n;
  S.ovens[i] = { recipe: id, start: now, end: now + timeOf(id) * 1000, masa: 4, by };
  save(); return true;
}
// Bread stock limit. Each placed estante adds room.
export const BASE_STOCK = 20;
export const stockCap = () => BASE_STOCK + buff('storage');
export const stockCount = () => Object.values(S.bread).reduce((a, b) => a + b, 0);
export function collect(i, now = Date.now()) {
  const o = S.ovens[i];
  if (!o || now < o.end) return null;
  const made = o.left ?? Math.max(1, batchOf(o.recipe) - (o.lost || 0)) + (HELPERS[o.by]?.extra || 0) + (o.perfect && M.has(S, 'panadero') ? 1 : 0);
  const take = Math.min(made, stockCap() - stockCount());
  if (take <= 0) return null;
  S.bread[o.recipe] += take;
  // What does not fit waits in the oven; XP comes when the last of it is out.
  if (take < made) { o.left = made - take; save(); return o.recipe; }
  const t = M.daily(S), mult = HELPERS[o.by]?.xp || 1;
  M.gain(S, 'masa', (o.masa ?? 4) * mult);
  M.gain(S, 'pugon', (4 + RECIPES[o.recipe].level * 2 + (t.baked[o.recipe] ? 0 : 4)) * mult);
  if (o.by) addXp(Math.round(6 * mult));
  t.baked[o.recipe] = true;
  if (++S.mastery.batches % 4 === 0 && M.has(S, 'sayang')) S.pantry.flour++;
  S.ovens[i] = null; save(); return o.recipe;
}
export function tipBebang(money, xp) {
  S.money += money; S.today.gold += money;
  const up = addXp(xp); save(); return up;
}
export function sell(npcId, recipe, qty, mult = 1) {
  if (!(S.bread[recipe] >= qty)) return null;
  const fav = NEIGHBORS.find(n => n.id === npcId)?.likes === recipe; // bulk buyers aren't neighbors
  const base = RECIPES[recipe].price * qty;
  const tip = Math.round(base * (hearts(npcId) * (M.has(S, 'town') ? 0.07 : 0.05) + (M.has(S, 'bango') ? 0.1 : 0) + (fav ? 0.1 : 0) + (level().lv - 1) * 0.02 + (M.has(S, 'ngiti') ? 0.1 : 0)));
  S.bread[recipe] -= qty; const bonus = M.has(S, 'margin') ? Math.floor(qty / 3) : 0, before = hearts(npcId);
  const big = npcId === 'bulk' ? Math.round(base * .25) : 0; // paid extra for a large order
  const total = boost(base + tip + bonus + big, 'goldCarry');
  S.money += total; S.today.gold += total; S.served++;
  S.friends[npcId] = (S.friends[npcId] || 0) + (fav && M.has(S, 'loyal') ? 2 : 1);
  M.gain(S, 'tindahan', (3 + qty + (fav ? 2 : 0)) * mult);
  M.gain(S, 'kapwa', ((fav ? 4 : 0) + (hearts(npcId) > before ? 10 : 0)) * mult);
  const xp = Math.round((2 + qty + (fav ? 2 : 0)) * mult), up = addXp(xp);
  return { total, tip, xp, up };
}
export function buyPet(id) {
  const p = PETS[id];
  if (S.pets[id] || S.money < p.price) return false;
  S.money -= p.price; S.pets[id] = true; save(); return true;
}
// End of day: each cat adds 5% of what you earned today.
export function payPets() {
  const n = Object.keys(S.pets).filter(k => S.pets[k]).length;
  const gold = Math.round(S.today.gold * n * 5 / 100), xp = Math.round(S.today.xp * n * 5 / 100);
  S.money += gold; S.xp += xp; S.today = { gold: 0, xp: 0 };
  return gold || xp ? `Your cats brought luck: +₱${gold}, +${xp} XP` : null;
}
export function buyEquipment(id) {
  const e = EQUIPMENT[id];
  if (S.owned[id] || S.money < e.price || level().lv < e.level) return false;
  S.money -= e.price; S.owned[id] = true; save(); return true;
}
export function buyFurniture(id) {
  const f = FURNITURE[id];
  if (S.money < f.price || level().lv < f.level) return false;
  S.money -= f.price; S.furniture.push({ uid: S.nextUid++, id, x: 0, z: 0, r: 0, placed: false }); save(); return true;
}
export function placeFurniture(id) {
  const it = S.furniture.find(i => i.id === id && !i.placed);
  const spot = it && findSpot(it, S.furniture);
  if (!spot) return null;
  Object.assign(it, spot, { placed: true }); save(); return it.uid;
}
export function storeFurniture(uid) {
  const it = S.furniture.find(i => i.uid === uid);
  if (it) { it.placed = false; save(); }
}
export function buff(kind) {
  if (S.stage < 2) return 0;
  const n = S.furniture.filter(i => i.placed && FURNITURE[i.id]?.buff === kind).length;
  return Math.min(BUFFS[kind].max, n * BUFFS[kind].per);
}
export function setPaint(id) {
  if (!S.paints[id]) {
    if (S.money < PAINTS[id].price) return false;
    S.money -= PAINTS[id].price; S.paints[id] = true;
  }
  S.paint = id; save(); return true;
}

export function chat(id) {
  const t = M.daily(S);
  if (t.talked[id]) return;
  t.talked[id] = true; if (M.has(S, 'bayanihan')) S.pantry.flour++; M.gain(S, 'kapwa', 6); save();
}

// Hiring pays today's wage; each new day pays again, or they go home.
export function hire(id) {
  if (id && (S.money < HELPERS[id].wage || S.helper === id)) return false;
  if (id) S.money -= HELPERS[id].wage;
  S.helper = id || null; save(); return true;
}
export function payDay() {
  const h = HELPERS[S.helper];
  if (!h) return '';
  if (S.money < h.wage) { S.helper = null; return `${h.name} went home: not enough for the ₱${h.wage} wage.`; }
  S.money -= h.wage; return `Paid ${h.name} ₱${h.wage} for today.`;
}

// A friendly safety net so the player can never get stuck.
export function utang() {
  const broke = S.money < 12 && !Object.values(S.bread).some(n => n > 0)
    && !S.ovens.some(Boolean) && !canBake('pandesal');
  if (!broke) return false;
  S.pantry.flour += 2; S.pantry.yeast += 2; S.pantry.sugar += 2; save(); return true;
}
