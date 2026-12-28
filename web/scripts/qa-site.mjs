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
      // Copy on its way in or out (a chapter handover, the words and the call of the line) is meant to fade.
      const copy = document.querySelector(n.target[0])?.closest("[data-handoff-copy], [data-line-words], [data-line-call]");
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
  // Spec 032 · Kruh: one picture opens inside the last, one caption at a time, the card stays whole.
  const circle = [];
  // Spec 034: hold, open, hold, three times; the Trasa underneath is where the story is (0, 0.3, 0.6, 0.88 at the holds).
  for (const [k, [f, step, along]] of [[0.04, 0, 0], [0.34, 1, 0.3], [0.5, 1, null], [0.67, 2, 0.6], [0.82, 2, null], [1, 3, 0.88]].entries()) {
    await to("[data-circle]", f); await wait(900);
    const state = await page.evaluate(() => {
      const host = document.querySelector("[data-circle]"), card = host.querySelector("[class*=card]").getBoundingClientRect(), head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
      const trasa = host.querySelector("[data-trasa]").getBoundingClientRect(), labels = [...host.querySelectorAll("[data-trasa] li")];
      const apart = Math.min(trasa.right, card.right) - Math.max(trasa.left, card.left) <= 2 || Math.min(trasa.bottom, card.bottom) - Math.max(trasa.top, card.top) <= 2;
      return { live: host.hasAttribute("data-live"), step: host.dataset.step, along: +host.dataset.along, on: [...host.querySelectorAll("[data-caption]")].filter((c) => c.hasAttribute("data-on") && +getComputedStyle(c).opacity > 0.99).length, card: card.top >= head - 1 && card.bottom <= innerHeight + 1 && card.left >= 0 && card.right <= innerWidth + 1,
        trasa: trasa.width > 120 && trasa.top >= head - 1 && trasa.bottom <= innerHeight + 1 && trasa.left >= 0 && trasa.right <= innerWidth + 1 && apart && labels.filter((l) => l.hasAttribute("data-on")).length === 1 && labels.length === 4 && labels.filter((l) => +getComputedStyle(l).opacity > 0).map((l) => l.getBoundingClientRect()).every((r, i, all) => r.left >= 0 && r.right <= innerWidth + 1 && (!i || r.left >= all[i - 1].right)) };
    });
    const bad = await tidy(page, "[data-circle-stage]");
    if (!state.live || state.step !== String(step) || state.on !== 1 || !state.card || !state.trasa || (along !== null && Math.abs(state.along - along) > 0.01) || bad.length) circle.push({ f, step, ...state, bad });
    if (deep(w)) await page.screenshot({ path: `${out}/kruh-${w}-${k}.png` });
  }
  check(`circle ${w}x${h}: one step at a time, its caption, the card and the Trasa on screen`, !circle.length, circle);
  const slipping = [];
  for (let k = 0; k <= 30; k++) {
    await page.evaluate((f) => { const r = document.querySelector("[data-circle]").getBoundingClientRect(); scrollTo({ top: r.top + scrollY + f * (r.height - innerHeight), behavior: "instant" }); }, k / 30);
    await wait(90);
    const off = await page.evaluate(() => { const r = document.querySelector("[data-circle] [class*=card]").getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < document.querySelector("header[data-film]").getBoundingClientRect().bottom - 1; });
    if (off) slipping.push(k);
  }
  check(`circle ${w}x${h}: the card never leaves the screen on the way`, !slipping.length, slipping);
  // Spec 029: one map runs through the years, then shows where people go.
  const years = [], untidy = [];
  for (let k = 0; k < 9; k++) {
    await to("#historie", k / 8); await wait(2400);
    years.push(await page.evaluate(() => ({
      year: [...document.querySelectorAll("#historie [data-digit]")].map((d) => Math.round(-new DOMMatrix(getComputedStyle(d).transform).m42 / d.getBoundingClientRect().height * 11) % 10).join(""),
      total: parseInt(document.querySelector("#historie [data-total]").textContent, 10),
      lit: document.querySelectorAll("#historie [data-country][data-in]").length,
      words: [...document.querySelectorAll("#historie [data-moment]")].filter((e) => +getComputedStyle(e).opacity > 0.5).length,
      trips: [...document.querySelectorAll("#historie [data-set]")].filter((e) => getComputedStyle(e).visibility === "visible").length,
    })));
    const bad = await tidy(page, "#historie");
    // Names of the places are part of the drawing: on the screen and apart.
    const names = await page.evaluate(() => {
      const all = [...document.querySelectorAll("#historie [data-place][data-on]")].map((e) => [e.textContent, e.getBoundingClientRect()]);
      return all.flatMap(([n, a], i) => [...(a.left < 0 || a.right > innerWidth || a.bottom > innerHeight ? [[n, "outside"]] : []), ...all.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6).map(([m]) => [n, m])]);
    });
    if (bad.length || names.length) untidy.push([k, bad, names]);
    if ([0, 3, 6, 8].includes(k)) await page.screenshot({ path: `${out}/mapa-${w}-${k}.png` });
  }
  check(`home years ${w}x${h}: seven years, the counted countries are the lit ones`, JSON.stringify(years.slice(0, 7).map((y) => [y.year, y.total])) === '[["1987",11],["1992",18],["1998",25],["2004",32],["2014",33],["2021",33],["2027",35]]' && years.every((y, k) => y.lit === y.total && y.words === +(k < 7) && y.trips === +(k > 6)), years);
  check(`home years ${w}x${h}: every step is tidy`, !untidy.length, untidy);
  // Spec 032 · Čísla: every figure stands tidy and reaches its value; the chart and the ring end whole.
  const figures = [];
  for (const name of ["first", "outgoing", "years", "share", "incoming"]) {
    const q = `#cisla [data-scene="${name}"]`;
    await to(q, 0); await wait(2000);
    const bad = await tidy(page, q);
    const value = await page.evaluate((s) => { const e = document.querySelector(`${s} [data-count]`); return e ? [e.textContent.replace(/\s/g, ""), e.dataset.count] : null; }, q);
    if (bad.length || (value && value[0] !== value[1])) figures.push([name, bad, value]);
    if (deep(w)) await page.screenshot({ path: `${out}/cisla-${w}-${name}.png` });
  }
  const whole = await page.evaluate(() => ({ bars: [...document.querySelectorAll("#cisla [data-years] li")].map((li) => li.style.getPropertyValue("--g")).join(), ring: parseFloat(document.querySelector("#cisla [data-arc]").style.strokeDasharray) }));
  check(`home numbers ${w}x${h}: every figure is tidy and counted, the chart and the ring end whole`, !figures.length && whole.bars === Array(11).fill("1.000").join() && whole.ring > 470, { figures, whole });
  // Sektory: the scroll moves through the five groups; ground, pill and photo follow.
  const groups = [], grounds = new Set();
  for (let i = 0; i < 5; i++) {
    await page.evaluate((k) => { const r = document.querySelector('[data-scene="sectors"]').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + ((k + 0.3) / 5) * (r.height - innerHeight), behavior: "instant" }); }, i); await wait(1600);
    const state = await page.evaluate(() => {
      const host = document.querySelector('[data-scene="sectors"]'), current = [...host.querySelectorAll("[data-sector]")].filter((b) => b.getAttribute("aria-current") === "true"), pill = host.querySelector("[data-pill]").getBoundingClientRect(), b = current[0]?.getBoundingClientRect();
      return { at: host.dataset.at, current: current.length, pill: Boolean(b) && Math.abs(pill.left - b.left) < 3 && Math.abs(pill.width - b.width) < 3, ground: getComputedStyle(host.querySelector("[data-sectors-stage]")).backgroundColor };
    });
    const bad = await tidy(page, '[data-scene="sectors"]');
    grounds.add(state.ground);
    if (state.at !== String(i) || state.current !== 1 || !state.pill || bad.length) groups.push({ i, ...state, bad });
    if (deep(w)) await page.screenshot({ path: `${out}/sektory-${w}-${i}.png` });
  }
  check(`home sectors ${w}x${h}: the scroll walks through five groups, each with its own ground`, !groups.length && grounds.size === 5, { groups, grounds: [...grounds] });
  // Spec 032 · Linka: the line runs to the empty circle; at the end the call stands clear of it.
  const line = [];
  for (const f of [0, 0.5, 1]) {
    await to("[data-line] [data-line-track]", f); await wait(2600);
    const state = await page.evaluate(() => {
      const host = document.querySelector("[data-line]"), call = host.querySelector("[data-line-call]"), c = call.getBoundingClientRect(), g = host.querySelector("[data-goal]").getBoundingClientRect();
      return { drawn: +host.dataset.drawn, on: call.hasAttribute("data-on"), goal: g.left >= 0 && g.right <= innerWidth + 1 && g.top >= 0 && g.bottom <= innerHeight + 1, apart: Math.min(c.right, g.right) - Math.max(c.left, g.left) <= 2 || Math.min(c.bottom, g.bottom) - Math.max(c.top, g.top) <= 2, call: c.left >= 0 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1 };
    });
    const bad = await tidy(page, "[data-line-stage]");
    if (bad.length || (f === 1 && (state.drawn < 0.95 || !state.on || !state.goal || !state.apart || !state.call)) || (f === 0 && state.on)) line.push({ f, ...state, bad });
    if (deep(w) || w === 320) await page.screenshot({ path: `${out}/linka-${w}-${f * 2}.png` });
  }
  check(`home line ${w}x${h}: drawn to the empty circle, the call comes at the end and stands clear`, !line.length, line);
  // Every chapter opens the same way.
  const heads = await page.evaluate(() => ["pribehy-intro", "historie", "pribehy", "cisla", "budoucnost"].map((id) => { const c = document.getElementById(id), k = c?.querySelector(".chapter-kicker"), t = c?.querySelector(".chapter-title"); return [id, k?.textContent.slice(0, 2), t ? getComputedStyle(t).fontWeight + "/" + getComputedStyle(t).fontVariationSettings : null]; }));
  // Jakub 17. 12.: no numbered kickers; every chapter opens with its title alone.
  check(`home heads ${w}x${h}: no kicker, one title style outside the scenes`, heads.every(([id, n, t]) => n === undefined && (id === "cisla" || t === heads[0][2])), heads);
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
  // Spec 032: links inside the scenes can be reached and seen with the keyboard.
  await page.evaluate(() => document.querySelector("[data-circle]").scrollIntoView()); await wait(1200);
  await page.focus("[data-circle] [class*=card] a"); await wait(1500);
  check("home circle: the focused story link is on screen", await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return a.matches("[data-circle] a") && a.getAttribute("href") === "/pribehy/ucitelka" && r.top > 80 && r.bottom < innerHeight; }));
  await page.focus("[data-line-call] a"); await wait(3200);
  check("home line: a focused call is brought into view and shown", await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return a.matches("[data-line-call] a") && +getComputedStyle(a.closest("[data-line-call]")).opacity > 0.99 && r.top > 80 && r.bottom < innerHeight; }));
  // Jakub 17. 12. 2026: seven chapters; the removed Návrat's anchor still lands on the numbers.
  check("home: seven chapters keep their anchors and order, #tehdy-ted still lands", (await page.evaluate(() => ["hero", "pribehy-intro", "historie", "mapa", "pribehy", "cisla", "budoucnost"].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? NaN).every((y, i, all) => Number.isFinite(y) && (!i || y > all[i - 1])) && Math.abs(document.getElementById("tehdy-ted").getBoundingClientRect().top - document.getElementById("cisla").getBoundingClientRect().top) < 2)));
  await page.evaluate(() => scrollTo({ top: document.getElementById("historie").getBoundingClientRect().top + scrollY + 10, behavior: "instant" })); await wait(2200);
  const shown = () => page.evaluate(() => [document.querySelector("#historie input").value, document.querySelector("#historie [data-total]").textContent, document.querySelector("#historie [data-moment][data-here] h3").textContent.slice(0, 4)].join());
  await page.focus("#historie input"); for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight"); await wait(2200);
  check("home years: the keyboard moves the year, the map and its words follow", (await shown()) === "1995,19 zemí,1992", await shown());
  const [fx, fy] = await page.evaluate(() => window.__eraMap("fi"));
  await page.mouse.move(fx, fy); await wait(900);
  const said = () => page.evaluate(() => [...document.querySelectorAll("#historie [data-named][data-on]")].map((e) => e.textContent).join());
  check("home years: a country under the pointer says its name and year", /Finsko.*1992/.test(await said()), await said());
  await page.mouse.down(); await page.mouse.move(fx - 160, fy, { steps: 6 }); await wait(900);
  const turned = await page.evaluate(() => window.__eraMap("fi")); await page.mouse.up();
  check("home years: a hand turns the map", Math.hypot(turned[0] - fx, turned[1] - fy) > 40, [fx, fy, turned]);
  await page.evaluate(() => scrollTo({ top: document.getElementById("mapa").getBoundingClientRect().top + scrollY, behavior: "instant" })); await wait(2200);
  await page.getByRole("button", { name: "V roce 2023" }).click(); await wait(3000);
  check("home map: the switch changes the journeys", (await page.evaluate(() => [...document.querySelectorAll("#historie [data-city][data-on]")].map((e) => e.textContent).sort().join())) === "Itálie,Německo,Portugalsko,Slovensko,Španělsko" && (await page.getByRole("button", { name: "V roce 2023" }).getAttribute("aria-pressed")) === "true");
  await page.evaluate(() => { const r = document.querySelector('[data-scene="sectors"]').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + 0.06 * (r.height - innerHeight), behavior: "instant" }); }); await wait(1800);
  await page.getByRole("button", { name: /Odborné vzdělávání/ }).click(); await wait(2600);
  const group = await page.evaluate(() => { const host = document.querySelector('[data-scene="sectors"]'); return [host.dataset.at, host.querySelector("[data-sector][aria-current=true]")?.textContent.slice(0, 8), host.querySelector("[data-figure]").textContent.replace(/\s/g, "")]; });
  check("home sectors: a click goes to the group, its number follows", group.join() === "2,Odborné ,75200", group);
  await page.evaluate(() => document.querySelector('#cisla [data-scene="years"]').scrollIntoView({ block: "center", behavior: "instant" })); await wait(2000);
  await page.getByRole("button", { name: /^2021: vyjelo/ }).click(); await wait(500);
  const chosen = await page.locator('#cisla [data-scene="years"] [aria-live]').textContent();
  check("home numbers: a year says how many left and how many came", /2021: vyjelo 5\s710, přijelo 7\s638/.test(chosen), chosen);
  const left = Math.max(0, Math.round((Date.UTC(2027, 5, 15) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5));
  const days = await page.locator("[data-line] [data-days]").textContent();
  check("home line: the days to 15 June 2027 are right", days.includes(left ? `zbývá ${left} ` : "40 let"), days);
  const strokes = async (sel, f) => {
    await page.evaluate(([q, k]) => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + k * Math.max(0, r.height - innerHeight), behavior: "instant" }); }, [sel, f]); await wait(4200);
    return page.evaluate(async () => {
      let n = 0; const flat = CanvasRenderingContext2D.prototype, deep = WebGL2RenderingContext.prototype, { clearRect } = flat, { clear } = deep;
      flat.clearRect = function (...a) { n++; return clearRect.apply(this, a); }; deep.clear = function (...a) { n++; return clear.apply(this, a); };
      await new Promise((done) => setTimeout(done, 1000));
      flat.clearRect = clearRect; deep.clear = clear;
      return n;
    });
  };
  const drawn = { map: await strokes("#historie", 0.5), numbers: await strokes("#cisla", 0.5), end: await strokes("#budoucnost", 0) };
  check("home drawing: the map lives in sight, nothing else draws", drawn.map > 1 && drawn.numbers === 0 && drawn.end === 0, drawn);
  await page.evaluate(() => document.getElementById("pribehy").scrollIntoView()); await wait(1500);
  await page.locator("#pribehy ol a").nth(3).hover(); await wait(1300); await page.locator("#pribehy ol a").nth(3).click();
  await page.waitForURL("**/pribehy/porto-sos", { timeout: 8000 }); await wait(1500);
  check("home windows: a click walks into the story", (await page.locator("main:visible h1").textContent()).includes("Jakub") && !errors.length, errors);
  await page.goBack(); await page.waitForURL((url) => url.pathname === "/"); await wait(2000);
  check("home: Back returns with the windows closed", (await page.locator("#pribehy li[data-open], #pribehy[data-entering]").count()) === 0 && !errors.length, errors);
  // The Trasa in the margin: six stations (seven chapters since 17. 12.), the click takes you to the chapter.
  await page.evaluate(() => scrollTo({ top: document.getElementById("pribehy-intro").offsetTop + 200, behavior: "instant" })); await wait(900);
  await page.locator("nav[aria-label='Kapitoly úvodu'] a[href='#mapa']").click(); await wait(2200);
  check("home Trasa: six stations, a click goes to its chapter", (await page.locator("nav[aria-label='Kapitoly úvodu'] a").count()) === 6 && Math.abs(await page.evaluate(() => document.getElementById("mapa").getBoundingClientRect().top)) < 90 && (await page.locator("nav[aria-label='Kapitoly úvodu'] a[aria-current]").getAttribute("href")) === "#mapa");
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
  check("home reduced: the circle's four steps, every group's number and the call can be read, no film plays", await page.evaluate(() => {
    const steps = [...document.querySelectorAll("[data-circle] > ol > li")];
    return steps.length === 4 && steps.every((e) => e.getBoundingClientRect().height > 40 && e.checkVisibility({ opacityProperty: true }))
      && [...document.querySelectorAll('[data-scene="sectors"] [data-sector]')].every((b) => /\d/.test(b.innerText))
      && +getComputedStyle(document.querySelector("[data-line-call]")).opacity === 1
      && [...document.querySelectorAll("main video")].every((v) => v.paused);
  }));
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
  // Spec 029: the ending is a wave round one person; words and circle stay apart.
  await to(await page.evaluate(() => document.querySelector("[data-source]").parentElement.getBoundingClientRect().top + scrollY));
  const end = await page.evaluate(() => {
    const c = document.querySelector("[data-source]").getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2;
    return [...document.querySelectorAll("[data-clear] :is(h2, h3, p, a, button)")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent.slice(0, 20), g.getBoundingClientRect()]; }).filter(([, r]) => r.left < 0 || r.right > innerWidth || Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom)) < c.width / 2).map(([n]) => n);
  });
  check(`inside ${id} ${w}x${h}: the ending's words stay off the picture`, !end.length, end);
  // Spec 032: from the picture a line with one loop runs on down the page.
  await to(await page.evaluate(() => document.querySelector("[data-loop-line=story]").parentElement.getBoundingClientRect().bottom + scrollY - innerHeight)); await wait(600);
  const loop = await page.evaluate(() => { const svg = document.querySelector("[data-loop-line=story]"), r = svg.querySelector("path").getBoundingClientRect(); return { drawn: +svg.dataset.drawn, inside: r.left >= 0 && r.right <= innerWidth + 1, long: r.height > 80 }; });
  check(`inside ${id} ${w}x${h}: the line runs on from the picture, all of it on the page`, loop.drawn > 0.99 && loop.inside && loop.long, loop);
  if (id === "valencie") await page.screenshot({ path: `${out}/konec-${w}.png` });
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

