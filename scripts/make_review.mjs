// Builds eval/review.html: one photo per screen with the drafted truth under it. The reviewer
// presses Y (correct), E (edit) or S (skip), then downloads truth.jsonl. Only reviewed rows count.
import { readFileSync, writeFileSync } from "node:fs";

const rows = readFileSync("eval/truth-draft.jsonl", "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const data = JSON.stringify(rows).replace(/</g, "\\u003c");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crossbearing truth review</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; background: #f3f1ea; color: #0e1b2b; margin: 0; padding: 16px; }
  img { max-width: 100%; max-height: 66vh; display: block; margin: 0 auto 12px; border: 1px solid #999; cursor: zoom-in; }
  img.full { max-height: none; max-width: none; cursor: zoom-out; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  button { font: inherit; padding: 8px 16px; }
  input, select { font: inherit; padding: 6px; }
  p { text-align: center; }
  code { font-size: 1.4em; }
</style>
</head>
<body>
<p id="head"></p>
<img id="photo" alt="Photograph under review">
<p id="draft"></p>
<div class="row" id="edit" hidden>
  <label>Printed date line <input id="text"></label>
  <label>Year <input id="year" size="5"></label>
  <label>Month <input id="month" size="3"></label>
  <label>Meaning <select id="role"></select></label>
  <label><input type="checkbox" id="readable"> readable</label>
  <button id="done">Save edit</button>
</div>
<div class="row">
  <button id="yes">Y: correct</button><button id="change">E: edit</button><button id="skip">S: skip</button>
  <button id="back">Back</button><button id="save">Download truth.jsonl</button>
</div>
<script>
const rows = ${data};
const roles = ["next_service","expiry","manufacture","last_service","hydro_test","unknown"];
const key = "crossbearing.review";
let kept = JSON.parse(localStorage.getItem(key) || "{}");
let i = Math.max(0, rows.findIndex((r) => !(r.id in kept)));
const $ = (id) => document.getElementById(id);
for (const r of roles) $("role").add(new Option(r, r));
function show() {
  const r = rows[i];
  $("head").textContent = (i + 1) + " of " + rows.length + ". Reviewed: " + Object.values(kept).filter(Boolean).length + (r.id in kept ? ". This one is already marked." : "");
  $("photo").src = "photos/" + r.file;
  $("photo").className = "";
  $("draft").innerHTML = "";
  const code = document.createElement("code");
  code.textContent = r.readable ? r.printedText + "  =  " + r.y + "-" + String(r.m).padStart(2, "0") + "  (" + r.role + ")" : "no readable date";
  $("draft").append(code, document.createElement("br"), r.itemClass);
  $("edit").hidden = true;
}
function mark(value) {
  kept[rows[i].id] = value;
  localStorage.setItem(key, JSON.stringify(kept));
  if (i < rows.length - 1) i++;
  show();
}
const today = new Date().toISOString().slice(0, 10);
const yes = () => mark({ ...rows[i], reviewedAt: "reviewed by Kinnoski, " + today });
function edit() {
  const r = rows[i];
  $("edit").hidden = false;
  $("text").value = r.printedText; $("year").value = r.y ?? ""; $("month").value = r.m ?? ""; $("role").value = r.role; $("readable").checked = r.readable;
}
$("done").onclick = () => {
  const readable = $("readable").checked;
  const y = Number($("year").value), m = Number($("month").value);
  if (readable && !(y > 1989 && y < 2100 && m >= 1 && m <= 12)) return alert("Give a year and a month, or untick readable.");
  mark({ ...rows[i], printedText: readable ? $("text").value : "", y: readable ? y : null, m: readable ? m : null, role: $("role").value, readable, reviewedAt: "reviewed by Kinnoski, " + today + ", edited" });
};
$("yes").onclick = yes;
$("change").onclick = edit;
$("skip").onclick = () => mark(null);
$("back").onclick = () => { i = Math.max(0, i - 1); show(); };
$("photo").onclick = () => $("photo").classList.toggle("full");
$("save").onclick = () => {
  const text = rows.map((r) => kept[r.id]).filter(Boolean).map((r) => JSON.stringify(r)).join("\\n") + "\\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/jsonl" }));
  a.download = "truth.jsonl";
  a.click();
};
addEventListener("keydown", (e) => {
  if (["INPUT", "SELECT"].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === "y") yes(); else if (k === "e") edit(); else if (k === "s") mark(null);
});
show();
</script>
</body>
</html>
`;
writeFileSync("eval/review.html", html);
console.log(`eval/review.html holds ${rows.length} photos`);
