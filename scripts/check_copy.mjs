// House style: no emoji, no long dashes, no hype words in docs and interface text; no jargon on the
// README's first screen; and no names from the gitignored study material anywhere that is tracked.
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const BANNED = ["revolutionary", "seamless", "cutting-edge", "world-class", "game-changing", "paradigm", "unleash", "empower", "supercharge", "military-grade", "zero-trust", "mathematically", "guaranteed"];
const FIRST_SCREEN = ["infrastructure", "layer", "engine", "pipeline", "orchestration", "framework", "primitive", "kernel", "invariant"];
const EMOJI = /[\p{Emoji_Presentation}\u{FE0F}\u{2705}\u{274C}\u{26A0}]/u;
const DASH = /[\u2013\u2014]/;
const deny = new Set(readFileSync("scripts/denylist.sha256", "utf8").split(/\s+/).filter(Boolean));
// These name the banned words in order to filter them.
const DEFINES_WORDS = /^(core\/src\/style\.ts|scripts\/check_copy\.mjs|core\/test\/)/;

const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" }).split("\n").filter(Boolean);
const copy = files.filter((f) => /\.(md|html|tsx|ts|kt|xml|json|mjs|css)$/.test(f) && !/^(package-lock\.json|eval\/runs\/|eval\/results\/|findings\/results\/|eval\/candidates\/|docs\/FACTS\.json)/.test(f));
const problems = [];

// The public front page does not use these words.
try {
  if (/\bfiction(al)?\b/i.test(readFileSync("README.md", "utf8"))) problems.push("README.md uses a word kept out of the front page");
} catch {
  /* reported below */
}

for (const file of copy) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const prose = /\.(md|html|tsx|xml)$/.test(file) || /^(web\/src|core\/src|android\/app\/src)\//.test(file);
  text.split("\n").forEach((line, i) => {
    const at = `${file}:${i + 1}`;
    if (prose && !DEFINES_WORDS.test(file)) {
      if (EMOJI.test(line)) problems.push(`${at} emoji`);
      if (DASH.test(line)) problems.push(`${at} long dash`);
      for (const w of BANNED) if (new RegExp(`\b${w}\b`, "i").test(line)) problems.push(`${at} banned word "${w}"`);
    }
    for (const token of line.toLowerCase().match(/[a-z0-9][a-z0-9-]{3,}/g) ?? []) {
      if (deny.has(createHash("sha256").update(token).digest("hex"))) problems.push(`${at} name from study material`);
    }
  });
}

try {
  const first = readFileSync("README.md", "utf8").split(/^## /m).slice(0, 2).join("\n");
  for (const w of FIRST_SCREEN) if (new RegExp(`\b${w}s?\b`, "i").test(first)) problems.push(`README.md first screen uses "${w}"`);
} catch {
  problems.push("README.md is missing");
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`House style holds across ${copy.length} files.`);
