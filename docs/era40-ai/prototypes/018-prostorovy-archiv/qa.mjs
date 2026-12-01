#!/usr/bin/env node
/* QA for prototype 018. Uses the installed Chrome with a clean profile.
 *   node qa.mjs [url] [out]   (start serve.py first) */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(fileURLToPath(new URL("../../../../web/package.json", import.meta.url)));
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const url = process.argv[2] ?? "http://127.0.0.1:3081/";
const out = process.argv[3] ?? "/private/tmp/era40-018-qa";
mkdirSync(out, { recursive: true });
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); if (!ok) console.log("FAIL", name, JSON.stringify(detail ?? null)); };
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(w, h, { touch = false, reduced = false, query = "", hash = "", dpr = 1 } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto(url + query + hash, { waitUntil: "networkidle" });
  await wait(1900);
  return { context, page, errors };
}
const status = (page) => page.evaluate(() => ({ ...window.__archive.status(), hash: location.hash, focus: document.activeElement.id || document.activeElement.className, detail: !document.getElementById("detail").hidden }));
const jump = async (page, n) => { await page.evaluate((v) => { window.__archive.jump(v); }, n); await wait(950); };
const idle = (page) => page.waitForFunction(() => !window.__archive.status().busy, null, { timeout: 8000 });
// A mobile page widens innerWidth together with its overflow: compare with the device.
const overflow = (page) => page.evaluate((w) => Math.max(innerWidth, document.documentElement.scrollWidth) - w, page.viewportSize().width);

/* Layout at every size: no overflow, words clear of the photo and controls. */
for (const [w, h, touch] of [[1920, 1080], [1440, 900], [1280, 640], [1100, 800], [768, 1024, true], [430, 932, true], [390, 844, true], [360, 740, true]]) {
  const { context, page, errors } = await open(w, h, { touch });
  const name = `${w}x${h}`;
  await page.screenshot({ path: `${out}/${name}-0.png` });
  const problems = [];
  for (let n = 0; n <= 8; n++) {
    await jump(page, n);
    const r = await page.evaluate((k) => {
      const box = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      const el = document.getElementById(k ? "story" : "opening");
      const parts = [...el.querySelectorAll("h1 .line > span, h2, p, button")].map((x) => { const range = document.createRange(); range.selectNodeContents(x); return x.matches("button") ? box(x) : box(range); });
      const a = window.__archive;
      const q = k ? a.world().quad(a.order()[k - 1]) : null;
      const photo = q && [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
      const controls = ["#shell", "#dock", ".pause"].map((s) => box(document.querySelector(s)));
      const hit = (x, y, pad = 0) => x[0] < y[2] - pad && x[2] > y[0] + pad && x[1] < y[3] - pad && x[3] > y[1] + pad;
      return {
        on: el.classList.contains("is-on"),
        photo: photo ? parts.some((p) => hit(p, photo, 2)) : false,
        controls: parts.some((p) => controls.some((c) => hit(p, c, 1))),
        out: parts.some((p) => p[0] < 0 || p[2] > innerWidth || p[3] > innerHeight || p[1] < 0),
        photoUnderMenu: photo ? hit(photo, controls[0], 1) : false,
        clipped: [...el.querySelectorAll('.line')].some((x) => x.scrollWidth > x.clientWidth + 1),
        dotOnText: (() => { const d = k ? a.world().point(a.state) : null; return d ? parts.some((p) => hit(p, [d[0] - 13, d[1] - 13, d[0] + 13, d[1] + 13])) : false; })(),
      };
    }, n);
    if (!r.on || r.photo || r.controls || r.out || r.photoUnderMenu || r.clipped || r.dotOnText) problems.push({ n, ...r });
    if (n === 1 || n === 8) await page.screenshot({ path: `${out}/${name}-${n}.png` });
  }
  check(`${name}: text clear and inside the screen`, !problems.length, problems);
  check(`${name}: no horizontal overflow`, (await overflow(page)) <= 0, await overflow(page));
  const small = await page.evaluate(() => [...document.querySelectorAll("button, select, .shell a")].filter((b) => b.offsetParent && b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(r.width), Math.round(r.height)]; }).filter(([, a, b]) => a < 24 || b < 24));
  check(`${name}: targets at least 24 px`, !small.length, small);
  check(`${name}: console clean`, !errors.length, errors);
  await context.close();
}

