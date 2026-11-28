// token-radar-01: score the sealed snapshot and hand in the board.
//
// Takes a DefiLlama snapshot (the sealed /input/snapshot.json, or
// --input <file|directory>), ranks every protocol that records no token with
// the radar-2 model in lib/model.ts, and writes the ranked board, the
// dashboard data, the static page, the screenshots and the dossier the judge
// reads into the output directory: /output in the grader, or --output /
// MAKEFUN_OUTPUT_DIR when run on a workstation.
//
// Node 22+, standard library only, no network at run time.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardIssue, buildRadar, dataScript, parseSnapshot } from "./lib/model.ts";
import { buildDossier } from "./vendor/makefun-board.ts";

// The gate's own caps: the text cap shapes the dossier bytes, the rest refuse.
const TEXT_CAP_BYTES = 65_536;
const SHOT_CAP = { max: 4, max_bytes: 524_288 };
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

const repoRoot = fileURLToPath(new URL(".", import.meta.url));

/** Read --name <value> (or --name=<value>) from the arguments, else the fallback. */
function readFlag(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const joined = process.argv.find((a) => a.startsWith(`--${name}=`));
  return joined === undefined ? fallback : joined.slice(name.length + 3);
}

/** The snapshot file behind --input: a .json file as given, else <dir>/snapshot.json. */
function snapshotPath(inputArg: string): string {
  return inputArg.endsWith(".json") ? inputArg : join(inputArg, "snapshot.json");
}

/**
 * Copy one directory's regular files into `dest`, skipping dotfiles,
 * and return the names copied, in directory order.
 */
function copyDir(src: string, dest: string): string[] {
  if (!existsSync(src)) return [];
  mkdirSync(dest, { recursive: true });
  const names: string[] = [];
  for (const name of readdirSync(src)) {
    if (name.startsWith(".")) continue;
    const path = join(src, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(dest, name));
    names.push(name);
  }
  return names;
}

/** Refuse a run whose screenshots break the gate's naming rule. */
function refuseBadShot(name: string): never {
  process.stderr.write(
    `token radar: screenshots/${name}: names are letters, digits and . _ -, 1 to 128 characters\n`,
  );
  process.exit(1);
}

function run(): void {
  const inputFile = snapshotPath(readFlag("input", "/input"));
  if (!existsSync(inputFile)) {
    process.stderr.write(
      `token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`,
    );
    process.exit(2);
  }
  const outDir = readFlag("output", process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

  const snapshot = parseSnapshot(readFileSync(inputFile, "utf8"));
  const { board, radar } = buildRadar(snapshot);
  const issue = boardIssue(board, snapshot);
  if (issue !== null) {
    process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
    process.exit(1);
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "board.json"), `${JSON.stringify({ rows: board })}\n`);
  writeFileSync(join(outDir, "data.js"), dataScript(radar));

  copyDir(join(repoRoot, "dashboard"), join(outDir, "dashboard"));
  const shots = copyDir(join(repoRoot, "screenshots"), join(outDir, "screenshots"));
  if (shots.length < 3) {
    process.stderr.write(
      `token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? "" : "s"}: hand in 3, the board, a detail view and a filtered view\n`,
    );
    process.exit(1);
  }
  for (const name of shots) {
    if (!SHOT_NAME.test(name)) refuseBadShot(name);
  }

  // The dossier goes last: it is rebuilt from this /output and compared byte for byte.
  writeFileSync(
    join(outDir, "dossier.json"),
    buildDossier(outDir, {
      text_max_bytes: TEXT_CAP_BYTES,
      screenshots: SHOT_CAP,
      dashboard: { max_files: 400, max_bytes: 4_194_304 },
    }),
  );

  process.stdout.write(
    `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
      `token radar: wrote ${join(outDir, "board.json")}, ${join(outDir, "data.js")}, ${join(outDir, "dashboard")} (3 files), ${join(outDir, "screenshots")} (${shots.length} images) and ${join(outDir, "dossier.json")}\n`,
  );
}

run();
