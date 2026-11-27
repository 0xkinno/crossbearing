// Collects candidate label photos from Wikimedia Commons under free licences.
//   node scripts/fetch_commons.mjs search   lists candidates into eval/candidates/
//   node scripts/fetch_commons.mjs keep     copies the files named in eval/keep.json into
//                                           eval/photos/ and writes LICENSES.csv
// Which files are kept is decided by looking at each one: the printed date has to be legible.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const API = "https://commons.wikimedia.org/w/api.php";
const AGENT = "CrossbearingEval/1.0 (open source dataset script)";
const TERMS = [
  "fire extinguisher label", "fire extinguisher service tag", "fire extinguisher inspection tag", "fire extinguisher inspection sticker",
  "fire extinguisher date", "Feuerlöscher Prüfplakette", "extincteur étiquette vérification", "gaśnica kontrola etykieta",
  "огнетушитель бирка", "extintor etiqueta revisión", "brandblusser keuringssticker", "estintore cartellino manutenzione",
  "liferaft service label", "liferaft container label", "hydrostatic release unit", "Hammar release unit", "EPIRB label",
  "EPIRB battery expiry", "parachute flare", "distress flare expiry", "Seenotsignal Rakete", "lifejacket light", "lifebuoy light",
  "SCBA cylinder test date", "gas cylinder test date stamp", "expiry date label safety equipment", "first aid kit expiry date",
];
const FREE = /^(public domain|pd|cc0|cc[ -]by([ -]sa)?([ -]\d(\.\d)?)?)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h = "") => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

async function get(url) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { headers: { "User-Agent": AGENT } });
    if (r.ok) return r;
    if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} ${url}`);
    await sleep(5000 * (i + 1));
  }
  throw new Error(`gave up on ${url}`);
}

const dir = "eval/candidates";

async function search() {
  mkdirSync(dir, { recursive: true });
  const seen = new Map();
  for (const term of TERMS) {
    const q = new URLSearchParams({
      action: "query", format: "json", generator: "search", gsrnamespace: "6", gsrsearch: `${term} filetype:bitmap`, gsrlimit: "25",
      prop: "imageinfo", iiprop: "url|extmetadata|size|mime", iiurlwidth: "1600",
    });
    const data = await (await get(`${API}?${q}`)).json();
    for (const page of Object.values(data.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      if (!info || !/jpeg|png/.test(info.mime) || info.width < 600) continue;
      const m = info.extmetadata ?? {};
      const licence = strip(m.LicenseShortName?.value);
      if (!FREE.test(licence) || /\b(nc|nd)\b/i.test(licence)) continue;
      if (!seen.has(page.title)) {
        seen.set(page.title, {
          title: page.title, term, url: info.thumburl ?? info.url, page: info.descriptionurl,
          author: strip(m.Artist?.value) || "not stated", licence, licenceUrl: m.LicenseUrl?.value ?? "",
        });
      }
    }
    await sleep(700);
  }
  const list = [...seen.values()];
  let n = 0;
  for (const c of list) {
    c.id = `c${String(++n).padStart(3, "0")}`;
    c.file = `${c.id}.${c.url.toLowerCase().includes(".png") ? "png" : "jpg"}`;
  }
  writeFileSync(join(dir, "candidates.json"), JSON.stringify(list, null, 2));
  console.log(`${list.length} candidates`);
  for (const c of list) {
    const path = join(dir, c.file);
    if (existsSync(path)) continue;
    try {
      writeFileSync(path, Buffer.from(await (await get(c.url)).arrayBuffer()));
    } catch (e) {
      console.log(`skip ${c.id}: ${e.message.slice(0, 80)}`);
    }
    await sleep(900);
  }
}

function keep() {
  const candidates = JSON.parse(readFileSync(join(dir, "candidates.json"), "utf8"));
  const chosen = JSON.parse(readFileSync("eval/keep.json", "utf8"));
  mkdirSync("eval/photos", { recursive: true });
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = ["file,title,source,author,licence,licence_url,sha256"];
  for (const id of chosen) {
    const c = candidates.find((x) => x.id === id);
    if (!c) throw new Error(`unknown candidate ${id}`);
    const target = join("eval/photos", c.file);
    copyFileSync(join(dir, c.file), target);
    const sha = createHash("sha256").update(readFileSync(target)).digest("hex");
    rows.push([c.file, c.title, c.page, c.author, c.licence, c.licenceUrl, sha].map(cell).join(","));
  }
  writeFileSync("eval/photos/LICENSES.csv", rows.join("\n") + "\n");
  console.log(`kept ${chosen.length}`);
}

await (process.argv[2] === "keep" ? keep() : search());
