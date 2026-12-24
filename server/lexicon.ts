import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLexicon } from "../src/game/validate.js";
import type { LexiconFile } from "../src/shared/types.js";

export function findRepoRoot(start = dirname(fileURLToPath(import.meta.url))): string {
  let dir = start;
  for (let i = 0; i < 6; i += 1) {
    if (existsSync(join(dir, "data", "words.json"))) return dir;
    dir = join(dir, "..");
  }
  throw new Error("Could not locate data/words.json");
}

export function lexiconPath(): string {
  return join(findRepoRoot(), "data", "words.json");
}

export function loadLexicon(): LexiconFile {
  const raw = JSON.parse(readFileSync(lexiconPath(), "utf8")) as unknown;
  assertLexicon(raw);
  return raw;
}
