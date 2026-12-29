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
  const boxes = [...document.querySelectorAll(`${q} :is(h2, h3, p, a, button, input)`)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest("svg, .visually-hidden") && !e.querySelector("[data-digit]") && (e.textContent.trim() || e.matches("input"))).map((e) => {
    const g = document.createRange(); g.selectNodeContents(e);
    // Display figures (over 64 px) set line-height under 1: their text range is taller than the digits, so the line box stands for them.
    return { e, name: (e.textContent || e.tagName).trim().slice(0, 24), r: (e.matches("input") || parseFloat(getComputedStyle(e).fontSize) > 64 ? e : g).getBoundingClientRect() };
  }).filter(({ r }) => r.width > 2);
  boxes.forEach((a, i) => {
    if (a.r.top < head - 1 || a.r.bottom > innerHeight + 1 || a.r.left < 0 || a.r.right > innerWidth + 1) bad.push([a.name, "outside", Math.round(a.r.top), Math.round(a.r.bottom), Math.round(a.r.right)]);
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
for (const path of ["/", "/pribehy", "/pribehy/valencie", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu", "/ochrana-osobnich-udaju", "/neexistuje"]) {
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
const ready = async (page) => { await page.waitForSelector("[data-circle][data-live]", { timeout: 9000 }); await wait(500); };
/* The film opens over one screen of scroll; the suitcase stands behind it: 1 = its question, 1.7 = its first answer. */
const screens = async (page, n, ms) => { await page.evaluate((k) => scrollTo({ top: Math.round(k * document.querySelector("[data-stage]").offsetHeight), behavior: "instant" }), n); await wait(ms); };
const filmGone = (page) => page.evaluate(() => getComputedStyle(document.querySelector("#hero [data-film]")).opacity === "0" && [...document.querySelectorAll("[data-half]")].every((e) => getComputedStyle(e).visibility === "hidden"));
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
  // Film: whole at the top, in two halves on the way, gone when the question stands.
  const film = () => page.evaluate(() => [getComputedStyle(document.querySelector("#hero [data-film]")).opacity, ...[...document.querySelectorAll("[data-half]")].map((e) => getComputedStyle(e).visibility)].join());
  const opening = [await film()];
  await screens(page, 0.55, 1300); opening.push(await film()); await shot("film");
  // Kufr: eight things fly out and come to rest under the words, on the screen.
  await screens(page, 1, 1500); await rest(page); opening.push(await film());
  check(`film ${w}x${h}: it parts in two halves and is gone when the question stands`, opening.join(" ") === "1,hidden,hidden 0,visible,visible 0,hidden,hidden", opening);
  const things = await page.evaluate(() => {
    const words = document.querySelector("[data-suitcase] [data-words]").getBoundingClientRect();
    return { count: document.querySelectorAll("[data-thing]").length, out: [...document.querySelectorAll("[data-thing]")].map((e) => [e.dataset.thing, e.getBoundingClientRect()]).filter(([, r]) => { const x = r.left + r.width / 2, y = r.top + r.height / 2; return x < 0 || x > innerWidth || y > innerHeight || y < words.bottom; }).map(([id]) => id), answer: document.querySelector("[data-suitcase]").dataset.answer ?? null };
  });
  let bad = [await tidy(page, "[data-suitcase] [data-words]"), await lines(page, "[data-suitcase] [data-words]")];
  check(`suitcase ${w}x${h}: eight things rest under the question, the words fill the width`, things.count === 8 && !things.out.length && !things.answer && !bad.flat().length && (await ground(page)) === "sun", { things, bad, ground: await ground(page) });
  await shot("kufr");
  // The scroll lets the hammer answer: its photograph and its sentence.
  await screens(page, 1.7, 1500); await rest(page);
  const said = await page.evaluate(() => {
    const on = [...document.querySelectorAll("[data-view][data-on]")], photo = on[0]?.querySelector("img"), link = on[0]?.querySelector("a").getBoundingClientRect();
    return { id: document.querySelector("[data-suitcase]").dataset.answer, one: on.length, photo: photo?.naturalWidth > 0, link: link?.bottom < innerHeight && link.width > 0 };
  });
  bad = [await tidy(page, "[data-suitcase] [data-view][data-on]"), await lines(page, "[data-suitcase] [data-view][data-on]")];
  check(`suitcase ${w}x${h}: the first thing answers by itself, its sentence and link stand whole`, said.id === "porto-sos" && said.one === 1 && said.photo && said.link && !bad.flat().length && (await ground(page)) === "violet", { said, bad, ground: await ground(page) });
  await shot("kufr-odpoved");
  // Kruh: where the scroll rests one sentence stands whole, the button on the screen.
  const circle = [];
  for (const [k, f] of [0.02, 0.56, 1].entries()) {
    await to("[data-circle]", f, 1700);
    const state = await page.evaluate((i) => {
      const host = document.querySelector("[data-circle]"), words = host.querySelector(`[data-say="${i}"]`), note = words.querySelector("[data-note]").getBoundingClientRect(), go = host.querySelector("button").getBoundingClientRect(), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
      const box = [...words.querySelectorAll("[data-fit]")].filter((e) => e.clientWidth).at(-1).getBoundingClientRect();
      return { step: host.dataset.step, wide: host.hasAttribute("data-wide"), seen: words.querySelector("[data-note]").checkVisibility({ opacityProperty: true, visibilityProperty: true }), note: note.top >= box.bottom - 12 && note.left >= 0 && note.right <= innerWidth && note.bottom <= innerHeight, go: go.bottom <= innerHeight && go.top > head && (go.top >= note.bottom - 1 || go.left >= note.right), said: [...host.querySelectorAll("[data-say]")].filter((e) => e.hasAttribute("data-on")).length };
    }, k);
    const wrong = await lines(page, `[data-circle] [data-say="${k}"]`), top = await ground(page);
    if (state.step !== String(k) || state.wide !== k > 0 || !state.seen || !state.note || !state.go || state.said !== 1 || wrong.length || top !== (k ? "photo" : "orange")) circle.push({ k, ...state, wrong, top });
    await shot(`kruh-${k}`);
  }
  check(`circle ${w}x${h}: three steps, each with its words, note and button in sight`, !circle.length, circle);
  // Roky: three years; the counted countries are the lit ones.
  const years = [], untidy = [];
  for (let k = 0; k < 3; k++) {
    await to("#historie", k / 2, 2300);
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
  // Čísla: four sheets; where the scroll rests one is on top, tidy, and the header has its colour.
  const sheets = [];
  for (const [k, [id, color]] of [["first", "orange"], ["outgoing", "coral"], ["incoming", "azure"], ["share", "violet"]].entries()) {
    await to("[data-stack]", k / 3, 1600);
    const q = `#cisla [data-scene="${id}"]`, over = await page.evaluate((s) => document.elementFromPoint(innerWidth / 2, innerHeight - 30)?.closest("[data-scene]")?.dataset.scene === s, id);
    bad = [...await tidy(page, q), ...await lines(page, q)];
    // A wide screen and a phone each have their own photo: exactly one shows, and it has loaded.
    const picture = await page.evaluate((s) => { const seen = [...document.querySelectorAll(`${s} img`)].filter((e) => e.checkVisibility()); return seen.length === 1 && seen[0].naturalWidth ? seen[0].getBoundingClientRect().height : 0; }, q);
    if (!over || bad.length || picture < 60 || (await ground(page)) !== color) sheets.push([id, over, bad, picture, await ground(page)]);
    await shot(`cislo-${k}`);
  }
  check(`home numbers ${w}x${h}: four sheets, each fills the screen with its colour, words and photo`, !sheets.length, sheets);
  // Obory: five bands; the open one shows its photo and its number, the rest keep their names.
  const groups = [], grounds = new Set();
  await to('[data-scene="sectors"]', 0, 1200);
  for (let i = 0; i < 5; i++) {
    const band = page.locator("[data-sector]").nth(i);
    if (touch) await band.tap(); else await band.hover();
    await wait(1100);
    const state = await page.evaluate((k) => {
      const rows = [...document.querySelectorAll('[data-scene="sectors"] li')], row = rows[k], box = row.getBoundingClientRect(), more = row.querySelector("[class*=more]").getBoundingClientRect(), names = rows.map((r) => r.querySelector("[data-fit]").getBoundingClientRect());
      return { on: rows.filter((r) => r.hasAttribute("data-on")).length, open: document.querySelectorAll("[data-sector]")[k].getAttribute("aria-expanded"), high: box.height > rows[(k + 1) % 5].getBoundingClientRect().height * 2, more: more.top >= names[k].bottom - 6 && more.bottom <= box.bottom + 1 && more.right <= innerWidth, names: names.every((r, j) => r.left >= 0 && r.right <= innerWidth + 1 && r.top >= rows[j].getBoundingClientRect().top - 3), ground: getComputedStyle(row).backgroundColor };
    }, i);
    grounds.add(state.ground);
    if (state.on !== 1 || state.open !== "true" || !state.high || !state.more || !state.names) groups.push({ i, ...state });
    if (i === 0 || i === 3) await shot(`obory-${i}`);
  }
  check(`home sectors ${w}x${h}: five bands, one open with its number, five colours`, !groups.length && grounds.size === 5 && (await page.evaluate(() => { const r = document.querySelector('[data-scene="sectors"]').getBoundingClientRect(); return r.height <= innerHeight + 1; })), { groups, grounds: [...grounds] });
  // Léta: the bars end whole.
  await to('[data-scene="years"]', 1, 1600);
  bad = [...await tidy(page, '[data-scene="years"]'), ...await lines(page, '[data-scene="years"]')];
  const bars = await page.evaluate(() => [...document.querySelectorAll("[data-years] li")].map((li) => +(li.style.getPropertyValue("--grow") || 1)));
  check(`home chart ${w}x${h}: eleven years grown whole, tidy`, bars.length === 11 && bars.every((b) => b === 1) && !bad.length && (await ground(page)) === "sun", { bars, bad });
  await shot("leta");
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
  // Navždy: the name closes the page.
  await to("footer[data-head]", 1, 1200);
  bad = (await lines(page, "footer[data-head]")).filter((b) => !b.includes("under the header") || b.length > 7);
  check(`home end ${w}x${h}: the name from edge to edge, no overflow, console clean`, !bad.length && (await page.evaluate(() => document.querySelector("header[data-film]").dataset.ground === "ink" || document.querySelector("footer[data-head]").getBoundingClientRect().top > 30)) && (await overflow(page)) <= 0 && !errors.length, { bad, errors });
  await shot("navzdy");
  await context.close();
}
{
  const { context, page, errors } = await open("/");
  await ready(page);
  await screens(page, 1, 1500); await rest(page);
  const what = () => page.locator("[data-suitcase]").getAttribute("data-answer");
  const before = await what(), last = page.locator("[data-thing]").last(), box = await last.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 200, box.y - 260, { steps: 12 }); await wait(400);
  const lifted = await last.boundingBox(); await page.mouse.up(); await wait(1200); await rest(page);
  const fell = await last.boundingBox();
  check("home suitcase: a hand lifts a thing, it falls again, its story opens", lifted.y < box.y - 120 && fell.y > lifted.y + 80 && before === null && (await what()) === (await last.getAttribute("data-thing")), { before, now: await what(), box, lifted, fell });
  await page.focus("[data-thing]"); await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab"); await wait(900);
  const first = page.locator("[data-thing]").first();
  check("home suitcase: the keyboard names the things and opens their stories", (await first.getAttribute("aria-pressed")) === "true" && /→/.test(await first.getAttribute("aria-label")) && (await what()) === (await first.getAttribute("data-thing")));
  await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: "instant" }); }); await wait(900);
  check("home suitcase: back at the closed film nothing stays open", (await what()) === null, await what());
  await page.focus("#hero [data-film-ui] button");
  for (let i = 0; i < 8 && !(await page.evaluate(() => document.activeElement.hasAttribute("data-thing"))); i++) await page.keyboard.press("Tab");
  await wait(2200);
  check("home suitcase: a key that reaches a thing behind the film opens the film", (await filmGone(page)) && (await what()) !== null && (await what()) === (await page.evaluate(() => document.activeElement.dataset.thing)), [await what(), await page.evaluate(() => scrollY)]);
  await scrollInto(page, "[data-circle]", 0, 1200);
  const step = () => page.locator("[data-circle]").getAttribute("data-step");
  const next = page.locator("[data-circle] button"), walked = [];
  for (let i = 0; i < 3; i++) { await next.focus(); await page.keyboard.press("Enter"); await wait(2600); walked.push(await step()); }
  check("home circle: the button walks through the three steps and back", walked.join() === "1,2,0", walked);
  await scrollInto(page, "[data-circle]", 0.02, 900);
  const wide = () => page.evaluate(() => document.querySelector("[data-circle]").hasAttribute("data-wide"));
  await page.mouse.move(700, 600); await page.mouse.down(); await wait(1700);
  const held = await wide(); await page.mouse.up(); await wait(1200);
  check("home circle: held down it opens, let go it returns", held && !(await wide()), held);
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
  await scrollInto(page, '[data-scene="sectors"]', 0, 1200);
  await page.focus("[data-sector]"); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await wait(900);
  check("home sectors: the keyboard opens the bands one by one", (await page.evaluate(() => [...document.querySelectorAll("[data-sector]")].findIndex((b) => b.getAttribute("aria-expanded") === "true"))) === 2);
  await scrollInto(page, '#cisla [data-scene="years"]', 1, 1600);
  await page.getByRole("button", { name: /^2021: vyjelo/ }).click(); await wait(500);
  const chosen = await page.locator('#cisla [data-scene="years"] [aria-live]').textContent();
  check("home numbers: a year says how many left and how many came", /2021 vyjelo 5\s710, přijelo 7\s638/.test(chosen), chosen);
  const left = Math.max(0, Math.round((Date.UTC(2027, 5, 15) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5));
  const days = await page.locator("#budoucnost [data-days]").textContent();
  check("home way: the days to 15 June 2027 are right", days.includes(left ? ` ${left} d` : "40 let"), days);
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  await page.locator("#pribehy ol a").nth(3).hover(); await wait(1300); await page.locator("#pribehy ol a").nth(3).click();
  await page.waitForURL("**/pribehy/porto-sos", { timeout: 8000 }); await wait(1500);
  check("home windows: a click walks into the story", (await page.locator("main:visible h1").textContent()).includes("Jakub") && !errors.length, errors);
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
  await page.locator('[data-thing="kariera"]').tap(); await wait(900);
  check("home phone suitcase: a tap opens the story of the thing", (await page.locator('[data-thing="kariera"]').getAttribute("aria-pressed")) === "true" && (await page.locator('[data-view="kariera"] a').isVisible()));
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
  await page.locator("#pribehy ol a").nth(2).tap(); await page.waitForURL("**/pribehy/praha-in", { timeout: 8000 }).catch(() => {});
  check("home phone stories: one tap goes in", page.url().endsWith("/pribehy/praha-in") && !errors.length, [page.url(), errors]);
  await context.close();
}
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch, reduced: true });
  await scrollInto(page, "[data-suitcase]", 0, 900);
  const still = await page.evaluate(() => {
    const words = document.querySelector("[data-suitcase] [data-words]").getBoundingClientRect(), sheets = [...document.querySelectorAll("[data-stack] [data-scene]")].map((e) => e.getBoundingClientRect());
    return {
      things: [...document.querySelectorAll("[data-thing]")].every((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 > words.bottom && r.top + r.height / 2 < innerHeight; }),
      sheets: sheets.length === 4 && sheets.every((r, i) => !i || r.top >= sheets[i - 1].bottom - 1),
      bars: [...document.querySelectorAll("[data-years] li i")].every((e) => e.getBoundingClientRect().height > 10),
      route: !parseFloat(document.querySelector("#budoucnost [data-route] path").style.strokeDashoffset || 0) && document.querySelector("#budoucnost [data-route] path").getTotalLength() > 100,
      films: [...document.querySelectorAll("main video")].every((v) => v.paused),
    };
  });
  if (touch) await page.locator('[data-thing="lipsko"]').tap(); else await page.locator('[data-thing="lipsko"]').click();
  await wait(700);
  still.answer = await page.evaluate(() => document.querySelector("[data-suitcase]").dataset.answer === "lipsko" && document.querySelector('[data-view="lipsko"]').checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  await scrollInto(page, "[data-circle]", 0, 600);
  const walked = [];
  for (let i = 0; i < 3; i++) { await page.locator("[data-circle] button").click(); await wait(700); walked.push(await page.evaluate(() => [...document.querySelectorAll("[data-circle] [data-say] [data-note]")].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => e.closest("[data-say]").dataset.say).join("+"))); }
  check(`home reduced ${w}: everything stands in its end state, the button changes the picture`, Object.values(still).every(Boolean) && walked.join() === "1,2,0" && !errors.length, { still, walked, errors });
  await page.screenshot({ path: `${out}/omezeny-kruh-${w}.png` });
  await context.close();
}

