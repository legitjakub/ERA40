/*
 * Spec 030 · how much of every screen lives while nobody scrolls.
 *   node scripts/qa-still.mjs http://127.0.0.1:3000 [/,/40-let] [phone]
 * Two pictures 0.7 s apart at every stop; the number is the share of the
 * screen that changed, in percent. Zero on a homepage scene is a finding.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";

const [, , base = "http://127.0.0.1:3000", list = "/,/pribehy,/pribehy/valencie,/40-let,/tvoje-era,/zapojte-se,/o-projektu,/ochrana-osobnich-udaju", only] = process.argv;
const browser = await chromium.launch({ channel: "chrome", args: process.platform === "darwin" ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const look = async (page) => sharp(await page.screenshot({ type: "jpeg", quality: 80 })).greyscale().resize(240).raw().toBuffer();
for (const [w, h, touch] of only ? [[390, 844, true]] : [[1440, 900, false], [390, 844, true]]) for (const path of list.split(",")) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }), page = await context.newPage();
  await page.route("**/api/kontakty", (route) => route.abort());
  await page.goto(base + path, { waitUntil: "load" }); await page.waitForTimeout(2500);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), stops = Math.min(26, Math.max(2, Math.round(max / h) + 1)), row = [];
  for (let i = 0; i < stops; i++) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), Math.round((max * i) / (stops - 1))); await page.waitForTimeout(2600);
    const a = await look(page); await page.waitForTimeout(700); const b = await look(page);
    row.push(Math.round((100 * a.filter((v, k) => Math.abs(v - b[k]) > 6).length) / a.length));
  }
  console.log(w, path, row.join(" ")); await context.close();
}
await browser.close();
