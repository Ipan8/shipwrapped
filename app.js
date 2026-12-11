// ShipWrapped — frontend.
// Flow: username -> public GitHub API (browser, CORS-enabled, paginated) ->
// aggregate stats -> POST /api/generate (Netlify Function -> Netlify AI
// Gateway) -> story cards + recap + share card. No login, nothing stored.
// Share links carry only ?u=<username>&tone= — the recipient's browser
// re-fetches public data; no personal data is published by us.
import { aggregateStats } from "./stats.js";

const $ = (id) => document.getElementById(id);
const views = { landing: $("view-landing"), loading: $("view-loading"), error: $("view-error"), story: $("view-story") };
const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const MAX_REPO_PAGES = 3; // 300 repos max: bounds quota use; labelled if capped
let tone = "celebrate";
let currentStats = null, currentStory = null, slides = [], slideIndex = 0;
let lastAttempt = null; // {type:'user',username} | {type:'demo'} | {type:'generate'}

const fmt = (n) => Number(n || 0).toLocaleString("en-US");
function show(name) { for (const [k, el] of Object.entries(views)) el.hidden = k !== name; }
function setStep(step, state) {
  const li = document.querySelector(`#loading-steps [data-step="${step}"]`);
  if (!li) return;
  li.classList.remove("is-active", "is-done");
  if (state) li.classList.add(state);
}
function resetSteps() { document.querySelectorAll("#loading-steps li").forEach((li) => li.classList.remove("is-active", "is-done")); }
function setTone(t) {
  tone = t === "roast" ? "roast" : "celebrate";
  document.body.dataset.tone = tone;
  document.querySelectorAll(".tone-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tone === tone));
}
document.querySelectorAll(".tone-btn").forEach((b) => b.addEventListener("click", () => setTone(b.dataset.tone)));

// ---- Entry points ----
function formError(msg) {
  const el = $("form-error");
  el.textContent = msg || "";
  el.hidden = !msg;
  $("input-username").setAttribute("aria-invalid", msg ? "true" : "false");
}
$("form-unwrap").addEventListener("submit", (e) => {
  e.preventDefault();
  const username = $("input-username").value.trim().replace(/^@/, "");
  if (!username) { formError("Type a GitHub username first — or try the instant demo below."); $("input-username").focus(); return; }
  if (!USERNAME_RE.test(username)) { formError("That doesn't look like a GitHub username (letters, numbers and single hyphens only)."); $("input-username").focus(); return; }
  formError("");
  unwrapUsername(username);
});
$("input-username").addEventListener("input", () => formError(""));
document.querySelectorAll(".chip").forEach((chip) => chip.addEventListener("click", () => {
  $("input-username").value = chip.dataset.user; formError(""); unwrapUsername(chip.dataset.user);
}));
$("btn-demo").addEventListener("click", unwrapDemo);
$("btn-error-demo").addEventListener("click", unwrapDemo);
$("btn-retry").addEventListener("click", () => {
  if (!lastAttempt) return show("landing");
  if (lastAttempt.type === "user") unwrapUsername(lastAttempt.username);
  else if (lastAttempt.type === "demo") unwrapDemo();
  else if (currentStats) generateAndShow(currentStats);
  else show("landing");
});
$("btn-error-home").addEventListener("click", () => show("landing"));
$("brand-home").addEventListener("click", (e) => { e.preventDefault(); show("landing"); });
$("btn-again").addEventListener("click", () => { show("landing"); $("input-username").focus(); });
$("btn-prev").addEventListener("click", () => goTo(slideIndex - 1));
$("btn-next").addEventListener("click", () => goTo(slideIndex + 1));
document.addEventListener("keydown", (e) => {
  if (views.story.hidden) return;
  if (e.key === "ArrowLeft") goTo(slideIndex - 1);
  if (e.key === "ArrowRight") goTo(slideIndex + 1);
});
// Swipe on the card (touch + mouse drag), threshold so taps/scrolls still work.
(() => {
  let startX = null;
  const card = $("story-card");
  card.addEventListener("pointerdown", (e) => { startX = e.clientX; });
  card.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 48) goTo(slideIndex + (dx < 0 ? 1 : -1));
  });
})();
$("btn-retone").addEventListener("click", async () => {
  setTone(tone === "roast" ? "celebrate" : "roast");
  if (currentStats) await generateAndShow(currentStats, { keepUser: true });
});

