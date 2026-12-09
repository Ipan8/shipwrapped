// ShipWrapped — frontend.
// Flow: username -> public GitHub API (browser, CORS-enabled) -> aggregate stats
// -> POST /api/generate (Netlify Function -> Netlify AI Gateway) -> story cards.
// No login, no stored data. Demo path uses a bundled real-data snapshot.
import { aggregateStats } from "./stats.js";

const $ = (id) => document.getElementById(id);

const views = {
  landing: $("view-landing"),
  loading: $("view-loading"),
  error: $("view-error"),
  story: $("view-story"),
};

let tone = "celebrate";
let currentStats = null;
let currentStory = null;
let slides = []; // [{kind:'card'|'awards'|'share', ...}]
let slideIndex = 0;

function show(name) {
  for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
}

function setStep(step, state) {
  const li = document.querySelector(`#loading-steps [data-step="${step}"]`);
  if (!li) return;
  li.classList.remove("is-active", "is-done");
  if (state) li.classList.add(state);
}

// ---- Tone ----
document.querySelectorAll(".tone-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    tone = btn.dataset.tone;
    document.body.dataset.tone = tone;
    document.querySelectorAll(".tone-btn").forEach((b) =>
      b.classList.toggle("is-active", b === btn),
    );
  });
});

// ---- Entry points ----
$("form-unwrap").addEventListener("submit", (e) => {
  e.preventDefault();
  const username = $("input-username").value.trim().replace(/^@/, "");
  if (!username) return;
  unwrapUsername(username);
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    $("input-username").value = chip.dataset.user;
    unwrapUsername(chip.dataset.user);
  });
});

$("btn-demo").addEventListener("click", unwrapDemo);
$("btn-error-demo").addEventListener("click", unwrapDemo);
$("btn-retry").addEventListener("click", () => show("landing"));
$("brand-home").addEventListener("click", (e) => { e.preventDefault(); show("landing"); });
$("btn-again").addEventListener("click", () => show("landing"));

$("btn-prev").addEventListener("click", () => goTo(slideIndex - 1));
$("btn-next").addEventListener("click", () => goTo(slideIndex + 1));
document.addEventListener("keydown", (e) => {
  if (views.story.hidden) return;
  if (e.key === "ArrowLeft") goTo(slideIndex - 1);
  if (e.key === "ArrowRight") goTo(slideIndex + 1);
});

$("btn-retone").addEventListener("click", async () => {
  tone = tone === "roast" ? "celebrate" : "roast";
  document.body.dataset.tone = tone;
  document.querySelectorAll(".tone-btn").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.tone === tone),
  );
  $("btn-retone").textContent = tone === "roast" ? "Switch to celebrate 🎉" : "Switch to roast 🔥";
  if (currentStats) await generateAndShow(currentStats, { keepUser: true });
});

$("btn-share").addEventListener("click", async () => {
  const text = currentStory?.shareText || "My 2026 in code, unwrapped with ShipWrapped.";
  const url = location.href;
  if (navigator.share) {
    try { await navigator.share({ title: "ShipWrapped", text, url }); return; } catch { /* fall through */ }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    $("btn-share").textContent = "Copied ✓";
    setTimeout(() => { $("btn-share").textContent = "Share my year ↗"; }, 2000);
  } catch {
    $("btn-share").textContent = "Copy didn't work — select the text";
  }
});

