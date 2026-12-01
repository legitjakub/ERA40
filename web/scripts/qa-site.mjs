#!/usr/bin/env node
/* Browser QA of the whole site (specs 018 and 019), with the installed Chrome.
 *   NEXT_PUBLIC_ERA_QA=1 npm run build && npx next start -p 3051
 *   node scripts/qa-site.mjs [origin] [output folder]
 * The contact API is always mocked, so no record is ever written. */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const origin = process.argv[2] ?? "http://127.0.0.1:3051";
const out = process.argv[3] ?? "/private/tmp/era40-site-qa";
mkdirSync(out, { recursive: true });

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: Boolean(ok), detail });
  if (!ok) console.log("FAIL", name, JSON.stringify(detail ?? null).slice(0, 700));
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
let posts = 0;

async function open(path, w = 1440, h = 900, { touch = false, reduced = false, init } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? "reduce" : "no-preference", acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Next preloads styles of linked pages; Chrome only notes that they wait.
  page.on("console", (m) => ["error", "warning", "assert"].includes(m.type()) && !m.text().includes("was preloaded using link preload") && errors.push(m.text()));
  await page.route("**/api/kontakty", (route) => {
    posts++;
    return route.fulfill({ status: 201, json: { ok: true } });
  });
  if (init) await page.addInitScript(init);
  await page.goto(origin + path, { waitUntil: "load" });
  await wait(2800);
  return { context, page, errors };
}
// A mobile page widens innerWidth together with its overflow: compare with the device.
const overflow = (page) => page.evaluate((w) => Math.max(innerWidth, document.documentElement.scrollWidth) - w, page.viewportSize().width);
async function a11y(page, name) {
  await page.evaluate(axe);
  const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
    .filter((v) => ["serious", "critical"].includes(v.impact))
    .map((v) => [v.id, v.nodes.slice(0, 4).map((n) => [n.target.join(" "), (n.any[0]?.message ?? "").slice(0, 130)])]));
  check(`${name}: no serious accessibility findings`, !found.length, found);
}
/* Words and controls must stay on screen and off each other. */
const collide = (page, selectors) => page.evaluate((list) => {
  const boxes = list.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => {
    let r = e.getBoundingClientRect();
    if (!e.matches("button, a, header, nav, [class*=dock], [class*=year], h1, h2")) {
      const g = document.createRange();
      g.selectNodeContents(e);
      r = g.getBoundingClientRect();
    }
    return { s, l: r.left, t: r.top, r: r.right, b: r.bottom };
  }));
  const bad = [];
  boxes.forEach((a, i) => {
    if (a.l < -1 || a.r > innerWidth + 1 || a.b > innerHeight + 1) bad.push([a.s, "outside", Math.round(a.l), Math.round(a.r), Math.round(a.b)]);
    boxes.slice(i + 1).forEach((b) => { if (a.l < b.r - 2 && a.r > b.l + 2 && a.t < b.b - 2 && a.b > b.t + 2) bad.push([a.s, b.s]); });
  });
  return bad;
}, selectors);
const submit = "main form button[type=submit]";
const SIZES = [[1920, 1080], [1440, 900], [1280, 640], [1100, 800], [768, 1024, true], [390, 844, true], [360, 740, true], [320, 568, true]];
const TYPES = ["dobrodruh", "spojovatel", "snilek", "menic", "kuchyn", "slova"];
const deep = (w) => w === 1440 || w === 390;

