// Hand-in program for The Lantern Archive, a spot-the-difference game.
//
// It copies game/ and screenshots/ from this repository into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there using buildDossier from the kit's vendor
// library. Node standard library only, no network, and the same bytes
// on every run: files are copied in sorted order and nothing in the
// output carries a timestamp.

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The caps the gate grades against, so the dossier built here is the
// dossier the gate rebuilds: 160 KiB of source text, at most four
// screenshots of at most 256 KiB, and the game tree limits.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every regular file under a directory, as sorted relative paths. */
function listFiles(root: string, prefix = ''): string[] {
  const found: string[] = [];
  const entries = readdirSync(join(root, prefix), { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listFiles(root, rel));
    else if (entry.isFile()) found.push(rel);
    else throw new Error(`refusing to hand in a non-regular file: ${rel}`);
  }
  return found;
}

/** Copy one repository directory into the output, file by file. */
function copyTree(name: string): number {
  const source = join(repoRoot, name);
  if (!statSync(source).isDirectory()) throw new Error(`missing directory: ${name}`);
  let copied = 0;
  for (const rel of listFiles(source)) {
    const dest = join(outputDir, name, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(source, rel), dest);
    copied++;
  }
  return copied;
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTree('game');
  const shotFiles = copyTree('screenshots');
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    `The Lantern Archive handed in: ${gameFiles} game files, ` +
    `${shotFiles} screenshots, dossier.json ${dossier.length} bytes -> ${outputDir}`,
  );
}

main();