// ---- Fetch with timeout ----
async function fetchJSON(url, { timeoutMs = 40000, ...opts } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    return res;
  } catch (err) {
    if (err.name === "AbortError") throw new Error("That request timed out. Check your connection and try again.");
    throw new Error("Network error — we couldn't reach the server. Check your connection and try again.");
  } finally { clearTimeout(timer); }
}

// ---- GitHub (profile first, then paginated repos; real loading stages) ----
async function fetchGitHub(username) {
  const headers = { Accept: "application/vnd.github+json" };
  setStep("connect", "is-active");
  const profileRes = await fetchJSON(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
  if (profileRes.status === 404) throw new Error(`We couldn't find @${username} on GitHub. Check the spelling and try again.`);
  if (profileRes.status === 403 || profileRes.status === 429) {
    const reset = Number(profileRes.headers.get("x-ratelimit-reset"));
    const when = reset ? ` It resets around ${new Date(reset * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.` : "";
    throw new Error(`GitHub's public API rate limit is hit right now (60 requests/hour per visitor).${when} Try the instant demo meanwhile — it uses a real data snapshot.`);
  }
  if (!profileRes.ok) throw new Error(`GitHub returned ${profileRes.status}. Try again in a moment, or use the instant demo.`);
  const profile = await profileRes.json();
  setStep("connect", "is-done");

  setStep("scan", "is-active");
  const pages = Math.min(MAX_REPO_PAGES, Math.max(1, Math.ceil((profile.public_repos || 0) / 100)));
  let repos = [];
  for (let p = 1; p <= pages; p++) {
    $("loading-detail").textContent = pages > 1 ? `Scanning repositories — page ${p} of ${pages}…` : "Scanning repositories…";
    const r = await fetchJSON(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&page=${p}`, { headers });
    if (r.status === 403 || r.status === 429) throw new Error("GitHub's public API rate limit was hit mid-scan. Try the instant demo, or wait for the hourly reset.");
    if (!r.ok) throw new Error(`GitHub returned ${r.status} while scanning repos. Try again in a moment.`);
    repos = repos.concat(await r.json());
  }
  setStep("scan", "is-done");
  setStep("analyze", "is-active");
  const stats = aggregateStats(profile, repos, 2026, {
    dataComplete: repos.length >= (profile.public_repos || 0),
    fetchedAt: new Date().toISOString().slice(0, 10),
  });
  setStep("analyze", "is-done");
  return stats;
}

async function unwrapUsername(username) {
  lastAttempt = { type: "user", username };
  show("loading"); resetSteps();
  $("loading-user").textContent = `@${username}`;
  $("loading-detail").textContent = "";
  try {
    const stats = await fetchGitHub(username);
    if (!stats.reposAnalyzed) {
      showError(`@${username} has no public repositories yet, so there's no year of public code to unwrap. Try another username, or the instant demo.`);
      return;
    }
    await generateAndShow(stats);
  } catch (err) { showError(err.message || "Something went wrong."); }
}

async function unwrapDemo() {
  lastAttempt = { type: "demo" };
  show("loading"); resetSteps();
  $("loading-user").textContent = "the demo";
  setStep("connect", "is-done"); setStep("scan", "is-done"); setStep("analyze", "is-done");
  try {
    const res = await fetchJSON("demo-data.json");
    if (!res.ok) throw new Error("Demo data failed to load.");
    await generateAndShow(await res.json());
  } catch (err) { showError(err.message || "Something went wrong."); }
}

function showError(message) { $("error-text").textContent = message; show("error"); }

// ---- Generate + story ----
async function generateAndShow(stats, opts = {}) {
  currentStats = stats;
  if (!opts.keepUser) { show("loading"); $("loading-user").textContent = `@${stats.username}`; }
  setStep("ai", "is-active");
  $("loading-detail").textContent = "Generating your AI story…";
  let story;
  try {
    const res = await fetchJSON("/api/generate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stats, tone }), timeoutMs: 60000,
    });
    if (!res.ok) throw new Error(`Story generation failed (${res.status}).`);
    story = await res.json();
  } catch (err) {
    lastAttempt = { type: "generate" };
    showError(`${err.message} Your stats are already loaded — tap Try again to re-run just the story.`);
    return;
  }
  setStep("ai", "is-done"); setStep("prepare", "is-active");
  currentStory = story;
  renderStory(stats, story);
  setStep("prepare", "is-done");
  show("story");
}

