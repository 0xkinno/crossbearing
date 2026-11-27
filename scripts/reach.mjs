// Checks every public route of a deployment answers with the app.  node scripts/reach.mjs <url>
const base = process.argv[2]?.replace(/\/$/, "");
if (!base) {
  console.error("usage: node scripts/reach.mjs https://project.web.app");
  process.exit(1);
}
const routes = ["/", "/judge", "/voyage", "/read", "/item/lr-01", "/report", "/ledger", "/proof", "/join", "/probe.html", "/eval.html", "/mark.svg", "/sw.js", "/manifest.webmanifest"];
let failed = 0;
for (const route of routes) {
  try {
    const r = await fetch(base + route);
    const ok = r.ok;
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} ${r.status} ${route}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${route} ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