/* ---- Every page: width, console, accessibility ---- */
for (const path of ["/", "/pribehy", "/pribehy/valencie", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu", "/ochrana-osobnich-udaju", "/placeholders", "/credits", "/neexistuje"]) {
  for (const [w, h, touch] of [[1440, 900], [390, 844, true], [320, 568, true]]) {
    const { context, page, errors } = await open(path, w, h, { touch });
    const expected = path === "/neexistuje" ? errors.filter((e) => !e.includes("404")) : errors;
    check(`${path} ${w}: console clean`, !expected.length, expected);
    check(`${path} ${w}: no overflow`, (await overflow(page)) <= 0, await overflow(page));
    check(`${path} ${w}: one h1`, (await page.evaluate(() => [...document.querySelectorAll("h1")].filter((e) => e.checkVisibility()).length)) === 1, await page.evaluate(() => [...document.querySelectorAll("h1")].filter((e) => e.checkVisibility()).map((e) => e.textContent)));
    if (deep(w)) await a11y(page, `${path} ${w}`);
    await page.screenshot({ path: `${out}/page${path.replaceAll("/", "_")}-${w}.png` });
    await context.close();
  }
}
/* Homepage chapters, one by one: contrast changes with the scroll. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page } = await open("/", w, h, { touch });
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const bad = new Map();
  await page.evaluate(axe);
  for (let i = 0; i <= 22; i++) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), Math.round((max * i) / 22));
    await wait(1000);
    const found = await page.evaluate(async () => (await window.axe.run(document.querySelector("main"), { runOnly: ["color-contrast"] })).violations.flatMap((v) => v.nodes.map((n) => [n.target.join(" "), n.any[0]?.data?.contrastRatio, n.any[0]?.data?.fgColor, n.any[0]?.data?.bgColor])));
    for (const f of found) bad.set(f[0], [...f, i]);
  }
  check(`/ ${w}: contrast holds in every chapter`, !bad.size, [...bad.values()]);
  await context.close();
}

/* ---- Archive ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page } = await open("/pribehy", w, h, { touch });
  const problems = [];
  for (let n = 0; n <= 8; n++) {
    await page.evaluate((v) => { __archive.jump(v); }, n);
    await wait(1000);
    const bad = await collide(page, ["header[data-film]", "[class*=stage] [data-on=true] :is(h1, h2, p, button, a)", "[class*=dock]"]);
    const photo = await page.evaluate((k) => {
      if (!k) return { on: Boolean(document.querySelector("[class*=opening][data-on=true]")) };
      const a = window.__archive;
      const q = a.world.quad(a.order()[k - 1]);
      const p = [Math.min(...q.map((c) => c[0])), Math.min(...q.map((c) => c[1])), Math.max(...q.map((c) => c[0])), Math.max(...q.map((c) => c[1]))];
      const dot = a.world.point(a.state);
      const words = [...document.querySelectorAll("[class*=story][data-on=true] :is(h2, p, a)")].map((e) => {
        const g = document.createRange();
        g.selectNodeContents(e);
        return (e.matches("a") ? e : g).getBoundingClientRect();
      });
      return {
        on: words.length > 2,
        covers: words.some((r) => r.left < p[2] - 2 && r.right > p[0] + 2 && r.top < p[3] - 2 && r.bottom > p[1] + 2),
        dot: dot && words.some((r) => r.left < dot[0] + 13 && r.right > dot[0] - 13 && r.top < dot[1] + 13 && r.bottom > dot[1] - 13),
        header: p[1] < document.querySelector("header").getBoundingClientRect().bottom - 1,
      };
    }, n);
    if (bad.length || !photo.on || photo.covers || photo.dot || photo.header) problems.push({ n, bad, photo });
    if (n === 0 || n === 3) await page.screenshot({ path: `${out}/archiv-${w}-${n}.png` });
  }
  check(`archive ${w}x${h}: words clear of photo, dot and controls`, !problems.length, problems);
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy");
  await page.evaluate(() => { __archive.jump(1); }); await wait(1100);
  await page.keyboard.press("ArrowRight"); await wait(2000);
  check("archive: arrow key flies on", (await page.evaluate(() => __archive.status().current)) === 1);
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(1000, 620); await page.mouse.down(); await page.mouse.move(700, 620, { steps: 8 }); await page.mouse.up(); await wait(1300);
  check("archive: mouse drag travels and opens nothing", (await page.evaluate(() => scrollY)) > y + 400 && page.url().endsWith("/pribehy"), page.url());
  await page.evaluate(() => { __archive.jump(3); }); await wait(1300);
  const centre = await page.evaluate(() => { const q = __archive.world.quad(2); return [0, 1].map((k) => q.reduce((sum, p) => sum + p[k], 0) / 4); });
  await page.mouse.click(...centre);
  await page.waitForURL("**/pribehy/praha-in"); await wait(1200);
  check("archive: the photo opens its story page", (await page.textContent("main h1")).includes("Inês"), await page.textContent("main h1"));
  await page.goBack(); await page.waitForURL(/pribehy$/); await wait(2400);
  const back = await page.evaluate(() => ({ ...__archive.status(), open: __archive.state.open, canvases: document.querySelectorAll("main canvas").length }));
  check("archive: Back lands at the same station", back.current === 2 && !back.busy && !back.open && back.canvases === 1, back);
  await page.selectOption("main select", "skoly"); await wait(2300);
  check("archive: filter re-deals the photos", await page.evaluate(() => __archive.order().length === 1 && document.querySelectorAll("nav[aria-label^=Zast] button").length === 1));
  await page.getByRole("button", { name: "Seznam" }).click(); await wait(600);
  check("archive: the list keeps the filter", (await page.locator("main section ul li:visible").count()) === 1, await page.locator("main section ul li:visible").count());
  await page.selectOption("main select", "all"); await wait(300);
  await page.locator("main section ul li a").nth(3).click();
  await page.waitForURL("**/pribehy/porto-sos"); await wait(1000);
  check("archive: the list opens a story", (await page.textContent("main h1")).includes("Jakub"));
  check("archive: console clean", !errors.length, errors);
  await context.close();
}
{ // The flying photo and the story page must show the same picture.
  for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
    const { context, page } = await open("/pribehy", w, h, { touch });
    await page.evaluate(() => { __archive.jump(4); }); await wait(1400);
    await page.route("**/pribehy/porto-sos**", (route) => route.abort());
    const rect = w >= 1024 ? { x: w / 2.05, y: 0, width: (w * 1.05) / 2.05, height: h } : { x: 0, y: 0, width: w, height: h * 0.56 };
    const clip = { x: Math.ceil(rect.x) + 12, y: 100, width: Math.floor(rect.width) - 24, height: Math.floor(rect.height) - 130 };
    const shots = [];
    await page.evaluate(() => { void __archive.open(3); }); await wait(1900);
    await page.addStyleTag({ content: "header, [class*=dock] { visibility: hidden !important }" });
    shots.push(await page.screenshot({ clip }));
    await page.unroute("**/pribehy/porto-sos**");
    await page.goto(origin + "/pribehy/porto-sos"); await wait(1800);
    await page.addStyleTag({ content: "header[data-film] { visibility: hidden !important }" });
    shots.push(await page.screenshot({ clip }));
    const [a, b] = await Promise.all(shots.map((s) => sharp(s).greyscale().blur(1).raw().toBuffer()));
    let best = [0, 0, Infinity];
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      let sum = 0, count = 0;
      for (let yy = 8; yy < clip.height - 8; yy += 5) for (let xx = 8; xx < clip.width - 8; xx += 5) { sum += Math.abs(a[yy * clip.width + xx] - b[(yy + dy) * clip.width + xx + dx]); count++; }
      if (sum / count < best[2]) best = [dx, dy, sum / count];
    }
    check(`archive ${w}: photo meets the story page within 1 px`, Math.abs(best[0]) <= 1 && Math.abs(best[1]) <= 1 && best[2] < 8, best);
    await context.close();
  }
}
// No empty frame between the canvas and the page that takes over.
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page } = await open("/pribehy", w, h, { touch });
  await page.evaluate(() => { __archive.jump(4); }); await wait(2500);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", (frame) => {
    frames.push(frame);
    cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 480, maxHeight: 480, everyNthFrame: 1 });
  await page.locator("main a[aria-label^=Otev]").click();
  await page.waitForURL("**/pribehy/porto-sos"); await wait(1500);
  await cdp.send("Page.stopScreencast");
  const detail = [];
  for (const frame of frames.filter((f) => f.metadata.timestamp - frames[0].metadata.timestamp > 0.9)) {
    const image = sharp(Buffer.from(frame.data, "base64")), { width, height } = await image.metadata();
    const area = touch ? [0.2, 0.15, 0.6, 0.3] : [0.62, 0.3, 0.3, 0.4];
    const [left, top, aw, ah] = area.map((v, i) => Math.round(v * (i % 2 ? height : width)));
    detail.push((await image.extract({ left, top, width: aw, height: ah }).greyscale().stats()).channels[0].stdev);
  }
  check(`archive ${w}: the photo never blinks on the way to its page`, detail.length > 10 && Math.min(...detail) > detail.at(-1) * 0.6, { frames: detail.length, lowest: Math.min(...detail), typical: detail.at(-1) });
  await context.close();
}
{
  const { context, page } = await open("/pribehy", 390, 844, { touch: true });
  await page.evaluate(() => { __archive.jump(2); }); await wait(1300);
  const cdp = await context.newCDPSession(page);
  const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x: 250, y: 260 }]);
  for (const x of [235, 210, 180, 150, 120]) { await send("touchMove", [{ x, y: 261 }]); await wait(40); }
  await wait(200);
  const turned = await page.evaluate(() => __archive.state.slots[1].twist);
  await send("touchEnd", []); await wait(1500);
  check("archive: a finger turns the print and lets go", Math.abs(turned) > 0.2 && Math.abs(await page.evaluate(() => __archive.state.slots[1].twist)) < 0.01, turned);
  await page.touchscreen.tap(190, 260);
  await page.waitForURL("**/pribehy/lipsko", { timeout: 6000 }).catch(() => {});
  check("archive: a tap opens the story", page.url().endsWith("/pribehy/lipsko"), page.url());
  await context.close();
}
for (const [name, options] of [["reduced", { reduced: true }], ["no WebGL", { init: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === "webgl2" ? null : get.call(this, type, ...rest); }; } }]]) {
  const { context, page, errors } = await open("/pribehy", 390, 844, { touch: true, ...options });
  check(`archive ${name}: a plain list of eight links`, (await page.locator("main section ul li a:visible").count()) === 8 && !(await page.getByRole("button", { name: "Cesta" }).isVisible()));
  check(`archive ${name}: console clean`, !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/pribehy");
  await page.evaluate(() => { document.querySelector("main canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); });
  await wait(700);
  check("archive: lost WebGL falls back to the list", (await page.locator("main section ul li a:visible").count()) === 8);
  await context.close();
}

/* ---- Years ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page } = await open("/40-let", w, h, { touch });
  let bad = await collide(page, ["header[data-film]", "[class*=opening] :is(h1, p, button)", "nav[aria-label=Milníky]"]);
  check(`years ${w}x${h}: opening is clear`, !bad.length, bad);
  await page.screenshot({ path: `${out}/roky-${w}-0.png` });
  const problems = [];
  for (let n = 1; n <= 7; n++) {
    await page.evaluate((k) => { __time.go(k); }, n);
    await wait(1300);
    bad = await collide(page, ["header[data-film]", "article[data-on=true] :is(p, h2)", "nav[aria-label=Milníky]"]);
    const card = await page.evaluate(() => {
      const t = window.__time, c = t.sheets[t.stops[Math.round(t.state.u) - 1]].el.getBoundingClientRect();
      const words = [...document.querySelectorAll("article[data-on=true] :is(p, h2)")];
      return {
        on: words.length >= 4 || (innerWidth < 360 && words.length >= 3),
        hits: words.filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = e.matches("[class*=year], h2") ? e.getBoundingClientRect() : g.getBoundingClientRect(); const left = Math.max(r.left, g.getBoundingClientRect().left); return c.left < r.right - 2 && c.right > left + 2 && c.top < r.bottom - 2 && c.bottom > r.top + 2; }).length,
        top: c.top - document.querySelector("header").getBoundingClientRect().bottom,
        left: c.left,
      };
    });
    if (bad.length || !card.on || card.hits || card.top < 0 || card.left < 0) problems.push({ n, bad, card });
    if (n === 2 || n === 6) {
      await page.screenshot({ path: `${out}/roky-${w}-${n}.png` });
      if (deep(w)) await a11y(page, `years ${w}, stop ${n}`);
    }
  }
  check(`years ${w}x${h}: every milestone is clear`, !problems.length, problems);
  await page.evaluate(() => document.getElementById("kolem-nas").scrollIntoView()); await wait(2500);
  const wide = await page.evaluate(() => [...document.querySelectorAll("#kolem-nas li span")].map((e) => e.getBoundingClientRect().right - innerWidth).filter((x) => x > 0));
  check(`years ${w}x${h}: every value fits`, !wide.length, wide);
  await page.screenshot({ path: `${out}/roky-${w}-cisla.png` });
  await context.close();
}

/* ---- Quiz ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/tvoje-era", w, h, { touch });
  let bad = await collide(page, ["header[data-film]", "[class*=intro] :is(h1, p, button)"]);
  check(`quiz ${w}x${h}: intro is clear`, !bad.length, bad);
  await page.getByRole("button", { name: "Začít skládat" }).click(); await wait(1300);
  const problems = [];
  for (let n = 0; n < 6; n++) {
    await page.evaluate((i) => { __quiz.select(i); }, n % 4); await wait(900);
    bad = await collide(page, ["header[data-film]", "[data-count]", "legend strong", "[class*=steps] button"]);
    const fit = await page.evaluate(() => {
      const card = document.querySelector("label:has(:checked)"), say = card.lastElementChild, r = card.getBoundingClientRect();
      return { top: r.top - document.querySelector("legend strong").getBoundingClientRect().bottom, bottom: document.querySelector("main form button[type=submit]").getBoundingClientRect().top - r.bottom, cut: say.scrollHeight > say.clientHeight + 1 };
    });
    if (bad.length || fit.top < -2 || fit.bottom < 0 || fit.cut) problems.push({ n, bad, fit });
    if (n === 2) { await page.screenshot({ path: `${out}/kviz-${w}-otazka.png` }); if (deep(w)) await a11y(page, `quiz question ${w}`); }
    await page.click(submit); await wait(1900);
  }
  check(`quiz ${w}x${h}: every question fits`, !problems.length, problems);
  check(`quiz ${w}x${h}: ends with a focused result`, await page.evaluate(() => document.activeElement.tagName === "H1" && document.activeElement.textContent.startsWith("Jsi")));
  const cut = [];
  for (const type of TYPES) {
    await page.evaluate((t) => { __quiz.finish(t); }, type); await wait(1500);
    const over = await page.evaluate(() => [...document.querySelectorAll("[class*=result] :is(h1, p, button)")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right - innerWidth; }).filter((x) => x > 0));
    if (over.length) cut.push([type, over]);
    if (type === "kuchyn") await page.screenshot({ path: `${out}/kviz-${w}-vysledek.png` });
  }
  check(`quiz ${w}x${h}: every result fits`, !cut.length, cut);
  check(`quiz ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/tvoje-era");
  const layers = () => page.evaluate(() => [...document.querySelectorAll("[data-layer]")].map((e) => e.dataset.layer).join());
  const chosen = () => page.evaluate(() => [...document.querySelectorAll("main input[type=radio]")].findIndex((e) => e.checked));
  await page.getByRole("button", { name: "Začít skládat" }).focus(); await page.keyboard.press("Enter"); await wait(1300);
  check("quiz: starts with blank paper", (await layers()) === "blank", await layers());
  await page.keyboard.press("Tab"); await page.keyboard.press("ArrowRight"); await wait(900);
  check("quiz: arrow keys turn the cards", (await chosen()) === 1, await chosen());
  await page.keyboard.press("Enter"); await wait(2000);
  check("quiz: Enter adds the piece", (await layers()) === "blank,back" && (await page.textContent("[data-count]")) === "2 ze 6", await layers());
  await page.getByRole("button", { name: "Zpět" }).click(); await wait(1300);
  check("quiz: back removes the piece and keeps the answer", (await layers()) === "blank" && (await chosen()) === 1, [await layers(), await chosen()]);
  const fan = await page.locator("fieldset > div").boundingBox();
  const x = fan.x + fan.width / 2;
  await page.mouse.move(x + 60, fan.y + 150); await page.mouse.down(); await page.mouse.move(x - 180, fan.y + 150, { steps: 8 }); await page.mouse.up(); await wait(1100);
  check("quiz: a drag turns one card", (await chosen()) === 2, await chosen());
  await page.mouse.click(x + 230, fan.y + 160); await wait(1000);
  check("quiz: a side card comes forward on click", (await chosen()) === 3, await chosen());
  await page.click(submit); await wait(300); await page.click(submit, { force: true }).catch(() => {}); await wait(2300);
  check("quiz: a double click answers once", (await page.textContent("[data-count]")) === "2 ze 6");
  for (const type of TYPES) {
    await page.evaluate((t) => { __quiz.finish(t); }, type); await wait(1600);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Stáhnout samolepku" }).click()]);
    const file = `${out}/samolepka-${type}.png`;
    await download.saveAs(file);
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alpha = (px, py) => data[(py * info.width + px) * 4 + 3];
    let edge = 0;
    for (let i = 0; i < info.width; i++) edge += alpha(i, 0) + alpha(i, info.height - 1);
    for (let i = 0; i < info.height; i++) edge += alpha(0, i) + alpha(info.width - 1, i);
    check(`sticker ${type}: transparent, 1080 × 1350, nothing cut off`, info.width === 1080 && info.height === 1350 && !edge && alpha(540, 500) === 255, { edge, size: [info.width, info.height] });
  }
  check("quiz: nothing is stored", await page.evaluate(() => Object.keys(localStorage).length + Object.keys(sessionStorage).length + document.cookie.length === 0), await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage), document.cookie]));
  await context.close();
}
{
  const { context, page } = await open("/tvoje-era", 390, 844, { touch: true });
  await page.getByRole("button", { name: "Začít skládat" }).tap(); await wait(1400);
  const cdp = await context.newCDPSession(page);
  const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const fan = await page.locator("fieldset > div").boundingBox(), y = fan.y + fan.height / 2;
  await send("touchStart", [{ x: 260, y }]);
  for (const x of [240, 210, 170, 130]) { await send("touchMove", [{ x, y }]); await wait(30); }
  await send("touchEnd", []); await wait(1200);
  check("quiz: a finger turns the cards", (await page.evaluate(() => [...document.querySelectorAll("main input[type=radio]")].findIndex((e) => e.checked))) === 1);
  await page.locator(submit).tap(); await wait(2100);
  check("quiz: answers after a swipe", (await page.textContent("[data-count]")) === "2 ze 6");
  await context.close();
}

/* ---- Letter (mocked server) ---- */
for (const [w, h, touch, reduced] of [[1440, 900], [390, 844, true], [1440, 900, false, true]]) {
  const name = `letter ${w}${reduced ? " reduced" : ""}`;
  const { context, page, errors } = await open("/zapojte-se", w, h, { touch, reduced });
  const before = posts;
  await page.click(submit);
  check(`${name}: an empty form names its first error`, await page.evaluate(() => document.activeElement.name === "name" && Boolean(document.getElementById(document.activeElement.getAttribute("aria-describedby")))));
  for (const [field, value] of Object.entries({ name: "Testovací jméno", email: "test@example.test", to: "Valencie", year: "1970", story: "Dnes vedu tandemy pro nové studenty." })) await page.fill(`[name=${field}]`, value);
  await page.check("[name=privacyConsent]");
  check(`${name}: the letter follows the typing`, (await page.locator("main").innerText()).includes("Valencie"));
  await page.click(submit);
  check(`${name}: an impossible year is refused`, (await page.evaluate(() => document.activeElement.name)) === "year" && posts === before);
  await page.fill("[name=year]", "2019");
  // A refused record must not fly away.
  await page.route("**/api/kontakty", (route) => route.fulfill({ status: 500, json: {} }), { times: 1 });
  await page.click(submit); await wait(900);
  check(`${name}: a server error keeps the letter and the text`, (await page.locator("main [role=alert]").count()) === 1 && (await page.inputValue("[name=story]")).startsWith("Dnes") && !(await page.locator("[data-leaving]").count()));
  await page.screenshot({ path: `${out}/${name.replaceAll(" ", "-")}.png` });
  await page.click(submit);
  await page.getByRole("heading", { name: "Děkujeme za příběh." }).waitFor({ timeout: 9000 });
  await wait(900);
  check(`${name}: sent exactly once`, posts === before + 1, posts - before);
  check(`${name}: says what really happened`, (await page.locator("main").innerText()).includes("Automaticky se nikam neodesílá"));
  await page.getByRole("button", { name: "Napsat další" }).click(); await wait(900);
  check(`${name}: starts again empty`, (await page.inputValue("[name=name]")) === "" && (await page.locator(submit).isEnabled()));
  for (const path of ["vyjet", "organizace"]) {
    await page.check(`input[value=${path}]`, { force: true }); await wait(1300);
    const field = path === "vyjet" ? "destination" : "organisation";
    check(`${name}: ${path} shows its own fields`, (await page.locator(`[name=${field}]`).isVisible()) && !(await page.locator("[name=story]").count()) && page.url().endsWith("#" + path), page.url());
  }
  const own = errors.filter((e) => !e.includes("500"));
  check(`${name}: console clean`, !own.length, own);
  await context.close();
}

/* ---- Menu, sound, page changes, reduced motion, About ---- */
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [320, 568, true]]) {
  const { context, page } = await open("/tvoje-era", w, h, { touch });
  await page.keyboard.press("Tab");
  check(`menu ${w}: skip link is first`, await page.evaluate(() => document.activeElement.getAttribute("href")?.startsWith("#")));
  await page.click("[aria-controls=chapter-menu]"); await wait(900);
  const menu = await page.evaluate(() => {
    const d = document.getElementById("chapter-menu");
    return { fit: [...d.querySelectorAll("a, button")].map((a) => a.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth && r.height >= 24), pages: d.querySelectorAll("nav[aria-label=Stránky] a").length, current: d.querySelectorAll("[aria-current=page]").length, over: d.scrollWidth - d.clientWidth };
  });
  check(`menu ${w}: five pages, one current, everything fits`, menu.fit && menu.pages === 5 && menu.current === 1 && menu.over <= 0, menu);
  await page.screenshot({ path: `${out}/menu-${w}.png` });
  if (deep(w)) await a11y(page, `menu ${w}`);
  await page.keyboard.press("Escape"); await wait(400);
  check(`menu ${w}: Escape returns focus`, await page.evaluate(() => !document.getElementById("chapter-menu").open && document.activeElement.getAttribute("aria-controls") === "chapter-menu"));
  await context.close();
}
{
  const { context, page, errors } = await open("/", 1440, 900, { init: () => { const Real = window.AudioContext; window.__audio = []; window.AudioContext = class extends Real { constructor() { super(); window.__audio.push(this); } }; } });
  await page.mouse.click(700, 500); await wait(300);
  check("sound: silent until asked", (await page.evaluate(() => window.__audio.length)) === 0);
  const button = page.getByRole("button", { name: "Zvuk" });
  await button.click(); await wait(900);
  check("sound: starts after the click", (await button.getAttribute("aria-pressed")) === "true" && (await page.evaluate(() => window.__audio[0]?.state)) === "running", await page.evaluate(() => window.__audio.map((a) => a.state)));
  await page.click('header a[href="/zapojte-se"]'); await page.waitForURL("**/zapojte-se"); await wait(1500);
  check("sound: stays on across pages with one context", (await button.getAttribute("aria-pressed")) === "true" && (await page.evaluate(() => window.__audio.length)) === 1);
  await button.click(); await wait(300);
  check("sound: turns off and remembers it", (await button.getAttribute("aria-pressed")) === "false" && (await page.evaluate(() => localStorage.getItem("era40-sound"))) === "0");
  check("sound: console clean", !errors.length, errors);
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy");
  const stops = ["/40-let", "/tvoje-era", "/zapojte-se", "/pribehy"];
  for (const path of stops) {
    await page.click(`header a[href="${path}"]`);
    await wait(450);
    const mid = await page.evaluate(() => document.querySelector("[data-route-transition]").dataset.state);
    if (path === "/40-let") await page.screenshot({ path: `${out}/prechod.png` });
    await page.waitForURL("**" + path); await wait(1500);
    const end = await page.evaluate(() => ({ state: document.querySelector("[data-route-transition]").dataset.state, y: scrollY }));
    check(`page change to ${path}: plays, clears, starts at the top`, mid === "full" && end.state === "idle" && end.y < 4, { mid, ...end });
  }
  check("page changes: one canvas, console clean", (await page.locator("main canvas:visible").count()) === 1 && !errors.length, errors);
  await context.close();
}
for (const path of ["/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"]) {
  const { context, page, errors } = await open(path, 390, 844, { touch: true, reduced: true });
  if (path === "/40-let") check("reduced years: a plain list of seven", (await page.locator("main ol > li:has(h2):visible").count()) === 7, await page.locator("main ol > li:has(h2):visible").count());
  if (path === "/tvoje-era") {
    await page.getByRole("button", { name: "Začít skládat" }).click(); await page.click(submit); await wait(250);
    check("reduced quiz: answers at once", (await page.textContent("[data-count]")) === "2 ze 6");
  }
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? a.transitionProperty));
  check(`reduced ${path}: nothing keeps moving, console clean`, !running.length && !errors.length, [running, errors]);
  await context.close();
}
{
  const { context, page } = await open("/o-projektu");
  const pile = page.locator("main header button");
  const first = await pile.getAttribute("aria-label");
  await pile.focus(); await page.keyboard.press("Enter"); await wait(900);
  check("about: the keyboard deals the next print", (await pile.getAttribute("aria-label")) !== first);
  await context.close();
}
/* Smoothness, against an empty page: a laptop in low power mode caps both at 30 fps. */
const measure = (page, distance) => page.evaluate(async (d) => {
  const times = [], start = performance.now();
  let last = start;
  while (performance.now() < start + 6000) {
    await new Promise(requestAnimationFrame);
    const now = performance.now();
    times.push(now - last);
    last = now;
    scrollTo(0, (d * (now - start)) / 6000);
  }
  times.sort((x, y) => x - y);
  return { frames: times.length, median: +times[times.length >> 1].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1), worst: +times.at(-1).toFixed(1) };
}, distance);
const empty = await browser.newPage();
const base = await measure(empty, 0);
await empty.close();
console.log("frames, empty page", JSON.stringify(base));
for (const [path, height] of [["/pribehy", () => document.documentElement.scrollHeight], ["/40-let", () => document.querySelector("main > section").offsetHeight]]) {
  const { context, page } = await open(path);
  const frames = await measure(page, (await page.evaluate(height)) - 900);
  console.log("frames", path, JSON.stringify(frames));
  check(`${path}: scrolls as smoothly as an empty page (this machine)`, frames.p95 < Math.max(20, base.p95 * 1.15), { frames, base });
  await context.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
writeFileSync(`${out}/results.json`, JSON.stringify({ origin, checks: results.length, failed, results }, null, 2));
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
