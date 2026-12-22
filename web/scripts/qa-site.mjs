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
    return { e, name: (e.textContent || e.tagName).trim().slice(0, 24), r: (e.matches("input") ? e : g).getBoundingClientRect() };
  }).filter(({ r }) => r.width > 2);
  boxes.forEach((a, i) => {
    if (a.r.top < head - 1 || a.r.bottom > innerHeight + 1 || a.r.left < 0 || a.r.right > innerWidth + 1) bad.push([a.name, "outside", Math.round(a.r.top), Math.round(a.r.bottom), Math.round(a.r.right)]);
    // Line boxes of big type overlap a little; the letters do not.
    boxes.slice(i + 1).forEach((b) => { if (!a.e.contains(b.e) && !b.e.contains(a.e) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 9) bad.push([a.name, b.name]); });
  });
  return bad;
}, scene);
/* The film's window in the chain, read from its clip path: a box with round corners. */
const chainWindow = () => {
  const [sides, round = "0"] = getComputedStyle(document.querySelector("[data-chain-film]")).clipPath.replace(/^inset\(|\)$/g, "").split(" round ");
  const [t, r = t, b = t, l = r] = sides.split(" ").map(parseFloat);
  return { l, t, r: innerWidth - r, b: innerHeight - b, round: parseFloat(round) };
};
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
  await page.evaluate(`window.__chain = ${chainWindow}`);
  for (let i = 0; i < 4; i++) {
    await to("[data-chain]", i / 3); await wait(500);
    const state = await page.evaluate(() => {
      const view = document.querySelector("[data-chain-film] video").getBoundingClientRect(), hole = window.__chain();
      return { seen: [...document.querySelectorAll("[data-chain] li")].map((e) => +(+getComputedStyle(e).opacity).toFixed(2)), hole, covered: view.left <= hole.l + 1 && view.right >= hole.r - 1 && view.top <= hole.t + 1 && view.bottom >= hole.b - 1 };
    });
    const bad = await tidy(page, "[data-chain]");
    if (bad.length || !state.covered || state.seen[i] < 0.99 || state.seen.some((v, k) => k !== i && v > 0.01)) problems.push({ i, bad, ...state });
    if (i > 1) await page.screenshot({ path: `${out}/retez-${w}-${i}.png` });
  }
  check(`chain ${w}x${h}: one step at a time, all of it on screen, the film fills its window`, !problems.length, problems);
  const touching = [];
  for (let k = 0; k <= 60; k++) {
    await page.evaluate((f) => { const r = document.querySelector("[data-chain]").getBoundingClientRect(); scrollTo({ top: r.top + scrollY + f * (r.height - innerHeight), behavior: "instant" }); }, k / 60);
    await wait(90);
    const hit = await page.evaluate(() => {
      const n = window.__chain();
      return [...document.querySelectorAll("[data-chain] li")].slice(1).flatMap((li, i) => +getComputedStyle(li).opacity < 0.05 ? [] : [...li.children].filter((e) => {
        const g = document.createRange(); g.selectNodeContents(e);
        return [...g.getClientRects()].some((r) => {
          // Inside the line box, capitals and accents take about the middle three quarters.
          const pad = r.height * 0.12, top = r.top + pad, bottom = r.bottom - pad;
          // The nearest point of the window without its round corners.
          const dx = Math.max(0, n.l + n.round - r.right, r.left - (n.r - n.round)), dy = Math.max(0, n.t + n.round - bottom, top - (n.b - n.round));
          return Math.hypot(dx, dy) < n.round || (!n.round && !dx && !dy);
        });
      }).map((e) => [i + 2, e.tagName]));
    });
    if (hit.length) touching.push([k, hit]);
  }
  check(`chain ${w}x${h}: words never touch the film on the way`, !touching.length, touching);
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
  // Spec 029: the number scenes come one at a time, each with its crowd.
  const scenes = [], messy = [];
  for (let k = 0; k <= 12; k++) {
    await to("#cisla", k / 12); await wait(k % 2 ? 0 : 2400);
    scenes.push(await page.evaluate(() => [...document.querySelectorAll("#cisla [data-scene]")].filter((e) => +getComputedStyle(e).opacity > 0.05 && getComputedStyle(e).visibility === "visible").length));
    if (k % 2) continue;
    const bad = await tidy(page, "#cisla");
    // The crowd is drawn by the graphics card, so it is counted in the picture itself.
    const ink = await page.evaluate(async (shot) => { const image = await createImageBitmap(await (await fetch(shot)).blob()), c = new OffscreenCanvas(image.width >> 1, image.height >> 1), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(image, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 90 && d[i + 2] > 110 && d[i + 2] < 215) n++; return +(400 * n / d.length).toFixed(2); }, `data:image/png;base64,${(await page.screenshot()).toString("base64")}`);
    const said = await page.evaluate(() => [...document.querySelectorAll("#cisla [data-scene][data-here] :is(h3, p)")].filter((e) => +getComputedStyle(e).opacity > 0.9).length);
    if (!said) messy.push([k / 2, "no words"]);
    if (bad.length || ink < 1) messy.push([k / 2, bad, ink]);
    await page.screenshot({ path: `${out}/cisla-${w}-${k / 2}.png` });
  }
  check(`home numbers ${w}x${h}: never two scenes at once`, scenes.every((n) => n <= 1), scenes);
  check(`home numbers ${w}x${h}: every scene is tidy and has its crowd`, !messy.length, messy);
  // Spec 031: the countdown stands whole on the screen, its words inside it.
  await page.evaluate(() => document.querySelector("[data-countdown] canvas").parentElement.scrollIntoView({ block: "center", behavior: "instant" })); await wait(1500);
  const ring = await page.evaluate(() => { const box = document.querySelector("[data-countdown] canvas").parentElement.getBoundingClientRect(), words = document.querySelector("[data-days]").getBoundingClientRect(); return { fits: words.left > 8 && words.right < innerWidth - 8 && words.top > box.top && words.bottom < box.bottom && box.height <= innerHeight, w: words.width }; });
  check(`home countdown ${w}x${h}: the number fits its ring`, ring.fits, ring);
  if ([1440, 390, 320].includes(w)) await page.screenshot({ path: `${out}/odpocet-${w}.png` });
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
  await page.evaluate(() => document.querySelector("[data-chain]").scrollIntoView()); await wait(1200);
  await page.focus("[data-chain] a"); await wait(2600);
  check("home chain: a focused link is brought into view", await page.evaluate(() => { const a = document.querySelector("[data-chain] a"), r = a.getBoundingClientRect(); return document.activeElement === a && getComputedStyle(a.parentElement).opacity === "1" && r.top > 80 && r.bottom < innerHeight; }));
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
  await page.evaluate(() => { const r = document.getElementById("cisla").getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (2 / 6) * (r.height - innerHeight), behavior: "instant" }); }); await wait(2600);
  await page.getByRole("button", { name: /Odborné vzdělávání/ }).click(); await wait(500);
  check("home numbers: a group says who belongs to it", (await page.locator('#cisla [data-scene="2"] [aria-pressed=true]').count()) === 1 && !(await page.locator('#cisla [data-scene="2"] [aria-live]').textContent()).startsWith("Klepni"), await page.locator('#cisla [data-scene="2"] [aria-live]').textContent());
  // The crowds draw only while someone can see them move.
  await page.evaluate(() => { const r = document.getElementById("cisla").getBoundingClientRect(); scrollTo({ top: r.top + scrollY + 0.5 * (r.height - innerHeight), behavior: "instant" }); }); await wait(2600);
  await page.getByRole("button", { name: /^2021: vyjelo/ }).click(); await wait(500);
  const chosen = await page.locator('#cisla [data-scene="3"] [aria-live]').textContent();
  check("home numbers: a year says how many left and how many came", /2021: vyjelo 5\s710, přijelo 7\s638/.test(chosen), chosen);
  await page.evaluate(() => document.querySelector("[data-countdown]").scrollIntoView({ block: "center", behavior: "instant" })); await wait(1500);
  const left = Math.max(0, Math.round((Date.UTC(2027, 5, 15) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5));
  check("home countdown: the days to 15 June 2027 are right", (await page.locator("[data-days]").textContent()).startsWith(left ? String(left) : "40 let"), await page.locator("[data-days]").textContent());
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
  const drawn = { dopad: await strokes("[data-chain]", 1), map: await strokes("#historie", 0.5), numbers: await strokes("#cisla", 0.5), end: await strokes("#budoucnost", 0) };
  check("home crowds: everything in sight lives, nothing out of sight draws", drawn.dopad > 1 && drawn.map > 1 && drawn.numbers > 1 && drawn.end === 0, drawn);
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
  // Spec 029: the ending is a wave round one person; words and circle stay apart.
  await to(await page.evaluate(() => document.querySelector("[data-source]").parentElement.getBoundingClientRect().top + scrollY));
  const end = await page.evaluate(() => {
    const c = document.querySelector("[data-source]").getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2;
    return [...document.querySelectorAll("[data-clear] :is(h2, h3, p, a, button)")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent.slice(0, 20), g.getBoundingClientRect()]; }).filter(([, r]) => r.left < 0 || r.right > innerWidth || Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom)) < c.width / 2).map(([n]) => n);
  });
  check(`inside ${id} ${w}x${h}: the ending's words stay off the picture`, !end.length, end);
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

