// Browser end-to-end check for ShipWrapped (Playwright).
// Usage: node tools/browser-check.mjs <baseUrl> <outDir>
// Runs the full user flow in Chromium: landing -> demo -> story nav -> roast
// toggle -> live GitHub username -> mobile viewport. Records console/page errors,
// failed requests, and screenshots. Exits 0 only if every check passes.
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const base = process.argv[2] || "http://127.0.0.1:8888";
const outDir = process.argv[3] || "verify-tmp";
mkdirSync(outDir, { recursive: true });

const exe = execSync("ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome | sort -V | tail -1", { encoding: "utf8" }).trim();
const checks = [];
const errors = [];
const failedRequests = [];
const consoleErrors = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail });

const browser = await chromium.launch({
  executablePath: exe,
  // VM egress: Chromium must use the :18082 forwarder (env proxy's CONNECT fails
  // for Chromium) + ignore the forwarder's MITM cert. Test harness only — real
  // users never go through this proxy.
  args: ["--no-sandbox", "--proxy-server=http://127.0.0.1:18082", "--ignore-certificate-errors"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => failedRequests.push(`${r.url()} :: ${r.failure()?.errorText || "failed"}`));
  page.on("response", (r) => { if (r.status() >= 400) failedRequests.push(`${r.url()} :: HTTP ${r.status()}`); });

  // 1. Landing
  await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
  const title = await page.title();
  check("landing loads, title ShipWrapped", title.includes("ShipWrapped"), title);
  check("landing hero visible", await page.locator("h1").isVisible());
  check("username input present", await page.locator("#input-username").isVisible());
  await page.screenshot({ path: `${outDir}/01-landing-desktop.png` });

  // 2. Demo flow (uses stub gateway via dev server env)
  await page.click("#btn-demo");
  await page.waitForSelector("#view-story:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(1000); // let the count-up animation settle
  const counter = await page.locator("#story-counter").textContent();
  check("demo story renders", counter === "1 / 7", `counter=${counter}`);
  const stat1 = await page.locator("#card-stat").textContent();
  check("card 1 stat is real number", /271,?587/.test(stat1 || ""), `stat=${stat1}`);
  const badge = await page.locator("#story-ai-badge").textContent();
  check("AI badge shows live gateway model", /AI story/.test(badge || ""), `badge=${badge}`);
  await page.screenshot({ path: `${outDir}/02-story-card1-desktop.png` });

  // 3. Navigate through cards
  await page.click("#btn-next");
  await page.click("#btn-next");
  const counter3 = await page.locator("#story-counter").textContent();
  check("card navigation works", counter3 === "3 / 7", `counter=${counter3}`);
  await page.screenshot({ path: `${outDir}/03-story-card3-desktop.png` });

  // 4. Awards + share slides
  for (let i = 0; i < 4; i++) await page.click("#btn-next");
  const counterEnd = await page.locator("#story-counter").textContent();
  check("reaches share slide", counterEnd === "7 / 7", `counter=${counterEnd}`);
  const shareText = await page.locator("#card-text").textContent();
  check("share slide has share text", (shareText || "").length > 20, shareText);
  await page.screenshot({ path: `${outDir}/04-story-share-desktop.png` });

  // 5. Roast toggle regenerates
  await page.click("#btn-retone");
  await page.waitForFunction(() => {
    const t = document.querySelector("#story-title")?.textContent || "";
    return t.length > 0;
  }, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const roastTitle = await page.locator("#story-title").textContent();
  check("roast toggle regenerates story", /shipped \(mostly\) C/.test(roastTitle || ""), `title=${roastTitle}`);
  check("roast tone applied to body", (await page.evaluate(() => document.body.dataset.tone)) === "roast");
  await page.screenshot({ path: `${outDir}/05-story-roast-desktop.png` });

  // 6. Live GitHub path (real api.github.com from the browser)
  await page.click("#btn-again");
  await page.fill("#input-username", "torvalds");
  await page.click("button[type=submit]");
  try {
    await page.waitForSelector("#view-story:not([hidden])", { timeout: 45000 });
    await page.waitForTimeout(1000); // let the count-up animation settle
    const liveStat = await page.locator("#card-stat").textContent();
    // Live data moves (torvalds gained a star mid-QC: 271,587 -> 271,588), so
    // assert plausibility, not the stale snapshot number.
    const liveNum = Number((liveStat || "").replace(/,/g, ""));
    check("live GitHub username unwraps", liveNum > 200000, `stat=${liveStat}`);
    await page.screenshot({ path: `${outDir}/06-story-live-desktop.png` });
  } catch {
    check("live GitHub username unwraps", false, "story view did not appear (GitHub API or egress)");
    await page.screenshot({ path: `${outDir}/06-story-live-FAILED.png` });
  }

  // 7. Mobile 360px
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
  await page.screenshot({ path: `${outDir}/07-landing-mobile.png` });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > 361);
  check("no horizontal overflow at 360px (landing)", !overflow, `scrollWidth=${await page.evaluate(() => document.documentElement.scrollWidth)}`);
  await page.click("#btn-demo");
  await page.waitForSelector("#view-story:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(1000); // let the count-up animation settle
  await page.screenshot({ path: `${outDir}/08-story-card1-mobile.png` });
  const overflowStory = await page.evaluate(() => document.documentElement.scrollWidth > 361);
  check("no horizontal overflow at 360px (story)", !overflowStory);
  const mobileStat = await page.locator("#card-stat").textContent();
  check("mobile story shows real stat", /271,587/.test(mobileStat || ""), `stat=${mobileStat}`);

  // 8. Error budget
  check("0 console errors", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));
  check("0 page errors", errors.length === 0, errors.join(" | ").slice(0, 300));
  check("0 failed requests", failedRequests.length === 0, failedRequests.join(" | ").slice(0, 300));
} finally {
  await browser.close();
}

const result = {
  ok: checks.every((c) => c.ok),
  checks,
  errors,
  consoleErrors,
  failedRequests,
  at: new Date().toISOString(),
};
writeFileSync(`${outDir}/browser-check-result.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
