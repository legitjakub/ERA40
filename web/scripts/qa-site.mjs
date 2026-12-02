#!/usr/bin/env node
/* Browser QA of the whole site (spec 020), with the installed Chrome.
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
    const found = await page.evaluate(async () => (await window.axe.run(document.querySelector("main"), { runOnly: ["color-contrast"] })).violations.flatMap((v) => v.nodes.filter((n) => {
      // Copy on its way out in a chapter handover is meant to fade.
      const copy = document.querySelector(n.target[0])?.closest("[data-handoff-copy]");
      // axe ignores clip paths, so it sees the hidden film behind steps 2–4;
      // "words never touch the film" below measures those instead.
      if (document.querySelector(n.target[0])?.closest("[data-chain] li:not(:first-child)")) return false;
      return !copy || getComputedStyle(copy).opacity === "1";
    }).map((n) => [n.target.join(" "), n.any[0]?.data?.contrastRatio, n.any[0]?.data?.fgColor, n.any[0]?.data?.bgColor])));
    for (const f of found) bad.set(f[0], [...f, i]);
  }
  check(`/ ${w}: contrast holds in every chapter`, !bad.size, [...bad.values()]);
  await context.close();
}

/* ---- Homepage (spec 022) ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/", w, h, { touch });
  const to = async (sel, f) => { await page.evaluate(([q, k]) => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + k * Math.max(0, r.height - innerHeight), behavior: "instant" }); }, [sel, f]); await wait(1500); };
  const problems = [];
  for (let i = 0; i < 4; i++) {
    await to("[data-chain]", i / 3);
    const state = await page.evaluate((k) => {
      const items = [...document.querySelectorAll("[data-chain] li")], item = items[k];
      const boxes = [...item.children].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
      const path = getComputedStyle(document.querySelector("[data-chain-film]")).clipPath;
      const n = path.match(/-?[\d.]+/g).map(Number), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
      const view = document.querySelector("[data-chain-film] video").getBoundingClientRect();
      // Five numbers per rectangle: M left top, H right, V bottom, H left.
      const window = { l: Math.min(...n.filter((_, j) => j % 5 === 0)), r: Math.max(...n.filter((_, j) => j % 5 === 2)) };
      const whole = path.includes("H") && n.length === 40;
      return { seen: items.map((e) => +(+getComputedStyle(e).opacity).toFixed(2)), off: boxes.some((b) => b.left < 0 || b.right > innerWidth || b.top < head || b.bottom > innerHeight), cover: !whole || (view.left <= window.l + 1 && view.right >= window.r - 1), path: path.slice(0, 60), whole, window };
    }, i);
    if (state.off || !state.whole || !state.cover || state.seen[i] < 0.99 || state.seen.some((v, k) => k !== i && v > 0.01)) problems.push({ i, ...state });
    if (i === 1 || i === 3) await page.screenshot({ path: `${out}/retez-${w}-${i}.png` });
  }
  check(`chain ${w}x${h}: one step at a time, all of it on screen`, !problems.length, problems);
  const touching = [];
  for (let k = 0; k <= 60; k++) {
    await page.evaluate((f) => { const r = document.querySelector("[data-chain]").getBoundingClientRect(); scrollTo({ top: r.top + scrollY + f * (r.height - innerHeight), behavior: "instant" }); }, k / 60);
    await wait(90);
    const hit = await page.evaluate(() => {
      const n = getComputedStyle(document.querySelector("[data-chain-film]")).clipPath.match(/-?[\d.]+/g).map(Number);
      return [...document.querySelectorAll("[data-chain] li")].slice(1).flatMap((li, i) => +getComputedStyle(li).opacity < 0.05 ? [] : [...li.children].filter((e) => {
        const g = document.createRange(); g.selectNodeContents(e);
        // Inside the line box, capitals and accents take about the middle three quarters.
        return [...g.getClientRects()].some((r) => {
          const pad = r.height * 0.12;
          for (let j = 0; j < n.length; j += 5) if (r.left < n[j + 2] && r.right > n[j] && r.top + pad < n[j + 3] && r.bottom - pad > n[j + 1]) return true;
          return false;
        });
      }).map((e) => [i + 2, e.tagName]));
    });
    if (hit.length) touching.push([k, hit]);
  }
  check(`chain ${w}x${h}: words never touch the film on the way`, !touching.length, touching);
  // Spec 023: the counter runs 1987 → 2027, one milestone's words at a time, and
  // the passing photos never cover a word.
  const flight = [];
  for (const f of [0, 0.5, 1]) {
    await to("#historie", f);
    flight.push(await page.evaluate(() => {
      const year = [...document.querySelectorAll("#historie [data-digit]")].map((d) => Math.round(-new DOMMatrix(getComputedStyle(d).transform).m42 / d.getBoundingClientRect().height * 11) % 10).join("");
      const here = [...document.querySelectorAll("#historie [data-moment]")].filter((e) => getComputedStyle(e).opacity > 0.5);
      const words = [...document.querySelectorAll("#historie h2, #historie [data-moment][data-here] :is(h3, p), #historie p[aria-hidden]")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
      const phone = innerWidth < 1024 || innerWidth < innerHeight;
      const covered = phone ? 0 : [...document.querySelectorAll("#historie [data-print]")].map((e) => e.getBoundingClientRect()).filter((p) => words.some((b) => b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top)).length;
      return { year, here: here.length, covered };
    }));
  }
  check(`home years ${w}x${h}: 1987 to 2027, one milestone at a time, no word under a photo`, flight[0].year === "1987" && flight[2].year === "2027" && +flight[1].year > 1990 && +flight[1].year < 2024 && flight.every((f) => f.here === 1 && !f.covered), flight);
  // Every chapter opens the same way.
  const heads = await page.evaluate(() => ["pribehy-intro", "historie", "pribehy", "mapa", "tehdy-ted", "cisla", "budoucnost"].map((id) => { const c = document.getElementById(id), k = c?.querySelector(".chapter-kicker"), t = c?.querySelector(".chapter-title"); return [id, k?.textContent.slice(0, 2), t ? getComputedStyle(t).fontWeight + "/" + getComputedStyle(t).fontVariationSettings : null]; }));
  check(`home heads ${w}x${h}: one kicker and one title style in every chapter`, heads.every(([, n, t], i) => n === String(i + 2).padStart(2, "0") && t === heads[0][2]), heads);
  await to("#pribehy", 0);
  const title = await page.evaluate(() => { const e = document.querySelector("#pribehy h2"), g = document.createRange(); g.selectNodeContents(e); return innerWidth - g.getBoundingClientRect().right; });
  check(`home windows ${w}x${h}: the title fits`, title >= 12, title);
  await to("[class*=doors]", 0);
  const doors = await page.evaluate(() => [...document.querySelectorAll("[class*=doors] > a")].map((a) => { const r = a.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(a.lastElementChild); const t = g.getBoundingClientRect(); return t.left >= r.left && t.right <= r.right && t.bottom <= r.bottom; }));
  check(`home doors ${w}x${h}: both calls fit, no overflow, console clean`, doors.length === 2 && doors.every(Boolean) && (await overflow(page)) <= 0 && !errors.length, { doors, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/");
  await page.evaluate(() => document.querySelector("[data-chain]").scrollIntoView()); await wait(1200);
  await page.focus("[data-chain] a"); await wait(2600);
  check("home chain: a focused link is brought into view", await page.evaluate(() => { const a = document.querySelector("[data-chain] a"), r = a.getBoundingClientRect(); return document.activeElement === a && getComputedStyle(a.parentElement).opacity === "1" && r.top > 80 && r.bottom < innerHeight; }));
  check("home: eight chapters keep their anchors and order", (await page.evaluate(() => ["hero", "pribehy-intro", "historie", "pribehy", "mapa", "tehdy-ted", "cisla", "budoucnost"].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? NaN).every((y, i, all) => Number.isFinite(y) && (!i || y > all[i - 1])))));
  await page.evaluate(() => document.getElementById("mapa").scrollIntoView()); await wait(1500);
  await page.locator("#mapa [data-city]").nth(4).click(); await wait(800);
  check("home map: a city changes the story and its link", (await page.locator("#mapa a[href^='/pribehy/']").getAttribute("href")) === "/pribehy/ucitelka" && page.url().split("#")[0].endsWith(":3051/"));
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  await page.locator("#pribehy ol a").nth(3).hover(); await wait(1300); await page.locator("#pribehy ol a").nth(3).click();
  await page.waitForURL("**/pribehy/porto-sos", { timeout: 8000 }); await wait(1500);
  check("home windows: a click walks into the story", (await page.locator("main:visible h1").textContent()).includes("Jakub") && !errors.length, errors);
  await page.goBack(); await page.waitForURL((url) => url.pathname === "/"); await wait(2000);
  check("home: Back returns with the windows closed", (await page.locator("#pribehy li[data-open], #pribehy[data-entering]").count()) === 0 && !errors.length, errors);
  // The Trasa in the margin: seven stations, the click takes you to the chapter.
  await page.evaluate(() => scrollTo({ top: document.getElementById("pribehy-intro").offsetTop + 200, behavior: "instant" })); await wait(900);
  await page.locator("nav[aria-label='Kapitoly úvodu'] a[href='#mapa']").click(); await wait(2200);
  check("home Trasa: seven stations, a click goes to its chapter", (await page.locator("nav[aria-label='Kapitoly úvodu'] a").count()) === 7 && Math.abs(await page.evaluate(() => document.getElementById("mapa").getBoundingClientRect().top)) < 90 && (await page.locator("nav[aria-label='Kapitoly úvodu'] a[aria-current]").getAttribute("href")) === "#mapa");
  await context.close();
}
{
  const { context, page, errors } = await open("/", 390, 844, { touch: true });
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  const strip = page.locator("#pribehy ol");
  await strip.evaluate((e) => e.scrollTo({ left: e.children[2].offsetLeft - 20, behavior: "instant" })); await wait(1300);
  check("home phone stories: a strip of cards, the one in view plays", (await page.evaluate(() => [...document.querySelectorAll("#pribehy ol video")].map((v) => +!v.paused).join(""))) === "00100000" && (await overflow(page)) <= 0);
  await page.locator("#pribehy ol a").nth(2).tap(); await page.waitForURL("**/pribehy/praha-in", { timeout: 8000 }).catch(() => {});
  check("home phone stories: one tap goes in", page.url().endsWith("/pribehy/praha-in") && !errors.length, [page.url(), errors]);
  await context.close();
}
{
  const { context, page } = await open("/", 390, 844, { touch: true, reduced: true });
  check("home reduced: all four steps can be read, no film plays", await page.evaluate(() => [...document.querySelectorAll("[data-chain] li")].every((e) => getComputedStyle(e).opacity === "1" && e.getBoundingClientRect().height > 60) && [...document.querySelectorAll("main video")].every((v) => v.paused)));
  await context.close();
}

