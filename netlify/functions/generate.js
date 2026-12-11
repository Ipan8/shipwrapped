// Netlify Function: POST /api/generate
// Core feature — Netlify AI Gateway powers the year-in-review narrative.
// The OpenAI SDK is instantiated with NO arguments: on Netlify, the AI Gateway
// injects OPENAI_API_KEY + OPENAI_BASE_URL at runtime (Functions only, never the browser).
// Locally / before the first production deploy those env vars are absent, so the
// function returns an honest, clearly-labelled template narrative instead of
// pretending to be AI. The UI shows a "Preview narrative" badge in that case.
//
// Model choice: only models from the gateway catalog. gpt-5-mini first (fast, cheap),
// gpt-4.1-mini as fallback. If both fail, template fallback (ai: false).

import OpenAI from "openai";

const MODELS = ["gpt-5-mini", "gpt-4.1-mini"];
const MAX_TOKENS = 1100;

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "POST only" }, { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tone = body?.tone === "roast" ? "roast" : "celebrate";
  if (JSON.stringify(body ?? {}).length > 8192) {
    return Response.json({ error: "Stats payload too large" }, { status: 413 });
  }
  // Never trust the client payload: rebuild stats from whitelisted, typed,
  // range-capped fields before it reaches the prompt or the template.
  const stats = sanitizeStats(body?.stats);
  if (!stats) return Response.json({ error: "Missing or invalid stats.username" }, { status: 400 });

  const gatewayReady = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_BASE_URL);
  if (gatewayReady) {
    const ai = await tryGateway(stats, tone);
    if (ai) return Response.json(ai);
    // Gateway present but the call failed: fall through to the labelled template.
  }

  return Response.json({
    ...templateStory(stats, tone),
    ai: false,
    model: null,
    note: gatewayReady
      ? "AI Gateway call failed — showing a preview narrative built from your real stats. Deploy on Netlify to enable the AI story."
      : "Preview narrative — the Netlify AI Gateway activates after the first production deploy. Deploy on Netlify to enable the AI story.",
    meta: { primitive: "netlify-ai-gateway", status: "fallback-template" },
  });
};


// Whitelist + type/range-cap every field. Strings are length-capped and
// stripped of control characters so a crafted payload cannot smuggle prompt
// instructions through e.g. a repo name.
function sanitizeStats(raw) {
  if (!raw || typeof raw !== "object") return null;
  const username = String(raw.username || "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username)) return null;
  const num = (v, max = 1e9) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : 0;
  };
  const str = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : null);
  const repo = (r) => (r && typeof r === "object" ? {
    name: str(r.name, 100) || "—", stars: num(r.stars), forks: num(r.forks),
    language: str(r.language, 40), description: str(r.description, 200),
    created_at: str(r.created_at, 30), pushed_at: str(r.pushed_at, 30),
  } : null);
  return {
    username, name: str(raw.name, 80) || username, year: num(raw.year, 2100) || 2026,
    accountAgeYears: num(raw.accountAgeYears, 100), followers: num(raw.followers),
    publicRepos: num(raw.publicRepos, 1e6), reposAnalyzed: num(raw.reposAnalyzed, 1e6),
    dataComplete: raw.dataComplete !== false, fetchedAt: str(raw.fetchedAt, 20),
    totalStars: num(raw.totalStars), totalForks: num(raw.totalForks),
    reposCreatedYear: num(raw.reposCreatedYear, 1e6), reposUpdatedYear: num(raw.reposUpdatedYear, 1e6),
    busiestMonth: /^\d{4}-\d{2}$/.test(raw.busiestMonth || "") ? raw.busiestMonth : null,
    busiestMonthPushes: num(raw.busiestMonthPushes, 1e6),
    topLanguages: (Array.isArray(raw.topLanguages) ? raw.topLanguages : []).slice(0, 5)
      .map((l) => ({ language: str(l?.language, 40) || "—", repos: num(l?.repos, 1e6), share: num(l?.share, 100) })),
    topRepo: repo(raw.topRepo), mostActiveRepo: repo(raw.mostActiveRepo),
    oldestRepo: repo(raw.oldestRepo), newestRepoYear: repo(raw.newestRepoYear),
    accountCreated: /^\d{4}-\d{2}-\d{2}$/.test(raw.accountCreated || "") ? raw.accountCreated : null,
    periodStart: /^\d{4}-\d{2}-\d{2}$/.test(raw.periodStart || "") ? raw.periodStart : null,
    periodEnd: /^\d{4}-\d{2}-\d{2}$/.test(raw.periodEnd || "") ? raw.periodEnd : null,
    activeMonthsYear: num(raw.activeMonthsYear, 12),
    originalRepos: num(raw.originalRepos, 1e6), forkRepos: num(raw.forkRepos, 1e6),
    languagesYear: (Array.isArray(raw.languagesYear) ? raw.languagesYear : []).slice(0, 5)
      .map((l) => ({ language: str(l?.language, 40) || "—", repos: num(l?.repos, 1e6), share: num(l?.share, 100) })),
    createdYearNames: (Array.isArray(raw.createdYearNames) ? raw.createdYearNames : []).slice(0, 5).map((n) => str(n, 100)).filter(Boolean),
    monthlyActivity: (Array.isArray(raw.monthlyActivity) ? raw.monthlyActivity : []).slice(0, 12).map((v) => num(v, 1e6)),
  };
}

