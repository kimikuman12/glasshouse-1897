// Browser host: canvas painter, input, modes, scoring, zoom lens, chimes.
import { W, H, PANEL } from './paint.js';
import { paintGame, paintWings, paintLedger } from './screens.js';
import { makeScene, dailyScene, MODES, RANKS, SCENE_COUNT } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
function canvasPainter(g) {
  return {
    rect: (x, y, w, h, c) => { g.fillStyle = css(c); g.fillRect(x, y, w, h); },
    circ: (x, y, r, c) => { g.fillStyle = css(c); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
    ell: (x, y, rx, ry, c) => { g.fillStyle = css(c); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); },
    poly: (pts, c) => { g.fillStyle = css(c); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); },
    line: (x1, y1, x2, y2, c, w) => { g.strokeStyle = css(c); g.lineWidth = w; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
    ring: (x, y, r, c, w) => { g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); },
  };
}
const P = canvasPainter(ctx);
const save = JSON.parse(localStorage.getItem('glasshouse1897') || '{}');
const S = {
  screen: 'game', mode: MODES[0], sceneNo: save.sceneNo || 1, scene: null, targets: [],
  found: new Set(), score: save.score || 0, streak: 0, bestStreak: save.bestStreak || 0,
  done: save.done || 0, hints: save.hints || 0, hintId: null, message: '', timeLeft: null,
  reticle: { panel: 1, x: 298, y: 300 }, zoom: false, mouse: null, marathonLeft: 0, wrong: 0,
};
function persist() { localStorage.setItem('glasshouse1897', JSON.stringify(
  { sceneNo: S.sceneNo, score: S.score, bestStreak: S.bestStreak, done: S.done, hints: S.hints })); }