/* Photo in WebGL and photo in the DOM must be the same picture. */
for (const [w, h, touch, dpr, n] of [[1440, 900, false, 1, 2], [1440, 900, false, 1, 3], [390, 844, true, 2, 2], [390, 844, true, 2, 3]]) {
  const { context, page, errors } = await open(w, h, { touch, dpr });
  await jump(page, n);
  await page.evaluate(() => { document.getElementById("story-open").click(); });
  await wait(400);
  await idle(page);
  await wait(1500);
  const clip = await page.evaluate(() => { const r = document.getElementById("detail-photo").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await page.evaluate(() => { document.querySelector(".back").style.visibility = "hidden"; });
  const dom = await page.screenshot({ clip });
  await page.evaluate(() => { document.getElementById("detail").classList.add("is-clear"); document.getElementById("detail-photo").style.visibility = "hidden"; });
  await wait(250);
  const gl = await page.screenshot({ clip });
  const raw = async (b) => sharp(b).greyscale().blur(0.8).raw().toBuffer({ resolveWithObject: true });
  const A = await raw(dom), B = await raw(gl);
  const { width, height } = A.info;
  const score = (dx, dy) => {
    let sum = 0, count = 0;
    for (let y = 8; y < height - 8; y += 3) for (let x = 8; x < width - 8; x += 3) { sum += Math.abs(A.data[y * width + x] - B.data[(y + dy) * width + x + dx]); count++; }
    return sum / count;
  };
  let best = [0, 0, Infinity];
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const s = score(dx, dy); if (s < best[2]) best = [dx, dy, s]; }
  check(`swap ${w} story ${n}: same picture, no jump`, Math.max(Math.abs(best[0]), Math.abs(best[1])) / dpr <= 1 && best[2] < 4, { cssPx: Math.max(Math.abs(best[0]), Math.abs(best[1])) / dpr, difference: +best[2].toFixed(2) });
  check(`swap ${w} story ${n}: console clean`, !errors.length, errors);
  await context.close();
}

/* Behaviour on desktop. */
{
  const { context, page, errors } = await open(1440, 900);
  const pose = () => page.evaluate(() => { const a = window.__archive; return { v: +a.scroll.value.toFixed(3), q: a.world().quad(2)?.flat().map(Math.round) }; });
  await page.click("#pause");
  await page.mouse.move(720, 450);
  await jump(page, 2.6); await wait(900);
  const first = await pose();
  await jump(page, 6); await jump(page, 2.6); await wait(900);
  const again = await pose();
  check("scroll back restores the same pose", first.v === again.v && first.q && first.q.every((x, i) => Math.abs(x - again.q[i]) <= 2), { first, again });

  await jump(page, 1);
  await page.keyboard.press("ArrowRight"); await wait(1900);
  check("arrow key flies to the next story", (await status(page)).current === 1, await status(page));
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.move(1000, 700); await page.mouse.down(); await page.mouse.move(700, 700, { steps: 8 }); await page.mouse.up(); await wait(1200);
  const y1 = await page.evaluate(() => scrollY);
  check("mouse drag travels along the route", y1 > y0 + 400, { y0, y1 });
  check("drag does not open a story", !(await status(page)).detail, await status(page));

  await jump(page, 2);
  const centre = await page.evaluate(() => { const q = window.__archive.world().quad(1); return [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4]; });
  await page.mouse.click(...centre); await wait(300); await idle(page);
  let s = await status(page);
  check("clicking the photo opens its story", s.openIndex === 1 && s.hash === "#pribeh/lipsko" && s.focus === "detail-name", s);
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  check("focus stays in the story", await page.evaluate(() => document.getElementById("detail").contains(document.activeElement)), await status(page));
  await page.goBack(); await wait(300); await idle(page);
  s = await status(page);
  check("browser Back closes and returns focus", s.openIndex === -1 && !s.hash && s.focus === "story-open", s);
  await page.goForward(); await wait(300); await idle(page);
  check("browser Forward opens it again", (await status(page)).openIndex === 1, await status(page));
  await page.evaluate(() => { document.getElementById("detail-text").scrollTop = 900; });
  await page.click("#detail-next"); await wait(600);
  await page.waitForFunction(() => window.__archive.status().openIndex === 2 && !window.__archive.status().busy, null, { timeout: 9000 }).catch(() => {});
  s = await status(page);
  check("next story flies on and opens", s.openIndex === 2 && s.hash === "#pribeh/praha-in", s);
  await page.keyboard.press("Escape"); await wait(400); await idle(page);
  s = await status(page);
  check("Escape closes the next story at its own station", s.openIndex === -1 && s.current === 2 && !s.hash, s);

  // Interrupted: close asked for during the opening must not break state.
  await page.evaluate(() => { document.getElementById("story-open").click(); });
  await wait(350); await page.goBack(); await wait(3200); await idle(page);
  s = await status(page);
  check("Back during opening ends closed and usable", s.openIndex === -1 && !s.detail && !(await page.evaluate(() => document.getElementById("page").inert)), s);

  await page.selectOption("#filters", { label: "Učitelé a školy" }); await wait(2200);
  s = await page.evaluate(() => ({ n: window.__archive.order().length, stations: document.querySelectorAll("#stations button").length, current: window.__archive.status().current, shown: window.__archive.state.slots.filter((x) => x.show > 0.99).length, text: document.getElementById("status").textContent }));
  check("filter re-deals the photos", s.n === 1 && s.stations === 1 && s.shown === 1 && s.current === 0 && s.text.includes("1 příběh"), s);
  await page.screenshot({ path: `${out}/filter-skoly.png` });
  await page.selectOption("#filters", "all"); await wait(2200);
  check("filter resets", await page.evaluate(() => window.__archive.state.slots.every((x) => x.show > 0.99)), null);

  await page.getByRole("button", { name: "Seznam" }).click(); await wait(500);
  check("list shows every story", (await page.locator("#list li:visible").count()) === 8, null);
  await page.screenshot({ path: `${out}/list.png` });
  await page.locator("#list button").nth(3).click(); await wait(300); await idle(page); await wait(900);
  s = await status(page);
  check("list opens a story", s.openIndex === 3 && s.detail, s);
  await page.screenshot({ path: `${out}/list-detail.png` });
  await page.keyboard.press("Escape"); await wait(400); await idle(page);
  check("list returns focus to the same story", await page.evaluate(() => document.activeElement === document.querySelectorAll("#list button")[3]), await status(page));
  await page.getByRole("button", { name: "Cesta" }).click(); await wait(900);
  check("journey comes back from the list", (await status(page)).mode === "space", await status(page));
  check("desktop console clean", !errors.length, errors);

  await page.evaluate(() => { scrollTo(0, 0); });
  await wait(900);
  const frames = await page.evaluate(async () => {
    const times = [];
    let last = performance.now();
    const end = last + 5000, max = document.documentElement.scrollHeight - innerHeight, start = last;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      times.push(now - last);
      last = now;
      scrollTo(0, (max * (now - start)) / 5000);
    }
    times.sort((a, b) => a - b);
    return { frames: times.length, median: +times[times.length >> 1].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1), worst: +times[times.length - 1].toFixed(1) };
  });
  check("desktop scroll: 95 % of frames under 20 ms (this Mac)", frames.p95 < 20, frames);
  results.at(-1).detail = frames;
  await context.close();
}