/* ---- Story windows ---- */
const windows = "main ol a";
for (const [w, h, touch] of SIZES) {
  const { context, page } = await open("/pribehy", w, h, { touch });
  let bad = await collide(page, ["header[data-film]", "#windows-title", "#windows-title ~ p", "#windows-title ~ button", "main section > button"]);
  check(`windows ${w}x${h}: opening is clear`, !bad.length, bad);
  await page.screenshot({ path: `${out}/okna-${w}-0.png` });
  const problems = [];
  const feed = await page.evaluate(() => innerWidth < 1024 || innerWidth < innerHeight);
  for (const i of [0, 3, 7]) {
    // Phones scroll a feed of whole screens; wider screens open a window.
    if (feed) await page.locator("main ol > li").nth(i).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: "instant" }));
    else await page.locator(windows).nth(i).hover();
    await wait(1500);
    bad = await collide(page, ["header[data-film]", "li[data-open] strong", "li[data-open] [class*=route]", "li[data-open] [class*=quote]", "li[data-open] [class*=enter]"]);
    const fit = await page.evaluate(() => {
      const open = document.querySelector("li[data-open]"), r = open.getBoundingClientRect();
      const inside = [...open.querySelectorAll("strong, [class*=quote], [class*=enter], [class*=route]")].every((e) => { const g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(); return x.left >= r.left && x.right <= r.right + 1 && x.top >= r.top && x.bottom <= r.bottom + 1; });
      const view = open.querySelector("[class*=view]").getBoundingClientRect();
      return { index: [...open.parentElement.children].indexOf(open), inside, covered: view.left <= r.left + 1 && view.right >= r.right - 1 && view.top <= r.top + 1 && view.bottom >= r.bottom - 1 };
    });
    const alone = await page.evaluate(() => [...document.querySelectorAll("main ol video")].filter((v) => !v.paused).length);
    if (bad.length || fit.index !== i || !fit.inside || !fit.covered || (feed && alone !== 1)) problems.push({ i, bad, fit, alone });
    if (i === 3) { await page.screenshot({ path: `${out}/okna-${w}-otevrene.png` }); if (deep(w)) await a11y(page, `windows open ${w}`); }
  }
  check(`windows ${w}x${h}: an open window holds its words and film`, !problems.length, problems);
  const gaps = await page.evaluate(() => [...document.querySelectorAll("main ol > li")].filter((li) => { const r = li.getBoundingClientRect(), v = li.querySelector("[class*=view]").getBoundingClientRect(); return v.left > r.left + 1 || v.right < r.right - 1 || v.top > r.top + 1 || v.bottom < r.bottom - 1; }).length);
  check(`windows ${w}x${h}: every film covers its window`, !gaps, gaps);
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy");
  const moving = () => page.evaluate(() => [...document.querySelectorAll("main ol video")].filter((v) => !v.paused && v.readyState > 2).length);
  check("windows: eight films play", (await moving()) === 8, await moving());
  await page.locator(windows).nth(2).hover(); await wait(500);
  check("windows: an open window plays alone", (await page.evaluate(() => [...document.querySelectorAll("main ol video")].map((v) => +!v.paused).join(""))) === "00100000");
  await page.mouse.move(700, 899); await page.locator("header[data-film]").hover(); await wait(1600);
  check("windows: after closing, all eight play again", (await moving()) === 8, await moving());
  await page.getByRole("button", { name: "Zastavit záběry" }).click(); await wait(400);
  check("windows: the films can be stopped", (await moving()) === 0);
  await page.getByRole("button", { name: "Pustit záběry" }).click(); await wait(500);
  check("windows: and started again", (await moving()) === 8, await moving());
  await page.locator(windows).first().focus(); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await wait(1200);
  check("windows: arrow keys open the next window", await page.evaluate(() => document.querySelectorAll("main ol > li")[2].hasAttribute("data-open") && document.activeElement.getAttribute("href") === "/pribehy/praha-in"));
  await page.keyboard.press("Enter"); await page.waitForURL("**/pribehy/praha-in"); await wait(1200);
  check("windows: Enter goes into the story", (await page.textContent("main h1")).includes("Inês"));
  await page.goBack(); await page.waitForURL(/pribehy$/); await wait(1500);
  check("windows: Back finds the wall closed and playing", await page.evaluate(() => !document.querySelector("li[data-open], [data-entering]")) && (await moving()) === 8, await moving());
  check("windows: console clean", !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/pribehy", 390, 844, { touch: true });
  await page.locator("main ol > li").nth(4).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: "instant" })); await wait(1300);
  check("feed: the story on screen plays alone, the count says where", (await page.evaluate(() => [...document.querySelectorAll("main ol video")].map((v) => +!v.paused).join(""))) === "00001000" && (await page.locator("main ol > li").nth(4).locator("[class*=count]").textContent()).startsWith("05 / 08"));
  await page.locator(windows).nth(4).tap(); await page.waitForURL("**/pribehy/ucitelka", { timeout: 6000 }).catch(() => {});
  check("feed: one tap goes in", page.url().endsWith("/pribehy/ucitelka"), page.url());
  await context.close();
}
// The film runs on through the door: no empty frame, no jump back in time.
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page } = await open("/pribehy", w, h, { touch });
  if (touch) await page.locator("main ol > li").nth(5).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: "instant" }));
  else await page.locator(windows).nth(5).hover();
  await wait(2500);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", (frame) => { frames.push(frame); cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 480, maxHeight: 480, everyNthFrame: 1 });
  const before = await page.evaluate(() => document.querySelectorAll("main ol video")[5].currentTime);
  if (touch) await page.locator(windows).nth(5).tap(); else await page.locator(windows).nth(5).click();
  await page.waitForURL("**/pribehy/vymena"); await wait(1800);
  await cdp.send("Page.stopScreencast");
  const after = await page.evaluate(() => { const v = document.querySelector("[data-story-film] video"); return { time: v.currentTime, paused: v.paused, length: v.duration, frame: document.querySelectorAll("[data-story-film] canvas").length }; });
  const detail = [];
  for (const frame of frames) {
    const image = sharp(Buffer.from(frame.data, "base64")), { width, height } = await image.metadata();
    detail.push((await image.extract({ left: Math.round(width * 0.55), top: Math.round(height * 0.25), width: Math.round(width * 0.3), height: Math.round(height * 0.3) }).greyscale().stats()).channels[0].stdev);
  }
  const passed = (after.time - before + after.length) % after.length;
  check(`film ${w}: never blinks on the way in`, frames.length > 20 && Math.min(...detail) > 12, { frames: frames.length, lowest: Math.min(...detail) });
  check(`film ${w}: keeps its place and plays on`, !after.paused && !after.frame && passed > 1.5 && passed < 5.5, { before, ...after, passed });
  await context.close();
}
for (const id of ["valencie", "pratelstvi"]) for (const [w, h, touch] of [[1440, 900], [1280, 640], [390, 844, true], [320, 568, true]]) {
  const { context, page, errors } = await open(`/pribehy/${id}`, w, h, { touch });
  const bad = await collide(page, ["header[data-film]", "[data-story-hero] p", "[data-story-hero] h1", "[data-story-stage] > button"]);
  check(`story ${id} ${w}: opening is clear`, !bad.length && !errors.length, [bad, errors]);
  if (id === "valencie") await page.screenshot({ path: `${out}/pribeh-${w}.png` });
  await context.close();
}

