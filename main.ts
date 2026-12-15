// Miss Primm's Glasshouse, 1897 — make.fun entry harness (Node 22, stdlib only).
// The game is the static game/ folder beside this file (offline, no network).
// This program copies game/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun library, so the judge
// reads exactly what a player opens. The grader repo is read-only, so the
// output directory is written first and nothing else is written at all.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: open game/index.html in a browser (or serve the folder).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Output first: hand the game and its four screenshots to the grader.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB, a bounded game tree,
// and a text budget for the dossier the judge reads.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // 100 scenes, 7 wings, 6 modes, 12 ranks: the ledger is complete.
  console.log("Miss Primm's Glasshouse handed in: 100 scenes, 7 wings, 6 modes ->", out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written:', err.message);
  process.exitCode = 1;
}