/* Touch: sideways drag turns the photo, a tap opens it. */
{
  const { context, page, errors } = await open(390, 844, { touch: true });
  await jump(page, 2);
  const cdp = await context.newCDPSession(page);
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const before = await page.evaluate(() => scrollY);
  await send("touchStart", [{ x: 250, y: 300 }]);
  for (const x of [235, 210, 180, 150, 120]) { await send("touchMove", [{ x, y: 301 }]); await wait(40); }
  await wait(200);
  const turned = await page.evaluate(() => window.__archive.state.slots[1].twist);
  await page.screenshot({ path: `${out}/touch-turn.png` });
  await send("touchEnd", []);
  await wait(1500);
  const rest = await page.evaluate(() => window.__archive.state.slots[1].twist);
  check("sideways touch turns the photo and lets go", Math.abs(turned) > 0.2 && Math.abs(rest) < 0.01, { turned, rest });
  check("sideways touch does not scroll or open", Math.abs((await page.evaluate(() => scrollY)) - before) < 4 && !(await status(page)).detail, await status(page));
  await page.touchscreen.tap(190, 300); await wait(300); await idle(page);
  check("tap opens the story", (await status(page)).openIndex === 1, await status(page));
  check("phone detail has no overflow", (await overflow(page)) <= 0 && (await page.evaluate(() => { const d = document.getElementById("detail"); return d.scrollWidth <= d.clientWidth; })), null);
  await page.evaluate(() => { document.getElementById("detail").scrollTop = 600; });
  await wait(300);
  await page.screenshot({ path: `${out}/phone-detail-scrolled.png` });
  await page.click("#detail-close"); await wait(400); await idle(page);
  check("phone closes from a scrolled story", (await status(page)).openIndex === -1, await status(page));
  check("phone console clean", !errors.length, errors);
  await context.close();
}

