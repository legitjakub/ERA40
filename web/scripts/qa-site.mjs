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
const browser = await chromium.launch({ channel: "chrome", args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let posts = 0;

async function open(path, w = 1440, h = 900, { touch = false, reduced = false, bar = 0, init } = {}) {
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
  // Safari with its bar shown: the page is measured for a screen that is `bar` px higher. Chrome has no such state.
  if (bar) await page.route("**/*.css*", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: (await answer.text()).replaceAll("100lvh", `(100svh + ${bar}px)`) }); });
  await page.goto(origin + path, { waitUntil: "load", timeout: 60000 }); // a cold server first makes the pictures
  await wait(2800);
  return { context, page, errors };
}
// A mobile page widens innerWidth together with its overflow: compare with the device.
const overflow = (page) => page.evaluate((w) => Math.max(innerWidth, document.documentElement.scrollWidth) - w, page.viewportSize().width);
async function a11y(page, name) {
  await page.evaluate(axe);
  // axe does not see clip-path: a road that waits under the screen would count as the ground of the header.
  const found = await page.evaluate(async () => {
    const style = document.head.appendChild(document.createElement("style"));
    style.textContent = "[data-sky] > i { visibility: hidden !important }";
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    style.remove();
    return result.violations.filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => [v.id, v.nodes.slice(0, 4).map((n) => [n.target.join(" "), (n.any[0]?.message ?? "").slice(0, 130)])]);
  });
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
/* Pinned scenes (spec 029): in every step the words that can be seen are under
 * the header, on the screen and off each other, whatever their names. */
const tidy = (page, scene) => page.evaluate((q) => {
  const head = document.querySelector("header[data-film]").getBoundingClientRect().bottom, bad = [];
  // A link around a whole scene is measured by what is in it.
  const boxes = [...document.querySelectorAll(`${q} :is(h2, h3, p, a, button, input)`)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest("svg, .visually-hidden") && !e.querySelector("[data-digit], h2, h3") && (e.textContent.trim() || e.matches("input"))).map((e) => {
    const g = document.createRange(); g.selectNodeContents(e);
    // `air`: a headline has empty room above its capitals. Display letters (over 48 px) set line-height under 1: their text range is taller than the letters, so the line box stands for them.
    return { e, air: Math.max(0, parseFloat(getComputedStyle(e).fontSize) - 36) * 0.12, name: (e.textContent || e.tagName).trim().slice(0, 24), r: (e.matches("input") || parseFloat(getComputedStyle(e).fontSize) > 48 ? e : g).getBoundingClientRect() };
  }).filter(({ r }) => r.width > 2);
  boxes.forEach((a, i) => {
    if (a.r.top < head - 1 - a.air || a.r.bottom > innerHeight + 1 || a.r.left < 0 || a.r.right > innerWidth + 1) bad.push([a.name, "outside", Math.round(a.r.top), Math.round(a.r.bottom), Math.round(a.r.right)]);
    // Line boxes of big type overlap a little; the letters do not.
    boxes.slice(i + 1).forEach((b) => { if (!a.e.contains(b.e) && !b.e.contains(a.e) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 9) bad.push([a.name, b.name]); });
  });
  return bad;
}, scene);
const submit = "main form button[type=submit]";
const SIZES = [[1920, 1080], [1440, 900], [1280, 640], [1100, 800], [768, 1024, true], [390, 844, true], [360, 740, true], [320, 568, true]];
const TYPES = ["dobrodruh", "spojovatel", "snilek", "menic", "kuchyn", "slova"];
const deep = (w) => w === 1440 || w === 390;

/* ---- Every page: width, console, accessibility ---- */
for (const path of ["/", "/pribehy", "/pribehy/sergio", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu", "/ochrana-osobnich-udaju", "/neexistuje"]) {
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
/* The two pages that Jakub had removed (29 Dec 2026) lead to the page about the anniversary. */
for (const old of ["/credits", "/placeholders"]) {
  const response = await fetch(origin + old);
  check(`${old}: the old address leads to /o-projektu`, response.ok && new URL(response.url).pathname === "/o-projektu", [response.status, response.url]);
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
      // Copy on its way in or out (a chapter handover) is meant to fade.
      const copy = document.querySelector(n.target[0])?.closest("[data-handoff-copy]");
      return !copy || getComputedStyle(copy).opacity === "1";
    }).map((n) => [n.target.join(" "), n.any[0]?.data?.contrastRatio, n.any[0]?.data?.fgColor, n.any[0]?.data?.bgColor])));
    for (const f of found) bad.set(f[0], [...f, i]);
  }
  check(`/ ${w}: contrast holds in every chapter`, !bad.size, [...bad.values()]);
  await context.close();
}