async function tryGateway(stats, tone) {
  const client = new OpenAI(); // reads injected OPENAI_API_KEY + OPENAI_BASE_URL
  const prompt = buildPrompt(stats, tone);
  let lastError = null;

  for (const model of MODELS) {
    try {
      const res = await client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You write year-in-review stories for software developers. Return ONLY valid JSON, no markdown, no code fences. Use ONLY the numbers given — never invent numbers, stars, repos, or dates. If a number is 0 or missing, do not feature it. Format numbers of 1,000 or more with thousand separators in every text field (271,587 — never 271587). Write in English.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: MAX_TOKENS,
        temperature: 0.9,
        response_format: { type: "json_object" },
      });
      const text = res.choices?.[0]?.message?.content || "";
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed.texts !== "object" || !parsed.texts) {
        throw new Error("Gateway returned an unexpected shape");
      }
      const slot = (k) => String(parsed.texts[k] || "").slice(0, 320);
      return {
        title: String(parsed.title || `Your ${stats.year} in code`).slice(0, 120),
        intro: String(parsed.intro || "").slice(0, 300),
        texts: { numbers: slot("numbers"), languages: slot("languages"), biggest: slot("biggest"),
          stars: slot("stars"), activity: slot("activity"), story: slot("story"), final: slot("final") },
        awards: (Array.isArray(parsed.awards) ? parsed.awards : []).slice(0, 3).map((a) => ({
          name: String(a.name ?? "").slice(0, 60),
          reason: String(a.reason ?? "").slice(0, 200),
        })),
        personality: parsed.personality?.name ? {
          name: String(parsed.personality.name).slice(0, 60),
          text: String(parsed.personality.text || "").slice(0, 320),
        } : null,
        shareText: String(parsed.shareText || "").slice(0, 200),
        ai: true,
        model,
        tone,
        meta: { primitive: "netlify-ai-gateway", status: "live" },
      };
    } catch (err) {
      lastError = err;
      console.error(`[generate] model ${model} failed:`, err?.message || err);
    }
  }
  console.error("[generate] all gateway models failed:", lastError?.message || lastError);
  return null;
}

