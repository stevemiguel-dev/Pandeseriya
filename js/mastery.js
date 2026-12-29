// Activity-based mastery: pure rules, no DOM. Add disciplines, milestones or synergies here.
// Unlocks are derived from XP, so only XP (plus small anti-farming counters) is saved.
export const MAX = 25;
export const TIERS = [[25, 'Legendary'], [20, 'Master'], [15, 'Expert'], [10, 'Journeyman'], [5, 'Apprentice'], [1, 'Novice']];
export const tier = lv => TIERS.find(t => lv >= t[0])[1];
// [level, id, name, effect]
export const DISCIPLINES = {
  masa: { name: 'Masa', title: 'Baking', earn: 'Knead well, then take the finished bread out.', nodes: [
    [3, 'steady', 'Steady Hands', 'The kneading needle moves slower.'],
    [5, 'aral', 'Lola’s Lessons', '+25% baker XP from kneading.'],
    [8, 'wide', 'Malambot na Masa', 'Bigger sweet spot on the dial.'],
    [12, 'forgive', 'Gentle Touch', 'One more missed knead is forgiven.'],
    [20, 'panadero', 'Master Panadero', 'A flawless knead adds 1 bread.']] },
  pugon: { name: 'Pugon', title: 'Oven', earn: 'Take baked bread out. New recipes and variety each day earn more.', nodes: [
    [3, 'uling', 'Good Uling', 'Bread bakes 10% faster.'],
    [8, 'dagdag', 'Dagdag', '+1 bread in every batch.'],
    [16, 'bilis', 'Pugon Specialist', 'Another 15% faster.']] },
  tindahan: { name: 'Tindahan', title: 'Selling', earn: 'Sell bread to neighbors.', nodes: [
    [3, 'ngiti', 'Sweet Ngiti', '+10% tips.'],
    [8, 'pasensya', 'Kwentuhan', 'Neighbors wait 40s longer.'],
    [12, 'balik', 'Balik-balik', 'Customers arrive sooner.'],
    [20, 'favorite', 'Neighborhood Favorite', 'Bulk orders: up to 2 more bread.']] },
  sangkap: { name: 'Sangkap', title: 'Purchasing', earn: 'Buy ingredients (up to 40 XP a day).', nodes: [
    [3, 'tawad', 'Tawad', 'Ingredients cost ₱1 less.'],
    [8, 'bulk', 'Pakyawan', 'Buy 5, pay for 4.'],
    [12, 'deal', 'Supplier Deal', 'Free stall extra every 4th purchase, not 5th.'],
    [20, 'suki', 'Trusted Suki', 'Delivery costs the same as the palengke.']] },
  kapwa: { name: 'Kapwa', title: 'Community (Pakikipagkapwa)', earn: 'Chat in town (once a day each), bring neighbors their favorite, earn hearts.', nodes: [
    [3, 'kilala', 'Familiar Face', 'Neighbors wait 20s longer.'],
    [8, 'request', 'Personal Requests', 'Neighbors ask for their favorite more often.'],
    [12, 'tampo', 'Walang Tampo', 'Missing an order no longer costs friendship.'],
    [20, 'town', 'Town Favorite', 'Each heart adds 7% tip instead of 5%.']] },
};
// Each needs level 8 in both.
export const SYNERGIES = [
  ['crumb', 'masa', 'pugon', 'Even Crumb', 'Careless kneading ruins 1 less bread.'],
  ['sayang', 'masa', 'sangkap', 'Walang Sayang', 'Every 4th batch saves 1 flour.'],
  ['bango', 'masa', 'tindahan', 'Ang Bango', '+10% tips on your baking.'],
  ['margin', 'sangkap', 'tindahan', 'Good Margins', '+₱1 for every 3 bread sold.'],
  ['mainit', 'pugon', 'tindahan', 'Mainit Pa', 'Neighbors wait 20s longer for fresh bread.'],
  ['bayanihan', 'sangkap', 'kapwa', 'Bayanihan', 'Your first chat with each townsperson daily gets you 1 flour.'],
  ['loyal', 'tindahan', 'kapwa', 'Loyal Suki', 'A favorite order counts as 2 visits.'],
];

export const need = lv => 30 + 15 * (lv - 1);
export const total = lv => { let n = 0; for (let i = 1; i < lv; i++) n += need(i); return n; };
export function levelOf(xp = 0) {
  let lv = 1;
  while (lv < MAX && xp >= need(lv)) xp -= need(lv++);
  return { lv, into: lv < MAX ? xp : need(lv), need: need(lv) };
}
export const fresh = () => ({ xp: { masa: 0, pugon: 0, tindahan: 0, sangkap: 0, kapwa: 0 }, log: [], today: {}, spent: 0, batches: 0 });
export const lvOf = (S, d) => levelOf(S.mastery.xp[d]).lv;
export function has(S, id) {
  const syn = SYNERGIES.find(s => s[0] === id);
  if (syn) return lvOf(S, syn[1]) >= 8 && lvOf(S, syn[2]) >= 8;
  return Object.entries(DISCIPLINES).some(([d, x]) => x.nodes.some(n => n[1] === id && lvOf(S, d) >= n[0]));
}
export const news = []; // unlock messages waiting for the UI
export function gain(S, d, n) {
  if (!(n > 0)) return;
  const before = lvOf(S, d), syn = SYNERGIES.filter(s => has(S, s[0])).length;
  S.mastery.xp[d] += Math.round(n);
  const after = lvOf(S, d), x = DISCIPLINES[d], got = [];
  if (after === before) return;
  if (tier(after) !== tier(before)) got.push(`${x.name}: you are now ${tier(after)}!`);
  for (const [lv, , name] of x.nodes) if (lv > before && lv <= after) got.push(`${x.name} unlocked ${name}`);
  SYNERGIES.filter(s => has(S, s[0])).slice(syn).length && got.push('A new mastery synergy is active!');
  if (!got.length) got.push(`${x.name} mastery level ${after}`);
  news.push(...got); S.mastery.log = [...got.reverse(), ...S.mastery.log].slice(0, 6);
}
// Daily counters stop repeat farming.
export function daily(S) {
  if (S.mastery.today.day !== S.day) S.mastery.today = { day: S.day, baked: {}, talked: {}, sangkap: 0 };
  return S.mastery.today;
}
// Old saves: bought skills stay unlocked, and past sales and friendships count.
export function migrate(S) {
  S.mastery = fresh();
  const old = { steady: ['masa', 3], aral: ['masa', 5], wide: ['masa', 8], uling: ['pugon', 3], dagdag: ['pugon', 8], bilis: ['pugon', 16], ngiti: ['tindahan', 3], pasensya: ['tindahan', 8], tawad: ['sangkap', 3] };
  const x = S.mastery.xp, friends = Object.values(S.friends || {}).reduce((a, b) => a + b, 0);
  x.tindahan = Math.min(total(15), (S.served || 0) * 6);
  x.masa = x.pugon = Math.min(total(12), (S.served || 0) * 4);
  x.kapwa = Math.min(total(12), friends * 4);
  for (const id in S.skills || {}) if (S.skills[id] && old[id]) { const [d, lv] = old[id]; x[d] = Math.max(x[d], total(lv)); }
  delete S.skills;
}
