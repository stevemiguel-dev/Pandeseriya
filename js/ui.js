// HTML overlay: HUD, panels, speech bubbles and toasts.
import * as THREE from 'three';
import * as G from './state.js';
import { INGREDIENTS, RECIPES, DECOR, PAINTS, NEIGHBORS } from './data.js';
import { STAGES, layoutFor } from './layout.js';
import { sfx, applyAudio } from './audio.js';
import { icon } from './icons.js';
import { createSkillCheck } from './skill.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const breadIcon = id => icon(id);

export function createUI(game) {
  let view = null, arg = null, confirmReset = false;
  const panel = $('book'), body = $('panel-body'), bubbles = new Map(), ovenTags = [0, 1].map(() => $('layer').appendChild(el('div', 'oventag')));
  const v = new THREE.Vector3();
  let cam = null, baked = null;
  const skill = createSkillCheck(grades => {
    const gain = grades.reduce((n, g) => n + { great: 10, good: 5, miss: 0 }[g], 0);
    const perfect = grades.every(g => g === 'great');
    award(10 + gain + (perfect ? 10 : 0), perfect ? 'Flawless batch!' : baked);
  });
  function award(xp, why) {
    const up = G.addXp(xp);
    toast(`+${xp} XP · ${why}`);
    if (up) { sfx('unlock'); toast(`Baker level ${up}! Customers now tip 2% more.`, true); }
    hud();
  }

  const hearts = n => '♥'.repeat(n) + '<i>' + '♡'.repeat(5 - n) + '</i>';
  const needs = r => Object.entries(r.needs).map(([k, n]) =>
    `<span class="need ${G.S.pantry[k] < n ? 'short' : ''}">${icon(k)}${INGREDIENTS[k].name} ${G.S.pantry[k]}/${n}</span>`).join('');

  const VIEWS = {
    intro: () => ['Maligayang pagdating!', `
      <p>You have ₱10, a leaky old kubo, one kaldero and a dream: a panaderya of your own.</p>
      <ol class="how">
        <li><b>Bake</b> in your kaldero over charcoal, then hit the <b>skill checks</b> for XP.</li>
        <li><b>Take out</b> the bread when the bell rings.</li>
        <li><b>Sell</b> to neighbors at your little table.</li>
        <li><b>Save up</b> for better tools, then your own shop.</li>
      </ol>
      <p class="hint">Click or tap to walk. Or use WASD / arrows, and E to interact.</p>
      <button class="btn big" data-do="start">Light the uling</button>`],
    bake: () => {
      const free = G.S.ovens.some((o, i) => !o && i < G.ovenCount());
      const running = G.S.ovens.map((o, i) => o && i < G.ovenCount() ? `<div class="row oven" data-oven="${i}">${breadIcon(o.recipe)}<div class="grow"><b>Oven ${i + 1}: ${RECIPES[o.recipe].name}</b><div class="bar"><u></u></div></div><button class="btn" data-do="collect" data-id="${i}">Take out</button></div>` : '').join('');
      return [`Bake · ${STAGES[G.S.stage].tool}`, running + Object.entries(RECIPES).map(([id, r]) => (r.stage || 0) > G.S.stage ? `<div class="row locked">${breadIcon(id)}<div class="grow"><b>${r.name}</b><div><small>Needs a real pugon (your own panaderya)</small></div></div></div>` : G.unlocked(id) ? `
        <div class="row">${breadIcon(id)}<div class="grow"><b>${r.name}</b> <small>makes ${G.batchOf(id)} · ${G.timeOf(id)}s · ₱${r.price} each</small><div>${needs(r)}</div></div>
        <button class="btn" data-do="bake" data-id="${id}" ${free && G.canBake(id) ? '' : 'disabled'}>Bake</button></div>` : `
        <div class="row locked">${breadIcon(id)}<div class="grow"><b>${r.name}</b><div><small>Unlocks after ${r.unlock} sales (${G.S.served}/${r.unlock})</small></div></div></div>`).join('') +
        `<button class="btn ghost" data-do="view" data-id="pantry">Buy ingredients</button>`];
    },
    pantry: () => ['Pantry & supplies', Object.entries(INGREDIENTS).map(([id, i]) => `
      <div class="row">${icon(id)}<div class="grow"><b>${i.name}</b><div><small>You have ${G.S.pantry[id]}</small></div></div>
      <button class="btn" data-do="buy" data-id="${id}" data-n="1" ${G.S.money >= i.price ? '' : 'disabled'}>+1 · ₱${i.price}</button>
      <button class="btn" data-do="buy" data-id="${id}" data-n="5" ${G.S.money >= i.price * 5 ? '' : 'disabled'}>+5 · ₱${i.price * 5}</button></div>`).join('')],
    stock: () => ['Inventory', `${(l => `<div class="levelline">Baker level ${l.lv}<div class="bar"><u style="width:${l.into / l.need * 100}%"></u></div><small>${l.into}/${l.need}</small></div>`)(G.level())}<h3>Fresh bread</h3><div class="grid">${Object.entries(RECIPES).map(([id, r]) => `<div class="card">${breadIcon(id)}<b>${G.S.bread[id]}</b><small>${r.name}</small></div>`).join('')}</div>
      <h3>Ingredients</h3><div class="grid">${Object.entries(INGREDIENTS).map(([id, i]) => `<div class="card">${icon(id)}<b>${G.S.pantry[id]}</b><small>${i.name}</small></div>`).join('')}</div>`],
    decor: () => G.S.stage < 2 ? upgradeView() : ['Decorate', Object.entries(DECOR).map(([id, d]) => `
      <div class="row">${icon(id)}<div class="grow"><b>${d.name}</b><div><small>${d.note}</small></div></div>
      ${!G.S.owned[id] ? `<button class="btn" data-do="decor" data-id="${id}" ${G.S.money >= d.price ? '' : 'disabled'}>₱${d.price}</button>`
        : id === 'oven2' ? '<span class="tag">Installed</span>' : `<button class="btn ghost" data-do="toggle" data-id="${id}">${G.S.hidden[id] ? 'Put out' : 'Store'}</button>`}</div>`).join('') +
      `<h3>Wall paint</h3><div class="grid">${Object.entries(PAINTS).map(([id, p]) => `<button class="card paint ${G.S.paint === id ? 'on' : ''}" data-do="paint" data-id="${id}" ${G.S.paints[id] || G.S.money >= p.price ? '' : 'disabled'}><span class="swatch" style="background:#${p.hex.toString(16).padStart(6, '0')}"></span><small>${p.name}</small><b>${G.S.paint === id ? 'On wall' : G.S.paints[id] ? 'Use' : '₱' + p.price}</b></button>`).join('')}</div>`],
    serve: c => [c.npc.name, `
      <p class="sub">${c.npc.role} · <span class="hearts">${hearts(G.hearts(c.npc.id))}</span></p>
      <p class="quote">“${c.line}”</p>
      <div class="row">${breadIcon(c.recipe)}<div class="grow"><b>${c.qty} × ${RECIPES[c.recipe].name}</b><div><small>You have ${G.S.bread[c.recipe]}</small></div></div><b>₱${c.qty * RECIPES[c.recipe].price}+</b></div>
      <div class="actions"><button class="btn big" data-do="serve" ${G.S.bread[c.recipe] >= c.qty ? '' : 'disabled'}>${G.S.bread[c.recipe] >= c.qty ? 'Sell' : 'Not enough bread'}</button>
      <button class="btn ghost" data-do="decline">Sorry, wala pa</button></div>`],
    friends: () => ['Kapitbahay (neighbors)', `<p class="sub">${G.S.served} sales so far. Every 3 visits earns a heart, and hearts mean bigger tips.</p>` + NEIGHBORS.map(n => {
      const met = G.S.friends[n.id];
      return `<div class="row ${met ? '' : 'locked'}"><span class="face" style="--s:#${n.look.skin.toString(16)};--h:#${n.look.hair.toString(16).padStart(6, '0')};--c:#${n.look.shirt.toString(16).padStart(6, '0')}"></span><div class="grow"><b>${n.name}</b><div><small>${n.role}${met ? ' · loves ' + RECIPES[n.likes].name : ''}</small></div></div><span class="hearts">${hearts(G.hearts(n.id))}</span></div>`;
    }).join('')],
    settings: () => ['Settings', `
      <div class="row"><div class="grow"><b>Music</b></div><button class="btn" data-do="set" data-id="music">${G.S.settings.music ? 'On' : 'Off'}</button></div>
      <div class="row"><div class="grow"><b>Sound effects</b></div><button class="btn" data-do="set" data-id="sfx">${G.S.settings.sfx ? 'On' : 'Off'}</button></div>
      <div class="row"><div class="grow"><b>Baking skill checks</b><div><small>Off gives 10 XP per batch</small></div></div><button class="btn" data-do="set" data-id="skill">${G.S.settings.skill ? 'On' : 'Off'}</button></div>
      <p class="sub">Your bakery saves automatically in this browser.</p>
      <button class="btn ghost" data-do="view" data-id="intro">How to play</button>
      <button class="btn danger" data-do="reset">${confirmReset ? 'Tap again to erase everything' : 'Start over'}</button>`],
  };

  function upgradeView() {
    const next = STAGES[G.S.stage + 1], lv = G.level().lv, busy = G.S.ovens.some(Boolean);
    const check = (ok, text) => `<div>${ok ? '✔' : '○'} ${text}</div>`;
    return ['Upgrade', `<p class="sub">Cooking with: <b>${STAGES[G.S.stage].tool}</b></p>
      <div class="row">${icon(G.S.stage ? 'house' : 'tin')}<div class="grow"><b>${G.S.stage ? 'Your own panaderya' : next.tool}</b><div><small>${next.pitch}</small></div></div></div>
      ${check(G.S.money >= next.cost, `Save ₱${next.cost} (you have ₱${G.S.money})`)}
      ${check(lv >= next.level, `Reach baker level ${next.level} (you are ${lv})`)}
      ${busy ? check(false, 'Take your bread out first') : ''}
      <button class="btn big" data-do="upgrade" ${G.S.money >= next.cost && lv >= next.level && !busy ? '' : 'disabled'}>${G.S.stage ? 'Move in' : 'Build it'} · ₱${next.cost}</button>`];
  }
  function render() {
    if (!view) return;
    if (view === 'serve' && arg.state !== 'waiting') return close();
    const [title, html] = VIEWS[view](arg);
    $('panel-title').textContent = title;
    const tabbed = !['intro', 'serve'].includes(view);
    $('tabs').hidden = !tabbed;
    if (tabbed) $('tabs').innerHTML = [['bake', 'Bake'], ['pantry', 'Buy'], ['stock', 'Stock'], ['decor', G.S.stage < 2 ? 'Upgrade' : 'Decor'], ['friends', 'Friends'], ['settings', 'More']]
      .map(([id, t]) => `<button data-tab="${id}" class="${view === id ? 'on' : ''}">${t}</button>`).join('');
    const scroll = body.scrollTop;
    body.innerHTML = html; body.scrollTop = scroll;
  }
  function open(name, a) {
    view = name; arg = a; confirmReset = false; panel.hidden = false; body.scrollTop = 0; render(); sfx('click');
    (body.querySelector('.btn:not([disabled])') || $('close')).focus({ preventScroll: true });
  }
  function close() {
    if (view === 'intro') { G.S.seenIntro = true; G.save(); }
    view = null; panel.hidden = true; document.activeElement?.blur();
  }
  function hud() {
    $('money').innerHTML = `${icon('coin')}<span>${G.S.money}</span>`;
    const have = Object.keys(RECIPES).filter(id => G.S.bread[id] > 0);
    $('stock').hidden = !have.length;
    $('stock').innerHTML = have.map(id => `<span title="${RECIPES[id].name}">${icon(id)}${G.S.bread[id]}</span>`).join('');
    const next = Object.values(RECIPES).find(r => G.S.served < r.unlock && (r.stage || 0) <= G.S.stage);
    const up = G.S.stage < 2 && STAGES[G.S.stage + 1];
    const oven = G.S.ovens.find(Boolean), waiting = game.customers.find(c => c.state === 'waiting');
    let goal = next ? `Next recipe: ${next.name} (${G.S.served}/${next.unlock} sales)` : 'All recipes unlocked. Make the bakery yours!';
    if (up) goal = `Goal: ${G.S.stage ? 'your own panaderya' : 'a lata oven'} · ₱${Math.min(G.S.money, up.cost)}/${up.cost} · Lv ${Math.min(G.level().lv, up.level)}/${up.level}`;
    if (G.S.served === 0) goal = !Object.values(G.S.bread).some(Boolean) ? (oven ? (Date.now() < oven.end ? 'Your pandesal is baking…' : 'Take the bread out!') : 'Cook pandesal in your kaldero') : waiting ? 'Serve your first neighbor at your table' : 'A neighbor is on the way…';
    $('goal').textContent = goal;
  }
  function refresh() { hud(); render(); }

  body.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const { do: act, id, n } = b.dataset;
    if (act === 'start') { sfx('bell'); return close(); }
    if (act === 'view') return open(id);
    if (act === 'bake' && G.startBake(id)) {
      sfx('bake'); hud(); close();
      baked = RECIPES[id].name;
      if (G.S.settings.skill) skill.begin(); else award(10, baked);
      return;
    }
    if (act === 'collect' && G.collect(+id)) sfx('pop');
    if (act === 'buy' && G.buy(id, +n)) sfx('coin');
    if (act === 'decor' && G.buyDecor(id)) sfx('unlock');
    if (act === 'upgrade' && G.upgrade()) {
      sfx('unlock'); close(); game.changed(); hud();
      return toast(G.S.stage === 2 ? 'Your own panaderya! Spanish bread and ensaymada await.' : 'Lata oven built! Bigger, faster batches.', true);
    }
    if (act === 'toggle') { G.toggleDecor(id); sfx('pop'); }
    if (act === 'paint' && G.setPaint(id)) sfx('pop');
    if (act === 'serve') { const c = arg; close(); return game.serve(c); }
    if (act === 'decline') { const c = arg; close(); return game.decline(c); }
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

  let timer = 0;
  function tick(camera, near, dt) {
    cam = camera;
    skill.update(dt);
    for (const c of game.customers) {
      let b = bubbles.get(c);
      if (!b && c.state === 'waiting') {
        b = $('layer').appendChild(el('button', 'bubble'));
        b.setAttribute('aria-label', `${c.npc.name} wants ${c.qty} ${RECIPES[c.recipe].name}`);
        b.onclick = () => open('serve', c);
        bubbles.set(c, b);
      }
      if (b) {
        const ok = G.S.bread[c.recipe] >= c.qty, html = `${icon(c.recipe)}×${c.qty}${ok ? ' <em>✓</em>' : ''}`;
        if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; }
        at(b, c.mesh.position, 2.15);
      }
    }
    for (const [c, b] of bubbles) if (c.state !== 'waiting' || !game.customers.includes(c)) { b.remove(); bubbles.delete(c); }
    ovenTags.forEach((tag, i) => {
      const o = i < G.ovenCount() && G.S.ovens[i];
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
      const label = o && Date.now() >= o.end ? 'Take out bread' : { oven0: 'Bake', oven1: 'Bake', pantry: 'Open pantry', catalog: G.S.stage < 2 ? 'Upgrade' : 'Decorate', counter: game.customers.some(c => c.state === 'waiting') ? 'Serve customer' : 'Check stock' }[near];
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

  hud();
  return {
    open, close, refresh, tick, toast, float,
    clockLabel: s => { if ($('day').textContent !== s) $('day').textContent = s; },
    get modal() { return !!view || skill.active; },
  };
}
