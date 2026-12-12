import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, chmodSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function listEntries(dir) {
  const out = [];
  const walk = (current, rel) => {
    const entries = readdirSync(current, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const childRel = rel ? rel + "/" + entry.name : entry.name;
      const childPath = join(current, entry.name);
      if (entry.isDirectory()) {
        out.push({ rel: childRel, path: childPath, dir: true });
        walk(childPath, childRel);
      } else if (entry.isFile()) {
        out.push({ rel: childRel, path: childPath, dir: false });
      }
    }
  };
  walk(dir, "");
  return out;
}

function copyTree(sourceDir, targetDir) {
  for (const entry of listEntries(sourceDir)) {
    const target = join(targetDir, ...entry.rel.split("/"));
    if (entry.dir) {
      mkdirSync(target, { recursive: true });
    } else {
      mkdirSync(join(targetDir, ...entry.rel.split("/").slice(0, -1)), { recursive: true });
      copyFileSync(entry.path, target);
      chmodSync(target, 0o644);
    }
  }
}

function main() {
  const gameDir = join(root, "game");
  const shotsDir = join(root, "screenshots");
  const gameStat = statSync(gameDir);
  const shotsStat = statSync(shotsDir);
  if (!gameStat.isDirectory() || !shotsStat.isDirectory()) {
    throw new Error("game/ and screenshots/ must both exist");
  }
  mkdirSync(join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  copyTree(gameDir, join(outputDir, "game"));
  copyTree(shotsDir, join(outputDir, "screenshots"));
  const dossier = buildDossier(root, CAPS);
  const dossierPath = join(outputDir, "dossier.json");
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  const files = listEntries(outputDir);
  let total = 0;
  for (const f of files) {
    if (!f.dir) total += statSync(f.path).size;
  }
  console.log("wrote " + outputDir + sep + "dossier.json (" + dossier.length + " bytes, " + files.length + " entries, " + total + " bytes total)");
}

main();
