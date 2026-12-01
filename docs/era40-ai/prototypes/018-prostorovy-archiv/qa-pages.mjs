#!/usr/bin/env node
/* QA for the shared shell and the subpages (spec 019). Nothing is ever sent.
 *   node qa-pages.mjs [url] [out]   (start serve.py first) */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(fileURLToPath(new URL("../../../../web/package.json", import.meta.url)));
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const url = process.argv[2] ?? "http://127.0.0.1:3081/";
const out = process.argv[3] ?? "/private/tmp/era40-019-qa";
mkdirSync(out, { recursive: true });
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); if (!ok) console.log("FAIL", name, JSON.stringify(detail ?? null).slice(0, 900)); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu"] });
const posts = [];

async function open(file, w, h, { touch = false, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? "reduce" : "no-preference", acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning", "assert"].includes(m.type()) && errors.push(m.text()));
  page.on("request", (r) => r.method() !== "GET" && posts.push(r.url()));
  await page.goto(url + file, { waitUntil: "networkidle" });
  await wait(2500);
  return { context, page, errors };
}
const overflow = (page) => page.evaluate((w) => Math.max(innerWidth, document.documentElement.scrollWidth) - w, page.viewportSize().width);
async function a11y(page, name) {
  await page.evaluate(axe);
  const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => [n.target.join(" "), n.any[0]?.message]) })));
  check(`${name}: no serious accessibility findings`, !found.some((v) => ["serious", "critical"].includes(v.impact)), found);
}
/* Visible text or controls must not leave the screen sideways or overlap. */
const collide = (page, selectors) => page.evaluate((list) => {
  const boxes = list.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => {
    let r = e.getBoundingClientRect();
    if (!e.matches("button, a, input, .stops, #shell, .figure, .year, .moment h2")) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
    return { s, l: r.left, t: r.top, r: r.right, b: r.bottom };
  }));
  const bad = [];
  boxes.forEach((a, i) => {
    if (a.l < -1 || a.r > innerWidth + 1 || a.b > innerHeight + 1) bad.push([a.s, "outside", Math.round(a.l), Math.round(a.r), Math.round(a.b)]);
    boxes.slice(i + 1).forEach((b) => { if (a.l < b.r - 2 && a.r > b.l + 2 && a.t < b.b - 2 && a.b > b.t + 2) bad.push([a.s, b.s]); });
  });
  return bad;
}, selectors);

