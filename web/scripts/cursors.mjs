// Draws the cursors of the site (specs 046 and 050): node scripts/cursors.mjs [folder]
// Flat, in two halves like the figures of the quiz; 32 × 32, once and twice as dense.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const out = process.argv[2] ?? "public/cursors";
const ink = "#0b1b33", sun = "#ffed00", dusk = "#f59d2d", blue = "#004494";
const line = `stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
/** Shapes with one outline round them all, then the halves without one. */
const drawn = (outline, inside) => `<g fill="${ink}" ${line.replace("2.4", "4.8")}>${outline}</g>${inside}`;
const box = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

/* Spec 050: the paper plane that flies between the chapters (components/passage/drawings.ts), its nose on the point. It turns yellow over what can be opened. */
const [nose, right, notch, keel, fold, left] = ["3.4 3.4", "28.6 12", "16.8 14.6", "19.8 28.2", "12.2 18.6", "5.4 23"];
const plane = (near, far) => drawn(`<path d="M${nose}L${right}L${notch}L${keel}L${fold}L${left}Z"/>`, `<path d="M${nose}L${right}L${notch}Z" fill="${near}"/><path d="M${nose}L${fold}L${left}Z" fill="${far}"/><path d="M${nose}L${notch}L${keel}L${fold}Z" fill="#007fc7"/>`);
const cuff = (x, y, w) => box(x, y, w, 5, 0.6, blue);
const open = [box(8.4, 6, 4.3, 14, 2.15, sun), box(12.8, 3.6, 4.3, 15, 2.15, sun), box(17.2, 4.6, 4.3, 14, 2.15, dusk), box(21.6, 7.6, 4, 13, 2, dusk), `<path d="M8.4 17 6 14.4a2.1 2.1 0 0 0-3.4 2.4L8.4 25h8.7V14H8.4Z" fill="${sun}"/>`, `<path d="M17 14h8.6v6.4c0 2-.6 3.4-1.8 4.6H17Z" fill="${dusk}"/>`];
const fist = [box(8.4, 10.4, 4.3, 8, 2.15, sun), box(12.8, 9.2, 4.3, 9, 2.15, sun), box(17.2, 9.6, 4.3, 9, 2.15, dusk), box(21.6, 11, 4, 9, 2, dusk), `<path d="M8.4 15.4 6.8 15a2 2 0 0 0-2 3L8.4 25h8.7V13H8.4Z" fill="${sun}"/>`, `<path d="M17 14h8.6v6.4c0 2-.6 3.4-1.8 4.6H17Z" fill="${dusk}"/>`];
const hand = (parts) => drawn([...parts, cuff(9, 24.4, 15.4)].join("").replace(/fill="#\w+"/g, ""), [...parts, cuff(9, 24.4, 15.4)].join(""));

const pictures = {
  arrow: plane("#fff", "#cfe4f5"),
  hand: plane(sun, "#ffc62e"),
  open: hand(open),
  fist: hand(fist),
  sides: drawn(`<path d="M3.4 16 12 8.4V23.6Z"/><path d="M28.6 16 20 8.4V23.6Z"/>`, `<path d="M3.4 16 12 8.4V23.6Z" fill="${sun}"/><path d="M28.6 16 20 8.4V23.6Z" fill="${dusk}"/>`),
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const [scale, tail] of [[1, ""], [2, "@2x"]]) {
  const page = await browser.newPage({ viewport: { width: 32, height: 32 }, deviceScaleFactor: scale });
  for (const [name, picture] of Object.entries(pictures)) {
    await page.setContent(`<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${picture}</svg>`);
    await page.screenshot({ path: `${out}/${name}${tail}.png`, omitBackground: true });
  }
}
await browser.close();