function derivedPersonality(stats) {
  const lang = stats.topLanguages?.[0]?.language;
  if (stats.totalStars >= 10000) return { name: "The Main Character", text: `With ${fmt(stats.totalStars)} stars across ${stats.publicRepos} public repos, your work is the headline act${lang ? ` — mostly in ${lang}` : ""}.` };
  if (stats.reposCreatedYear >= 5) return { name: "The Serial Starter", text: `${stats.reposCreatedYear} new repos started in ${stats.year}. New ideas clearly aren't your bottleneck.` };
  if (stats.reposUpdatedYear >= 5) return { name: "The Steady Shipper", text: `${stats.reposUpdatedYear} repos updated in ${stats.year} — consistency is your superpower.` };
  return { name: "The Quiet Builder", text: `A focused year: ${stats.reposUpdatedYear} of ${stats.publicRepos} public repos updated in ${stats.year}.` };
}

function monthName(ym) {
  const m = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  return m[parseInt((ym || "").slice(5, 7), 10) - 1] || ym;
}
function derivedAwards(stats) {
  const lang = stats.languagesYear?.[0]?.language || stats.topLanguages?.[0]?.language || "code";
  return [
    { name: "The Main Character", reason: `Your most-starred repo of all time, ${stats.topRepo?.name || "your work"}, carried the lifetime numbers.` },
    { name: `Fluent in ${lang}`, reason: `${lang} is the language your ${stats.year} was written in.` },
    { name: "Still Shipping", reason: `${stats.reposUpdatedYear} repos pushed to in ${stats.year} — the work never stopped.` },
  ];
}
function renderStory(stats, story) {
  const avatar = $("story-avatar");
  $("story-initials").textContent = (stats.name || stats.username || "?").trim().charAt(0).toUpperCase();
  avatar.onerror = () => { avatar.style.display = "none"; };
  const safeAvatar = /^https:\/\/avatars\.githubusercontent\.com\//.test(stats.avatarUrl || "") ? stats.avatarUrl : "";
  avatar.style.display = safeAvatar ? "" : "none";
  if (safeAvatar) avatar.src = safeAvatar;
  avatar.alt = `${stats.username} avatar`;
  $("story-name").textContent = stats.name || stats.username;
  $("story-handle").textContent = `@${stats.username} · ${fmt(stats.followers)} followers · ${stats.publicRepos} public repos`;
  $("story-title").textContent = story.title || `Your ${stats.year} in code`;
  $("story-intro").textContent = story.intro || "";

  const badge = $("story-ai-badge");
  badge.textContent = story.ai ? `AI story · ${story.model || "Netlify AI Gateway"}` : "Preview narrative";
  badge.classList.toggle("is-preview", !story.ai);

  const period = stats.demo
    ? `Demo snapshot of real public GitHub data taken ${stats.snapshotDate || stats.fetchedAt || ""}; ${stats.year} activity covers ${stats.periodStart || stats.year + "-01-01"} to ${stats.periodEnd || stats.snapshotDate || ""}.`
    : `Public GitHub data fetched ${stats.fetchedAt || "today"}; ${stats.year} activity covers ${stats.periodStart || stats.year + "-01-01"} to ${stats.periodEnd || stats.fetchedAt || "today"}. Lifetime totals are all-time as of that date.`;
  const completeness = stats.dataComplete === false
    ? ` Totals cover the ${stats.reposAnalyzed} most recently updated of ${stats.publicRepos} public repos.`
    : "";
  $("story-fineprint").textContent =
    `${story.note ? story.note + " " : ""}${period}${completeness} Total ${stats.year} contributions and commit counts aren't available from the public API without sign-in, so they are not shown or estimated. Nothing is stored.`;

  // Nine-story experience, built deterministically from stats so every
  // number is consistent; the AI/template only supplies narrative text.
  const t = story.texts || {};
  const langYear = stats.languagesYear?.[0];
  const langLife = stats.topLanguages?.[0];
  const personality = story.personality?.name ? story.personality : derivedPersonality(stats);
  const awards = (story.awards || []).length ? story.awards : derivedAwards(stats);
  slides = [
    { kind: "numbers", kicker: `1 · Year in numbers — ${stats.year}`,
      stat: String(stats.reposUpdatedYear),
      label: `repos pushed to in ${stats.year} · ${stats.reposCreatedYear} created · ${stats.activeMonthsYear} active months`,
      text: t.numbers || "" },
    { kind: "languages", kicker: `2 · Top programming languages`,
      stat: (langYear || langLife)?.language || "—",
      label: langYear ? `most-used language in ${stats.year} · ${langYear.share}% of active repos`
        : langLife ? `most-used language (lifetime) · no ${stats.year} language data` : "no language data recorded",
      text: t.languages || "" },
    { kind: "biggest", kicker: "3 · Biggest project — all time",
      stat: stats.topRepo ? stats.topRepo.name : "—",
      label: stats.topRepo ? `most-starred repo of all time · ${fmt(stats.topRepo.stars)} lifetime stars` : "no starred repo yet",
      text: t.biggest || "" },
    { kind: "stars", kicker: "4 · Star power — lifetime",
      stat: fmt(stats.totalStars),
      label: stats.dataComplete === false
        ? `lifetime stars across ${stats.reposAnalyzed} analysed repos · ${fmt(stats.totalForks)} forks · ${fmt(stats.followers)} followers`
        : `lifetime stars across ${stats.publicRepos} public repos · ${fmt(stats.totalForks)} forks · ${fmt(stats.followers)} followers`,
      text: t.stars || "" },
    { kind: "activity", kicker: `5 · Coding activity — ${stats.year}`,
      stat: stats.busiestMonth ? monthName(stats.busiestMonth) : "—",
      label: stats.busiestMonth
        ? `busiest month in ${stats.year} · ${stats.busiestMonthPushes} repos pushed${stats.mostActiveRepo ? ` · latest push: ${stats.mostActiveRepo.name}` : ""}`
        : `no public pushes recorded in ${stats.year}`,
      text: t.activity || "" },
    { kind: "awards", kicker: "6 · Achievements", stat: "🏆",
      label: `Your ${stats.year} awards`,
      text: awards.map((a) => `${a.name} — ${a.reason}`).join("\n") },
    { kind: "personality", kicker: "7 · Developer personality",
      stat: personality.name, label: "your developer personality", text: personality.text || "" },
    { kind: "story", kicker: `8 · AI year story — ${stats.year}`,
      stat: story.title || `Your ${stats.year} in code`,
      label: story.ai ? `written by ${story.model || "Netlify AI Gateway"} from your ${stats.year} facts` : "preview narrative from your real stats",
      text: t.story || story.intro || "" },
    { kind: "recap", kicker: "9 · Final Wrapped", stat: "🧾",
      label: `${stats.year} recap — year vs lifetime, labelled`,
      text: t.final || story.shareText || "" },
  ];

  $("btn-retone").textContent = tone === "roast" ? "Switch to celebrate 🎉" : "Switch to roast 🔥";
  buildProgress(); goTo(0);
}