const SIZES = [[1920, 1080], [1440, 900], [1280, 640], [1100, 800], [768, 1024, true], [390, 844, true], [360, 740, true], [320, 568, true]];
for (const [w, h, touch] of SIZES) {
  const size = `${w}x${h}`;
  { // Anniversary
    const { context, page, errors } = await open("vyroci.html", w, h, { touch });
    await page.screenshot({ path: `${out}/vyroci-${size}-0.png` });
    let bad = await collide(page, ["#shell", ".opening h1", ".opening .lead", "#begin", ".stops"]);
    check(`vyroci ${size}: opening is clear`, !bad.length, bad);
    const problems = [];
    for (let n = 1; n <= 7; n++) {
      await page.evaluate((k) => { __time.go(k); }, n);
      await wait(1100);
      bad = await collide(page, ["#shell", ".year", ".moment h2", "#m-text", ".moment .note", ".stops"]);
      const card = await page.evaluate(() => {
        // The card at rest is the one sheet in focus; its text must stay clear.
        const years = [0, 11, 17, 20, 27, 34, 40];
        const i = Math.round(__time.state.u) - 1;
        const c = __time.sheets[years[i]].el.getBoundingClientRect();
        const hits = [...document.querySelectorAll(".year, .moment h2, #m-text")].filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return c.left < r.right - 2 && c.right > r.left + 2 && c.top < r.bottom - 2 && c.bottom > r.top + 2; }).map((e) => e.className || e.id);
        const head = document.getElementById("shell").getBoundingClientRect().bottom;
        return { on: document.getElementById("moment").classList.contains("is-on"), hits, top: c.top - head, left: c.left };
      });
      if (bad.length || !card.on || card.hits.length || card.top < 0 || card.left < 0) problems.push({ n, bad, card });
      if (n === 2 || n === 6) await page.screenshot({ path: `${out}/vyroci-${size}-${n}.png` });
    }
    check(`vyroci ${size}: every milestone is clear`, !problems.length, problems);
    for (const id of ["kolem-nas", "oslavte", "o-vyroci"]) {
      await page.evaluate((x) => { document.getElementById(x).scrollIntoView(); }, id);
      await wait(id === "kolem-nas" ? 2300 : 400);
      if (id === "kolem-nas") {
        bad = await page.evaluate(() => [...document.querySelectorAll(".value")].map((e) => e.getBoundingClientRect().right - innerWidth).filter((x) => x > 0));
        check(`vyroci ${size}: values fit`, !bad.length, bad);
      }
      await page.screenshot({ path: `${out}/vyroci-${size}-${id}.png` });
    }
    check(`vyroci ${size}: no overflow`, (await overflow(page)) <= 0, await overflow(page));
    check(`vyroci ${size}: console clean`, !errors.length, errors);
    if (size === "1440x900" || size === "390x844") await a11y(page, `vyroci ${size}`);
    await context.close();
  }
  { // Quiz
    const { context, page, errors } = await open("kviz.html", w, h, { touch });
    await page.screenshot({ path: `${out}/kviz-${size}-0.png` });
    let bad = await collide(page, ["#shell", ".intro h1", ".intro .lead", "#start", ".intro .note"]);
    check(`kviz ${size}: intro is clear`, !bad.length, bad);
    if (size === "1440x900" || size === "390x844") await a11y(page, `kviz intro ${size}`);
    await page.click("#start"); await wait(1200);
    const problems = [];
    for (let n = 0; n < 6; n++) {
      const active = n % 4;
      await page.evaluate((i) => { __quiz.select(i); }, active);
      await wait(900);
      bad = await collide(page, ["#shell", "#count", "#question", "#prev", "#pick"]);
      const fit = await page.evaluate(() => {
        const f = document.getElementById("fan").getBoundingClientRect();
        const card = document.querySelector(".card:has(:checked)").getBoundingClientRect();
        const say = document.querySelector(".card:has(:checked) .say");
        const q = document.getElementById("question").getBoundingClientRect(), b = document.getElementById("pick").getBoundingClientRect();
        return { top: card.top - q.bottom, bottom: b.top - card.bottom, clipped: say.scrollHeight > say.clientHeight + 1, h: Math.round(f.height) };
      });
      if (bad.length || fit.top < -2 || fit.bottom < 0 || fit.clipped) problems.push({ n, bad, fit });
      if (n === 0 || n === 3) await page.screenshot({ path: `${out}/kviz-${size}-q${n}.png` });
      if (n === 2 && size === "390x844") await a11y(page, "kviz question");
      await page.click("#pick");
      await wait(1900);
    }
    check(`kviz ${size}: every question fits`, !problems.length, problems);
    check(`kviz ${size}: ends with a result`, await page.evaluate(() => !document.getElementById("result").hidden && document.activeElement.id === "name"), null);
    const wide = [];
    for (const t of ["dobrodruh", "spojovatel", "snilek", "menic", "kuchyn", "slova"]) {
      await page.evaluate((x) => { __quiz.finish(x); }, t);
      await wait(1500);
      bad = await page.evaluate(() => [...document.querySelectorAll("#result > *, #result button")].filter((e) => e.checkVisibility()).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right - innerWidth; }).filter((x) => x > 0));
      if (bad.length) wide.push([t, bad]);
      if (t === "kuchyn" || t === "spojovatel") await page.screenshot({ path: `${out}/kviz-${size}-${t}.png` });
    }
    check(`kviz ${size}: every result fits`, !wide.length, wide);
    check(`kviz ${size}: no overflow`, (await overflow(page)) <= 0, await overflow(page));
    check(`kviz ${size}: console clean`, !errors.length, errors);
    if (size === "1440x900") await a11y(page, "kviz result");
    await context.close();
  }
  { // Letter
    const { context, page, errors } = await open("zapojte-se.html", w, h, { touch });
    await page.screenshot({ path: `${out}/dopis-${size}-0.png` });
    check(`dopis ${size}: no overflow`, (await overflow(page)) <= 0, await overflow(page));
    const cut = await page.evaluate(() => { const r = document.getElementById("letter").getBoundingClientRect(); return { l: r.left, r: innerWidth - r.right }; });
    check(`dopis ${size}: letter fits the width`, cut.l >= 0 && cut.r >= 0, cut);
    if (size === "1440x900" || size === "390x844") await a11y(page, `dopis ${size}`);
    check(`dopis ${size}: console clean`, !errors.length, errors);
    await context.close();
  }
}

