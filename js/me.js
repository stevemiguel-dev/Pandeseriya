// Character looks and the baker's skill tree. Add colors, styles or skills here.
import * as G from './state.js';

export const LOOKS = {
  skin: { name: 'Skin', colors: [0xe0ae84, 0xd9a074, 0xc98e62, 0xb77a50, 0xa86f48, 0x8a5a3a] },
  hair: { name: 'Hair color', colors: [0x2c1c14, 0x1f1612, 0x4a2c20, 0x8a5434, 0xd9d4cf, 0xa5503c] },
  shirt: { name: 'Shirt', colors: [0xf2b84b, 0xe27d8f, 0x4f8fc0, 0x9dc4a0, 0xcdb8df, 0xffffff] },
  apron: { name: 'Apron', colors: [0xfffaf0, 0xfff1a8, 0xf4c7cf, 0xbfd8a6, 0xa9d3d6, 0xc4503c] },
  pants: { name: 'Pants', colors: [0x5d7a55, 0x35517a, 0x4a4a52, 0x8a6f5a, 0x6d5a8c, 0xc4503c] },
};
const STYLES = { baker: 'Toque', short: 'Short', bun: 'Bun', pony: 'Ponytail', long: 'Long', cap: 'Cap' };

// Each branch is learned top to bottom. One point per baker level.
export const SKILLS = {
  'Masa (kneading)': {
    steady: { name: 'Steady Hands', note: 'Skill check needle moves slower.' },
    wide: { name: 'Malambot na Masa', note: 'Bigger sweet spot on the dial.' },
    aral: { name: 'Lola’s Lessons', note: '+25% XP from baking.' },
  },
  'Pugon (baking)': {
    uling: { name: 'Good Uling', note: 'Bread bakes 10% faster.' },
    dagdag: { name: 'Dagdag', note: '+1 bread in every batch.' },
    bilis: { name: 'Master Panadero', note: 'Another 15% faster.' },
  },
  'Tindahan (selling)': {
    ngiti: { name: 'Sweet Ngiti', note: '+10% tips.' },
    pasensya: { name: 'Kwentuhan', note: 'Neighbors wait 60s longer.' },
    tawad: { name: 'Tawad', note: 'Ingredients cost ₱1 less.' },
  },
};

const css = n => '#' + n.toString(16).padStart(6, '0');

export const meView = () => ['Ikaw (you)', Object.entries(LOOKS).map(([part, { name, colors }]) =>
  `<h3>${name}</h3><div class="actions">${colors.map((c, i) =>
    `<button class="swatch paint ${G.S.look[part] === c ? 'on' : ''}" style="background:${css(c)}" data-do="look" data-id="${part}" data-n="${c}" aria-label="${name} ${i + 1}" aria-pressed="${G.S.look[part] === c}"></button>`).join('')}</div>`).join('') +
  `<h3>Hairstyle</h3><div class="actions">${Object.entries(STYLES).map(([id, t]) =>
    `<button class="btn ${G.S.look.style === id ? '' : 'ghost'}" data-do="style" data-id="${id}" aria-pressed="${G.S.look.style === id}">${t}</button>`).join('')}</div>`];

export const skillsView = () => ['Skill tree', `<p class="sub">Points to spend: <b>${G.points()}</b>. You get 1 per baker level.</p>` +
  Object.entries(SKILLS).map(([branch, nodes]) => {
    let open = true;
    return `<h3>${branch}</h3>` + Object.entries(nodes).map(([id, s]) => {
      const got = !!G.S.skills[id], ready = open;
      open = got;
      return `<div class="row ${got || ready ? '' : 'locked'}"><div class="grow"><b>${s.name}</b><div><small>${s.note}</small></div></div>
        ${got ? '<span class="tag">Learned</span>' : `<button class="btn" data-do="learn" data-id="${id}" ${ready && G.points() > 0 ? '' : 'disabled'}>Learn</button>`}</div>`;
    }).join('');
  }).join('')];