function buildProgress() {
  const el = $("story-progress"); el.innerHTML = "";
  slides.forEach(() => el.appendChild(document.createElement("i")));
}

function renderLangBars() {
  const s = currentStats, box = $("card-viz"); box.innerHTML = "";
  const year = s.languagesYear?.length;
  const langs = (year ? s.languagesYear : s.topLanguages) || [];
  if (!langs.length) return;
  const h = document.createElement("p"); h.className = "viz-title";
  h.textContent = year ? `Languages of repos active in ${s.year} (share)` : "Top languages, lifetime (share of repos)";
  box.appendChild(h);
  for (const l of langs.slice(0, 4)) {
    const row = document.createElement("div"); row.className = "bar-row";
    const name = document.createElement("span"); name.textContent = l.language;
    const track = document.createElement("i"); const fill = document.createElement("b");
    fill.style.width = `${Math.max(4, l.share || 0)}%`; track.appendChild(fill);
    const pct = document.createElement("em"); pct.textContent = `${l.share || 0}%`;
    row.append(name, track, pct); box.appendChild(row);
  }
}
function renderMonthChart() {
  const s = currentStats, box = $("card-viz"); box.innerHTML = "";
  if (!Array.isArray(s.monthlyActivity)) {
    const p = document.createElement("p"); p.className = "viz-title";
    p.textContent = "Monthly activity isn't part of this snapshot.";
    box.appendChild(p); return;
  }
  const h = document.createElement("p"); h.className = "viz-title";
  h.textContent = `Repos pushed per month, ${s.year} (${s.periodStart || s.year + "-01-01"} → ${s.periodEnd || s.fetchedAt || ""})`;
  const chart = document.createElement("div"); chart.className = "month-chart";
  const max = Math.max(1, ...s.monthlyActivity);
  const names = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  s.monthlyActivity.forEach((v, i) => {
    const col = document.createElement("div"); col.className = "month-col";
    col.title = `${names[i]}: ${v} repos pushed`;
    const bar = document.createElement("i"); bar.style.height = `${Math.max(4, (v / max) * 100)}%`;
    const lab = document.createElement("span"); lab.textContent = names[i];
    col.append(bar, lab); chart.appendChild(col);
  });
  box.append(h, chart);
}
function renderRecap() {
  const s = currentStats, box = $("card-viz");
  box.innerHTML = "";
  const grid = document.createElement("div"); grid.className = "recap-grid";
  const items = [
    [`${s.reposUpdatedYear} / ${s.publicRepos}`, `repos pushed to in ${s.year}`],
    [String(s.reposCreatedYear), `new repos created in ${s.year}`],
    [`${s.activeMonthsYear} / 12`, `active months in ${s.year}`],
    [fmt(s.totalStars), s.dataComplete === false ? `lifetime stars (${s.reposAnalyzed} repos analysed)` : "lifetime stars (all-time)"],
    [fmt(s.totalForks), "lifetime forks (all-time)"],
    [fmt(s.followers), "followers (as of fetch date)"],
    [s.topRepo ? `${s.topRepo.name} · ${fmt(s.topRepo.stars)}★` : "—", "most-starred repo of all time"],
    [`${s.accountAgeYears} yrs`, `on GitHub${s.accountCreated ? ` since ${s.accountCreated}` : ""}`],
    ["n/a", `${s.year} contributions & commits — not in public API`],
  ];
  for (const [v, l] of items) {
    const d = document.createElement("div");
    const b = document.createElement("strong"); b.textContent = v;
    const span = document.createElement("span"); span.textContent = l;
    d.append(b, span); grid.appendChild(d);
  }
  box.appendChild(grid);
  if (s.topLanguages?.length) {
    const h = document.createElement("p"); h.className = "viz-title"; h.textContent = s.languagesYear?.length ? `Languages active in ${s.year} (share)` : "Top languages, lifetime (share of repos)";
    box.appendChild(h);
    const langTotal = s.topLanguages.reduce((a, l) => a + (l.repos || 0), 0);
    for (const l of s.topLanguages.slice(0, 4)) {
      const share = l.share ?? (langTotal ? Math.round((l.repos / langTotal) * 100) : 0);
      const row = document.createElement("div"); row.className = "bar-row";
      const name = document.createElement("span"); name.textContent = l.language;
      const track = document.createElement("i"); const fill = document.createElement("b");
      fill.style.width = `${Math.max(4, share)}%`; track.appendChild(fill);
      const pct = document.createElement("em"); pct.textContent = `${share}%`;
      row.append(name, track, pct); box.appendChild(row);
    }
  }
  if (Array.isArray(s.monthlyActivity)) {
    const h = document.createElement("p"); h.className = "viz-title"; h.textContent = `Repos pushed per month, ${s.year}`;
    const chart = document.createElement("div"); chart.className = "month-chart";
    const max = Math.max(1, ...s.monthlyActivity);
    const names = ["J","F","M","A","M","J","J","A","S","O","N","D"];
    s.monthlyActivity.forEach((v, i) => {
      const col = document.createElement("div"); col.className = "month-col";
      col.title = `${names[i]}: ${v} repos pushed`;
      const bar = document.createElement("i"); bar.style.height = `${Math.max(4, (v / max) * 100)}%`;
      const lab = document.createElement("span"); lab.textContent = names[i];
      col.append(bar, lab); chart.appendChild(col);
    });
    box.append(h, chart);
  } else {
    const p = document.createElement("p"); p.className = "viz-title";
    p.textContent = "Monthly activity isn't part of this snapshot.";
    box.appendChild(p);
  }
}

