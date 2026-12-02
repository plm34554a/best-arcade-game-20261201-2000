// Prism Panic — the hand-in program (Node 22, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files a desktop
// browser plays offline. This program hands the entry in. It copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there with the vendored make.fun library — the summary of the game
// (its screenshots and source) that the judge reads.
//
// Play it locally first: `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: the dossier text is capped at 160 KiB, screenshots at 4
// files of 256 KiB, and game/ at 993 entries and 48 MiB with no path over 1,000
// bytes — all beside the output's own 1,000-entry, 64 MiB cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the grader keeps a run's output from
  // the entrant, so a local run is where every refusal has to be readable. Walk the
  // output the same way the dossier builder does and print each cap it breaks.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/** Every cap the copied entry breaks, one line each, then the builder's own words. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`game/${rel} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
          found.push(`game/${path}: path over ${caps.game_path_max_bytes} bytes`);
        }
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          found.push(`game/${path}: not a plain file or directory`);
        }
      }
    }
    if (entries > (caps.game_max_files ?? 993)) found.push(`game/ has ${entries} entries (max ${caps.game_max_files})`);
    if (bytes > (caps.game_max_bytes ?? 0)) found.push(`game/ totals ${bytes} bytes (max ${caps.game_max_bytes})`);
    if (indexBytes < 0) found.push('game/index.html is missing');
    else if (indexBytes > 1048576) found.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);
  }

  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = caps.screenshots?.max ?? 4;
    const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`screenshots/ has ${shots.length} files (max ${maxShots})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > maxShotBytes) found.push(`screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: ${found.length} refusal${found.length === 1 ? '' : 's'}:`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