function buildPrompt(stats, tone) {
  const roast = tone === "roast";
  const toneLine = roast
    ? "Tone: ROAST — clever developer humor, punchline first, built on SPECIFIC contrasts in the facts (new repos vs updated repos, quiet months vs busiest month, one language dominating, lifetime stars vs this year's activity, account age vs repos created this year). Tease the code and the habits, never the person. Witty, affectionate, never offensive, never about identity. Every slot must land a different joke grounded in a different fact — do not reuse celebrate phrasing with a wink added."
    : "Tone: CELEBRATE — warm, proud, motivational, achievement-focused. Frame each fact as something earned. Every slot highlights a different achievement; do not repeat the same number across slots.";
  const langs = (arr) => arr.map((l) => `${l.language} (${l.repos} repos, ${l.share}%)`).join(", ") || "none recorded";
  return [
    toneLine,
    "",
    `Write a year-in-review story for GitHub user @${stats.username} (${stats.name || stats.username}).`,
    `MEASUREMENT PERIOD: calendar year ${stats.year}, from ${stats.periodStart || stats.year + "-01-01"} to ${stats.periodEnd || stats.fetchedAt || "today"} (data fetched ${stats.fetchedAt || "today"}).`,
    "",
    "LIFETIME facts (all-time totals as of the fetch date — NEVER describe these as earned/happening in " + stats.year + "; always call them lifetime/all-time):",
    `- Total stars across ${stats.dataComplete ? "all" : `the ${stats.reposAnalyzed} most recently updated of`} ${stats.publicRepos} public repos: ${stats.totalStars}; total forks: ${stats.totalForks}; followers: ${stats.followers}`,
    `- Public repos: ${stats.publicRepos} (${stats.originalRepos} original, ${stats.forkRepos} forks); account age: ${stats.accountAgeYears} years (joined ${stats.accountCreated || "n/a"})`,
    `- Most-starred repo of all time: ${stats.topRepo ? `${stats.topRepo.name} — ${stats.topRepo.stars} stars, ${stats.topRepo.forks} forks, ${stats.topRepo.language || "unknown language"}` : "none"}. This single-repo number is DIFFERENT from the lifetime account total — never mix them.`,
    `- Top languages across all analysed repos: ${langs(stats.topLanguages)}`,
    "",
    `${stats.year} facts (calendar-year activity only):`,
    `- Repos created in ${stats.year}: ${stats.reposCreatedYear}${stats.createdYearNames.length ? ` (${stats.createdYearNames.join(", ")})` : ""}; repos pushed to in ${stats.year}: ${stats.reposUpdatedYear} of ${stats.publicRepos}`,
    `- Active months in ${stats.year}: ${stats.activeMonthsYear} of 12; busiest month by repos pushed: ${stats.busiestMonth || "none"} (${stats.busiestMonthPushes} repos)`,
    `- Most recently active repo in ${stats.year} (by last push): ${stats.mostActiveRepo ? `${stats.mostActiveRepo.name} (pushed ${String(stats.mostActiveRepo.pushed_at || "").slice(0, 10)})` : "none"}`,
    `- Languages of repos active in ${stats.year}: ${langs(stats.languagesYear)}`,
    `- NOT AVAILABLE (do not mention numbers for these, do not invent): total contributions in ${stats.year}, commit counts.`,
    "",
    "Return JSON with exactly these keys. The app renders all numbers itself from the facts — your texts must agree with them and must not introduce any other number:",
    '- "title": short punchy headline (max 10 words).',
    '- "intro": one sentence setting up the story, naming the period.',
    '- "texts": object with these slots, each 1-2 sentences:',
    '  "numbers" — the ' + stats.year + ' year-in-numbers (created/updated repos, active months). Year facts only.',
    '  "languages" — languages used in ' + stats.year + ' (fall back to lifetime only if year list is empty, and say so).',
    '  "biggest" — the most-starred repo of all time (lifetime framing).',
    '  "stars" — lifetime star power (account total, forks, followers; lifetime framing, never "this year").',
    '  "activity" — ' + stats.year + ' rhythm: busiest month, active vs quiet months, most recently active repo.',
    '  "story" — the AI year story: a short narrative arc of ' + stats.year + ' grounded in the year facts.',
    '  "final" — closing line for the final recap slide.',
    '- "awards": exactly 3 {name, reason}, each grounded in a different fact above.',
    '- "personality": {name, text} developer archetype grounded in the facts.',
    '- "shareText": one post-ready line under 200 characters that labels stars as lifetime, e.g. "My ' + stats.year + ' in code: N repos updated, X lifetime stars. Unwrap yours."',
    "Rules: never label a lifetime number as a " + stats.year + " achievement. Never invent contributions, commits, or achievements. If a fact is 0/missing, write around it honestly instead of featuring it.",
  ].join("\n");
}

