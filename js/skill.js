// Timing-ring skill check shown while kneading. Press when the needle is on the dough.
import { sfx } from './audio.js';

import { has } from './mastery.js';
import { S } from './state.js';

const STEPS = ['Knead the dough', 'Shape the bread', 'Into the pugon'];
let GOOD, GREAT, SPEED; // degrees, degrees, degrees per second

export function createSkillCheck(onDone) {
  const root = document.getElementById('skill');
  const ring = root.querySelector('.ring'), needle = root.querySelector('.needle');
  const label = root.querySelector('b'), result = root.querySelector('em');
  let s = null;

  function round() {
    GOOD = has(S, 'wide') ? 54 : 40; GREAT = has(S, 'wide') ? 16 : 11;
    // Each sale makes the dough a little quicker, up to a limit.
    SPEED = (300 + Math.min(90, S.served * 1.5)) * (has(S, 'steady') ? .83 : 1);
    const start = 130 + Math.random() * 150;
    Object.assign(s, { start, angle: 0, wait: .7, judged: false });
    ring.style.background = `conic-gradient(var(--track) 0 ${start}deg, #ffd34d ${start}deg ${start + GREAT}deg, #8fc46a ${start + GREAT}deg ${start + GOOD}deg, var(--track) ${start + GOOD}deg)`;
    needle.style.transform = 'rotate(0deg)';
    label.textContent = STEPS[s.i]; result.textContent = 'Get ready…'; result.className = '';
    sfx('tick');
  }
  function judge(grade) {
    if (s.judged) return;
    s.judged = true; s.wait = .65; s.grades.push(grade);
    result.textContent = { great: 'Perfect!', good: 'Good', miss: 'Missed' }[grade];
    result.className = grade;
    sfx({ great: 'ready', good: 'pop', miss: 'no' }[grade]);
  }
  function press() {
    if (!s || s.judged || s.wait > 0) return;
    const d = s.angle - s.start;
    judge(d >= -3 && d <= GREAT + 2 ? 'great' : d > 0 && d <= GOOD + 3 ? 'good' : 'miss');
  }
  addEventListener('keydown', e => {
    if (!s) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat && [' ', 'e', 'E', 'Enter'].includes(e.key)) press();
  }, true);
  root.addEventListener('pointerdown', e => { e.preventDefault(); press(); });

  return {
    get active() { return !!s; },
    begin() { s = { i: 0, grades: [] }; root.hidden = false; document.activeElement?.blur(); round(); },
    update(dt) {
      if (!s) return;
      if (s.judged) {
        if ((s.wait -= dt) > 0) return;
        if (++s.i < STEPS.length) return round();
        const grades = s.grades; s = null; root.hidden = true; onDone(grades); return;
      }
      if (s.wait > 0) { if ((s.wait -= dt) <= 0) result.textContent = 'Press now!'; return; }
      s.angle += SPEED * dt;
      needle.style.transform = `rotate(${s.angle}deg)`;
      if (s.angle > s.start + GOOD + 6) judge('miss');
    },
  };
}
