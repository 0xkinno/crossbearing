/** Every screen at every size: layout, fonts, console, accessibility, and a saved screenshot. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  ["landing", "/"],
  ["judge", "/judge"],
  ["voyage", "/voyage"],
  ["read", "/read"],
  ["item", "/item/fl-02"],
  ["report", "/report"],
  ["ledger", "/ledger"],
  ["proof", "/proof"],
  ["join", "/join"],
] as const;

async function overlaps(page: Page, selector: string) {
  return page.$$eval(selector, (nodes) => {
    const boxes = nodes
      .filter((n) => (n as HTMLElement).offsetParent !== null || getComputedStyle(n).position === "fixed")
      .map((n) => ({ name: `${n.tagName}.${n.className} ${n.textContent?.slice(0, 30)}`, r: n.getBoundingClientRect() }))
      .filter((b) => b.r.width > 0 && b.r.height > 0);
    const out: string[] = [];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!.r;
        const b = boxes[j]!.r;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 2 && h > 2) out.push(`${boxes[i]!.name} <> ${boxes[j]!.name}`);
      }
    return out;
  });
}

for (const [name, path] of PAGES) {
  test(name, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(extra, "horizontal scroll").toBeLessThanOrEqual(0);

    expect(await overlaps(page, ".nav > .brand, .nav .navend > *, .nav .navlinks > li"), "navbar").toEqual([]);
    if (name === "landing") {
      expect(await overlaps(page, ".hero h1, .hero .lede, .hero-copy .button, .artifact, .hint"), "hero").toEqual([]);
    }

    const fonts = await page.evaluate(() => ({
      h1: getComputedStyle(document.querySelector("main h1")!).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
      loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")),
    }));
    expect(fonts.h1).toContain("Instrument Serif");
    expect(fonts.body).toContain("Geist Variable");
    expect(fonts.loaded).toEqual(expect.arrayContaining(["Instrument Serif", "Geist Variable"]));

    // Let the reveal-on-scroll sections appear before checking and capturing them.
    for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 500) await page.mouse.wheel(0, 500);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 0));

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`)).toEqual([]);

    await page.screenshot({ path: `docs/screens/${info.project.name}-${name}.png`, fullPage: info.project.name === "desktop" });
    expect(errors, "console errors").toEqual([]);
  });
}
