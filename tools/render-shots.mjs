// Renders the 4 screenshots with Node stdlib only, executing the game's own
// painting code (game/src/paint.js + screens.js) into a pixel buffer -> PNG.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { W, H } from '../game/src/paint.js';
import { paintGame, paintWings, paintLedger } from '../game/src/screens.js';
import { makeScene, MODES, SCENE_COUNT } from '../game/src/scenes.js';

const here = dirname(fileURLToPath(import.meta.url));
function raster() {
  const buf = new Uint8Array(W * H * 3);
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) {
    const i = (y * W + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; } };
  const span = (y, x0, x1, c) => { for (let x = Math.max(0, x0 | 0); x <= Math.min(W - 1, x1 | 0); x++) set(x, y, c); };
  return {
    buf,
    rect(x, y, w, h, c) { for (let j = Math.max(0, y | 0); j < Math.min(H, y + h); j++) span(j, x, x + w - 1, c); },
    circ(x, y, r, c) { this.ell(x, y, r, r, c); },
    ell(x, y, rx, ry, c) {
      for (let j = Math.floor(y - ry); j <= y + ry; j++) {
        const t = (j - y) / ry; if (Math.abs(t) > 1) continue;
        const dx = rx * Math.sqrt(1 - t * t); span(j, x - dx, x + dx, c); }
    },
    poly(pts, c) {
      const ys = pts.map(p => p[1]), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
      for (let j = y0; j <= y1; j++) { const xs = [];
        for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= j && by > j) || (by <= j && ay > j)) xs.push(ax + (j - ay) / (by - ay) * (bx - ax)); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) span(j, xs[k], xs[k + 1], c); }
    },
    line(x1, y1, x2, y2, c, w) {
      const len = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(1, Math.ceil(len * 1.6)), r = w / 2;
      for (let i = 0; i <= steps; i++) { const t = i / steps;
        this.ell(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r, r, c); }
    },
    ring(x, y, r, c, w) {
      for (let j = Math.floor(y - r - w); j <= y + r + w; j++)
        for (let i = Math.floor(x - r - w); i <= x + r + w; i++)
          if (Math.abs(Math.hypot(i - x, j - y) - r) <= w / 2) set(i, j, c);
    },
  };
}
const CRC = (() => { const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return buf => { let c = -1; for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }; })();
function png(buf) {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) { raw[y * (1 + W * 3)] = 1; // Sub filter
    for (let x = 0; x < W * 3; x++) { const i = y * W * 3 + x;
      raw[y * (1 + W * 3) + 1 + x] = (buf[i] - (x >= 3 ? buf[i - 3] : 0)) & 255; } }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(CRC(body));
    return Buffer.concat([len, body, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function shot(name, paint) {
  const P = raster(); paint(P);
  const out = join(here, '..', 'screenshots', name);
  mkdirSync(dirname(out), { recursive: true });
  const data = png(P.buf); writeFileSync(out, data);
  console.log(name, data.length, 'bytes');
}
const hero = makeScene(1);
shot('1-glasshouse-before-after.png', P => paintGame(P, {
  scene: hero, targets: hero.diffs, found: new Set(hero.diffs.slice(0, 4).map(d => d.id)),
  mode: MODES[0], score: 1240, streak: 4, message: 'FOUND: THE UMBRELLA OPENED', timeLeft: null,
  hintId: null, reticle: { panel: 1, x: 452, y: 148 } }));
shot('2-seven-wings.png', P => paintWings(P, 37));
const orchid = makeScene(2);
shot('3-orchid-wing.png', P => paintGame(P, {
  scene: orchid, targets: orchid.diffs, found: new Set(orchid.diffs.slice(0, 3).map(d => d.id)),
  mode: MODES[0], score: 860, streak: 3, message: 'THE ORCHID WING, AFTER THE RAIN', timeLeft: null,
  hintId: null, reticle: null }));
shot('4-ledger-ranks.png', P => paintLedger(P, { rank: 6, done: 37, bestStreak: 14, hints: 9 }));
// Sanity: every scene has 5-12 in-bounds differences.
let min = 99, max = 0;
for (let n = 1; n <= SCENE_COUNT; n++) { const s = makeScene(n);
  min = Math.min(min, s.diffs.length); max = Math.max(max, s.diffs.length);
  for (const d of s.diffs) if (d.x - d.r < 0 || d.x + d.r > 596 || d.y - d.r < 0 || d.y + d.r > 596)
    throw new Error(`scene ${n} diff ${d.id} out of bounds`); }
console.log(`sanity: ${SCENE_COUNT} scenes, differences per scene ${min}-${max}, all in bounds`);