function goTo(i) {
  slideIndex = Math.max(0, Math.min(slides.length - 1, i));
  const slide = slides[slideIndex];
  if (!slide) return;
  $("card-kicker").textContent = slide.kicker || "";
  $("card-stat").textContent = slide.stat;
  $("card-label").textContent = slide.label;
  $("card-text").textContent = slide.text;
  $("card-viz").innerHTML = "";
  if (slide.kind === "recap") renderRecap();
  if (slide.kind === "languages") renderLangBars();
  if (slide.kind === "activity") renderMonthChart();
  document.querySelectorAll("#story-progress i").forEach((seg, idx) => {
    seg.classList.toggle("is-done", idx < slideIndex);
    seg.classList.toggle("is-active", idx === slideIndex);
  });
  $("story-counter").textContent = `${slideIndex + 1} / ${slides.length}`;
  $("btn-prev").disabled = slideIndex === 0;
  $("btn-next").disabled = slideIndex === slides.length - 1;
  animateStat($("card-stat"), slide.stat);
}

function animateStat(el, value) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!/^[0-9,]+$/.test(value)) return;
  const num = Number(value.replace(/,/g, ""));
  if (!num) return;
  const start = performance.now(), dur = 700;
  (function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(num * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US");
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}

// ---- Sharing ----
function shareUrl() {
  const u = new URL(location.href);
  u.search = "";
  if (currentStats && !currentStats.demo) { u.searchParams.set("u", currentStats.username); u.searchParams.set("tone", tone); }
  return u.toString();
}
function shareText() { return currentStory?.shareText || "My 2026 in code, unwrapped with ShipWrapped."; }
function flash(btn, msg) {
  const old = btn.textContent; btn.textContent = msg;
  setTimeout(() => { btn.textContent = old; }, 2200);
}
$("btn-share-x").addEventListener("click", () => {
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText())}&url=${encodeURIComponent(shareUrl())}`, "_blank", "noopener");
});
$("btn-share-linkedin").addEventListener("click", () => {
  window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl())}`, "_blank", "noopener");
});
$("btn-copy-link").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(shareUrl()); flash(btn, "Link copied ✓"); }
  catch { flash(btn, "Copy failed"); }
});
$("btn-share").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const text = shareText(), url = shareUrl();
  if (navigator.share) {
    try { await navigator.share({ title: "ShipWrapped", text, url }); return; } catch { /* fall through */ }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); flash(btn, "Copied ✓"); }
  catch { flash(btn, "Copy didn't work"); }
});