/* Quiz by keyboard, going back, drag, and the sticker itself. */
{
  const { context, page, errors } = await open("kviz.html", 1440, 900);
  await page.focus("#start"); await page.keyboard.press("Enter"); await wait(1200);
  check("quiz starts with an empty paper figure", (await page.evaluate(() => [...document.querySelectorAll("#figure [data-layer]")].map((e) => e.dataset.layer).join())) === "blank", null);
  await page.keyboard.press("Tab"); await page.keyboard.press("ArrowRight"); await wait(800);
  check("arrow keys turn the cards", (await page.evaluate(() => document.querySelector(":checked").value)) === "1", null);
  await page.keyboard.press("Enter"); await wait(1900);
  check("Enter adds the piece", (await page.locator('#figure [data-layer="back"]').count()) === 1 && (await page.locator("#count").textContent()) === "2 ze 6", null);
  await page.click("#prev"); await wait(1200);
  check("going back takes the piece off and keeps the answer", (await page.locator('#figure [data-layer="back"]').count()) === 0 && (await page.evaluate(() => document.querySelector(":checked").value)) === "1", null);
  const b = await page.locator("#fan").boundingBox();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + 150); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 - 180, b.y + 150, { steps: 8 }); await page.mouse.up(); await wait(1000);
  check("mouse drag turns one card on", (await page.evaluate(() => document.querySelector(":checked").value)) === "2", await page.evaluate(() => document.querySelector(":checked").value));
  await page.click("#pick"); await wait(400);
  await page.click("#pick", { force: true }).catch(() => {}); await wait(2200);
  check("double click answers once", (await page.locator("#count").textContent()) === "2 ze 6", await page.locator("#count").textContent());
  for (const t of ["dobrodruh", "spojovatel", "snilek", "menic", "kuchyn", "slova"]) {
    await page.evaluate((x) => { __quiz.finish(x); }, t); await wait(900);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
    const path = `${out}/samolepka-${t}.png`;
    await download.saveAs(path);
    const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const at = (x, y) => data[(y * info.width + x) * 4 + 3];
    let edge = 0;
    for (let x = 0; x < info.width; x++) edge += at(x, 0) + at(x, info.height - 1);
    for (let y = 0; y < info.height; y++) edge += at(0, y) + at(info.width - 1, y);
    check(`sticker ${t}: 1080 × 1350, transparent, nothing cut off`, info.width === 1080 && info.height === 1350 && at(4, 4) === 0 && at(540, 500) === 255 && edge === 0, { edge, w: info.width });
  }
  check("quiz stores nothing", await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length === 0), null);
  check("quiz console clean", !errors.length, errors);
  await context.close();
}
{ // Finger
  const { context, page } = await open("kviz.html", 390, 844, { touch: true });
  await page.tap("#start"); await wait(1300);
  const cdp = await context.newCDPSession(page);
  const send = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
  const b = await page.locator("#fan").boundingBox();
  const y = b.y + b.height / 2;
  await send("touchStart", [{ x: 260, y }]);
  for (const x of [240, 210, 170, 130]) { await send("touchMove", [{ x, y }]); await wait(30); }
  await send("touchEnd", []); await wait(1100);
  check("finger turns the cards", (await page.evaluate(() => document.querySelector(":checked").value)) === "1", await page.evaluate(() => document.querySelector(":checked").value));
  await page.tap("#pick"); await wait(2000);
  check("phone answers after a swipe", (await page.locator("#count").textContent()) === "2 ze 6", await page.locator("#count").textContent());
  await context.close();
}