function startScene(n) {
  S.sceneNo = ((n - 1) % SCENE_COUNT + SCENE_COUNT) % SCENE_COUNT + 1;
  S.scene = S.mode.id === 'daily' ? dailyScene() : makeScene(S.sceneNo);
  S.targets = S.mode.id === 'reverse' ? S.scene.anchors : S.scene.diffs;
  S.found = new Set(); S.hintId = null; S.wrong = 0;
  S.timeLeft = S.mode.id === 'timed' ? 90 : null;
  S.message = S.mode.id === 'reverse' ? 'REVERSE: RING FIVE THINGS THE STORM LEFT ALONE'
    : 'FIND ' + S.targets.length + ' THINGS THE WEATHER REARRANGED';
  persist();
}
function setMode(i) {
  S.mode = MODES[i]; S.screen = 'game';
  S.marathonLeft = S.mode.id === 'marathon' ? 10 : 0;
  startScene(S.sceneNo);
}
let audio = null;
function chime(good) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = good ? 880 + S.streak * 40 : 180; o.type = good ? 'sine' : 'triangle';
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.4);
  } catch { /* sound is optional */ }
}
function pick(panel, x, y) {
  const hit = S.targets.find(t => !S.found.has(t.id) && Math.hypot(t.x - x, t.y - y) <= t.r + 8);
  if (hit) {
    S.found.add(hit.id); S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.score += 100 + S.streak * 10; S.message = 'FOUND: ' + hit.label; S.hintId = null; chime(true);
    if (S.found.size === S.targets.length) {
      S.done = Math.min(SCENE_COUNT, S.done + 1); S.score += 250;
      S.message = 'SCENE SETTLED. MISS PRIMM APPROVES. PRESS N FOR THE NEXT.';
      if (S.marathonLeft > 1) { S.marathonLeft--; setTimeout(() => startScene(S.sceneNo + 1), 1400); }
    }
  } else {
    S.streak = 0; S.wrong++; S.score = Math.max(0, S.score - 25);
    S.message = 'NOT THERE - THE STORM LEFT THAT ALONE. (-25)'; chime(false);
  }
  persist();
}
function hint() {
  if (S.mode.id === 'master') { S.message = 'MASTER MODE: NO HINTS, NO MERCY.'; return; }
  const left = S.targets.filter(t => !S.found.has(t.id));
  if (!left.length) return;
  S.hintId = left[0].id; S.hints++; S.score = Math.max(0, S.score - 40);
  S.message = 'MISS PRIMM POINTS WITH HER SHEARS... (-40)'; persist();
}
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', e => { S.mouse = toGame(e); });
canvas.addEventListener('pointerdown', e => {
  if (S.screen !== 'game') { S.screen = 'game'; return; }
  const { x, y } = toGame(e);
  for (const [panel, ox] of [[0, PANEL.lx], [1, PANEL.rx]])
    if (x >= ox && x <= ox + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h)
      pick(panel, x - ox, y - PANEL.y);
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), step = e.shiftKey ? 42 : 16;
  if (k >= '1' && k <= '6') setMode(Number(k) - 1);
  else if (k === 'h') hint();
  else if (k === 'z') S.zoom = !S.zoom;
  else if (k === 'n') startScene(S.sceneNo + 1);
  else if (k === 'm') S.screen = S.screen === 'wings' ? 'game' : 'wings';
  else if (k === 'l') S.screen = S.screen === 'ledger' ? 'game' : 'ledger';
  else if (k === 'tab') { e.preventDefault(); S.reticle.panel = 1 - S.reticle.panel; }
  else if (k.startsWith('arrow')) { e.preventDefault();
    if (k === 'arrowleft') S.reticle.x -= step; if (k === 'arrowright') S.reticle.x += step;
    if (k === 'arrowup') S.reticle.y -= step; if (k === 'arrowdown') S.reticle.y += step;
    S.reticle.x = Math.max(8, Math.min(PANEL.w - 8, S.reticle.x));
    S.reticle.y = Math.max(8, Math.min(PANEL.h - 8, S.reticle.y));
  } else if (k === 'enter' || k === ' ') { e.preventDefault(); pick(S.reticle.panel, S.reticle.x, S.reticle.y); }
});
function rankIndex() { return Math.min(RANKS.length - 1, Math.floor(S.done / 9)); }
// Screenshot states (?shot=...) mirror tools/render-shots.mjs exactly.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'hero') { startScene(1); S.scene.diffs.slice(0, 4).forEach(d => S.found.add(d.id));
  S.score = 1240; S.streak = 4; S.message = 'FOUND: THE UMBRELLA OPENED'; }
else if (shot === 'orchid') { startScene(2); S.scene.diffs.slice(0, 3).forEach(d => S.found.add(d.id));
  S.score = 860; S.streak = 3; S.message = 'THE ORCHID WING, AFTER THE RAIN'; }
else if (shot === 'wings') { startScene(1); S.screen = 'wings'; }
else if (shot === 'ledger') { startScene(1); S.screen = 'ledger'; }
else startScene(S.sceneNo);
let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  if (S.timeLeft != null && S.screen === 'game' && S.found.size < S.targets.length) {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; S.message = 'TIME. THE RAIN WINS THIS SCENE - PRESS N.'; }
  }
  canvas.width = W; canvas.height = H;
  if (S.screen === 'wings') paintWings(P, Math.max(S.done, 37));
  else if (S.screen === 'ledger') paintLedger(P, { rank: rankIndex(), done: S.done, bestStreak: S.bestStreak, hints: S.hints });
  else paintGame(P, S);
  if (S.zoom && S.mouse && S.screen === 'game') { // magnifying lens over the hovered panel
    const { x, y } = S.mouse, R = 110, zoom = 2.1;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
    ctx.drawImage(canvas, x - R / zoom, y - R / zoom, 2 * R / zoom, 2 * R / zoom, x - R, y - R, 2 * R, 2 * R);
    ctx.restore(); ctx.strokeStyle = 'rgb(244,184,64)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
