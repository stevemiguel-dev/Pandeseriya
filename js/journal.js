// The Mastery Journal: a connected board of the five disciplines.
import * as G from './state.js';
import { DISCIPLINES as D, SYNERGIES, levelOf, tier, has, MAX } from './mastery.js';
let picked = 'masa';
export const pick = id => { picked = id; };
const AT = { masa: [160, 40], pugon: [272, 112], sangkap: [48, 112], kapwa: [91, 222], tindahan: [229, 222] };
export function journalView() {
  const S = G.S, lv = d => levelOf(S.mastery.xp[d]);
  const lines = SYNERGIES.filter(s => s[0] !== 'bango' && s[0] !== 'margin').map(([id, a, b]) => `<line x1="${AT[a][0]}" y1="${AT[a][1]}" x2="${AT[b][0]}" y2="${AT[b][1]}" class="${has(S, id) ? 'on' : ''}"/>`).join('');
  const nodes = Object.entries(AT).map(([d, [x, y]]) => `<button class="mnode ${picked === d ? 'on' : ''}" style="left:${x / 3.2}%;top:${y / 2.62}%" data-do="node" data-id="${d}" aria-pressed="${picked === d}"><b>${D[d].name}</b><small>Lv ${lv(d).lv}</small></button>`).join('');
  const x = D[picked], p = lv(picked), next = x.nodes.find(n => n[0] > p.lv);
  return ['Mastery journal', `<div class="board"><svg viewBox="0 0 320 262" aria-hidden="true">${lines}</svg>${nodes}</div>
    <h3>${x.title}: ${tier(p.lv)}, level ${p.lv}</h3><p class="sub">${x.earn}</p>
    <div class="bar"><u style="width:${p.into / p.need * 100}%"></u></div>
    <small>${p.lv < MAX ? `${p.into}/${p.need} XP` : 'Highest level'}${next ? ` · Next: ${next[2]} at level ${next[0]}` : ''}</small>
    <div class="path">${x.nodes.map(([l, , name, note]) => `<div class="${p.lv >= l ? 'got' : ''}"><b>${name}</b><br><small>${p.lv >= l ? 'Active' : 'Level ' + l} · ${note}</small></div>`).join('')}</div>
    <h3>Synergies</h3>${SYNERGIES.map(([id, a, b, name, note]) => `<div class="row ${has(S, id) ? '' : 'locked'}"><div class="grow"><b>${name}</b><div><small>${D[a].name} 8 + ${D[b].name} 8 · ${note}</small></div></div>${has(S, id) ? '<span class="tag">Active</span>' : ''}</div>`).join('')}
    <h3>Recent achievements</h3><p class="sub">${S.mastery.log.join('<br>') || 'Bake, sell, shop and chat. Your first milestone will show here.'}</p>`];
}