/* ---- Homepage (spec 035) ---- */
/* Display lines are pictures of words: every letter on the screen, the line from edge to edge, none under the header. */
const lines = (page, scene) => page.evaluate((q) => {
  const head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
  return [...document.querySelectorAll(q)].flatMap((s) => [...s.querySelectorAll("[data-fit]")]).filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.clientWidth > 0).flatMap((e) => {
    const box = e.getBoundingClientRect(), row = e.firstElementChild, em = parseFloat(getComputedStyle(row).fontSize), letters = [...row.children].map((i) => i.getBoundingClientRect()), end = letters.at(-1).right, bad = [];
    if (letters[0].left < -1 || end > innerWidth + 1 || end > box.right + em * 0.045) bad.push("wider than its box");
    // On a low window a line stops at --most, the size that leaves room for the text under it.
    const probe = document.createElement("i"); probe.style.cssText = "position:absolute;width:var(--most, 100vw)"; e.append(probe);
    const most = probe.getBoundingClientRect().width; probe.remove();
    if (!/cap/.test(row.className) && em < most - 1 && end < box.right - box.width * 0.04) bad.push("does not reach the edge");
    // Capitals and digits stand 0.71 em high on the baseline, 0.1 em over the bottom of a 0.9 em box.
    if (box.bottom > 0 && box.top < innerHeight && box.top < head - em * 0.2 - 1) bad.push("under the header");
    return bad.length ? [[e.dataset.fit, ...bad, Math.round(letters[0].left), Math.round(end), Math.round(box.left), Math.round(box.right), Math.round(box.top)]] : [];
  });
}, scene);
const scrollInto = async (page, sel, f, ms) => { await page.evaluate(([q, k]) => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: Math.ceil(r.top + scrollY + k * Math.max(0, r.height - innerHeight)), behavior: "instant" }); }, [sel, f]); await wait(ms ?? 1500); };
/* The scenes measure themselves once the motion library is here: scroll only then. */
/* Spec 044: on a phone every swipe ends on one finished part. */
const parted = (w, h) => w / h <= 5 / 6 && h >= 560;
const STORIES = ["sergio", "philipp", "anne", "alar", "rebecca", "juliane", "veronika", "markus"];
/* The part of a story that is something to do. */
const toyPart = (page) => page.evaluate(() => +document.querySelector("[data-part]:has([data-story-play])").dataset.part);
/* A real flick of a finger. */
const flick = async (page, dx, dy) => { const { width, height } = page.viewportSize(), cdp = await page.context().newCDPSession(page); await cdp.send("Input.synthesizeScrollGesture", { x: width / 2, y: dy < 0 ? height * 0.78 : height * (dy ? 0.25 : 0.45), xDistance: dx, yDistance: dy, speed: 2600, gestureSourceType: "touch", preventFling: false }); await cdp.detach(); };
const ready = async (page) => { await page.waitForSelector("[data-circle][data-live]", { timeout: 9000 }); await wait(500); };
/* The scroll folds the film into a plane that flies off; the suitcase stands behind it: 1 = its question, 1.7 = its first answer. */
const screens = async (page, n, ms) => { await page.evaluate((k) => { const stage = document.querySelector("[data-stage]").offsetHeight, way = document.querySelector("#hero").offsetHeight - stage; scrollTo({ top: Math.round(k < 1 ? k * way : way + (k - 1) * stage), behavior: "instant" }); }, n); await wait(ms); };
/* "film" over the whole screen, "sheet" while it folds and flies, "gone". */
const filmNow = () => (getComputedStyle(document.querySelector("#hero [data-film]")).opacity !== "0" ? "film" : document.querySelector("[data-paper]").checkVisibility() ? "sheet" : "gone");
const filmGone = async (page) => (await page.evaluate(filmNow)) === "gone"; const filmIs = (page, now) => page.waitForFunction(`(${filmNow})() === "${now}"`, null, { timeout: 8000 }).catch(() => {});
/* The things in the suitcase have fallen: nothing has moved for 0.6 s. */
const rest = async (page) => {
  const at = () => page.evaluate(() => [...document.querySelectorAll("[data-thing]")].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }).join());
  for (let i = 0, last = "", still = 0; i < 40 && still < 2; i++) { await wait(300); const now = await at(); still = now === last ? still + 1 : 0; last = now; }
};
const ground = (page) => page.evaluate(() => document.querySelector("header[data-film]").dataset.ground);
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page);
  const to = (sel, f, ms) => scrollInto(page, sel, f, ms), shot = (name) => (deep(w) || w === 320 ? page.screenshot({ path: `${out}/${name}-${w}.png` }) : null);
  // Film: whole at the top, a folded sheet on the way, gone when the question stands.
  const film = () => page.evaluate(filmNow);
  const opening = [await film()];
  // A phone does not rest half way: the sheet is looked at with the snapping off.
  const loose = await page.addStyleTag({ content: "html { scroll-snap-type: none !important }" });
  await screens(page, 0.55, 1300); opening.push(await film()); await shot("film"); await loose.evaluate((e) => e.remove());
  // Kufr: eight things fall into the open suitcase and come to rest in it.
  const parts = parted(w, h);
  await screens(page, 1, 1500); if (!parts) await rest(page);
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#hero [data-film]")).opacity === "0" && !document.querySelector("[data-paper]").checkVisibility(), null, { timeout: 8000 }).catch(() => {});
  if (parts) await wait(900); // the things fall once the film is away
  opening.push(await film());
  check(`film ${w}x${h}: it folds into a plane and is gone when the question stands`, opening.join(" ") === "film sheet gone", opening);
  const things = await page.evaluate(() => {
    const box = document.querySelector("[data-suitcase] [data-case] svg").getBoundingClientRect();
    return { count: document.querySelectorAll("[data-thing]").length, out: [...document.querySelectorAll("[data-thing]")].map((e) => [e.dataset.thing, e.getBoundingClientRect()]).filter(([, r]) => { const x = r.left + r.width / 2, y = r.top + r.height / 2; return x < box.left || x > box.right || y > innerHeight || y < box.top; }).map(([id]) => id), answer: document.querySelector("[data-suitcase]").dataset.answer ?? null };
  });
  let bad = await tidy(page, "[data-suitcase] [data-words]");
  check(`suitcase ${w}x${h}: eight things rest in the suitcase, the question stands whole`, things.count === 8 && !things.out.length && !things.answer && !bad.length && (await ground(page)) === "sun", { things, bad, ground: await ground(page) });
  await shot("kufr");
  // The scroll takes the hammer out, on a phone a finger does: its photograph, its sentence and the way back.
  if (parts) await page.locator('[data-thing="philipp"]').tap(); else await screens(page, 1.7, 1500);
  await wait(1500);
  const said = await page.evaluate(() => {
    const on = [...document.querySelectorAll("[data-view][data-on]")], photo = on[0]?.querySelector("img"), go = [...(on[0]?.querySelectorAll(".pill") ?? [])].map((e) => e.getBoundingClientRect());
    return { id: document.querySelector("[data-suitcase]").dataset.answer, one: on.length, photo: photo?.naturalWidth > 0, go: go.length === 2 && go.every((r) => r.bottom < innerHeight && r.width > 0) };
  });
  bad = [await tidy(page, "[data-suitcase] [data-view][data-on]"), await lines(page, "[data-suitcase] [data-view][data-on]")];
  check(`suitcase ${w}x${h}: a thing opens its story, its sentence and both buttons stand whole`, said.id === "philipp" && said.one === 1 && said.photo && said.go && !bad.flat().length && (await ground(page)) === "teal", { said, bad, ground: await ground(page) });
  await shot("kufr-odpoved");
  if (parts) { await page.locator("[data-view][data-on] [data-back]").tap(); await wait(1400); }
  // Hodina ve třídě: the question, the class outside, the other classes. One sentence stands whole, the button on the screen.
  const circle = [];
  for (const [k, f] of [0.02, parts ? 1 : 0.56, 1].entries()) {
    if (parts && k === 2) { await page.locator("[data-circle] button").tap(); await wait(1700); } else await to("[data-circle]", f, 2300);
    const state = await page.evaluate((i) => {
      const host = document.querySelector("[data-circle]"), words = host.querySelector(i ? `[data-say="${i}"]` : "[data-question]"), note = words.querySelector("[data-note]").getBoundingClientRect(), go = host.querySelector("button").getBoundingClientRect(), kids = host.querySelector("[data-kids] img");
      return { step: host.dataset.step, whole: host.hasAttribute("data-whole"), seen: words.querySelector("[data-note]").checkVisibility({ opacityProperty: true, visibilityProperty: true }), note: note.left >= 0 && note.right <= innerWidth && note.bottom <= innerHeight, go: go.bottom <= innerHeight && (go.top >= note.bottom - 1 || go.left >= note.right), said: host.querySelectorAll("[data-say][data-on]").length, kids: kids.naturalWidth > 0 };
    }, k);
    const wrong = [...await lines(page, `[data-circle] [data-say="${k}"]`), ...await tidy(page, k ? `[data-circle] [data-say="${k}"]` : "[data-circle] [data-question]")], top = await ground(page);
    if (state.step !== String(k) || state.whole !== k > 0 || !state.seen || !state.note || !state.go || !state.kids || state.said !== (k ? 1 : 0) || wrong.length || top !== (k ? "photo" : "orange")) circle.push({ k, ...state, wrong, top });
    await shot(`hodina-${k}`);
  }
  check(`class ${w}x${h}: three steps, each with its words, note and button in sight`, !circle.length, circle);
  // Roky: three years; the counted countries are the lit ones.
  const years = [], untidy = [];
  if (parts) {
    await to("#historie", 0, 6800);
    check(`home years ${w}x${h}: they run to 2027 by themselves`, (await page.locator("#historie").getAttribute("data-year")) === "2027");
  }
  for (let k = 0; k < 3; k++) {
    if (parts) { await page.locator("#historie input").evaluate((e, year) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, year); e.dispatchEvent(new Event("input", { bubbles: true })); }, [1987, 1998, 2027][k]); await wait(1200); }
    else await to("#historie", k / 2, 2300);
    years.push(await page.evaluate(() => ({
      year: document.querySelector("#historie").dataset.year, total: parseInt(document.querySelector("#historie [data-total]").textContent, 10),
      lit: document.querySelectorAll("#historie g[data-country][data-in]").length,
      words: [...document.querySelectorAll("#historie [data-moment]")].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length,
      big: [...document.querySelectorAll("#historie [data-fit]")].find((e) => e.clientWidth).dataset.fit,
    })));
    bad = [...await tidy(page, "#historie"), ...await lines(page, "#historie")];
    if (bad.length) untidy.push([k, bad]);
    await shot(`mapa-${k}`);
  }
  check(`home years ${w}x${h}: three years, the counted countries are the lit ones`, JSON.stringify(years.map((y) => [y.year, y.total])) === '[["1987",11],["1998",25],["2027",35]]' && years.every((y) => y.lit === y.total && y.words === 1 && y.big === y.year), years);
  check(`home years ${w}x${h}: every step is tidy`, !untidy.length && (await ground(page)) === "teal", untidy);
  check(`home first half ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page);
  const to = (sel, f, ms) => scrollInto(page, sel, f, ms), shot = (name) => (deep(w) || w === 320 ? page.screenshot({ path: `${out}/${name}-${w}.png` }) : null);
  let bad;
  // Pozdravy: one window is always open, its greeting and call stand whole.
  await to("#pribehy", 0, 2000);
  const wall = await page.evaluate(() => {
    const open = [...document.querySelectorAll("#pribehy li[data-open]")], story = open[0]?.querySelector("[class*=story]"), box = open[0]?.getBoundingClientRect(), all = [...(story?.children ?? [])].map((e) => e.getBoundingClientRect()), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
    return { open: open.length, inside: all.length === 4 && all.every((r, i) => r.left >= box.left && r.right <= box.right + 1 && r.top >= head - 1 && r.bottom <= innerHeight && (!i || r.top >= all[i - 1].bottom - 4)), hello: [...document.querySelectorAll("#pribehy li:not([data-open]) > a > [class*=hello]")].filter((e) => e.checkVisibility()).every((e) => { const r = e.getBoundingClientRect(); return r.top >= head - 1 && r.bottom <= innerHeight + 1; }) };
  });
  check(`home windows ${w}x${h}: one open, its greeting, quote and call whole`, wall.open === 1 && wall.inside && wall.hello && (await ground(page)) === "photo", wall);
  await shot("pozdravy");
  // Čísla: three sheets; where the scroll rests one is on top, tidy, and the header has its colour.
  const sheets = [];
  for (const [k, [id, color]] of [["first", "orange"], ["outgoing", "coral"], ["share", "violet"]].entries()) {
    await to("[data-stack]", k / 2, 1900);
    const q = `#cisla [data-scene="${id}"]`, over = await page.evaluate((s) => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("[data-scene]")?.dataset.scene === s, id);
    bad = [...await tidy(page, q), ...await lines(page, q)];
    // One film with its still, or two groups of people cut out.
    const picture = await page.evaluate((s) => { const seen = [...document.querySelectorAll(`${s} img`)].filter((e) => e.checkVisibility()); return seen.length === (document.querySelector(`${s} [data-crowd]`) ? 2 : 1) && seen.every((e) => e.naturalWidth) ? Math.min(...seen.map((e) => e.getBoundingClientRect().height)) : 0; }, q);
    if (!over || bad.length || picture < 60 || (await ground(page)) !== color) sheets.push([id, over, bad, picture, await ground(page)]);
    await shot(`cislo-${k}`);
  }
  check(`home numbers ${w}x${h}: three sheets, each fills the screen with its colour, words and photo`, !sheets.length, sheets);
  // Koho z nich znáš? Five people stand side by side; a touch brings one of them to the front with the number.
  const people = [], grounds = new Set();
  await to('[data-scene="people"]', 0, 1500);
  bad = [...await tidy(page, '[data-scene="people"]'), ...await lines(page, '[data-scene="people"]')];
  const standing = await page.evaluate(() => [...document.querySelectorAll("[data-person]")].filter((e) => { const r = e.querySelector("button span").getBoundingClientRect(); return e.querySelector("img").naturalWidth && e.querySelector("button").offsetHeight >= 44 && r.left >= -1 && r.right <= innerWidth + 1; }).length);
  check(`home people ${w}x${h}: five people stand under the question`, standing === 5 && !bad.length && (await ground(page)) === "azure", { standing, bad });
  await shot("lide");
  for (let i = 0; i < 5; i++) {
    if (i) await page.locator('[data-scene="people"] .pill--ink').click(); else await page.locator("[data-person] button span").first().click();
    await wait(1700);
    const q = '[data-scene="people"]', wrong = [...await tidy(page, q), ...await lines(page, q)];
    const state = await page.evaluate((k) => {
      const host = document.querySelector('[data-scene="people"]'), one = host.querySelector("[data-person][data-on]"), r = one.querySelector("img").getBoundingClientRect();
      return { who: host.dataset.who === one.dataset.person && [...host.querySelectorAll("[data-person]")].indexOf(one) === k, big: r.height > innerHeight * 0.3 && r.right > 0 && r.left < innerWidth, digits: /\d/.test(host.querySelector("[aria-live] [data-fit]:last-of-type, [aria-live]").textContent), ink: (() => { const words = [...host.querySelectorAll("[aria-live] :is(p, h3, span, strong)")].filter((e) => e.checkVisibility() && !e.closest(".pill, [data-key]") && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())), probe = host.querySelector("[aria-live]").appendChild(Object.assign(document.createElement("i"), { style: "color:var(--t)" })), ink = getComputedStyle(probe).color; probe.remove(); return words.length > 0 && words.every((e) => getComputedStyle(e).color === ink); })() };
    }, i);
    grounds.add(await ground(page));
    if (wrong.length || !Object.values(state).every(Boolean)) people.push({ i, wrong, ...state });
    if (i === 0 || i === 4) await shot(`lide-${i}`);
  }
  await page.locator('[data-scene="people"] .pill--ground').click(); await wait(1500);
  check(`home people ${w}x${h}: each answers with a number in a colour, everybody comes back`, !people.length && grounds.size >= 4 && (await page.evaluate(() => !document.querySelector('[data-scene="people"]').dataset.who)) && (await ground(page)) === "azure", { people, grounds: [...grounds] });
  // Tvoje cesta: both towns whole, the line runs from one to the other and keeps off the words.
  await to("#budoucnost", 0, 2600);
  const way = await page.evaluate(() => {
    const host = document.querySelector("#budoucnost"), path = host.querySelector("[data-route] path"), L = path.getTotalLength(), r = host.getBoundingClientRect(), box = (q) => host.querySelector(q).getBoundingClientRect();
    const from = box('[data-town="from"]'), to = box('[data-town="to"]'), words = document.createRange();
    words.selectNodeContents(host.querySelector('[data-label="to"]'));
    const label = words.getBoundingClientRect(), points = Array.from({ length: 60 }, (_, i) => path.getPointAtLength((L * i) / 59)).map((p) => [p.x + r.left, p.y + r.top]);
    const inside = (b, [x, y]) => x > b.left && x < b.right && y > b.top && y < b.bottom;
    return { drawn: parseFloat(path.style.strokeDashoffset) < 1, out: points.filter(([x]) => x < 0 || x > innerWidth).length, over: points.filter((p) => inside(label, p)).length, meets: Math.abs(points[0][1] - from.bottom) < from.height * 0.7 && Math.abs(points.at(-1)[1] - to.top) < to.height * 0.7 };
  });
  const tall = await page.evaluate(() => document.querySelector("#budoucnost").getBoundingClientRect().height / innerHeight);
  bad = [...(await tidy(page, "#budoucnost")).filter((b) => tall < 1.02 || b[1] !== "outside"), ...await lines(page, "#budoucnost")];
  check(`home way ${w}x${h}: two towns and the line between them`, way.drawn && !way.out && !way.over && way.meets && !bad.length && tall < 1.5 && (await ground(page)) === "violet", { way, tall, bad });
  await shot("cesta");
  await page.locator("#way-to").fill("Aix-en-Provence"); await page.locator("#way-from").fill("Ústí nad Labem"); await wait(2200);
  bad = await lines(page, "#budoucnost");
  check(`home way ${w}x${h}: long names fit`, !bad.length && (await overflow(page)) <= 0, bad);
  await shot("cesta-dlouha");
  // Forever: the name closes the page.
  await to("footer[data-head]", 1, 1200);
  bad = (await lines(page, "footer[data-head]")).filter((b) => !b.includes("under the header") || b.length > 7);
  check(`home end ${w}x${h}: the name from edge to edge, no overflow, console clean`, !bad.length && (await page.evaluate(() => document.querySelector("header[data-film]").dataset.ground === "ink" || document.querySelector("footer[data-head]").getBoundingClientRect().top > 30)) && (await overflow(page)) <= 0 && !errors.length, { bad, errors });
  await shot("forever");
  await context.close();
}
/* Spec 051 · the film folds into a plane and goes back the same way, still playing. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [844, 390, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page);
  await page.addStyleTag({ content: "html { scroll-snap-type: none !important }" });
  const look = async () => ({ now: await page.evaluate(filmNow), ...(await page.evaluate(() => {
    const paper = document.querySelector("[data-paper]"), all = (q) => [...document.querySelectorAll(q)], point = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    point.drawImage(paper, -paper.width / 2, -paper.height / 2); // read from a copy, so that the sheet itself stays fast
    const ink = point.getImageData(0, 0, 1, 1).data[3];
    return {
      plays: !document.querySelector("#hero [data-video]").paused, ink, packed: document.querySelector("[data-suitcase]").hasAttribute("data-packed"), copy: +getComputedStyle(document.querySelector("#hero [data-film-copy]")).opacity, inert: document.querySelector("#hero [data-film-copy]").inert,
      moved: all("[data-suitcase] :is([data-case], [data-front], [data-things], [data-hint], [data-title] > span > span)").filter((e) => e.style.transform || e.style.visibility || e.style.zIndex).length,
      layer: getComputedStyle(document.querySelector("[data-things]")).zIndex, low: all("[data-case], [data-things], [data-front]").map((e) => e.style.transform),
    };
  })) });
  const way = [];
  for (const [k, ms] of [[0, 300], [0.3, 1800], [0.64, 2000], [1, 3600], [0.76, 1600], [0.3, 2000], [0, 2600]]) { await screens(page, k, ms); way.push(await look()); }
  const [start, fold, fly, there, sinks, back, end] = way;
  check(`film ${w}x${h}: the sheet shows the running film, the plane leaves the whole scene behind it`, start.now === "film" && start.plays && !start.ink && fold.now === "sheet" && fold.plays && fold.ink === 255 && fold.packed && fold.inert && fly.now === "sheet" && there.now === "gone" && !there.plays && !there.packed && !there.moved, way);
  check(`film ${w}x${h}: back the things sink with their case, the film unfolds and plays on`, sinks.now === "sheet" && !sinks.packed && sinks.layer === "2" && sinks.low[0] !== "" && new Set(sinks.low).size === 1 && back.packed && back.plays && end.now === "film" && end.plays && end.copy === 1 && !end.inert && !errors.length, { way, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/#pribehy-intro");
  await ready(page); await wait(1500); await rest(page);
  const at = await page.evaluate(() => ({ top: Math.round(document.querySelector("#pribehy-intro").getBoundingClientRect().top), packed: document.querySelector("[data-suitcase]").hasAttribute("data-packed"), title: document.querySelector("#people-intro-title").checkVisibility({ visibilityProperty: true, opacityProperty: true }) }));
  check("film: a link straight to the suitcase finds it open and full", (await filmGone(page)) && Math.abs(at.top) < 3 && !at.packed && at.title && !errors.length, { at, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/");
  await ready(page);
  await screens(page, 1, 1500); await rest(page);
  const what = () => page.locator("[data-suitcase]").getAttribute("data-answer");
  const before = await what(), last = page.locator("[data-thing]").last(), id = await last.getAttribute("data-thing"), box = await last.boundingBox();
  /** Where the thing is, whether it stands before the case, and whether it lies in it: between its walls, on its floor or on other things. */
  const lies = () => page.evaluate(() => {
    const things = [...document.querySelectorAll("[data-thing]")].map((e) => { const r = e.getBoundingClientRect(), w = e.offsetWidth; return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: w / 2.1, out: "out" in e.dataset }; });
    const me = things.pop(), c = document.querySelector("[data-case]").getBoundingClientRect();
    const held = me.y + me.r > c.top + (c.height * 408) / 564 - 4 || things.some((t) => t.y > me.y && Math.hypot(t.x - me.x, t.y - me.y) < t.r + me.r + 4);
    return { ...me, in: held && !me.out && me.x > c.left + c.width / 12 && me.x < c.right - c.width / 12 && me.y + me.r > c.top };
  });
  const pull = async (dx, y) => {
    const at = await last.boundingBox();
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2); await page.mouse.down();
    await page.mouse.move(at.x + at.width / 2 + dx, y, { steps: 10 }); await wait(300);
    const up = await lies(); await page.mouse.up(); await wait(2600); await rest(page);
    return { up, down: await lies() };
  };
  const over = await pull(-300, box.y - 88);
  check("home suitcase: a hand takes a thing out, let go over the case it falls back in", over.up.x < box.x - 150 && over.up.out && over.down.y > over.up.y + 40 && over.down.in && before === null && (await what()) === null, { before, now: await what(), box, ...over });
  const beside = await pull(-620, 300);
  check("home suitcase: let go beside the case it comes home", beside.up.out && !beside.up.in && beside.down.in && (await what()) === null, beside);
  // Dropped over the case and another one opened at once: the story covers them all.
  await pull(-300, box.y - 88);
  await page.locator("[data-thing]").first().evaluate((e) => e.click()); await wait(1400);
  const covered = await page.evaluate(() => ({ answer: !!document.querySelector("[data-suitcase]").dataset.answer, before: [...document.querySelectorAll("[data-thing]")].filter((e) => getComputedStyle(e).zIndex >= 4).map((e) => e.dataset.thing) }));
  await page.keyboard.press("Escape"); await wait(2200);
  check("home suitcase: nothing lies over an open story", covered.answer && !covered.before.length, covered);
  await last.focus(); await page.keyboard.press("Enter"); await wait(1400);
  const opened = [await what(), await page.evaluate(() => document.activeElement.hasAttribute("data-back"))];
  await page.keyboard.press("Escape"); await wait(1400);
  check("home suitcase: the keyboard names the things, opens a story and closes it again", /.+: .+, .+/.test(await last.getAttribute("aria-label")) && opened[0] === id && opened[1] && (await what()) === null && (await last.evaluate((e) => e === document.activeElement)), opened);
  await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: "instant" }); }); await wait(900);
  check("home suitcase: back at the closed film nothing stays open", (await what()) === null, await what());
  await page.focus("#hero [data-film-ui] button");
  for (let i = 0; i < 8 && !(await page.evaluate(() => document.activeElement.hasAttribute("data-thing"))); i++) await page.keyboard.press("Tab");
  await wait(2200);
  check("home suitcase: a key that reaches a thing behind the film opens the film", (await filmGone(page)) && (await page.evaluate(() => document.activeElement.hasAttribute("data-thing"))), [await what(), await page.evaluate(() => scrollY)]);
  await scrollInto(page, "[data-circle]", 0, 1200);
  const step = () => page.locator("[data-circle]").getAttribute("data-step");
  const next = page.locator("[data-circle] button"), walked = [];
  for (let i = 0; i < 3; i++) { await next.focus(); await page.keyboard.press("Enter"); await wait(2600); walked.push(await step()); }
  check("home class: the button walks through the three steps and back", walked.join() === "1,2,0", walked);
  // Jakub 17. 12. 2026: seven chapters; the removed Návrat's anchor still lands on the numbers.
  check("home: seven chapters keep their anchors and order, #tehdy-ted still lands", (await page.evaluate(() => ["hero", "pribehy-intro", "pribehy", "historie", "mapa", "cisla", "budoucnost"].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? NaN).every((y, i, all) => Number.isFinite(y) && (!i || y > all[i - 1])) && Math.abs(document.getElementById("tehdy-ted").getBoundingClientRect().top - document.getElementById("cisla").getBoundingClientRect().top) < 2)));
  await scrollInto(page, "#historie", 0.001, 2200);
  const shown = () => page.evaluate(() => [document.querySelector("#historie input").value, document.querySelector("#historie [data-total]").textContent, document.querySelector("#historie [data-moment][data-here] h3").textContent.slice(0, 4)].join());
  await page.focus("#historie input"); for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight"); await wait(900);
  check("home years: the keyboard moves the year, the map and its words follow", (await shown()) === "1995,19 zemí,1992", await shown());
  const spot = await page.evaluate(() => { const r = document.querySelector('#historie g[data-country="fi"]').getBoundingClientRect(); for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const x = r.left + (r.width * i) / 10, y = r.top + (r.height * j) / 10; if (document.elementFromPoint(x, y)?.closest('[data-country="fi"]')) return [x, y]; } return null; });
  await page.mouse.move(...spot); await wait(900);
  const hello = await page.evaluate(() => [[...document.querySelectorAll("#historie [data-fit]")][0].dataset.fit, document.querySelector("#historie strong").textContent, document.querySelector("#historie h3").textContent].join());
  check("home years: a country under the pointer says hello and since when it takes part", /^(Moi|Hei).*Finsko.*1992/.test(hello), hello);
  await page.mouse.move(420, 640); await page.mouse.down(); await page.mouse.move(820, 640, { steps: 8 }); await wait(600); await page.mouse.up();
  const dragged = +(await page.locator("#historie").getAttribute("data-year"));
  check("home years: a sideways drag turns the years", dragged > 2000, dragged);
  await scrollInto(page, '[data-scene="people"]', 0, 1200);
  await page.locator("[data-person] button").nth(2).focus(); await page.keyboard.press("Enter"); await wait(1200);
  const whom = () => page.locator('[data-scene="people"]').getAttribute("data-who"), third = await whom();
  await page.keyboard.press("Enter"); await wait(1200);
  check("home people: the keyboard chooses a person and goes on to the next one", third === (await page.locator("[data-person]").nth(2).getAttribute("data-person")) && (await whom()) === (await page.locator("[data-person]").nth(3).getAttribute("data-person")), [third, await whom()]);
  const left = Math.max(0, Math.round((Date.UTC(2027, 5, 15) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5));
  const days = await page.locator("#budoucnost [data-days]").textContent();
  check("home way: the days to 15 June 2027 are right", days.includes(left ? ` ${left} d` : "40 let"), days);
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  await page.locator("#pribehy ol a").nth(3).hover(); await wait(1300); await page.locator("#pribehy ol a").nth(3).click();
  await page.waitForURL("**/pribehy/alar", { timeout: 8000 }); await wait(1500);
  check("home windows: a click walks into the story", (await page.locator("main:visible h1").textContent()).includes("Alar") && !errors.length, errors);
  await page.goBack(); await page.waitForURL((url) => url.pathname === "/"); await wait(2000);
  check("home: Back returns with the first window open", (await page.evaluate(() => [...document.querySelectorAll("#pribehy li")].map((li) => +li.hasAttribute("data-open")).join(""))) === "10000000" && (await page.locator("#pribehy[data-entering]").count()) === 0 && !errors.length, errors);
  await context.close();
}
/* The two towns travel to the form in this tab only: never in the address, and once. */
for (const key of ["click", "enter"]) {
  const { context, page, errors } = await open("/");
  await ready(page);
  await scrollInto(page, "#budoucnost", 0, 1800);
  await page.locator("#way-from").fill("Brno"); await page.locator("#way-to").fill("Porto"); await wait(300);
  if (key === "enter") await page.locator("#way-to").press("Enter"); else await page.locator("#budoucnost a[href='/zapojte-se#pribeh']").click();
  await page.waitForURL("**/zapojte-se#pribeh", { timeout: 8000 }).catch(() => {}); await wait(2600);
  const filled = await page.evaluate(() => ["from", "to"].map((name) => [...document.querySelectorAll(`main form [name=${name}]`)].find((e) => e.checkVisibility())?.value).join());
  check(`home way: the towns wait in the form (${key}), the address stays clean`, filled === "Brno,Porto" && !/Brno|Porto/.test(page.url()) && (await page.evaluate(() => sessionStorage.length)) === 0 && !errors.length, { filled, url: page.url(), errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/", 390, 844, { touch: true });
  await ready(page);
  await screens(page, 1, 1500); await rest(page);
  await page.locator('[data-thing="juliane"]').tap(); await wait(900);
  check("home phone suitcase: a tap opens the story of the thing", (await page.locator("[data-suitcase]").getAttribute("data-answer")) === "juliane" && (await page.locator('[data-view="juliane"] a').isVisible()));
  // The bug of 29 Dec 2026: while the windows rose the strip was taller than the screen and took the finger's scroll.
  const strips = [];
  for (const back of [0.7, 0.4, 0.15, 0]) {
    await page.evaluate((k) => scrollTo({ top: document.getElementById("pribehy").getBoundingClientRect().top + scrollY - innerHeight * k, behavior: "instant" }), back); await wait(500);
    strips.push(await page.evaluate(() => { const e = document.querySelector("#pribehy ol"); e.scrollTop = 80; const moved = e.scrollTop; e.scrollTop = 0; return moved; }));
  }
  check("home phone stories: the strip never scrolls up or down inside", strips.every((v) => v === 0), strips);
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  const strip = page.locator("#pribehy ol");
  await strip.evaluate((e) => e.scrollTo({ left: e.children[2].offsetLeft, behavior: "instant" })); await wait(1300);
  check("home phone stories: a strip of screens, the one in view plays", (await page.evaluate(() => [...document.querySelectorAll("#pribehy ol video")].map((v) => +!v.paused).join(""))) === "00100000" && (await overflow(page)) <= 0);
  const pause = await page.evaluate(() => { const r = document.querySelector("#pribehy > button").getBoundingClientRect(); return [r.width, r.height]; });
  check("home phone stories: the pause is a round 44 px icon", pause.every((v) => Math.abs(v - 44) < 1), pause);
  await page.locator("#pribehy ol a").nth(2).tap(); await page.waitForURL("**/pribehy/anne", { timeout: 8000 }).catch(() => {});
  check("home phone stories: one tap goes in", page.url().endsWith("/pribehy/anne") && !errors.length, [page.url(), errors]);
  await context.close();
}
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch, reduced: true });
  await scrollInto(page, "[data-suitcase]", 0, 900);
  const still = await page.evaluate(() => {
    const box = document.querySelector("[data-suitcase] [data-case] svg").getBoundingClientRect(), sheets = [...document.querySelectorAll("[data-stack] [data-scene]")].map((e) => e.getBoundingClientRect());
    return {
      things: [...document.querySelectorAll("[data-thing]")].every((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return y > box.top && y < box.bottom && x > box.left && x < box.right; }),
      sheets: sheets.length === 3 && sheets.every((r, i) => !i || r.top >= sheets[i - 1].bottom - 1),
      people: document.querySelectorAll("[data-person]").length === 5,
      route: !parseFloat(document.querySelector("#budoucnost [data-route] path").style.strokeDashoffset || 0) && document.querySelector("#budoucnost [data-route] path").getTotalLength() > 100,
      films: [...document.querySelectorAll("main video")].every((v) => v.paused),
    };
  });
  if (touch) await page.locator('[data-thing="philipp"]').tap(); else await page.locator('[data-thing="philipp"]').click();
  await wait(700);
  still.answer = await page.evaluate(() => document.querySelector("[data-suitcase]").dataset.answer === "philipp" && document.querySelector('[data-view="philipp"]').checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  await scrollInto(page, "[data-circle]", 0, 600);
  const walked = [];
  for (let i = 0; i < 3; i++) { await page.locator("[data-circle] button").click(); await wait(700); walked.push(await page.evaluate(() => [...document.querySelectorAll("[data-circle] [data-say] [data-note]")].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => e.closest("[data-say]").dataset.say).join("+") || (document.querySelector("[data-question]").checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? "0" : "-"))); }
  check(`home reduced ${w}: everything stands in its end state, the button changes the picture`, Object.values(still).every(Boolean) && walked.join() === "1,2,0" && !errors.length, { still, walked, errors });
  await page.screenshot({ path: `${out}/omezena-hodina-${w}.png` });
  await context.close();
}

