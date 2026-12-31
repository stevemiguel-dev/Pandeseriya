// HTML overlay: HUD, panels, speech bubbles and toasts.
import * as THREE from 'three';
import { HELPERS } from './katulong.js';
import * as G from './state.js';
import { PETS } from './pets.js';
import { account } from './cloud.js';
import { INGREDIENTS, RECIPES, EQUIPMENT, PAINTS, NEIGHBORS } from './data.js';
import { STAGES, layoutFor } from './layout.js';
import { sfx, applyAudio } from './audio.js';
import { VENDORS, TOWNSFOLK, FARE } from './town.js';
import { icon } from './icons.js';
import { FURNITURE, CATEGORIES, BUFFS } from './furniture.js';
import { createOrderGame, REWARD, TESTS } from './bebang.js';
import { createSkillCheck } from './skill.js';
import { meView } from './me.js';
import { journalView, pick } from './journal.js';
import { has, news } from './mastery.js';
import { CHAPTERS, nextChapter } from './story.js';
import { preview, portrait } from './preview.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const breadIcon = id => icon(id);

export function createUI(game) {
  let friendTab = 'neighbors', page = 0, editing = false, calm = 0, view = null, arg = null, confirmReset = false;
  const panel = $('book'), body = $('panel-body'), bubbles = new Map(), ovenTags = [0, 1].map(() => $('layer').appendChild(el('div', 'oventag')));
  const v = new THREE.Vector3();
  let cam = null, baked = null, riding = false, said = '';
  const skill = createSkillCheck(grades => {
    const gain = grades.reduce((n, g) => n + { great: 4, good: 2, miss: 0 }[g], 0);
    // One miss is forgiven; after that, bread gets ruined.
    const lost = G.S.served ? Math.max(0, grades.filter(g => g === 'miss').length - 1 - (has(G.S, 'forgive') ? 1 : 0) - (has(G.S, 'crumb') ? 1 : 0)) : 0;
    const oven = G.S.ovens.filter(Boolean).sort((a, b) => b.start - a.start)[0];
    const clean = grades.every(g => g === 'great');
    if (oven) { oven.masa = grades.reduce((n, g) => n + { great: 4, good: 2, miss: 0 }[g], 0); oven.perfect = clean; G.save(); }
    if (lost && oven) { oven.lost = lost; G.save(); toast(`Careless kneading: ${lost} bread ruined.`); }
    const perfect = grades.every(g => g === 'great');
    award(4 + gain + (perfect ? 4 : 0), perfect ? 'Flawless batch!' : baked);
  });
  function award(xp, why) {
    if (has(G.S, 'aral')) xp = Math.round(xp * 1.25);
    const up = G.addXp(xp);
    toast(`+${xp} XP · ${why}`);
    levelUp(up); hud();
  }
  function levelUp(up) {
    if (!up) return;
    sfx('unlock'); toast(`Baker level ${up}! Tips go up 2%.`, true);
    const names = [...Object.values(RECIPES), ...Object.values(FURNITURE)].filter(x => x.level === up).map(x => x.name);
    if (names.length) toast(`Unlocked: ${names.join(', ')}`, true);
  }

  const buyButton = (act, id, x) => G.level().lv < x.level ? `<span class="tag">Level ${x.level}</span>`
    : `<button class="btn" data-do="${act}" data-id="${id}" ${G.S.money >= x.price ? '' : 'disabled'}>₱${x.price}</button>`;
  function shopView() {
    const home = G.S.area === 'home';
    const rows = Object.keys(CATEGORIES).map(cat => `<h3>${CATEGORIES[cat]}</h3>` + Object.entries(FURNITURE).filter(([, f]) => f.cat === cat).map(([id, f]) => {
      const mine = G.S.furniture.filter(i => i.id === id), stored = mine.filter(i => !i.placed).length;
      const info = f.buff ? `Buff: ${BUFFS[f.buff].text(BUFFS[f.buff].per)} (max ${BUFFS[f.buff].max})` : f.set ? `${f.set} collection · looks only` : 'Looks only';
      return `<div class="row">${thumb(id)}<div class="grow"><b>${f.name}</b><div><small>${info}${mine.length ? ` · placed ${mine.length - stored}, stored ${stored}` : ''}</small></div></div>
        ${stored && home ? `<button class="btn ghost" data-do="place" data-id="${id}">Place</button>` : ''}${buyButton('furni', id, f)}</div>`;
    }).join('')).join('');
    const equip = Object.entries(EQUIPMENT).map(([id, e]) => `<div class="row">${icon(id)}<div class="grow"><b>${e.name}</b><div><small>${e.note}</small></div></div>${G.S.owned[id] ? '<span class="tag">Installed</span>' : buyButton('equip', id, e)}</div>`).join('');
    const active = Object.keys(BUFFS).filter(k => G.buff(k)).map(k => BUFFS[k].text(G.buff(k))).join(' · ');
    return `<p class="sub">Collection bonus: +${G.collectionBonus()}% gold and XP</p><p class="sub">Active buffs: ${active || 'none yet'}</p>${home ? '<button class="btn big" data-do="arrange">Arrange furniture</button>' : ''}${rows}<h3>Equipment (fixed)</h3>${equip}`;
  }

  const hearts = n => '♥'.repeat(n) + '<i>' + '♡'.repeat(5 - n) + '</i>';
  const needs = r => Object.entries(r.needs).map(([k, n]) =>
    `<span class="need ${G.S.pantry[k] < n ? 'short' : ''}">${icon(k)}${INGREDIENTS[k].name} ${G.S.pantry[k]}/${n}</span>`).join('') + Object.entries(r.uses || {}).map(([k, n]) =>
    `<span class="need ${G.S.bread[k] < n ? 'short' : ''}">${icon(k)}${RECIPES[k].name} ${G.S.bread[k]}/${n}</span>`).join('');
  const open_ = x => (x.stage || 0) <= G.S.stage; // hide panaderya goods until you have one

  const VIEWS = {
    intro: () => chapterView('intro'),
    story: id => chapterView(id),
    peek: id => [FURNITURE[id].name, `<img class="big-preview" src="${preview(id)}" alt="${FURNITURE[id].name}"><p class="sub">₱${FURNITURE[id].price} · baker level ${FURNITURE[id].level}</p><button class="btn big" data-do="view" data-id="decor">Back to shop</button>`],
    bake: () => {
      const free = G.S.ovens.some((o, i) => !o && i < G.ovenCount());
      const running = G.S.ovens.map((o, i) => o && i < G.ovenCount() ? `<div class="row oven" data-oven="${i}">${breadIcon(o.recipe)}<div class="grow"><b>Oven ${i + 1}: ${RECIPES[o.recipe].name}</b><div class="bar"><u></u></div></div><button class="btn" data-do="collect" data-id="${i}">Take out</button></div>` : '').join('');
      return [`Bake · ${STAGES[G.S.stage].tool}`, running + Object.entries(RECIPES).map(([id, r]) => (r.stage || 0) > G.S.stage ? `<div class="row locked">${breadIcon(id)}<div class="grow"><b>${r.name}</b><div><small>Needs a real pugon (your own panaderya)</small></div></div></div>` : G.unlocked(id) ? `
        <div class="row">${breadIcon(id)}<div class="grow"><b>${r.name}</b> <small>makes ${G.batchOf(id)} · ${G.timeOf(id)}s · ₱${r.price} each</small><div>${needs(r)}</div></div>
        <button class="btn" data-do="bake" data-id="${id}" ${free && G.canBake(id) && G.S.area === 'home' ? '' : 'disabled'}>Bake</button></div>` : `
        <div class="row locked">${breadIcon(id)}<div class="grow"><b>${r.name}</b><div><small>Unlocks at baker level ${r.level}</small></div></div></div>`).join('') +
        `<button class="btn ghost" data-do="view" data-id="pantry">Buy ingredients</button>`];
    },
    stall: v => [VENDORS[v].name, `<p class="quote">“${said}”</p>${VENDORS[v].goods.filter(id => open_(INGREDIENTS[id])).map(id => shopRow(id, v)).join('')}
      <p class="sub">Suki: ${(G.S.suki[v] || 0) % 5}/5 purchases to a free extra</p>`],
    talk: id => [TOWNSFOLK[id].name, `<p class="sub">${TOWNSFOLK[id].role}</p><p class="quote">“${said}”</p><button class="btn big" data-do="chat">Kwentuhan pa</button>`],
    pantry: () => G.S.area === 'bayan' ? ['Buy', '<p class="quote">You’re in town! Walk up to a stall in the palengke.</p>'] : ['Delivery to your door', `<p class="sub">The palengke in the bayan is cheaper.</p>` + Object.keys(INGREDIENTS).filter(id => open_(INGREDIENTS[id])).map(id => shopRow(id)).join('')],
    stock: () => ['Inventory', `${(l => `<div class="levelline">Baker level ${l.lv}<div class="bar"><u style="width:${l.into / l.need * 100}%"></u></div><small>${l.into}/${l.need}</small></div>`)(G.level())}<h3>Fresh bread (${G.stockCount()}/${G.stockCap()})</h3><div class="grid">${Object.entries(RECIPES).filter(([, r]) => open_(r)).map(([id, r]) => `<div class="card">${breadIcon(id)}<b>${G.S.bread[id]}</b><small>${r.name}</small></div>`).join('')}</div>
      <h3>Ingredients</h3><div class="grid">${Object.entries(INGREDIENTS).filter(([, i]) => open_(i)).map(([id, i]) => `<div class="card">${icon(id)}<b>${G.S.pantry[id]}</b><small>${i.name}</small></div>`).join('')}</div>`],
    decor: () => G.S.stage < 2 ? upgradeView() : ['Furniture shop', shopView() +
      `<h3>Wall paint</h3><div class="grid">${Object.entries(PAINTS).map(([id, p]) => `<button class="card paint ${G.S.paint === id ? 'on' : ''}" data-do="paint" data-id="${id}" ${G.S.paints[id] || G.S.money >= p.price ? '' : 'disabled'}><span class="swatch" style="background:#${p.hex.toString(16).padStart(6, '0')}"></span><small>${p.name}</small><b>${G.S.paint === id ? 'On wall' : G.S.paints[id] ? 'Use' : '₱' + p.price}</b></button>`).join('')}</div>`],
    serve: c => c.bratty ? [c.npc.name, `<p class="sub">${c.npc.role}</p><p class="quote">“${c.line}”</p><p class="sub">Her tests: <b>${Object.values(TESTS).join(' → ')}</b>. Pass all three to earn ₱${REWARD.money} and ${REWARD.xp} XP.</p>
      <div class="actions"><button class="btn big" data-do="order">Take her order</button><button class="btn ghost" data-do="decline">Not today</button></div>`] : [c.npc.name, `
      <p class="sub">${c.npc.role} · <span class="hearts">${hearts(G.hearts(c.npc.id))}</span></p>
      <p class="quote">“${c.line}”</p>
      <div class="row">${breadIcon(c.recipe)}<div class="grow"><b>${c.qty} × ${RECIPES[c.recipe].name}</b><div><small>You have ${G.S.bread[c.recipe]}</small></div></div><b>₱${c.qty * RECIPES[c.recipe].price}+</b></div>
      <div class="actions"><button class="btn big" data-do="serve" ${G.S.bread[c.recipe] >= c.qty ? '' : 'disabled'}>${G.S.bread[c.recipe] >= c.qty ? 'Sell' : 'Not enough bread'}</button>
      <button class="btn ghost" data-do="decline">Sorry, wala pa</button></div>`],
    friends: () => {
      const tabs = `<div class="subtabs">${[['neighbors', 'Neighbors'], ['pets', 'Pets'], ['katulong', 'Katulong']].map(([id, t]) => `<button class="btn ${friendTab === id ? '' : 'ghost'}" data-do="ftab" data-id="${id}" aria-pressed="${friendTab === id}">${t}</button>`).join('')}</div>`;
      const pages = {
        neighbors: () => `<p class="sub">${G.S.served} sales so far. Every 3 visits earns a heart, and hearts mean bigger tips.</p>` + NEIGHBORS.map(n => {
      const met = G.S.friends[n.id];
      return `<div class="row ${met ? '' : 'locked'}"><span class="face" style="--s:#${n.look.skin.toString(16)};--h:#${n.look.hair.toString(16).padStart(6, '0')};--c:#${n.look.shirt.toString(16).padStart(6, '0')}"></span><div class="grow"><b>${n.name}</b><div><small>${n.role}${met ? ' · loves ' + RECIPES[n.likes].name : ''}</small></div></div><span class="hearts">${hearts(G.hearts(n.id))}</span></div>`;
    }).join(''),
        pets: () => `<p class="sub">Each cat adds 5% of the day’s gold and XP when the day ends.</p>${Object.entries(PETS).map(([id, p]) => `<div class="row">${picture(id, p.name)}<div class="grow"><b>${p.name}</b> <small>${p.note}</small></div>${G.S.pets[id] ? '<span class="tag">Home</span>' : `<button class="btn" data-do="pet" data-id="${id}" ${G.S.money >= p.price ? '' : 'disabled'}>Adopt ₱${p.price}</button>`}</div>`).join('')}`,
        katulong: () => `${Object.entries(HELPERS).map(([id, h]) => `<div class="row">${picture(id, h.name)}<div class="grow"><b>${h.name}</b> <small>${h.role}</small><div><small>${h.xp > 1 ? `+${(h.xp - 1) * 100}% XP from their work` : 'No XP bonus'} · ${h.extra ? `+${h.extra} bread per batch` : 'normal batch'} · acts every ${h.every}s</small></div></div>
      <button class="btn" data-do="hire" data-id="${G.S.helper === id ? '' : id}" ${G.S.helper === id || G.S.money >= h.wage ? '' : 'disabled'}>${G.S.helper === id ? 'Send home' : `Hire ₱${h.wage}/day`}</button></div>`).join('')}`,
      };
      return [{ neighbors: 'Kapitbahay (neighbors)', pets: 'Pets', katulong: 'Katulong (daily wage)' }[friendTab], tabs + pages[friendTab]()];
    },

    me: meView,
    skills: journalView,
    settings: () => ['Settings', `
      <div class="row"><div class="grow"><b>Music</b></div><button class="btn" data-do="set" data-id="music">${G.S.settings.music ? 'On' : 'Off'}</button></div>
      <div class="row"><div class="grow"><b>Sound effects</b></div><button class="btn" data-do="set" data-id="sfx">${G.S.settings.sfx ? 'On' : 'Off'}</button></div>
      <div class="row"><div class="grow"><b>Baking skill checks</b><div><small>Off gives 6 XP per batch</small></div></div><button class="btn" data-do="set" data-id="skill">${G.S.settings.skill ? 'On' : 'Off'}</button></div>
      <div class="row"><div class="grow"><b>Auto next day</b></div><button class="btn" data-do="set" data-id="autoDay">${G.S.settings.autoDay ? 'On' : 'Off'}</button></div>    
      <p class="sub">${account.status}</p>
      ${account.enabled ? `<button class="btn" data-do="account">${account.label}</button>` : ''}
      <button class="btn ghost" data-do="view" data-id="intro">How to play</button>
      <button class="btn danger" data-do="reset">${confirmReset ? 'Tap again to erase everything' : 'Start over'}</button>`],
  };

  const chapterView = id => {
    const c = CHAPTERS[id], [art, text] = c.pages[page], more = page < c.pages.length - 1;
    return [c.title, `${art}<p class="quote">${text}</p><button class="btn big" data-do="${more ? 'story' : 'start'}">${more ? 'Next' : id === 'intro' ? 'Unpack Lola’s box' : 'Continue'}</button>`];
  };
  const thumb = id => `<button class="thumb" data-do="peek" data-id="${id}" aria-label="Look closer at ${FURNITURE[id].name}"><img src="${preview(id)}" alt=""></button>`;
  const picture = (id, name) => `<span class="thumb"><img src="${portrait(id)}" alt="${name}"></span>`;
  const line = list => list[Math.random() * list.length | 0];
  const shopRow = (id, vendor) => {
    const i = INGREDIENTS[id], have = G.S.pantry[id];
    const b = n => `<button class="btn" data-do="buy" data-id="${id}" data-n="${n}" ${vendor ? `data-v="${vendor}"` : ''} ${G.S.money >= G.costOf(id, n, !!vendor) ? '' : 'disabled'}>+${n} · ₱${G.costOf(id, n, !!vendor)}</button>`;
    return `<div class="row">${icon(id)}<div class="grow"><b>${i.name}</b><div><small>You have ${have}</small></div></div>${b(1)}${b(5)}</div>`;
  };
  function upgradeView() {
    const next = STAGES[G.S.stage + 1], lv = G.level().lv, busy = G.S.ovens.some(Boolean);
    const check = (ok, text) => `<div>${ok ? '✔' : '○'} ${text}</div>`;
    return ['Upgrade', `${G.S.area === 'home' ? '<button class="btn big" data-do="arrange">Arrange your kubo</button>' : ''}<p class="sub">Cooking with: <b>${STAGES[G.S.stage].tool}</b></p>
      <div class="row">${icon(G.S.stage ? 'house' : 'tin')}<div class="grow"><b>${G.S.stage ? 'Your own panaderya' : next.tool}</b><div><small>${next.pitch}</small></div></div></div>
      ${check(G.S.money >= next.cost, `Save ₱${next.cost} (you have ₱${G.S.money})`)}
      ${check(lv >= next.level, `Reach baker level ${next.level} (you are ${lv})`)}
      ${busy ? check(false, 'Take your bread out first') : ''}
      <button class="btn big" data-do="upgrade" ${G.S.money >= next.cost && lv >= next.level && !busy ? '' : 'disabled'}>${G.S.stage ? 'Move in' : 'Build it'} · ₱${next.cost}</button>
      <h3>Furniture waiting in your panaderya</h3><div class="grid">${Object.entries(FURNITURE).map(([id, f]) => `<div class="card">${thumb(id)}<small>${f.name}<br>₱${f.price}</small></div>`).join('')}</div>`];
  }
  function render() {
    if (!view) return;
    if (view === 'serve' && arg.state !== 'waiting') return close();
    const [title, html] = VIEWS[view](arg);
    $('panel-title').textContent = title;
    const tabbed = !['intro', 'story', 'peek', 'serve', 'stall', 'talk'].includes(view);
    $('tabs').hidden = !tabbed;
    if (tabbed) $('tabs').innerHTML = [['bake', 'Bake'], ['pantry', 'Buy'], ['stock', 'Stock'], ['decor', G.S.stage < 2 ? 'Upgrade' : 'Decor'], ['friends', 'Friends'],['me', 'Me'], ['skills', 'Mastery'], ['settings', 'More']]
      .map(([id, t]) => `<button data-tab="${id}" class="${view === id ? 'on' : ''}">${t}</button>`).join('');
    const scroll = body.scrollTop;
    body.innerHTML = html; body.scrollTop = scroll;
  }
  function open(name, a) {
    view = name; arg = a; if (name === 'intro' || name === 'story') page = 0;
    if (name === 'stall') said = line(VENDORS[a].lines);
    if (name === 'talk') G.chat(a);
    if (name === 'talk') said = line(TOWNSFOLK[a].lines); confirmReset = false; panel.hidden = false; body.scrollTop = 0; render(); sfx('click');
    (body.querySelector('.btn:not([disabled])') || $('close')).focus({ preventScroll: true });
  }
  function close() {
    if (view === 'intro') { G.S.seenIntro = true; G.save(); }
    if (view === 'story') { G.S.chapters[arg] = true; G.save(); }
    view = null; panel.hidden = true; document.activeElement?.blur();
  }
  function hud() {
    if (news.length) { sfx('unlock'); news.splice(0).forEach(t => toast(t, true)); }
    $('money').innerHTML = `${icon('coin')}<span>${G.S.money}</span>`;
    const have = Object.keys(RECIPES).filter(id => G.S.bread[id] > 0);
    $('stock').hidden = !have.length;
    $('stock').innerHTML = have.map(id => `<span title="${RECIPES[id].name}">${icon(id)}${G.S.bread[id]}</span>`).join('') + `<span title="Bread stock">${G.stockCount()}/${G.stockCap()}</span>`;
    const lv = G.level(), next = Object.values(RECIPES).find(r => lv.lv < r.level && (r.stage || 0) <= G.S.stage);
    const up = G.S.stage < 2 && STAGES[G.S.stage + 1];
    const oven = G.S.ovens.find(Boolean), waiting = game.customers.find(c => c.state === 'waiting');
    let goal = next ? `Lv ${lv.lv} (${lv.into}/${lv.need} XP) · ${next.name} at Lv ${next.level}` : 'All recipes unlocked. Make the bakery yours!';
    if (up) goal = `Goal: ${G.S.stage ? 'your own panaderya' : 'a lata oven'} · ₱${Math.min(G.S.money, up.cost)}/${up.cost} · Lv ${Math.min(G.level().lv, up.level)}/${up.level}`;
    if (G.S.served === 0) goal = !Object.values(G.S.bread).some(Boolean) ? (oven ? (Date.now() < oven.end ? 'Your pandesal is baking…' : 'Take the bread out!') : 'Cook pandesal in your kaldero') : waiting ? 'Serve your first neighbor at your table' : 'A neighbor is on the way…';
    if (G.S.area === 'bayan') goal = 'Buy at the palengke, then ride the KALYE jeepney home.';
    const missing = !G.hasItem('kaldero') ? 'kaldero' : !G.hasItem('mesa') ? 'selling table' : !G.hasItem('crates') ? 'supply crates' : !G.hasItem('banig') ? 'banig' : '';
    if (missing) goal = `Notebook → Upgrade → Arrange: set down your ${missing}`;
    else if (G.S.stage < 2 && G.S.clock >= .8) goal = 'It’s night. Sleep on your banig.';
    $('goal').textContent = goal;
  }
  function refresh() { hud(); render(); }

  body.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const { do: act, id, n, v: vendor } = b.dataset;
    if (act === 'chat') { said = line(TOWNSFOLK[arg].lines.filter(l => l !== said)); sfx('pop'); return render(); }
    if (act === 'story') { page++; sfx('pop'); return render(); }
    if (act === 'peek') return open('peek', id);
    if (act === 'start') { const first = view === 'intro'; sfx('bell'); close(); if (first && G.S.stage < 2 && G.S.kubo.some(i => !i.placed)) game.arrange(null); return; }
    if (act === 'view') return open(id);
    if (act === 'account') return account.toggle();
    if (act === 'bake' && G.startBake(id)) {
      sfx('bake'); hud(); close();
      baked = RECIPES[id].name;
      if (G.S.settings.skill) skill.begin(); else award(6, baked);
      return;
    }
    if (act === 'collect' && G.collect(+id)) sfx('pop');
    if (act === 'buy') {
      const got = G.buy(id, +n, vendor);
      if (got) { sfx('coin'); if (got.free) toast(`${VENDORS[vendor].name}: “Suki, dagdag ko na ’yan!” +1 ${INGREDIENTS[id].name}`, true); }
    }
    if (act === 'furni' && G.buyFurniture(id)) sfx('unlock');
    if (act === 'equip' && G.buyEquipment(id)) sfx('unlock');
    if (act === 'arrange') return game.arrange(null);
    if (act === 'place') {
      const uid = G.placeFurniture(id);
      if (!uid) { sfx('no'); return toast('No free space. Move or store something first.'); }
      game.changed(); return game.arrange(uid);
    }
    if (act === 'upgrade' && G.upgrade()) {
      sfx('unlock'); close(); game.changed(); hud();
      return toast(G.S.stage === 2 ? 'Your own panaderya! Spanish bread and ensaymada await.' : 'Lata oven built! Bigger, faster batches.', true);
    }
    if (act === 'paint' && G.setPaint(id)) sfx('pop');
    if (act === 'order') {
      const c = arg; close(); c.state = 'ordering'; // she waits while you listen
      visitor = c; return orderGame.begin();
    }
    if (act === 'serve') { const c = arg; close(); return game.serve(c); }
    if (act === 'decline') { const c = arg; close(); return game.decline(c); }
    if (act === 'look') { G.S.look[id] = +n; G.save(); sfx('pop'); }
    if (act === 'style') { G.S.look.style = id; G.save(); sfx('pop'); }
    if (act === 'pet' && G.buyPet(id)) sfx('unlock');
    if (act === 'hire' && G.hire(id)) sfx('unlock');
    if (act === 'node') { pick(id); sfx('pop'); }
    if (act === 'ftab') { friendTab = id; body.scrollTop = 0; sfx('click'); }
    if (act === 'set') { G.S.settings[id] = !G.S.settings[id]; G.save(); applyAudio(G.S.settings); sfx('click'); }
    if (act === 'reset') {
      if (!confirmReset) confirmReset = true;
      else { G.reset(); location.reload(); return; }
    }
    game.changed(); refresh();
  });
  $('close').onclick = close;
  $('tabs').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) open(t.dataset.tab); });
  $('book-btn').innerHTML = `${icon('notebook')}<small>notebook</small>`;
  $('book-btn').onclick = e => { open('bake'); e.currentTarget.blur(); };
  panel.addEventListener('pointerdown', e => { if (e.target === panel) close(); });
  document.querySelectorAll('[data-open]').forEach(b => (b.onclick = () => { open(b.dataset.open); b.blur(); }));
  $('act').onclick = () => game.interact();

  const toScreen = (pos, height) => {
    v.set(pos.x, height, pos.z).project(cam);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
  };
  const at = (node, pos, height) => { const [x, y] = toScreen(pos, height); node.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; };

  function toast(text, big) {
    const t = el('div', 'toast' + (big ? ' gold' : ''));
    t.textContent = text; $('toasts').appendChild(t);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => t.remove(), big ? 5500 : 3200);
  }
  function float(pos, text) {
    if (!cam) return;
    const f = el('div', 'float', '<span></span>'); f.firstChild.textContent = text;
    at(f, pos, 2.3); $('layer').appendChild(f); setTimeout(() => f.remove(), 1400);
  }

  const alarm = document.body.appendChild(el('button', 'btn'));
  alarm.style.cssText = 'position:fixed;left:50%;bottom:150px;translate:-50% 0;z-index:9;background:#fff1a8;white-space:nowrap';
  alarm.hidden = true;
  alarm.onclick = () => { alarm.blur(); const c = game.customers.find(c => c.bratty && c.state === 'waiting'); if (c) open('serve', c); };

  let timer = 0;
  function tick(camera, near, dt) {
    cam = camera;
    skill.update(dt);
    // A new chapter opens after a quiet moment.
    calm = view || skill.active || riding || editing || !G.S.seenIntro ? 0 : calm + dt;
    if (calm > 2.5) { calm = 0; const id = nextChapter({ ...G.S, lv: G.level().lv }); if (id) open('story', id); }
    for (const c of game.customers) {
      let b = bubbles.get(c);
      if (!b && c.state === 'waiting') {
        b = $('layer').appendChild(el('button', 'bubble'));
        b.setAttribute('aria-label', c.bratty ? `${c.npc.name} is waiting` : `${c.npc.name} wants ${c.qty} ${RECIPES[c.recipe].name}`);
        b.onclick = () => open('serve', c);
        bubbles.set(c, b);
      }
      if (b) {
        const ok = !c.bratty && G.S.bread[c.recipe] >= c.qty, html = c.bratty ? '❗' : `${icon(c.recipe)}×${c.qty}${ok ? ' <em>✓</em>' : ''}`;
        if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; }
        at(b, c.mesh.position, 2.15);
      }
    }
    for (const [c, b] of bubbles) if (c.state !== 'waiting' || !game.customers.includes(c)) { b.remove(); bubbles.delete(c); }
    // Pop-up while Aling Bebang is around. It never pauses the game.
    const nosy = game.customers.find(c => c.bratty && (c.state === 'arriving' || c.state === 'waiting'));
    alarm.hidden = !nosy || !!view || skill.active || orderGame.active || riding || editing;
    if (nosy) {
      const text = nosy.state === 'waiting' ? '❗ Aling Bebang is here! Tap to face her' : '❗ Aling Bebang is coming…';
      if (alarm.textContent !== text) alarm.textContent = text;
    }
    ovenTags.forEach((tag, i) => {
      const o = G.S.area === 'home' && i < G.ovenCount() && G.S.ovens[i];
      tag.hidden = !o;
      if (!o) return;
      const left = Math.max(0, o.end - Date.now()), p = 1 - left / (o.end - o.start);
      tag.textContent = left ? `${Math.ceil(left / 1000)}s` : 'Ready!';
      tag.style.setProperty('--p', Math.min(1, p));
      tag.classList.toggle('done', !left);
      const p3 = layoutFor(G.S.stage).ovenTags[i];
      at(tag, p3, p3.y);
    });
    const act = $('act');
    act.hidden = !near || !!view || skill.active;
    if (near) {
      const o = near.startsWith('oven') && G.S.ovens[+near[4]];
      const label = o && Date.now() >= o.end ? 'Take out bread' : { oven0: 'Bake', oven1: 'Bake', pantry: 'Open pantry', sakay: `Ride to the bayan · ₱${FARE}`, uwi: 'Ride home', ...Object.fromEntries(Object.entries(VENDORS).map(([k, x]) => ['stall_' + k, `Buy from ${x.name}`])), ...Object.fromEntries(Object.entries(TOWNSFOLK).map(([k, x]) => ['talk_' + k, `Talk to ${x.name}`])), catalog: G.S.stage < 2 ? 'Upgrade' : 'Decorate', counter: game.customers.some(c => c.state === 'waiting') ? 'Serve customer' : 'Check stock' }[near];
      if (act.dataset.l !== label) { act.dataset.l = label; act.innerHTML = `<kbd>E</kbd> ${label}`; }
    }
    if (view === 'bake') body.querySelectorAll('.oven').forEach(row => {
      const o = G.S.ovens[+row.dataset.oven];
      if (!o) return;
      const done = Date.now() >= o.end;
      row.querySelector('u').style.width = `${Math.min(100, (Date.now() - o.start) / (o.end - o.start) * 100)}%`;
      row.querySelector('button').disabled = !done;
    });
    timer += dt;
    if (timer > .4) { timer = 0; hud(); }
  }

  // the jeepney ride: cover the screen, swap areas underneath
  function ride(to, swap) {
    riding = true; close();
    const card = $('ride');
    card.querySelector('b').textContent = to === 'bayan' ? 'Bayad po! Papuntang bayan…' : 'Para po! Uuwi na…';
    card.hidden = false;
    setTimeout(() => { swap(); hud(); }, 700);
    setTimeout(() => { card.hidden = true; riding = false; }, 2000);
  }
  let visitor = null;
  const orderGame = createOrderGame((won, words) => {
    toast(`Aling Bebang: “${words}”`, true);
    if (won) {
      const up = G.tipBebang(REWARD.money, REWARD.xp);
      sfx('coin'); toast(`+₱${REWARD.money} · +${REWARD.xp} XP`); levelUp(up);
    }
    game.leave(visitor, won); refresh();
  });
  hud();
  return {
    ride, get riding() { return riding; }, get challenge() { return orderGame.active; },
    xp(n, up) { toast(`+${n} XP`); levelUp(up); hud(); },
    editing(on) { editing = on; for (const id of ['book-btn', 'goal']) $(id).style.visibility = on ? 'hidden' : ''; if (on) $('act').hidden = true; },
    open, close, refresh, tick, toast, float,
    clockLabel: s => { if ($('day').textContent !== s) $('day').textContent = s; },
    get modal() { return !!view || skill.active || orderGame.active || riding; },
  };
}
