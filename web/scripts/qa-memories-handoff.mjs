// Scroll-driven paper handoff, reversible geometry, and static fallbacks.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";

const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://127.0.0.1:3040" },
    baseline: { type: "string" },
    out: { type: "string", default: "qa/memories-handoff" },
  },
});
await mkdir(values.out, { recursive: true });
const browser = await chromium.launch();
const hostSelector = '[aria-label="Cestovní vzpomínky"]';

async function jump(page, phase) {
  await page.evaluate(({ selector, phase }) => {
    const host = document.querySelector(selector);
    const center = (index) => {
      const stop = host.querySelector(`[data-stop="${index}"]`);
      const figure = stop.querySelector("figure");
      return stop.offsetTop + figure.offsetTop + figure.offsetHeight / 2;
    };
    const y = host.getBoundingClientRect().top + scrollY - innerHeight * 0.55;
    window.scrollTo({ top: y + center(1) + (center(2) - center(1)) * phase, behavior: "instant" });
  }, { selector: hostSelector, phase });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

async function inspect(page) {
  return page.locator(hostSelector).evaluate((host) => {
    const path = host.querySelector("path");
    const dot = host.querySelector("circle");
    const print = host.querySelector("[data-return-print]");
    const backgrounds = [...host.querySelectorAll("[data-background-print]")];
    const figures = [...host.querySelectorAll("figure")];
    const root = host.getBoundingClientRect();
    const length = path.getTotalLength();
    const error = (x, y) => {
      let low = 0;
      let high = length;
      while (high - low > 0.01) {
        const mid = (low + high) / 2;
        if (path.getPointAtLength(mid).y < y) low = mid;
        else high = mid;
      }
      return Math.abs(path.getPointAtLength(high).x - x);
    };
    const locate = (el) => {
      const rect = el.getBoundingClientRect();
      return error(rect.left - root.left, rect.top + rect.height / 2 - root.top);
    };
    return {
      d: path.getAttribute("d"),
      trail: host.querySelector("[data-handoff-path]").getAttribute("d"),
      point: [dot.cx.baseVal.value, dot.cy.baseVal.value],
      errors: [error(dot.cx.baseVal.value, dot.cy.baseVal.value), ...figures.map(locate), locate(print)],
      transforms: figures.map((el) => el.style.transform),
      backgrounds: backgrounds.map((plate) => plate.style.transform),
      cut: figures[1].style.getPropertyValue("--paper-cut"),
      flight: print.style.transform,
      aperture: print.style.clipPath,
      visibility: getComputedStyle(print).visibility,
      overflow: document.documentElement.scrollWidth - innerWidth,
      lenis: document.documentElement.classList.contains("lenis"),
    };
  });
}

try {
  for (const [name, width, height] of [["desktop", 1440, 900], ["mobil", 390, 844]]) {
    const mobile = name === "mobil";
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    await context.route("**/api/kontakty", (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    async function open(target, url) {
      await target.goto(url, { waitUntil: "domcontentloaded" });
      await target.locator(`${hostSelector}[data-ready]`).waitFor({ state: "attached" });
      await target.evaluate(() => document.fonts.ready);
    }
    await open(page, values.url);

    const baseline = values.baseline && await context.newPage();
    let reference;
    if (baseline) {
      await open(baseline, values.baseline);
      await jump(baseline, 0.19);
      reference = await baseline.locator(hostSelector).evaluate((host) => ({
        d: host.querySelector("path").getAttribute("d"),
        point: [host.querySelector("circle").cx.baseVal.value, host.querySelector("circle").cy.baseVal.value],
        transforms: [...host.querySelectorAll("figure")].map((el) => el.style.transform),
      }));
      await baseline.close();
    }

    const forward = new Map();
    const phases = [0, 0.07, 0.19, 0.28, 0.4, 0.53, 0.66, 0.8, 0.9, 1];
    for (const phase of phases) {
      await jump(page, phase);
      const state = await inspect(page);
      assert.equal(state.overflow, 0, `${name} overflow at ${phase}`);
      if (mobile) assert.equal(state.lenis, false, "mobile scroll is native");
      assert.ok(state.errors.every((value) => value <= 1), `${name} route alignment at ${phase}: ${state.errors}`);
      assert.equal(state.d, state.trail, `${name} yellow trail shares the route`);
      forward.set(phase, state);
    }
    for (const phase of phases.toReversed()) {
      await jump(page, phase);
      assert.deepEqual(await inspect(page), forward.get(phase), `${name} reverse at ${phase}`);
    }
    if (reference) {
      const sample = forward.get(0.19);
      assert.equal(sample.d, reference.d, `${name} baseline path`);
      assert.deepEqual(sample.point, reference.point, `${name} baseline traveller`);
      assert.deepEqual(sample.transforms, reference.transforms, `${name} baseline figure origins`);
    }
    assert.notDeepEqual(forward.get(0).backgrounds, forward.get(1).backgrounds);
    assert.equal(forward.get(0).visibility, "hidden");
    assert.equal(forward.get(0.19).visibility, "visible");
    assert.ok(parseFloat(forward.get(0.19).cut) > 0 && parseFloat(forward.get(0.19).cut) < 100);
    assert.ok(forward.get(0.53).flight, `${name} print still travelling`);
    assert.equal(forward.get(1).flight, "", `${name} print settled`);

    await jump(page, 1);
    await jump(page, 0.19);
    assert.deepEqual(await inspect(page), forward.get(0.19), `${name} fast reverse jump`);
    for (const [label, phase] of [["zapis", 0.035], ["predavka", 0.19], ["navrat", mobile ? 1.24 : 1]]) {
      await jump(page, phase);
      const assets = label === "navrat" ? [2] : label === "predavka" ? [1, 2] : [1];
      for (const index of assets) {
        await page.locator(`${hostSelector} [data-stop="${index}"] figure img`).evaluate((image) => image.decode());
      }
      await page.screenshot({ path: resolve(values.out, `ERA40-062-${name}-${label}.png`) });
    }

    const link = page.getByRole("link", { name: /K historii Erasmu/ });
    await page.keyboard.press("Tab");
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#historie");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(`${hostSelector}:not([data-ready])`).waitFor({ state: "attached" });
    for (const phase of [0, 0.5, 1]) {
      await jump(page, phase);
      const state = await inspect(page);
      assert.equal(state.overflow, 0);
      assert.equal(state.visibility, "visible");
      assert.ok(state.backgrounds.every((transform) => transform === ""));
      assert.equal(state.cut, "");
      assert.equal(state.flight, "");
      assert.equal(state.aperture, "");
      assert.ok(state.transforms.every((transform) => transform === ""));
    }
    assert.deepEqual(errors, []);
    console.log(`${name}: phase geometry ≤ 1 px, reverse, fast jump, keyboard anchor, reduced motion, overflow OK`);
    await context.close();
  }
} finally {
  await browser.close();
}