/* Spec 036: between two chapters a road opens in the colour of the next one. It takes no scroll, covers the header before the chapter comes and is gone when it stands. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page);
  await page.addStyleTag({ content: "html { scroll-snap-type: none !important }" }); // the road is measured on the way, not where a phone comes to rest
  const seam = async (sel, p) => { await page.evaluate(([q, k]) => scrollTo({ top: document.querySelector(q).getBoundingClientRect().top + scrollY - innerHeight * (1 - k), behavior: "instant" }), [sel, p]); await wait(700); };
  const bad = [];
  for (const [sel, before, to] of [["#historie", "photo", "teal"], ["#cisla", "teal", "orange"], ["#budoucnost", "azure", "violet"]]) {
    const seen = [];
    for (const p of [0.04, 0.3, 0.85, 1]) {
      await seam(sel, p);
      seen.push(await page.evaluate((to) => {
        const host = document.querySelector(`[data-passage="${to}"]`), road = host.querySelector("[data-road]"), sky = host.querySelector("[data-sky]"), ys = getComputedStyle(road).clipPath.match(/-?[\d.]+px/g).map(parseFloat);
        const links = document.querySelector("header[data-film] [aria-controls=chapter-menu]"), name = document.querySelector("header[data-film] a");
        return { ground: document.querySelector("header[data-film]").dataset.ground, top: Math.round(innerHeight - ys[1]), far: Math.round(ys[2] - ys[0]), on: sky.getBoundingClientRect().bottom > 0, high: host.offsetHeight, words: getComputedStyle(links).color === getComputedStyle(name).color };
      }, to));
      if (sel === "#budoucnost") await page.screenshot({ path: `${out}/cesta-otevira-${w}-${p}.png` });
    }
    const [start, road, wide, done] = seen;
    if (start.ground !== before || road.top <= start.top || wide.far <= road.far || wide.far < w * 0.9 || wide.ground !== to || done.ground !== to || !start.words || !done.words || seen.some((s) => s.high)) bad.push([sel, seen]);
  }
  check(`home passages ${w}: three roads open, the header follows, no added height`, !bad.length, bad);
  // The sheets with numbers: one is thrown away over the next one, which lies still.
  const pile = () => page.evaluate(() => [...document.querySelectorAll("[data-stack] [data-scene]")].map((e) => [getComputedStyle(e).visibility, new DOMMatrix(getComputedStyle(e).transform).f < -20]));
  if (!touch) {
    await scrollInto(page, "[data-stack]", 0.3, 900);
    const thrown = await pile();
    check(`home numbers ${w}: the sheet on top is thrown up, the next one lies under it`, JSON.stringify(thrown) === '[["visible",true],["visible",false],["hidden",false]]', thrown);
  } else {
    // Spec 052 · every swipe down throws one sheet, a swipe up brings it back, the button does the same.
    await scrollInto(page, "[data-stack]", 0, 1500);
    const top = async () => (await pile()).findIndex(([seen]) => seen === "visible"), walk = [await top()];
    for (const by of [-h * 0.6, -h * 0.6, h * 0.6]) { await flick(page, 0, by); await wait(2000); walk.push(await top()); }
    await page.locator("[data-stack] [data-scene]:not([inert]) button").tap(); await wait(2000); walk.push(await top());
    await page.locator("[data-stack] [data-scene]:not([inert]) button").tap(); await wait(2400); walk.push(await top());
    check("home numbers 390: a swipe down turns the next number, a swipe up the one before, the button walks as well", walk.join() === "0,1,2,1,2,0", walk);
  }
  await scrollInto(page, "#pribehy", 0, 1200);
  check(`home windows ${w}: the skyline stands level when it arrives`, (await page.evaluate(() => [...document.querySelectorAll("#pribehy li, #pribehy li > a")].every((e) => !e.style.translate) && !document.querySelector("#pribehy").hasAttribute("data-rising"))));
  await scrollInto(page, "footer[data-head]", 0, 900);
  check(`home passages ${w}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
  const still = await open("/", w, h, { touch, reduced: true });
  check(`home passages ${w}: without motion they are not there`, await still.page.evaluate(() => [...document.querySelectorAll("[data-passage]")].length === 5 && [...document.querySelectorAll("[data-passage]")].every((e) => !e.querySelector("[data-sky]").checkVisibility()) && [...document.querySelectorAll("[data-person], #pribehy li")].every((e) => !e.style.translate)));
  await scrollInto(still.page, "[data-stack] [data-scene]:nth-child(3)", 0, 500);
  check(`home numbers ${w}: without motion the header takes the colour of every sheet`, (await still.page.evaluate(() => document.querySelector("header[data-film]").dataset.ground)) === "violet");
  await still.context.close();
}

/* Low windows: a small laptop with the bars of its browser, and phones on their side. The word never lies on the text under it, the header stays readable to the end, and a scene that stands shows nothing of the next one. */
for (const [w, h, touch] of [[1366, 657], [1280, 640], [844, 390, true], [667, 375, true]]) {
  const { context, page } = await open("/", w, h, { touch });
  await ready(page);
  const top = await page.evaluate(() => { const r = document.querySelector("#hero [data-film-copy]").getBoundingClientRect(); return { top: r.top, bottom: r.bottom, head: document.querySelector("header[data-film]").offsetHeight * 0.75, end: innerHeight }; });
  check(`low ${w}x${h}: the opening stands under the header and on the screen`, top.top >= top.head && top.bottom <= top.end, top);
  const over = [];
  for (const at of [0, 0.5, 1]) {
    await scrollInto(page, "#historie", at, 1300);
    const one = await page.evaluate(() => {
      const word = document.querySelector("#historie [data-fit]").firstElementChild.getBoundingClientRect(), stage = document.querySelector("#historie [data-stage]").getBoundingClientRect();
      const tops = [...document.querySelectorAll("#historie :is(strong, h3, p, li, button, a)")].filter((e) => !e.closest(".visually-hidden") && e.checkVisibility({ visibilityProperty: true }) && e.offsetWidth > 2).map((e) => e.getBoundingClientRect());
      return { word: Math.round(word.bottom), text: Math.round(Math.min(...tops.map((r) => r.top))), low: Math.round(Math.max(...tops.map((r) => r.bottom))), end: Math.round(stage.bottom) };
    });
    if (one.word > one.text + 4 || one.low > one.end) over.push([at, one]);
  }
  check(`low ${w}x${h}: the year and the question end above their text`, !over.length, over);
  await page.evaluate(() => scrollTo({ top: document.querySelector("#budoucnost").getBoundingClientRect().top + scrollY - innerHeight, behavior: "instant" }));
  await wait(700);
  const calm = await page.evaluate(() => { const host = document.querySelector('[data-passage="violet"]'); return [host.querySelector("[data-flying]").getBoundingClientRect().top - innerHeight, getComputedStyle(host.querySelector("[data-road]")).clipPath]; });
  check(`low ${w}x${h}: the pencil waits under the screen while the people stand`, calm[0] >= -4, calm);
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await wait(900);
  const end = await page.evaluate(() => { const z = (e) => +getComputedStyle(e).zIndex, bar = document.querySelector("header[data-film]"), ground = bar.nextElementSibling; return { bar: z(bar), ground: z(ground), footer: z(document.querySelector("footer[data-head]")), shown: getComputedStyle(ground).visibility, colour: bar.dataset.ground, clear: document.querySelector("footer[data-head]").getBoundingClientRect().top > bar.offsetHeight / 2 }; });
  check(`low ${w}x${h}: the closing name goes under the header`, end.bar > end.ground && end.ground > end.footer && end.shown === "visible" && (end.colour === "ink" || end.clear), end);
  await page.screenshot({ path: `${out}/nizke-${w}.png` });
  await context.close();
}

