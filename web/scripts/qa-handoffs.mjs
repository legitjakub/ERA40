// Spec 008 integration: geometry, reverse, interruption, anchors and lifecycle.
import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
const { values } = parseArgs({ options: {
  url: { type: "string", default: "http://127.0.0.1:3000" },
  out: { type: "string", default: "/private/tmp/era40-handoffs" },
} });
await mkdir(values.out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const report = [], errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.route("**/api/kontakty", (route) => route.abort());
const page = await context.newPage();
page.on("pageerror", (error) => errors.push(error.message));
const jump = async (y) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await page.waitForTimeout(750);
};
const ready = async () => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector("#historie[data-live]");
  await page.waitForTimeout(1000);
};
const overlay = page.locator("[data-axis-handoff]");
async function range() {
  return page.evaluate(() => {
    const element = document.querySelector("#cisla");
    const top = element.getBoundingClientRect().top + scrollY;
    return [top - innerHeight, top - (parseFloat(getComputedStyle(element).scrollMarginTop) || 0)];
  });
}
async function phase(p) {
  const [start, end] = await range();
  await jump(start + p * (end - start));
}
try {
  await page.goto(values.url, { waitUntil: "networkidle" }); await ready();
  const slider = page.locator("#tehdy-ted input[type=range]");
  await slider.focus(); await slider.fill("35"); await expect(slider).toHaveValue("35");
  for (const [direction, stops] of [["down", [0, .25, .5, .75, .99, 1]], ["up", [1, .75, .5, .25, 0]]]) {
    for (const p of stops) {
      await phase(p);
      await expect(overlay).toHaveAttribute("data-active", String(p > 0 && p < 1));
      await expect(slider).toHaveValue("35");
      await page.screenshot({ path: `${values.out}/1440-axis-${direction}-${Math.round(p * 100)}.jpg` });
    }
  }
  report.push({ check: "06 to 07 forward/reverse", pass: true });

  // A jump outside the boundary restores the originals, even during scrub catch-up.
  await phase(.5);
  await jump((await range())[1] + 400);
  await expect(overlay).toHaveAttribute("data-active", "false");
  report.push({ check: "fast exit restores originals", pass: true });

  await phase(.5);
  await expect(overlay).toHaveAttribute("data-active", "true");
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.waitForTimeout(600);
  await expect(overlay).toHaveAttribute("data-active", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" }); await ready();
  await phase(.5);
  await expect(overlay).toHaveAttribute("data-active", "true");
  report.push({ check: "live reduced-motion cleanup/recreate", pass: true });

  for (const id of ["historie", "pribehy", "mapa", "tehdy-ted", "cisla", "budoucnost"]) {
    await page.goto("about:blank");
    await page.goto(`${values.url}/#${id}`, { waitUntil: "networkidle" }); await ready();
    await expect(overlay).toHaveAttribute("data-active", "false");
    const top = await page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(top), `#${id}`).toBeLessThan(90);
    await page.screenshot({ path: `${values.out}/1440-anchor-${id}.jpg` });
  }
  await page.goto(`${values.url}/pribehy`, { waitUntil: "networkidle" });
  await page.goBack({ waitUntil: "networkidle" }); await ready();
  await phase(.5);
  await expect(overlay).toHaveAttribute("data-active", "true");
  report.push({ check: "direct anchors and navigation Back", pass: true });
  expect(errors).toEqual([]);
} catch (error) {
  report.push({ check: "failure", error: error.stack, pass: false });
  await page.screenshot({ path: `${values.out}/failure.jpg` });
  process.exitCode = 1;
} finally {
  report.push({ check: "browser errors", errors, pass: errors.length === 0 });
  await writeFile(`${values.out}/report.json`, JSON.stringify(report, null, 2));
  await browser.close(); console.log(JSON.stringify(report, null, 2));
}