/* ---- The stack of years (spec 024) ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/40-let", w, h, { touch });
  const sec = await page.evaluate(() => { const e = document.querySelector("main section"); return [e.offsetTop, e.offsetHeight]; });
  const problems = [];
  for (let k = 0; k < 7; k++) {
    await page.evaluate(([top, height, f]) => scrollTo({ top: top + f * (height - innerHeight), behavior: "instant" }), [...sec, k / 6]); await wait(900);
    const state = await page.evaluate((k) => {
      const covers = [...document.querySelectorAll("[data-cover]")], front = covers[k], r = front.getBoundingClientRect();
      const words = [...front.querySelectorAll("h2, p")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }).filter((b) => b.width && b.height); // a hidden line has no box
      const head = document.querySelector("header[data-film]").getBoundingClientRect().bottom;
      return { now: document.querySelector("[data-now]").textContent, inside: words.every((b) => b.left >= r.left - 1 && b.right <= r.right + 1 && b.bottom <= r.bottom + 1 && b.bottom <= innerHeight + 1), below: r.top >= head - 1, opacity: +getComputedStyle(front).opacity };
    }, k);
    if (!state.now.startsWith(String(k + 1).padStart(2, "0")) || !state.inside || !state.below || state.opacity < 0.99) problems.push({ k, ...state });
    if (k === 3) { await page.screenshot({ path: `${out}/obalky-${w}.png` }); if (deep(w)) await a11y(page, `stack ${w}`); }
  }
  check(`years ${w}x${h}: one cover in front at a time, its words inside it`, !problems.length, problems);
  check(`years ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}
{
  const { context, page, errors } = await open("/40-let");
  await page.getByRole("button", { name: "Další milník" }).click(); await wait(1600);
  await page.getByRole("button", { name: "Další milník" }).click(); await wait(1600);
  check("years: the arrows move one cover at a time", (await page.textContent("[data-now]")).startsWith("03"), await page.textContent("[data-now]"));
  check("years: archive photos are credited as such", (await page.locator("[data-cover]").first().textContent()).includes("Dobová fotografie"));
  check("years: console clean", !errors.length, errors);
  await context.close();
}

/* ---- Spec 032: the line runs through the footer to the yellow button ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/tvoje-era", w, h, { touch });
  const before = await page.evaluate(() => document.querySelector("[data-lively] svg:nth-of-type(3)")?.innerHTML);
  await wait(6500);
  check(`quiz ${w}x${h}: the figure keeps turning into someone else`, before && before !== (await page.evaluate(() => document.querySelector("[data-lively] svg:nth-of-type(3)")?.innerHTML)));
  await page.evaluate(() => document.querySelector("footer a.pill").scrollIntoView({ block: "center", behavior: "instant" })); await wait(3200);
  const call = await page.evaluate(() => {
    const pill = document.querySelector("footer a.pill"), r = pill.getBoundingClientRect(), svg = pill.parentElement.querySelector("[data-loop-line=footer]"), box = svg?.getBoundingClientRect(), path = svg?.querySelector("path"), end = path?.getPointAtLength(path.getTotalLength()), ask = pill.parentElement.previousElementSibling.getBoundingClientRect();
    return { line: Boolean(box && box.width >= innerWidth - 1), drawn: +(svg?.dataset.drawn ?? 0), meets: Boolean(end) && Math.hypot(box.left + end.x - r.left, box.top + end.y - (r.top + r.height / 2)) < 24, inside: r.left > 0 && r.right < innerWidth && r.top > ask.bottom && r.bottom < pill.parentElement.getBoundingClientRect().bottom + 1, touch: r.height };
  });
  check(`footer ${w}x${h}: the line ends at the button, the button stands clear`, call.line && call.drawn > 0.99 && call.meets && call.inside && call.touch >= 44, call);
  if (deep(w)) await page.screenshot({ path: `${out}/paticka-${w}.png` });
  check(`footer ${w}x${h}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await context.close();
}

/* ---- O výročí: through the zero (spec 024) ---- */
for (const [w, h, touch] of [[1440, 900], [390, 844, true]]) {
  const { context, page, errors } = await open("/o-projektu", w, h, { touch });
  const height = await page.evaluate(() => document.querySelector("main section").offsetHeight);
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), height - h); await wait(1400);
  const end = await page.evaluate(() => ({ veil: +getComputedStyle(document.querySelector("[data-veil]")).opacity, words: +getComputedStyle(document.querySelector("[data-words]")).opacity, title: getComputedStyle(document.querySelector("#gate-title")).color }));
  check(`about ${w}: the flight through the zero ends on the film and its title`, end.veil < 0.05 && end.words > 0.95 && end.title === "rgb(255, 255, 255)" && !errors.length, { ...end, errors });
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
  if (path === "/40-let") check("reduced years: every cover can be read in turn", await page.evaluate(() => [...document.querySelectorAll("[data-cover]")].every((e) => e.getBoundingClientRect().height > 200 && getComputedStyle(e).opacity === "1")));
  if (path === "/tvoje-era") {
    await page.getByRole("button", { name: "Začít skládat" }).click(); await page.click(submit); await wait(250);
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
  ["leafing through the years", "/40-let", async (page) => { for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 700); await wait(450); } }],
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