/* The round through all the photographs, 1 Jan 2027: no cut edge of a person stands free, no head is under the header, no name lies on another one. */
for (const [w, h] of [[390, 844], [360, 740], [375, 667], [360, 640], [320, 568], [768, 1024]]) {
  const { context, page } = await open("/", w, h, { touch: true });
  await scrollInto(page, '[data-scene="people"]', 0, 2400);
  const people = await page.evaluate(() => {
    const box = (e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return { left, top, right, bottom }; };
    const of = (name) => box(document.querySelector(`[data-person="${name}"] img`)), over = (front, back) => front.top < back.bottom - 20 && front.bottom >= back.bottom;
    const [teacher, pair, student, club, old] = ["ucitel", "dilna", "studentka", "u-reky", "deda"].map(of), names = [...document.querySelectorAll("[data-person] button span")].map(box);
    return {
      left: pair.left <= 0 && teacher.left <= 1 && over(teacher, pair) && over(student, pair) && student.left < teacher.right && Math.max(teacher.right, student.right) >= pair.right - 2,
      right: over(old, club) && old.left <= Math.max(club.left, 0) + (club.right - club.left) * 0.12 && old.right >= innerWidth - 1,
      names: names.flatMap((x, i) => names.slice(i + 1).filter((y) => x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top)).length,
      pair, teacher, student, club, old,
    };
  });
  check(`photographs ${w}: whoever stands in front covers the cut of the one behind`, people.left && people.right, people);
  check(`photographs ${w}: no name of a person lies on another`, !people.names, people.names);
  const crowd = await page.evaluate(async () => {
    scrollTo({ top: document.querySelectorAll("[data-stack] [data-snap]")[1].getBoundingClientRect().top + scrollY, behavior: "instant" });
    await new Promise((done) => setTimeout(done, 2400));
    const scene = document.querySelector("[data-stack] [data-crowded]"), people = [...scene.querySelectorAll("[data-crowd] img")].map((e) => e.getBoundingClientRect());
    return { top: Math.min(...people.map((r) => r.top)), bottom: Math.max(...people.map((r) => r.bottom)), words: scene.querySelector("p").getBoundingClientRect().bottom, button: scene.querySelector("button").getBoundingClientRect().top };
  });
  check(`photographs ${w}: the crowd stands between the sentence and the button`, crowd.top >= crowd.words - 2 && crowd.bottom <= crowd.button + 1, crowd);
  await context.close();
}
for (const [w, h] of [[390, 844], [360, 640], [844, 390], [667, 375]]) {
  const { context, page } = await open("/o-projektu", w, h, { touch: true }), side = w > h;
  await scrollInto(page, "#fact-title", 0, 200);
  await page.evaluate(() => { const scene = document.querySelector("#fact-title").closest("section"); scrollTo({ top: scene.getBoundingClientRect().top + scrollY, behavior: "instant" }); });
  await wait(900);
  const from = await page.evaluate(() => scrollY), moved = [];
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => document.querySelector("main button[data-side]").click());
    await wait(1400);
    const next = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return [Math.round(scrollY), Math.round(r.bottom), document.activeElement.textContent]; });
    if (Math.abs(next[0] - from) > 1 || next[1] > h || !/Další|Výsledek/.test(next[2])) moved.push(next);
    await page.evaluate(() => document.activeElement.click());
    await wait(1100);
  }
  check(`photographs ${w}x${h}: an answer does not move the page and its button is on the screen`, !moved.length, { from, moved });
  if (!side) {
    const gap = await page.evaluate(() => { const scene = document.querySelector("#fact-title").closest("section"), people = scene.querySelector("img").getBoundingClientRect(), floor = [...scene.querySelectorAll("button")].at(-1).closest("div").parentElement; return [people.bottom, ...[...scene.querySelectorAll("div")].map((e) => e.getBoundingClientRect()).filter((r) => r.bottom >= people.bottom + 20 && r.top > people.top + 50).map((r) => r.top), floor.tagName]; });
    check(`photographs ${w}: the people of the result stand on the floor`, gap.slice(1, -1).some((top) => Math.abs(top - gap[0]) <= 3), gap);
  }
  await context.close();
}
for (const [w, h] of [[844, 390], [667, 375], [932, 430]]) {
  const { context, page } = await open("/zapojte-se", w, h, { touch: true });
  const join = await page.evaluate(() => { const bar = document.querySelector("header[data-film]").getBoundingClientRect(), one = document.querySelector("main img").getBoundingClientRect(); return { head: one.top, bar: bar.height * 0.9, tall: one.height }; });
  check(`photographs ${w}x${h}: the head of the one who writes is under the header`, join.head >= join.bar && join.tall > 180, join);
  await page.goto(`${origin}/tvoje-era`);
  await wait(1800);
  const quiz = await page.evaluate(() => { const word = [...document.querySelectorAll("main h1 *")].map((e) => e.getBoundingClientRect().bottom), lead = [...document.querySelectorAll("main p")].filter((e) => e.checkVisibility() && !e.closest(".visually-hidden") && e.offsetWidth > 2).map((e) => e.getBoundingClientRect().top); return [Math.max(...word), Math.min(...lead)]; });
  check(`photographs ${w}x${h}: the name of the quiz ends above its text`, quiz[0] <= quiz[1] + 6, quiz);
  for (const id of ["philipp", "alar", "markus"]) {
    await page.goto(`${origin}/pribehy/${id}`);
    await page.waitForSelector("[data-tale][data-live]");
    await wait(500);
    const tale = await page.evaluate(() => {
      const cut = [], small = [];
      for (const part of document.querySelectorAll("[data-tale] section, [data-tale] article, [data-tale] [data-turn]")) {
        const { top } = part.getBoundingClientRect();
        for (const e of part.querySelectorAll("p, h1, h2, h3, button")) {
          if (!e.offsetWidth || e.closest("[aria-hidden=true], .visually-hidden")) continue;
          const r = e.getBoundingClientRect();
          if (r.top < top + innerHeight && r.bottom > top + innerHeight + 1) cut.push([e.textContent.slice(0, 30), Math.round(r.bottom - top - innerHeight)]);
          if (e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12.5) small.push(e.textContent.slice(0, 30));
        }
      }
      return { cut, small, aim: getComputedStyle(document.querySelector("[data-tale] video")).objectPosition };
    });
    check(`photographs ${w}x${h} ${id}: words are whole and can be read, the film keeps its heads`, !tale.cut.length && !tale.small.length && /^50% 0(px|%)$/.test(tale.aim), tale);
  }
  await context.close();
}
{
  const { context, page } = await open("/");
  const twice = await page.evaluate(() => {
    const all = [...document.querySelectorAll("main img")].map((e) => decodeURIComponent(e.getAttribute("src") ?? "").match(/placeholders\/[\w-]+/)?.[0]).filter(Boolean);
    return all.filter((one, i) => all.indexOf(one) !== i);
  });
  check("photographs: the homepage shows no photograph twice", !twice.length, twice);
  await context.close();
}

/* 1 Jan 2027, seen only in Safari: a button under the bar, and people cut at the waist with a strip of the ground under them. */
for (const path of ["/", "/o-projektu", "/40-let", "/pribehy/sergio"]) {
  const { context, page } = await open(path, 402, 714, { touch: true, bar: 40 });
  const stops = await page.evaluate(() => [...new Set([...document.querySelectorAll("[data-snap], [data-part], [class*=_stop]")].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)))].sort((a, b) => a - b)), under = [];
  for (const top of stops) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top); await wait(1500);
    under.push(...await page.evaluate(() => [...document.querySelectorAll("a, button, p, h1, h2, h3, input, [class*=enter]")].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).flatMap((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || r.right <= 0 || r.left >= innerWidth || r.height > innerHeight * 0.6 || r.top >= innerHeight - 3 || r.bottom <= innerHeight + 9) return [];
      const seen = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(2, (r.left + r.right) / 2)), (r.top + innerHeight) / 2);
      return seen && (e.contains(seen) || seen.contains(e)) ? [`${e.textContent.trim().slice(0, 30)} +${Math.round(r.bottom - innerHeight)}`] : [];
    })));
  }
  check(`bar of Safari ${path}: nothing to read or press ends under it`, stops.length > 1 && !under.length, { stops: stops.length, under });
  const floors = await page.evaluate(() => [...document.querySelectorAll(".floor")].map((e) => {
    const r = e.getBoundingClientRect(), scene = e.closest(".scene").getBoundingClientRect(), people = [...e.closest(".scene").querySelectorAll("img[src*=cut]")].map((i) => i.getBoundingClientRect().bottom);
    return r.width >= innerWidth && Math.abs(r.bottom - scene.bottom) <= 1 && people.length > 0 && Math.max(...people) > r.top + 4 && Math.max(...people) <= r.bottom + 1;
  }));
  const wanted = { "/": 1, "/o-projektu": 1 }[path] ?? 0;
  check(`bar of Safari ${path}: people cut at the waist stand behind a floor`, floors.length === wanted && floors.every(Boolean), floors);
  await context.close();
}

/* Jakub, 29 Dec 2026: a picture never lies over a word or a year. Where a page
 * comes to rest everything is stopped and photographed three times: as it is,
 * without its pictures, and without its words too. A pixel inside a letter has
 * to look the same with the pictures and without them. */
const freeze = () => {
  const real = window.requestAnimationFrame.bind(window), waiting = [];
  window.requestAnimationFrame = (run) => (window.__still ? (waiting.push(run), 0) : real(run));
  window.__stop = () => { window.__still = true; for (const a of document.getAnimations()) a.pause(); for (const v of document.querySelectorAll("video")) v.pause(); };
  window.__go = () => { window.__still = false; for (const a of document.getAnimations()) a.play(); for (const run of waiting.splice(0)) real(run); };
};
const covered = async (page) => {
  await page.evaluate(() => window.__stop()); await wait(120);
  const shot = async (css) => {
    await page.evaluate((text) => { (document.getElementById("qa-hide") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "qa-hide" }))).textContent = text; }, css);
    return sharp(await page.screenshot({ animations: "allow" })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  };
  const pictures = "main :is(img, video, canvas, [data-thing], [data-people], [data-passage], picture, svg:not(:has(text))) { visibility: hidden !important }";
  const all = await shot(""), bare = await shot(pictures), empty = await shot(`${pictures} main [data-fit] :is(*), main :is(p, h1, h2, h3, h4) { visibility: hidden !important }`);
  const boxes = await page.evaluate(() => { document.getElementById("qa-hide").textContent = ""; return [...document.querySelectorAll("main :is([data-fit], p, h3)")].filter((e) => !e.closest(".visually-hidden, [data-inside]") && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => { const r = e.getBoundingClientRect(); return [(e.dataset.fit ?? e.textContent).trim().slice(0, 30), r.left, r.top, r.right, r.bottom]; }); });
  await page.evaluate(() => window.__go());
  const { width: W, height: H } = all.info, far = (a, b, i, d) => Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > d;
  const word = (x, y) => far(bare, empty, (y * W + x) * 4, 40), bad = [];
  for (const [name, l, t, r, b] of boxes) {
    let inside = 0, under = 0;
    for (let y = Math.max(2, Math.ceil(t)); y < Math.min(H - 2, b); y++) for (let x = Math.max(2, Math.ceil(l)); x < Math.min(W - 2, r); x++) {
      if (!word(x, y) || !word(x - 2, y) || !word(x + 2, y) || !word(x, y - 2) || !word(x, y + 2)) continue;
      inside++;
      if (far(all, bare, (y * W + x) * 4, 60)) under++;
    }
    if (inside > 60 && under / inside > 0.01) bad.push([name, `${((under / inside) * 100).toFixed(1)} %`]);
  }
  return bad;
};
/* Where a story rests: once in each of its six parts. */
const taleRests = (page) => page.evaluate(() => {
  const tale = document.querySelector("[data-tale][data-live]"), hand = matchMedia("(max-width: 559px), (max-aspect-ratio: 1/1)").matches;
  return tale ? [0, 1, 2, 3, 4, 5].map((i) => Math.round(tale.getBoundingClientRect().top + scrollY + (i ? (hand ? i : 1.55 * i - 0.34) : 0) * tale.querySelector("[data-stage]").clientHeight)) : [];
});
const VIEWS = [[1440, 900], [1366, 657], [768, 1024, true], [390, 844, true], [844, 390, true]];
const RESTS = ["/", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu", "/pribehy/philipp", "/ochrana-osobnich-udaju", "/neexistuje"].flatMap((path) => VIEWS.map((view) => [path, ...view]));
for (const [path, w, h, touch] of RESTS) {
  const { context, page } = await open(path, w, h, { touch, init: freeze });
  if (path === "/") await ready(page);
  const tops = await page.evaluate((tale) => {
    const max = document.documentElement.scrollHeight - innerHeight, all = [...document.querySelectorAll("main :is([data-snap], .scene, [data-quote], [data-story-text] section, form fieldset)")].map((e) => e.getBoundingClientRect().top + scrollY).concat(tale);
    all.forEach((y, i) => { all[i] = Math.min(max, Math.round(y)); });
    all.sort((a, b) => a - b);
    return all.filter((y, i) => y >= 0 && (!i || y - all[i - 1] > 30));
  }, await taleRests(page));
  const over = [];
  const look = async (where) => { const bad = await covered(page); if (bad.length) { over.push([where, bad]); await page.screenshot({ path: `${out}/zakryto${path.replaceAll("/", "_")}-${w}-${where}.png` }); } };
  for (const y of tops.length ? tops : [0]) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y); await wait(1500);
    if (path === "/") await rest(page);
    // On a phone a part of a story opens in its own time (spec 047).
    await page.waitForFunction(() => [...document.querySelectorAll("[data-tale][data-live] [data-now]")].every((e) => !e.style.clipPath && [...e.querySelectorAll("[data-in]")].every((m) => !m.style.translate)), null, { timeout: 8000 }).catch(() => {});
    await look(y);
  }
  // What a phone shows after a tap instead of after a swipe.
  if (path === "/" && parted(w, h)) {
    await scrollInto(page, "[data-circle]", 1, 900); await page.locator("[data-circle] button").tap(); await wait(1500); await look("co-bylo-dal");
  }
  if (path === "/tvoje-era") {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await wait(400);
    await page.getByRole("button", { name: "Začít skládat" }).click(); await wait(1500);
    await look("otazka");
    for (let i = 0; i < 6; i++) { await page.locator("[data-step=ask] [data-answers] button, [data-step=ask] [class*=answers] button").first().click(); await wait(2300); }
    await look("vysledek");
  }
  check(`${path} ${w}x${h}: no picture lies over a word`, !over.length, over);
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
  const gaps = await page.evaluate(() => [...document.querySelectorAll("main ol > li:has([class*=view])")].filter((li) => { const r = li.getBoundingClientRect(), v = li.querySelector("[class*=view]").getBoundingClientRect(); return v.left > r.left + 1 || v.right < r.right - 1 || v.top > r.top + 1 || v.bottom < r.bottom - 1; }).length);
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
  check("windows: arrow keys open the next window", await page.evaluate(() => document.querySelectorAll("main ol > li")[2].hasAttribute("data-open") && document.activeElement.getAttribute("href") === "/pribehy/anne"));
  await page.keyboard.press("Enter"); await page.waitForURL("**/pribehy/anne"); await wait(1200);
  check("windows: Enter goes into the story", (await page.textContent("main h1")).includes("Anne"));
  await page.goBack(); await page.waitForURL(/pribehy$/); await wait(1500);
  check("windows: Back finds the wall closed and playing", await page.evaluate(() => !document.querySelector("li[data-open], [data-entering]")) && (await moving()) === 8, await moving());
  check("windows: console clean", !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/pribehy", 390, 844, { touch: true });
  await page.locator("main ol > li").nth(4).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: "instant" })); await wait(1300);
  check("feed: the story on screen plays alone, the count says where", (await page.evaluate(() => [...document.querySelectorAll("main ol video")].map((v) => +!v.paused).join(""))) === "00001000" && (await page.locator("main ol > li").nth(4).locator("[class*=count]").textContent()).startsWith("05 / 08"));
  await page.locator(windows).nth(4).tap(); await page.waitForURL("**/pribehy/rebecca", { timeout: 6000 }).catch(() => {});
  check("feed: one tap goes in", page.url().endsWith("/pribehy/rebecca"), page.url());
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
  await page.waitForURL("**/pribehy/juliane"); await wait(1800);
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
/* ---- Subpages in full colours (spec 037) ---- */
const at = async (page, selector, k = 0, ms = 900) => { await page.evaluate(([q, k]) => scrollTo({ top: document.querySelector(q).getBoundingClientRect().top + scrollY + k * innerHeight, behavior: "instant" }), [selector, k]); await wait(ms); };
/* Words and controls stand on the screen, under the header and not on the giant letters or on each other. */
const clear = (page, scene, words) => page.evaluate(([q, list]) => {
  const root = document.querySelector(q), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom, bad = [];
  const shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const text = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const own = [...root.querySelectorAll(list)].filter((e) => shown(e) && !e.closest(".visually-hidden") && e.textContent.trim()).map((e) => ({ e, name: e.textContent.trim().slice(0, 22), r: e.matches("button, .pill") ? e.getBoundingClientRect() : text(e) })).filter(({ r }) => r.width > 2);
  const giant = [...root.querySelectorAll("[data-fit]")].filter((e) => shown(e) && e.clientWidth).map((e) => ({ e, name: e.dataset.fit, r: e.firstElementChild.getBoundingClientRect() }));
  own.forEach((a, i) => {
    if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.top < head - 1 || a.r.bottom > innerHeight + 1) bad.push([a.name, "outside", Math.round(a.r.left), Math.round(a.r.top), Math.round(a.r.right), Math.round(a.r.bottom)]);
    const hit = (b, room) => Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > room;
    own.slice(i + 1).forEach((b) => { if (!a.e.contains(b.e) && !b.e.contains(a.e) && hit(b, 3)) bad.push([a.name, b.name]); });
    giant.forEach((b) => { if (!a.e.contains(b.e) && hit(b, 8)) bad.push([a.name, "on", b.name]); });
  });
  giant.forEach(({ name, r }) => { if (r.top < head - r.height * 0.1 || r.bottom > innerHeight + r.height * 0.04) bad.push([name, "cut", Math.round(r.top), Math.round(r.bottom)]); });
  return bad;
}, [scene, words]);
const NEXT = 'nav[aria-label="Další stránka"]';