/* Spec 036: between two chapters a road opens in the colour of the next one. It takes no scroll, covers the header before the chapter comes and is gone when it stands. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/", w, h, { touch });
  await ready(page);
  await page.addStyleTag({ content: "html { scroll-snap-type: none !important }" }); // the road is measured on the way, not where a phone comes to rest
  const seam = async (sel, p) => { await page.evaluate(([q, k]) => scrollTo({ top: document.querySelector(q).getBoundingClientRect().top + scrollY - innerHeight * (1 - k), behavior: "instant" }), [sel, p]); await wait(700); };
  const bad = [];
  for (const [sel, before, to] of [["#historie", "photo", "teal"], ["#cisla", "teal", "orange"], ["#budoucnost", "sun", "violet"]]) {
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
  await scrollInto(page, "[data-stack]", 0.2, 900);
  const thrown = await page.evaluate(() => [...document.querySelectorAll("[data-stack] [data-scene]")].map((e) => [getComputedStyle(e).visibility, new DOMMatrix(getComputedStyle(e).transform).f < -20]));
  check(`home numbers ${w}: the sheet on top is thrown up, the next one lies under it`, JSON.stringify(thrown) === '[["visible",true],["visible",false],["hidden",false],["hidden",false]]', thrown);
  await scrollInto(page, "#pribehy", 0, 1200);
  check(`home windows ${w}: the skyline stands level when it arrives`, (await page.evaluate(() => [...document.querySelectorAll("#pribehy li, #pribehy li > a")].every((e) => !e.style.translate) && !document.querySelector("#pribehy").hasAttribute("data-rising"))));
  await scrollInto(page, "footer[data-head]", 0, 900);
  check(`home passages ${w}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
  const still = await open("/", w, h, { touch, reduced: true });
  check(`home passages ${w}: without motion they are not there`, await still.page.evaluate(() => [...document.querySelectorAll("[data-passage]")].length === 5 && [...document.querySelectorAll("[data-passage]")].every((e) => !e.querySelector("[data-sky]").checkVisibility()) && [...document.querySelectorAll('[data-scene="sectors"] li, #pribehy li')].every((e) => !e.style.translate)));
  await scrollInto(still.page, "[data-stack] [data-scene]:nth-child(3)", 0, 500);
  check(`home numbers ${w}: without motion the header takes the colour of every sheet`, (await still.page.evaluate(() => document.querySelector("header[data-film]").dataset.ground)) === "azure");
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
  check(`low ${w}x${h}: the pencil waits under the screen while the chart stands`, calm[0] >= -4, calm);
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await wait(900);
  const end = await page.evaluate(() => { const z = (e) => +getComputedStyle(e).zIndex, bar = document.querySelector("header[data-film]"), ground = bar.nextElementSibling; return { bar: z(bar), ground: z(ground), footer: z(document.querySelector("footer[data-head]")), shown: getComputedStyle(ground).visibility, colour: bar.dataset.ground, clear: document.querySelector("footer[data-head]").getBoundingClientRect().top > bar.offsetHeight / 2 }; });
  check(`low ${w}x${h}: the closing name goes under the header`, end.bar > end.ground && end.ground > end.footer && end.shown === "visible" && (end.colour === "ink" || end.clear), end);
  await page.screenshot({ path: `${out}/nizke-${w}.png` });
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
const VIEWS = [[1440, 900], [1366, 657], [768, 1024, true], [390, 844, true], [844, 390, true]];
const RESTS = ["/", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu", "/pribehy/porto-sos", "/ochrana-osobnich-udaju", "/neexistuje"].flatMap((path) => VIEWS.map((view) => [path, ...view]));
for (const [path, w, h, touch] of RESTS) {
  const { context, page } = await open(path, w, h, { touch, init: freeze });
  if (path === "/") await ready(page);
  const tops = await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight, all = [...document.querySelectorAll("main :is([data-snap], .scene, [data-quote], [data-story-text] section, form fieldset)")].map((e) => Math.min(max, Math.round(e.getBoundingClientRect().top + scrollY))).sort((a, b) => a - b);
    return all.filter((y, i) => y >= 0 && (!i || y - all[i - 1] > 30));
  });
  const over = [];
  const look = async (where) => { const bad = await covered(page); if (bad.length) { over.push([where, bad]); await page.screenshot({ path: `${out}/zakryto${path.replaceAll("/", "_")}-${w}-${where}.png` }); } };
  for (const y of tops.length ? tops : [0]) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y); await wait(1500);
    if (path === "/") await rest(page);
    await look(y);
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

/* Spec 034: every story ends with what reached other people. */
{
  const { context, page } = await open("/pribehy/valencie");
  const missing = [];
  for (const id of ["valencie", "lipsko", "praha-in", "porto-sos", "ucitelka", "vymena", "kariera", "pratelstvi"]) {
    await page.goto(new URL(`/pribehy/${id}`, page.url()).href, { waitUntil: "load" });
    if (!(await page.evaluate(() => /^Dál: .{20,}/.test(document.querySelector("[data-onward]")?.textContent ?? "")))) missing.push(id);
  }
  check("stories: each one says what reached other people", !missing.length, missing);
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

/* Inside a story: the quote and its thing, the way between two towns, what goes on, the next film. */
for (const id of ["valencie", "lipsko", "ucitelka"]) for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open(`/pribehy/${id}`, w, h, { touch }), name = `inside ${id} ${w}x${h}`;
  await at(page, "[data-story-text]", 0, 1200);
  // A small phone may need a second look for the lead; the giant quote always stands whole.
  const quote = [...(await lines(page, "[data-quote]")), ...(await clear(page, "[data-quote]", h < 620 ? "h9" : "p"))];
  check(`${name}: the quote fills the screen, its lead stands clear`, !quote.length, quote);
  const thing = await page.evaluate(() => { const r = document.querySelector("[data-thing]").getBoundingClientRect(); return [r.left, r.right, r.width, r.height].map(Math.round); });
  check(`${name}: the thing from the suitcase is there to touch`, thing[0] >= 0 && thing[1] <= w && thing[2] >= 44 && thing[3] >= 44, thing);
  check(`${name}: says that the character is a model`, /Postava/.test(await page.textContent("[data-story-text]")));
  if (id === "valencie") { await page.screenshot({ path: `${out}/citat-${w}.png` }); if (deep(w)) await a11y(page, `quote ${w}`); }
  await at(page, "[data-story-way]", 0, 1400);
  const way = [...(await lines(page, "[data-story-way]")), ...(await clear(page, "[data-story-way]", "p"))];
  check(`${name}: both towns and the facts are clear`, !way.length, way);
  const road = await page.evaluate(() => {
    const map = document.querySelector("[data-story-way] svg:has(image)"), path = [...map.querySelectorAll("path")].at(-1), m = path.getScreenCTM(), land = map.querySelector("image").getBoundingClientRect(), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
    const ends = [0, 1].map((k) => { const p = path.getPointAtLength(k * path.getTotalLength()); return [p.x * m.a + m.e, p.y * m.d + m.f]; });
    // Where the land goes on, the picture reaches past the map; the map stays clear of both names.
    const box = map.getBoundingClientRect(), names = [...document.querySelectorAll("[data-story-way] [data-fit]")].map((e) => e.firstElementChild.getBoundingClientRect());
    return { inside: box.top >= head - 1 && ends.every(([x, y]) => x > box.left && x < box.right && y > box.top && y < box.bottom), land: land.right >= box.right - 1 && land.bottom >= box.bottom - 1, clear: names.every((r) => r.right <= box.left || r.bottom <= box.top + 2 || r.top >= box.bottom - 2), big: Math.round(box.width * box.height / innerWidth / innerHeight * 100), ends: ends.flat().map(Math.round) };
  });
  check(`${name}: the whole way is on the map, the land has no cut edge, the names stand clear`, road.inside && road.land && road.clear && road.big >= 22, road);
  if (id === "valencie") { await page.screenshot({ path: `${out}/cesta-${w}.png` }); if (deep(w)) await a11y(page, `way ${w}`); }
  await at(page, "[data-story-onward]", 0, 900);
  const onward = await lines(page, "[data-story-onward]"), over = await clear(page, "[data-story-onward]", "p, a, button");
  check(`${name}: what goes on is clear`, !onward.length && !over.length, [onward, over]);
  if (id === "valencie") { await page.screenshot({ path: `${out}/konec-${w}.png` }); if (deep(w)) await a11y(page, `onward ${w}`); }
  await page.evaluate(() => scrollTo({ top: document.querySelector("[data-next-story]").getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" })); await wait(900);
  const open2 = await page.evaluate(() => getComputedStyle(document.querySelector("[data-next-story]")).getPropertyValue("--p"));
  check(`${name}: the next window opens fully, no overflow, console clean`, +open2 > 0.99 && (await overflow(page)) <= 0 && !errors.length, { open2, errors });
  await context.close();
}
{
  const { context, page, errors } = await open("/pribehy/valencie");
  await at(page, "[data-story-text]", 0, 1200);
  const thing = page.locator("[data-thing]"), before = await page.evaluate(() => document.querySelector("[data-thing] > span").getAnimations({ subtree: true }).length);
  await thing.focus(); await page.keyboard.press("Enter"); await wait(80);
  check("inside: the thing turns over on a key", (await page.evaluate(() => document.querySelector("[data-thing]").getAnimations({ subtree: true }).length)) > before);
  await at(page, "[data-next-story]", 0, 1500);
  await page.locator("[data-next-story] a").click(); await page.waitForURL("**/pribehy/lipsko", { timeout: 8000 }); await wait(1800);
  const state = await page.evaluate(() => { const m = [...document.querySelectorAll("main")].find((e) => e.checkVisibility()); return { y: scrollY, h1: m.querySelector("h1").textContent, plays: !m.querySelector("[data-story-film] video").paused }; });
  check("inside: the next window leads to the top of the next story, full screen", state.y < 4 && state.h1.includes("Ondřej") && state.plays && !errors.length, { ...state, errors });
  await page.goBack(); await page.waitForURL("**/pribehy/valencie"); await wait(1500);
  check("inside: Back works", !errors.length && (await page.locator("main:visible h1").textContent()).includes("Tereza"), errors);
  await context.close();
}

/* 40 let v pohybu: eight scenes, you walk through each year. */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/40-let", w, h, { touch }), problems = [];
  for (let k = 0; k < 8; k++) {
    await page.evaluate((k) => { const host = document.querySelector("[data-stage]").parentElement; scrollTo({ top: host.offsetTop + (k * (host.offsetHeight - innerHeight)) / 7, behavior: "instant" }); }, k); await wait(1300);
    const gate = await page.evaluate((k) => { const all = [...document.querySelectorAll("[data-gate]")], one = all[k]; one.dataset.now = ""; all.forEach((e, i) => i !== k && delete e.dataset.now); return { inert: one.inert, tone: one.dataset.ground, head: document.querySelector("[data-stage]").dataset.head }; }, k);
    const bad = [...(await lines(page, "[data-now]")), ...(await clear(page, "[data-now]", "h2, [data-words] p, [data-words] .pill"))];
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
  const bad = await lines(page, NEXT), cut = await clear(page, NEXT, "h9");
  const scene = await page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(), p = document.querySelector(`${q} .pill`).getBoundingClientRect(), f = document.querySelector(`${q} [data-people] img`); return { fills: Math.abs(r.top) < 2 && r.bottom >= innerHeight - 1, pill: p.left >= 0 && p.right <= innerWidth && p.bottom <= innerHeight, people: f.complete && f.naturalWidth > 0 }; }, NEXT);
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

/* ---- O výročí: through forty, fact or model, the four bands ---- */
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
    await page.locator('[data-side="model"]').focus(); await page.keyboard.press("Enter"); await wait(1150);
  }
  await page.getByRole("button", { name: "Výsledek" }).click(); await wait(700);
  const score = await clear(page, game, "p, button, a");
  check(`about ${w}x${h}: the score counts and stands clear`, (await page.locator(`${game} [data-fit="4 ze 6"]`).count()) === 1 && !score.length, score);
  await at(page, who, 0, 900);
  for (let k = 0; k < 4; k++) {
    await page.locator(`${who} li button`).nth(k).click(); await wait(850);
    const band = await clear(page, `${who} li:nth-child(${k + 1})`, "p, a"), row = await page.evaluate(([q, k]) => { const r = document.querySelectorAll(`${q} li`)[k].getBoundingClientRect(); return { on: document.querySelectorAll(`${q} li[data-on]`).length === 1 && document.querySelectorAll(`${q} li`)[k].hasAttribute("data-on"), fits: r.bottom <= innerHeight + 1 }; }, [who, k]);
    if (band.length || !row.on || !row.fits) check(`about ${w}x${h}: band ${k + 1} opens and its words are clear`, false, { band, ...row });
  }
  check(`about ${w}x${h}: four bands, one of them open`, (await page.locator(`${who} li[data-on]`).count()) === 1);
  if (deep(w)) { await page.screenshot({ path: `${out}/pasy-${w}.png` }); await a11y(page, `bands ${w}`); }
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
  // Jakub, 2 Dec 2026: the story sounds only with its opening film.
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.6, behavior: "instant" })); await wait(900);
  check("sound: quiet once the opening film scrolls away", await heard(null), await page.evaluate(() => window.__sound()));
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await wait(900);
  check("sound: back with the film at the top", await heard("ucitelka"), await page.evaluate(() => window.__sound()));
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
for (const path of ["/", "/pribehy", "/pribehy/valencie", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"]) {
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