/* Inside a story: the window beside the text, the map, the next window (spec 021). */
for (const id of ["valencie", "pratelstvi", "ucitelka"]) for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open(`/pribehy/${id}`, w, h, { touch });
  const to = async (y) => { await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await wait(900); };
  const problems = [];
  for (const k of [0.9, 1.2, 1.5]) {
    await to(h * k);
    const hit = await page.evaluate(() => {
      const film = document.querySelector("[data-story-film]");
      // Resolve the CSS lengths with a probe: computed clip paths keep calc().
      const stage = film.parentElement, probe = stage.appendChild(document.createElement("i"));
      probe.style.cssText = "position:absolute;inset:var(--top) var(--right) var(--bottom) var(--left)";
      const { left, right, top, bottom } = probe.getBoundingClientRect();
      probe.remove();
      const win = { l: left, r: right, t: top, b: bottom };
      // On wide screens the text stays beside the window; on phones it passes under it.
      const text = document.querySelector("blockquote").getBoundingClientRect();
      const media = film.querySelector("video").getBoundingClientRect();
      return { beside: innerWidth < 1024 || innerWidth < innerHeight || text.left > win.r + 16, covered: media.left <= win.l + 1 && media.right >= win.r - 1 && media.top <= win.t + 1 && media.bottom >= win.b - 1, win };
    });
    if (!hit.beside || !hit.covered) problems.push([k, hit]);
  }
  check(`inside ${id} ${w}x${h}: the film fills its window, the text stays clear`, !problems.length, problems);
  await to(await page.evaluate(() => document.querySelector("[class*=journey]").getBoundingClientRect().top + scrollY));
  const names = await page.evaluate(() => [...document.querySelectorAll("[class*=journey] text")].map((e) => e.getBoundingClientRect()).filter((r) => r.left < 0 || r.right > innerWidth).length);
  check(`inside ${id} ${w}x${h}: both places fit on the map`, !names, names);
  if (id === "valencie" && deep(w)) await a11y(page, `inside ${w}`);
  await to(await page.evaluate(() => document.querySelector("[data-next-story]").getBoundingClientRect().bottom + scrollY - innerHeight));
  const open2 = await page.evaluate(() => getComputedStyle(document.querySelector("[data-next-story]")).getPropertyValue("--p"));
  check(`inside ${id} ${w}x${h}: the next window opens fully, no overflow, console clean`, +open2 > 0.99 && (await overflow(page)) <= 0 && !errors.length, { open2, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy/valencie");
  await page.evaluate(() => scrollTo({ top: document.querySelector("[data-next-story]").getBoundingClientRect().top + scrollY, behavior: "instant" })); await wait(1500);
  await page.locator("[data-next-story] a").click(); await page.waitForURL("**/pribehy/lipsko", { timeout: 8000 }); await wait(1800);
  const state = await page.evaluate(() => { const m = [...document.querySelectorAll("main")].find((e) => e.checkVisibility()); return { y: scrollY, h1: m.querySelector("h1").textContent, plays: !m.querySelector("[data-story-film] video").paused, p: getComputedStyle(m.querySelector("[data-story-stage]")).getPropertyValue("--p") }; });
  check("inside: the next window leads to the top of the next story, full screen", state.y < 4 && state.h1.includes("Ondřej") && state.plays && +state.p < 0.01 && !errors.length, { ...state, errors });
  await page.goBack(); await page.waitForURL("**/pribehy/valencie"); await wait(1500);
  check("inside: Back works", !errors.length && (await page.locator("main:visible h1").textContent()).includes("Tereza"), errors);
  await context.close();
}
{
  const { context, page } = await open("/pribehy/valencie", 1440, 900, { reduced: true });
  const y = await page.evaluate(() => { scrollTo(0, 900); return document.querySelector("[data-story-film]").getBoundingClientRect().bottom; });
  check("inside reduced: the film scrolls away and never covers the text", y <= 1, y);
  await context.close();
}

/* ---- The wheel ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page } = await open("/40-let", w, h, { touch });
  const problems = [];
  for (const year of [0, 6, 11, 17, 20, 27, 34, 40]) {
    await page.evaluate((y) => { __wheel.go(y); }, year);
    await wait(700);
    const bad = await collide(page, ["header[data-film]", "#years-title", "p[class*=year]", "[class*=moment] h2", "[class*=moment] p", "[class*=buttons] button"]);
    const state = await page.evaluate(() => {
      const disc = document.querySelector("[role=slider]").getBoundingClientRect();
      const cx = disc.left + disc.width / 2, cy = disc.top + disc.height / 2, r = disc.width / 2;
      const words = [...document.querySelectorAll("[class*=moment] p, [class*=moment] h2, p[class*=year], [class*=buttons] button")];
      const low = words.filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const b = e.matches("button, [class*=year]") ? e.getBoundingClientRect() : g.getBoundingClientRect(); const x = Math.max(b.left, Math.min(cx, b.right)); return Math.hypot(x - cx, b.bottom - cy) < r + 8; }).map((e) => e.className || e.tagName);
      return { low, now: document.querySelector("[role=slider]").getAttribute("aria-valuenow"), shown: document.querySelector("p[class*=year]").textContent };
    });
    if (bad.length || state.low.length || +state.now !== 1987 + year || +state.shown !== 1987 + year) problems.push({ year, bad, state });
    if (year === 6 || year === 11) await page.screenshot({ path: `${out}/kolo-${w}-${year}.png` });
    if (year === 11 && deep(w)) await a11y(page, `wheel ${w}`);
  }
  check(`wheel ${w}x${h}: words stay clear of the wheel`, !problems.length, problems);
  await page.evaluate(() => document.getElementById("kolem-nas").scrollIntoView()); await wait(2500);
  const wide = await page.evaluate(() => [...document.querySelectorAll("#kolem-nas li span")].map((e) => e.getBoundingClientRect().right - innerWidth).filter((x) => x > 0));
  check(`years ${w}x${h}: every value fits`, !wide.length, wide);
  await context.close();
}
{
  const { context, page, errors } = await open("/40-let");
  const now = () => page.evaluate(() => +document.querySelector("[role=slider]").getAttribute("aria-valuenow"));
  const pictures = () => page.evaluate(() => [...document.querySelectorAll("[data-wedge]")].map((e, i) => (e.style.visibility === "visible" ? i : "")).join(""));
  check("wheel: starts in 1987", (await now()) === 1987, await now());
  await page.mouse.move(900, 700); await page.mouse.down(); await page.mouse.move(620, 690, { steps: 14 }); await wait(150); await page.mouse.up(); await wait(1300);
  const dragged = await now();
  check("wheel: the hand turns it forward and it stops on a year", dragged > 1989 && dragged < 1996 && (await page.evaluate(() => Math.abs(__wheel.value() - Math.round(__wheel.value())) < 0.001)), dragged);
  check("wheel: between milestones two pictures share the wheel", (await pictures()) === "01", await pictures());
  await page.focus("[role=slider]"); await page.keyboard.press("Home"); await wait(2800); await page.keyboard.press("ArrowRight"); await wait(500);
  check("wheel: Home and arrows", (await now()) === 1988, await now());
  await page.keyboard.press("PageUp"); await wait(2200);
  check("wheel: PageUp goes to the next milestone and says it", (await now()) === 1998 && (await page.getAttribute("[role=slider]", "aria-valuetext")).includes("Česko se připojuje"));
  await page.getByRole("button", { name: "Další milník" }).click(); await wait(1800);
  check("wheel: the button does the same", (await now()) === 2004, await now());
  await page.keyboard.press("Escape"); await page.focus("[role=slider]"); await page.keyboard.press("End"); await wait(3000);
  check("wheel: ends in 2027", (await now()) === 2027 && (await page.getByRole("button", { name: "Další milník" }).isDisabled()));
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(700, 700); await page.mouse.wheel(0, 500); await wait(600);
  check("wheel: the page keeps its own scroll", (await page.evaluate(() => scrollY)) > y + 300 && (await now()) === 2027);
  check("wheel: console clean", !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/40-let", 390, 844, { touch: true });
  const cdp = await context.newCDPSession(page);
  const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x: 320, y: 720 }]);
  for (const x of [300, 270, 230, 190, 150, 110]) { await send("touchMove", [{ x, y: 720 }]); await wait(30); }
  await send("touchEnd", []); await wait(1800);
  const year = await page.evaluate(() => +document.querySelector("[role=slider]").getAttribute("aria-valuenow"));
  check("wheel: a finger turns it", year > 1988, year);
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
  const files = [];
  const { context, page, errors } = await open("/", 1440, 900, { init: () => { const Real = window.AudioContext; window.__audio = []; window.AudioContext = class extends Real { constructor() { super(); window.__audio.push(this); } }; } });
  page.on("response", (r) => r.url().includes("/media/sound/") && files.push([r.status(), r.url().split("/").pop()]));
  const heard = async (name) => { await page.waitForFunction((n) => window.__sound().playing === n, name, { timeout: 5000 }).catch(() => {}); return (await page.evaluate(() => window.__sound().playing)) === name; };
  await page.mouse.click(700, 500); await wait(400);
  check("sound: silent, and nothing downloaded, until asked", (await page.evaluate(() => window.__audio.length)) === 0 && !files.length, files);
  const button = page.getByRole("button", { name: "Zvuk", exact: true });
  check("sound: none on the homepage, so no switch either", (await button.count()) === 0 && (await page.evaluate(() => window.__sound().wanted)) === null);
  await page.click('header a[href="/pribehy"]'); await page.waitForURL("**/pribehy"); await wait(1500);
  await button.click();
  check("sound: the closed wall is quiet", await heard(null), await page.evaluate(() => window.__sound()));
  for (const [i, id] of [[3, "porto-sos"], [4, "ucitelka"]]) {
    await page.locator(windows).nth(i).hover();
    check(`sound: the open window plays ${id}`, await heard(id), await page.evaluate(() => window.__sound()));
  }
  await wait(900); await page.locator(windows).nth(4).click(); await page.waitForURL("**/pribehy/ucitelka"); await wait(800);
  check("sound: the place stays through the door", await heard("ucitelka"), await page.evaluate(() => window.__sound()));
  await page.click('header a[href="/40-let"]'); await page.waitForURL("**/40-let"); await wait(2500);
  check("sound: the projector plays at the wheel", await heard("roky"), await page.evaluate(() => window.__sound()));
  await page.focus("[role=slider]"); await page.keyboard.press("ArrowRight"); await wait(600); await page.keyboard.press("End"); await wait(3200);
  check("sound: slides click and 2027 gets its applause", ["dia.m4a", "dia-dlouhe.m4a", "potlesk.m4a"].every((name) => files.some(([status, file]) => status < 400 && file === name)), files);
  check("sound: one audio context for the whole visit", (await page.evaluate(() => window.__audio.length)) === 1);
  await page.click('header a[href="/zapojte-se"]'); await page.waitForURL("**/zapojte-se"); await wait(1800);
  check("sound: goes quiet where it does not belong", (await heard(null)) && (await button.count()) === 0, await page.evaluate(() => window.__sound()));
  await page.click('header a[href="/40-let"]'); await page.waitForURL("**/40-let"); await wait(1500);
  await button.click(); await wait(500);
  check("sound: turns off and remembers it", (await button.getAttribute("aria-pressed")) === "false" && (await page.evaluate(() => window.__sound().playing === null && localStorage.getItem("era40-sound") === "0")));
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
  check("page changes: console clean", !errors.length, errors);
  await context.close();
}
for (const path of ["/pribehy", "/pribehy/valencie", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"]) {
  const { context, page, errors } = await open(path, 390, 844, { touch: true, reduced: true });
  check(`reduced ${path}: no film plays`, (await page.evaluate(() => [...document.querySelectorAll("main video")].filter((v) => !v.paused).length)) === 0);
  if (path === "/40-let") {
    await page.getByRole("button", { name: "Další milník" }).click(); await wait(200);
    check("reduced wheel: answers at once", (await page.getAttribute("[role=slider]", "aria-valuenow")) === "1998");
  }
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
    if (d) scrollTo(0, (d * (now - start)) / 6000);
  }
  times.sort((x, y) => x - y);
  return { frames: times.length, median: +times[times.length >> 1].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1), worst: +times.at(-1).toFixed(1) };
}, distance);
const empty = await browser.newPage();
const base = await measure(empty, 0);
await empty.close();
console.log("frames, empty page", JSON.stringify(base));
for (const [name, path, work] of [
  ["opening windows over eight films", "/pribehy", async (page) => { for (const i of [1, 6, 3, 7, 0, 5]) { await page.locator(windows).nth(i).hover(); await wait(950); } }],
  ["turning the wheel", "/40-let", async (page) => { await page.focus("[role=slider]"); await page.keyboard.press("End"); await wait(2900); await page.keyboard.press("Home"); await wait(2900); }],
]) {
  const { context, page } = await open(path);
  const [frames] = await Promise.all([measure(page, 0), work(page)]);
  console.log("frames", path, JSON.stringify(frames));
  check(`${name} is as smooth as an empty page (this machine)`, frames.p95 < Math.max(21, base.p95 * 1.2), { frames, base });
  await context.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
writeFileSync(`${out}/results.json`, JSON.stringify({ origin, checks: results.length, failed, results }, null, 2));
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