/* Spec 044: a story in five words, six parts of one screen each. */
const part = async (page, i, ms = 1500) => {
  await page.evaluate((k) => {
    const host = document.querySelector("[data-tale]"), one = host.querySelector(`[data-part="${k}"]`);
    if (!host.hasAttribute("data-live")) return scrollTo({ top: one.getBoundingClientRect().top + scrollY, behavior: "instant" });
    const hand = matchMedia("(max-width: 559px), (max-aspect-ratio: 1/1)").matches;
    scrollTo({ top: host.getBoundingClientRect().top + scrollY + (k ? (hand ? k : 1.55 * k - 0.34) : 0) * host.querySelector("[data-stage]").clientHeight, behavior: "instant" });
  }, i);
  // A phone opens the word in its own time (spec 047), longer on a busy machine.
  await page.waitForFunction((k) => { const one = document.querySelector(`[data-part="${k}"]`); return !document.querySelector("[data-tale][data-live]") || (one.hasAttribute("data-now") && !one.style.clipPath); }, i, { timeout: 8000 }).catch(() => {});
  await wait(ms);
};
for (const id of STORIES) for (const [w, h, touch] of ["sergio", "alar"].includes(id) ? SIZES : [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open(`/pribehy/${id}`, w, h, { touch }), name = `story ${id} ${w}x${h}`, wrong = [];
  await page.waitForSelector("[data-tale][data-live]"); await wait(600);
  const toyAt = await toyPart(page);
  for (let i = 0; i < 6; i++) {
    await part(page, i, i === 4 ? 2200 : 1500);
    const scene = `[data-part="${i}"]`, bad = await clear(page, scene, i === toyAt ? "h2, [data-story-play] p:not([data-toy] *), [data-story-play] .pill" : "h1, h2, p, li a, .pill");
    const state = await page.evaluate(([k, toyAt]) => {
      const box = (e) => e.getBoundingClientRect(), one = document.querySelector(`[data-part="${k}"]`), stage = document.querySelector("[data-tale] [data-stage]"), word = one.querySelector("[data-word]");
      const toy = k === toyAt ? box(one.querySelector("[data-toy]")) : null, said = k === toyAt ? [...one.querySelectorAll("h2, [data-story-play] p:not([data-toy] *), .pill")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }) : [];
      return {
        now: one.hasAttribute("data-now"), whole: !one.style.clipPath, head: document.querySelector("header[data-film]").dataset.ground === stage.dataset.head,
        giant: [...document.querySelectorAll("[data-giant]")].every((e) => getComputedStyle(e).visibility === "hidden"),
        word: k === 5 || (box(word).right <= innerWidth + 1 && box(word).left >= -1), still: [...one.querySelectorAll("[data-in]")].every((e) => !e.style.translate),
        toy: !toy || (toy.left >= -1 && toy.right <= innerWidth + 1 && toy.bottom <= innerHeight + 1 && toy.width > 120 && toy.height > 80 && said.every((r) => r.right <= toy.left + 2 || r.left >= toy.right - 2 || r.bottom <= toy.top + 4 || r.top >= toy.bottom - 4)),
      };
    }, [i, toyAt]);
    if (bad.length || Object.values(state).includes(false)) wrong.push([i, bad, state]);
    if (deep(w) || w === 320) await page.screenshot({ path: `${out}/pribeh-${id}-${w}-${i}.png` });
    if (deep(w) && ["sergio", "markus"].includes(id)) await a11y(page, `${name} part ${i}`);
  }
  check(`${name}: six parts, each stands whole with its words clear and the header in its colour`, !wrong.length, wrong);
  await page.evaluate(() => scrollTo({ top: document.querySelector("[data-next-story]").getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" })); await wait(900);
  const open2 = await page.evaluate(() => getComputedStyle(document.querySelector("[data-next-story]")).getPropertyValue("--p"));
  check(`${name}: the next window opens fully, no overflow, console clean`, +open2 > 0.99 && (await overflow(page)) <= 0 && !errors.length, { open2, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy/sergio");
  await page.waitForSelector("[data-tale][data-live]"); await wait(600);
  const where = () => page.evaluate(() => +document.querySelector("[data-tale] [data-now]").dataset.part);
  await page.focus('[data-part="2"] .pill'); await wait(1600);
  const walked = [await where()];
  await part(page, 5);
  for (const k of [3, 0]) { await page.locator(`[data-part="5"] a[data-to="${k}"]`).focus(); await wait(300); await page.keyboard.press("Enter"); await wait(2600); walked.push(await where()); await part(page, 5); }
  check("story: the keyboard opens the part it reaches, the five words lead back", walked.join() === "2,3,0", walked);
  // Half way the tile of the word has grown and the word itself flies across the screen.
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.6, behavior: "instant" })); await wait(900);
  check("story: between two parts the word opens the next one", await page.evaluate(() => { const one = document.querySelector('[data-part="1"]'), word = one.querySelector("[data-giant]"); return one.style.clipPath.startsWith("polygon") && getComputedStyle(word).visibility === "visible" && word.getBoundingClientRect().width > innerWidth * 0.5; }));
  await at(page, "[data-next-story]", 0, 1500);
  await page.locator("[data-next-story] a").click(); await page.waitForURL("**/pribehy/philipp", { timeout: 8000 }); await wait(1800);
  const state = await page.evaluate(() => { const m = [...document.querySelectorAll("main")].find((e) => e.checkVisibility()); return { y: scrollY, h1: m.querySelector("h1").textContent, plays: !m.querySelector("[data-story-film] video").paused }; });
  check("story: the next window leads to the top of the next story, full screen", state.y < 4 && state.h1.includes("Philipp") && state.plays && !errors.length, { ...state, errors });
  await page.goBack(); await page.waitForURL("**/pribehy/sergio"); await wait(1500);
  check("story: Back works", !errors.length && (await page.locator("main:visible h1").textContent()).includes("Sergio"), errors);
  await context.close();
}
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/pribehy/sergio", w, h, { touch, reduced: true });
  await wait(800);
  const still = await page.evaluate(() => {
    const parts = [...document.querySelectorAll("[data-part]")].map((e) => [e, e.getBoundingClientRect()]);
    return { live: !document.querySelector("[data-tale]").hasAttribute("data-live"), below: parts.every(([, r], i) => !i || r.top >= parts[i - 1][1].bottom - 1), whole: parts.every(([e]) => getComputedStyle(e).clipPath === "none"), films: [...document.querySelectorAll("main video")].every((v) => v.paused) };
  });
  check(`story reduced ${w}: six parts under each other, nothing moves`, Object.values(still).every(Boolean) && (await overflow(page)) <= 0 && !errors.length, { still, errors });
  await context.close();
}

/* Spec 044: the hard part of every story is something to do. It ends by a hand, by a finger,
   and by "Ukaž mi to" from the keyboard, with and without motion. */
async function play(page, id) {
  const m = page.mouse, toy = page.locator("[data-toy]"), b = await toy.boundingBox(), at = (x, y) => [b.x + b.width * x, b.y + b.height * y];
  const done = () => page.evaluate(() => document.querySelector("[data-story-play]").hasAttribute("data-done"));
  const hold = async (most) => { await m.move(...at(0.5, 0.5)); await m.down(); for (let i = 0; i < most / 200 && !(await done()); i++) await wait(200); await m.up(); };
  if (id === "sergio" || id === "veronika") for (const word of await toy.locator("button").all()) { await word.click(); await wait(120); }
  if (id === "anne") for (let i = 0; i < 8; i++) { await toy.locator("button").nth(i).click(); await wait(80); }
  if (id === "alar" || id === "markus") await hold(9000);
  if (id === "rebecca") await m.click(...at(0.5, 0.3)); // one touch, whenever it comes
  if (id === "philipp") {
    await m.move(...at(0.1, 0.5)); await m.down();
    for (let k = 0; k < 18 && !(await done()); k++) for (let i = 0; i <= 24; i++) { await m.move(...at(k % 2 ? 0.97 - i * 0.036 : 0.1 + i * 0.036, 0.5)); await wait(20); }
    await m.up();
  }
  if (id === "juliane") { await m.move(...at(0.1, 0.16)); await m.down(); for (let i = 0; i < 9 && !(await done()); i++) { await m.move(...at([0.16, 0.5, 0.84][i % 3], [0.16, 0.5, 0.84][Math.floor(i / 3)]), { steps: 4 }); await wait(260); } await m.up(); }
  await wait(500);
  return done();
}
for (const id of STORIES) {
  await Promise.all([[1440, 900], [390, 844, true], [844, 390, true], [1440, 900, false, true]].map(async ([w, h, touch, reduced]) => {
    const name = `toy ${id} ${w}${reduced ? " still" : ""}`, { context, page, errors } = await open(`/pribehy/${id}`, w, h, { touch, reduced });
    await wait(700); await part(page, await toyPart(page), 1700);
    const state = () => page.evaluate(() => { const e = document.querySelector("[data-story-play]"); return { done: e.hasAttribute("data-done"), said: e.querySelector("[data-say]").textContent, button: e.querySelector(".pill").textContent }; });
    const first = await state(), pill = page.locator("[data-story-play] .pill");
    if (!reduced) {
      const ends = await play(page, id), last = await state();
      check(`${name}: ends by ${touch ? "a finger" : "a hand"} and says why`, ends && last.said !== first.said && last.button === "Ještě jednou", { ends, ...last });
      if (w === 1440) await a11y(page, name);
      await page.screenshot({ path: `${out}/hracka-${id}-${w}.png` });
      await pill.click(); await wait(500);
      check(`${name}: starts again`, !(await state()).done, await state());
    }
    await pill.focus(); await page.keyboard.press("Enter"); await wait(5200);
    const shown = await state();
    check(`${name}: "Ukaž mi to" finishes it from the keyboard`, shown.done && (await pill.evaluate((e) => e === document.activeElement)), shown);
    check(`${name}: nothing sticks out, no errors`, (await overflow(page)) <= 0 && !errors.length, [await overflow(page), errors]);
    await context.close();
  }));
}

/* 40 let v pohybu: eight scenes, you walk through each year. */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/40-let", w, h, { touch }), problems = [];
  for (let k = 0; k < 8; k++) {
    await page.evaluate((k) => { const host = document.querySelector("[data-stage]").parentElement; scrollTo({ top: host.offsetTop + (k * (host.offsetHeight - innerHeight)) / 7, behavior: "instant" }); }, k); await wait(1300);
    const gate = await page.evaluate((k) => { const all = [...document.querySelectorAll("[data-gate]")], one = all[k]; one.dataset.now = ""; all.forEach((e, i) => i !== k && delete e.dataset.now); return { inert: one.inert, tone: one.dataset.ground, head: document.querySelector("[data-stage]").dataset.head }; }, k);
    const bad = [...(await lines(page, "[data-now]")), ...(await clear(page, "[data-now]", "[data-words] :is(h2, p), [data-words] .pill"))];
    if (bad.length || gate.inert || gate.tone !== gate.head) problems.push({ k, ...gate, bad });
    if (k === 0 || k === 3) await page.screenshot({ path: `${out}/brana-${w}-${k}.png` });
    if (k === 3 && deep(w)) await a11y(page, `years ${w}`);
  }
  check(`years ${w}x${h}: every year stands whole, its words clear of it`, !problems.length, problems);
  check(`years ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
{
  const { context, page, errors } = await open("/40-let");
  await page.getByRole("button", { name: "Vejít do roku 1987" }).click({ position: { x: 200, y: 100 } }); await wait(2200);
  check("years: a click on the letters walks to 1987", await page.evaluate(() => !document.querySelector('[data-gate="1987"]').inert && document.querySelector("[data-stage]").dataset.head === document.querySelector('[data-gate="1987"]').dataset.ground));
  check("years: an archive photo says where, when and who took it", /30\.\s*června 1987.*Schambeck/.test(await page.textContent('[data-gate="1987"]')));
  check("years: console clean", !errors.length, errors);
  await context.close();
}

/* The end of every page is the start of the next one. */
for (const [from, to] of [["/40-let", "/pribehy"], ["/pribehy", "/tvoje-era"], ["/tvoje-era", "/zapojte-se"], ["/zapojte-se", "/o-projektu"], ["/o-projektu", "/40-let"]]) for (const [w, h, touch] of [[1440, 900], [1366, 657], [844, 390, true], [390, 844, true], [320, 568, true]]) {
  const { context, page, errors } = await open(from, w, h, { touch }), name = `end of ${from} ${w}x${h}`;
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await wait(700);
  await at(page, NEXT, 0, 1300);
  const bad = await lines(page, NEXT), cut = await tidy(page, NEXT);
  const scene = await page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(), p = document.querySelector(`${q} .pill`).getBoundingClientRect(), f = document.querySelector(`${q} [data-people] img`), drawn = document.querySelector(`${q} [data-people] svg`); return { fills: Math.abs(r.top) < 2 && r.bottom >= innerHeight - 1, pill: p.left >= 0 && p.right <= innerWidth && p.bottom <= innerHeight, people: f ? f.complete && f.naturalWidth > 0 : drawn?.getBoundingClientRect().height > 100 }; }, NEXT);
  check(`${name}: the next name fills the screen, its people stand there`, !bad.length && !cut.length && Object.values(scene).every(Boolean), { bad, cut, ...scene });
  check(`${name}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  if (deep(w)) { await page.screenshot({ path: `${out}/konec${from.replaceAll("/", "_")}-${w}.png` }); await a11y(page, name); }
  await page.locator(`${NEXT} a`).click({ position: { x: w / 3, y: h / 3 } });
  await page.waitForURL("**" + to, { timeout: 9000 }).catch(() => {}); await wait(1500);
  check(`${name}: a tap goes on to ${to}, at its top`, new URL(page.url()).pathname === to && (await page.evaluate(() => scrollY)) < 4, page.url());
  await context.close();
}

/* Every page ends with the name from edge to edge, links for a finger and two marks that stand on the dark as they are. */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/ochrana-osobnich-udaju", w, h, { touch });
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await wait(1300);
  const end = await page.evaluate(() => {
    const foot = document.querySelector("footer[data-head]"), clear = (e) => ["rgba(0, 0, 0, 0)", "transparent"].includes(getComputedStyle(e).backgroundColor);
    return { links: [...foot.querySelectorAll("nav a")].every((a) => a.getBoundingClientRect().height >= 44), old: foot.querySelectorAll('a[href="/credits"], a[href="/placeholders"]').length, marks: [...foot.querySelectorAll("img")].length === 2 && [...foot.querySelectorAll("img")].every((e) => e.naturalWidth && clear(e) && clear(e.parentElement)) };
  });
  const bad = (await lines(page, "footer[data-head]")).filter((b) => !b.includes("under the header") || b.length > 7);
  check(`footer ${w}x${h}: the name, the links and two marks without a white field`, end.links && !end.old && end.marks && !bad.length, { end, bad });
  check(`footer ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}

/* ---- O výročí: through forty, fact or error, who stands behind it ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/o-projektu", w, h, { touch }), game = 'section[aria-labelledby="fact-title"]', who = 'section[aria-labelledby="who-title"]';
  const height = await page.evaluate(() => document.querySelector("main section").offsetHeight);
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), height - h); await wait(1500);
  const end = await page.evaluate(() => ({ veil: +getComputedStyle(document.querySelector("[data-veil]")).opacity, words: +getComputedStyle(document.querySelector("[data-words]")).opacity }));
  const bad = await clear(page, "[data-words]", "p");
  check(`about ${w}x${h}: the flight through forty ends on the film and its words`, end.veil < 0.05 && end.words > 0.95 && !bad.length, { ...end, bad });
  await at(page, game, 0, 900);
  const card = await page.locator(`${game} [class*=_card]`).boundingBox();
  check(`about ${w}x${h}: the statement stands whole on the screen`, card.x >= 0 && card.x + card.width <= w && card.y >= 0 && card.y + card.height <= h, card);
  if (deep(w)) { await page.screenshot({ path: `${out}/fakt-${w}.png` }); await a11y(page, `facts ${w}`); }
  // The first one is thrown, the others are answered by the side.
  await page.mouse.move(card.x + card.width / 2, card.y + 60); await page.mouse.down(); await page.mouse.move(card.x + card.width / 2 - w * 0.2, card.y + 60, { steps: 7 }); await page.mouse.up(); await wait(1100);
  const why = await clear(page, `${game} [aria-live]`, "p, button, a");
  check(`about ${w}x${h}: a throw to the left says Fakt, the reason stands clear`, (await page.locator(`${game} [data-fit="Ano, fakt"]`).count()) === 1 && !why.length, why);
  if (deep(w)) await a11y(page, `fact answered ${w}`);
  for (let k = 0; k < 5; k++) {
    await page.getByRole("button", { name: "Další", exact: true }).click(); await wait(450);
    if (!k) check(`about ${w}x${h}: the keyboard goes on from the next statement`, await page.evaluate(() => document.activeElement.id === "fact-title"));
    await page.locator('[data-side="omyl"]').focus(); await page.keyboard.press("Enter"); await wait(1150);
  }
  await page.getByRole("button", { name: "Výsledek" }).click(); await wait(700);
  const score = await clear(page, game, "p, button, a");
  check(`about ${w}x${h}: the score counts and stands clear`, (await page.locator(`${game} [data-fit="3 ze 6"]`).count()) === 1 && !score.length, score);
  await at(page, who, 0, 900);
  const makers = await page.evaluate((q) => { const host = document.querySelector(q), all = [...host.querySelectorAll("li a, .pill")].map((e) => e.getBoundingClientRect()), people = host.querySelector("[data-people] img"); return { links: all.length === 3 && all.every((r) => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44), people: people.naturalWidth > 0, marks: [...host.querySelectorAll("[data-mark] img")].every((e) => e.naturalWidth) }; }, who), untidy = await tidy(page, who);
  check(`about ${w}x${h}: who stands behind it, two links and a way to write`, Object.values(makers).every(Boolean) && !untidy.length, { ...makers, untidy });
  if (deep(w)) { await page.screenshot({ path: `${out}/kdo-stoji-${w}.png` }); await a11y(page, `makers ${w}`); }
  check(`about ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}

/* ---- Quiz: the suitcase ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/tvoje-era", w, h, { touch }), quiz = "main [data-step]";
  let bad = [...(await lines(page, quiz)), ...(await clear(page, quiz, "p, button"))];
  check(`quiz ${w}x${h}: intro is clear`, !bad.length, bad);
  const figure = () => page.evaluate(() => document.querySelector("[data-sheet] svg:nth-of-type(3)")?.innerHTML), before = await figure();
  await wait(5600);
  check(`quiz ${w}x${h}: the figure keeps turning into someone else`, before && before !== (await figure()));
  await page.getByRole("button", { name: "Začít skládat" }).click(); await wait(1300);
  const problems = [];
  for (let n = 0; n < 6; n++) {
    bad = [...(await lines(page, quiz)), ...(await clear(page, quiz, "p > *, [data-answer] > :last-child"))];
    const fit = await page.evaluate(() => [...document.querySelectorAll("[data-answer]")].map((b) => { const r = b.getBoundingClientRect(), say = b.lastElementChild; return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.height >= 44 && say.scrollHeight <= say.clientHeight + 2; }));
    if (bad.length || fit.length !== 4 || fit.includes(false)) problems.push({ n, bad, fit });
    if (n === 2) { await page.screenshot({ path: `${out}/kviz-${w}-otazka.png` }); if (deep(w)) await a11y(page, `quiz question ${w}`); }
    await page.locator("[data-answer]").nth(n % 4).click(); await wait(1900);
  }
  check(`quiz ${w}x${h}: every question fits`, !problems.length, problems);
  check(`quiz ${w}x${h}: ends with a focused result`, await page.evaluate(() => document.activeElement.tagName === "H1" && document.activeElement.textContent.startsWith("Jsi")));
  const cut = [];
  for (const type of TYPES) {
    await page.evaluate((t) => { __quiz.finish(t); }, type); await wait(1300);
    const over = [...(await lines(page, quiz)), ...(await clear(page, quiz, "p, button"))];
    if (over.length) cut.push([type, over]);
    if (type === "kuchyn") { await page.screenshot({ path: `${out}/kviz-${w}-vysledek.png` }); if (deep(w)) await a11y(page, `quiz result ${w}`); }
  }
  check(`quiz ${w}x${h}: every result fits`, !cut.length, cut);
  check(`quiz ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
{
  const { context, page } = await open("/tvoje-era");
  const count = () => page.textContent("[data-count]"), pieces = () => page.locator("[data-sheet] svg").count();
  await page.getByRole("button", { name: "Začít skládat" }).focus(); await page.keyboard.press("Enter"); await wait(1300);
  check("quiz: starts with an empty figure", (await count()) === "1 ze 6" && (await pieces()) === 1, await pieces());
  await page.locator("[data-answer]").nth(1).focus(); await page.keyboard.press("Enter"); await wait(1700);
  check("quiz: Enter packs the piece", (await count()) === "2 ze 6" && (await pieces()) === 2, [await count(), await pieces()]);
  await page.getByRole("button", { name: "Zpět" }).click(); await wait(1200);
  check("quiz: back takes the piece out and keeps the answer", (await pieces()) === 1 && (await page.locator('[data-answer][aria-pressed="true"]').count()) === 1, await pieces());
  const grab = async (i, dx, dy) => { const b = await page.locator("[data-art]").nth(i).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up(); };
  await grab(2, 60, -240); await wait(1900);
  check("quiz: a throw packs the piece", (await count()) === "2 ze 6", await count());
  await grab(0, 70, 12); await wait(900);
  check("quiz: a small move lets the piece fall back", (await count()) === "2 ze 6" && (await page.evaluate(() => document.querySelector("[data-art]").style.transform === "")), await count());
  await page.locator("[data-answer]").nth(3).dblclick(); await wait(2100);
  check("quiz: a double click answers once", (await count()) === "3 ze 6", await count());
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
  const cdp = await context.newCDPSession(page), send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const b = await page.locator("[data-art]").nth(0).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await send("touchStart", [{ x, y }]);
  for (const k of [0.1, 0.3, 0.6, 1]) { await send("touchMove", [{ x: x + 50 * k, y: y - 190 * k }]); await wait(30); }
  await send("touchEnd", []); await wait(1900);
  check("quiz: a finger throws the piece in", (await page.textContent("[data-count]")) === "2 ze 6", await page.textContent("[data-count]"));
  await page.locator("[data-answer]").nth(1).tap(); await wait(1900);
  check("quiz: a tap answers after a throw", (await page.textContent("[data-count]")) === "3 ze 6", await page.textContent("[data-count]"));
  await context.close();
}

/* ---- Form (mocked server) ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/zapojte-se", w, h, { touch }), first = "main form > div:first-child", bad = [];
  for (const path of ["pribeh", "vyjet", "organizace"]) {
    await page.check(`input[value=${path}]`, { force: true }); await wait(1100);
    const now = [...(await lines(page, first)), ...(await clear(page, first, "label > span"))];
    if (now.length) bad.push([path, now]);
    if (deep(w)) await a11y(page, `form ${path} ${w}`);
  }
  check(`form ${w}x${h}: each path opens with a whole title`, !bad.length, bad);
  check(`form ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
for (const [w, h, touch, reduced] of [[1440, 900], [844, 390, true], [390, 844, true], [1440, 900, false, true]]) {
  const name = `form ${w}${reduced ? " reduced" : ""}`;
  const { context, page, errors } = await open("/zapojte-se", w, h, { touch, reduced });
  const before = posts;
  await page.click(submit); await wait(300);
  check(`${name}: an empty form names its first error`, await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return e.name === "to" && Boolean(document.getElementById(e.getAttribute("aria-describedby"))) && r.top >= document.querySelector("header[data-film]").getBoundingClientRect().bottom - 1 && r.bottom <= innerHeight; }), await page.evaluate(() => [document.activeElement.name, document.activeElement.getBoundingClientRect().top]));
  for (const [field, value] of Object.entries({ from: "Ostrava", name: "Testovací jméno", email: "test@example.test", to: "Reykjavík", year: "1970", story: "Dnes vedu tandemy pro nové studenty." })) await page.fill(`[name=${field}]`, value);
  await page.check("[name=privacyConsent]");
  const giant = await page.evaluate(() => [...document.querySelectorAll("[data-town] [data-fit]")].map((e) => e.dataset.fit));
  check(`${name}: the towns are written in giant letters`, giant.join() === "Ostrava,Reykjavík", giant);
  await page.click(submit); await wait(300);
  check(`${name}: an impossible year is refused`, (await page.evaluate(() => document.activeElement.name)) === "year" && posts === before);
  await page.fill("[name=year]", "2019");
  // A refused record must not disappear.
  await page.route("**/api/kontakty", (route) => route.fulfill({ status: 500, json: {} }), { times: 1 });
  await page.click(submit); await wait(900);
  check(`${name}: a server error keeps the text`, (await page.locator("main [role=alert]").count()) === 1 && (await page.inputValue("[name=story]")).startsWith("Dnes"));
  await page.screenshot({ path: `${out}/${name.replaceAll(" ", "-")}.png` });
  if (deep(w) && !reduced) await a11y(page, name);
  await page.click(submit);
  await page.getByRole("heading", { name: "Děkujeme za příběh." }).waitFor({ timeout: 9000 });
  await wait(1300);
  check(`${name}: sent exactly once`, posts === before + 1, posts - before);
  check(`${name}: says what really happened`, (await page.locator("main").innerText()).includes("Nikam se neposílá"));
  const thanks = [...(await lines(page, "main section[aria-live]")), ...(await clear(page, "main section[aria-live]", "p, a, button"))];
  check(`${name}: the thanks stand clear at the top of the page`, !thanks.length && (await page.evaluate(() => scrollY)) < 4, thanks);
  if (deep(w) && !reduced) await a11y(page, `${name} sent`);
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
    // Jakub 17. 12. (second pass): six places in one list, one button, no numbers, one colour.
    const links = [...d.querySelectorAll("a, button")];
    return { fit: links.map((a) => a.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth && r.height >= 24 && r.bottom <= d.scrollHeight), places: d.querySelectorAll("nav li a").length, links: d.querySelectorAll("a").length, current: d.querySelectorAll("[aria-current=page]").length, digits: /\d/.test(d.querySelector("nav").textContent.replace(/40 let/g, "")), over: d.scrollWidth - d.clientWidth, ringed: d.querySelector(":focus-visible") !== null };
  });
  check(`menu ${w}: six places, one button, one current, no numbers, nothing ringed on open, everything fits`, menu.fit && menu.places === 6 && menu.links === 7 && menu.current === 1 && !menu.digits && menu.over <= 0 && !menu.ringed, menu);
  await page.screenshot({ path: `${out}/menu-${w}.png` });
  if (deep(w)) await a11y(page, `menu ${w}`);
  // Spec 045: the place under the hand (a pointer, or the keyboard) gives the menu its colour and its people.
  const seen = [], links = page.locator("#chapter-menu nav a");
  for (let k = 0; k < 7; k++) {
    if (touch) await links.nth(k).focus(); else if (k % 2) { await links.nth(k).focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab"); } else await links.nth(k).hover();
    await wait(900);
    seen.push(await page.evaluate(() => { const d = document.getElementById("chapter-menu"), man = d.querySelector("img[data-on]"), r = man?.getBoundingClientRect(); return { ground: d.querySelector("[data-ground]:not(i)")?.dataset.ground ?? d.querySelector("[data-ground]").dataset.ground, people: man?.src.match(/cut%2F([a-z-]+)|cut\/([a-z-]+)/)?.slice(1).find(Boolean), there: Boolean(man?.naturalWidth && r.height > 80 && r.top < innerHeight - 40) }; }));
  }
  check(`menu ${w}: every place opens its colour and its people`, new Set(seen.map((s) => s.ground)).size === 7 && new Set(seen.map((s) => s.people)).size === 7 && (w === 320 || seen.every((s) => s.there)), seen);
  await page.keyboard.press("Escape"); await wait(400);
  check(`menu ${w}: Escape returns focus`, await page.evaluate(() => !document.getElementById("chapter-menu").open && document.activeElement.getAttribute("aria-controls") === "chapter-menu"));
  await context.close();
}
// A chapter of the homepage: it is set behind the colour of the menu, then the menu leaves. (Safari dropped a smooth scroll here.)
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  for (const id of ["cisla", "mapa"]) {
    await page.click("[aria-controls=chapter-menu]"); await wait(800);
    await page.click(`#chapter-menu a[href="#${id}"]`); await wait(2000);
    const at = await page.evaluate((id) => ({ top: Math.round(document.getElementById(id).getBoundingClientRect().top), open: document.getElementById("chapter-menu").open, hash: location.hash }), id);
    check(`menu ${w}: ${id} opens where it starts`, Math.abs(at.top) <= 4 && !at.open && at.hash === "#" + id, at);
  }
  check(`menu ${w}: console clean after the jumps`, !errors.length, errors);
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
  for (const [i, id] of [[3, "alar"], [4, "rebecca"]]) {
    await page.locator(windows).nth(i).hover();
    check(`sound: the open window plays ${id}`, await heard(id), await page.evaluate(() => window.__sound()));
  }
  await wait(900); await page.locator(windows).nth(4).click(); await page.waitForURL("**/pribehy/rebecca"); await wait(800);
  check("sound: the place stays through the door", await heard("rebecca"), await page.evaluate(() => window.__sound()));
  // Jakub, 2 Dec 2026: the story sounds only with its opening film.
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.6, behavior: "instant" })); await wait(900);
  check("sound: quiet once the opening film scrolls away", await heard(null), await page.evaluate(() => window.__sound()));
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await wait(900);
  check("sound: back with the film at the top", await heard("rebecca"), await page.evaluate(() => window.__sound()));
  await page.click('header a[href="/40-let"]'); await page.waitForURL("**/40-let"); await wait(2500);
  check("sound: history is silent, with no switch", (await heard(null)) && (await button.count()) === 0, await page.evaluate(() => window.__sound()));
  check("sound: one audio context for the whole visit", (await page.evaluate(() => window.__audio.length)) === 1);
  await page.click('header a[href="/pribehy"]'); await page.waitForURL("**/pribehy"); await wait(1500);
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
for (const path of ["/", "/pribehy", "/pribehy/sergio", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"]) {
  const { context, page, errors } = await open(path, 390, 844, { touch: true, reduced: true });
  check(`reduced ${path}: no film plays`, (await page.evaluate(() => [...document.querySelectorAll("main video")].filter((v) => !v.paused).length)) === 0);
  if (path === "/40-let") check("reduced years: the years stand under each other, each can be read", await page.evaluate(() => { const all = [...document.querySelectorAll("[data-gate]")]; return all.length === 8 && all.every((e, i) => !e.inert && getComputedStyle(e).opacity === "1" && (!i || e.getBoundingClientRect().top >= all[i - 1].getBoundingClientRect().bottom - 1)); }));
  if (path === "/tvoje-era") {
    await page.getByRole("button", { name: "Začít skládat" }).click(); await page.locator("[data-answer]").first().click(); await wait(250);
    check("reduced quiz: answers at once", (await page.textContent("[data-count]")) === "2 ze 6");
  }
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? a.transitionProperty));
  check(`reduced ${path}: nothing keeps moving, console clean`, !running.length && !errors.length, [running, errors]);
  await context.close();
}
/* A direct link to a section lands on it although the scenes above grow after the jump. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const off = [];
  for (const id of ["pribehy", "historie", "mapa", "cisla", "budoucnost"]) {
    const { context, page } = await open("/#" + id, w, h, { touch });
    const top = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), id);
    if (Math.abs(top) > 2) off.push([id, top]);
    await context.close();
  }
  check(`home ${w}: a direct link lands on its section`, !off.length, off);
}
/* 40 let: the train window grows to the whole screen before the road to 1987 opens in it. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [844, 390, true]]) {
  const { context, page, errors } = await open("/40-let", w, h, { touch });
  const walk = await page.evaluate(async () => {
    const host = document.querySelector("[data-stage]").parentElement, film = document.querySelector('[data-film="vlak"]'), seen = { runs: !film.querySelector("video").paused, start: +(film.style.getPropertyValue("--go") || 0), most: 0, head: "", cut: 0 };
    document.head.appendChild(document.createElement("style")).textContent = "html{scroll-snap-type:none!important}";
    for (let i = 0; i <= 90; i++) {
      scrollTo({ top: host.offsetTop + ((host.offsetHeight - innerHeight) / 7) * (i / 90), behavior: "instant" }); await new Promise(requestAnimationFrame);
      const go = +film.style.getPropertyValue("--go");
      if (go >= seen.most) { seen.most = go; if (go > 0.99) seen.head ||= document.querySelector("[data-stage]").dataset.head; }
      if (/evenodd/.test(film.style.clipPath) && !seen.cut) seen.cut = go;
    }
    return seen;
  });
  check(`years ${w}x${h}: the train window opens to the whole screen, only then the road opens in it`, walk.runs && walk.start === 0 && walk.most > 0.99 && walk.head === "photo" && walk.cut > 0.99 && !errors.length, { walk, errors });
  await context.close();
}
/* Spec 040 · at every rest of every page: the key word stands on a tile that differs from its ground, at most two on
 * a screen, and a film runs exactly when somebody can see it. */
