// Pure game rules + save data. No DOM or 3D here, so future automation
// (helpers, auto-bake) can call these same actions.
import { FARE } from './town.js';
import { STAGES } from './layout.js';
import { INGREDIENTS, RECIPES, DECOR, PAINTS, NEIGHBORS } from './data.js';

const KEY = 'pandeserya-save-v2';
const fresh = () => ({
  stage: 0, area: 'home', suki: {}, money: 10,
  pantry: { flour: 2, yeast: 2, sugar: 2, butter: 0, coconut: 0, cheese: 0 },
  bread: { pandesal: 0, pandecoco: 0, spanish: 0, ensaymada: 0 },
  ovens: [null, null], // { recipe, start, end }
  owned: {}, hidden: {}, paints: { cream: true }, paint: 'cream',
  served: 0, xp: 0, friends: {}, day: 1, clock: 0,
  settings: { music: true, sfx: true, skill: true, autoDay: false }, seenIntro: false,
  look: { skin: 0xc98e62, shirt: 0xf2b84b, pants: 0x5d7a55, hair: 0x2c1c14, style: 'baker', apron: 0xfffaf0, cap: 0xd8503c },
  skills: {},
});

export let S = fresh();
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) {
      const f = fresh();
      S = { ...f, ...d };
      for (const k of ['pantry', 'bread', 'settings', 'look']) S[k] = { ...f[k], ...d[k] };
    }
  } catch { /* storage unavailable: play unsaved */ }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
export function reset() { S = fresh(); save(); }

export const unlocked = id => S.served >= RECIPES[id].unlock && S.stage >= (RECIPES[id].stage || 0);
// Makeshift tools make smaller, slower batches.
export const batchOf = id => RECIPES[id].batch - (S.stage === 0 ? 2 : 0) + (S.skills.dagdag ? 1 : 0);
export const timeOf = id => Math.round(RECIPES[id].time * [1.5, 1.1, 1][S.stage] * (S.skills.uling ? .9 : 1) * (S.skills.bilis ? .85 : 1));
export function upgrade() {
  const next = STAGES[S.stage + 1];
  if (!next || S.money < next.cost || level().lv < next.level || S.ovens.some(Boolean)) return false;
  S.money -= next.cost; S.stage++; save(); return true;
}
export const ovenCount = () => (S.stage >= 2 && S.owned.oven2 ? 2 : 1);
export const canBake = id => unlocked(id) && Object.entries(RECIPES[id].needs).every(([k, n]) => S.pantry[k] >= n);
export const hearts = id => Math.min(5, Math.floor((S.friends[id] || 0) / 3));

// Baker level: each level needs 50 XP more than the last.
export function level(xp = S.xp) {
  let lv = 1, need = 60;
  while (xp >= need) { xp -= need; lv++; need += 50; }
  return { lv, into: xp, need };
}
export function addXp(n) {
  const before = level().lv;
  S.xp += n; save();
  return level().lv > before ? level().lv : null;
}
// Delivery to your door costs more than walking the palengke.
export const priceOf = (id, market = false) => Math.max(1, (market ? INGREDIENTS[id].price : Math.ceil(INGREDIENTS[id].price * 1.5)) - (S.skills.tawad ? 1 : 0));
export function ride(to) {
  if (S.area === to) return false;
  if (to === 'bayan') { if (S.money < FARE) return false; S.money -= FARE; }
  S.area = to; save(); return true;
}
export function buy(id, qty = 1, vendor = null) {
  const cost = priceOf(id, !!vendor) * qty;
  if (S.money < cost) return false;
  S.money -= cost; S.pantry[id] += qty;
  // Every fifth visit to a stall, a suki gets one extra.
  let free = false;
  if (vendor) { S.suki[vendor] = (S.suki[vendor] || 0) + 1; if (S.suki[vendor] % 5 === 0) { S.pantry[id]++; free = true; } }
  save(); return { free };
}
export function startBake(id, now = Date.now()) {
  if (S.area !== 'home') return false;
  const i = S.ovens.findIndex((o, n) => !o && n < ovenCount());
  if (i < 0 || !canBake(id)) return false;
  for (const [k, n] of Object.entries(RECIPES[id].needs)) S.pantry[k] -= n;
  S.ovens[i] = { recipe: id, start: now, end: now + timeOf(id) * 1000 };
  save(); return true;
}
export function collect(i, now = Date.now()) {
  const o = S.ovens[i];
  if (!o || now < o.end) return null;
  S.bread[o.recipe] += batchOf(o.recipe);
  S.ovens[i] = null; save(); return o.recipe;
}
export function sell(npcId, recipe, qty) {
  if (!(S.bread[recipe] >= qty)) return null;
  const fav = NEIGHBORS.find(n => n.id === npcId).likes === recipe;
  const base = RECIPES[recipe].price * qty;
  const tip = Math.round(base * (hearts(npcId) * 0.05 + (fav ? 0.1 : 0) + (level().lv - 1) * 0.02 + (S.skills.ngiti ? 0.1 : 0)));
  const before = Object.keys(RECIPES).filter(unlocked);
  S.bread[recipe] -= qty; S.money += base + tip; S.served++;
  S.friends[npcId] = (S.friends[npcId] || 0) + 1;
  const newRecipe = Object.keys(RECIPES).find(r => unlocked(r) && !before.includes(r));
  save();
  return { total: base + tip, tip, newRecipe };
}
export function buyDecor(id) {
  if (S.owned[id] || S.money < DECOR[id].price) return false;
  S.money -= DECOR[id].price; S.owned[id] = true; save(); return true;
}
export function toggleDecor(id) { S.hidden[id] = !S.hidden[id]; save(); }
export function setPaint(id) {
  if (!S.paints[id]) {
    if (S.money < PAINTS[id].price) return false;
    S.money -= PAINTS[id].price; S.paints[id] = true;
  }
  S.paint = id; save(); return true;
}

export const points = () => level().lv - 1 - Object.keys(S.skills).length;
export function learn(id) {
  if (S.skills[id] || points() < 1) return false;
  S.skills[id] = true; save(); return true;
}

// A friendly safety net so the player can never get stuck.
export function utang() {
  const broke = S.money < 12 && !Object.values(S.bread).some(n => n > 0)
    && !S.ovens.some(Boolean) && !canBake('pandesal');
  if (!broke) return false;
  S.pantry.flour += 2; S.pantry.yeast += 2; S.pantry.sugar += 2; save(); return true;
}
