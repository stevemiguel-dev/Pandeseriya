// Aling Bebang: visits once a day, dislikes you, and rattles off orders you have to remember.
import { sfx } from './audio.js';
import { icon } from './icons.js';
import { RECIPES } from './data.js';

export const BEBANG = {
  id: 'bebang', name: 'Aling Bebang', role: 'Professional marites',
  look: { skin: 0xb98260, shirt: 0x7a4fa0, pants: 0x4b3550, skirt: 0x4b3550, hair: 0xb9b4ae, style: 'bun' },
  hello: ['Hay naku. YOU’RE still open?', 'Your lola was a better baker. Just saying.', 'I’m only here because the other bakery is closed.', 'Don’t look at me. Look at your burnt bread.'],
};
export const TESTS = { memory: 'Remember her order', knead: 'Knead her dough', cut: 'Slice her bread' };
export const REWARD = { money: 40, xp: 25 };
const ROUNDS = [3], LIVES = 3;
const WIN = 'Hmp. Lucky. Don’t think this means I like you.', LOSE = 'See? Useless. Wait till the whole barangay hears.';

export function createOrderGame(onDone) {
  const root = document.body.appendChild(document.createElement('div'));
  root.style.cssText = 'position:fixed;inset:0;z-index:15;display:none;place-items:center;background:#2b1a12b3';
  root.innerHTML = '<div style="background:var(--paper);border:2px solid var(--ink);border-radius:18px;padding:16px;width:min(92vw,380px);text-align:center;display:grid;gap:10px"><b></b><em></em><div style="height:90px;display:grid;place-items:center;font-size:1.3rem"></div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div><button class="btn ghost">Give up</button></div>';
  const [title, say, stage, pad, quit] = root.firstChild.children;
  const tools = root.firstChild.insertBefore(document.createElement('div'), quit);
  const ids = Object.keys(RECIPES).slice(0, 4); // she only knows the classics
  let active = false, round = 0, lives = LIVES, order = [], at = 0, listening = false, timers = [];
  let game = 'memory', stageNo = 0, raf = 0, press = null; // press: the action of the knead or cut test
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const enable = on => { listening = on; [...pad.children].forEach(b => (b.disabled = !on)); };

  ids.forEach((id, i) => {
    const b = pad.appendChild(document.createElement('button'));
    b.className = 'btn'; b.innerHTML = `${icon(id)}<small style="display:block">${i + 1}. ${RECIPES[id].name}</small>`;
    b.onclick = () => pick(id);
  });
  function play() {
    order = Array.from({ length: ROUNDS[round] }, () => ids[Math.random() * ids.length | 0]);
    at = 0; enable(false); stage.textContent = 'Listen…';
    title.textContent = `Order ${round + 1} of ${ROUNDS.length} · patience ${'♥'.repeat(lives)}`;
    order.forEach((id, i) => {
      later(900 + i * 850, () => { stage.innerHTML = `<span>${icon(id)}<br>${RECIPES[id].name}</span>`; sfx('tick'); });
      later(900 + i * 850 + 600, () => (stage.textContent = ''));
    });
    later(900 + order.length * 850, () => { stage.textContent = `Repeat it: 0/${order.length}`; enable(true); });
  }
  function pick(id) {
    if (!listening) return;
    if (id !== order[at]) {
      sfx('no'); enable(false); lives--;
      say.textContent = '“MALI! Are your ears made of dough?”';
      return later(1300, () => (lives ? play() : finish(false)));
    }
    sfx('pop'); at++;
    stage.textContent = `Repeat it: ${at}/${order.length}`;
    if (at < order.length) return;
    enable(false); round++;
    if (round === ROUNDS.length) return later(500, advance);
    say.textContent = '“Tsk. And another thing…”';
    later(900, play);
  }
  // Runs f(seconds since last frame) until the game ends.
  function loop(f) {
    let last = performance.now();
    const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!active || !press) return; f(Math.max(0, dt)); if (active && press) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function button(text) {
    const b = tools.appendChild(document.createElement('button'));
    b.className = 'btn big'; b.textContent = text;
    b.onclick = () => { press?.(); b.blur(); };
  }
  function knead() {
    let dough = 0, left = 20;
    say.textContent = '“Knead it properly. My grandson does better, and he’s two.”';
    stage.innerHTML = '<div style="width:100%"><div class="blob" style="width:90px;height:60px;margin:0 auto 8px;background:#f0d29a;border:2px solid var(--ink);border-radius:50%"></div><div style="height:14px;border:2px solid var(--ink);border-radius:8px;overflow:hidden"><u style="display:block;height:100%;width:0;background:var(--green)"></u></div></div>';
    const blob = stage.querySelector('.blob'), bar = stage.querySelector('u');
    let squish = false;
    button('Knead! (Space)');
    press = () => { dough = Math.min(100, dough + 7); squish = !squish; blob.style.transform = squish ? 'scale(1.3,.7)' : 'scale(.9,1.15)'; sfx('tick'); };
    loop(dt => {
      left -= dt; dough = Math.max(0, dough - 8 * dt);
      title.textContent = `Knead the dough · ${Math.ceil(left)}s`;
      bar.style.width = `${dough}%`;
      if (dough >= 96) advance(); else if (left <= 0) finish(false);
    });
  }
  function cut() {
    const marks = [25, 50, 75];
    let x = 0, way = 1, done = 0;
    say.textContent = '“Four equal slices. EQUAL. I will measure.”';
    stage.innerHTML = `<div style="position:relative;width:100%;height:70px;background:#d99a4e;border:2px solid var(--ink);border-radius:36px">${marks.map(m => `<i style="position:absolute;left:${m}%;top:0;bottom:0;border-left:3px dashed #fff8e8"></i>`).join('')}<s style="position:absolute;top:-8px;bottom:-8px;width:4px;margin-left:-2px;background:var(--red)"></s></div>`;
    const knife = stage.querySelector('s'), lines = stage.querySelectorAll('i');
    const header = () => (title.textContent = `Cut the bread · ${done}/3 · patience ${'♥'.repeat(lives)}`);
    header(); button('Cut! (Space)');
    press = () => {
      const i = marks.findIndex((m, k) => Math.abs(x - m) < 8 && lines[k].style.borderLeftStyle !== 'solid');
      if (i < 0) { sfx('no'); lives--; say.textContent = '“CROOKED! Who taught you, a goat?”'; header(); if (!lives) finish(false); return; }
      lines[i].style.border = '0'; lines[i].style.borderLeft = '4px solid var(--ink)'; sfx('pop'); done++; header();
      if (done === marks.length) advance();
    };
    loop(dt => { x += way * 55 * dt; if (x > 100 || x < 0) { way = -way; x = Math.max(0, Math.min(100, x)); } knife.style.left = `${x}%`; });
  }
  // The three tests in the order of TESTS; she is only beaten after the last one.
  function start() {
    game = Object.keys(TESTS)[stageNo]; round = 0; lives = LIVES;
    tools.innerHTML = ''; pad.style.display = game === 'memory' ? 'flex' : 'none';
    if (game === 'knead') return knead();
    if (game === 'cut') return cut();
    say.textContent = '“I’ll say this ONCE.”'; play();
  }
  function advance() {
    cancelAnimationFrame(raf); press = null; enable(false);
    if (++stageNo === Object.keys(TESTS).length) return finish(true);
    game = ''; tools.innerHTML = ''; pad.style.display = 'none';
    say.textContent = '“Hmp. We’re not done.”';
    stage.textContent = `Next: ${Object.values(TESTS)[stageNo]}`;
    later(1500, start);
  }
  function finish(won) {
    cancelAnimationFrame(raf); press = null;
    timers.forEach(clearTimeout); timers = [];
    active = false; root.style.display = 'none';
    onDone(won, won ? WIN : LOSE);
  }
  quit.onclick = () => finish(false);
  addEventListener('keydown', e => {
    if (!active) return;
    if (game === 'memory') { if (ids[e.key - 1]) pick(ids[e.key - 1]); return; }
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press?.(); }
  });
  return {
    get active() { return active; },
    begin() {
      stageNo = 0; active = true; root.style.display = 'grid'; start();
    },
  };
}
