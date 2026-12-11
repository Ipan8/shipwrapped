// Browser end-to-end check for ShipWrapped (Playwright).
// Usage: node tools/browser-check.mjs <baseUrl> <outDir>
// Full journey: landing -> validation -> demo nine-story -> sharing (PNG dims,
// X/LinkedIn URLs, clipboard, deep link in a fresh page) -> roast -> live
// GitHub -> mobile viewports (overflow, swipe, prev/next, progress).
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { execSync } from "node:child_process";

const base = process.argv[2] || "http://127.0.0.1:8888";
const outDir = process.argv[3] || "verify-tmp";
mkdirSync(outDir, { recursive: true });
const exe = execSync("ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome | sort -V | tail -1", { encoding: "utf8" }).trim();
const checks = [], errors = [], failedRequests = [], consoleErrors = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail });
const pngDims = (path) => { const b = readFileSync(path); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

const browser = await chromium.launch({ executablePath: exe,
  args: ["--no-sandbox", "--proxy-server=http://127.0.0.1:18082", "--ignore-certificate-errors"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  const watch = (pg) => {
    pg.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    pg.on("pageerror", (e) => errors.push(String(e)));
    pg.on("requestfailed", (r) => failedRequests.push(`${r.url()} :: ${r.failure()?.errorText || "failed"}`));
    pg.on("response", (r) => { if (r.status() >= 400) failedRequests.push(`${r.url()} :: HTTP ${r.status()}`); });
  };
  watch(page);

  // 1. Landing + empty/invalid validation
  await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
  check("landing loads, title ShipWrapped", (await page.title()).includes("ShipWrapped"));
  check("username input empty at start", (await page.inputValue("#input-username")) === "");
  await page.screenshot({ path: `${outDir}/01-landing-desktop.png` });
  await page.click("button[type=submit]");
  check("empty username shows inline error", await page.locator("#form-error").isVisible());
  await page.fill("#input-username", "bad name!");
  await page.click("button[type=submit]");
  check("invalid username shows inline error", /doesn't look like/.test(await page.locator("#form-error").textContent() || ""));

  // 2. Demo nine-story walk: kickers in order, lifetime vs year labels
  await page.click("#btn-demo");
  await page.waitForSelector("#view-story:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(1000);
  check("demo counter 1/9", (await page.locator("#story-counter").textContent()) === "1 / 9");
  const kickers = [], slideTexts = [];
  for (let i = 0; i < 9; i++) {
    kickers.push(await page.locator("#card-kicker").textContent());
    slideTexts.push(`${await page.locator("#card-stat").textContent()} | ${await page.locator("#card-label").textContent()}`);
    if (i === 3) await page.waitForFunction(() => document.querySelector("#card-stat")?.textContent === "271,512", { timeout: 5000 }).catch(() => {});
    slideTexts[i] = `${await page.locator("#card-stat").textContent()} | ${await page.locator("#card-label").textContent()}`;
    if (i === 0) await page.screenshot({ path: `${outDir}/02-year-numbers-desktop.png` });
    if (i === 4) await page.screenshot({ path: `${outDir}/03-activity-desktop.png` });
    if (i < 8) await page.click("#btn-next");
  }
  const expected = ["Year in numbers", "Top programming languages", "Biggest project", "Star power",
    "Coding activity", "Achievements", "Developer personality", "AI year story", "Final Wrapped"];
  check("nine stories in order with distinct purposes",
    expected.every((e, i) => (kickers[i] || "").includes(e)), kickers.join(" > "));
  check("slide1 is 2026 repos pushed (demo=8)", /^8 \|/.test(slideTexts[0]) && /2026/.test(slideTexts[0]), slideTexts[0]);
  check("star power labelled lifetime with real total", /271,512/.test(slideTexts[3]) && /lifetime/i.test(slideTexts[3]), slideTexts[3]);
  check("biggest project labelled all-time", /linux/.test(slideTexts[2]) && /all time/i.test(slideTexts[2]), slideTexts[2]);
  const fine = await page.locator("#story-fineprint").textContent();
  check("fineprint: snapshot date + period + unavailable labelled",
    /2026-12-11/.test(fine) && /2026-01-01/.test(fine) && /contributions/.test(fine) && /not shown/.test(fine), fine.slice(0, 220));
  const recapCells = await page.locator(".recap-grid > div").count();
  const recapText = await page.locator(".recap-grid").textContent();
  check("final recap: year vs lifetime + n/a contributions",
    recapCells >= 9 && /lifetime stars/.test(recapText) && /n\/a/.test(recapText), `cells=${recapCells}`);
  await page.screenshot({ path: `${outDir}/04-final-recap-desktop.png` });
  const badge = await page.locator("#story-ai-badge").textContent();
  check("AI badge shows gateway model (stub)", /AI story/.test(badge || ""), badge);

  // 3. Sharing: PNG dims, X/LinkedIn URLs, clipboard, more-options fallback
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  const [dl1] = await Promise.all([page.waitForEvent("download"), page.click("#btn-download-png")]);
  const p1 = await dl1.path();
  check("PNG download 1080x1350", JSON.stringify(pngDims(p1)) === "[1080,1350]" && statSync(p1).size > 10000,
    `${dl1.suggestedFilename()} ${pngDims(p1)} ${statSync(p1).size}B`);
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.click("#btn-download-story")]);
  const p2 = await dl2.path();
  check("Story PNG download 1080x1920 (9:16)", JSON.stringify(pngDims(p2)) === "[1080,1920]",
    `${dl2.suggestedFilename()} ${pngDims(p2)} ${statSync(p2).size}B`);
  await page.click("#btn-share-x");
  await page.click("#btn-share-linkedin");
  const opened = await page.evaluate(() => window.__opened);
  check("Share X opens intent with lifetime-labelled text",
    opened.some((u) => u.includes("twitter.com/intent/tweet") && decodeURIComponent(u).includes("lifetime stars")), opened[0] || "");
  check("Share LinkedIn opens share-offsite", opened.some((u) => u.includes("linkedin.com/sharing/share-offsite")), opened[1] || "");
  await page.click("#btn-copy-link");
  await page.waitForTimeout(300);
  const clip1 = await page.evaluate(() => navigator.clipboard.readText());
  check("Copy share link puts URL on clipboard", clip1.startsWith("http"), clip1);
  await page.evaluate(() => { try { delete navigator.share; } catch {} Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
  await page.click("#btn-share");
  await page.waitForTimeout(300);
  const clip2 = await page.evaluate(() => navigator.clipboard.readText());
  check("More options falls back to clipboard text+url", /lifetime stars/.test(clip2) && clip2.includes("http"), clip2.slice(0, 140));
  await page.screenshot({ path: `${outDir}/05-share-panel-desktop.png` });

  // 4. Roast regenerates with different personality/text
  const celebrateTitle = await page.locator("#story-title").textContent();
  await page.click("#btn-retone");
  await page.waitForFunction((prev) => document.querySelector("#story-title")?.textContent !== prev,
    celebrateTitle, { timeout: 30000 });
  await page.waitForTimeout(800);
  const roastTitle = await page.locator("#story-title").textContent();
  check("roast title differs from celebrate", roastTitle !== celebrateTitle && /unfortunately documented/.test(roastTitle), roastTitle);
  check("roast tone applied", (await page.evaluate(() => document.body.dataset.tone)) === "roast");
  await page.screenshot({ path: `${outDir}/06-roast-desktop.png` });

  // 5. Unknown user error + retry (intentional GitHub 404)
  await page.click("#btn-again");
  await page.fill("#input-username", "this-user-does-not-exist-zzz123");
  await page.click("button[type=submit]");
  await page.waitForSelector("#view-error:not([hidden])", { timeout: 30000 });
  check("unknown user shows error + retry", await page.locator("#btn-retry").isVisible());
  await page.screenshot({ path: `${outDir}/07-error-desktop.png` });
  await page.click("#btn-error-home");

  // 6. Live GitHub journey: type username, celebrate, real API, nine cards
  await page.fill("#input-username", "torvalds");
  await page.click("button[type=submit]");
  try {
    await page.waitForSelector("#view-story:not([hidden])", { timeout: 45000 });
    await page.waitForTimeout(1000);
    check("live journey reaches 1/9", (await page.locator("#story-counter").textContent()) === "1 / 9");
    for (let i = 0; i < 3; i++) await page.click("#btn-next");
    await page.waitForFunction(() => Number((document.querySelector("#card-stat")?.textContent || "0").replace(/,/g, "")) > 200000, { timeout: 8000 }).catch(() => {});
    const liveStars = await page.locator("#card-stat").textContent();
    const liveLabel = await page.locator("#card-label").textContent();
    check("live star power >200k labelled lifetime",
      Number((liveStars || "").replace(/,/g, "")) > 200000 && /lifetime/i.test(liveLabel || ""), `${liveStars} ${liveLabel}`);
    await page.screenshot({ path: `${outDir}/08-live-stars-desktop.png` });
    // copy link now carries username+tone
    await page.click("#btn-copy-link");
    await page.waitForTimeout(300);
    const clip3 = await page.evaluate(() => navigator.clipboard.readText());
    check("live share link carries ?u=torvalds&tone=", /[?&]u=torvalds/.test(clip3) && /tone=/.test(clip3), clip3);
  } catch (e) {
    check("live GitHub username unwraps", false, String(e).slice(0, 200));
    await page.screenshot({ path: `${outDir}/08-live-FAILED.png` });
  }

  // 7. Deep link in a fresh page (another session): auto-unwrap + tone preserved
  const page2 = await ctx.newPage(); watch(page2);
  await page2.goto(`${base}/?u=torvalds&tone=roast`, { waitUntil: "networkidle", timeout: 30000 });
  try {
    await page2.waitForSelector("#view-story:not([hidden])", { timeout: 45000 });
    check("deep link auto-unwraps with roast tone",
      (await page2.evaluate(() => document.body.dataset.tone)) === "roast" &&
      (await page2.locator("#story-counter").textContent()) === "1 / 9");
    await page2.screenshot({ path: `${outDir}/09-deeplink-roast.png` });
  } catch (e) { check("deep link auto-unwraps with roast tone", false, String(e).slice(0, 160)); }
  await page2.close();

  // 8. Mobile viewports: overflow, swipe, prev/next, progress
  for (const [w, h, name] of [[360, 780, "android360"], [390, 844, "iphone390"], [412, 915, "android412"], [768, 1024, "tablet768"]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
    const of1 = await page.evaluate(() => document.documentElement.scrollWidth);
    await page.click("#btn-demo");
    await page.waitForSelector("#view-story:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(600);
    const of2 = await page.evaluate(() => document.documentElement.scrollWidth);
    // swipe left on card via pointer events (same handler touch uses)
    await page.evaluate(() => {
      const c = document.getElementById("story-card");
      c.dispatchEvent(new PointerEvent("pointerdown", { clientX: 300, bubbles: true }));
      c.dispatchEvent(new PointerEvent("pointerup", { clientX: 120, bubbles: true }));
    });
    const afterSwipe = await page.locator("#story-counter").textContent();
    const activeSegs = await page.locator("#story-progress i.is-active").count();
    await page.click("#btn-prev");
    const afterPrev = await page.locator("#story-counter").textContent();
    check(`mobile ${name}: no overflow, swipe+prev+progress`,
      of1 <= w + 1 && of2 <= w + 1 && afterSwipe === "2 / 9" && afterPrev === "1 / 9" && activeSegs === 1,
      `scrollW ${of1}/${of2} swipe=${afterSwipe} prev=${afterPrev} active=${activeSegs}`);
    if (w === 360) await page.screenshot({ path: `${outDir}/10-mobile360-story.png` });
    if (w === 390) await page.screenshot({ path: `${outDir}/11-mobile390-story.png` });
  }

  // 9. Error budget (intentional 404 excluded)
  const unexpectedConsole = consoleErrors.filter((e) => !/status of 404/.test(e));
  check("0 console errors (excl. intentional 404)", unexpectedConsole.length === 0, unexpectedConsole.join(" | ").slice(0, 300));
  check("0 page errors", errors.length === 0, errors.join(" | ").slice(0, 300));
  const unexpectedFailed = failedRequests.filter((f) => !f.includes("this-user-does-not-exist-zzz123"));
  check("0 failed requests (excl. intentional 404)", unexpectedFailed.length === 0, unexpectedFailed.join(" | ").slice(0, 300));
} finally { await browser.close(); }

const result = { ok: checks.every((c) => c.ok), verdict: checks.every((c) => c.ok) ? "CLEAN" : "FINDINGS",
  checks, errors, consoleErrors, failedRequests, at: new Date().toISOString() };
writeFileSync(`${outDir}/verify-result.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