// ---- GitHub ----
async function fetchGitHub(username) {
  const headers = { Accept: "application/vnd.github+json" };
  const [profileRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`, { headers }),
  ]);
  if (profileRes.status === 404) throw new Error(`We couldn't find @${username} on GitHub. Check the spelling and try again.`);
  if (profileRes.status === 403 || reposRes.status === 403) {
    throw new Error("GitHub's public API rate limit is hit right now (60 requests/hour). Try the instant demo instead — it uses a real data snapshot.");
  }
  if (!profileRes.ok || !reposRes.ok) {
    throw new Error(`GitHub returned ${profileRes.status}. Try again in a moment, or use the instant demo.`);
  }
  const profile = await profileRes.json();
  const repos = await reposRes.json();
  return aggregateStats(profile, repos, 2026);
}

async function unwrapUsername(username) {
  show("loading");
  $("loading-user").textContent = `@${username}`;
  setStep("fetch", "is-active");
  try {
    const stats = await fetchGitHub(username);
    setStep("fetch", "is-done");
    setStep("stats", "is-done");
    await generateAndShow(stats);
  } catch (err) {
    showError(err.message || "Something went wrong.");
  }
}

async function unwrapDemo() {
  show("loading");
  $("loading-user").textContent = "the demo";
  setStep("fetch", "is-done");
  setStep("stats", "is-done");
  try {
    const res = await fetch("demo-data.json");
    if (!res.ok) throw new Error("Demo data failed to load.");
    const stats = await res.json();
    await generateAndShow(stats);
  } catch (err) {
    showError(err.message || "Something went wrong.");
  }
}

function showError(message) {
  $("error-text").textContent = message;
  show("error");
}

// ---- Generate + story ----
async function generateAndShow(stats, opts = {}) {
  currentStats = stats;
  if (!opts.keepUser) {
    show("loading");
    $("loading-user").textContent = `@${stats.username}`;
    setStep("fetch", "is-done");
    setStep("stats", "is-done");
  }
  setStep("ai", "is-active");
  let story;
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stats, tone }),
    });
    if (!res.ok) throw new Error(`Generate failed (${res.status}).`);
    story = await res.json();
  } catch (err) {
    showError(`${err.message} The demo snapshot still works — try that while this recovers.`);
    return;
  }
  setStep("ai", "is-done");
  currentStory = story;
  renderStory(stats, story);
  show("story");
}

function renderStory(stats, story) {
  const avatar = $("story-avatar");
  const initials = $("story-initials");
  initials.textContent = (stats.name || stats.username || "?").trim().charAt(0).toUpperCase();
  avatar.onerror = () => { avatar.style.display = "none"; };
  avatar.style.display = "";
  avatar.src = stats.avatarUrl || "";
  if (!stats.avatarUrl) avatar.style.display = "none";
  $("story-avatar").alt = `${stats.username} avatar`;
  $("story-name").textContent = stats.name || stats.username;
  $("story-handle").textContent = `@${stats.username} · ${stats.followers.toLocaleString("en-US")} followers`;
  $("story-title").textContent = story.title || `Your ${stats.year} in code`;
  $("story-intro").textContent = story.intro || "";

  const badge = $("story-ai-badge");
  if (story.ai) {
    badge.textContent = `AI story · ${story.model || "Netlify AI Gateway"}`;
    badge.classList.remove("is-preview");
  } else {
    badge.textContent = "Preview narrative";
    badge.classList.add("is-preview");
  }
  if (story.note) {
    $("story-fineprint").textContent = `${story.note} Based on public GitHub activity in ${stats.year}.`;
  }

  slides = (story.cards || []).map((c) => ({ kind: "card", ...c }));
  slides.push({
    kind: "awards",
    stat: "🏆",
    label: "Your 2026 awards",
    text: (story.awards || []).map((a) => `${a.name} — ${a.reason}`).join("\n"),
  });
  slides.push({
    kind: "share",
    stat: "🎁",
    label: "That's a wrap",
    text: story.shareText || "Share your year.",
  });

  $("btn-retone").textContent = tone === "roast" ? "Switch to celebrate 🎉" : "Switch to roast 🔥";
  buildProgress();
  goTo(0);
}

function buildProgress() {
  const el = $("story-progress");
  el.innerHTML = "";
  slides.forEach(() => {
    const seg = document.createElement("i");
    el.appendChild(seg);
  });
}

function goTo(i) {
  slideIndex = Math.max(0, Math.min(slides.length - 1, i));
  const slide = slides[slideIndex];
  if (!slide) return;
  $("card-stat").textContent = slide.stat;
  $("card-label").textContent = slide.label;
  $("card-text").textContent = slide.text;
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
  const num = Number(String(value).replace(/[^0-9]/g, ""));
  if (!num || String(value).replace(/[^0-9]/g, "") !== String(value).replace(/,/g, "").replace(/[^0-9]/g, "") || !/^[0-9,]+$/.test(value)) return;
  const start = performance.now();
  const dur = 700;
  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(num * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US");
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