/* ---- Spec 030: people walk through the footer to the yellow button ---- */
for (const [w, h, touch] of SIZES) {
  const { context, page, errors } = await open("/tvoje-era", w, h, { touch });
  const before = await page.evaluate(() => document.querySelector("[data-lively] svg:nth-of-type(3)")?.innerHTML);
  await wait(6500);
  check(`quiz ${w}x${h}: the figure keeps turning into someone else`, before && before !== (await page.evaluate(() => document.querySelector("[data-lively] svg:nth-of-type(3)")?.innerHTML)));
  await page.evaluate(() => document.querySelector("footer a.pill").scrollIntoView({ block: "center", behavior: "instant" })); await wait(3200);
  const call = await page.evaluate(() => {
    const pill = document.querySelector("footer a.pill"), r = pill.getBoundingClientRect(), people = pill.parentElement.querySelector("canvas")?.getBoundingClientRect(), ask = pill.parentElement.previousElementSibling.getBoundingClientRect();
    return { canvas: Boolean(people && people.width >= innerWidth - 1), inside: r.left > 0 && r.right < innerWidth && r.top > ask.bottom && r.bottom < pill.parentElement.getBoundingClientRect().bottom + 1, touch: r.height };
  });
  check(`footer ${w}x${h}: the crowd ends at the button, the button stands clear`, call.canvas && call.inside && call.touch >= 44, call);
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
