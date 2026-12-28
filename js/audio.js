// Synthesized sound: no audio files. Gentle plucked-string waltz plus small effects.
let ctx, musicBus, sfxBus, timer, step = 0, nextTime = 0;
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function initAudio(settings) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  musicBus = ctx.createGain(); sfxBus = ctx.createGain();
  musicBus.connect(ctx.destination); sfxBus.connect(ctx.destination);
  applyAudio(settings);
  nextTime = ctx.currentTime + .1;
  timer = setInterval(schedule, 120);
}
export function applyAudio(s) {
  if (!ctx) return;
  musicBus.gain.value = s.music ? .5 : 0;
  sfxBus.gain.value = s.sfx ? .7 : 0;
}
function tone(midi, at, dur, vol, type = 'triangle', bus = sfxBus, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(midi), at);
  if (slide) o.frequency.exponentialRampToValueAtTime(hz(midi + slide), at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + .012);
  g.gain.exponentialRampToValueAtTime(.001, at + dur);
  o.connect(g).connect(bus); o.start(at); o.stop(at + dur + .02);
}
// I - vi - IV - V in F, 3/4 like a lazy afternoon harana
const CHORDS = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]];
const TUNE = [72, 0, 69, 70, 0, 72, 74, 0, 69, 65, 0, 0, 70, 0, 74, 72, 0, 70, 67, 0, 70, 72, 0, 0,
  77, 0, 76, 74, 0, 72, 69, 0, 72, 74, 0, 0, 70, 0, 69, 67, 0, 65, 64, 0, 67, 65, 0, 0];
function schedule() {
  if (ctx.state !== 'running') return;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + .05;
  while (nextTime < ctx.currentTime + .4) {
    const chord = CHORDS[Math.floor(step / 6) % 4], beat = step % 6;
    if (beat === 0) tone(chord[0] - 12, nextTime, 1.6, .12, 'sine', musicBus);
    if (beat === 2 || beat === 4) chord.forEach((n, i) => tone(n, nextTime + i * .018, .7, .035, 'triangle', musicBus));
    const n = TUNE[step % TUNE.length];
    if (n) { tone(n, nextTime, 1, .06, 'triangle', musicBus); tone(n + 12, nextTime, .4, .012, 'sine', musicBus); }
    nextTime += .33; step++;
  }
}
export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const seq = (notes, gap, dur, vol, type) => notes.forEach((n, i) => tone(n, t + i * gap, dur, vol, type));
  if (name === 'tick') seq([95, 95], .12, .09, .12, 'square');
  if (name === 'click') tone(76, t, .08, .1, 'sine');
  if (name === 'coin') seq([83, 88], .08, .35, .14, 'square');
  if (name === 'bake') { tone(48, t, .5, .2, 'sine', sfxBus, 12); seq([60, 64], .1, .2, .1); }
  if (name === 'ready') seq([84, 88, 91], .13, .8, .14, 'sine');
  if (name === 'bell') seq([91, 86], .16, .7, .09, 'sine');
  if (name === 'pop') tone(65, t, .18, .18, 'sine', sfxBus, 14);
  if (name === 'no') seq([55, 51], .13, .22, .14);
  if (name === 'unlock') seq([72, 76, 79, 84, 88], .11, .6, .13);
}