// Deterministic template narrative — used ONLY when the gateway is unavailable.
// Same slot shape as the AI path; every line built from real stats, lifetime
// vs year kept separate. Labelled ai: false.
function templateStory(stats, tone) {
  const year = stats.year || 2026;
  const roast = tone === "roast";
  const langYear = stats.languagesYear?.[0];
  const langLife = stats.topLanguages?.[0];
  const lang = (langYear || langLife)?.language || "code";
  const quiet = 12 - (stats.activeMonthsYear || 0);
  const texts = roast ? {
    numbers: `${stats.reposCreatedYear} new repos started in ${year}, ${stats.reposUpdatedYear} pushed to. Starting projects is clearly your cardio; finishing them is apparently optional.`,
    languages: langYear
      ? `${lang} again in ${year} — ${langYear.share}% of your active repos. At this point your keyboard should just have one key.`
      : `No language data for repos active in ${year}. Even your code went quiet.`,
    biggest: stats.topRepo
      ? `${stats.topRepo.name} (${fmt(stats.topRepo.stars)} lifetime stars) did the heavy lifting while your other ${Math.max(0, stats.publicRepos - 1)} repos provided moral support.`
      : `No starred repo yet. The audience is still finding its seats.`,
    stars: `${fmt(stats.totalStars)} lifetime stars and ${fmt(stats.followers)} followers. Somewhere out there, people trust your code. Bold of them.`,
    activity: stats.busiestMonth
      ? `Busiest month: ${monthName(stats.busiestMonth)} (${stats.busiestMonthPushes} repos pushed). The other ${quiet} quiet month${quiet === 1 ? "" : "s"}? We don't talk about those.`
      : `No public pushes recorded in ${year}. A sabbatical, presumably. A long one.`,
    story: `The ${year} story: ${stats.reposCreatedYear} new beginnings, ${stats.activeMonthsYear} active months, and one very patient most-starred repo carrying the brand.`,
    final: `That was ${year}: loud in places, quiet in others, unmistakably yours.`,
  } : {
    numbers: `In ${year} you started ${stats.reposCreatedYear} new repos and pushed to ${stats.reposUpdatedYear} — a year of building in public.`,
    languages: langYear
      ? `${lang} led your ${year}, powering ${langYear.share}% of the repos you touched. Your home turf, defended.`
      : `Your lifetime language of choice is ${lang} — the thread running through your work.`,
    biggest: stats.topRepo
      ? `${stats.topRepo.name} is your biggest project of all time — ${fmt(stats.topRepo.stars)} lifetime stars and counting.`
      : `Every big project starts as a first repo. Yours is still being written.`,
    stars: `${fmt(stats.totalStars)} lifetime stars across ${stats.publicRepos} public repos, with ${fmt(stats.followers)} followers along for the ride. That's a legacy, not a lucky year.`,
    activity: stats.busiestMonth
      ? `${monthName(stats.busiestMonth)} was your peak — ${stats.busiestMonthPushes} repos pushed, part of ${stats.activeMonthsYear} active months in ${year}. Consistency is your superpower.`
      : `A quieter public year in ${year} — the best chapters are sometimes written off-stage.`,
    story: `Your ${year} arc: ${stats.reposCreatedYear} new ideas, ${stats.reposUpdatedYear} repos in motion, written mostly in ${lang}. A year worth unwrapping.`,
    final: `That was ${year} — a year of public code worth celebrating.`,
  };
  return {
    title: roast ? `Your ${year}, unfortunately documented` : `Your ${year} in code`,
    intro: roast
      ? `We read your public GitHub record for ${year} so you don't have to. Brace yourself.`
      : `A year of public code, unwrapped — ${year} activity, lifetime highlights, and the story behind them.`,
    texts,
    awards: [
      { name: "The Main Character", reason: `Your most-starred repo of all time, ${stats.topRepo?.name || "your work"}, carried the lifetime numbers.` },
      { name: `Fluent in ${lang}`, reason: `${lang} is the language your ${year} was written in.` },
      { name: "Still Shipping", reason: `${stats.reposUpdatedYear} repos pushed to in ${year} — the work never stopped.` },
    ],
    personality: {
      name: stats.totalStars >= 10000 ? "The Main Character" : stats.reposCreatedYear >= 5 ? "The Serial Starter" : stats.reposUpdatedYear >= 5 ? "The Steady Shipper" : "The Quiet Builder",
      text: roast
        ? `${stats.reposUpdatedYear} repos updated in ${year}, ${fmt(stats.followers)} followers watching. The numbers have spoken, and they have notes.`
        : `${stats.reposUpdatedYear} repos updated in ${year} and ${fmt(stats.followers)} followers along for the ride.`,
    },
    shareText: `My ${year} in code: ${stats.reposUpdatedYear} repos updated, ${fmt(stats.totalStars)} lifetime stars. Unwrap yours with ShipWrapped.`,
    tone,
  };
}

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function monthName(ym) {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const m = parseInt((ym || "").slice(5, 7), 10);
  return months[m - 1] || ym;
}

export const config = { path: "/api/generate" };