// Branded share-card PNG rendered on canvas from the same stats object the
// story used — numbers cannot drift from the Wrapped. 1080×1350 (feed) or
// 1080×1920 (story).
async function downloadCard(w, h, filename) {
  const s = currentStats; if (!s) return;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d");
  const accent = tone === "roast" ? "#e5484d" : "#f5a524";
  x.fillStyle = "#14110e"; x.fillRect(0, 0, w, h);
  x.fillStyle = accent; x.fillRect(0, 0, w, 18);
  const pad = 72; let y = pad + 40;
  x.fillStyle = accent; x.font = "800 44px system-ui, sans-serif";
  x.fillText("🎁 ShipWrapped", pad, y); y += 30;
  x.fillStyle = "#a89e8f"; x.font = "600 30px system-ui, sans-serif";
  x.fillText(`@${s.username} · ${s.year} in code`, pad, y + 44); y += 130;
  x.fillStyle = "#f5efe6"; x.font = "800 64px system-ui, sans-serif";
  y = wrapText(x, currentStory?.title || `Your ${s.year} in code`, pad, y, w - pad * 2, 74) + 40;
  const rows = [
    [`${s.reposUpdatedYear} / ${s.publicRepos}`, `repos pushed to in ${s.year}`],
    [String(s.reposCreatedYear), `new repos created in ${s.year}`],
    [fmt(s.totalStars), s.dataComplete === false ? `lifetime stars (${s.reposAnalyzed} repos analysed)` : "lifetime stars (all-time)"],
    [fmt(s.followers), "followers"],
    [s.languagesYear?.[0]?.language || s.topLanguages?.[0]?.language || "—", s.languagesYear?.length ? `top language in ${s.year}` : "top language (lifetime)"],
    [s.topRepo ? `${s.topRepo.name} · ${fmt(s.topRepo.stars)}★` : "—", "most-starred repo of all time"],
  ];
  for (const [v, l] of rows) {
    x.fillStyle = accent; x.font = "800 58px system-ui, sans-serif";
    x.fillText(String(v).slice(0, 26), pad, y);
    x.fillStyle = "#a89e8f"; x.font = "600 28px system-ui, sans-serif";
    x.fillText(l.toUpperCase(), pad, y + 40);
    y += (h > 1500 ? 150 : 128);
  }
  x.fillStyle = "#a89e8f"; x.font = "600 28px system-ui, sans-serif";
  x.fillText("Unwrap yours — public GitHub data, AI story, no login.", pad, h - pad);
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function wrapText(x, text, px, py, maxW, lh) {
  const words = String(text).split(/\s+/); let line = "", y = py;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (x.measureText(test).width > maxW && line) { x.fillText(line, px, y); y += lh; line = word; }
    else line = test;
  }
  if (line) { x.fillText(line, px, y); y += lh; }
  return y;
}
$("btn-download-png").addEventListener("click", (e) => { const btn = e.currentTarget; downloadCard(1080, 1350, `shipwrapped-${currentStats?.username || "card"}.png`).then(() => flash(btn, "Saved ✓")); });
$("btn-download-story").addEventListener("click", (e) => { const btn = e.currentTarget; downloadCard(1080, 1920, `shipwrapped-${currentStats?.username || "card"}-story.png`).then(() => flash(btn, "Saved ✓")); });

// ---- Deep link: ?u=<username>&tone=roast (only what the sharer chose to put
// in the URL; data is re-fetched publicly in this browser) ----
(() => {
  const q = new URLSearchParams(location.search);
  if (q.get("tone")) setTone(q.get("tone"));
  const u = (q.get("u") || "").trim().replace(/^@/, "");
  if (u && USERNAME_RE.test(u)) { $("input-username").value = u; unwrapUsername(u); }
})();