/* Letter: errors, all three paths, flight, and starting again. */
for (const [w, h, touch, reduced] of [[1440, 900], [390, 844, true], [1440, 900, false, true]]) {
  const name = `letter ${w}${reduced ? " reduced" : ""}`;
  const { context, page, errors } = await open("zapojte-se.html", w, h, { touch, reduced });
  await page.click("#send");
  check(`${name}: empty form names the first error`, await page.evaluate(() => document.activeElement.id === "name" && !!document.getElementById("name-error") && document.activeElement.getAttribute("aria-describedby") === "name-error"), await page.evaluate(() => document.activeElement.id));
  await page.fill("#name", "Testovací jméno"); await page.fill("#email", "test@example.test"); await page.fill("#to", "Valencie");
  await page.fill("#year", "1970"); await page.fill("#story", "Dnes vedu tandemy pro nové studenty."); await page.check("#privacy");
  check(`${name}: letter follows the typing`, (await page.textContent("#l-to")) === "Valencie" && (await page.textContent("#l-name")) === "Testovací jméno", null);
  await page.click("#send");
  check(`${name}: impossible year is refused`, await page.evaluate(() => document.activeElement.id === "year"), null);
  await page.fill("#year", "2019");
  await page.screenshot({ path: `${out}/${name.replace(/ /g, "-")}.png` });
  await page.click("#send");
  await page.waitForFunction(() => !document.getElementById("done").hidden, null, { timeout: 9000 });
  await wait(1200);
  const s = await page.evaluate(() => ({ focus: document.activeElement.id, text: document.getElementById("done").innerText, y: scrollY, wake: getComputedStyle(document.querySelector("#wake path")).visibility, d: document.querySelector("#wake path").getAttribute("d") }));
  check(`${name}: says that nothing was saved or sent`, s.focus === "done-title" && s.text.includes("nic neuložilo ani neodeslalo") && s.y === 0 && (!s.d || s.wake === "hidden"), s);
  await page.click("#again"); await wait(900);
  check(`${name}: can start again with an empty form`, await page.evaluate(() => !document.getElementById("form").hidden && !document.getElementById("name").value && !document.getElementById("send").disabled && document.getElementById("l-name").classList.contains("is-empty")), null);
  for (const path of ["vyjet", "organizace"]) {
    await page.check(`input[value="${path}"]`, { force: true }); await wait(1300);
    const shown = await page.evaluate((p) => ({ wrong: [...document.querySelectorAll("[data-for]")].some((e) => e.hidden === (e.dataset.for === p)), hash: location.hash }), path);
    check(`${name}: ${path} shows its own fields`, !shown.wrong && shown.hash === "#" + path, shown);
  }
  check(`${name}: console clean`, !errors.length, errors);
  await context.close();
}

