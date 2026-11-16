// CDX-018: visible regression for an answer arriving after a rapid Back.
// Contact storage is blocked; this exercises only the in-memory ERA quiz.
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: {
  url: { type: "string", default: "http://127.0.0.1:3040" },
  out: { type: "string", default: "/private/tmp/era40-qa-era-quiz" },
} });
const out = resolve(values.out);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];
const origin = values.url.replace(/\/$/, "");

async function open(width, reduced = false) {
  const context = await browser.newContext({
    viewport: { width, height: width === 1440 ? 900 : 844 },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.route("**/api/kontakty", (route) => route.abort());
  await page.goto(`${origin}/tvoje-era`);
  await page.getByRole("button", { name: /Mám vlastní Erasmus/ }).waitFor();
  return { context, page, errors };
}
function question(page) {
  return page.locator('section[aria-labelledby="era-question"]');
}
async function record(page, name, pass, evidence) {
  await page.screenshot({ path: resolve(out, `${name}.png`) });
  results.push({ name, pass, evidence });
  console.log(`${pass ? "PASS" : "FAIL"} ${name} ${JSON.stringify(evidence)}`);
}

try {
  for (const width of [360, 390, 430, 1440]) {
    const { context, page, errors } = await open(width);
    try {
      await page.getByRole("button", { name: /Mám vlastní Erasmus/ }).click();
      await question(page).getByRole("button").first().click();
      const chosenAt = Date.now();
      await question(page).getByRole("button", { name: /Zpět/ }).click();
      const backAfterMs = Date.now() - chosenAt;
      await page.waitForTimeout(420); // Beyond the existing 320ms confirmation.
      await page.getByRole("button", { name: /Na Erasmu:/ }).click();
      const first = await question(page).getByText("Otázka 1 z 5", { exact: true }).count();
      const second = await question(page).getByText("Otázka 2 z 5", { exact: true }).count();
      await record(page, `rapid-back-${width}`,
        backAfterMs < 320 && first === 1 && second === 0 && errors.length === 0,
        { backAfterMs, firstQuestion: first === 1, staleSecondQuestion: second === 1, errors });
    } finally { await context.close(); }
  }
  for (const reduced of [false, true]) {
    const { context, page, errors } = await open(390, reduced);
    try {
      await page.getByRole("button", { name: /Na Erasmu:/ }).focus();
      await page.keyboard.press("Enter");
      await question(page).getByRole("button").first().focus();
      await page.keyboard.press("Space");
      await question(page).getByText("Otázka 2 z 5", { exact: true }).waitFor();
      const focusedQuestion = await page.evaluate(() => document.activeElement?.id === "era-question");
      await question(page).getByRole("button", { name: /Zpět/ }).click();
      const first = await question(page).getByText("Otázka 1 z 5", { exact: true }).count();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      await record(page, `keyboard-${reduced ? "reduced" : "normal"}`,
        focusedQuestion && first === 1 && !overflow && errors.length === 0,
        { focusedQuestion, firstQuestion: first === 1, overflow, errors });
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
const failed = results.filter((result) => !result.pass).length;
await writeFile(resolve(out, "results.json"), JSON.stringify({ url: origin, checks: results.length, failed, results }, null, 2));
console.log(`${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