/* Reduced motion, no WebGL, direct link, live preference change. */
for (const [name, options] of [["reduced", { reduced: true }], ["no-webgl", { query: "?nogl" }]]) {
  const { context, page, errors } = await open(390, 844, { touch: true, ...options });
  const s = await status(page);
  check(`${name}: shows the list, no journey button`, s.mode === "list" && (await page.locator("#list li:visible").count()) === 8 && !(await page.getByRole("button", { name: "Cesta" }).isVisible()), s);
  await page.locator("#list button").nth(1).click(); await wait(300); await idle(page); await wait(1300);
  check(`${name}: story opens and is readable`, await page.evaluate(() => getComputedStyle(document.getElementById("detail-quote")).opacity === "1" && getComputedStyle(document.getElementById("detail-photo")).visibility === "visible"), await status(page));
  await page.screenshot({ path: `${out}/${name}-detail.png` });
  await page.keyboard.press("Escape"); await wait(300); await idle(page);
  check(`${name}: closes`, !(await status(page)).detail, await status(page));
  check(`${name}: console clean`, !errors.length, errors);
  await context.close();
}
{
  const { context, page, errors } = await open(1440, 900, { hash: "#pribeh/kariera" });
  await idle(page); await wait(600);
  let s = await status(page);
  check("direct link opens the story", s.openIndex === 6 && s.hash === "#pribeh/kariera", s);
  await page.keyboard.press("Escape"); await wait(400); await idle(page);
  s = await status(page);
  check("direct link closes to its station", s.openIndex === -1 && s.current === 6 && !s.hash, s);
  await page.emulateMedia({ reducedMotion: "reduce" }); await wait(500);
  check("turning motion off live switches to the list", (await status(page)).mode === "list", await status(page));
  await page.emulateMedia({ reducedMotion: "no-preference" }); await wait(700);
  check("turning motion on live brings the journey back", (await status(page)).mode === "space", await status(page));
  await page.evaluate(() => { document.getElementById("world").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); });
  await wait(500);
  check("lost WebGL falls back to the list", (await status(page)).mode === "list", await status(page));
  check("direct link console clean", !errors.length, errors);
  await context.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
writeFileSync(`${out}/results.json`, JSON.stringify({ url, checks: results.length, failed, results }, null, 2));
console.log(`${results.length - failed}/${results.length} passed`, JSON.stringify(results.find((r) => r.name.startsWith("desktop scroll"))?.detail), JSON.stringify(results.filter((r) => r.name.startsWith("swap") && r.name.includes("picture")).map((r) => r.detail)));
process.exit(failed ? 1 : 0);