/* Menu, skip link, anchors, reduced motion and page changes. */
for (const [w, h, touch] of [[1440, 900], [390, 844, true], [320, 568, true]]) {
  const { context, page } = await open("kviz.html", w, h, { touch });
  await page.keyboard.press("Tab");
  check(`menu ${w}: skip link is first`, await page.evaluate(() => document.activeElement.classList.contains("skip")), null);
  await page.click("#menu-open"); await wait(1000);
  const m = await page.evaluate(() => ({ links: [...document.querySelectorAll("#menu li a")].map((a) => a.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth && r.height >= 24), current: document.querySelectorAll("#menu li [aria-current]").length, scroll: document.getElementById("menu").scrollWidth - document.getElementById("menu").clientWidth, logo: getComputedStyle(document.querySelector("#menu .brand")).color }));
  check(`menu ${w}: links fit, one is current, logo is Erasmus+ blue`, m.links && m.current === 1 && m.scroll <= 0 && m.logo === "rgb(0, 68, 148)", m);
  await page.screenshot({ path: `${out}/menu-${w}.png` });
  if (w !== 320) await a11y(page, `menu ${w}`);
  await page.keyboard.press("Escape"); await wait(500);
  check(`menu ${w}: Escape returns focus`, await page.evaluate(() => !document.getElementById("menu").open && document.activeElement.id === "menu-open"), null);
  await page.click("#menu-open"); await wait(900);
  await page.click('#menu a[href="vyroci.html#oslavte"]');
  await page.waitForURL(/oslavte/); await wait(2600);
  const top = await page.evaluate(() => document.getElementById("oslavte").getBoundingClientRect().top);
  check(`menu ${w}: opens the right section`, Math.abs(top) < 160, top);
  await page.click("#menu-open"); await wait(900);
  await page.click('#menu a[href="vyroci.html#kolem-nas"]'); await wait(1200);
  check(`menu ${w}: works inside the same page`, (await page.evaluate(() => !document.getElementById("menu").open && Math.abs(document.getElementById("kolem-nas").getBoundingClientRect().top) < 160)), await page.evaluate(() => document.getElementById("kolem-nas").getBoundingClientRect().top));
  await context.close();
}
for (const file of ["vyroci.html", "kviz.html", "zapojte-se.html"]) {
  const { context, page, errors } = await open(file, 390, 844, { touch: true, reduced: true });
  if (file === "vyroci.html") check("reduced years: a plain list of seven", (await page.locator(".years-list li").count()) === 7 && !(await page.locator("#sheets").isVisible()), null);
  if (file === "kviz.html") {
    await page.click("#start"); await page.click("#pick"); await wait(200);
    check("reduced quiz: works at once", (await page.locator("#count").textContent()) === "2 ze 6", null);
  }
  check(`reduced ${file}: no running animation`, (await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)) === 0, null);
  check(`reduced ${file}: no overflow, console clean`, (await overflow(page)) <= 0 && !errors.length, errors);
  await page.screenshot({ path: `${out}/reduced-${file}.png`, fullPage: file === "vyroci.html" });
  await context.close();
}
{
  const pages = ["index.html", "vyroci.html", "kviz.html", "zapojte-se.html"];
  const missed = [];
  let moves = 0;
  for (const a of pages) for (const b of pages) if (a !== b) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => addEventListener("pagereveal", (e) => { window.__vt = !!e.viewTransition; }));
    await page.goto(url + a, { waitUntil: "networkidle" }); await wait(700);
    await page.click(`#shell a[href="${b}"]:not(.brand)`);
    await page.waitForURL("**/" + b); await wait(1500);
    moves++;
    if (!(await page.evaluate(() => window.__vt)) || errors.length) missed.push([a, b, errors]);
    await context.close();
  }
  check(`all ${moves} page changes play the transition`, !missed.length, missed);
}
{
  const { context, page } = await open("vyroci.html", 1440, 900);
  const frames = await page.evaluate(async () => {
    const times = [], start = performance.now(), max = document.getElementById("time").offsetHeight - innerHeight;
    let last = start;
    while (performance.now() < start + 6000) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      times.push(now - last); last = now;
      scrollTo(0, (max * (now - start)) / 6000);
    }
    times.sort((x, y) => x - y);
    return { frames: times.length, median: +times[times.length >> 1].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1), worst: +times.at(-1).toFixed(1) };
  });
  check("years scroll: 95 % of frames under 20 ms (this Mac)", frames.p95 < 20, frames);
  console.log("frames", JSON.stringify(frames));
  await context.close();
}
check("no page sent any data", !posts.length, posts);

await browser.close();
const failed = results.filter((r) => !r.ok).length;
writeFileSync(`${out}/results.json`, JSON.stringify({ url, checks: results.length, failed, results }, null, 2));
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