for (const [path, w, h, touch] of ["/", "/pribehy", "/pribehy/sergio", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"].flatMap((path) => [[path, 1440, 900], [path, 390, 844, true]])) {
  const { context, page, errors } = await open(path, w, h, { touch }), problems = [];
  const rests = await page.evaluate(() => [...new Set([0, ...[...document.querySelectorAll("[data-snap], .scene")].filter((e) => e.offsetHeight || e.matches("[data-snap]")).map((e) => Math.round(e.getBoundingClientRect().top + scrollY))])].filter((y) => y >= 0 && y <= document.documentElement.scrollHeight - innerHeight + 2).sort((a, b) => a - b));
  rests.push(...(await taleRests(page)).slice(1));
  let lit = 0, ran = 0;
  for (const y of rests) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y); if (path === "/" && y) await filmIs(page, "gone"); await wait(1900);
    const seen = await page.evaluate(() => {
      const inside = (r) => r.width > 2 && r.top >= 0 && r.bottom <= innerHeight && r.left >= -1 && r.right <= innerWidth + 1;
      // The tile itself: it reaches under the tail of a p and over the accent of a capital.
      const tileOf = (e) => { const r = e.getBoundingClientRect(), one = getComputedStyle(e, "::before"), top = r.top + parseFloat(one.top), bottom = r.bottom - parseFloat(one.bottom); return new DOMRect(r.left, top, r.width, bottom - top); };
      const tiles = [
        ...[...document.querySelectorAll("[data-on] > b[data-tile] > u")].map((u) => ({ host: u.closest("[data-fit]"), r: u.getBoundingClientRect(), tile: getComputedStyle(u).backgroundColor, word: getComputedStyle(u.closest("[data-on]").querySelector("[data-key]")).color, text: u.closest("[data-fit]").dataset.fit })),
        ...[...document.querySelectorAll("[data-tale] [data-now] [data-word]")].map((e) => ({ host: e, r: e.getBoundingClientRect(), tile: getComputedStyle(e, "::before").backgroundColor, word: getComputedStyle(e).color, text: e.textContent })),
        ...[...document.querySelectorAll("[data-key-word][data-on]")].map((e) => ({ host: e, r: tileOf(e), tile: getComputedStyle(e, "::before").backgroundColor, word: getComputedStyle(e).color, text: e.textContent })),
      ].filter(({ r, host }) => {
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return inside(r) && host.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !host.closest("[inert], [data-quiet]") && top && (host.contains(top) || top.contains(host));
      }).map(({ r, tile, word, text }) => ({ tile, word, text, x: r.left, y: r.top, w: r.width, h: r.height }));
      const films = [...document.querySelectorAll("video")].filter((v) => v.querySelector('source[src^="/media/films/"]')).map((v) => {
        const r = v.getBoundingClientRect(), x = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2, y = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2;
        const area = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)) * Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
        const top = area ? document.elementFromPoint(x, y) : null;
        return { id: v.querySelector("source").getAttribute("src").split("/").pop(), runs: !v.paused, near: area > 0 && v.checkVisibility({ opacityProperty: true, visibilityProperty: true }), front: Boolean(top && v.parentElement.contains(top)) && !v.closest("[data-room]:not([data-open])") };
      });
      return { tiles, films };
    });
    lit += seen.tiles.length; ran += seen.films.filter((f) => f.runs).length;
    const tiles = seen.tiles;
    if (tiles.length > 2) problems.push([y, "too many key words", tiles.map((one) => one.text)]);
    if (tiles.length) {
      const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), scale = info.width / w;
      const at = (x, y) => { const i = 3 * (Math.min(info.height - 1, Math.round(y * scale)) * info.width + Math.min(info.width - 1, Math.max(0, Math.round(x * scale)))); return [data[i], data[i + 1], data[i + 2]]; };
      const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map((v) => v * (value.startsWith("color(") ? 255 : 1)), light = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      for (const one of tiles) {
        const a = light(rgb(one.tile)), b = light(rgb(one.word)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const around = [0.15, 0.35, 0.55, 0.75, 0.95].flatMap((k) => [at(one.x + one.w * k, one.y - 4), at(one.x + one.w * k, one.y + one.h + 4)]);
        const apart = around.filter((c) => Math.hypot(...c.map((v, i) => v - rgb(one.tile)[i])) > 70).length;
        if (ratio < 4.5 || apart < 5) problems.push([y, one.text, "tile", +ratio.toFixed(1), apart]);
      }
    }
    for (const film of seen.films) if ((film.runs && !film.near) || (film.front && !film.runs)) problems.push([y, film]);
  }
  check(`words and films ${path} ${w}: tiles readable, films run only when seen (${rests.length} rests, ${lit} tiles, ${ran} films)`, !problems.length && !errors.length && (lit > 0 || ["/o-projektu", "/pribehy"].includes(path)), { problems, errors });
  await context.close();
}
/* Spec 048 · only a town the visitor wrote travels to the form, and a consent belongs to the path it was given on. */
{
  const { context, page } = await open("/", 390, 844, { touch: true });
  await ready(page); await scrollInto(page, "#budoucnost", 0, 1500);
  await page.locator("#way-from").fill("Brno"); await page.locator("#budoucnost a[href='/zapojte-se#pribeh']").click();
  await page.waitForURL("**/zapojte-se#pribeh", { timeout: 8000 }).catch(() => {}); await wait(2200);
  const towns = await page.evaluate(() => ["from", "to"].map((name) => document.querySelector(`main form [name=${name}]`).value).join());
  check("form: our example town stays at home", towns === "Brno,", towns);
  await page.fill("[name=story]", "Tohle je zkouška dlouhá dost."); await page.fill("[name=name]", "Test"); await page.fill("[name=email]", "test@example.test");
  await page.check("[name=publishConsent]"); await page.check("[name=privacyConsent]");
  await page.check("input[value=vyjet]", { force: true }); await wait(600);
  check("form: another path asks for the consent again", !(await page.isChecked("[name=privacyConsent]")));
  await page.check("[name=privacyConsent]");
  let sent; await page.route("**/api/kontakty", (route) => { sent = JSON.parse(route.request().postData()); return route.fulfill({ status: 500, json: {} }); }, { times: 1 });
  await page.click(submit); await wait(900);
  check("form: only the fields of the chosen path leave the browser", sent?.path === "vyjet" && !("story" in sent) && !("publishConsent" in sent) && !("from" in sent), { sent });
  await context.close();
}
/* Spec 048 · every story in one list on a phone; the map and the years can be walked through without a drag. */
{
  const { context, page, errors } = await open("/pribehy", 390, 844, { touch: true });
  await wait(900); await page.getByRole("button", { name: "Vybrat příběh" }).tap(); await wait(700);
  const list = await page.evaluate(() => { const rows = [...document.querySelectorAll("dialog[open] li")].map((e) => e.getBoundingClientRect()); return { rows: rows.length, high: Math.min(...rows.map((r) => r.height)), whole: rows.every((r) => r.right <= innerWidth && r.bottom <= innerHeight + 1) }; });
  await a11y(page, "story list"); await page.screenshot({ path: `${out}/seznam-390.png` });
  await page.locator("dialog[open] li a").last().tap(); await page.waitForURL("**/pribehy/markus", { timeout: 9000 }).catch(() => {}); await wait(1500);
  check("stories 390: the last one is two taps away", list.rows === STORIES.length && list.high >= 44 && list.whole && page.url().endsWith("/markus") && !errors.length, { ...list, url: page.url(), errors });
  await context.close();
}
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [844, 390, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page); await scrollInto(page, "#historie", 0.001, 1500);
  await page.locator("#historie button", { hasText: "1998" }).click(); await wait(900);
  const read = () => page.evaluate(() => ({ year: document.querySelector("#historie").dataset.year, fresh: document.querySelector("#historie [data-fresh]")?.textContent, yellow: document.querySelectorAll('#historie [data-state="new"]').length, hello: document.querySelector('#historie [data-state="hello"]')?.dataset.country, says: document.querySelector("#historie h3").checkVisibility({ visibilityProperty: true }) }));
  const turned = await read(); await page.locator("#historie select").selectOption("mt"); await wait(300); if (!touch) { await page.mouse.move(w * 0.3, h * 0.5); await wait(300); } const named = await read();
  check(`map ${w}: a year and a country are chosen from the keyboard too, yellow says what it means`, turned.year === "1998" && turned.yellow > 0 && parseInt(turned.fresh) === turned.yellow && named.hello === "mt" && named.says && !errors.length, { turned, named, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/40-let"); await wait(900);
  await page.getByRole("button", { name: "2004", exact: true }).focus(); await page.keyboard.press("Enter"); await wait(3200);
  const at = () => page.evaluate(() => ({ gate: document.activeElement.closest("[data-gate]")?.dataset.gate, open: [...document.querySelectorAll("[data-gate]")].filter((e) => !e.inert).map((e) => e.dataset.gate).join() })), chosen = await at();
  await page.keyboard.press("Enter"); await wait(2600); const next = await at();
  check("years: a year is chosen and walked through from the keyboard", chosen.gate === "2004" && chosen.open === "2004" && next.gate === "2007" && !errors.length, { chosen, next, errors });
  await context.close();
}
/* Spec 048 · on a phone lying down the end of the page stands whole under the header. */
for (const [w, h] of [[667, 375], [844, 390], [932, 430]]) {
  const { context, page, errors } = await open("/o-projektu", w, h, { touch: true });
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await wait(1500);
  const end = await page.evaluate(() => { const head = document.querySelector("header[data-film]").getBoundingClientRect().bottom, name = [...document.querySelectorAll("footer [data-closing] [data-fit]")].find((e) => e.clientWidth).getBoundingClientRect(), foot = document.querySelector("footer").getBoundingClientRect(); return { head, name: name.top, foot: foot.bottom - innerHeight }; });
  check(`footer ${w}x${h}: the name stands under the header`, end.name >= end.head - 2 && Math.abs(end.foot) < 2 && !errors.length, { ...end, errors });
  await context.close();
}
/* The opening film: a real hand on every button. The row with the pause once lay over the other two (30 Dec 2026). */
for (const [w, h, touch] of [[1440, 900, false], [1280, 640, false], [390, 844, true], [320, 568, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  const press = async (selector) => { const r = await page.locator(selector).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const paused = () => page.evaluate(() => document.querySelector("video").paused);
  const film = [await paused()]; await press("[data-film-toggle]"); await wait(300); film.push(await paused()); await press("[data-film-toggle]"); await wait(600); film.push(await paused());
  const went = {};
  await press('#hero a[href="#pribehy"]'); await wait(2600);
  went.pribehy = await page.evaluate(() => location.hash === "#pribehy" && Math.abs(document.getElementById("pribehy").getBoundingClientRect().top) < innerHeight * 0.6);
  // The beginning is told on its own page; the map would have run on to 2027 (spec 048).
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await wait(300); await filmIs(page, "film"); await wait(600);
  await press('#hero a[href="/40-let"]'); await page.waitForURL("**/40-let", { timeout: 9000 }).catch(() => {}); await wait(1500);
  went.historie = new URL(page.url()).pathname === "/40-let" && (await page.evaluate(() => scrollY)) < 4;
  check(`opening ${w}x${h}: both buttons lead where they say, the pause stops the film and starts it`, film.join() === "false,true,false" && went.pribehy && went.historie && !errors.length, { film, went, errors });
  await context.close();
}
/* Spec 046 · the drawn cursors and the word that swings from them: only for a mouse, only over a picture, never off the screen. */
for (const [reduced, w, h] of [[false, 1440, 900], [true, 1440, 900], [false, 1024, 768]]) {
  const { context, page, errors } = await open("/pribehy", w, h, { reduced });
  const word = () => page.evaluate(() => { const e = document.querySelector("[data-cursor-word]"), r = e.getBoundingClientRect(); return { on: e.hasAttribute("data-open"), text: e.textContent, lean: +(e.style.transform.match(/rotate\(([-\d.]+)/)?.[1] ?? 0), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  const drawn = await page.evaluate(async () => {
    const root = getComputedStyle(document.documentElement), sizes = [];
    for (const name of ["arrow", "hand", "open", "fist", "sides"]) for (const [tail, side] of [["", 32], ["@2x", 64]]) { const image = new Image(); image.src = `/cursors/${name}${tail}.png`; await image.decode(); if (image.width !== side || image.height !== side) sizes.push(name + tail); }
    return { sizes, page: /cursors\/arrow\.png/.test(root.cursor), link: /cursors\/hand\.png/.test(getComputedStyle(document.querySelector("header a")).cursor), button: /cursors\/hand\.png/.test(getComputedStyle(document.querySelector("header button")).cursor) };
  });
  await page.mouse.move(w * 0.5, 20); await wait(300);
  const away = await word();
  await page.mouse.move(w * 0.3, h * 0.5, { steps: 6 }); const swing = await word(); await wait(900);
  const over = await word();
  await page.mouse.move(w - 4, h - 6, { steps: 6 }); await wait(700);
  const corner = await word();
  await page.mouse.wheel(0, 200); await wait(60);
  const moving = await word();
  check(`cursor ${w}${reduced ? " reduced" : ""}: drawn, its word comes over a window, swings, stays on the screen and leaves while the page moves`,
    !drawn.sizes.length && drawn.page && drawn.link && drawn.button && !away.on && over.on && over.text === "Pojď dál" && Math.abs(over.lean) < 0.6 && (reduced ? swing.lean === 0 : Math.abs(swing.lean) > 0.6) && corner.on && corner.in && !moving.on && !errors.length, { drawn, away, swing, over, corner, moving, errors });
  await context.close();
}
/* Spec 050 · the plane draws its road behind it, in the colour of the ground, and nothing is left when the hand rests. */
for (const [reduced, touch] of [[false, false], [true, false], [false, true]]) {
  const { context, page, errors } = await open("/o-projektu", touch ? 390 : 1440, touch ? 844 : 900, { reduced, touch });
  const road = () => page.evaluate(() => { const e = document.querySelector("[data-cursor-road]"); return { long: Math.round(e.firstElementChild.getTotalLength?.() ?? 0), drawn: e.firstElementChild.hasAttribute("d") }; });
  if (touch) await page.touchscreen.tap(195, 600); else { await page.mouse.move(300, 600); await page.mouse.move(340, 600); await page.mouse.move(700, 420, { steps: 8 }); }
  const quick = await road(); await wait(1200);
  const rested = await road(), still = reduced || touch;
  check(`cursor road${reduced ? " reduced" : ""}${touch ? " touch" : ""}: ${still ? "is not there" : "runs behind a quick hand and is gone when it rests"}`, quick.drawn === !still && (still || quick.long > 20) && !rested.drawn && !errors.length, { quick, rested, errors });
  await context.close();
}
/* Spec 052 · among equals a finger goes sideways: from story to story in the suitcase, from person to person. The page stays where it is. */
{
  const { context, page, errors } = await open("/", 390, 844, { touch: true });
  await ready(page); await screens(page, 1, 1500); await rest(page);
  const y = () => page.evaluate(() => Math.round(scrollY)), answer = () => page.evaluate(() => document.querySelector("[data-suitcase]").dataset.answer);
  await page.locator('[data-thing="anne"]').tap(); await wait(1500);
  const stood = await y(), walk = [await answer()];
  for (const by of [-190, -190, 190]) { await flick(page, by, 0); await wait(1500); walk.push(await answer()); }
  check("sideways: the suitcase goes on to the next story and back", walk.join() === "anne,alar,rebecca,alar" && (await y()) === stood && !errors.length, { walk, moved: (await y()) - stood, errors });
  await scrollInto(page, '[data-scene="people"]', 0, 2200);
  const whom = () => page.locator('[data-scene="people"]').getAttribute("data-who"), before = await y();
  await flick(page, -190, 0); await wait(600); const quiet = await whom();
  await page.locator("[data-person=studentka] button span").tap(); await wait(1200);
  await flick(page, -190, 0); await wait(1200); const next = await whom(), held = (await y()) === before;
  await flick(page, 0, -500); await wait(1800);
  check("sideways: from one person to the next, and down the page still goes on", quiet === null && next === "u-reky" && held && (await y()) > before + 600 && !errors.length, { quiet, next, held, errors });
  await context.close();
}
/* Spec 052 · the chapter behind a passage is never seen before the road has opened, down or up. */
{
  const { context, page, errors } = await open("/", 390, 844, { touch: true }), early = [];
  await ready(page);
  for (const to of ["teal", "orange", "violet"]) for (const way of [1, -1]) {
    await page.evaluate(([to, way]) => scrollTo({ top: Math.round(document.querySelector(`[data-passage="${to}"]`).getBoundingClientRect().top + scrollY) - (way > 0 ? innerHeight : 0), behavior: "instant" }), [to, way]); await wait(1900);
    const watch = page.evaluate(async ([to, way]) => {
      const host = document.querySelector(`[data-passage="${to}"]`), H = innerHeight, layers = [...host.querySelectorAll("[data-sky] > :is([data-lead], [data-road])")], start = performance.now(), dots = [];
      while (performance.now() - start < 1100) {
        await new Promise(requestAnimationFrame);
        const seam = host.getBoundingClientRect().top;
        if (seam < H * 0.04 || seam > H * 0.96) continue;
        const inside = (x, y) => layers.some((e) => { if (getComputedStyle(e).visibility !== "visible") return false; const list = e.style.clipPath.match(/polygon\((.*)\)$/)?.[1].split(",").map((one) => one.trim().split(" ").map((v, i) => (v.endsWith("%") ? (parseFloat(v) / 100) * (i ? e.offsetHeight : e.offsetWidth) : parseFloat(v)))); if (!list) return true; let odd = false; for (let i = 0, j = list.length - 1; i < list.length; j = i++) if ((list[i][1] > y) !== (list[j][1] > y) && x < ((list[j][0] - list[i][0]) * (y - list[i][1])) / (list[j][1] - list[i][1]) + list[i][0]) odd = !odd; return odd; });
        // The page may be a frame ahead of the script: what matters is the middle of the uncovered part.
        // On the way back it is the scene above the seam that waits.
        const y = way > 0 ? (seam + H) / 2 : seam / 2; dots.push([0.1, 0.5, 0.9].every((k) => inside(innerWidth * k, y)));
      }
      return dots;
    }, [to, way]);
    await flick(page, 0, -way * 500); const seen = await watch;
    if (!seen.length || seen.includes(false)) early.push([to, way, seen.length, seen.filter((one) => !one).length]);
  }
  check("passages 390: nobody sees the next chapter before the road opens", !early.length && !errors.length, { early, errors });
  await context.close();
}
/* Spec 052 · the road never covers the button of the form while it is still within reach. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [320, 568, true]]) {
  const { context, page, errors } = await open("/zapojte-se", w, h, { touch }), over = [];
  for (const k of [0.7, 0.5, 0.35, 0.25]) {
    await page.evaluate((k) => { const e = document.querySelector("main form [type=submit]").getBoundingClientRect(); scrollTo({ top: e.bottom + scrollY - innerHeight * k, behavior: "instant" }); }, k); await wait(500);
    if (await page.evaluate(() => { const b = document.querySelector("main form [type=submit]").getBoundingClientRect(), sky = document.querySelector("[data-passage] [data-sky]"), box = sky.getBoundingClientRect(); return [...sky.querySelectorAll(":scope > i")].some((e) => { if (getComputedStyle(e).visibility !== "visible") return false; const top = Math.min(...[...e.style.clipPath.matchAll(/([-\d.]+)px(?=,|\))/g)].map((m) => +m[1])); return box.top + top < b.bottom; }); })) over.push(k);
  }
  check(`form ${w}: the road leaves the button alone`, !over.length && !errors.length, { over, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy", 390, 844, { touch: true });
  await page.touchscreen.tap(195, 700); await wait(200);
  const seen = await page.evaluate(() => ({ on: document.querySelector("[data-cursor-word]").hasAttribute("data-open"), cursor: getComputedStyle(document.documentElement).cursor }));
  check("cursor: a finger sees neither the drawing nor the word", !seen.on && seen.cursor === "auto" && !errors.length, { seen, errors });
  await context.close();
}
/* Spec 047 · a phone: a passage takes its time, ends, and every part is one screen. */
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932]]) {
  const { context, page, errors } = await open("/", w, h, { hasTouch: true, isMobile: true });
  const tall = () => page.evaluate(() => [...document.querySelectorAll("[data-part], main > nav, body > footer")].filter((e) => e.getBoundingClientRect().height > innerHeight + 1).map((e) => e.id || e.tagName));
  check(`calm phone ${w}: every part of the homepage is one screen`, !(await tall()).length, await tall());
  const cdp = await context.newCDPSession(page);
  for (const to of ["teal", "violet"]) {
    const from = await page.evaluate((to) => { const top = Math.round(document.querySelector(`[data-passage="${to}"]`).getBoundingClientRect().top + scrollY) - innerHeight; scrollTo({ top, behavior: "instant" }); return top; }, to);
    await wait(1200);
    const seen = page.evaluate(async (to) => {
      const sky = document.querySelector(`[data-passage="${to}"] [data-sky]`), start = performance.now();
      let shown = 0, last = start;
      while (performance.now() - start < 3200) { await new Promise(requestAnimationFrame); const now = performance.now(); if (getComputedStyle(sky).visibility === "visible") shown += now - last; last = now; }
      return { shown: Math.round(shown), left: [sky, ...sky.querySelectorAll("*")].some((e) => getComputedStyle(e).visibility === "visible") ? "visible" : "hidden", y: scrollY };
    }, to);
    await cdp.send("Input.synthesizeScrollGesture", { x: w * 0.9, y: h * 0.75, yDistance: -h * 0.6, speed: 2600, gestureSourceType: "touch", preventFling: false });
    const way = await seen;
    check(`calm phone ${w}: the way to ${to} is seen for a second and leaves`, way.shown > 850 && way.shown < 2300 && way.left === "hidden" && Math.abs(way.y - from - h) < 3, { way, from });
  }
  const y = await page.evaluate(() => Math.round(scrollY));
  await page.reload();
  await wait(2200);
  check(`calm phone ${w}: a reload keeps the place`, Math.abs((await page.evaluate(() => scrollY)) - y) < 3 && !errors.length, { y, errors });
  await page.goto(`${origin}/tvoje-era`);
  await wait(1500);
  check(`calm phone ${w}: the quiz page is made of whole screens`, !(await tall()).length && (await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)) === "y mandatory", await tall());
  // A phone that drops frames moves far in one of them: it is still a swipe, not a jump.
  const slow = page.evaluate(async () => {
    const sky = document.querySelector("[data-whole] [data-sky]"), start = performance.now();
    let shown = 0, last = start;
    while (performance.now() - start < 3600) {
      const busy = performance.now() + 110;
      while (performance.now() < busy);
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      if (getComputedStyle(sky).visibility === "visible") shown += now - last;
      last = now;
    }
    return Math.round(shown);
  });
  await cdp.send("Input.synthesizeScrollGesture", { x: w * 0.9, y: h * 0.75, yDistance: -h * 0.6, speed: 2600, gestureSourceType: "touch", preventFling: false });
  const kept = await slow;
  check(`calm phone ${w}: the way is seen when frames are dropped`, kept > 850 && kept < 2600, kept);
  await context.close();
}
/* An address with a broken anchor (/#%) names no chapter; it must not take the page down. */
for (const hash of ["#%", "#%E0%A4%A", "#neznam"]) {
  const { context, page, errors } = await open(`/${hash}`, 1280, 800);
  const page404 = await page.evaluate(() => ({ main: !!document.querySelector("main #hero"), title: document.querySelector("h1")?.textContent ?? "" }));
  check(`address /${hash}: the homepage opens at its top`, page404.main && !!page404.title && (await page.evaluate(() => scrollY)) < 4 && !errors.length, { page404, errors });
  await context.close();
}
/* The caret and the line between the towns follow a name as it is written. */
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const { context, page, errors } = await open("/", w, h);
  await page.evaluate(() => scrollTo({ top: document.querySelector("[data-town=from]").closest("section").getBoundingClientRect().top + scrollY, behavior: "instant" }));
  await wait(2000);
  const input = page.locator("[data-town=from] input"), caret = () => page.evaluate(() => parseFloat(document.querySelector("[data-town=from]").style.getPropertyValue("--caret")));
  await input.evaluate((e) => e.focus({ preventScroll: true }));
  const at = [];
  for (const name of ["Aš", "Hradec Králové", "Aš"]) { await input.fill(name); at.push(await caret()); }
  check(`towns ${w}: the caret follows the name at once`, at[1] > at[0] * 1.5 && Math.abs(at[2] - at[0]) < 14 /* the letters swell a little */ && !errors.length, { at, errors });
  await context.close();
}
/* A slow phone: headlines are measured together. One by one, each of them made the browser lay
   the whole page out again and it stood still for seconds. Layouts are counted, not timed. */
for (const path of ["/", "/40-let", "/pribehy", "/zapojte-se"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  await page.addInitScript(() => {
    window.__reads = 0;
    const width = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
    Object.defineProperty(Element.prototype, "clientWidth", { ...width, get() { const t = performance.now(), v = width.get.call(this); if (performance.now() - t > 0.08) window.__reads++; return v; } });
  });
  await page.goto(origin + path);
  await wait(2500);
  const reads = await page.evaluate(() => window.__reads), lines = await page.locator("[data-fit]").count();
  check(`load ${path}: headlines are measured together, not one by one`, reads < 20, { reads, lines });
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
  ["walking through the homepage", "/", async (page) => { for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 900); await wait(440); } }],
  ["the words of a story opening", "/pribehy/sergio", async (page) => { for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 600); await wait(440); } }],
  ["walking through the years", "/40-let", async (page) => { for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 700); await wait(450); } }],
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
